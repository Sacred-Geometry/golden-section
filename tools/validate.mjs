#!/usr/bin/env node
// Checks the hub list (data/pages.json) and every page's figure.json:
//  - the construction builds with the shared engine (js/geometry.js),
//  - every drawn point has an entry in `points` whose exact coordinates match the construction,
//  - every exact length in `lengths` matches the distance between its two points,
//  - every cut's point lies on its segment (or, for "chords", on the circle) and long ÷ short equals the
//    ratio it claims (Φ, Φ², …) to 1e-12,
//  - every `compare` row's value − target equals its exact gap to 1e-12, and its step is a real step,
//  - every `layers` style is drawn by the construction,
//  - a page with `stages`: every way of the stage that has ways builds, draws only points that `points` lists, puts each
//    at its exact coordinates, and leaves the same finished figure (the items not marked "helper") as the first way.
//
//   node tools/validate.mjs            check and print a summary
//   node tools/validate.mjs --quiet    check only
//
// It runs the same code as the pages (js/geometry.js, js/figure-data.js).

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildConstruction, exactValue } from '../js/geometry.js';
import { svgDocument, geogebraCommands, geogebraScript, ggbNames } from '../js/export.js';
import { replay, unpackExecute } from './ggb-replay.mjs';
import { evalExact, pointMap, segment, cutFacts, compareFacts, mirrorFigure, stagedConstruction, setHelpersHidden, TARGETS, slug } from '../js/figure-data.js';

// Exports (S6): the SVG has no bad number, the one-line GeoGebra Execute command unpacks to its commands,
// and a replay of those commands lands every drawn point where the page puts it.
function checkExports(c, label, where, problems) {
  try {
    const svg = svgDocument(c, { title: label });
    if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>') || /NaN|undefined|Infinity/.test(svg)) problems.push(where('the SVG export has a bad number.'));
    const cmds = geogebraCommands(c);
    const script = geogebraScript(c);
    if (/[\n\r]/.test(script)) problems.push(where('the GeoGebra Execute line holds a line break.'));
    if (JSON.stringify(unpackExecute(script)) !== JSON.stringify(cmds)) problems.push(where('the GeoGebra Execute line does not unpack to its commands.'));
    for (const l of cmds) if (/\u2212/.test(l)) problems.push(where(`the GeoGebra command "${l}" uses a Unicode minus.`));
    const env = replay(script);
    const names = ggbNames([...c.objects.keys()]);
    for (const o of c.objects.values()) {
      if (o.kind !== 'point') continue;
      const p = env.get(names.get(o.id));
      if (!p || Math.hypot(p.x - o.x, p.y - o.y) > 1e-9 * Math.max(1, Math.hypot(o.x, o.y))) problems.push(where(`the GeoGebra commands put ${o.id} at (${p?.x}, ${p?.y}), the page at (${o.x}, ${o.y}).`));
    }
  } catch (err) {
    problems.push(where(`export failed: ${err.message}`));
  }
}


const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const TOL = 1e-12; // relative
const problems = [];
const say = (...a) => { if (!quiet) console.log(...a); };

async function json(rel) {
  try {
    return JSON.parse(await readFile(join(root, rel), 'utf8'));
  } catch (err) {
    problems.push(`${rel}: ${err.code === 'ENOENT' ? 'missing' : `not valid JSON (${err.message})`}.`);
    return null;
  }
}

