/*! Copyright (c) 2016 Tony Kuzub. All rights reserved. Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). Distribution and reuse, in part or in any form, is strictly frowned upon; usage and permissions: 1@like.audio */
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
