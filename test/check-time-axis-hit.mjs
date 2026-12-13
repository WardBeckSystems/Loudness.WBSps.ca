/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks that a click on the time labels opens the clock, and a click on the module foot does not (Loudness#2).
 *
 * Why: the hit used old margins (18 / 26 px) and was the bottom 32 px of the canvas, that is the module foot. This
 * check reads the margins of layout.ts, puts the band of time-axis-band.ts on them, and fails when the band misses the
 * labels or touches the foot. It also fails when pointer-input.ts has its own margins again.
 * Run: node Loudness.WBSps.ca/test/check-time-axis-hit.mjs (from the XTM; module-test.mjs runs it).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dbfs = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dbfs');
const { timeAxisBand, TIME_LABEL_PX, TIME_LABEL_GAP_PX } = await import(join(dbfs, 'time-axis-band.ts'));
const bad = [];

// The margins of layout.ts: padT = (top + (tiny ? 0 : moduleTop)), padB = (bottom + (tiny ? 0 : foot)).
const layout = readFileSync(join(dbfs, 'layout.ts'), 'utf8');
const mT = layout.match(/padT\s*=\s*\((\d+)\s*\+\s*\(tiny \? 0 : (\d+)\)\)/);
const mB = layout.match(/padB\s*=\s*\((\d+)\s*\+\s*\(tiny \? 0 : (\d+)\)\)/);
if (!mT || !mB) bad.push('layout.ts padT / padB have a new form: update this check');
else {
  const [top, moduleTop] = [Number(mT[1]), Number(mT[2])];
  const [bottom, foot] = [Number(mB[1]), Number(mB[2])];
  for (const tiny of [false, true]) {
    for (const dpr of [1, 2]) {
      for (const cssH of [200, 300, 600]) {
        const H = cssH * dpr;
        const padT = (top + (tiny ? 0 : moduleTop)) * dpr;
        const padB = (bottom + (tiny ? 0 : foot)) * dpr;
        const plotH = Math.max(10, H - padT - padB);
        const axisY = padT + plotH;
        const band = timeAxisBand(padT, plotH, dpr);
        const labelTop = axisY + TIME_LABEL_GAP_PX * dpr;
        const labelBottom = labelTop + TIME_LABEL_PX * dpr;
        const at = `tiny=${tiny} dpr=${dpr} h=${cssH}`;
        if (band.top > axisY) bad.push(`${at}: the band starts below the axis`);
        if (band.bottom < labelBottom) bad.push(`${at}: the band ends above the bottom of the labels`);
        if (!tiny && band.bottom > H - foot * dpr) bad.push(`${at}: the band touches the module foot`);
        if (band.bottom > H) bad.push(`${at}: the band is below the canvas`);
      }
    }
  }
}

const pointer = readFileSync(join(dbfs, 'pointer-input.ts'), 'utf8');
const hit = pointer.slice(pointer.indexOf('function timeAxisHit'), pointer.indexOf('function ntpDotHit'));
if (!/computeLayout\(v\)/.test(hit) || !/timeAxisBand\(/.test(hit)) bad.push('pointer-input.ts timeAxisHit does not use computeLayout and timeAxisBand');
if (/\d+\s*\*\s*dpr/.test(hit.replace(/\(e\.clientY - rect\.top\) \* dpr/, ''))) bad.push('pointer-input.ts timeAxisHit has its own margins');
const axis = readFileSync(join(dbfs, 'time-axis.ts'), 'utf8');
if (!/TIME_LABEL_GAP_PX \* dpr/.test(axis) || !/TIME_LABEL_PX \* dpr/.test(axis)) bad.push('time-axis.ts does not draw with the band numbers');

if (bad.length) { console.error(`FAILED: ${bad.join('; ')}`); process.exit(1); }
console.log('time axis hit: on the labels, clear of the module foot (normal and tiny phone, dpr 1 and 2)');
