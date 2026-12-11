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

/** Clockwise-free arc size in degrees from P to Q around centre Z (the smaller arc). */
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
 * parts are chords of the circle centred on O, and the arcs are measured too.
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
