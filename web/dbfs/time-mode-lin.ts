/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { TimeModeSpec, TimeStep } from './time-mode-spec';

/* Linear time scale: wall-clock time of day on the lower axis, evenly spaced ticks. */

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
