/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';

/* Plot geometry for one frame: margins, plot box, dB -> y mapping and the lime (-18 dBFS) line. */

import { GRID_DBS, hintOf } from './grid-levels';

/** characters in the longest hint, its brackets too */
const LONGEST_HINT = Math.max(...GRID_DBS.map((g) => hintOf(g).length));

export interface ScopeLayout {
  W: number;
  H: number;
  dpr: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  maxX: number;
  limeY: number;
  bufLen: number;
  dbToY: (db: number) => number;
  /** the scale's numbers, px (device): they grow with the scope, and the left margin with them */
  scaleFont: number;
  /** the industry hints under the numbers, "(BROADCAST)" … px (device) */
  hintFont: number;
}

// a really small phone (user, 2026-12-11: "when really really small on a phone the rack screws and module names should
// disappear"): the tops and feet are gone (css/components/wbs-modules.css, same query), the plot takes their room
const TINY = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse) and (max-height: 500px), (pointer: coarse) and (max-width: 500px)') : null;

export function computeLayout(v: DbfsView): ScopeLayout {
  const W = v.w;
  const H = v.h;
  const dpr = v.dpr || 1;

  const padR = 28 * dpr;
  // the scope is modules now (user, 2026-12-06: "the loudness analyzer should be modular now"): the plot clears each
  // module's top (WBS · screw · model) and its foot (dbfs-modules.css)
  const tiny = TINY?.matches ?? false;
  const padT = (18 + (tiny ? 0 : 22)) * dpr;
  const padB = (26 + (tiny ? 0 : 24)) * dpr;
  // The scale is numbers only, as tall as a 4 dB step allows (10 … 30 px), and the left margin as wide as they need
  // (user, 2026-12-05: "the scale and the text of the scale should become numbers and the legend key should grow
  // with it as needed"): "-24" is three characters of a monospace about 0.62 em wide.
  // half the size it was (user, 2026-12-05: "half the size of these")
  const scaleFont = Math.round(Math.max(7 * dpr, Math.min(15 * dpr, (H - padT - padB) / 16.5 * 0.35)));
  // the industry hints back under their numbers, in brackets (user, 2026-12-05: "i miss the industry hints here. put
  // them below in brackets"): smaller, and the margin as wide as the longest of them too
  const hintFont = Math.round(Math.max(6 * dpr, scaleFont * 0.5));
  const padL = Math.round(Math.max(scaleFont * 0.62 * 3, hintFont * 0.62 * LONGEST_HINT) + 22 * dpr);
  const plotW = Math.max(10, W - padL - padR);
  const plotH = Math.max(10, H - padT - padB);

  // dB to Y mapping (-60 dBFS at bottom, up to +6.02 dBFS at top for true summed signals)
  const minScaleDb = -60.0;
  const maxScaleDb = 6.0;
  const rangeScaleDb = maxScaleDb - minScaleDb; // 66 dB
  const dbToY = (db: number): number => padT + plotH * (1 - (Math.max(minScaleDb, Math.min(maxScaleDb, db)) - minScaleDb) / rangeScaleDb);
  const maxX = Math.round(padL + plotW);
  const limeY = Math.round(dbToY(-18));
  const bufLen = v.bufferSize;

  return { W, H, dpr, padL, padR, padT, padB, plotW, plotH, maxX, limeY, bufLen, dbToY, scaleFont, hintFont };
}
