/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import { kShelf_b0, kShelf_b1, kShelf_b2, kShelf_a1, kShelf_a2, s1_x1_R, s1_x2_R, s1_y1_R, s1_y2_R } from "./state";

// K-weighting stage 1 (high shelf), channel R: one sample in, one sample out.
// @ts-ignore: decorator
@inline
export function kShelfR(x: f64): f64 {
  const y: f64 = kShelf_b0 * x + kShelf_b1 * s1_x1_R + kShelf_b2 * s1_x2_R - kShelf_a1 * s1_y1_R - kShelf_a2 * s1_y2_R;
  s1_x2_R = s1_x1_R; s1_x1_R = x;
  s1_y2_R = s1_y1_R; s1_y1_R = y;
  return y;
}
