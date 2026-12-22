#!/usr/bin/env node
// Checks the hub list (data/pages.json) and every page's figure.json:
//  - the construction builds with the shared engine (js/geometry.js),
//  - every drawn point has an entry in `points` whose exact coordinates match the construction,
//  - every exact length in `lengths` matches the distance between its two points,
//  - every cut's point lies on its segment (or, for "chords", on the circle) and long ÷ short equals the
//    ratio it claims (Φ, Φ², …) to 1e-12,
//  - every `compare` row's value − target equals its exact gap to 1e-12, and its step is a real step,
//  - every `layers` style is drawn by the construction, and every step (of every way) draws something that shows,
//  - a page with `stages`: every way of the stage that has ways builds, draws only points that `points` lists, puts each
//    at its exact coordinates, and leaves the same finished figure (the items not marked "helper") as the first way,
//  - every `spirals` entry: each arc's center is equally far from its ends, each arc turns clockwise by `turn`, the
//    arcs join end to end without a corner, each radius is `growth` times the last (and equals `radius` where written),
//    the points it passes through turn by `turn` about the eye and scale by `growth`, and each mark lies on its lines.
//    tools/check-spirals.py checks the same in exact arithmetic (SymPy).
//  - the hub and every page have a 2400 × 1260 og-image.png (og:image tags in step, with ?v=) and their own
//    favicon.svg, linked from index.html,
//  - every `curves` entry (a true logarithmic spiral): its layer exists, and each arc drawn in the styles it names
//    has both ends on the curve at whole turns (also in the mirror view, where it turns the other way).
//  - every `circles` entry (the Circles tab): the construction draws it about O with its radius, every point it
//    passes through is that far from O, and every segment it touches has its nearest point to O inside the
//    segment at that distance; every `circlePairs` ratio is the outer radius ÷ the inner one.
//    tools/check-circles.py checks the same in exact arithmetic (SymPy).
//
//   node tools/validate.mjs            check and print a summary
//   node tools/validate.mjs --quiet    check only
//
// It runs the same code as the pages (js/geometry.js, js/figure-data.js).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildConstruction, exactValue } from '../js/geometry.js';
import { svgDocument, geogebraCommands, geogebraScript, ggbNames } from '../js/export.js';
import { replay, unpackExecute } from './ggb-replay.mjs';
import { evalExact, pointMap, segment, cutFacts, compareFacts, mirrorFigure, stagedConstruction, setHelpersHidden, spiralFacts, circleFacts, circlePairFacts, logSpiralAt, TARGETS, slug } from '../js/figure-data.js';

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

