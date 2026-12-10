/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';
import { PAL_MC } from './palette-mccurdy';
import { PAL_WBS_CA } from './palette-wbs-ca';
import { PAL_MC_DARK } from './palette-mccurdy-dark';
import { PAL_MXL } from './palette-mxl';

/** Palette follows the page mode (Ward-Beck.ca = M600 cream aluminum, McCurdy = cream paper, McCurdy.ca = studio blue, MXL = its meters' blue). */
export function applyThemePalette(v: DbfsView): boolean {
  if (!v.PAL_DARK) v.PAL_DARK = { ...v.PAL };

  const isWbsCa = document.body.classList.contains('theme-wbs-ca');
  const isMcLight = document.body.classList.contains('theme-mccurdy');
  const isMcDark = document.body.classList.contains('theme-mccurdy-dark');

  if (isWbsCa) {
    v.PAL = { ...v.PAL_DARK, ...PAL_WBS_CA };
    return true; // Light cream/champagne background
  } else if (isMcLight) {
    v.PAL = { ...v.PAL_DARK, ...PAL_MC };
    return true; // Light cream paper
  } else if (document.body.classList.contains('theme-mxl')) {
    v.PAL = { ...v.PAL_DARK, ...PAL_MXL };
    return false; // the MXL meters' blue
  } else if (isMcDark) {
    v.PAL = { ...v.PAL_DARK, ...PAL_MC_DARK };
    return false; // Studio blue background
  } else {
    v.PAL = v.PAL_DARK;
    return false; // Dark mastering background
  }
}
