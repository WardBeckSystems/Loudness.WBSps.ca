/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The colours of the McCurdy light theme (cream paper) that replace the dark palette's colours.
 *
 * Why: the scope follows the page's theme. Used by: palette.ts, dbfs-view.ts (DbfsView.PAL_MC).
 */

/** The McCurdy light colours. Why: applyThemePalette puts them over the dark palette. */
export const PAL_MC: Record<string, string> = {
  bg: '#e5e1d5', grid: '#cdc8bb', gridTime: '#d3cec2', textMuted: '#68655d',
  fillLufsSolid: '#f2c89a', fillPhaseSolid: '#d9c6ee',
  textCyan: '#232325', lineL: '#232325', fillL: 'rgba(35, 35, 37, 0.08)'
};
