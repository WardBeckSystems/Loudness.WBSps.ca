# Loudness.WBSps.ca

The **M437** loudness meter of the Ward-Beck XTM: how loud a sound is to the ear, drawn over time. It holds:

- The ITU-R BS.1770 K-weighting (a high shelf and a high pass) and the momentary (400 ms) and short-term (3 s) LUFS
  integrators, in AssemblyScript (`assembly/`) and in JavaScript (`web/dsp/`).
- The loudness scope of the XTM: a strip chart of the peak dBFS and the LUFS over time (`web/`).

The XTM shows the scope under **ANALYZERS → LOUDNESS**. The Tap has no loudness code: the browser measures LUFS.

## How to use

The steps are in [module.json](module.json). Play a sound into the console, then read the
chart: the level traces show peaks (dBFS), and M, S and I show the loudness (LUFS). M is the last 0.4 s, S the last 3 s, and
I the whole programme since CLEAR. Broadcast in Europe aims at −23 LUFS (EBU R 128), in North America at −24 LKFS (ATSC A/85).

## Controls

The tab has three modules: **VU**, **SCALE** and **LOUDNESS**. All three are the M437: the number is top right, the name at
the foot (the SCALE is too narrow for both).

| Control | What it does |
|---|---|
| VU (LEFT, RIGHT) | Two vertical VU meters, one module wide |
| SCALE | The dBFS numbers (6 dB step, +6 … −60) with the industry hints in brackets: SUM MAX, PEAK, 0 VU, BROADCAST |
| Graph | The traces: CH A (L), CH B (R), L + R, L − R, momentary M, short-term S, integrated I, and the phase band at the bottom |
| Lime line (−18 dBFS) | Scroll on it to zoom the time (capture length 10 s … 5 min) |
| Orange zone | The VU RANGE of the POD-22. It moves with the DR knob; its lines show while the DR is adjusted |
| HUD | The values of each trace, LRA, MAX and CLIPS. Each checkbox turns its trace on or off. Drag it by its header. The dock key docks it |
| Clock at the foot (the NOW key) | Opens the master clock |
| M437 (top right of LOUDNESS) | A push opens and closes the chart settings. A hold (0.6 s) opens the circuit board, as on each module; its CHART SETTINGS key opens the same settings |
| Maple leaf | A time receipt: an NTP answer from the Tap's chrony (red NRC, blue other server, grey unsynced) or, with no Tap, a COARSE HTTP Date check (grey). A hover shows it; a click pins the receipt card |
| Green "N" | A Nielsen watermark that the Tap found. A hover shows it; a click pins its card |
| Words on dark strips | The closed captions of the M5040C ([ANC](https://github.com/WardBeckSystems/ANC.WBSps.ca)), each received as ANC: it fades in at the time when it was said (the yellow time, with a thin line) and moves left with the trace. Where the scale squeezes, a newer row takes the place of an older one; hold the pointer on a thin line to read it. The drawer's "Closed Captions (ANC)" turns them off |

In the settings drawer:

| Control | What it does |
|---|---|
| LOG / SUPER LOG / LINEAR / SAMPLES | The time scale. SAMPLES shows the audio samples, triggered on a rising zero crossing of CH A |
| Log warp | The beta of the log time scale |
| Capture length | 10 s … 5 min (no analyzer keeps more than 5 minutes) |
| Capture speed | 60 … 960 FPS of history |
| CLEAR | Empties the history and resets the integrated loudness and the LRA |
| Fade, 0 dBFS line, hover HUD, dock, cursor line, phase | Display options |

## API

The scope uses no Tap API of its own. It reads the XTM's meter frames, the NTP service, the BPM feed
(`src/app/bpm-feed.ts`) and the watermark feed (`src/app/watermark-feed.ts`).

## Build with it

The JavaScript functions take the engine as a plain object, so they run with no page and no audio card. This gives the
loudness of 1 s of a 1 kHz tone at −18 dBFS on the left and right channels, −18 LUFS:

```ts
import { computeKWeightingCoefficients, kShelfStep, kHighPassStep } from './Loudness.WBSps.ca/web/dsp/k-weighting';
import { toLufs } from './Loudness.WBSps.ca/web/dsp/loudness';

const fs = 48000, engine: any = {};
computeKWeightingCoefficients(engine, fs);
const shelf = { x1: 0, x2: 0, y1: 0, y2: 0 }, pass = { x1: 0, x2: 0, y1: 0, y2: 0 };
let z = 0;
for (let i = 0; i < fs; i++) {
  const x = 10 ** (-18 / 20) * Math.sin(2 * Math.PI * 1000 * i / fs);
  z += kHighPassStep(engine, pass, kShelfStep(engine, shelf, x)) ** 2 / fs;
}
console.log(toLufs(2 * z).toFixed(1)); // two channels: -18.0
```

Build it with any TypeScript bundler, in the folder that holds this repo and the XTM's `src/`.

## Reuse it

- **The measurement:** `web/dsp/` (JavaScript) or `assembly/` (AssemblyScript, one function per file). The two give the same
  values. The XTM's `src/` gives only types to `web/dsp/`.
- **The chart:** the `DbfsView` class in `web/dbfs-view.ts`. It needs the XTM's `src/` (the panel kit, the feeds, the themes).

## Files

| File | Job |
|---|---|
| `assembly/constants.ts` | The LUFS windows and the LUFS scale |
| `assembly/state.ts` | The mean squares of the LUFS integrators |
| `assembly/integrateLoudness.ts` | Adds one block to the momentary and short-term integrators |
| `assembly/powerToLufs.ts` | Changes a mean square to LUFS |
| `assembly/resetLoudness.ts` | Resets the integrators |
| `assembly/kweighting/constants.ts` | The design values of the K-weighting filters |
| `assembly/kweighting/state.ts` | The filter coefficients and the filter state of each channel |
| `assembly/kweighting/initBs1770Filters.ts` | Calculates the coefficients for a sample rate |
| `assembly/kweighting/kShelfL.ts`, `kShelfR.ts` | K-weighting stage 1 (the high shelf), L and R |
| `assembly/kweighting/kHighPassL.ts`, `kHighPassR.ts` | K-weighting stage 2 (the RLB high pass), L and R |
| `web/dsp/k-weighting.ts` | The K-weighting filter in JavaScript |
| `web/dsp/loudness.ts` | The LUFS integrators, the integrated loudness and the LRA in JavaScript |
| `web/settings/scope-options.ts` | Connects the drawer's CLEAR, log warp and time scale to the view |
| `web/dbfs-view.ts` | The `DbfsView` class: the state of the scope |
| `web/dbfs/init-canvas.ts` | Builds the DOM and connects each control |
| `web/dbfs/template.ts` | The scope's HTML and the HUD card |
| `web/dbfs/history.ts` | The ring buffers: allocation, clear, push at the capture speed |
| `web/dbfs/pyramid.ts` | The anti-shimmer pyramid of the history |
| `web/dbfs/capture-steps.ts` | The steps of the capture length and speed |
| `web/dbfs/saved-options.ts` | The trace and display options in localStorage |
| `web/dbfs/view-settings.ts` | The setters: dock, beta, time scale, capture length, resize |
| `web/dbfs/render.ts` | The render of one frame |
| `web/dbfs/graph.ts` | The off-screen graph layer |
| `web/dbfs/layout.ts` | The geometry of the plot |
| `web/dbfs/grid-levels.ts` | The reference grid levels |
| `web/dbfs/reference-lines.ts` | The reference lines and their labels |
| `web/dbfs/loudness-zone.ts` | The orange loudness zone that follows the DR |
| `web/dbfs/time-axis.ts` | The lower time axis |
| `web/dbfs/time-axis-band.ts` | The band of the time labels: the label font, its gap and the band that a click on the time uses |
| `web/dbfs/time-modes.ts`, `time-mode-spec.ts` | The lookup and the type of a time scale |
| `web/dbfs/time-mode-log.ts`, `time-mode-super-log.ts`, `time-mode-lin.ts`, `time-mode-samples.ts` | One time scale each |
| `web/dbfs/trace-window.ts` | The samples that show and the age-to-x change |
| `web/dbfs/trace-styles.ts` | The paints of the traces (solid or faded) |
| `web/dbfs/traces.ts` | The order of the traces |
| `web/dbfs/draw-curve.ts` | Draws one trace, one point for each pixel column |
| `web/dbfs/phase-plot.ts` | The phase band over time |
| `web/dbfs/sample-scope.ts` | The SAMPLES view |
| `web/dbfs/live-levels.ts` | The live levels of a frame and the signal-loss record |
| `web/dbfs/leading-edge.ts` | The cursor line and the leading dots |
| `web/dbfs/zoom-overlay.ts` | The zoom badge and hint |
| `web/dbfs/minute-markers.ts` | The minute lines and their sparkles |
| `web/dbfs/sparkle.ts` | The sparkle shape |
| `web/dbfs/ntp-dots.ts` | The NTP maple leaves |
| `web/dbfs/ntp-receipt-card.ts` | The NTP receipt card |
| `web/dbfs/watermark-marks.ts` | The Nielsen watermark markers |
| `web/dbfs/caption-marks.ts` | The closed captions over the trace (state: `src/app/captions-feed.ts`) |
| `web/dbfs/watermark-card.ts` | The watermark card |
| `web/dbfs/hud-readout.ts` | The HUD text and the signal-loss warning (its colour: the look's `--dbfs-warn`) |
| `web/dbfs/hud-toggles.ts` | The HUD elements and the trace checkboxes |
| `web/dbfs/hud-drag.ts` | The drag of the HUD |
| `web/dbfs/capture-controls.ts` | The drawer's capture controls |
| `web/dbfs/display-options.ts` | The drawer's display options |
| `web/dbfs/pointer-input.ts` | The pointer events of the canvas |
| `web/dbfs/palette.ts`, `palette-*.ts` | The palette of each theme |
| `web/*.css` | The styles: `dbfs-modules.css`, `hud.css`, `scope-toolbar.css`, `lufs-glow.css` |
| `module.json` | The card of the meter: its model number, its archive module, its core code and its guide |
| `test/module-test.json` | The checks for `tools/module-test.mjs` (see [TEST.md](TEST.md)) |

The XTM compiles `assembly/` with the rest of the meter DSP into one WebAssembly module (`public/meter-dsp.wasm`,
`npm run build:wasm`). This repo is mounted in the XTM as `Loudness.WBSps.ca/`. The engine's shared parts (buffers,
sample rate, calibration, `processBlock`) are in the XTM's `assembly/core/`. The JavaScript in `web/dsp/` runs when the
WebAssembly module is not loaded.

## Licence

Licensed under the Apache License 2.0 (see LICENSE and NOTICE). © 2016 Tony Kuzub, contributor and maintainer
(i@like.audio). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
