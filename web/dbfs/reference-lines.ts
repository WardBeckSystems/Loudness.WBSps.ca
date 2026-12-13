/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The solid reference lines and their labels in the left margin, drawn on top of the traces.
 *
 * Why: the grid is the last drawing step of the graph layer. It is a separate file from the loudness zone
 * (loudness-zone.ts), which follows the DR knob. Used by: graph.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { hintOf, LIME_DB, type GridLevel } from './grid-levels';
import { cachedLayer } from './layer-cache';

// The loudness zone moved to loudness-zone.ts. graph.ts imports it from here.
export { zeroVuDbfs, drawLoudnessZone } from './loudness-zone';

/** The levels that show and the ones that keep their label. Why: the lines and the cached labels use the same choice. */
function visibleLevels(L: ScopeLayout, grid: GridLevel[]): { shown: GridLevel[]; showLabel: Set<number>; keptY: number[] } {
  // On a short graph (for example a phone in landscape), show fewer lines, so that the labels do not overlap.
  // The bold lines come first. A plain line stays only where there is room. A plain line without room goes fully
  // (the line and the label).
  const minGap = L.scaleFont * 1.25;
  const keptY: number[] = [];
  const showLabel = new Set<number>();
  const ranked = [...grid].sort((p, q) => Number(q.bold) - Number(p.bold));
  for (const g of ranked) {
    const yy = L.dbToY(g.db);
    if (keptY.every(k => Math.abs(k - yy) >= minGap)) { keptY.push(yy); showLabel.add(g.db); }
  }
  const shown = grid.filter((g) => showLabel.has(g.db) || g.bold || g.db === LIME_DB);
  return { shown, showLabel, keptY };
}

/**
 * Draws the solid reference lines and their labels on top of the graph, with low contrast. Why: the levels need a scale.
 *
 * XTM.WBSps.ca#113: no shadowBlur in each frame. The plain lines are stroked in each frame (no shadow); the lime line's
 * hover glow and the labels in the left margin (with their soft shadows) are cached sprites, drawn again only when the
 * size, the pixel ratio, the theme (McCurdy or not) or the levels that show change.
 */
export function drawReferenceLines(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, grid: GridLevel[], mc: boolean): void {
  const { dpr, padL, plotW, dbToY } = L;
  const vis = visibleLevels(L, grid);
  const glow = v.isHoveringLime && !mc;
  ctx.save();
  ctx.setLineDash([]); // Solid lines.
  for (const g of vis.shown) {
    const y = Math.round(dbToY(g.db));
    const isLimeLine = (g.db === LIME_DB); // The line under the hover test (layout.ts limeY).
    if (isLimeLine && glow) {
      const pad = Math.ceil(14 * dpr);
      const sprite = cachedLayer(v, 'lime-glow', `${dpr}|${plotW}`, Math.ceil(plotW) + 2 * pad, 2 * pad, (c) => buildLimeGlow(c, dpr, plotW, pad));
      if (sprite) ctx.drawImage(sprite, padL - pad, y - pad);
      continue;
    }
    ctx.strokeStyle = isLimeLine && v.isHoveringLime ? '#4ade80' : g.lineCol;
    ctx.lineWidth = isLimeLine ? (v.isHoveringLime ? 2.0 * dpr : 1.2 * dpr) : 1.0 * dpr;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
  }
  ctx.restore();
  // The labels: the left margin, from a cached sprite.
  const key = [dpr, padL, L.padT, L.plotH, L.H, L.scaleFont, L.hintFont, mc ? 1 : 0, vis.shown.map((g) => g.db).join(',')].join('|');
  const labels = cachedLayer(v, 'scale-labels', key, Math.ceil(padL), L.H, (c) => buildLabels(c, L, vis, mc));
  if (labels) ctx.drawImage(labels, 0, 0);
}

/** Draws the lime line, lit, with its glow, along the middle of the sprite (pad from each edge). Why: the hover glow, cached. */
function buildLimeGlow(ctx: CanvasRenderingContext2D, dpr: number, plotW: number, pad: number): void {
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 2.0 * dpr;
  ctx.shadowColor = 'rgba(74, 222, 128, 0.8)';
  ctx.shadowBlur = 6 * dpr;
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(pad + plotW, pad);
  ctx.stroke();
}

/** Draws the scale's numbers and their industry hints (with their soft shadows) on the cached margin sprite. */
function buildLabels(ctx: CanvasRenderingContext2D, L: ScopeLayout, vis: ReturnType<typeof visibleLevels>, mc: boolean): void {
  const { dpr, padL, dbToY } = L;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  // Dark themes: a soft shadow makes it easy to read. McCurdy (cream paper): no shadow.
  if (!mc) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 3 * dpr;
  }
  for (const g of vis.shown) {
    if (!vis.showLabel.has(g.db)) continue;
    const y = Math.round(dbToY(g.db));
    const isLimeLine = (g.db === LIME_DB);
    ctx.fillStyle = (g.bold || isLimeLine) ? g.labelCol : (mc ? '#4a4740' : '#94a3b8');
    // Only the number. Its colour tells what it is (STREAM, BROADCAST …).
    ctx.font = `700 ${L.scaleFont}px ui-monospace, "SF Mono", monospace`;
    ctx.fillText(`${g.db > 0 ? '+' : ''}${g.db}`, padL - 10 * dpr, y);
    // Its industry hint below it, in brackets, when the next number below leaves room.
    const hint = hintOf(g);
    const below = y + L.scaleFont * 0.5 + L.hintFont * 0.5;
    if (hint && vis.keptY.every((k) => k <= y + 1 || k - L.scaleFont * 0.4 >= below + L.hintFont * 0.5)) {
      ctx.font = `700 ${L.hintFont}px ui-monospace, "SF Mono", monospace`;
      ctx.fillText(hint, padL - 10 * dpr, below);
    }
  }
}
