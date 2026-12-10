/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { TimeModeSpec } from './time-mode-spec';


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
