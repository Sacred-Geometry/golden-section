#!/usr/bin/env node
// Lists every golden-power cut among three collinear points of a page's figure.json (its `points`), so a
// page can be searched for cuts it has not listed yet. A cut is three collinear points where, along the line,
// the long part ÷ the short part is Φ, Φ², Φ³ or Φ⁴ to 1e-9. Chords of the circle (kind "chords") are not collinear
// and are not searched.
//
//   node tools/find-cuts.mjs pentagon          print the totals and the cuts the page does not list
//   node tools/find-cuts.mjs pentagon --all    print every cut found
//
// A page that lists only half of a symmetric figure (the pentagon page) will show the mirror images here.
// Points marked "helper": true in `points` (the working points of a stage) are left out.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pointMap, TARGETS } from '../js/figure-data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = process.argv[2];
if (!page) { console.error('usage: node tools/find-cuts.mjs <page folder> [--all]'); process.exit(1); }
const data = JSON.parse(await readFile(join(root, page, 'figure.json'), 'utf8'));
const pts = pointMap(data);
const ids = [...pts.keys()].filter((id) => !pts.get(id).helper); // a stage's working points ("helper") are not part of the figure
const P = (id) => pts.get(id);
const dist = (a, b) => Math.hypot(P(a).x - P(b).x, P(a).y - P(b).y);
const listed = new Set((data.cuts || []).filter((c) => c.kind !== 'chords').map((c) => c.from + c.at + c.to));
const found = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length; k++) {
  const [x, y, z] = [ids[i], ids[j], ids[k]];
  const cross = (P(y).x - P(x).x) * (P(z).y - P(x).y) - (P(y).y - P(x).y) * (P(z).x - P(x).x);
  if (Math.abs(cross) > 1e-9) continue;
  const along = (id) => (P(id).x - P(x).x) * (P(z).x - P(x).x) + (P(id).y - P(x).y) * (P(z).y - P(x).y);
  const [a, m, b] = [x, y, z].sort((p, q) => along(p) - along(q));
  const long = dist(a, m);
  const short = dist(m, b);
  if (Math.min(long, short) < 1e-9) continue;
  for (const [name, v] of Object.entries(TARGETS)) {
    if (Math.abs(long / short - v) < 1e-9) found.push({ from: a, at: m, to: b, ratio: name });
    if (Math.abs(short / long - v) < 1e-9) found.push({ from: b, at: m, to: a, ratio: name });
  }
}
const by = (r) => found.filter((c) => c.ratio === r).length;
console.log(`${page}: ${found.length} cuts among ${ids.length} points (${Object.keys(TARGETS).map((r) => `${r}: ${by(r)}`).join(', ')}); ${found.filter((c) => listed.has(c.from + c.at + c.to)).length} are listed in figure.json.`);
for (const c of found) if (process.argv.includes('--all') || !listed.has(c.from + c.at + c.to)) console.log(`  ${c.at} on ${c.from}${c.to}  ${c.from}${c.at} ÷ ${c.at}${c.to} = ${c.ratio}${listed.has(c.from + c.at + c.to) ? '' : '  (not listed)'}`);
