/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { isWarpedMode } from './time-modes';
import { watermarkFeed, type WatermarkDetection } from '../../../src/app/watermark-feed';

/* Nielsen watermark markers along the top of the loudness scope: a green tick where each was
   found; hover shows the code, a click pins the card with every field (watermark-card.ts). */

export interface VisibleWatermark { d: WatermarkDetection; x: number; y: number; radius: number }

const visible: VisibleWatermark[] = [];
let hovered: WatermarkDetection | null = null;

export function setHoveredWatermark(d: WatermarkDetection | null): void { hovered = d; }

export function watermarkHit(x: number, y: number): VisibleWatermark | null {
  for (let i = visible.length - 1; i >= 0; i--) {
    const m = visible[i];
    if (Math.abs(x - m.x) <= m.radius && Math.abs(y - m.y) <= m.radius * 1.6) return m;
  }
  return null;
}

function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.body).getPropertyValue(name).trim();
  return v || fallback;
}

export function drawWatermarkMarks(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, nowMs: number): void {
  visible.length = 0;
  const capSec = v.getActiveSpanSec();
  const list = watermarkFeed.recent(capSec * 1000);
  if (!list.length) return;
  const { dpr, padL, padT, plotW, plotH, maxX } = L;
  const beta = v.beta || (v.timeMode === 'super_log' ? 60 : 15);
  const logBetaDenom = v.logBetaDenom || Math.log(1 + beta);
  const warped = isWarpedMode(v.timeMode);
  const green = token('--accent-green', '#22c55e');
  const y = Math.round(padT + 9 * dpr);

  for (const d of list) {
    const ageSec = (nowMs - watermarkFeed.localMs(d)) / 1000;
    if (ageSec < 0 || ageSec > capSec) continue;
    const tau = Math.max(0, Math.min(1, ageSec / capSec));
    const u = !warped ? tau : (tau <= 0.00001 ? 0 : Math.log(1 + beta * tau) / logBetaDenom);
    const x = Math.round(padL + plotW * (1 - u));
    if (x < padL || x > maxX) continue;
    visible.push({ d, x, y, radius: 8 * dpr });
    const hot = hovered === d;

    ctx.save();
    // hairline down the plot: where in the loudness the code sits
    ctx.strokeStyle = green;
    ctx.globalAlpha = hot ? 0.85 : 0.28;
    ctx.lineWidth = (hot ? 1.5 : 1) * dpr;
    ctx.setLineDash([2 * dpr, 3 * dpr]);
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y + 6 * dpr);
    ctx.lineTo(x + 0.5, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    // the flag: a lit green "N"
    ctx.globalAlpha = 1;
    ctx.shadowColor = green;
    ctx.shadowBlur = (hot ? 10 : 6) * dpr;
    ctx.fillStyle = green;
    const s = (hot ? 7 : 6) * dpr;
    ctx.beginPath();
    ctx.roundRect(x - s, y - s, 2 * s, 2 * s, 2 * dpr);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#04140a';
    ctx.font = `bold ${Math.round(9 * dpr)}px ui-monospace, "SF Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', x, y + 0.5 * dpr);
    ctx.restore();
  }
}
