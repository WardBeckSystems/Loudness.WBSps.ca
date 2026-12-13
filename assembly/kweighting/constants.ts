/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The design values of the ITU-R BS.1770-4 K-weighting filters.
 *
 * Why: initBs1770Filters calculates the coefficients from these values for each sample rate.
 * Used by: initBs1770Filters.ts.
 */

// Stage 1: the high shelf.
/** The frequency of the shelf, in Hz. Why: the BS.1770 value. */
export const K_SHELF_F0_HZ: f64 = 1500.0;
/** The gain of the shelf, in dB. Why: the BS.1770 value. */
export const K_SHELF_GAIN_DB: f64 = 4.0;
/** The exponent that gives Vb from Vh. Why: it makes the shelf match the BS.1770 coefficients at 48 kHz. */
export const K_SHELF_VB_EXP: f64 = 0.499666774155;

// Stage 2: the RLB high pass.
/** The frequency of the RLB high pass, in Hz. Why: the BS.1770 value. */
export const K_HP_F0_HZ: f64 = 38.0;
/** The Q of the RLB high pass. Why: the BS.1770 value. */
export const K_HP_Q: f64 = 0.5;
