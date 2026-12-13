/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The stroke and fill styles of each peak trace: the solid palette colours, or gradients that fade at the left
 * edge (requirement 14).
 *
 * Why: the styles change only with the fade setting. Used by: graph.ts, traces.ts (the type).
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';

/** A canvas paint: a colour or a gradient. */
type Paint = string | CanvasGradient;

/** The paints of the four peak traces and the loudness fill. Why: drawTraces takes them in one object. */
export interface TraceStyles {
  strokeA: Paint; fillA: Paint;
  strokeB: Paint; fillB: Paint;
  strokeSum: Paint; fillSum: Paint;
  strokeDiff: Paint; fillDiff: Paint;
  fillLufs: string;
  doFade: boolean;
}

/** What a fade gradient is made of: the colour 'r, g, b', its alpha at x1, and the fade from x0 (transparent) to x1. */
export interface FadeInfo { rgb: string; alpha: number; x0: number; x1: number }
/**
 * The parts of each fade gradient that fadeGrad made.
 *
 * Why: a CanvasGradient cannot be read back, and the WebGL path (gl-traces.ts) draws the same fade in alpha steps.
 */
export const fadeInfo = new WeakMap<CanvasGradient, FadeInfo>();

/** Gives a gradient from transparent (x0) to the colour rgb at alpha (x1). Why: the faded traces use it. */
function fadeGrad(ctx: CanvasRenderingContext2D, x0: number, x1: number, rgb: string, alpha: string): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(1, `rgba(${rgb}, ${alpha})`);
  fadeInfo.set(g, { rgb, alpha: Number(alpha), x0, x1 });
  return g;
}

/** Gives the paints of the traces for this frame. Why: drawGraph calls it before drawTraces. */
export function computeTraceStyles(v: DbfsView, ctx: CanvasRenderingContext2D, L: ScopeLayout): TraceStyles {
  // The fade distance (requirement 14). When the fade is off or the slider is at 100 %, nothing fades.
  const doFade = v.enableFade && (v.hfFadeDistance < 100);
  const fillLufs = v.PAL.fillLufs;

  if (doFade) {
    const fadeDistancePct = Math.max(10, Math.min(95, v.hfFadeDistance || 50));
    const fadeFrac = fadeDistancePct / 100;
    const xFade0 = Math.round(L.padL + L.plotW * (1 - fadeFrac));
    const xFade1 = Math.round(L.padL + L.plotW * (1 - fadeFrac * 0.5));
    return {
      strokeA: fadeGrad(ctx, xFade0, xFade1, '255, 255, 255', '1'),
      fillA: fadeGrad(ctx, xFade0, xFade1, '255, 255, 255', '0.08'),
      strokeB: fadeGrad(ctx, xFade0, xFade1, '239, 68, 68', '1'),
      fillB: fadeGrad(ctx, xFade0, xFade1, '239, 68, 68', '0.08'),
      strokeSum: fadeGrad(ctx, xFade0, xFade1, '34, 197, 94', '1'),
      fillSum: fadeGrad(ctx, xFade0, xFade1, '34, 197, 94', '0.09'),
      strokeDiff: fadeGrad(ctx, xFade0, xFade1, '6, 182, 212', '1'),
      fillDiff: fadeGrad(ctx, xFade0, xFade1, '6, 182, 212', '0.08'),
      fillLufs,
      doFade
    };
  }

  // 100 % or the fade is off: solid colours across the full display.
  return {
    strokeA: v.PAL.lineL, fillA: v.PAL.fillL,
    strokeB: v.PAL.lineR, fillB: v.PAL.fillR,
    strokeSum: v.PAL.lineSum, fillSum: v.PAL.fillSum,
    strokeDiff: v.PAL.lineDiff, fillDiff: v.PAL.fillDiff,
    fillLufs,
    doFade
  };
}