// The exact-text reader must keep agreeing with plain arithmetic.
for (const [text, want] of [['2√3 φ', Math.sqrt(3) * (Math.sqrt(5) - 1)], ['6φ²', 6 * ((Math.sqrt(5) - 1) / 2) ** 2], ['√(66 − 18√5) Φ', Math.sqrt(66 - 18 * Math.sqrt(5)) * (1 + Math.sqrt(5)) / 2], ['(3√15 − 5√3)/5', (3 * Math.sqrt(15) - 5 * Math.sqrt(3)) / 5], ['4√30/5 φ²', (4 * Math.sqrt(30) / 5) * ((Math.sqrt(5) - 1) / 2) ** 2], ['−φ¹³/233', -(((Math.sqrt(5) - 1) / 2) ** 13) / 233], ['Φ¹⁰/√5', ((1 + Math.sqrt(5)) / 2) ** 10 / Math.sqrt(5)]]) {
  const got = evalExact(text);
  if (Math.abs(got - want) > 1e-12 * Math.max(1, Math.abs(want))) problems.push(`evalExact("${text}") = ${got}, expected ${want}.`);
}

const hub = await json('data/pages.json');
const HUB_KEYS = ['id', 'path', 'title', 'summary', 'status'];
const LETTER = /^[A-HJ-NP-Z]$/; // one capital letter; I is skipped and O is the center

