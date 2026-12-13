/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The colours of the McCurdyRadio.ca dark theme (studio blue) that replace the dark palette's colours.
 *
 * Why: the scope follows the page's theme. Used by: palette.ts.
 */

/** The McCurdy dark colours. Why: applyThemePalette puts them over the dark palette. */
export const PAL_MC_DARK: Record<string, string> = {
  bg: '#16222c',
  fillLufsSolid: '#4a3222', fillPhaseSolid: '#33264f',
  grid: '#243543',
  gridTime: '#1e2c38',
  textMuted: '#94a3b8',
  textCyan: '#f8fafc',
  lineL: '#f8fafc',
  fillL: 'rgba(248, 250, 252, 0.08)',
  lineR: '#ef4444',
  fillR: 'rgba(239, 68, 68, 0.08)',
  lineSum: '#22c55e',
  fillSum: 'rgba(34, 197, 94, 0.09)'
};
