/*! Copyright (c) 2016 Tony Kuzub. All rights reserved. Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). Distribution and reuse, in part or in any form, is strictly frowned upon; usage and permissions: 1@like.audio */
import type { TimeModeSpec } from './time-mode-spec';

/* Samples time scale: individual audio samples; the axis is drawn by sample-scope.ts. */

export const TIME_MODE_SAMPLES: TimeModeSpec = {
  label: 'SAMPLES',
  verticalGrid: true,
  steps: () => [],
};
