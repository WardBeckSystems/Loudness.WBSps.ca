/* Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The minute markers of the timeline: a dashed line, sparkles and the time label at each minute.
 *
 * Why: the markers are a live overlay, drawn on top of the graph in each frame. Used by: render.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { isWarpedMode } from './time-modes';
import { drawSparkle } from './ntp-dots';
import { bpmFeed } from '../../../src/app/bpm-feed';

/** The font that this file last gave to each canvas, and the font as the canvas gives it back. Why: a font set causes a style recalc (XTM#70). */
const fontSeen = new WeakMap<CanvasRenderingContext2D, [string, string]>();
/**
 * Draws a vertical line with sparkles at each minute (:00 s) on the timeline.
 *
 * The line moves with the waveform and is squeezed on the log scale. With a tempo (the BPM module,
 * src/app/bpm-feed.ts), the sparkles flash on the beat of the tempo at their own minute, counted from that minute.
 * They do not use the tempo that plays now (user, 2026-12-04).
 * Why: the minutes give the user a time reference in the history.
 */
export function drawMinuteMarkers(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, nowMs: number): void {
  const { dpr, padL, padT, plotW, plotH, maxX } = L;
  const capSec = v.getActiveSpanSec();
  const beta = v.beta || (v.timeMode === 'super_log' ? 60 : 15);
  const logBetaDenom = v.logBetaDenom || Math.log(1 + beta);
  const warped = isWarpedMode(v.timeMode);

  const isMcCurdy = document.body.classList.contains('theme-mccurdy') ||
                    document.body.classList.contains('theme-mccurdy-light');

  // The max. age of the samples in the ring buffer.
  const maxRecordedAgeSec = (v.count > 0 && v.captureSpeed > 0) ? (v.count / v.captureSpeed) : 0;

  // Find each minute (:00) in the capture window [nowMs - capSec * 1000, nowMs].
  const startMs = nowMs - capSec * 1000;
  const firstMinuteMs = Math.ceil(startMs / 60000) * 60000;
  const lastMinuteMs = Math.floor(nowMs / 60000) * 60000;

  // Set the labels' font once for each frame, before the save/restore of the markers. Each font set on a canvas
  // makes the page calculate its styles first (XTM#70: a trace on 2026-12-11 had 259 forced style recalcs here).
  const font = `bold ${Math.round(9.5 * dpr)}px ui-monospace, "SF Mono", monospace`;
  const seen = fontSeen.get(ctx);
  if (!seen || seen[0] !== font || ctx.font !== seen[1]) { ctx.font = font; fontSeen.set(ctx, [font, ctx.font]); }
  for (let mMs = firstMinuteMs; mMs <= lastMinuteMs; mMs += 60000) {
    const ageSec = (nowMs - mMs) / 1000;
    if (ageSec < 0 || ageSec > capSec) continue;
    // While the buffer fills, do not draw markers older than the recorded history.
    if (v.count < v.bufferSize && ageSec > maxRecordedAgeSec + 0.5) continue;

    // Calculate the x position for the time scale of the scope.
    const tau = Math.max(0, Math.min(1, ageSec / capSec));
    let x: number;
    if (!warped) {
      x = Math.round(padL + plotW * (1 - tau));
    } else {
      const u = tau <= 0.00001 ? 0 : Math.log(1 + beta * tau) / logBetaDenom;
      x = Math.round(padL + plotW * (1 - u));
    }

    if (x < padL || x > maxX) continue;

    ctx.save();

    // 1. The vertical minute line.
    ctx.beginPath();
    ctx.setLineDash([3 * dpr, 3 * dpr]);
    ctx.strokeStyle = isMcCurdy ? 'rgba(185, 28, 28, 0.45)' : 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.0 * dpr;
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. The sparkles on the minute line. They move and flash while the marker moves to the left.
    const hairSparkleCount = 4;
    const bpm = bpmFeed.bpmAt(mMs);
    // The beats since the sparkle's minute, at the tempo of that minute. Each beat is a flash that fades before the next.
    const beats = bpm ? (nowMs - mMs) * bpm / 60000 : 0;
    const burst = bpm ? Math.exp(-(beats - Math.floor(beats)) * 5) : 0;
    for (let h = 0; h < hairSparkleCount; h++) {
      const seedH = h * 79 + (mMs % 10000);
      // With a tempo, the sparkles climb one plot height in four bars (16 beats), one beat apart.
      const progress = bpm ? (((beats + h * 4) / 16 + seedH * 0.15) % 1.0) : ((nowMs * 0.0004 + seedH * 0.15) % 1.0);
      const hy = padT + plotH * (1 - progress);
      const flickerH = bpm ? -0.2 + 1.2 * burst : Math.sin(nowMs * 0.006 + seedH);
      if (flickerH > -0.2) {
        const hSize = (1.8 + (flickerH + 0.2) * 1.5) * dpr;
        const hCol = isMcCurdy
          ? ((h % 3 === 0) ? '#b91c1c' : ((h % 3 === 1) ? '#d97706' : '#78350f'))
          : ((h % 3 === 0) ? '#38bdf8' : ((h % 3 === 1) ? '#facc15' : '#ffffff'));
        const hRot = nowMs * 0.002 * (h % 2 === 0 ? 1 : -1) + seedH;
        drawSparkle(ctx, x, hy, hSize, (flickerH + 0.3) * 0.75, hCol, hRot);
      }
    }

    // 3. The minute tick and the time of day on the lower axis.
    const d = new Date(mMs);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const timeLabel = `${hh}:${mm}:${ss}`;

    ctx.strokeStyle = isMcCurdy ? 'rgba(185, 28, 28, 0.7)' : 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(x, padT + plotH);
    ctx.lineTo(x, padT + plotH + 5 * dpr);
    ctx.stroke();

    // Draw the label only when it is far enough from the edges.
    if (maxX - x > 32 * dpr && x - padL > 24 * dpr) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isMcCurdy ? '#7f1d1d' : '#38bdf8';
      ctx.fillText(timeLabel, x, padT + plotH + 6 * dpr);
    }

    ctx.restore();
  }
}
