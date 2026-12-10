/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { TimeModeSpec } from './time-mode-spec';

/* Super transient log time scale: steep beta warp (beta = 60) for very recent detail. */

export const TIME_MODE_SUPER_LOG: TimeModeSpec = {
  label: 'SUPER TRANSIENT LOG',
  verticalGrid: false,
  steps: (capSec, formatTimeOfDay) => [
    { sec: capSec,        label: formatTimeOfDay(capSec) },
    { sec: capSec * 0.4,  label: formatTimeOfDay(capSec * 0.4) },
    { sec: capSec * 0.15, label: formatTimeOfDay(capSec * 0.15) },
    { sec: capSec * 0.04, label: formatTimeOfDay(capSec * 0.04) },
    { sec: capSec * 0.01, label: formatTimeOfDay(capSec * 0.01) },
    { sec: 0.0,           label: formatTimeOfDay(0) }
  ]
};
