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

// The loudness zone moved to loudness-zone.ts. graph.ts imports it from here.
export { zeroVuDbfs, drawLoudnessZone } from './loudness-zone';

/** Draws the solid reference lines and their labels on top of the graph, with low contrast. Why: the levels need a scale. */
export function drawReferenceLines(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout, grid: GridLevel[], mc: boolean): void {
  const { dpr, padL, plotW, dbToY } = L;
  ctx.save();
  ctx.font = `700 ${L.scaleFont}px ui-monospace, "SF Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.setLineDash([]); // Solid lines.

  // On a short graph (for example a phone in landscape), show fewer lines, so that the labels do not overlap.
  // The bold lines come first. A plain line stays only where there is room. A plain line without room goes fully
  // (the line and the label).
  const minGap = L.scaleFont * 1.25;
  const keptY: number[] = [];
  const showLabel = new Set<number>();
  const ranked = [...grid].sort((p, q) => Number(q.bold) - Number(p.bold));
  for (const g of ranked) {
    const yy = dbToY(g.db);
    if (keptY.every(k => Math.abs(k - yy) >= minGap)) { keptY.push(yy); showLabel.add(g.db); }
  }

  grid.forEach(g => {
    const y = Math.round(dbToY(g.db));
    const isLimeLine = (g.db === LIME_DB); // The line under the hover test (layout.ts limeY).
    if (!showLabel.has(g.db) && !g.bold && !isLimeLine) return; // No room: skip this plain line.

    ctx.save();
    ctx.setLineDash([]); // Solid lines.
    ctx.strokeStyle = isLimeLine && v.isHoveringLime ? '#4ade80' : g.lineCol;
    ctx.lineWidth = isLimeLine ? (v.isHoveringLime ? 2.0 * dpr : 1.2 * dpr) : 1.0 * dpr;

    if (isLimeLine && v.isHoveringLime && !mc) {
      ctx.shadowColor = 'rgba(74, 222, 128, 0.8)';
      ctx.shadowBlur = 6 * dpr;
    }

    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.restore();

    // The label in the left margin.
    ctx.save();
    // Dark themes: a soft shadow makes it easy to read. McCurdy (cream paper): no shadow.
    if (!mc) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 3 * dpr;
    }
    ctx.fillStyle = (g.bold || isLimeLine) ? g.labelCol : (mc ? '#4a4740' : '#94a3b8');
    // Only the number. Its colour tells what it is (STREAM, BROADCAST …).
    if (showLabel.has(g.db)) {
      ctx.fillText(`${g.db > 0 ? '+' : ''}${g.db}`, padL - 10 * dpr, y);
      // Its industry hint below it, in brackets, when the next number below leaves room.
      const hint = hintOf(g);
      const below = y + L.scaleFont * 0.5 + L.hintFont * 0.5;
      if (hint && keptY.every((k) => k <= y + 1 || k - L.scaleFont * 0.4 >= below + L.hintFont * 0.5)) {
        ctx.font = `700 ${L.hintFont}px ui-monospace, "SF Mono", monospace`;
        ctx.fillText(hint, padL - 10 * dpr, below);
      }
    }
    ctx.restore();
  });
  ctx.restore();
  ctx.setLineDash([]);
}
