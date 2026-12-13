/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks that the lime line that glows is the line that the hover test uses (Loudness#1).
 *
 * Why: the glow checked −20 dBFS, but the grid has no −20 line and the hover test is at −18. This check fails
 * when LIME_DB is not a grid level, or when layout.ts or reference-lines.ts use a number in place of LIME_DB.
 * Run: node Loudness.WBSps.ca/test/check-lime-line.mjs (from the XTM; module-test.mjs runs it).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dbfs = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dbfs');
const { GRID_DBS, LIME_DB } = await import(join(dbfs, 'grid-levels.ts'));
const bad = [];
const lime = GRID_DBS.find((g) => g.db === LIME_DB);
if (!lime) bad.push(`LIME_DB ${LIME_DB} is not a grid level`);
else if (!lime.bold) bad.push('the lime level is not bold');
const layout = readFileSync(join(dbfs, 'layout.ts'), 'utf8');
if (!/limeY\s*=\s*Math\.round\(dbToY\(LIME_DB\)\)/.test(layout)) bad.push('layout.ts limeY does not use LIME_DB');
const lines = readFileSync(join(dbfs, 'reference-lines.ts'), 'utf8');
if (!/isLimeLine\s*=\s*\(g\.db === LIME_DB\)/.test(lines)) bad.push('reference-lines.ts isLimeLine does not use LIME_DB');
if (bad.length) { console.error(`FAILED: ${bad.join('; ')}`); process.exit(1); }
console.log(`lime line: ${LIME_DB} dBFS, glow and hover agree`);
