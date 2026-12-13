/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The text of the HUD, and the warning on the canvas after 10 s without a signal.
 *
 * Why: both show the current values in each frame. Used by: render.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import type { LiveLevels } from './live-levels';
import { timeModeSpec } from './time-modes';

/** Gives a level with one decimal, or '-INF' at −60 and below. Why: the HUD rows use one format. */
const fmt = (x: number) => (x > -60 ? x.toFixed(1) : '-INF');
/** Gives a level like fmt, with '+' above 0. Why: the sum and the difference can be above 0 dBFS. */
const fmtSigned = (x: number) => (x > -60 ? (x > 0 ? '+' : '') + x.toFixed(1) : '-INF');

/** Writes the newest values into the HUD rows, the time scale (or the signal-loss warning) and the clip count. Why: renderFrame calls it for each frame. */
export function updateHudReadout(v: DbfsView, live: LiveLevels, bufLen: number): void {
  if (!v.hudChA) return;
  const last = (v.head - 1 + bufLen) % bufLen;
  const latestL = v.histL[last];
  const latestR = v.histR[last];

  v.hudChA.textContent = fmt(latestL) + ' dBFS';
  if (v.hudChB) v.hudChB.textContent = fmt(latestR) + ' dBFS';
  if (v.hudSum) v.hudSum.textContent = fmtSigned(v.histSum[last]) + ' dBFS';
  if (v.hudDiff) v.hudDiff.textContent = fmtSigned(v.histDiff[last]) + ' dBFS';
  if (v.hudLufsM) v.hudLufsM.textContent = fmt(live.liveLufsM) + ' LUFS';
  if (v.hudLufsS) v.hudLufsS.textContent = fmt(live.liveLufsS) + ' LUFS';
  if (v.hudLufsI) v.hudLufsI.textContent = fmt(live.liveLufsI) + ' LUFS';
  if (v.hudLra) v.hudLra.textContent = (live.liveLra > 0 ? live.liveLra.toFixed(1) : '0.0') + ' LU';
  if (v.hudMax) v.hudMax.textContent = `L ${fmt(v.peakMaxL)} | R ${fmt(v.peakMaxR)}`;

  if (v.hudTimeMode) {
    if (v.hasSignalLost) {
      v.hudTimeMode.textContent = `⚠ LOSS OF SIGNAL (SILENCE > 10s)`;
      v.hudTimeMode.style.color = '#fbbf24';
    } else {
      v.hudTimeMode.textContent = `ITU-R BS.1770-4 · ${timeModeSpec(v.timeMode).label}`;
      v.hudTimeMode.style.color = '';
    }
  }

  if (v.clipCountL > 0 || v.clipCountR > 0) {
    if (v.hudClipRow) v.hudClipRow.style.display = 'flex';
    if (v.hudClips) v.hudClips.textContent = String(v.clipCountL + v.clipCountR);
  } else if (v.hudClipRow) {
    v.hudClipRow.style.display = 'none';
  }
}

/** Draws the flashing warning on the scope after 10 s without a signal. Why: a lost signal must be easy to see. */
export function drawSignalLossWarning(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, now: number): void {
  if (!v.hasSignalLost) return;
  const flashOn = Math.floor((now % 1200) / 600) === 0;
  if (!flashOn) return;
  ctx.save();
  ctx.font = `bold ${Math.round(11 * L.dpr)}px ui-monospace, monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('⚠ LOSS OF SIGNAL (>10s)', L.W - 32 * L.dpr, L.padT + 8 * L.dpr);
  ctx.restore();
}
