/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The dBFS and loudness scope of the LOUDNESS tab (ANALYZERS → LOUDNESS): the DbfsView class and its state.
 *
 * Why: the user asked for a loudness analyzer of modules (user, 2026-12-06: "the loudness analyzer should be modular
 * now"). This file holds only the view's state and its small methods. The jobs are in ./dbfs/*:
 * - history.ts, pyramid.ts: the ring buffers and the anti-shimmer peak pyramid.
 * - init-canvas.ts and the bind files: the DOM, the HUD and the settings drawer.
 * - view-settings.ts: the setters (dock, beta, time scale, capture length, resize).
 * - render.ts → graph.ts: the render of each frame, and the off-screen graph layer (time-mode-*, palette-*).
 * Used by: the XTM src/app.ts, src/app/app-context.ts, src/config/config-*.ts.
 */
import type { MeterFrameTelemetry, TimeScaleMode } from '../../src/types/telemetry';
import type { XtmModel } from '../../src/models/xtm-model';
import type { VisibleNtpDot, NtpReceipt } from '../../src/time/ntp-types';
import { sliderToSeconds, secondsToSlider, formatDuration } from './dbfs/capture-steps';
import { allocHistories, resizeBuffer, clearHistory, pushSample } from './dbfs/history';
import { PYR_LEVELS, pyrSources, pyrReset, pyrPush, rawAt, blockAt, levelAt, pyrSample } from './dbfs/pyramid';
import { loadSavedScopeOptions } from './dbfs/saved-options';
import { createDarkPalette } from './dbfs/palette-dark';
import { PAL_MC } from './dbfs/palette-mccurdy';
import { initCanvas } from './dbfs/init-canvas';
import { setDocked, setBeta, setTimeMode, setCaptureLength, handleResize } from './dbfs/view-settings';
import { renderFrame } from './dbfs/render';
import { moveVane } from '../../src/modules/insert-rack';
/**
 * The dBFS and ITU-R BS.1770 / EBU R128 loudness scope: a strip chart of the peak dBFS of L and R and the
 * loudness (momentary and short-term LUFS), −60 … +6 dBFS.
 *
 * It took ideas from APK.softapp.TEST.AUDIO.DbfsMeters (LikeDotAudio) and from broadcast mastering scopes.
 * - The time scale is logarithmic (the default, more room for the recent history), super log, linear or SAMPLES.
 * - The capture length is max. 5 minutes. Nothing older stays. CLEAR empties it.
 * - The reference grid has a 6 dB step (grid-levels.ts). The log modes have no vertical grid lines.
 * - The hover HUD shows the values, so the canvas has no legend.
 * Why: the XTM's LOUDNESS tab shows the level and the loudness over time.
 */
export class DbfsView {
  container: HTMLElement | null;
  canvas: HTMLCanvasElement | null = null;
  ctx: CanvasRenderingContext2D | null = null;
  graphCanvas: HTMLCanvasElement | null = null;
  graphCtx: CanvasRenderingContext2D | null = null;
  graphDirty: boolean = true;
  renderFrameCount: number = 0;
  _lastGraphRenderTime: number = 0;

  /** The time scale ('log' is the default). */
  timeMode: TimeScaleMode = 'log';
  /** Called when a key in the scope changes the time scale (scope-options.ts saves it). */
  onTimeModeChange: ((mode: TimeScaleMode) => void) | null = null;
  /** The audio engine, for the raw-sample tap of the SAMPLES time scale. */
  audioEngine: any = null;
  /** The log warp of the time axis (min. 1). */
  beta: number = 15;
  logBetaDenom: number = Math.log(1 + 15);

  /** The max. capture length, in s (5 min). */
  maxCaptureSec: number = 300;
  /** The capture length that shows, in s. */
  captureLength: number = 60;
  /** The history samples in each second (FPS). */
  captureSpeed: number = 60;
  lastPushTime: number = 0;
  pushAccumulator: number = 0;

  bufferSize: number;

  // The anti-shimmer peak pyramid (see dbfs/pyramid.ts). For each history array, level l holds the max. of fixed
  // blocks of 2^l samples. The blocks start at the absolute sample index, so they do not move when the graph scrolls.
  /** The number of pyramid levels (blocks of max. 16384 samples). */
  static readonly PYR_LEVELS = PYR_LEVELS;
  /** The number of samples written since the last clear. */
  absCount: number = 0;
  pyr: Map<Float32Array, { max: Float32Array[]; sum: Float32Array[] }> = new Map();
  /** The histL array that the pyramid was made for. */
  pyrFor: Float32Array | null = null;

  histL!: Float32Array;
  histR!: Float32Array;
  histSum!: Float32Array;
  histDiff!: Float32Array;
  histNormL!: Float32Array;
  histNormR!: Float32Array;
  histNormSum!: Float32Array;
  histNormDiff!: Float32Array;
  histLufsM!: Float32Array;
  histLufsS!: Float32Array;
  histLufsI!: Float32Array;
  histPhase!: Float32Array;

  // The peak envelopes (env*) and the 400 ms time-normalized values (norm*), in dBFS.
  envL: number = -60;
  envR: number = -60;
  envSum: number = -60;
  envDiff: number = -60;
  envLufsM: number = -60;
  envLufsS: number = -60;
  normL: number = -60;
  normR: number = -60;
  normSum: number = -60;
  normDiff: number = -60;
  /** The next write index of the ring buffers. */
  head: number = 0;
  /** The number of valid samples in the ring buffers. */
  count: number = 0;

  /** True while the pointer is on the lime line (−18 dBFS). */
  isHoveringLime: boolean = false;
  _lastHoveringLime: boolean = false;
  zoomFeedbackTime: number = 0;
  zoomFeedbackText: string = '';

  showChA: boolean;
  showChB: boolean;
  showSum: boolean;
  showDiff: boolean;
  showLufs: boolean;
  showLufsS: boolean;
  showLufsI: boolean;
  show0DbfsLine: boolean;
  /** The closed captions (ANC) over the trace. */
  showCaptions: boolean;
  /** The waveform fade at the left edge (requirement 14). */
  enableFade: boolean = false;
  /** The fade distance, in % (100 = no fade). */
  hfFadeDistance: number = 100;
  showHoverTelemetry: boolean = true;
  showCursorTrace: boolean = true;
  plotPhase: boolean = true;
  isDocked: boolean;
  hoverX: number | null = null;
  hoverY: number | null = null;

  visibleNtpDots: VisibleNtpDot[] = [];
  hoveredNtpReceipt: NtpReceipt | null = null;

  peakMaxL: number = -60;
  peakMaxR: number = -60;
  lufsMaxM: number = -60;
  clipCountL: number = 0;
  clipCountR: number = 0;

  lastAudioTime: number = performance.now();
  hasSignalLost: boolean = false;

  /** The palette of the current theme. */
  PAL: Record<string, string>;
  /** A copy of the dark palette, the base of each theme palette. */
  PAL_DARK: Record<string, string> | null = null;
  static readonly PAL_MC: Record<string, string> = PAL_MC;

  wrapper: HTMLElement | null = null;
  hudEl: HTMLElement | null = null;
  btnDock: HTMLElement | null = null;
  dockContainer: HTMLElement | null = null;

  hudChA: HTMLElement | null = null;
  hudChB: HTMLElement | null = null;
  hudSum: HTMLElement | null = null;
  hudDiff: HTMLElement | null = null;
  hudLufsM: HTMLElement | null = null;
  hudLufsS: HTMLElement | null = null;
  hudLufsI: HTMLElement | null = null;
  hudLra: HTMLElement | null = null;
  hudMax: HTMLElement | null = null;
  hudClipRow: HTMLElement | null = null;
  hudClips: HTMLElement | null = null;
  hudTimeMode: HTMLElement | null = null;

  hudChkChA: HTMLInputElement | null = null;
  hudChkChB: HTMLInputElement | null = null;
  hudChkSum: HTMLInputElement | null = null;
  hudChkDiff: HTMLInputElement | null = null;
  hudChkLufsM: HTMLInputElement | null = null;
  hudChkLufsS: HTMLInputElement | null = null;
  hudChkLufsI: HTMLInputElement | null = null;

  hudRowChA: HTMLElement | null = null;
  hudRowChB: HTMLElement | null = null;
  hudRowSum: HTMLElement | null = null;
  hudRowDiff: HTMLElement | null = null;
  hudRowLufsM: HTMLElement | null = null;
  hudRowLufsS: HTMLElement | null = null;
  hudRowLufsI: HTMLElement | null = null;

  _updateTraceToggles?: () => void;
  /** Called after CLEAR (scope-options.ts resets the loudness). */
  public onClear: (() => void) | null = null;
  ro?: ResizeObserver;
  /** The canvas size in device px, and the device pixel ratio (max. 2). */
  w: number = 0;
  h: number = 0;
  dpr: number = 1;

  /** Makes the view in containerEl with the saved options, and builds its DOM. Why: app.ts makes one view at start. */
  constructor(containerEl: HTMLElement | null) {
    this.container = containerEl;
    this.canvas = null;
    this.ctx = null;

    // The time scale: 'log' (the default) or another mode.
    this.timeMode = 'log';
    this.onTimeModeChange = null;
    this.beta = 15;
    this.logBetaDenom = Math.log(1 + 15);

    // The capture controls: max. 5 minutes (300 s) in the ring buffer, 60 s by default.
    this.maxCaptureSec = 300; // 5 minutes: no analyzer keeps more (user, 2026-12-05).
    this.captureLength = 60;  // In s (the default shows 60 s of the past).
    this.captureSpeed = 240;  // 60 … 960 FPS (the default is 240 FPS).
    this.lastPushTime = 0;

    // The ring buffer holds 5 minutes. Older samples are overwritten.
    this.bufferSize = Math.round(this.maxCaptureSec * this.captureSpeed);
    allocHistories(this, this.bufferSize);
    this.envL = -60;
    this.envR = -60;
    this.envSum = -60;
    this.envDiff = -60;
    this.normL = -60;
    this.normR = -60;
    this.normSum = -60;
    this.normDiff = -60;
    this.head = 0;
    this.count = 0;

    // The hover and zoom state of the lime line.
    this.isHoveringLime = false;
    this.zoomFeedbackTime = 0;
    this.zoomFeedbackText = '';

    // The options (requirements 5, 6, 8, 14, 18): the saved trace and display flags.
    const saved = loadSavedScopeOptions();
    this.showChA = saved.showChA;
    this.showChB = saved.showChB;
    this.showSum = saved.showSum;
    this.showDiff = saved.showDiff;
    this.showLufs = saved.showLufs;
    this.showLufsS = saved.showLufsS;
    this.showLufsI = saved.showLufsI;
    this.show0DbfsLine = saved.show0DbfsLine;
    this.showCaptions = saved.showCaptions;
    this.enableFade = false;         // The waveform fade (off by default: the full view).
    this.hfFadeDistance = 100;       // Requirement 14: the fade distance (100 % by default: no fade).
    this.showHoverTelemetry = true;  // Requirement 5: the hover HUD.
    this.showCursorTrace = true;     // Requirement 5: the cursor line.
    this.plotPhase = true;           // Requirement 18: the phase over time.
    this.isDocked = saved.isDocked;
    this.hoverX = null;
    this.hoverY = null;

    // The maxima and the clip counts.
    this.peakMaxL = -60;
    this.peakMaxR = -60;
    this.lufsMaxM = -60;
    this.clipCountL = 0;
    this.clipCountR = 0;

    // The palette (APK.audio and the usual broadcast mastering colours).
    this.PAL = createDarkPalette();

    this.initCanvas();
  }

  /** See capture-steps.ts. Why: the controls call these through the view. */
  sliderToSeconds(val: number | string): number { return sliderToSeconds(val); }
  secondsToSlider(sec: number): number { return secondsToSlider(sec); }
  formatDuration(sec: number): string { return formatDuration(sec); }

  /** Gives the span that shows, in s (the capture length, max. maxCaptureSec). Why: each drawing step uses it. */
  getActiveSpanSec(): number {
    return Math.min(this.maxCaptureSec || 300, this.captureLength);
  }

  /** See history.ts. Why: a new capture speed needs a new size. */
  resizeBuffer(newSize: number): void { resizeBuffer(this, newSize); }

  // The anti-shimmer pyramid (a mip-mapped history): see dbfs/pyramid.ts.
  private pyrSources(): Float32Array[] { return pyrSources(this); }
  private pyrReset(): void { pyrReset(this); }
  private pyrPush(): void { pyrPush(this); }
  private rawAt(hist: Float32Array, a: number): number { return rawAt(this, hist, a); }
  private blockAt(hist: Float32Array, l: number, b: number, useMean: boolean): number { return blockAt(this, hist, l, b, useMean); }
  private levelAt(hist: Float32Array, l: number, a: number, useMean: boolean): number { return levelAt(this, hist, l, a, useMean); }
  private pyrSample(hist: Float32Array, a: number, samplesPerPx: number, pos: number, meanOnly = false): number {
    return pyrSample(this, hist, a, samplesPerPx, pos, meanOnly);
  }

  /** Empties the history (history.ts). Why: CLEAR calls it. */
  clear(): void { clearHistory(this); }

  /** Builds the DOM (init-canvas.ts). Why: the constructor calls it. */
  initCanvas(): void { initCanvas(this); }

  /** See view-settings.ts. Why: the controls and the config call the setters through the view. */
  setDocked(docked: boolean): void { setDocked(this, docked); }
  setBeta(b: number): void { setBeta(this, b); }
  setTimeMode(mode: TimeScaleMode): void { setTimeMode(this, mode); }
  setCaptureLength(seconds: number): void { setCaptureLength(this, seconds); }
  handleResize(box?: { width: number; height: number }): void { handleResize(this, box); }

  /** Adds the current levels to the history (history.ts). Why: renderFrame calls it for each frame. */
  push(dbL: number, dbR: number, lufsM: number, lufsS: number, phase: number = 1.0, dbSum: number = -60, dbDiff: number = -60, lufsI: number = -60): void {
    pushSample(this, dbL, dbR, lufsM, lufsS, phase, dbSum, dbDiff, lufsI);
  }

  /** The needles of the VU module, L and R (init-canvas.ts). */
  vuNeedles: Element[] = [];
  /** Renders one frame and moves the VU needles. Why: the XTM's meter loop calls it for each frame. */
  render(model: XtmModel, levels: MeterFrameTelemetry): void {
    renderFrame(this, model, levels);
    // The VU module: LEFT and RIGHT.
    const d = levels.vuDb ?? [-Infinity, -Infinity];
    this.vuNeedles.forEach((n, i) => { const db = d[i] ?? -Infinity; moveVane(n, model.power && Number.isFinite(db) ? db : -30); });
  }
}
