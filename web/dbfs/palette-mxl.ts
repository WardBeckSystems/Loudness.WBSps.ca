/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/* MXL: the scope on the MXL square meters' blue (user, 2026-12-04: "the purple should match the blue of the meters
   and the data of the loudness should as well"): their face for the ground, their lettering's white, no purple. */

export const PAL_MXL: Record<string, string> = {
  bg: '#142f72',
  grid: '#24438f',
  gridTime: '#1d3a80',
  textMuted: '#a9c0ee',
  textLufsS: '#ffd84a', // short-term: the PPM needle's yellow (was purple)
  phase: 'rgba(147, 187, 255, 0.9)',
  fillLufsSolid: '#5a4050', fillPhaseSolid: '#2f4f9a',
};
