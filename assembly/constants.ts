/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
// LUFS integration windows and scale (ITU-R BS.1770-4 / EBU R128).
export const LUFS_MOMENTARY_TAU_S: f64 = 0.400; // 400ms momentary window
export const LUFS_SHORT_TERM_TAU_S: f64 = 3.000; // 3.0s short-term window
export const LUFS_OFFSET: f64 = -0.691;
export const LUFS_FLOOR: f64 = -70.0;
export const LUFS_POWER_GATE: f64 = 1e-12;
