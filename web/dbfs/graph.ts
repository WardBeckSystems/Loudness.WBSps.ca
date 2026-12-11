/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { applyThemePalette } from './palette';
import { activeGridDbs } from './grid-levels';
import { drawTimeAxis } from './time-axis';
import { computeTraceWindow } from './trace-window';
import { computeTraceStyles } from './trace-styles';
import { drawTraces } from './traces';
import { drawPhasePlot } from './phase-plot';
import { drawLoudnessZone, drawReferenceLines } from './reference-lines';

/* Offscreen graph layer (redrawn at ~1/2 frame rate): background, time axis, traces, phase, grid. */

/** Returns false when there is no graph context (render must stop, as before). */
export function drawGraph(v: DbfsView, L: ScopeLayout): boolean {
  const ctx = v.graphCtx;
  if (!ctx) return false;
  v.graphDirty = false;

  // Palette follows the page mode (McCurdy = cream paper)
  const mc = applyThemePalette(v);

  // Background, translucent: the module's plate shows through (user, 2026-12-06: "this graph bg should be translucent")
  ctx.clearRect(0, 0, L.W, L.H);
  // McCurdy paper: solid, the wood behind it made the traces hard to read (user, 2026-12-10: "the visibility is weird")
  ctx.globalAlpha = document.body.classList.contains('theme-mccurdy') ? 1 : 0.55;
  ctx.fillStyle = v.PAL.bg;
  ctx.fillRect(0, 0, L.W, L.H);
  ctx.globalAlpha = 1;

  const grid = activeGridDbs(v);

  // Active time scale span
  const capSec = v.getActiveSpanSec();
  const beta = v.beta || (v.timeMode === 'super_log' ? 60 : 15);
  const logBetaDenom = v.logBetaDenom || Math.log(1 + beta);

  drawTimeAxis(v, ctx, L, capSec, beta, logBetaDenom);

  // ── Calculate Visible Rolling Sample Range ──
  const win = computeTraceWindow(v, L, capSec, beta, logBetaDenom);
  if (win) {
    const styles = computeTraceStyles(v, ctx, L);
    drawTraces(v, ctx, L, win, styles, mc);
    if (v.plotPhase && win.minX < L.maxX) drawPhasePlot(v, ctx, L, win, mc);
  }

  drawLoudnessZone(ctx, L, mc);
  drawReferenceLines(v, ctx, L, grid, mc);
  return true;
}
