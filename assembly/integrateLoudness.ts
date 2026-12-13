/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The LUFS integrator: one block into the momentary and the short-term mean squares.
 *
 * Why: one function in each file (the rule of this assembly/ folder). Used by the XTM assembly/core/processBlock.ts.
 */
import { LUFS_MOMENTARY_TAU_S, LUFS_SHORT_TERM_TAU_S } from "./constants";
import { msM_L, msM_R, msS_L, msS_R } from "./state";

/**
 * Adds the K-weighted mean squares of one block to the momentary and the short-term integrators.
 *
 * Why: processBlock calls it once for each block. Without a signal, the integrators fall smoothly to 0.
 */
// @ts-ignore: decorator
@inline
export function integrateLoudness(zBlockL: f64, zBlockR: f64, blockDt: f64, hasSignal: boolean): void {
  const alphaM: f64 = 1.0 - Math.exp(-blockDt / LUFS_MOMENTARY_TAU_S);
  const alphaS: f64 = 1.0 - Math.exp(-blockDt / LUFS_SHORT_TERM_TAU_S);

  if (hasSignal) {
    msM_L += alphaM * (zBlockL - msM_L);
    msM_R += alphaM * (zBlockR - msM_R);

    msS_L += alphaS * (zBlockL - msS_L);
    msS_R += alphaS * (zBlockR - msS_R);
  } else {
    // During silence, the values fall smoothly to 0.
    msM_L += alphaM * (0.0 - msM_L);
    msM_R += alphaM * (0.0 - msM_R);

    msS_L += alphaS * (0.0 - msS_L);
    msS_R += alphaS * (0.0 - msS_R);
  }
}
