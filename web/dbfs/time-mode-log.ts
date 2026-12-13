/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The logarithmic time scale (the default): more room for the recent history.
 *
 * Why: one time scale in each file, so that a new scale is a new file. Used by: time-modes.ts.
 */
import type { TimeModeSpec } from './time-mode-spec';

/** The LOGARITHMIC time scale: 6 ticks, no vertical grid lines. Why: timeModeSpec gives it for 'log'. */
export const TIME_MODE_LOG: TimeModeSpec = {
  label: 'LOGARITHMIC',
  verticalGrid: false,
  steps: (capSec, formatTimeOfDay) => [
    { sec: capSec,        label: formatTimeOfDay(capSec) },
    { sec: capSec * 0.6,  label: formatTimeOfDay(capSec * 0.6) },
    { sec: capSec * 0.3,  label: formatTimeOfDay(capSec * 0.3) },
    { sec: capSec * 0.15, label: formatTimeOfDay(capSec * 0.15) },
    { sec: capSec * 0.05, label: formatTimeOfDay(capSec * 0.05) },
    { sec: 0.0,           label: formatTimeOfDay(0) }
  ]
};
