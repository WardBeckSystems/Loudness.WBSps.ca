/*! Copyright (c) 2016 Tony Kuzub. All rights reserved. Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). Distribution and reuse, in part or in any form, is strictly frowned upon; usage and permissions: 1@like.audio */
import { LUFS_OFFSET, LUFS_FLOOR, LUFS_POWER_GATE } from "./constants";

// Mean-square power -> LUFS (floored at -70).
// @ts-ignore: decorator
@inline
export function powerToLufs(z: f64): f64 {
  return (z > LUFS_POWER_GATE) ? LUFS_OFFSET + 10.0 * Math.log10(z) : LUFS_FLOOR;
}
