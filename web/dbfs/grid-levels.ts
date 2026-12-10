/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import type { DbfsView } from '../dbfs-view';

/* Horizontal reference grid levels (dBFS / LUFS targets) and which are active. */

export interface GridLevel { db: number; lineCol: string; labelCol: string; bold: boolean; label: string }

// ── Horizontal Reference Grid Lines: a standard 6 dB step, +6 to −60 (user, 2026-12-08: "this scale messes with things…
// make it standard"; it ran +6 +3 0 −3 −4 −8 −12 −14 −16 −18 −20 −24 then every 4) ──
// the references that fall on the step keep their colour: the sum's headroom, PEAK, 0 VU and BROADCAST
const plain = (db: number, dim = false): GridLevel => ({ db, lineCol: dim ? 'rgba(71, 85, 105, 0.15)' : 'rgba(100, 116, 139, 0.18)', labelCol: dim ? '#475569' : '#64748b', bold: false, label: `${db} dBFS` });
export const GRID_DBS: GridLevel[] = [
  { db: 6,   lineCol: 'rgba(239, 68, 68, 0.30)',   labelCol: '#ef4444', bold: true,  label: '+6 dBFS (SUM MAX)' },
  { db: 0,   lineCol: 'rgba(220, 38, 38, 0.34)',   labelCol: '#dc2626', bold: true,  label: '0 dBFS (PEAK)' },
  plain(-6),
  plain(-12),
  { db: -18, lineCol: 'rgba(74, 222, 128, 0.35)',  labelCol: '#4ade80', bold: true,  label: '-18 dBFS (0 VU)' },
  { db: -24, lineCol: 'rgba(16, 185, 129, 0.28)',  labelCol: '#10b981', bold: true,  label: '-24 LUFS (BROADCAST)' },
  plain(-30), plain(-36), plain(-42, true), plain(-48, true), plain(-54, true), plain(-60, true),
];

/** The industry hint of a level, in brackets: "(BROADCAST)", "(0 VU)" …; '' for a plain number */
export function hintOf(g: GridLevel): string {
  const m = /\(([^)]+)\)/.exec(g.label);
  return m ? `(${m[1]})` : '';
}

/** Requirement 8: 0 dBFS line only when show0DbfsLine; +3/+6 headroom only when Sum is enabled. */
export function activeGridDbs(v: DbfsView): GridLevel[] {
  return GRID_DBS.filter(g => {
    if (g.db === 0 && !v.show0DbfsLine) return false;
    if (g.db > 0 && !v.showSum) return false;
    return true;
  });
}
