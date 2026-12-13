/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The coefficients of the ITU-R BS.1770-4 K-weighting filters and the filter state of each channel.
 *
 * Why: AssemblyScript has no module object. The filter functions read and write these globals.
 * Used by: initBs1770Filters.ts, kShelfL.ts, kShelfR.ts, kHighPassL.ts, kHighPassR.ts.
 * Names: b0 … a2 are the biquad coefficients. x1, x2 are the last two inputs, y1, y2 the last two outputs.
 */

// Stage 1 (the high shelf). The default values are the coefficients for 48 kHz.
/** Shelf coefficient b0. Why: the filter uses it before initBs1770Filters runs. */
export let kShelf_b0: f64 = 1.53512485958697;
/** Shelf coefficient b1. Why: see kShelf_b0. */
export let kShelf_b1: f64 = -2.69169618940638;
/** Shelf coefficient b2. Why: see kShelf_b0. */
export let kShelf_b2: f64 = 1.19839281085285;
/** Shelf coefficient a1. Why: see kShelf_b0. */
export let kShelf_a1: f64 = -1.69065929318241;
/** Shelf coefficient a2. Why: see kShelf_b0. */
export let kShelf_a2: f64 = 0.73248077421585;

export let s1_x1_L: f64 = 0.0;
export let s1_x2_L: f64 = 0.0;
export let s1_y1_L: f64 = 0.0;
export let s1_y2_L: f64 = 0.0;

export let s1_x1_R: f64 = 0.0;
export let s1_x2_R: f64 = 0.0;
export let s1_y1_R: f64 = 0.0;
export let s1_y2_R: f64 = 0.0;

// Stage 2 (the RLB high pass).
/** High-pass coefficient b0. Why: the filter uses it before initBs1770Filters runs. */
export let kHp_b0: f64 = 1.0;
/** High-pass coefficient b1. Why: see kHp_b0. */
export let kHp_b1: f64 = -2.0;
/** High-pass coefficient b2. Why: see kHp_b0. */
export let kHp_b2: f64 = 1.0;
/** High-pass coefficient a1. Why: see kHp_b0. */
export let kHp_a1: f64 = -1.99004745483398;
/** High-pass coefficient a2. Why: see kHp_b0. */
export let kHp_a2: f64 = 0.99007225036621;

export let s2_x1_L: f64 = 0.0;
export let s2_x2_L: f64 = 0.0;
export let s2_y1_L: f64 = 0.0;
export let s2_y2_L: f64 = 0.0;

export let s2_x1_R: f64 = 0.0;
export let s2_x2_R: f64 = 0.0;
export let s2_y1_R: f64 = 0.0;
export let s2_y2_R: f64 = 0.0;
