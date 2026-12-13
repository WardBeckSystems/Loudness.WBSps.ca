/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The phase over time: a band with its own scale at the bottom of the dBFS range (−46 … −60 dBFS).
 *
 * It uses the convention of the phase LEDs on the front panel (in phase lights the 180° end):
 * in phase (r = +1) = 180° at the top, 90° in the middle, out of phase (r = −1) = 0° at the bottom.
 * Why: requirement 18 (the phase plotted across time). Used by: graph.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { type TraceWindow, kAtX } from './trace-window';
import { pyrSample } from './pyramid';

/** The sum level, in dBFS, at or below which the phase shows 0°. Why: silence has no phase. */
const SILENT_DB = -58;

/** Draws the phase band, its scale and the phase trace with a solid fill. Why: drawGraph calls it when plotPhase is on. */
export function drawPhasePlot(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, win: TraceWindow, mc: boolean): void {
  const { dpr, padL, plotW, maxX, bufLen, dbToY } = L;
  const { minX, targetSamples, startIdx } = win;
  const yTop = dbToY(-46), yBot = dbToY(-60);   // The band at the bottom.
  const degToY = (deg: number) => yBot - (deg / 180) * (yBot - yTop);
  const phaseCol = v.PAL.phase ?? 'rgba(168, 85, 247, 0.85)';

  // The band, the guide lines and the scale.
  ctx.save();
  ctx.fillStyle = phaseCol; ctx.globalAlpha = mc ? 0.07 : 0.06;
  ctx.fillRect(padL, yTop, plotW, yBot - yTop);
  ctx.globalAlpha = 1;
  ctx.setLineDash([3 * dpr, 4 * dpr]);
  ctx.lineWidth = 1 * dpr;
  ctx.strokeStyle = phaseCol; ctx.globalAlpha = 0.4;
  for (const d of [0, 90, 180]) {
    const y = Math.round(degToY(d)) + 0.5;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.font = `bold ${Math.round(10 * dpr)}px ui-monospace, "SF Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillStyle = phaseCol;
  const xr = padL + plotW - 4 * dpr;
  ctx.textBaseline = 'top';    ctx.fillText('180° PHASE', xr, yTop + 2 * dpr);
  ctx.textBaseline = 'middle'; ctx.fillText('90°', xr, degToY(90));
  ctx.textBaseline = 'bottom'; ctx.fillText('0°', xr, yBot - 2 * dpr);
  ctx.restore();

  // The trace. It is smoothed like the level traces when the history is squeezed.
  const kAt = (x: number): number => kAtX(v, L, win, x)[0];
  const absBase = v.absCount - targetSamples;
  const usePyr = v.pyr.has(v.histPhase) && v.pyrFor === v.histL;
  ctx.beginPath();
  const numCols = maxX - minX;
  for (let c = 0; c <= numCols; c++) {
    const px = maxX - c;
    const k = kAt(px);
    const spp = kAt(px + 0.5) - kAt(px - 0.5);
    let r: number;
    if (usePyr && spp > 1.5) {
      const pos = 1 - Math.max(0, Math.min(1, (px - padL) / plotW));
      r = pyrSample(v, v.histPhase, absBase + k, spp, pos, true);
    } else {
      const k0 = Math.floor(k), k1 = Math.min(targetSamples - 1, k0 + 1), f = k - k0;
      r = v.histPhase[(startIdx + k0) % bufLen]! * (1 - f) + v.histPhase[(startIdx + k1) % bufLen]! * f;
    }
    // Silence has no phase: it shows 0°. Thus the solid fill shows only where there is sound.
    const lvl = v.histSum[(startIdx + Math.floor(k)) % bufLen]!;
    const deg = lvl <= SILENT_DB ? 0 : 180 - Math.acos(Math.max(-1, Math.min(1, r))) * 180 / Math.PI;
    const y = degToY(deg);
    if (c === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
  }
  ctx.strokeStyle = phaseCol;
  ctx.lineWidth = 1.4 * dpr;
  ctx.stroke();
  // Solid from 0° up to the trace, on top of the loudness (stacked, 2026-12-10).
  ctx.lineTo(minX, yBot);
  ctx.lineTo(maxX, yBot);
  ctx.closePath();
  ctx.fillStyle = v.PAL.fillPhaseSolid ?? phaseCol;
  ctx.fill();
  // The scale on top of the fill.
  ctx.save();
  ctx.font = `bold ${Math.round(10 * dpr)}px ui-monospace, "SF Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillStyle = phaseCol;
  ctx.textBaseline = 'middle'; ctx.fillText('90°', xr, degToY(90));
  ctx.textBaseline = 'bottom'; ctx.fillText('0°', xr, yBot - 2 * dpr);
  ctx.restore();
}
