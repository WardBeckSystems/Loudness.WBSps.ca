/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The state of the M437 PROGRAMME loudness of ATSC A/85, measured in the Tap (Loudness.WBSps.ca/rust): the poll of
 * GET /api/programme, and the flow it measures, which is the flow these meters show.
 *
 * Why: A/85:2026-07 measures long-form content by its dialogue (5.1.1, 5.2.2, 5.2.4), with BS.1770 and no relative
 * gate; under 8 % speech the full mix stands in (5.2.5). Telling speech from music takes Whisper, so the Tap does it.
 * The user asked for it on the loudness chart (user, 2026-12-17: "this should be overlayed on the loudness metering
 * over time as well").
 *
 * Polls once a second while the chart shows ("lazy off screen"); the Tap measures only while it is asked.
 * Used by: dbfs/programme-marks.ts, dbfs/init-canvas.ts.
 */
import { isShown } from '../../src/modules/visible-loop';
import { tapBase } from '../../src/core/tap-base';
import { audio } from '../../src/audio/audio-engine';

/** GET /api/programme. */
export interface Programme {
  flow: string;
  state: string;
  error: string;
  /** PROGRAMME, LKFS; null before the first block counts (the Tap holds a block 12 s, for Whisper). */
  programme: number | null;
  full: number | null;
  /** A/85 5.2.7: PROGRAMME of the Lo/Ro downmix of a 5.1 flow (−3 dB centre and surrounds); null for other flows. */
  downmix?: number | null;
  /** downmix − programme, dB: above 0 the stereo listener hears it louder (the "build-up", up to 3 dB). */
  buildup?: number | null;
  /** The share of the counted blocks with speech, 0 … 1. */
  speech: number;
  gated: boolean;
  blocks: number;
  dialnorm: number;
  /** Where dialnorm comes from: "M429 LINK n" (the AC-3 stream it sends from this flow) or "SET". */
  dialnorm_from: string;
  /** The dialnorm that agrees with the reading. */
  dialnorm_for: number | null;
  /** dialnorm within ±2 dB of PROGRAMME (A/85 section 6); null before a reading. */
  agree: boolean | null;
  /** The phrases with words, [start, end] unix s. */
  marks: [number, number][];
  /** PROGRAMME each second, [unix s, LKFS]. */
  history: [number, number | null][];
  /** The Tap's clock, unix s. */
  now: number;
}

const ON_MS = 1000, GONE_MS = 15000;

class ProgrammeState {
  p: Programme | null = null;
  private skewMs = 0;
  private shownBy: Element[] = [];
  private timer = 0;
  private told = '';

  /** Polls while `el` shows. */
  watch(el: Element): void {
    this.shownBy.push(el);
    if (!this.timer) void this.tick();
  }

  /** A time of the Tap (unix s) on this page's clock, ms. */
  localMs(at: number): number { return at * 1000 - this.skewMs; }

  private async tick(): Promise<void> {
    const on = this.shownBy.some((e) => isShown(e));
    if (on) await this.poll();
    this.timer = window.setTimeout(() => void this.tick(), !on || this.p ? ON_MS : GONE_MS);
  }

  /** Gets the reading, and names the flow first when the meters show another one. */
  private async poll(): Promise<void> {
    try {
      const flow = audio.mxlFeed?.flowId ?? '';
      if (flow && flow !== this.told && flow !== this.p?.flow) {
        await this.set({ flow });
      } else {
        const r = await fetch(`${tapBase()}/api/programme`, { cache: 'no-store' });
        if (!r.ok) throw new Error(String(r.status));
        this.take(await r.json());
      }
      this.told = flow;
    } catch {
      this.p = null;
    }
  }

  private take(p: Programme): void {
    this.p = p;
    this.skewMs = p.now * 1000 - Date.now();
  }

  /** Sends a change (flow, dialnorm 1 … 31, clear). Gives the error text, or ''. */
  async set(change: { flow?: string; dialnorm?: number; clear?: true }): Promise<string> {
    try {
      const r = await fetch(`${tapBase()}/api/programme`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change) });
      const j = await r.json();
      if (!r.ok) return String(j?.error ?? r.status);
      this.take(j);
      return '';
    } catch { return 'NO TAP'; }
  }
}

/** The one state of the page. */
export const programme = new ProgrammeState();

/**
 * The name of what the meters (and the loudness chart) read now, in capitals, max. 18 characters: NO INPUT when
 * nothing. Why: the PROGRAMME label names its source (user, 2026-12-17).
 */
export function meterName(): string {
  const a = audio as unknown as { sourceType?: string; meterLabel?: string; mxlFeed?: { flowId?: string } | null };
  if (!a.sourceType || a.sourceType === 'none') return 'NO INPUT';
  const n = (a.meterLabel || a.mxlFeed?.flowId || '').trim().toUpperCase();
  return n.length > 18 ? `${n.slice(0, 17)}…` : n;
}
