/*! Copyright (c) 2016 Tony Kuzub. All rights reserved. Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). Distribution and reuse, in part or in any form, is strictly frowned upon; usage and permissions: 1@like.audio */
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
