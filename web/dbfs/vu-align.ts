/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Puts the 0 of the two vertical VU meters at the height of 0 VU on the loudness scale.
 *
 * Why: the user asked for it (user, 2026-12-16: "the 0 VU on the vertical VU meters should align vertically with the
 * 0 VU of the loudness meter so the user can see the zero … the rest of the scales won't align, as long as the red
 * line zero is where the DR is positioned. It cannot move outside of the module or into the screws"). The height
 * follows the DR knob (zeroVuDbfs), the same as the orange zone and the red line.
 *
 * This file gives only the height (--vu-zero-y). dbfs-modules.css moves the meters and holds them inside their panel.
 * Used by: render.ts.
 */
import type { DbfsView } from '../dbfs-view';
import type { ScopeLayout } from './layout';
import { zeroVuDbfs } from './loudness-zone';

/** What the last height was made from, for each scope. Why: the page is measured only when one of them changes. */
const last = new WeakMap<DbfsView, string>();

/**
 * Gives the VU module the height of 0 VU, in px from the top of its panel. Why: renderFrame calls it for each frame.
 * It measures and writes in the next frame's callback, and only after a change of the DR, the size or the theme.
 */
export function alignVuZero(v: DbfsView, L: ScopeLayout): void {
  const canvas = v.canvas;
  const panel = v.container?.querySelector<HTMLElement>('.dbfs-vu-mod .ir-panel-grp');
  if (!canvas || !panel) return;
  const y = L.dbToY(zeroVuDbfs()) / L.dpr;
  const key = `${y.toFixed(1)}|${L.W}|${L.H}|${document.body.className}`;
  if (last.get(v) === key) return;
  last.set(v, key);
  requestAnimationFrame(() => {
    const c = canvas.getBoundingClientRect(), p = panel.getBoundingClientRect();
    if (!c.height || !p.height) { last.delete(v); return; } // Not laid out yet: try again in the next frame.
    const scale = c.height / (canvas.clientHeight || c.height); // The page can be zoomed.
    panel.style.setProperty('--vu-zero-y', `${(y + (c.top - p.top) / scale).toFixed(1)}px`);
  });
}
