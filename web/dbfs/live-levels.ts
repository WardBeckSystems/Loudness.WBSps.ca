/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The live levels of one telemetry frame, and the record of the signal for the warning after 10 s without a signal.
 *
 * Why: the push, the HUD and the warning use the same levels. Used by: render.ts, hud-readout.ts (the type).
 */
import type { DbfsView } from '../dbfs-view';
import type { MeterFrameTelemetry } from '../../../src/types/telemetry';

/** The live levels of one frame: dBFS (−60 … 0) and LUFS, the LRA in LU, the phase correlation (−1 … +1). */
export interface LiveLevels {
  liveL: number;
  liveR: number;
  liveSum: number;
  liveDiff: number;
  liveLufsM: number;
  liveLufsS: number;
  liveLufsI: number;
  liveLra: number;
  livePhase: number;
}

/** Gets the live levels from a telemetry frame. It calculates the sum and the difference when the frame has none. Why: renderFrame pushes them into the history. */
export function extractLiveLevels(levels: MeterFrameTelemetry): LiveLevels {
  const dbfs = levels.dbfs || [-60, -60, -60, -60];
  const liveL = isFinite(dbfs[0]) ? Math.max(-60, dbfs[0]) : -60;
  const liveR = isFinite(dbfs[1]) ? Math.max(-60, dbfs[1]) : -60;
  let liveSum = -60;
  let liveDiff = -60;

  if (typeof dbfs[2] === 'number' && isFinite(dbfs[2])) {
    liveSum = Math.max(-60, dbfs[2]);
  } else {
    const pL = Math.pow(10, liveL / 20);
    const pR = Math.pow(10, liveR / 20);
    const corr = (levels && typeof levels.phaseCorrelation === 'number') ? levels.phaseCorrelation : 1.0;
    const pSum = Math.sqrt(Math.max(0, pL * pL + pR * pR + 2 * pL * pR * corr)) * 0.5;
    liveSum = pSum > 1e-6 ? 20 * Math.log10(pSum) : -60;
  }

  if (typeof dbfs[3] === 'number' && isFinite(dbfs[3])) {
    liveDiff = Math.max(-60, dbfs[3]);
  } else {
    const pL = Math.pow(10, liveL / 20);
    const pR = Math.pow(10, liveR / 20);
    const corr = (levels && typeof levels.phaseCorrelation === 'number') ? levels.phaseCorrelation : 1.0;
    const pDiff = Math.sqrt(Math.max(0, pL * pL + pR * pR - 2 * pL * pR * corr)) * 0.5;
    liveDiff = pDiff > 1e-6 ? 20 * Math.log10(pDiff) : -60;
  }

  const lufsObj = levels.lufs || {};
  const liveLufsM = isFinite(lufsObj.m) ? Math.max(-60, lufsObj.m) : -60;
  const liveLufsS = isFinite(lufsObj.s) ? Math.max(-60, lufsObj.s) : -60;
  const liveLufsI = (typeof lufsObj.i === 'number' && isFinite(lufsObj.i) && lufsObj.i > -60) ? lufsObj.i : -60;
  const liveLra = (typeof lufsObj.lra === 'number' && isFinite(lufsObj.lra)) ? lufsObj.lra : 0;
  const livePhase = (levels && typeof levels.phaseCorrelation === 'number') ? levels.phaseCorrelation : 1.0;

  return { liveL, liveR, liveSum, liveDiff, liveLufsM, liveLufsS, liveLufsI, liveLra, livePhase };
}

/** Records if a signal is present. After 10 s without a signal, it sets hasSignalLost. Why: drawSignalLossWarning shows the warning. */
export function trackSignal(v: DbfsView, levels: MeterFrameTelemetry, live: LiveLevels, now: number): void {
  const hasSignal = levels && (
    levels.hasAudio ||
    live.liveL > -58 || live.liveR > -58 || live.liveSum > -55
  );
  if (hasSignal) {
    v.lastAudioTime = now;
    v.hasSignalLost = false;
  } else if (!v.lastAudioTime) {
    v.lastAudioTime = now;
  } else if (now - v.lastAudioTime >= 10000) {
    v.hasSignalLost = true;
  }
}