for (const page of hub?.pages || []) {
  const name = `data/pages.json, page "${page.id ?? '?'}"`;
  for (const k of HUB_KEYS) if (page[k] === undefined || page[k] === '') problems.push(`${name}: needs "${k}".`);
  if (!['live', 'draft'].includes(page.status)) problems.push(`${name}: "status" must be "live" or "draft".`);
  if (!/^[a-z0-9-]+\/$/.test(page.path || '')) problems.push(`${name}: "path" must be a folder name ending in "/", e.g. "triangle/".`);
  const rel = `${page.path}figure.json`;
  const data = await json(rel);
  if (!data) continue;
  const where = (s) => `${rel}: ${s}`;
  for (const k of ['title', 'lede', 'summary', 'unit', 'credit', 'construction', 'points', 'cuts', 'groups', 'sources']) {
    if (data[k] === undefined) problems.push(where(`needs "${k}".`));
  }
  if (data.id !== page.id) problems.push(where(`"id" is "${data.id}" but the hub lists "${page.id}".`));

  // 1. The construction builds.
  let c;
  try {
    c = buildConstruction(stagedConstruction(data.construction)); // a staged page: its first way
  } catch (err) {
    problems.push(where(err.message));
    continue;
  }
  checkExports(c, data.title, where, problems);

  // 2. Points: one entry per drawn point, exact text that matches the construction.
  let pts;
  try { pts = pointMap(data); } catch (err) { problems.push(where(err.message)); continue; }
  const scale = Math.max(...[...pts.values()].map((p) => Math.hypot(p.x, p.y)), 1);
  if (!pts.has('O')) problems.push(where('"points" needs the center O.'));
  for (const id of pts.keys()) if (id !== 'O' && !LETTER.test(id)) problems.push(where(`point "${id}": use one capital letter, not I or O.`));
  // Every way of a staged page is built and held to the same rules; a point must be drawn by at least one of them.
  const wayStage = (data.construction.stages || []).find((st) => st.ways);
  const variants = wayStage ? wayStage.ways.map((w) => w.id) : [null];
  if (data.construction.stages && !wayStage) problems.push(where('"stages" needs one stage with "ways".'));
  if (data.construction.stages && data.construction.steps) problems.push(where('a construction has "steps" or "stages", not both.'));
  if (data.construction.stages && data.construction.mirror) problems.push(where('"mirror" does not work with "stages".'));
  if (wayStage && new Set(variants).size !== variants.length) problems.push(where('two ways share an id.'));
  const drawnBy = new Set();
  let finished = null; // the objects a way leaves once its helpers are put away: the same for every way
  for (const wayId of variants) {
    const label = wayId ? `way "${wayId}": ` : '';
    let cw;
    try { cw = wayId === variants[0] ? c : buildConstruction(stagedConstruction(data.construction, wayId)); } catch (err) { problems.push(where(`${label}${err.message}`)); continue; }
    if (wayId !== variants[0]) checkExports(cw, data.title, (t) => where(`${label}${t}`), problems);
    for (const [id, p] of pts) {
      const o = cw.objects.get(id);
      if (!o || o.kind !== 'point') continue;
      drawnBy.add(id);
      const off = Math.hypot(o.x - p.x, o.y - p.y);
      if (off > TOL * scale) problems.push(where(`${label}point ${id}: exact (${p.exact.join(', ')}) is ${off.toExponential(2)} away from the construction's (${o.x}, ${o.y}).`));
    }
    for (const o of cw.objects.values()) {
      if (o.kind === 'point' && o.style !== 'hidden' && !pts.has(o.id)) problems.push(where(`${label}the construction draws point "${o.id}" but "points" has no entry for it.`));
      if (o.spec?.helper && o.step >= (stagedConstruction(data.construction, wayId).helperEnd || 0)) problems.push(where(`${label}"${o.id}" is marked "helper" but is drawn after the stage with ways.`));
    }
    if (wayId) {
      setHelpersHidden(cw, true);
      const left = [...cw.objects.values()].filter((o) => o.style !== 'hidden' && !o.builtin).map((o) => o.id).sort().join(' ');
      if (finished === null) finished = left;
      else if (left !== finished) problems.push(where(`${label}the finished figure differs from the first way's (${left} against ${finished}).`));
    }
  }
  for (const id of pts.keys()) if (!drawnBy.has(id) && id !== 'O') problems.push(where(`point "${id}" is in "points" but no construction draws it.`));

  // 3. Exact lengths.
  for (const [seg, text] of Object.entries(data.lengths || {})) {
    if (!/^[A-Z]{2}$/.test(seg)) { problems.push(where(`length "${seg}": name it by its two point letters.`)); continue; }
    try {
      const s = segment(data, pts, seg[0], seg[1]);
      const v = evalExact(text, `length ${seg}`);
      if (Math.abs(v - s.value) > TOL * Math.max(1, s.value)) problems.push(where(`length ${seg} = "${text}" = ${v}, but the points are ${s.value} apart.`));
    } catch (err) { problems.push(where(err.message)); }
  }

  // 4. Cuts.
  const groups = new Set((data.groups || []).map((g) => g.id));
  const slugs = new Set();
  let golden = 0;
  for (const cut of data.cuts || []) {
    const cn = `cut "${cut.id}"`;
    for (const k of ['id', 'group', 'from', 'at', 'to', 'work']) if (!cut[k]) problems.push(where(`${cn} needs "${k}".`));
    if (cut.group && !groups.has(cut.group)) problems.push(where(`${cn}: group "${cut.group}" is not in "groups".`));
    if (cut.ratio && !(cut.ratio in TARGETS)) problems.push(where(`${cn}: "ratio" must be one of ${Object.keys(TARGETS).join(', ')}.`));
    if (!['segment', 'chords', undefined].includes(cut.kind)) problems.push(where(`${cn}: "kind" must be "chords" or left out.`));
    const s = slug(cut.id || '');
    if (slugs.has(s)) problems.push(where(`${cn}: its link #cut-${s} is already used.`));
    slugs.add(s);
    let f;
    try { f = cutFacts(data, pts, cut); } catch (err) { problems.push(where(`${cn}: ${err.message}`)); continue; }
    if (f.kind === 'segment' && f.offLine > TOL) problems.push(where(`${cn}: ${cut.at} is not on ${cut.from}${cut.to} (off by ${f.offLine.toExponential(2)} of its length).`));
    if (f.kind === 'chords') {
      const r = Math.hypot(f.long.to.x, f.long.to.y);
      for (const id of [cut.from, cut.at, cut.to]) {
        const p = pts.get(id);
        if (Math.abs(Math.hypot(p.x, p.y) - r) > TOL * r) problems.push(where(`${cn}: ${id} is not on the circle centered on O through ${cut.at}.`));
      }
    }
    if (Math.abs(f.gap) > TOL * f.targetValue) problems.push(where(`${cn}: ${f.long.name} ÷ ${f.short.name} = ${f.ratio}, not ${f.target} = ${f.targetValue}.`));
    if (f.target === 'Φ') golden += 1;
  }

  // 5. Comparison tables: value − target = gap, exactly as written.
  let rows = 0;
  const blockIds = new Set();
  for (const block of data.compare || []) {
    const bn = `compare "${block.id ?? '?'}"`;
    if (!block.id || blockIds.has(block.id)) problems.push(where(`${bn}: needs a unique "id".`));
    blockIds.add(block.id);
    if (!['value', 'gap', undefined].includes(block.chart)) problems.push(where(`${bn}: "chart" must be "value" or "gap".`));
    let facts;
    try { facts = compareFacts(block); } catch (err) { problems.push(where(err.message)); continue; }
    if (block.chart === 'value' && new Set(facts.map((f) => f.targetText)).size > 1) problems.push(where(`${bn}: a "value" chart needs one target for every row.`));
    for (const f of facts) {
      const rn = `${bn}, row ${f.label ?? f.n}`;
      const want = f.value - f.target;
      if (Math.abs(want - f.gap) > TOL * Math.max(1, Math.abs(f.value))) problems.push(where(`${rn}: ${f.value} − ${f.target} = ${want}, but "gap" = "${f.gapText}" reads ${f.gap}.`));
      if (f.step !== undefined && !(Number.isInteger(f.step) && f.step >= 1 && f.step <= c.steps.length)) problems.push(where(`${rn}: "step" must be a step number, 1 to ${c.steps.length}.`));
      rows += 1;
    }
  }
  const drawnStyles = new Set([...c.objects.values()].map((o) => o.style));
  for (const l of data.layers || []) {
    if (!l.id || !l.label) problems.push(where(`layer "${l.id ?? '?'}": needs "id" and "label".`));
    for (const st of l.styles || []) if (!drawnStyles.has(st)) problems.push(where(`layer "${l.id}": no item is drawn with style "${st}".`));
  }

  // 6. The mirror switch: the mirrored figure builds, its points match, and it has a text for every step.
  if (data.construction.mirror) {
    const m = data.construction.mirror;
    if ((m.steps || []).length !== c.steps.length) problems.push(where(`construction.mirror: "steps" needs one text per step (${c.steps.length}).`));
    try {
      const f = mirrorFigure(data);
      const mc = buildConstruction(f.construction);
      checkExports(mc, data.title, (t) => where(`mirror: ${t}`), problems);
      for (const [id, p] of pointMap({ points: f.points })) {
        const o = mc.objects.get(id);
        if (!o || Math.hypot(o.x - p.x, o.y - p.y) > TOL * scale) problems.push(where(`mirror: point ${id} does not match the mirrored construction.`));
      }
    } catch (err) { problems.push(where(`mirror: ${err.message}`)); }
  }

  // 7. Each page has its own share card.
  try { await readFile(join(root, `${page.path}og-image.png`)); } catch { problems.push(`${page.path}og-image.png: missing (the page's share card, 1200 × 630).`); }

  // 8. Sources open outside the page.
  for (const s of data.sources || []) if (s.url && !/^https:\/\//.test(s.url)) problems.push(where(`source "${s.label}": use an https:// link.`));

  say(`${page.path}  ${data.title}`);
  say(`  ${c.steps.length} steps, ${pts.size} points, ${golden} golden cuts, ${(data.cuts || []).length - golden} other ratios${rows ? `, ${rows} comparison rows` : ''}`);
}

if (hub) {
  const ids = (hub.pages || []).map((p) => p.id);
  if (new Set(ids).size !== ids.length) problems.push('data/pages.json: two pages share an id.');
  for (const s of hub.sisters || []) if (!/^https:\/\//.test(s.url || '')) problems.push(`data/pages.json, sibling "${s.title}": use an https:// link.`);
}
void exactValue; // the engine's reader is exercised through evalExact

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
say('\nAll checks passed.');
