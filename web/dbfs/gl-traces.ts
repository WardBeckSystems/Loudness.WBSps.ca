/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The scope's traces on the GPU: each trace's line and fill as triangles in a GlBatch (WebGL2), on a canvas of its
 * own stacked in the page between an "under" canvas (the background and the time axis) and the shown canvas (the
 * phase labels, the loudness zone, the reference lines and the live overlays).
 *
 * Why: XTM.WBSps.ca#113 (GPU audit 3.3): the scope used 40-60 ms of the main thread in each second in every view (the
 * quad layout keeps it on screen); each trace was a 2D path of one point for each pixel column, recorded on the main
 * thread and drawn again by the GPU process. Here the points are sampled as before (sampleCurve, samplePhase) and
 * sent in one buffer for each paint. The layers are stacked in the page and not copied into the 2D graph canvas: a
 * drawImage of the WebGL canvas cost as much main-thread time as the 2D paths it replaced (perf-launch --gpu
 * --live-read: render + graph self time 140-174 ms without it, 297-311 ms with it). Used by: graph.ts, traces.ts.
 *
 * The 2D path stays: `GlBatch.on` gives null without WebGL2 on a GPU (software WebGL is slower than the 2D canvas),
 * and a frame while the context is lost is drawn in 2D (the stacked layers are hidden). Each paint is one GlBatch
 * batch, so a pixel that two segments of one line cover is painted one time, as a 2D stroke paints it. A fade gradient
 * (requirement 14) is drawn in FADE_STEPS alpha steps.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import type { TraceWindow } from './trace-window';
import { fadeInfo } from './trace-styles';
import { sampleCurve } from './draw-curve';
import { samplePhase, phaseBand, phaseColour } from './phase-plot';
import { drawTimeAxis, timeAxisKey } from './time-axis';
import { GlBatch, Tris } from '../../../src/views/xtm/lib/gl-batch';

/** The alpha steps of a fade gradient. Why: 16 steps of a faint fill or line show no bands. */
const FADE_STEPS = 16;

/** The GPU state of one scope: its WebGL canvas and renderer, and the sampled ys of this frame. */
export interface GlScope {
  gl: GlBatch;
  /** The under layer in the page (the background and the time axis), and its off-screen copy where it is drawn. */
  under: HTMLCanvasElement;
  underBuf: HTMLCanvasElement;
  /** The key the under layer was drawn for. Why: it is drawn again only when it changes (a time label: once a second). */
  underKey: string;
  /** True while the stacked layers show (the GPU path). */
  shown: boolean;
  /** The ys of each history sampled in this frame (the loudness is drawn four times from one sampling). */
  ys: Map<Float32Array, Float32Array>;
  /** The histories sampled in this frame. Why: begin() empties it, the buffers in ys stay. */
  fresh: Set<Float32Array>;
}

/** The GPU state of each scope, or null when it has none (decided once: a canvas keeps its first kind of context). */
const scopes = new WeakMap<DbfsView, GlScope | null>();
/** The triangle lists, kept between frames: one for a solid paint, FADE_STEPS for a faded one. */
const solid = new Tris();
const steps = Array.from({ length: FADE_STEPS }, () => new Tris());
/** The ys of the phase trace. */
let phaseYs: Float32Array = new Float32Array(2048);

/** Makes a canvas that lies exactly under the shown canvas (the same CSS box), hidden until the GPU path draws. */
function layerCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;';
  c.hidden = true;
  c.setAttribute('aria-hidden', 'true');
  return c;
}

/**
 * Gives the GPU state of the scope, or null for the 2D path. The first call makes the two stacked canvases and puts
 * them before the shown canvas (which is position: relative, so it paints on top of them).
 *
 * Why: the shown canvas and its graph canvas keep their 2D contexts (text, the overlays). It marks the shown canvas
 * with data-gl="webgl2" or "2d" (once), so a test can tell the path.
 */
