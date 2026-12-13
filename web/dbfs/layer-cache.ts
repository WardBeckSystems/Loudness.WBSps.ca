/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Canvases drawn once and copied in each frame: a layer is drawn again only when its key (size, pixel ratio, theme,
 * the levels it shows …) changes.
 *
 * Why: XTM.WBSps.ca#113 (GPU audit 3.3): the glows of the reference lines, their labels, the DR's threshold lines and
 * the watermark flags were drawn with shadowBlur in each frame: a blur on each frame of a scope that is always on
 * screen. Now only the builders (the `build…` functions given to cachedLayer) set shadowBlur, on the cached canvas.
 * Used by: reference-lines.ts, loudness-zone.ts, watermark-marks.ts, phase-plot.ts (the GPU path's labels).
 */

/** One cached layer: its canvas and the key it was drawn for. */
interface Layer { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null; key: string }

/** The layers, by owner (a scope, or a module's own object) and name. */
const layers = new WeakMap<object, Map<string, Layer>>();

/**
 * Gives the layer `name` of `owner`, w × h device px, drawn by build when the key changed (or the first time);
 * null when no 2D context can be had.
 *
 * Why: the caller copies the canvas with drawImage in each frame; build runs only on a change.
 */
export function cachedLayer(owner: object, name: string, key: string, w: number, h: number,
                            build: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
  let byName = layers.get(owner);
  if (!byName) { byName = new Map(); layers.set(owner, byName); }
  let l = byName.get(name);
  if (!l) {
    const cv = document.createElement('canvas');
    l = { cv, ctx: cv.getContext('2d', { alpha: true }), key: '' };
    byName.set(name, l);
  }
  if (!l.ctx || w < 1 || h < 1) return null;
  const fullKey = `${w}x${h}|${key}`;
  if (l.key !== fullKey) {
    if (l.cv.width !== w || l.cv.height !== h) { l.cv.width = w; l.cv.height = h; } // A new size also resets the state.
    else { l.ctx.setTransform(1, 0, 0, 1, 0, 0); l.ctx.clearRect(0, 0, w, h); }
    l.ctx.save();
    build(l.ctx);
    l.ctx.restore();
    l.key = fullKey;
  }
  return l.cv;
}
