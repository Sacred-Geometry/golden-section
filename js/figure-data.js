// Reads a page's figure.json: exact text with Φ and φ, point coordinates, segment lengths and golden cuts.
// Pure (no DOM), so tools/validate.mjs runs the same code under Node as the pages do.

import { exactValue, PHI } from './geometry.js';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/**
 * A number written as exact text: everything js/geometry.js `exactValue` reads ("2√3", "(5 − 3√5)/2"),
 * plus Φ = (1 + √5)/2, φ = (√5 − 1)/2 and superscript powers ("6φ²", "2√3 Φ", "√(66 − 18√5) φ", "φ¹⁰/55").
 */
export function evalExact(text, ctx = 'Value') {
  if (typeof text === 'number') return exactValue(text, ctx);
  const t = String(text)
    .replace(/Φ/g, '((1 + √5)/2)')
    .replace(/φ/g, '((√5 − 1)/2)')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^${[...run].map((c) => SUP.indexOf(c)).join('')}`);
  return exactValue(t, ctx);
}

/** The ratios a cut may claim, by the text used in the data. */
export const TARGETS = { 'Φ': PHI, 'Φ²': PHI ** 2, 'Φ³': PHI ** 3, 'Φ⁴': PHI ** 4 };

/** "N on HJ" → "n-on-hj", for #cut-… links. */
export const slug = (id) => String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Map of point id → { id, x, y, exact, where, was } from the data's `points` (exact text, decimals computed). */
export function pointMap(data) {
  const out = new Map();
  for (const p of data.points || []) {
    const ctx = `Point ${p.id}`;
    out.set(p.id, { ...p, x: evalExact(p.exact[0], `${ctx}, x`), y: evalExact(p.exact[1], `${ctx}, y`) });
  }
  return out;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** A segment between two point ids: its decimal length from the coordinates, and its exact text if the data has one. */
export function segment(data, pts, a, b) {
  const P = pts.get(a);
  const Q = pts.get(b);
  if (!P || !Q) throw new Error(`Segment ${a}${b}: unknown point ${P ? b : a}.`);
  const L = data.lengths || {};
  const exact = L[a + b] ?? L[b + a] ?? null;
  return { name: a + b, from: P, to: Q, value: dist(P, Q), exact };
}

/** Clockwise-free arc size in degrees from P to Q around center Z (the smaller arc). */
function arcDegrees(Z, P, Q) {
  const a = Math.atan2(P.y - Z.y, P.x - Z.x);
  const b = Math.atan2(Q.y - Z.y, Q.x - Z.x);
  let d = Math.abs(a - b) * (180 / Math.PI);
  if (d > 180) d = 360 - d;
  return d;
}

/**
 * Everything the page and the validator need about one cut: the long part (from → at), the short part
 * (at → to), the whole, the computed ratio and its gap from the claimed target. For kind "chords" the two
 * parts are chords of the circle centered on O, and the arcs are measured too.
 */
export function cutFacts(data, pts, cut) {
  const long = segment(data, pts, cut.from, cut.at);
  const short = segment(data, pts, cut.at, cut.to);
  const whole = segment(data, pts, cut.from, cut.to);
  const target = cut.ratio || 'Φ';
  const targetValue = TARGETS[target];
  const ratio = long.value / short.value;
  const facts = { long, short, whole, target, targetValue, ratio, gap: ratio - targetValue, kind: cut.kind || 'segment' };
  if (facts.kind === 'segment') {
    // How far the cut point sits off the segment, as a share of its length (0 when it lies on it).
    facts.offLine = Math.abs(long.value + short.value - whole.value) / whole.value;
  } else if (facts.kind === 'chords') {
    const Z = pts.get('O');
    facts.arcLong = arcDegrees(Z, long.from, long.to);
    facts.arcShort = arcDegrees(Z, short.from, short.to);
  }
  return facts;
}

/** The value of a target name, e.g. "Φ²", or undefined. */
export const targetValue = (name) => TARGETS[name];

/**
 * One `compare` block of a figure.json: each row's exact value, target and gap read as numbers, and the side
 * of the target it lands on ("over" when value > target). A row's own `target` overrides the block's.
 */
export function compareFacts(block) {
  return (block.rows || []).map((row, k) => {
    const ctx = `compare "${block.id}", row ${k + 1}`;
    const targetText = row.target ?? block.target;
    const value = evalExact(row.value, `${ctx}, value`);
    const target = evalExact(targetText, `${ctx}, target`);
    const gap = evalExact(row.gap, `${ctx}, gap`);
    return { ...row, valueText: String(row.value), gapText: String(row.gap), targetText, value, target, gap, side: value > target ? 'over' : value < target ? 'under' : 'on' };
  });
}

/**
 * Switch a page's `layers` on or off on a built construction: every drawn item whose style belongs to a layer
 * that is off is set to the engine's "hidden" style (kept in `baseStyle` so it can come back). `on` maps layer
 * id → true/false; a layer missing from it takes its `checked` default.
 */
export function applyLayers(c, layers = [], on = {}) {
  const off = new Set();
  for (const l of layers) if (!(on[l.id] ?? l.checked !== false)) for (const s of l.styles || []) off.add(s);
  for (const o of c.objects.values()) {
    if (o.builtin) continue;
    if (o.baseStyle === undefined) o.baseStyle = o.style;
    o.style = off.has(o.baseStyle) ? 'hidden' : o.baseStyle;
  }
}

/**
 * Stages (optional). A `construction` may have `stages` instead of `steps`: a list of
 * `{name, intro, steps}` or, for a stage with several ways to do the same thing, `{name, intro, ways: [{id, label,
 * summary, steps}]}`. Every way must end with the same drawing. `defaultWay` is the first way (or the stage's
 * `default`). `stagedConstruction` joins the stages into the flat entry `buildConstruction` reads:
 * `{...construction, steps, stageOf, way, helperEnd}`, where `stageOf[i]` is the stage of step i and `helperEnd` is
 * how many steps end the stage that has the ways (a draw item with `"helper": true` is a working mark of that
 * stage and is put away after it; see `setHelpersHidden`). A construction without `stages` comes back unchanged.
 */
export function defaultWay(cons) {
  const st = (cons.stages || []).find((s) => s.ways);
  return st ? (st.default || st.ways[0].id) : null;
}
/**
 * The construction for the title drawing and a hub card: its first `thumbSteps` steps when the data sets that
 * (the spiral page shows its first 8 turns of 21, so the early turns stay visible), else every step.
 */
export function thumbOf(cons) {
  return Number.isInteger(cons.thumbSteps) ? { ...cons, steps: cons.steps.slice(0, cons.thumbSteps) } : cons;
}

export function stagedConstruction(cons, wayId = defaultWay(cons)) {
  if (!Array.isArray(cons.stages)) return cons;
  const steps = [];
  const stageOf = [];
  let helperEnd = 0;
  cons.stages.forEach((st, k) => {
    const list = st.ways ? (st.ways.find((w) => w.id === wayId) || st.ways[0]).steps : st.steps;
    for (const step of list) { steps.push(step); stageOf.push(k); }
    if (st.ways) helperEnd = steps.length;
  });
  return { ...cons, steps, stageOf, way: wayId, helperEnd };
}

/**
 * Put a stage's working marks away (or bring them back): every drawn item whose data says `"helper": true` is set
 * to the engine's "hidden" style, or back to the style it was drawn with. The hub cards and the title drawing call
 * it with `true` so they show the finished figure.
 */
export function setHelpersHidden(c, hide) {
  for (const o of c.objects.values()) {
    if (o.builtin || !o.spec?.helper) continue;
    if (o.baseStyle === undefined) o.baseStyle = o.style;
    o.style = hide ? 'hidden' : o.baseStyle;
  }
}

/** Exact text for −v: "2" → "−2", "−1/5" → "1/5", "(3 + √5)/5" → "−(3 + √5)/5", "0" stays. */
export function negateText(t) {
  const s = String(t).trim();
  if (/^0+(\.0+)?$/.test(s)) return s;
  if (s.startsWith('−') || s.startsWith('-')) {
    const rest = s.slice(1);
    if (!/[+\-−]/.test(rest)) return rest; // one term: drop the sign
  }
  return /^[\d./√]+$/.test(s) ? `−${s}` : `−(${s})`;
}

const MIRROR_SIDE = { e: 'w', w: 'e', ne: 'nw', nw: 'ne', se: 'sw', sw: 'se', n: 'n', s: 's' };
const MIRROR_PICK = { left: 'right', right: 'left' };
const negX = (p) => (Array.isArray(p) && p.length === 2 ? [negateText(p[0]), p[1]] : p);

/**
 * A page's figure seen in a mirror (x → −x), for its "mirror" switch: every coordinate in the draw items and
 * the points, label sides, left/right picks and the arc direction, with the step texts the data gives in
 * `construction.mirror` (they name coordinates, so the data spells them out). Returns { construction, points, unit }.
 */
export function mirrorFigure(data) {
  const m = data.construction.mirror || {};
  const cons = JSON.parse(JSON.stringify(data.construction));
  delete cons.mirror;
  cons.arcsClockwise = data.construction.arcsClockwise === false; // the mirror turns the other way
  if (cons.originLabelAt) cons.originLabelAt = MIRROR_SIDE[cons.originLabelAt] || cons.originLabelAt;
  cons.steps.forEach((st, i) => {
    if (m.steps?.[i]) st.text = m.steps[i];
    for (const it of st.draw || []) {
      for (const k of ['at', 'from', 'to', 'center', 'through']) if (Array.isArray(it[k])) it[k] = negX(it[k]);
      if (it.x !== undefined && it.line !== undefined) it.x = negateText(it.x);
      if (it.arc && Array.isArray(it.arc.around)) it.arc.around = negX(it.arc.around);
      if (it.labelAt) it.labelAt = MIRROR_SIDE[it.labelAt] || it.labelAt;
      if (typeof it.pick === 'string' && MIRROR_PICK[it.pick]) it.pick = MIRROR_PICK[it.pick];
    }
  });
  for (const k of ['overview', 'completed']) if (m[k]) cons[k] = m[k];
  const points = (data.points || []).map((p) => ({ ...p, exact: negX(p.exact) }));
  return { construction: cons, points, unit: m.unit || data.unit };
}

/**
 * Spirals (optional, the Spirals tab). A spiral is a chain of circle arcs, each turning clockwise by `turn`
 * degrees about its `center` from its `from` end to its `to` end; `growth` is each radius ÷ the last ("φ" going
 * in, "Φ" going out). A point is a letter from `points` or an exact pair ["φ³", "0"]. `rotate` adds copies turned
 * counterclockwise about O by those degrees; `lines` are extra segments; `marks` are dots, and a mark's `on` names
 * lines (pairs of points) it lies on. Returns the numbers the page draws and tools/validate.mjs checks.
 */
export function spiralFacts(data, pts, sp) {
  const ctx = `spiral "${sp.id}"`;
  const at = (ref, what) => {
    if (typeof ref === 'string') {
      const p = pts.get(ref);
      if (!p) throw new Error(`${ctx}, ${what}: unknown point "${ref}".`);
      return { x: p.x, y: p.y, name: ref, exact: p.exact };
    }
    if (!Array.isArray(ref) || ref.length !== 2) throw new Error(`${ctx}, ${what}: a point is a letter or an exact pair.`);
    return { x: evalExact(ref[0], `${ctx}, ${what}, x`), y: evalExact(ref[1], `${ctx}, ${what}, y`), name: null, exact: ref.map(String) };
  };
  const deg = (p, c) => Math.atan2(p.y - c.y, p.x - c.x) * (180 / Math.PI);
  const arcs = (sp.arcs || []).map((a, k) => {
    const from = at(a.from, `arc ${k + 1}, from`);
    const to = at(a.to, `arc ${k + 1}, to`);
    const center = at(a.center, `arc ${k + 1}, center`);
    const r = Math.hypot(from.x - center.x, from.y - center.y);
    const rTo = Math.hypot(to.x - center.x, to.y - center.y);
    const sweep = (((deg(from, center) - deg(to, center)) % 360) + 360) % 360; // clockwise, from → to
    const radius = a.radius === undefined ? null : evalExact(a.radius, `${ctx}, arc ${k + 1}, radius`);
    return { from, to, center, r, rTo, sweep, radius, radiusText: a.radius ?? null };
  });
  const through = arcs.length ? [arcs[0].from, ...arcs.map((a) => a.to)] : [];
  const eye = at(sp.eye ?? 'O', 'eye');
  const lines = (sp.lines || []).map((l, k) => [at(l[0], `line ${k + 1}`), at(l[1], `line ${k + 1}`)]);
  const marks = (sp.marks || []).map((m, k) => ({ ...at(m.at, `mark ${k + 1}`), on: (m.on || []).map((l) => [at(l[0], `mark ${k + 1}, on`), at(l[1], `mark ${k + 1}, on`)]) }));
  return { arcs, through, eye, lines, marks, turn: Number(sp.turn), growth: evalExact(sp.growth ?? 'φ', `${ctx}, growth`), rotate: [0, ...(sp.rotate || [])] };
}

/**
 * The true logarithmic spiral about `eye` through `start`: at t (in turns of `turn` degrees) the point is `start`
 * turned by t·turn about the eye (clockwise unless `clockwise` is false) and moved out by growth^t. At whole t it
 * lands on the points an arc chain with the same eye, turn and growth passes through.
 */
export function logSpiralAt(eye, start, turn, growth, t, clockwise = true) {
  const a = ((clockwise ? -1 : 1) * turn * t * Math.PI) / 180;
  const k = growth ** t;
  const dx = start.x - eye.x;
  const dy = start.y - eye.y;
  return { x: eye.x + k * (dx * Math.cos(a) - dy * Math.sin(a)), y: eye.y + k * (dx * Math.sin(a) + dy * Math.cos(a)) };
}

/** The angle, in degrees, at which a logarithmic spiral growing by `growth` every `turn` degrees crosses each circle about its eye. */
export const pitchOf = (turn, growth) => (Math.atan(Math.abs(Math.log(growth)) / ((turn * Math.PI) / 180)) * 180) / Math.PI;

/**
 * Circles about O (optional, the Circles tab). `circles` lists circles about O, each `{id, name, label, radius,
 * through[] | touches[], draw, at?}`: `radius` is exact text, `through` names points on it and `touches` names
 * segments (two letters) whose lines it touches, `draw` is the construction's circle that draws it, and `at` the
 * point its radius is shown to (default: the first point it passes through, or where it touches the first
 * segment). `circlePairs` lists `{id, group, outer, inner, ratio, work, note?}`: `ratio` is the exact text of the
 * outer radius ÷ the inner one; the pair is golden when that text is Φ, Φ², Φ³ or Φ⁴.
 * Returns a Map of circle id → the numbers the page draws and tools/validate.mjs checks.
 */
export function circleFacts(data, pts) {
  const O = pts.get('O') || { x: 0, y: 0 };
  const out = new Map();
  for (const ci of data.circles || []) {
    const ctx = `circle "${ci.id}"`;
    const r = evalExact(ci.radius, `${ctx}, radius`);
    const through = (ci.through || []).map((id) => {
      const p = pts.get(id);
      if (!p) throw new Error(`${ctx}: "through" names "${id}", which is not in "points".`);
      return { id, x: p.x, y: p.y, d: dist(O, p) };
    });
    const touches = (ci.touches || []).map((name) => {
      const A = pts.get(name[0]); const B = pts.get(name.slice(1));
      if (!A || !B) throw new Error(`${ctx}: "touches" names "${name}"; both letters must be in "points".`);
      const L = dist(A, B);
      const t = ((O.x - A.x) * (B.x - A.x) + (O.y - A.y) * (B.y - A.y)) / (L * L); // the foot of the perpendicular from O
      const foot = { x: A.x + t * (B.x - A.x), y: A.y + t * (B.y - A.y) };
      return { name, t, foot, d: dist(O, foot) };
    });
    const atP = typeof ci.at === 'string' ? pts.get(ci.at) : null;
    const at = atP || through[0] || touches[0]?.foot || { x: O.x, y: O.y + r };
    out.set(ci.id, { ...ci, r, radiusText: String(ci.radius), through, touches, at, center: O });
  }
  return out;
}

/** One `circlePairs` entry worked out: both circles, the ratio of their radii, and whether it is golden. */
export function circlePairFacts(circles, pair) {
  const outer = circles.get(pair.outer); const inner = circles.get(pair.inner);
  if (!outer || !inner) throw new Error(`circle pair "${pair.id}": "outer" and "inner" must name circles.`);
  const value = outer.r / inner.r;
  const claimed = evalExact(pair.ratio, `circle pair "${pair.id}", ratio`);
  return { outer, inner, value, claimed, ratioText: String(pair.ratio), golden: Object.hasOwn(TARGETS, pair.ratio) };
}