export function glScope(v: DbfsView): GlScope | null {
  let s = scopes.get(v);
  if (s === undefined) {
    s = null;
    const shownCv = v.canvas, parent = shownCv?.parentElement;
    if (shownCv && parent) {
      // The context is made in the background (async): asked at once, a new context blocked the main thread approx.
      // 200 ms at launch (perf-launch --gpu). The scope draws in 2D for the first 0.6 s.
      const cv = layerCanvas();
      const gl = GlBatch.on(cv, { async: true });
      if (gl) {
        const under = layerCanvas();
        parent.insertBefore(under, shownCv);
        parent.insertBefore(cv, shownCv);
        shownCv.style.position = 'relative';
        s = { gl, under, underBuf: document.createElement('canvas'), underKey: '', shown: false, ys: new Map(), fresh: new Set() };
      }
      shownCv.dataset.gl = s ? 'webgl2' : '2d';
    }
    scopes.set(v, s);
  }
  return s;
}

/** Shows or hides the stacked layers (a DOM write only on a change). Why: the 2D path draws the whole graph itself. */
export function glShow(s: GlScope | null, on: boolean): void {
  if (!s || s.shown === on) return;
  s.shown = on;
  s.under.hidden = !on;
  s.gl.cv.hidden = !on;
}

/**
 * Starts the GPU layer of W × H device px (cleared to transparent). Gives false when it cannot draw (the context is
 * lost): the caller then draws in 2D.
 */
export function glBegin(s: GlScope, L: ScopeLayout): boolean {
  s.fresh.clear();
  return s.gl.begin(L.W, L.H);
}

/**
 * Draws the under layer when its key changed: the translucent background and the time axis, drawn on the off-screen
 * copy and then copied once into the page.
 *
 * Why: a font set or a text draw on a canvas in the page makes the page calculate its styles first (XTM.WBSps.ca#98).
 */
export function glUnder(s: GlScope, v: DbfsView, L: ScopeLayout, capSec: number, beta: number, logBetaDenom: number): void {
  const mcPaper = document.body.classList.contains('theme-mccurdy');
  const key = [L.W, L.H, L.dpr, L.padL, L.padT, L.plotW, L.plotH, v.PAL.bg, v.PAL.textMuted, v.PAL.gridTime, mcPaper ? 1 : 0,
    timeAxisKey(v, capSec, beta, logBetaDenom)].join('|');
  if (key === s.underKey) return;
  s.underKey = key;
  const buf = s.underBuf;
  if (buf.width !== L.W || buf.height !== L.H) { buf.width = L.W; buf.height = L.H; }
  const b = buf.getContext('2d', { alpha: true });
  if (!b) return;
  b.clearRect(0, 0, L.W, L.H);
  // The same as drawGraph's 2D background: translucent, McCurdy paper solid.
  b.globalAlpha = mcPaper ? 1 : 0.55;
  b.fillStyle = v.PAL.bg;
  b.fillRect(0, 0, L.W, L.H);
  b.globalAlpha = 1;
  drawTimeAxis(v, b, L, capSec, beta, logBetaDenom);
  const u = s.under;
  if (u.width !== L.W || u.height !== L.H) { u.width = L.W; u.height = L.H; }
  const uc = u.getContext('2d', { alpha: true });
  if (!uc) return;
  uc.clearRect(0, 0, L.W, L.H);
  uc.drawImage(buf, 0, 0);
}

/** Gives the ys of a history in this frame, sampled one time. */
function ysOf(s: GlScope, v: DbfsView, L: ScopeLayout, win: TraceWindow, hist: Float32Array, histNorm: Float32Array | null): Float32Array {
  let ys = s.ys.get(hist);
  if (!ys || !s.fresh.has(hist)) {
    ys = sampleCurve(v, L, win, hist, histNorm, ys ?? new Float32Array(2048));
    s.ys.set(hist, ys);
    s.fresh.add(hist);
  }
  return ys;
}

/**
 * Adds the line segment of column c (from x to x - 1) to t. The segment is longer by half the width at each joint,
 * so that the corners close as a 2D stroke's joins do; the two ends of the trace stay butt ends.
 */
function segment(t: Tris, x: number, y0: number, y1: number, w: number, first: boolean, last: boolean): void {
  const dy = y1 - y0, len = Math.hypot(1, dy);
  const ex = (-1 / len) * w / 2, ey = (dy / len) * w / 2;
  const ax = first ? x : x - ex, ay = first ? y0 : y0 - ey;
  const bx = last ? x - 1 : x - 1 + ex, by = last ? y1 : y1 + ey;
  t.line(ax, ay, bx, by, w);
}

