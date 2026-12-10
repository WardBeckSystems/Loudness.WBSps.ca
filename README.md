# Loudness.WBSps.ca

The **loudness** meter of the Ward-Beck XTM: ITU-R BS.1770 K-weighting (the shelf and high-pass in `assembly/kweighting/`) and the momentary (400 ms) and short-term (3 s) LUFS integrators.

## Layout

| | |
|---|---|
| `web/` | the loudness tab: `dbfs-view.ts` and its parts in `dbfs/` (the scrolling level and LUFS graph, history, capture, HUD, minute markers, reference lines, the pyramid, palettes per theme), the scope settings (`settings/scope-options.ts`), its CSS (`dbfs-modules.css`, `hud.css`, `scope-toolbar.css`, `lufs-glow.css`); and `dsp/` (`k-weighting.ts`, `loudness.ts`), the JavaScript BS.1770 when the WASM is not loaded |
| `assembly/` | AssemblyScript, compiled with the rest of the meter DSP into one WebAssembly module (`public/meter-dsp.wasm`) by [XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca) (`npm run build:wasm`), where this repo is mounted as `Loudness.WBSps.ca/`. One function per file. |

The engine's shared parts (buffers, sample rate, calibration, `processBlock`) stay in the XTM's `assembly/core/`.

LUFS is measured only in the browser; the Tap has no loudness code of its own.

Test procedure and link check: [TEST.md](TEST.md).

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
