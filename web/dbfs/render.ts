/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The render of one frame: push the live sample, draw the graph and the live overlays off screen, copy the frame, then
 * write the HUD.
 *
 * Why: one function sets the order of the drawing steps. Used by: dbfs-view.ts (render).
 */
import type { DbfsView } from '../dbfs-view';
import type { XtmModel } from '../../../src/models/xtm-model';
import type { MeterFrameTelemetry } from '../../../src/types/telemetry';
import { extractLiveLevels, trackSignal } from './live-levels';
import { computeLayout } from './layout';
import { drawGraph } from './graph';
import { drawZoomOverlay } from './zoom-overlay';
import { drawCursorTrace, drawLeadingDots } from './leading-edge';
import { drawMinuteMarkers } from './minute-markers';
import { drawNtpDots } from './ntp-dots';
import { drawWatermarkMarks } from './watermark-marks';
import { updateHudReadout, drawSignalLossWarning } from './hud-readout';
import { drawSampleScope } from './sample-scope';
import { isShown } from '../../../src/modules/visible-loop';

/**
 * Renders one frame of the scope.
 *
 * Why: the XTM's meter loop calls DbfsView.render once for each frame. Off screen, it only records the history.
 */
export function renderFrame(v: DbfsView, _model: XtmModel, levels: MeterFrameTelemetry): void {
  if (!v.ctx || !v.w || !v.h) return;

  // Get the live levels.
  const live = extractLiveLevels(levels);

  // Record if a signal is present, for the warning after 10 s without a signal.
  const now = performance.now();
  trackSignal(v, levels, live, now);

  v.push(live.liveL, live.liveR, live.liveLufsM, live.liveLufsS, live.livePhase, live.liveSum, live.liveDiff, live.liveLufsI);
  // The history stays, so the scope shows the past when it shows again. Off screen, nothing is drawn.
  if (!v.canvas || !isShown(v.canvas)) return;

  const W = v.w;
  const H = v.h;
  if (!v.graphCanvas || v.graphCanvas.width !== W || v.graphCanvas.height !== H) {
    if (!v.graphCanvas) v.graphCanvas = document.createElement('canvas');
    v.graphCanvas.width = W;
    v.graphCanvas.height = H;
    v.graphCtx = v.graphCanvas.getContext('2d', { alpha: true });
    v.graphDirty = true;
  }

  if (v.isHoveringLime !== v._lastHoveringLime) {
    v.graphDirty = true;
    v._lastHoveringLime = v.isHoveringLime;
  }

  // The graph and the leading dots update in each frame. This stops flicker.
  v.renderFrameCount = (v.renderFrameCount || 0) + 1;
  const shouldUpdateGraph = true;

  const L = computeLayout(v);

  // SAMPLES: the scope shows the audio samples, not the level history.
  if (v.timeMode === 'samples') {
    drawSampleScope(v, L);
    updateHudReadout(v, live, L.bufLen);
    return;
  }

  if (shouldUpdateGraph && !drawGraph(v, L)) return;
  if (!v.ctx || !v.graphCanvas || !v.graphCtx) return;

  // Draw the live overlays on the off-screen graph canvas too, then copy one finished frame to the shown canvas.
  // Why: the off-screen canvas is not in the page. A font set or a text draw on the shown canvas made the page
  // calculate its styles first, in each frame (XTM.WBSps.ca#98: 1.2 s self time in drawSignalLossWarning,
  // then 2.5 s in drawMinuteMarkers). The graph is drawn again in each frame, so the overlays do not stay on it.
  const ctx = v.graphCtx;
  // Start the overlays from the default state, and keep their state off the next graph.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setLineDash([]);
  // No shadow to reset: only the cached layers' builders blur (layer-cache.ts, XTM.WBSps.ca#113).
  drawMinuteMarkers(v, ctx, L, Date.now());
  drawZoomOverlay(v, ctx, L);
  drawCursorTrace(v, ctx, L);
  drawLeadingDots(v, ctx, L);
  drawNtpDots(v, ctx, L, Date.now());
  drawWatermarkMarks(v, ctx, L, Date.now());
  drawSignalLossWarning(v, ctx, L, now);
  ctx.restore();

  v.ctx.clearRect(0, 0, v.canvas?.width ?? 0, v.canvas?.height ?? 0);
  v.ctx.drawImage(v.graphCanvas, 0, 0);

  // The canvas has no colour legend: the user asked to remove it. The hover HUD shows the colours.
  // The DOM writes come after all canvas drawing, so that no canvas call waits for a style recalc (XTM.WBSps.ca#98).
  updateHudReadout(v, live, L.bufLen);
}
