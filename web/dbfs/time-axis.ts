/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The lower time axis: the ticks and the time-of-day labels. Only the linear mode has vertical grid lines.
 *
 * Why: the axis is one drawing step of the graph layer. Used by: graph.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { timeModeSpec, isWarpedMode, formatTimeOfDay } from './time-modes';
import { TIME_LABEL_PX, TIME_LABEL_GAP_PX } from './time-axis-band';

/** Draws the time axis of the current time scale. Why: drawGraph draws it under the traces. */
export function drawTimeAxis(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, capSec: number, beta: number, logBetaDenom: number): void {
  const { dpr, padL, padT, plotW, plotH } = L;
  ctx.font = `${Math.round(TIME_LABEL_PX * dpr)}px ui-monospace, "SF Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = v.PAL.textMuted;
  ctx.strokeStyle = v.PAL.gridTime;
  ctx.lineWidth = 1 * dpr;

  // Requirement 56: the log scale also shows the time of day, not "- minutes".
  const spec = timeModeSpec(v.timeMode);
  const timeSteps = spec.steps(capSec, formatTimeOfDay);
  const warped = isWarpedMode(v.timeMode);

  timeSteps.forEach(ts => {
    let x;
    if (!warped) {
      x = Math.round(padL + plotW * (1 - ts.sec / capSec));
    } else {
      const tau = ts.sec / capSec;
      const u = ts.sec === 0 ? 0 : Math.log(1 + beta * tau) / logBetaDenom;
      x = Math.round(padL + plotW * (1 - u));
    }

    // Vertical grid lines: only in the linear mode. The log and super_log modes have none.
    if (spec.verticalGrid) {
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }

    // The tick and the time label on the lower axis.
    ctx.beginPath();
    ctx.moveTo(x, padT + plotH);
    ctx.lineTo(x, padT + plotH + 4 * dpr);
    ctx.stroke();

    // At ts.sec === 0 (NOW on the timeline), the #btnTimelineNowTime badge shows at this tick.
    // Thus the canvas draws no label there.
    if (ts.sec === 0) {
      return;
    }

    ctx.fillText(ts.label, x, padT + plotH + TIME_LABEL_GAP_PX * dpr);
  });
}

/**
 * Gives a key of what drawTimeAxis would draw now: the mode, the span and each label.
 *
 * Why: the GPU path draws the axis on a cached layer (gl-traces.ts glUnder) only when the key changes.
 */
export function timeAxisKey(v: DbfsView, capSec: number, beta: number, logBetaDenom: number): string {
  const steps = timeModeSpec(v.timeMode).steps(capSec, formatTimeOfDay);
  let k = `${v.timeMode}|${capSec}|${beta}|${logBetaDenom}`;
  for (const ts of steps) k += `|${ts.sec}:${ts.label}`;
  return k;
}
