/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
// ITU-R BS.1770-4 K-weighting filter design parameters.

// Stage 1: high shelf
export const K_SHELF_F0_HZ: f64 = 1500.0;
export const K_SHELF_GAIN_DB: f64 = 4.0;
export const K_SHELF_VB_EXP: f64 = 0.499666774155;

// Stage 2: RLB high pass
export const K_HP_F0_HZ: f64 = 38.0;
export const K_HP_Q: f64 = 0.5;
