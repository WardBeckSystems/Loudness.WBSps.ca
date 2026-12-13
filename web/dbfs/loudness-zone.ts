/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The orange loudness zone and its threshold lines. They follow the DR knob of the XTM.
 *
 * Why: the zone has its own state (the DR's last reading and the hover on the DR knob). It is a separate job from
 * the reference grid. Used by: reference-lines.ts (re-export for graph.ts).
 */
import type { ScopeLayout } from './layout';
import { cachedLayer } from './layer-cache';

/**
 * The height of the orange zone, in dB: the VU RANGE of the POD-22, from PR (−42) to 0 VU.
 *
 * Why: the user asked for it (user, 2026-12-05: "the orange range should be where the vu meter range currently is. so
 * as the DR dynamic range changes, the orange loudness bar moves with the DR"). 0 VU in dBFS comes from the DR's
 * reading (−18 dBFS at +4 dBu; src/audio/engine/reference.ts).
 */
const VU_RANGE_DB = 42;
/** The headroom from 0 VU to the upper orange line, in dB. Why: the user asked for it (user, 2026-12-05: "it should move with 3 dB of head room"). */
const HEADROOM_DB = 3;
/** Gives 0 VU in dBFS from the DR's reading (−18 when the model is not ready). Why: the zone and its lines move with the DR. */
export function zeroVuDbfs(): number {
  // The DR's own reading (src/views/xtm-view.ts): the CARD IN or SYST OUT sensitivity, or the McCurdy attenuator.
  const m = (window as any).xtmModel;
  if (!m?.lvlDb) return -18;
  const sens: number = m.mode === 'A' ? m.lvlDb(m.a.lvl) : m.mode === 'D' ? m.lvlDb(m.d.lvl) : m.getMcCurdySensitivityDb();
  // SYST OUT reads in dBFS (0 VU is at it). The others read in dBu (+4 dBu = −18 dBFS).
  return m.mode === 'D' ? sens : -18 + (sens - 4);
}
/** The glow of the threshold lines: it stays HOLD_MS after the DR moves or is hovered, then fades in FADE_MS. Why: the lines show only while the user adjusts the DR. */
const HOLD_MS = 400, FADE_MS = 1500;
let lastTop = NaN, touchedAt = -Infinity, drHover = false;
if (typeof document !== 'undefined') {
  // A hover on the DR knob (src/views/xtm/skins/wbs/vintage-center.ts #instrument-knob) lights the lines.
  document.addEventListener('pointerover', (e) => { if ((e.target as Element)?.closest?.('#instrument-knob')) drHover = true; });
  document.addEventListener('pointerout', (e) => {
    if ((e.target as Element)?.closest?.('#instrument-knob') && !(e.relatedTarget as Element | null)?.closest?.('#instrument-knob')) drHover = false;
  });
}
/** The owner of the cached threshold lines. */
const zoneOwner = {};

/**
 * Draws the threshold lines with their glows on the cached layer, at full strength: the orange pair and the red 0 VU.
 *
 * Why: the orange pair moves with the DR: PR at the bottom, 0 VU + 3 dB headroom at the top (max. 0 dBFS). A third
 * line, red, at 0 VU while the meter range moves (user, 2026-12-05: "in the orange lines being adjusted there should be
 * a red line indicating zero … a third temporary line for 0VU … where the 0VU would fall when the meter range is
 * moved"). It lights and fades with the orange pair.
 */
function buildThresholdLines(ctx: CanvasRenderingContext2D, L: ScopeLayout, yHi: number, yLo: number, yz: number): void {
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.900)';
  ctx.shadowColor = 'rgba(249, 115, 22, 0.800)';
  ctx.shadowBlur = 8 * L.dpr;
  ctx.lineWidth = 1.5 * L.dpr;
  ctx.setLineDash([]);
  ctx.beginPath();
  for (const yy of [yHi, yLo]) {
    ctx.moveTo(L.padL, yy);
    ctx.lineTo(L.padL + L.plotW, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.950)';
  ctx.shadowColor = 'rgba(239, 68, 68, 0.800)';
  ctx.beginPath();
  ctx.moveTo(L.padL, yz);
  ctx.lineTo(L.padL + L.plotW, yz);
  ctx.stroke();
}

/** Draws the orange zone, and its threshold lines while the DR is adjusted. Why: drawGraph draws it under the grid. */
export function drawLoudnessZone(ctx: CanvasRenderingContext2D, L: ScopeLayout, mc: boolean): void {
  const top = zeroVuDbfs();
  const zTop = L.dbToY(top), zBot = L.dbToY(top - VU_RANGE_DB);
  ctx.save();
  ctx.fillStyle = mc ? 'rgba(249, 115, 22, 0.08)' : 'rgba(249, 115, 22, 0.06)';
  ctx.fillRect(L.padL, zTop, L.plotW, zBot - zTop);
  // A solid upper and lower threshold. They show only while the DR is touched (user, 2026-12-05: "the tick orange
  // lines should only show up when being adjusted … hover over glow orange move glow then fade away"). They are lit
  // while the DR knob is hovered or its reading moves, then they fade in FADE_MS.
  const now = performance.now();
  if (top !== lastTop) { if (!Number.isNaN(lastTop)) touchedAt = now; lastTop = top; } // Not on the first frame.
  if (drHover) touchedAt = now;
  const a = Math.min(1, Math.max(0, 1 - (now - touchedAt - HOLD_MS) / FADE_MS));
  if (a > 0) {
    // The lines and their glows at full strength, drawn once for each place of the DR (cached), then copied at the
    // fade's alpha. Why: XTM.WBSps.ca#113: no shadowBlur in each frame.
    const yHi = Math.round(L.dbToY(Math.min(0, top + HEADROOM_DB))) + 0.5;
    const yLo = Math.round(zBot) + 0.5;
    const yz = Math.round(zTop) + 0.5;
    const key = [L.dpr, L.padL, L.plotW, yHi, yLo, yz].join('|');
    const cv = cachedLayer(zoneOwner, 'dr-lines', key, L.W, L.H, (c) => buildThresholdLines(c, L, yHi, yLo, yz));
    if (cv) { ctx.globalAlpha = a; ctx.drawImage(cv, 0, 0); }
  }
  ctx.restore();
}
