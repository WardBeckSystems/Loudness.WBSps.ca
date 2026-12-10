/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { TimeModeSpec } from './time-mode-spec';

/* Samples time scale: individual audio samples; the axis is drawn by sample-scope.ts. */

export const TIME_MODE_SAMPLES: TimeModeSpec = {
  label: 'SAMPLES',
  verticalGrid: true,
  steps: () => [],
};
