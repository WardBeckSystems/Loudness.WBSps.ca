/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The ITU-R BS.1770 / EBU R128 loudness in JavaScript: momentary (400 ms), short-term (3 s), the gated
 * integrated loudness and the loudness range (LRA).
 *
 * Why: the XTM uses it when the WebAssembly DSP is not loaded, and for the integrated loudness and the LRA at all
 * times. It is a separate file from k-weighting.ts because it integrates; it does not filter.
 * Used by: the XTM src/audio/audio-engine.ts, src/audio/engine/coefficients.ts, graph.ts, js-levels.ts, wasm-levels.ts.
 */

import type { XtmAudioEngine } from '../../../src/audio/audio-engine';
import type { LufsState } from '../../../src/audio/engine/types';

/** The absolute gate: the mean square of −70 LUFS. Why: BS.1770 counts only the blocks above −70 LUFS in the integrated loudness. */
export const LUFS_ABSOLUTE_GATE_Z = 1.25e-7;

/** Calculates the integrator factors of M (400 ms) and S (3000 ms) for blocks of 1024 samples. Why: the engine sets them when the sample rate is known. */
export function computeLufsTimeConstants(engine: XtmAudioEngine, fs: number): void {
  const blockTimeSec = 1024 / fs;
  engine.lufsAlphaM = 1.0 - Math.exp(-blockTimeSec / 0.400);
  engine.lufsAlphaS = 1.0 - Math.exp(-blockTimeSec / 3.000);
}

/** Changes a mean-square energy to LUFS, with a floor of −60 LUFS. Why: the scope and the meters show LUFS down to −60. */
export function toLufs(z: number): number {
  return z > 1e-12 ? Math.max(-60, -0.691 + 10 * Math.log10(z)) : -60;
}

/** Adds the energy of one block to the integrated accumulator. Why: the integrated loudness is the mean of all gated blocks. */
export function accumulateIntegrated(st: LufsState, blockTotalZ: number): void {
  st.sumEnergy += blockTotalZ;
  st.blockCount++;
}

/** Gives the gated integrated loudness, or −Infinity before the first gated block. Why: the HUD and the LUFS I trace show it. */
export function integratedLufs(st: LufsState): number {
  const zI = st.blockCount > 0 ? (st.sumEnergy / st.blockCount) : 0;
  return zI > 0 ? toLufs(zI) : -Infinity;
}

/** Keeps a short-term value for the LRA (the last 200 values). Why: loudnessRange calculates the LRA from this history. */
export function pushShortTerm(st: LufsState, lufsS: number): void {
  if (lufsS > -60) {
    st.shortTermHist.push(lufsS);
    if (st.shortTermHist.length > 200) {
      st.shortTermHist.shift();
    }
  }
}

/** Gives the loudness range (p95 − p10) when 10 or more values exist, else 0. Why: the HUD shows the LRA. */
export function loudnessRange(st: LufsState): number {
  if (st.shortTermHist.length >= 10) {
    const sorted = [...st.shortTermHist].sort((a, b) => a - b);
    const p10 = sorted[Math.floor(sorted.length * 0.10)];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    return Math.max(0, p95 - p10);
  }
  return 0;
}

/**
 * Moves the M and S mean-square integrators (the JavaScript path) forward by one block of `frames` samples.
 *
 * Why: without the WebAssembly DSP, js-levels calls it once for each block. It also adds gated blocks to the
 * integrated loudness.
 */
export function integrateMomentaryShort(engine: XtmAudioEngine, zBlockL: number, zBlockR: number, hasSignal: boolean, frames = 1024): void {
  const st = engine.lufsState;
  // The time constants come from the real block length (the meter block is now one render quantum).
  const dt = frames / (engine.ctx?.sampleRate || 48000);
  const aM = 1.0 - Math.exp(-dt / 0.400), aS = 1.0 - Math.exp(-dt / 3.000);
  engine.lufsAlphaM = aM;
  engine.lufsAlphaS = aS;
  if (hasSignal) {
    st.meanSquareM_L += aM * (zBlockL - st.meanSquareM_L);
    st.meanSquareM_R += aM * (zBlockR - st.meanSquareM_R);

    st.meanSquareS_L += aS * (zBlockL - st.meanSquareS_L);
    st.meanSquareS_R += aS * (zBlockR - st.meanSquareS_R);

    const blockTotalZ = zBlockL + zBlockR;
    if (blockTotalZ > LUFS_ABSOLUTE_GATE_Z) { // The −70 LUFS gate.
      accumulateIntegrated(st, blockTotalZ);
    }
  } else {
    // The fall in each second is the same for each block length (0.92 / 0.97 for each 1024 samples).
    const k = frames / 1024, dM = Math.pow(0.92, k), dS = Math.pow(0.97, k);
    st.meanSquareM_L *= dM;
    st.meanSquareM_R *= dM;
    st.meanSquareS_L *= dS;
    st.meanSquareS_R *= dS;
  }
}

/** Clears the JavaScript M, S, I and LRA accumulators. The K-filter state stays. Why: resetLoudness and a CLEAR start the integration again. */
export function clearLufsAccumulators(st: LufsState): void {
  st.meanSquareM_L = 0;
  st.meanSquareM_R = 0;
  st.meanSquareS_L = 0;
  st.meanSquareS_R = 0;
  st.sumEnergy = 0;
  st.blockCount = 0;
  st.shortTermHist = [];
}

/**
 * Resets the BS.1770 integrated loudness and the LRA accumulators, in JavaScript and in the WebAssembly DSP.
 *
 * Why: a new source is a new programme (src/audio/engine/graph.ts), and the scope's CLEAR starts again.
 */
export function resetLoudness(engine: XtmAudioEngine): void {
  clearLufsAccumulators(engine.lufsState);
  if (engine.wasmDsp && engine.wasmDsp.ready) {
    engine.wasmDsp.resetLoudness();
  }
}
