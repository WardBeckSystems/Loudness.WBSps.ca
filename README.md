# M437-Loudness.WBSps.ca

<!-- made:top -->
| Module | What it does | Live module | Archive document | Core code |
|---|---|---|---|---|
| **M437 Loudness Scope** | PEAK LEVEL AND LOUDNESS OVER TIME | [#loudness](https://xtm.wbsps.ca/#loudness) | new module | [assembly](https://github.com/WardBeckSystems/M437-Loudness.WBSps.ca/tree/main/assembly) |
| **M437 Loudness VU** | LEFT AND RIGHT VU BESIDE THE SCALE | [#loudness](https://xtm.wbsps.ca/#loudness) | new module | [assembly](https://github.com/WardBeckSystems/M405-VU.WBSps.ca/tree/main/assembly) |
<!-- /made:top -->

The **M437** loudness meter of the Ward-Beck XTM: how loud a sound is to the ear, drawn over time. It holds:

- The ITU-R BS.1770 K-weighting (a high shelf and a high pass) and the momentary (400 ms) and short-term (3 s) LUFS
  integrators, in AssemblyScript (`assembly/`) and in JavaScript (`web/dsp/`).
- The loudness scope of the XTM: a strip chart of the peak dBFS and the LUFS over time (`web/`).

The XTM shows the scope under **ANALYZERS → LOUDNESS**. The Tap has no loudness code: the browser measures LUFS.

## Front

<!-- made:front -->
<img src="docs/front.png" alt="The front of the M437 Loudness Scope" height="420">
<img src="docs/front-m437-vu.png" alt="The front of the M437 Loudness VU" height="420">
<!-- /made:front -->

## In its bucket

<!-- made:bucket -->
<img src="docs/bucket.png" alt="The whole bucket: LOUDNESS in the XTM" width="100%">
<!-- /made:bucket -->

## Its board

<!-- made:board -->
Hold the model number M437 for 0.6 s: the board opens.

<img src="docs/pcb.png" alt="The board: IN, GUIDE, CIRCUIT, SETTINGS, OUT" width="100%">
<!-- /made:board -->

## How to use

<!-- made:use -->
Open the XTM at [#loudness](https://xtm.wbsps.ca/#loudness).

**M437 Loudness Scope**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. HOLD the pointer on the chart for values.
4. PUSH M437 to open the chart settings.
5. PUSH the clock for the full screen clock.
6. WATCH the LOUDNESS trace rise with the sound.

**M437 Loudness VU**

1. HOLD input key 4 to open the list.
2. PICK the first POD-33 in the list.
3. TURN LEVEL on that POD-33 to −18.
4. WATCH both VU needles stop at 0.
<!-- /made:use -->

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
| Words on dark strips | The closed captions of the M5040C ([ANC](https://github.com/WardBeckSystems/M5040-ANC.WBSps.ca)), each received as ANC: it fades in at the time when it was said (the yellow time, with a thin line) and moves left with the trace. Where the scale squeezes, a newer row takes the place of an older one; hold the pointer on a thin line to read it. The drawer's "Closed Captions (ANC)" turns them off |

In the settings drawer:

| Control | What it does |
|---|---|
| LOG / SUPER LOG / LINEAR / SAMPLES | The time scale. SAMPLES shows the audio samples, triggered on a rising zero crossing of CH A |
| Log warp | The beta of the log time scale |
| Capture length | 10 s … 5 min (no analyzer keeps more than 5 minutes) |
| Capture speed | 60 … 960 FPS of history |
| CLEAR | Empties the history and resets the integrated loudness and the LRA |
| Fade, 0 dBFS line, hover HUD, dock, cursor line, phase | Display options |

## Ins and outs

<!-- made:io -->
In: audio; out: nothing.

It runs in the page of the XTM: no engine in the Audio Tap, so no MXL flow of its own.
<!-- /made:io -->

## API

The scope reads the XTM's meter frames, the NTP service, the BPM feed (`src/app/bpm-feed.ts`), the watermark feed
(`src/app/watermark-feed.ts`) and its own Tap API, `/api/programme` (below).

## Hooks and handles

<!-- made:hooks -->
### DSP and engine

Crate [`wbs-programme`](https://github.com/WardBeckSystems/M437-Loudness.WBSps.ca/tree/main/rust/src)

<details>
<summary>26 public items</summary>

| Public item | What it does |
|---|---|
| `const ABS_GATE_Z: f64 = 1.258_925_4e-7` (`gate`) | The absolute gate: the mean square of −70 LKFS. |
| `const SPEECH_MIN: f64 = 0.08` (`gate`) | The share of speech under which the full mix stands in (A/85 5.2.5). |
| `const AGREE_DB: f64 = 2.0` (`gate`) | The tolerance between dialnorm and the reading, dB (A/85 section 6, 7.1). |
| `const SETTLE_S: f64 = 12.0` (`gate`) | How long a block waits for Whisper, seconds: the longest phrase (5 s), Whisper's time, and some to spare. |
| `const KEEP_S: f64 = 300.0` (`gate`) | How far back the marks and the history go, seconds (the chart's 5 minutes; the analysers hold no more). |
| `fn lkfs(z: f64) -> f64` (`gate`) | LKFS of a mean square. |
| `fn dialnorm_for(lkfs: f64) -> Option<u8>` (`gate`) | The dialnorm of a loudness: its whole number below full scale, 1 … 31 (ATSC A/52 5.4.2.8). |
| `fn agrees(dialnorm: u8, lkfs: f64) -> Option<bool>` (`gate`) | Tells if `dialnorm` agrees with `lkfs` within ±2 dB. |
| `struct Reading` (`gate`) | The reading. |
| `struct Programme` (`gate`) | The sums of one programme. |
| `fn block(&mut self, t: f64, z: f64)` (`gate`, `Programme`) | Takes a 400 ms block that ends at `t`. |
| `fn words(&mut self, at: f64, end: f64)` (`gate`, `Programme`) | Takes a phrase that Whisper heard as words. |
| `fn settle(&mut self, now: f64)` (`gate`, `Programme`) | Counts the blocks older than SETTLE_S at `now`, and lets the old marks go. |
| `fn reading(&self) -> Reading` (`gate`, `Programme`) | Gives the reading now. |
| `struct Biquad` (`kweight`) | One biquad: its coefficients and its state. |
| `fn step(&mut self, x0: f64) -> f64` (`kweight`, `Biquad`) | Filters one sample. |
| `fn k_filter(rate: f64) -> [Biquad; 2]` (`kweight`) | The two stages of the K-weighting at `rate` Hz. |
| `fn weight(ch: usize, n: usize) -> f64` (`kweight`) | The weight of channel `ch` of `n` (BS.1770 table 3): 5.1 = L R C LFE Ls Rs, the LFE left out, the surrounds +1.5 dB. |
| `fn plug()` | Plugs it in and starts its reader. |
| `struct Measure` | The measure of samples: K-weighted 400 ms blocks (75 % overlap) and 16 kHz mono phrases. |
| `fn new(rate: u32, channels: usize) -> Measure` (`Measure`) | – |
| `fn push(&mut self, block: &[Vec<f32>], at: f64) -> (Vec<(f64, f64)>, Vec<Phrase>)` (`Measure`) | Takes `block` (one Vec per channel) whose last sample is at `at` (unix s). |
| `fn has_words(text: &str) -> bool` | Tells if Whisper's text has words: its sound labels in brackets or parentheses are none. |
| `const DIALNORM_DEFAULT: u8 = 24` | The dialnorm of a new Tap: 24, A/85's Target Loudness of −24 LKFS (A/85 section 6). |
| `fn status() -> Value` | GET /api/programme. |
| `fn post(d: &Map<String, Value>) -> Result<Value, String>` | POST /api/programme. |

</details>

### Face

<details>
<summary>125 exports</summary>

| Export | File | What it is |
|---|---|---|
| `hoverCaption(x, y)` | [web/dbfs/caption-marks.ts](web/dbfs/caption-marks.ts) | Sets the row below the pointer at (x, y), and tells if there is one. |
| `drawCaptionMarks(v, ctx, L, nowMs)` | [web/dbfs/caption-marks.ts](web/dbfs/caption-marks.ts) | Draws the received caption rows. |
| `bindCaptureControls(v)` | [web/dbfs/capture-controls.ts](web/dbfs/capture-controls.ts) | Connects the time-scale keys, the length and speed sliders and CLEAR. |
| `const CAPTURE_STEPS` | [web/dbfs/capture-steps.ts](web/dbfs/capture-steps.ts) | The steps of the capture length, 10 s … 5 min. |
| `const SPEED_STEPS` | [web/dbfs/capture-steps.ts](web/dbfs/capture-steps.ts) | The steps of the capture speed (60, 120, 240, 480, 960 FPS). |
| `sliderToSeconds(val)` | [web/dbfs/capture-steps.ts](web/dbfs/capture-steps.ts) | Gives the capture length in seconds for a slider position. |
| `secondsToSlider(sec)` | [web/dbfs/capture-steps.ts](web/dbfs/capture-steps.ts) | Gives the slider position nearest to a capture length in seconds. |
| `formatDuration(sec)` | [web/dbfs/capture-steps.ts](web/dbfs/capture-steps.ts) | Gives the label of a capture length (for example '1 min 30'). |
| `bindDisplayOptions(v)` | [web/dbfs/display-options.ts](web/dbfs/display-options.ts) | Connects each display option. |
| `sampleCurve(v, L, win, hist, histNorm, out)` | [web/dbfs/draw-curve.ts](web/dbfs/draw-curve.ts) | Samples one history trace: one y for each fixed pixel column, from maxX (c = 0) to the left (c = numCols). |
| `drawCurve(v, ctx, L, win, hist, strokeCol, fillCol, lineW, doFill, _fadeChannels, histNorm)` | [web/dbfs/draw-curve.ts](web/dbfs/draw-curve.ts) | Draws one history trace on a 2D context, one point for each fixed pixel column (sampleCurve), with an optional fill to the floor. |
| `glScope(v)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Gives the GPU state of the scope, or null for the 2D path. |
| `glShow(s, on)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Shows or hides the stacked layers (a DOM write only on a change). |
| `glBegin(s, L)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Starts the GPU layer of W × H device px (cleared to transparent). |
| `glUnder(s, v, L, capSec, beta, logBetaDenom)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Draws the under layer when its key changed: the translucent background and the time axis, drawn on the off-screen copy and then copied once into the page. |
| `glCurve(s, v, L, win, hist, stroke, fill, lineW, doFill, histNorm)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Draws one history trace on the GPU: the line, then the fill to the floor, as drawCurve does on a 2D context. |
| `glPhase(s, v, L, win, mc)` | [web/dbfs/gl-traces.ts](web/dbfs/gl-traces.ts) | Draws the phase plot on the GPU: the band, its dashed guide lines, the trace's line and its solid fill from 0° up. |
| `drawGraph(v, L, direct)` | [web/dbfs/graph.ts](web/dbfs/graph.ts) | Draws the graph layer and gives the context it drew on: the shown canvas itself on the GPU path when `direct` (no text to draw in this frame), else the … |
| `const LIME_DB` | [web/dbfs/grid-levels.ts](web/dbfs/grid-levels.ts) | The level of the lime line: −18 dBFS (0 VU). |
| `const GRID_DBS` | [web/dbfs/grid-levels.ts](web/dbfs/grid-levels.ts) | The grid levels: a standard 6 dB step, +6 … −60. |
| `hintOf(g)` | [web/dbfs/grid-levels.ts](web/dbfs/grid-levels.ts) | Gives the industry hint of a level in brackets ("(BROADCAST)", "(0 VU)" …), or '' for a plain number. |
| `activeGridDbs(v)` | [web/dbfs/grid-levels.ts](web/dbfs/grid-levels.ts) | Gives the levels that show. |
| `allocHistories(v, n)` | [web/dbfs/history.ts](web/dbfs/history.ts) | Makes each history ring buffer again with n entries (levels at −60, phase at +1). |
| `resizeBuffer(v, newSize)` | [web/dbfs/history.ts](web/dbfs/history.ts) | Changes the size of the ring buffers and empties them. |
| `clearHistory(v)` | [web/dbfs/history.ts](web/dbfs/history.ts) | Empties the history, the envelopes, the maxima and the clip counts. |
| `pushSample(v, dbL, dbR, lufsM, lufsS, phase, dbSum, dbDiff, lufsI)` | [web/dbfs/history.ts](web/dbfs/history.ts) | Adds the current levels to the history at the capture speed, with a peak envelope on each trace. |
| `bindHudDrag(v, container)` | [web/dbfs/hud-drag.ts](web/dbfs/hud-drag.ts) | Lets a pointer or a finger drag the HUD by its header, kept in the wrapper. |
| `updateHudReadout(v, live, bufLen)` | [web/dbfs/hud-readout.ts](web/dbfs/hud-readout.ts) | Writes the newest values into the HUD rows, the time scale (or the signal-loss warning) and the clip count. |
| `drawSignalLossWarning(v, ctx, L, now)` | [web/dbfs/hud-readout.ts](web/dbfs/hud-readout.ts) | Draws the flashing warning on the scope after 10 s without a signal. |
| `const TRACE_TOGGLES` | [web/dbfs/hud-toggles.ts](web/dbfs/hud-toggles.ts) | Each trace flag, its localStorage key and the id of its drawer checkbox. |
| `queryHudElements(v, container)` | [web/dbfs/hud-toggles.ts](web/dbfs/hud-toggles.ts) | Keeps the HUD's readouts, checkboxes and rows on the view. |
| `updateTraceToggles(v)` | [web/dbfs/hud-toggles.ts](web/dbfs/hud-toggles.ts) | Sets the HUD checkboxes, the dim HUD rows and the drawer checkboxes from the trace flags. |
| `bindHudTraceToggles(v)` | [web/dbfs/hud-toggles.ts](web/dbfs/hud-toggles.ts) | Connects the HUD checkboxes: a change sets the trace, saves it and syncs each checkbox. |
| `bindDrawerTraceToggles(v)` | [web/dbfs/hud-toggles.ts](web/dbfs/hud-toggles.ts) | Connects the drawer's trace checkboxes. |
| `initCanvas(v)` | [web/dbfs/init-canvas.ts](web/dbfs/init-canvas.ts) | Builds the scope's DOM, keeps its elements, and connects each control and input. |
| `cachedLayer(owner, name, key, w, h, build)` | [web/dbfs/layer-cache.ts](web/dbfs/layer-cache.ts) | Gives the layer `name` of `owner`, w × h device px, drawn by build when the key changed (or the first time); null when no 2D context can be had. |
| `computeLayout(v)` | [web/dbfs/layout.ts](web/dbfs/layout.ts) | Calculates the geometry of this frame. |
| `drawCursorTrace(v, ctx, L)` | [web/dbfs/leading-edge.ts](web/dbfs/leading-edge.ts) | Draws the dashed cursor line at the pointer (requirement 5). |
| `drawLeadingDots(v, ctx, L)` | [web/dbfs/leading-edge.ts](web/dbfs/leading-edge.ts) | Draws a dot for the current value of each trace that is on, at the right edge. |
| `extractLiveLevels(levels)` | [web/dbfs/live-levels.ts](web/dbfs/live-levels.ts) | Gets the live levels from a telemetry frame. |
| `trackSignal(v, levels, live, now)` | [web/dbfs/live-levels.ts](web/dbfs/live-levels.ts) | Records if a signal is present. |
| `zeroVuDbfs()` | [web/dbfs/loudness-zone.ts](web/dbfs/loudness-zone.ts) | Gives 0 VU in dBFS from the DR's reading (−18 when the model is not ready). |
| `drawLoudnessZone(ctx, L, mc)` | [web/dbfs/loudness-zone.ts](web/dbfs/loudness-zone.ts) | Draws the orange zone, and its threshold lines while the DR is adjusted. |
| `drawMinuteMarkers(v, ctx, L, nowMs)` | [web/dbfs/minute-markers.ts](web/dbfs/minute-markers.ts) | Draws a vertical line with sparkles at each minute (:00 s) on the timeline. |
| `drawNtpDots(v, ctx, L, nowMs)` | [web/dbfs/ntp-dots.ts](web/dbfs/ntp-dots.ts) | Draws a maple leaf on the timeline at each time receipt, and records each leaf for the hit test. |
| `class NtpReceiptCardController` | [web/dbfs/ntp-receipt-card.ts](web/dbfs/ntp-receipt-card.ts) | Controls the NTP receipt card on the scope (floating or pinned). |
| `const ntpReceiptCard` | [web/dbfs/ntp-receipt-card.ts](web/dbfs/ntp-receipt-card.ts) | The one NTP receipt card of the scope. |
| `createDarkPalette()` | [web/dbfs/palette-dark.ts](web/dbfs/palette-dark.ts) | Gives a new copy of the dark palette. |
| `const PAL_MC_DARK` | [web/dbfs/palette-mccurdy-dark.ts](web/dbfs/palette-mccurdy-dark.ts) | The McCurdy dark colours. |
| `const PAL_MC` | [web/dbfs/palette-mccurdy.ts](web/dbfs/palette-mccurdy.ts) | The McCurdy light colours. |
| `const PAL_MXL` | [web/dbfs/palette-mxl.ts](web/dbfs/palette-mxl.ts) | The MXL colours. |
| `const PAL_WBS_CA` | [web/dbfs/palette-wbs-ca.ts](web/dbfs/palette-wbs-ca.ts) | The Ward-Beck.ca colours. |
| `const PAL_WBS_UK` | [web/dbfs/palette-wbs-uk.ts](web/dbfs/palette-wbs-uk.ts) | The British Ward Beck colours. |
| `applyThemePalette(v)` | [web/dbfs/palette.ts](web/dbfs/palette.ts) | Sets v.PAL for the page's theme and gives true for a light background. |
| `phaseBand(L)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | The geometry of the phase band: its top and bottom y, and the change from degrees to y. |
| `const phaseColour` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Gives the colour of the phase trace and its scale. |
| `drawPhaseScale(v, ctx, L, mc)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Draws the band, the guide lines and the scale, under the trace. |
| `drawPhaseLabels(v, ctx, L)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Draws the three labels of the phase scale (180° PHASE, 90°, 0°) from a cached sprite. |
| `drawPhaseLabelsOver(v, ctx, L)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Draws the 90° and 0° labels again, on top of the fill. |
| `samplePhase(v, L, win, out)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Samples the phase trace: one y for each pixel column from maxX (c = 0) to minX, written into out (grown when short). |
| `drawPhasePlot(v, ctx, L, win, mc)` | [web/dbfs/phase-plot.ts](web/dbfs/phase-plot.ts) | Draws the phase band, its scale and the phase trace with a solid fill, on a 2D context. |
| `bindPointerInput(v, wrapper)` | [web/dbfs/pointer-input.ts](web/dbfs/pointer-input.ts) | Connects the pointer move, click, leave and wheel events of the canvas wrapper. |
| `readingText(lkfs, gated, dialnorm)` | [web/dbfs/programme-marks.ts](web/dbfs/programme-marks.ts) | Gives the label of the reading: "PROGRAMME −23.8 DN 24", or FULL MIX under 8 % speech. |
| `drawProgrammeMarks(v, ctx, L, nowMs)` | [web/dbfs/programme-marks.ts](web/dbfs/programme-marks.ts) | Draws the overlay. |
| `const PYR_LEVELS` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | The number of pyramid levels (blocks of max. 16384 samples). |
| `pyrSources(v)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Gives the history arrays that have a pyramid. |
| `pyrReset(v)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Makes the pyramids again, empty. |
| `pyrPush(v)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Adds the sample at v.head to each block level. |
| `rawAt(v, hist, a)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Gives the raw sample at the absolute index a (linear interpolation, kept in the buffer). |
| `blockAt(v, hist, l, b, useMean)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Gives the value (max. or mean) of block b at level l, kept in the valid blocks. |
| `levelAt(v, hist, l, a, useMean)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Gives level l at the absolute position a (interpolated between the centres of the blocks). |
| `pyrSample(v, hist, a, samplesPerPx, pos, meanOnly)` | [web/dbfs/pyramid.ts](web/dbfs/pyramid.ts) | Gives a trilinear sample: level f = log2(samples per pixel) + extra blur, mixed between the two nearest levels. pos = 0 (newest, right) … 1 (oldest, left). |
| `drawReferenceLines(v, ctx, L, grid, mc)` | [web/dbfs/reference-lines.ts](web/dbfs/reference-lines.ts) | Draws the solid reference lines and their labels on top of the graph, with low contrast. |
| `renderFrame(v, _model, levels)` | [web/dbfs/render.ts](web/dbfs/render.ts) | Renders one frame of the scope. |
| `drawSampleScope(v, L)` | [web/dbfs/sample-scope.ts](web/dbfs/sample-scope.ts) | Draws the SAMPLES view from the sample tap, or NO AUDIO. |
| `loadSavedScopeOptions()` | [web/dbfs/saved-options.ts](web/dbfs/saved-options.ts) | Reads the saved options. |
| `drawSparkle(ctx, cx, cy, size, opacity, col, rot)` | [web/dbfs/sparkle.ts](web/dbfs/sparkle.ts) | Draws a sparkle (✦): a star with four points, at (cx, cy), with an optional rotation. |
| `const DBFS_TEMPLATE` | [web/dbfs/template.ts](web/dbfs/template.ts) | The scope's HTML. |
| `const TIME_LABEL_PX` | [web/dbfs/time-axis-band.ts](web/dbfs/time-axis-band.ts) | The size of the time labels, in CSS px. |
| `const TIME_LABEL_GAP_PX` | [web/dbfs/time-axis-band.ts](web/dbfs/time-axis-band.ts) | The gap between the axis line and the top of the labels, in CSS px. |
| `timeAxisBand(padT, plotH, dpr)` | [web/dbfs/time-axis-band.ts](web/dbfs/time-axis-band.ts) | Gives the top and the bottom of the band of the time labels, in device px. |
| `drawTimeAxis(v, ctx, L, capSec, beta, logBetaDenom)` | [web/dbfs/time-axis.ts](web/dbfs/time-axis.ts) | Draws the time axis of the current time scale. |
| `timeAxisKey(v, capSec, beta, logBetaDenom)` | [web/dbfs/time-axis.ts](web/dbfs/time-axis.ts) | Gives a key of what drawTimeAxis would draw now: the mode, the span and each label. |
| `const TIME_MODE_LIN` | [web/dbfs/time-mode-lin.ts](web/dbfs/time-mode-lin.ts) | The LINEAR time scale: 6 ticks at equal distances, with vertical grid lines. |
| `const TIME_MODE_LOG` | [web/dbfs/time-mode-log.ts](web/dbfs/time-mode-log.ts) | The LOGARITHMIC time scale: 6 ticks, no vertical grid lines. |
| `const TIME_MODE_SAMPLES` | [web/dbfs/time-mode-samples.ts](web/dbfs/time-mode-samples.ts) | The SAMPLES time scale. |
| `const TIME_MODE_SUPER_LOG` | [web/dbfs/time-mode-super-log.ts](web/dbfs/time-mode-super-log.ts) | The SUPER TRANSIENT LOG time scale: 6 ticks, no vertical grid lines. |
| `timeModeSpec(mode)` | [web/dbfs/time-modes.ts](web/dbfs/time-modes.ts) | Gives the time scale of a mode. |
| `isWarpedMode(mode)` | [web/dbfs/time-modes.ts](web/dbfs/time-modes.ts) | Gives true when x has the beta log warp ('log' and 'super_log'). |
| `formatTimeOfDay(secAgo)` | [web/dbfs/time-modes.ts](web/dbfs/time-modes.ts) | Gives the time of day secAgo seconds ago (for example 21:15:30). |
| `const fadeInfo` | [web/dbfs/trace-styles.ts](web/dbfs/trace-styles.ts) | The parts of each fade gradient that fadeGrad made. |
| `computeTraceStyles(v, ctx, L)` | [web/dbfs/trace-styles.ts](web/dbfs/trace-styles.ts) | Gives the paints of the traces for this frame. |
| `computeTraceWindow(v, L, capSec, beta, logBetaDenom)` | [web/dbfs/trace-window.ts](web/dbfs/trace-window.ts) | Gives the window of this frame, or null when fewer than 2 samples show (nothing to draw). |
| `kAtX(v, L, win, x)` | [web/dbfs/trace-window.ts](web/dbfs/trace-window.ts) | Gives the sample position k (0 = the oldest that shows) at screen x, and the warp coordinate u (0 in linear mode). |
| `drawTraces(v, ctx, L, win, s, mc, gl)` | [web/dbfs/traces.ts](web/dbfs/traces.ts) | Draws each trace that is on, from the back to the front: on the GPU when gl is given (gl-traces.ts, XTM.WBSps.ca#113), else on the 2D context. |
| `setDocked(v, docked)` | [web/dbfs/view-settings.ts](web/dbfs/view-settings.ts) | Docks or floats the HUD, saves the choice and updates the dock key. |
| `setBeta(v, b)` | [web/dbfs/view-settings.ts](web/dbfs/view-settings.ts) | Sets the log warp (beta, min. 1). |
| `setTimeMode(v, mode)` | [web/dbfs/view-settings.ts](web/dbfs/view-settings.ts) | Sets the time scale and updates its keys. |
| `setCaptureLength(v, seconds)` | [web/dbfs/view-settings.ts](web/dbfs/view-settings.ts) | Sets the capture length (1 s … the max.) and updates its slider and label. |
| `handleResize(v, box?)` | [web/dbfs/view-settings.ts](web/dbfs/view-settings.ts) | Sizes the canvases to the scope's box (max. 2 device pixels for each CSS pixel). |
| `alignVuZero(v, L)` | [web/dbfs/vu-align.ts](web/dbfs/vu-align.ts) | Gives the VU module the height of 0 VU, in px from the top of its panel. |
| `const watermarkCard` | [web/dbfs/watermark-card.ts](web/dbfs/watermark-card.ts) | The one watermark card of the scope. |
| `setHoveredWatermark(d)` | [web/dbfs/watermark-marks.ts](web/dbfs/watermark-marks.ts) | Sets the hovered detection. |
| `watermarkHit(x, y)` | [web/dbfs/watermark-marks.ts](web/dbfs/watermark-marks.ts) | Gives the marker at (x, y), or null. |
| `drawWatermarkMarks(v, ctx, L, nowMs)` | [web/dbfs/watermark-marks.ts](web/dbfs/watermark-marks.ts) | Draws a line and an 'N' flag for each detection in the capture window. |
| `drawZoomOverlay(v, ctx, L)` | [web/dbfs/zoom-overlay.ts](web/dbfs/zoom-overlay.ts) | Draws the zoom badge for 1.9 s after a zoom, or the scroll hint while the pointer is on the lime line. |
| `class DbfsView` | [web/dbfs-view.ts](web/dbfs-view.ts) | The dBFS and ITU-R BS.1770 / EBU R128 loudness scope: a strip chart of the peak dBFS of L and R and the loudness (momentary and short-term LUFS), −60 … +6 dBFS. |
| `computeKWeightingCoefficients(engine, fs)` | [web/dsp/k-weighting.ts](web/dsp/k-weighting.ts) | Calculates the K-weighting coefficients for the sample rate fs and writes them into the engine. |
| `kShelfStep(engine, s, x)` | [web/dsp/k-weighting.ts](web/dsp/k-weighting.ts) | Filters one sample through K-weighting stage 1 (the high shelf). |
| `kHighPassStep(engine, s, x)` | [web/dsp/k-weighting.ts](web/dsp/k-weighting.ts) | Filters one sample through K-weighting stage 2 (the RLB high pass). |
| `const LUFS_ABSOLUTE_GATE_Z` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | The absolute gate: the mean square of −70 LUFS. |
| `computeLufsTimeConstants(engine, fs)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Calculates the integrator factors of M (400 ms) and S (3000 ms) for blocks of 1024 samples. |
| `toLufs(z)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Changes a mean-square energy to LUFS, with a floor of −60 LUFS. |
| `accumulateIntegrated(st, blockTotalZ)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Adds the energy of one block to the integrated accumulator. |
| `integratedLufs(st)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Gives the gated integrated loudness, or −Infinity before the first gated block. |
| `const LRA_STEP_SEC` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | The time between two short-term values in the LRA history (s). |
| `const LRA_HISTORY_MAX` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | The most values in the LRA history: 5 min at 10 values each second. |
| `const LRA_RELATIVE_GATE_LU` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | The LRA relative gate (LU below the mean of the history). |
| `pushShortTerm(st, lufsS, blockSec)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Adds the short-term loudness of one block of `blockSec` seconds. |
| `loudnessRange(st)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Gives the loudness range (LU, EBU Tech 3342): p95 − p10 of the short-term values above the relative gate (−20 LU below their mean energy). |
| `integrateMomentaryShort(engine, zBlockL, zBlockR, hasSignal, frames)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Moves the M and S mean-square integrators (the JavaScript path) forward by one block of `frames` samples. |
| `clearLufsAccumulators(st)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Clears the JavaScript M, S, I and LRA accumulators. |
| `resetLoudness(engine)` | [web/dsp/loudness.ts](web/dsp/loudness.ts) | Resets the BS.1770 integrated loudness and the LRA accumulators, in JavaScript and in the WebAssembly DSP. |
| `const programme` | [web/programme.ts](web/programme.ts) | The one state of the page. |
| `initScopeOptions(ctx)` | [web/settings/scope-options.ts](web/settings/scope-options.ts) | Connects the scope's CLEAR, the log-warp select and the time-scale select to the dBFS view. |

</details>

`data-*` handles (the code looks for them): `data-gl`, `data-wm`.
<!-- /made:hooks -->

## Build with it

<!-- made:build -->
The crate `wbs-programme` is a member of the workspace of the [Ward-Beck Audio Tap](https://github.com/WardBeckSystems/Ward-Beck-Audio-Tap), where this repo is `modules/Loudness.WBSps.ca`. It builds there, not alone. Another crate of the workspace uses it with:

```toml
[dependencies]
wbs-programme = { path = "../../Loudness.WBSps.ca/rust" }
```

The example [docs/example.ts](docs/example.ts):

```ts
// The loudness of 1 s of a 1 kHz tone at -18 dBFS on the left and right channels: -18 LUFS.
// The functions take the engine as a plain object, so they run with no page and no audio card.
import { computeKWeightingCoefficients, kShelfStep, kHighPassStep } from '../web/dsp/k-weighting';
import { toLufs } from '../web/dsp/loudness';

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

Build and test:

```sh
git clone --recurse-submodules https://github.com/WardBeckSystems/Ward-Beck-Audio-Tap && cd Ward-Beck-Audio-Tap
cargo test -p wbs-programme

# the face, in the XTM
git clone --recurse-submodules https://github.com/WardBeckSystems/XTM.WBSps.ca && cd XTM.WBSps.ca
npm install && npx vite
```
<!-- /made:build -->

Build it with any TypeScript bundler, in the folder that holds this repo and the XTM's `src/`.

## Reuse it

<!-- made:reuse -->
- **As a Tap plugin**: `wbs-programme` plugs into the Audio Tap. Put it in the dependencies of `host/`; the host finds its `plug()`. Leave it out, and the Tap runs without it.
- **As a face**: the XTM mounts this repo as `Loudness.WBSps.ca/`. The face imports the parts that it shares (the module shell, the dot screens) from the `src/` of the XTM, so it runs inside the XTM or a page with that folder. The XTM uses it so (`src/app.ts`):

  ```ts
  import { DbfsView } from '../Loudness.WBSps.ca/web/dbfs-view';
  ```
- **Licence**: Apache 2.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)). Keep the notices. Ward-Beck Systems is a trademark; the licence does not cover the name.
<!-- /made:reuse -->

- **The measurement:** `web/dsp/` (JavaScript) or `assembly/` (AssemblyScript, one function per file). The two give the same
  values. The XTM's `src/` gives only types to `web/dsp/`.
- **The chart:** the `DbfsView` class in `web/dbfs-view.ts`. It needs the XTM's `src/` (the panel kit, the feeds, the themes).

## Test

<!-- made:test -->
The tests and the procedure by hand: [TEST.md](TEST.md). From the XTM's folder:

```sh
node tools/module-test.mjs Loudness.WBSps.ca
```
<!-- /made:test -->

## PROGRAMME loudness and dialnorm (ATSC A/85)

ATSC A/85:2026-07 measures long-form content by its dialogue: BS.1770 with the absolute gate of −70 LKFS, **no
relative gate**, and only the blocks in which someone speaks (A/85 5.1.1, 5.2.2, 5.2.4). Under 8 % speech the full mix
stands in (5.2.5). The dialnorm of the AC-3 stream should agree with the reading within ±2 dB (section 6, 7.1). Papers:
[ATSC A/85](https://www.atsc.org/atsc-documents/a85-techniques-for-establishing-and-maintaining-audio-loudness-for-digital-television/),
ATSC A/52:2018 5.4.2.8 (dialnorm, 1 … 31).

The Tap measures it (`rust/`, crate `wbs-programme`, its own process `programme`), because telling speech from music
takes Whisper:

```text
  the flow the XTM meters (POST /api/programme {flow})
    ├► K-weighting, 400 ms blocks (75 % overlap), absolute gate −70 LKFS, no relative gate ──────────────┐
    └► 16 kHz mono ► phrases ► Whisper tiny.en (two threads) ► the phrases with words ──────────────────┤
                                          gate.rs: the blocks in a phrase with words = PROGRAMME ◄──────┘
```

- Whisper's sound labels, such as "(upbeat music)", are no words. Sung words are: the lead vocal is then the anchor.
- A block waits 12 s before it counts, so that Whisper has heard its phrase. The marks and the history hold 5 minutes.
- Lazy: the Tap reads and listens only while a page asked in the last minute; the model goes after two minutes.

On the chart (`web/programme.ts`, `web/dbfs/programme-marks.ts`): a green band at the foot where someone spoke, the
PROGRAMME trace (in the theme's ink), and the dashed dialnorm line at −dialnorm, with its lamp: green when it agrees, red when not, grey
before a reading. The label reads `PROGRAMME −23.8  DN 24`, or `FULL MIX` under 8 % speech; a 5.1 flow adds
`DMX +1.8`.

A 5.1 flow (L R C LFE Ls Rs) is measured in its stereo downmix too (A/85 5.2.7): Lo = L + 0.707 C + 0.707 Ls,
Ro = R + 0.707 C + 0.707 Rs, the A/52 cmixlev and surmixlev of −3 dB that the M429's AC-3 carries, gated by the same
blocks. `buildup` is how much louder the downmix reads: the same sound in phase in L, C and R reads +2.9 dB, the
surrounds alone −4.5 dB.

```text
GET  /api/programme[?flow=]  {flow, state, error, programme, full, speech, gated, blocks, downmix, buildup,
                              dialnorm, dialnorm_from, dialnorm_for, agree, marks: [[start, end] …], history: [[t, lkfs] …], now}
POST /api/programme          {flow?, dialnorm? (1 … 31), clear?: true}
```

Several flows at once: the one the XTM meters (POST `flow`), and each one asked by name (`?flow=`): an M429 Codec Link
in DIALNORM AGILE asks for its input (A/85 7.5). The dialnorm that AGREE checks is the one an M429 sends in AC-3 from
that flow (`dialnorm_from`: `M429 LINK n`), else the one set here (`SET`).

Tried on recordings (2026-12-17): speech heard as words in a voice-over 78 %, a drum kit 0 %, a plucked melody 0 %.
A voice-over cut with a drum kit 8 dB louder, 10 s each, reads PROGRAMME −14.1 against −15.3 for the voice alone (the
full mix −11.6): the phrase that runs into the drums counts whole. Whisper takes about 4–12 % of one core.

The M429 Codec Link writes dialnorm into its AC-3 stream (Codec-Link.WBSps.ca).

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
