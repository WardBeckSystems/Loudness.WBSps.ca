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

/** The time between two short-term values in the LRA history (s). Why: EBU Tech 3342 asks for min. 10 values each second. */
export const LRA_STEP_SEC = 0.1;
/** The most values in the LRA history: 5 min at 10 values each second. Why: no analyzer keeps more than 5 min (DESIGN.md §6). */
export const LRA_HISTORY_MAX = 3000;
/** The LRA relative gate (LU below the mean of the history). Why: EBU Tech 3342 removes the quiet parts with it. */
export const LRA_RELATIVE_GATE_LU = 20;

/** Gives the mean-square energy of a LUFS value. Why: the relative gate is a mean of energies, not of LUFS. */
function energyOf(lufs: number): number {
  return Math.pow(10, (lufs + 0.691) / 10);
}

/** Gives the first index in the sorted array `a` whose value is not below `v`. Why: insert, remove and gate with no full sort. */
function lowerBound(a: number[], v: number): number {
  let lo = 0, hi = a.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (a[mid] < v) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/**
 * Adds the short-term loudness of one block of `blockSec` seconds. Each 100 ms of audio, the value goes into the LRA
 * history and st.lra is calculated again. Gives true when a value went in.
 *
 * Why: the meters call it for each block (2.7 ms to 21 ms). One value for each block made the history only 0.5 s
 * long, and the LRA sorted 200 values for each block (XTM#80). Values at the −60 LUFS floor (silence) do not go in.
 */
export function pushShortTerm(st: LufsState, lufsS: number, blockSec = LRA_STEP_SEC): boolean {
  st.shortTermAge += blockSec;
  if (st.shortTermAge < LRA_STEP_SEC) return false;
  st.shortTermAge = Math.min(st.shortTermAge - LRA_STEP_SEC, LRA_STEP_SEC);
  if (!(lufsS > -60)) return false;
  st.shortTermHist.push(lufsS);
  st.shortTermSorted.splice(lowerBound(st.shortTermSorted, lufsS), 0, lufsS);
  st.shortTermSumZ += energyOf(lufsS);
  if (st.shortTermHist.length > LRA_HISTORY_MAX) {
    const old = st.shortTermHist.shift() as number;
    st.shortTermSorted.splice(lowerBound(st.shortTermSorted, old), 1);
    st.shortTermSumZ = Math.max(0, st.shortTermSumZ - energyOf(old));
  }
  st.lra = loudnessRange(st);
  return true;
}

/**
 * Gives the loudness range (LU, EBU Tech 3342): p95 − p10 of the short-term values above the relative gate
 * (−20 LU below their mean energy). Gives 0 when fewer than 10 values pass the gate.
 *
 * Why: the HUD shows the LRA. pushShortTerm keeps st.lra with it, so the meters do not call it for each block.
 */
export function loudnessRange(st: LufsState): number {
  const sorted = st.shortTermSorted;
  if (sorted.length < 10 || st.shortTermSumZ <= 0) return 0;
  const gate = -0.691 + 10 * Math.log10(st.shortTermSumZ / sorted.length) - LRA_RELATIVE_GATE_LU;
  const from = lowerBound(sorted, gate);
  const n = sorted.length - from;
  if (n < 10) return 0;
  const p10 = sorted[from + Math.floor(n * 0.10)];
  const p95 = sorted[from + Math.min(n - 1, Math.floor(n * 0.95))];
  return Math.max(0, p95 - p10);
}

/**
 * Moves the M and S mean-square integrators (the JavaScript path) forward by one block of `frames` samples.
 *
 * Why: without the WebAssembly DSP, js-levels calls it once for each block. It also adds gated blocks to the
 * integrated loudness.
 */
export function integrateMomentaryShort(engine: XtmAudioEngine, zBlockL: number, zBlockR: number, hasSignal: boolean, frames = 1024): void {
  const st = engine.lufsState;
  // The time constants come from the real block length (1024 frames from the worklet and an MXL feed; other lengths work).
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
  st.shortTermSorted = [];
  st.shortTermSumZ = 0;
  st.shortTermAge = 0;
  st.lra = 0;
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
