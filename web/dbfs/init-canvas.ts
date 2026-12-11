/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';
import { DBFS_TEMPLATE } from './template';
import { panelHtml, vuSize, installKnobDefs, type Panel } from '../../../src/modules/insert-rack';

/** The VU module left of the SCALE: the M466M / M467's vertical VU, its size (vuSize) */
const VU_W = 40.64;
const [VW, VH] = vuSize(VU_W);
// two of them, LEFT and RIGHT (user, 2026-12-06: "I would like this ... to be 2 vertical meters", "Left and Right")
// one module wide, the two side by side (user, 2026-12-06: "1 module wide")
const DBFS_VU_PANEL: Panel = { w: VU_W, top: 128, bottom: 8, items: [
  { kind: 'vu', at: [VU_W / 4, 68], w: VW, h: VH, meter: 'vu_l' },
  { kind: 'vu', at: [(VU_W * 3) / 4, 68], w: VW, h: VH, meter: 'vu_r' },
] };
import { queryHudElements, bindHudTraceToggles, bindDrawerTraceToggles } from './hud-toggles';
import { bindCaptureControls } from './capture-controls';
import { bindDisplayOptions } from './display-options';
import { bindPointerInput } from './pointer-input';
import { bindHudDrag } from './hud-drag';
import { ntpReceiptCard } from './ntp-receipt-card';
import { watermarkCard } from './watermark-card';
import { watermarkFeed } from '../../../src/app/watermark-feed';

/* Build the scope DOM, cache elements, and wire every control and input handler. */

export function initCanvas(v: DbfsView): void {
  if (!v.container) return;
  const container = v.container;
  installKnobDefs();
  // modules (user, 2026-12-06: "the loudness analyzer should be modular now", "scale is a module", "and the rest is one
  // big modules", "SCALE and to the left of it a vertical VU meter"): a VU module, the SCALE module and the LOUDNESS
  // module; the scope's one canvas runs under the last two, their frames over it (css/components/dbfs-modules.css)
  container.innerHTML = `<section class="wbs-mod ir-mod dbfs-vu-mod" aria-label="VU">
      <div class="wbs-mod-top"><span>WBS</span><i class="wbs-screw"></i><span>VU</span></div>
      <div class="wbs-mod-grp ir-panel-grp">${panelHtml({ id: 'DBFSVU' }, DBFS_VU_PANEL, {})}</div>
      <div class="wbs-mod-does">VU</div>
    </section>${DBFS_TEMPLATE}`;
  const wrap = container.querySelector('.dbfs-canvas-wrapper');
  wrap?.insertAdjacentHTML('beforeend', `<div class="dbfs-mods" aria-hidden="true">
      <div class="dbfs-frame dbfs-frame-scale"><div class="wbs-mod-top"><span>WBS</span><i class="wbs-screw"></i><span>SCALE</span></div><div class="dbfs-foot"><i class="wbs-screw"></i><span>SCALE</span></div></div>
      <div class="dbfs-frame dbfs-frame-graph"><div class="wbs-mod-top"><span>WBS</span><i class="wbs-screw"></i><span>LOUDNESS</span></div><div class="dbfs-foot"><i class="wbs-screw"></i><span>LOUDNESS · ITU-R BS.1770</span></div></div>
    </div>`);
  v.vuNeedles = [...container.querySelectorAll('.dbfs-vu-mod .ir-vu-needle')];

  v.canvas = container.querySelector('#dbfsCanvas');
  if (v.canvas) v.ctx = v.canvas.getContext('2d', { alpha: true });
  v.graphCanvas = document.createElement('canvas');
  v.graphCtx = v.graphCanvas.getContext('2d', { alpha: true });
  v.graphDirty = true;
  v.renderFrameCount = 0;

  // HUD Cached Elements + HUD Trace Toggle Checkboxes
  queryHudElements(v, container);
  bindHudTraceToggles(v);

  // Drawer Event Listeners
  bindCaptureControls(v);

  // Pro Options Handlers
  bindDisplayOptions(v);
  bindDrawerTraceToggles(v);

  // Canvas Cursor, Hover Inspection & Lime Line Scroll Zoom
  const wrapper = container.querySelector<HTMLElement>('.dbfs-canvas-wrapper');
  if (wrapper) {
    bindPointerInput(v, wrapper);
    bindHudDrag(v, container);
    ntpReceiptCard.init(wrapper);
    watermarkCard.init(wrapper);
    watermarkFeed.start(wrapper);
  }

  v.handleResize();
  // the window's own resizes and zooms (a size change of the scope's box is the ResizeObserver's below): not the one
  // the view switch dispatches, which measured the scope in every switch's frame (XTM#66)
  window.addEventListener('resize', (e) => { if (e.isTrusted) v.handleResize(); });
  if (window.ResizeObserver) {
    v.ro = new ResizeObserver(() => v.handleResize());
    v.ro.observe(v.container);
  }

  // Initialize HUD docking state
  v.setDocked(v.isDocked);
}
