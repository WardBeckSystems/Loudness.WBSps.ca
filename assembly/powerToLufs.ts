/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import { LUFS_OFFSET, LUFS_FLOOR, LUFS_POWER_GATE } from "./constants";

// Mean-square power -> LUFS (floored at -70).
// @ts-ignore: decorator
@inline
export function powerToLufs(z: f64): f64 {
  return (z > LUFS_POWER_GATE) ? LUFS_OFFSET + 10.0 * Math.log10(z) : LUFS_FLOOR;
}
