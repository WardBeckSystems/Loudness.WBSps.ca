/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The linear time scale: the time of day on the lower axis, with ticks at equal distances.
 *
 * Why: one time scale in each file, so that a new scale is a new file. Used by: time-modes.ts.
 */
import type { TimeModeSpec, TimeStep } from './time-mode-spec';

/** The LINEAR time scale: 6 ticks at equal distances, with vertical grid lines. Why: timeModeSpec gives it for 'lin'. */
export const TIME_MODE_LIN: TimeModeSpec = {
  label: 'LINEAR',
  verticalGrid: true,
  steps: (capSec, formatTimeOfDay) => {
    const timeSteps: TimeStep[] = [];
    const step = capSec / 5;
    for (let s = capSec; s > 0.01; s -= step) {
      timeSteps.push({ sec: s, label: formatTimeOfDay(s) });
    }
    timeSteps.push({ sec: 0.0, label: formatTimeOfDay(0) });
    return timeSteps;
  }
};