/**
 * Paints a line (w > 0) or a fill to yFloor (w = 0) through the ys, in a CSS colour or a fade gradient.
 *
 * Why: one function for each kind of paint; a gradient splits the columns into alpha steps.
 */
function paint(g: GlBatch, ys: Float32Array, maxX: number, numCols: number, p: string | CanvasGradient, w: number, yFloor: number): void {
  const fade = typeof p === 'string' ? null : fadeInfo.get(p);
  if (typeof p !== 'string' && !fade) return; // A gradient that fadeGrad did not make: nothing to draw it with.
  if (fade) for (const t of steps) t.clear(); else solid.clear();
  const span = fade ? Math.max(1e-6, fade.x1 - fade.x0) : 1;
  for (let c = 0; c < numCols; c++) {
    const x = maxX - c;
    let t = solid;
    if (fade) {
      // The gradient: transparent left of x0, full right of x1 (its end colours pad out), linear between.
      const f = (x - 0.5 - fade.x0) / span;
      const k = Math.round(Math.max(0, Math.min(1, f)) * (FADE_STEPS - 1));
      if (k === 0) continue;
      t = steps[k]!;
    }
    const y0 = ys[c]!, y1 = ys[c + 1]!;
    if (w > 0) segment(t, x, y0, y1, w, c === 0, c === numCols - 1);
    else t.quad(x, y0, x - 1, y1, x - 1, yFloor, x, yFloor);
  }
  if (!fade) { g.fill(solid, p as string); return; }
  const col = `rgb(${fade.rgb})`;
  for (let k = 1; k < FADE_STEPS; k++) g.fill(steps[k]!, col, fade.alpha * k / (FADE_STEPS - 1));
}

/**
 * Draws one history trace on the GPU: the line, then the fill to the floor, as drawCurve does on a 2D context.
 *
 * Why: traces.ts gives the same arguments to this or to drawCurve.
 */
export function glCurve(
  s: GlScope, v: DbfsView, L: ScopeLayout, win: TraceWindow, hist: Float32Array,
  stroke: string | CanvasGradient | null, fill: string | CanvasGradient | null, lineW: number, doFill: boolean, histNorm: Float32Array | null
): void {
  const { maxX } = L;
  if (win.minX >= maxX) return;
  const numCols = maxX - win.minX;
  const ys = ysOf(s, v, L, win, hist, histNorm);
  if (stroke) paint(s.gl, ys, maxX, numCols, stroke, lineW * L.dpr, 0);
  if (doFill && fill) paint(s.gl, ys, maxX, numCols, fill, 0, L.padT + L.plotH);
}

/**
 * Draws the phase plot on the GPU: the band, its dashed guide lines, the trace's line and its solid fill from 0° up.
 * Its labels are drawn on the shown canvas (drawPhaseLabels).
 *
 * Why: the GPU form of drawPhasePlot, in its order.
 */
export function glPhase(s: GlScope, v: DbfsView, L: ScopeLayout, win: TraceWindow, mc: boolean): void {
  const { maxX, dpr, padL, plotW } = L;
  if (win.minX >= maxX) return;
  const numCols = maxX - win.minX;
  const col = phaseColour(v);
  const { yTop, yBot, degToY } = phaseBand(L);
  solid.clear().quad(padL, yTop, padL + plotW, yTop, padL + plotW, yBot, padL, yBot);
  s.gl.fill(solid, col, mc ? 0.07 : 0.06);
  // The guides: 1 px dashes of 3 px with gaps of 4 px (the 2D setLineDash), at 0°, 90° and 180°.
  solid.clear();
  for (const d of [0, 90, 180]) {
    const y = Math.round(degToY(d)) + 0.5;
    for (let x = padL; x < padL + plotW; x += 7 * dpr) {
      const x1 = Math.min(padL + plotW, x + 3 * dpr);
      solid.quad(x, y - dpr / 2, x1, y - dpr / 2, x1, y + dpr / 2, x, y + dpr / 2);
    }
  }
  s.gl.fill(solid, col, 0.4);
  phaseYs = samplePhase(v, L, win, phaseYs);
  paint(s.gl, phaseYs, maxX, numCols, col, 1.4 * L.dpr, 0);
  paint(s.gl, phaseYs, maxX, numCols, v.PAL.fillPhaseSolid ?? col, 0, phaseBand(L).yBot);
}
