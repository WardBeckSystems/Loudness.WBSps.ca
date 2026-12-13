/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The colours of the Ward-Beck.ca theme (the warm cream and champagne anodizing of the M600) that replace the dark
 * palette's colours.
 *
 * Why: the scope follows the page's theme. Used by: palette.ts.
 */

/** The Ward-Beck.ca colours. Why: applyThemePalette puts them over the dark palette. */
export const PAL_WBS_CA: Record<string, string> = {
  bg: '#dedcd4',
  fillLufsSolid: '#efc79c', fillPhaseSolid: '#d6c3ec',
  grid: '#c4c0b2',
  gridTime: '#cdc8bb',
  textMuted: '#5c5a50',
  textCyan: '#2a2b2a',
  lineL: '#2a2b2a',
  fillL: 'rgba(42, 43, 42, 0.08)',
  lineR: '#b91c1c',
  fillR: 'rgba(185, 28, 28, 0.08)',
  lineSum: '#15803d',
  fillSum: 'rgba(21, 128, 61, 0.09)',
  textSum: '#15803d',
  textGold: '#b91c1c'
};
