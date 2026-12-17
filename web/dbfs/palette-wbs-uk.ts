/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The colours of the British Ward Beck theme: the navy slate of its modules and its white silkscreen.
 *
 * Why: the scope had the cream of Ward-Beck.ca on a navy desk (user, 2026-12-17: "in the BWB mode the loudness meters
 * and the bucket for that should follow the theme colour"). Used by: palette.ts.
 */

/** The British Ward Beck colours. Why: applyThemePalette puts them over the dark palette. */
export const PAL_WBS_UK: Record<string, string> = {
  bg: '#1b242c',
  grid: '#33404c',
  gridTime: '#2a3540',
  textMuted: '#a9b4be',
  textCyan: '#e8ecf0',
  lineL: '#e8ecf0',
  fillL: 'rgba(232, 236, 240, 0.08)',
  fillLufsSolid: '#4a3524', fillPhaseSolid: '#352c50',
};
