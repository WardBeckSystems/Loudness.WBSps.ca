/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The steps of the capture length and the capture speed, and the change between a slider position and a value.
 *
 * Why: the sliders move in steps, not in seconds. One file keeps the steps and their labels together.
 * Used by: dbfs-view.ts, capture-controls.ts.
 */

/**
 * The steps of the capture length, 10 s … 5 min.
 *
 * Why: no analyzer keeps more than 5 minutes (user, 2026-12-05: "no more than 5 min history ever").
 */
export const CAPTURE_STEPS = [
  { sec: 10, label: '10s' },
  { sec: 20, label: '20s' },
  { sec: 30, label: '30s' },
  { sec: 40, label: '40s' },
  { sec: 50, label: '50s' },
  { sec: 60, label: '1 min' },
  { sec: 90, label: '1 min 30' },
  { sec: 120, label: '2 min' },
  { sec: 150, label: '2 min 30' },
  { sec: 180, label: '3 min' },
  { sec: 240, label: '4 min' },
  { sec: 300, label: '5 min' }
];

/** The steps of the capture speed (60, 120, 240, 480, 960 FPS). Why: the speed slider moves in these steps. */
export const SPEED_STEPS = [
  { fps: 60, label: '60 FPS (Eco)', warning: null },
  { fps: 120, label: '120 FPS (Standard)', warning: null },
  { fps: 240, label: '240 FPS (Default)', warning: null },
  { fps: 480, label: '480 FPS (High)', warning: null },
  { fps: 960, label: '960 FPS (Ultra)', warning: null }
];

/** Gives the capture length in seconds for a slider position. Why: the capture-length slider gives a step index. */
export function sliderToSeconds(val: number | string): number {
  const idx = Math.max(0, Math.min(CAPTURE_STEPS.length - 1, Math.round(Number(val))));
  return CAPTURE_STEPS[idx].sec;
}

/** Gives the slider position nearest to a capture length in seconds. Why: the slider shows a saved length. */
export function secondsToSlider(sec: number): number {
  let bestIdx = 0;
  let minDiff = Infinity;
  for (let i = 0; i < CAPTURE_STEPS.length; i++) {
    const diff = Math.abs(CAPTURE_STEPS[i].sec - sec);
    if (diff < minDiff) {
      minDiff = diff;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/** Gives the label of a capture length (for example '1 min 30'). Why: the capture controls show the length as text. */
export function formatDuration(sec: number): string {
  const step = CAPTURE_STEPS.find(s => s.sec === sec);
  if (step) return step.label;
  if (sec < 60) return sec + 's';
  const m = Math.floor(sec / 60);
  const remS = sec % 60;
  if (m >= 5) return '5 min';
  if (remS > 0) return `${m} min ${remS}`;
  return `${m} min`;
}
