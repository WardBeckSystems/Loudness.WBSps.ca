/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * K-weighting stage 2 of channel L.
 *
 * Why: one function in each file (the rule of this assembly/ folder). Used by the XTM assembly/core/processBlock.ts.
 */
import { kHp_b0, kHp_b1, kHp_b2, kHp_a1, kHp_a2, s2_x1_L, s2_x2_L, s2_y1_L, s2_y2_L } from "./state";

/** K-weighting stage 2 (the RLB high pass) of channel L: one sample in, one sample out. Why: processBlock filters each sample before the LUFS integrator. */
// @ts-ignore: decorator
@inline
export function kHighPassL(x: f64): f64 {
  const y: f64 = kHp_b0 * x + kHp_b1 * s2_x1_L + kHp_b2 * s2_x2_L - kHp_a1 * s2_y1_L - kHp_a2 * s2_y2_L;
  s2_x2_L = s2_x1_L; s2_x1_L = x;
  s2_y2_L = s2_y1_L; s2_y1_L = y;
  return y;
}
