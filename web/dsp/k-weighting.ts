/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The ITU-R BS.1770 K-weighting filter in JavaScript: stage 1 (the high shelf) and stage 2 (the RLB high pass).
 *
 * Why: the XTM uses this filter when the WebAssembly DSP is not loaded. It is a separate file because the
 * coefficients and the filter steps are one job; loudness.ts does the integration.
 * Used by: the XTM src/audio/engine/coefficients.ts and src/audio/engine/js-levels.ts.
 */

import type { XtmAudioEngine } from '../../../src/audio/audio-engine';
import type { BiquadState } from '../../../src/audio/engine/types';

/**
 * Calculates the K-weighting coefficients for the sample rate fs and writes them into the engine.
 *
 * Why: the coefficients change with the sample rate. The engine calls it when the audio context starts.
 */
export function computeKWeightingCoefficients(engine: XtmAudioEngine, fs: number): void {
  const dbK = 3.9998438;
  const f0_shelf = 1681.9744509555319;
  const G = Math.pow(10, dbK / 20);
  const K_shelf = Math.tan(Math.PI * f0_shelf / fs);
  const K2_shelf = K_shelf * K_shelf;
  const sqrt2 = Math.SQRT2;
  const a0_s = 1 + sqrt2 * K_shelf + K2_shelf;
  engine.kShelf_b0 = (G + sqrt2 * Math.sqrt(G) * K_shelf + K2_shelf) / a0_s;
  engine.kShelf_b1 = 2 * (K2_shelf - G) / a0_s;
  engine.kShelf_b2 = (G - sqrt2 * Math.sqrt(G) * K_shelf + K2_shelf) / a0_s;
  engine.kShelf_a1 = 2 * (K2_shelf - 1) / a0_s;
  engine.kShelf_a2 = (1 - sqrt2 * K_shelf + K2_shelf) / a0_s;

  const f0_hp = 38.13547087602444;
  const Q_hp = 0.5003270373238773;
  const K_hp = Math.tan(Math.PI * f0_hp / fs);
  const K2_hp = K_hp * K_hp;
  const a0_hp = 1 + (K_hp / Q_hp) + K2_hp;
  engine.kHp_b0 = 1.0 / a0_hp;
  engine.kHp_b1 = -2.0 / a0_hp;
  engine.kHp_b2 = 1.0 / a0_hp;
  engine.kHp_a1 = 2 * (K2_hp - 1) / a0_hp;
  engine.kHp_a2 = (1 - (K_hp / Q_hp) + K2_hp) / a0_hp;
}

/** Filters one sample through K-weighting stage 1 (the high shelf). Why: js-levels filters each sample before the LUFS integrator. */
export function kShelfStep(engine: XtmAudioEngine, s: BiquadState, x: number): number {
  const y = engine.kShelf_b0 * x + engine.kShelf_b1 * s.x1 + engine.kShelf_b2 * s.x2 - engine.kShelf_a1 * s.y1 - engine.kShelf_a2 * s.y2;
  s.x2 = s.x1; s.x1 = x;
  s.y2 = s.y1; s.y1 = y;
  return y;
}

/** Filters one sample through K-weighting stage 2 (the RLB high pass). Why: the second stage of the BS.1770 filter. */
export function kHighPassStep(engine: XtmAudioEngine, s: BiquadState, x: number): number {
  const y = engine.kHp_b0 * x + engine.kHp_b1 * s.x1 + engine.kHp_b2 * s.x2 - engine.kHp_a1 * s.y1 - engine.kHp_a2 * s.y2;
  s.x2 = s.x1; s.x1 = x;
  s.y2 = s.y1; s.y1 = y;
  return y;
}