// A folder's share card and icon (the hub's at the root, each page's in its folder): og-image.png is 2400 × 1260
// (1200 × 630 at twice the size; tools/make-cards.mjs draws it), the page's og:image tags say so and carry a ?v=,
// and favicon.svg is there, is linked as the page's icon, and is not the same drawing as another page's.
const icons = new Map(); // favicon.svg text → the folder that has it
async function checkFolder(dir) {
  const at = dir || '(the hub)';
  try {
    const png = await readFile(join(root, `${dir}og-image.png`));
    const w = png.readUInt32BE(16); const h = png.readUInt32BE(20);
    if (w !== 2400 || h !== 1260) problems.push(`${dir}og-image.png: ${w} × ${h}; the share card is 2400 × 1260 (run node tools/make-cards.mjs).`);
  } catch { problems.push(`${dir}og-image.png: missing (the share card, 2400 × 1260).`); }
  let html = '';
  try { html = await readFile(join(root, `${dir}index.html`), 'utf8'); } catch { problems.push(`${dir}index.html: missing.`); return; }
  if (!/<meta property="og:image:width" content="2400">/.test(html) || !/<meta property="og:image:height" content="1260">/.test(html)) problems.push(`${dir}index.html: og:image:width and og:image:height must be 2400 and 1260.`);
  if (!/og-image\.png\?v=\d+"/.test(html)) problems.push(`${dir}index.html: the share card's address needs a ?v= (raise it when the card changes).`);
  if (!/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/.test(html)) problems.push(`${dir}index.html: link the folder's own icon: <link rel="icon" href="favicon.svg" type="image/svg+xml">.`);
  try {
    const svg = await readFile(join(root, `${dir}favicon.svg`), 'utf8');
    if (!/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg'/.test(svg) || !/<title>[^<]+<\/title>/.test(svg)) problems.push(`${dir}favicon.svg: an SVG with a <title>.`);
    if (icons.has(svg)) problems.push(`${dir}favicon.svg: the same as ${icons.get(svg)}'s; each page has its own icon.`);
    icons.set(svg, at);
  } catch { problems.push(`${dir}favicon.svg: missing (the page's logo, drawn by tools/make-icons.py).`); }
}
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
  if (page.standalone) { // its own single file: no figure.json; the folder, its card image and its share card must be there
    await checkFolder(page.path);
    if (page.status === 'live' && !page.card?.image) problems.push(`${name}: a live standalone page needs "card.image" for the hub.`);
    if (page.card?.image) { try { await readFile(join(root, page.card.image)); } catch { problems.push(`${name}: card.image "${page.card.image}" is missing.`); } }
    continue;
  }
  const rel = `${page.path}figure.json`;
  const data = await json(rel);
  if (!data) continue;
  const where = (s) => `${rel}: ${s}`;
  for (const k of ['title', 'lede', 'summary', 'unit', 'construction', 'points', 'cuts', 'groups', 'sources']) {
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
    // Every step draws something the reader can see (with every layer on; a page turns a layer back on when a
    // step draws in it), so Next always changes the figure.
    cw.steps.forEach((st, k) => {
      if (![...cw.objects.values()].some((o) => !o.builtin && o.step === k && o.style !== 'hidden')) problems.push(where(`${label}step ${k + 1} draws nothing that shows: every item in it is hidden.`));
    });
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

  // 9. Spirals (the Spirals tab): every claim the tab makes, recomputed to 1e-12.
  const spiralGroups = new Set((data.spiralGroups || []).map((g) => g.id));
  const spiralIds = new Set();
  let spirals = 0;
  for (const sp of data.spirals || []) {
    const sn = `spiral "${sp.id ?? '?'}"`;
    for (const k of ['id', 'group', 'title', 'turn', 'growth', 'arcs']) if (sp[k] === undefined) problems.push(where(`${sn} needs "${k}".`));
    if (sp.group && !spiralGroups.has(sp.group)) problems.push(where(`${sn}: group "${sp.group}" is not in "spiralGroups".`));
    if (spiralIds.has(slug(sp.id || ''))) problems.push(where(`${sn}: its link #spiral-${slug(sp.id || '')} is already used.`));
    spiralIds.add(slug(sp.id || ''));
    let f;
    try { f = spiralFacts(data, pts, sp); } catch (err) { problems.push(where(err.message)); continue; }
    if (!f.arcs.length) { problems.push(where(`${sn}: no arcs.`)); continue; }
    const turn = f.turn * (Math.PI / 180);
    const same = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) <= TOL * scale;
    f.arcs.forEach((a, k) => {
      const an = `${sn}, arc ${k + 1}`;
      if (Math.abs(a.r - a.rTo) > TOL * Math.max(1, a.r)) problems.push(where(`${an}: the center is ${a.r} from one end and ${a.rTo} from the other.`));
      if (Math.abs(a.sweep - f.turn) > 1e-9) problems.push(where(`${an}: it turns ${a.sweep}° clockwise, not ${f.turn}°.`));
      if (a.radius !== null && Math.abs(a.radius - a.r) > TOL * Math.max(1, a.r)) problems.push(where(`${an}: "radius" ${a.radiusText} = ${a.radius}, but the arc's radius is ${a.r}.`));
      if (!k) return;
      const b = f.arcs[k - 1];
      const j = a.from;
      if (!same(b.to, j)) problems.push(where(`${an} does not start where arc ${k} ends.`));
      const cross = (b.center.x - j.x) * (a.center.y - j.y) - (b.center.y - j.y) * (a.center.x - j.x);
      const dot = (b.center.x - j.x) * (a.center.x - j.x) + (b.center.y - j.y) * (a.center.y - j.y);
      if (Math.abs(cross) > TOL * Math.max(1, b.r * a.r) || dot <= 0) problems.push(where(`${sn}: arcs ${k} and ${k + 1} meet at a corner (the centers are not in line with the joint).`));
      if (Math.abs(a.r - f.growth * b.r) > TOL * Math.max(1, a.r)) problems.push(where(`${an}: its radius ${a.r} is not ${sp.growth} times ${b.r}.`));
    });
    for (let k = 0; k + 1 < f.through.length; k++) { // the eye: each point turned by `turn` clockwise and scaled by `growth`
      const p = f.through[k];
      const q = f.through[k + 1];
      const x = f.eye.x + f.growth * ((p.x - f.eye.x) * Math.cos(turn) + (p.y - f.eye.y) * Math.sin(turn));
      const y = f.eye.y + f.growth * (-(p.x - f.eye.x) * Math.sin(turn) + (p.y - f.eye.y) * Math.cos(turn));
      if (Math.hypot(x - q.x, y - q.y) > TOL * scale) problems.push(where(`${sn}: point ${k + 2} is not point ${k + 1} turned ${f.turn}° clockwise about the eye and scaled by ${sp.growth}.`));
    }
    for (const m of f.marks) for (const [a, b] of m.on) {
      const cross = (b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x);
      if (Math.abs(cross) > TOL * Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) * scale) problems.push(where(`${sn}: a mark (${m.exact.join(', ')}) is not on the line ${a.name ?? 'through its pair'}${b.name ?? ''}.`));
    }
    for (const r of sp.rotate || []) if (!(typeof r === 'number' && r > 0 && r < 360)) problems.push(where(`${sn}: "rotate" takes angles between 0 and 360.`));
    spirals += 1;
  }

  // 9b. Circles about O (the Circles tab): each circle is drawn, and every claim the tab makes holds to 1e-12.
  let circles = 0;
  if (data.circles || data.circlePairs) {
    let cf = null;
    try { cf = circleFacts(data, pts); } catch (err) { problems.push(where(err.message)); }
    const ids = new Set();
    for (const f of cf ? cf.values() : []) {
      const cn = `circle "${f.id}"`;
      for (const k of ['id', 'name', 'label', 'radius', 'draw']) if (f[k] === undefined) problems.push(where(`${cn} needs "${k}".`));
      if (ids.has(f.id)) problems.push(where(`${cn}: two circles share this id.`));
      ids.add(f.id);
      if (!f.through.length && !f.touches.length) problems.push(where(`${cn}: needs "through" or "touches".`));
      const o = c.objects.get(f.draw);
      if (!o || o.kind !== 'circle' || o.arc) problems.push(where(`${cn}: "draw" must name a full circle the construction draws.`));
      else if (Math.hypot(o.cx - f.center.x, o.cy - f.center.y) > TOL * scale || Math.abs(o.r - f.r) > TOL * scale) problems.push(where(`${cn}: the construction's circle "${f.draw}" is not about O with radius ${f.radius}.`));
      for (const t of f.through) if (Math.abs(t.d - f.r) > TOL * scale) problems.push(where(`${cn}: ${t.id} is ${t.d} from O, not ${f.radius}.`));
      for (const t of f.touches) {
        if (Math.abs(t.d - f.r) > TOL * scale) problems.push(where(`${cn}: the line ${t.name} is ${t.d} from O, not ${f.radius}.`));
        if (t.t < -TOL || t.t > 1 + TOL) problems.push(where(`${cn}: it touches the line ${t.name} outside the segment.`));
      }
      circles += 1;
    }
    const groups = new Set((data.circleGroups || []).map((g) => g.id));
    const pairIds = new Set();
    for (const pr of cf ? data.circlePairs || [] : []) {
      const pn = `circle pair "${pr.id ?? '?'}"`;
      for (const k of ['id', 'group', 'outer', 'inner', 'ratio', 'work']) if (pr[k] === undefined) problems.push(where(`${pn} needs "${k}".`));
      if (pr.group && !groups.has(pr.group)) problems.push(where(`${pn}: group "${pr.group}" is not in "circleGroups".`));
      if (pairIds.has(slug(pr.id || ''))) problems.push(where(`${pn}: its link #circle-${slug(pr.id || '')} is already used.`));
      pairIds.add(slug(pr.id || ''));
      try {
        const f = circlePairFacts(cf, pr);
        if (Math.abs(f.value - f.claimed) > TOL * Math.max(1, f.value)) problems.push(where(`${pn}: ${f.outer.radius} ÷ ${f.inner.radius} = ${f.value}, but "ratio" = "${pr.ratio}" reads ${f.claimed}.`));
        if (!(f.value > 1)) problems.push(where(`${pn}: "outer" must be the larger circle.`));
      } catch (err) { problems.push(where(err.message)); }
    }
  }

  // 6b. Curves: the true logarithmic spiral meets each of its arcs' circles at whole turns, both ends.
  const layerIds = new Set((data.layers || []).map((l) => l.id));
  const curveCheck = (cc, ptsNow, clockwise, label) => {
    for (const cv of data.curves || []) {
      const cn = `${label}curve "${cv.id ?? '?'}"`;
      if (cv.layer && !layerIds.has(cv.layer)) problems.push(where(`${cn}: layer "${cv.layer}" is not in "layers".`));
      const eye = ptsNow.get(cv.eye); const start = ptsNow.get(cv.start);
      if (!eye || !start) { problems.push(where(`${cn}: "eye" and "start" must name points.`)); continue; }
      let growth;
      try { growth = evalExact(cv.growth, `${cn}, growth`); } catch (err) { problems.push(where(err.message)); continue; }
      const from = Math.ceil(Number(cv.from ?? 0)); const to = Math.floor(Number(cv.to ?? 1));
      const at = (t) => logSpiralAt(eye, start, Number(cv.turn), growth, t, clockwise);
      const styles = new Set(cv.arcs || []);
      let n = 0;
      for (const o of cc.objects.values()) {
        if (o.kind !== 'circle' || !o.arc || !styles.has(o.baseStyle ?? o.style)) continue;
        n += 1;
        const on = (p) => Math.abs(Math.hypot(p.x - o.cx, p.y - o.cy) - o.r) <= TOL * scale;
        let ok = false;
        for (let t = from; t < to && !ok; t++) ok = on(at(t)) && on(at(t + 1));
        if (!ok) problems.push(where(`${cn}: the arc "${o.id}" does not start and end on the curve at whole turns.`));
      }
      if (!n) problems.push(where(`${cn}: no arc is drawn in the styles it names.`));
    }
  };
  curveCheck(c, pts, data.construction.arcsClockwise !== false, '');
  if (data.construction.mirror && data.curves) {
    try {
      const f = mirrorFigure(data);
      curveCheck(buildConstruction(f.construction), pointMap({ points: f.points }), f.construction.arcsClockwise !== false, 'mirror: ');
    } catch (err) { problems.push(where(`mirror: ${err.message}`)); }
  }

  // 7. Each page has its own share card (2400 × 1260) and its own icon.
  await checkFolder(page.path);

  // 8. Sources open outside the page.
  for (const s of data.sources || []) if (s.url && !/^https:\/\//.test(s.url)) problems.push(where(`source "${s.label}": use an https:// link.`));

  say(`${page.path}  ${data.title}`);
  say(`  ${c.steps.length} steps, ${pts.size} points, ${golden} golden cuts, ${(data.cuts || []).length - golden} other ratios${rows ? `, ${rows} comparison rows` : ''}${spirals ? `, ${spirals} spirals` : ''}${circles ? `, ${circles} circles, ${(data.circlePairs || []).length} pairs` : ''}`);
}

if (hub) {
  await checkFolder('');
  const ids = (hub.pages || []).map((p) => p.id);
  if (new Set(ids).size !== ids.length) problems.push('data/pages.json: two pages share an id.');
  for (const s of hub.sisters || []) {
    if (!/^https:\/\//.test(s.url || '')) problems.push(`data/pages.json, sibling "${s.title}": use an https:// link.`);
    if (s.image && !existsSync(new URL(`../${s.image}`, import.meta.url))) problems.push(`data/pages.json, sibling "${s.title}": card image ${s.image} is missing.`);
    if (s.image && !s.alt) problems.push(`data/pages.json, sibling "${s.title}": a card image needs "alt".`);
  }
}
void exactValue; // the engine's reader is exercised through evalExact

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
say('\nAll checks passed.');
