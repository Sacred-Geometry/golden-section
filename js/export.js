// Export: a standalone SVG of a built construction and the GeoGebra commands that
// draw it. Pure functions, no DOM, shared with Node (tools/validate.mjs checks them).
// Ported from golden-angle's js/export.js with the same function names. These pages show
// no measured angle, so the SVG has no wedge and the commands end with the last drawn item.
//
// Both read the built construction (buildConstruction), so they follow the data: the SVG is
// the finished figure (y up), the GeoGebra commands replay the draw items in order, one per item.

import { exactValue } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/** A number for SVG attributes: at most 3 decimals, no "-0". */
const f = (v) => String(Math.round(v * 1000) / 1000 + 0);

const LABEL_OFFSETS = {
  n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1],
  s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1],
};

// Stroke settings per style, the page's light palette on white paper.
const INK = '#3b362e';
const GOLD = '#a8741a';
const MUTED = '#6b6357';
const STYLES = {
  main: { stroke: INK, width: 1.6 },
  light: { stroke: MUTED, width: 1, opacity: 0.75 },
  compass: { stroke: GOLD, width: 1.3, dash: '5 4' },
  grid: { stroke: MUTED, width: 1, dash: '2 5' },
  'part-a': { stroke: '#2f6db3', width: 3.5 },
  'part-b': { stroke: GOLD, width: 4.5 },
  guide: { stroke: '#a99f8c', width: 1.2, dash: '3 4' },
  result: { stroke: GOLD, width: 3.2 },
  // Styles named in a page's data (css/golden-section.css), on white paper.
  ring: { stroke: GOLD, width: 2.4 },
  midline: { stroke: '#2f6db3', width: 2.4 },
  red: { stroke: '#b8443c', width: 2.2 },
  perp: { stroke: '#7a4fb8', width: 2.2 },
  aux: { stroke: '#1b7a7a', width: 1.6 },
  arcchord: { stroke: GOLD, width: 1.8, dash: '7 5' },
  fib: { stroke: '#2f6db3', width: 2.6 },
  'fib-square': { stroke: MUTED, width: 1.1, opacity: 0.75 },
  golden: { stroke: GOLD, width: 1.7 },
  'golden-square': { stroke: GOLD, width: 1, dash: '5 4', opacity: 0.7 },
  'golden-same': { stroke: '#7a4fb8', width: 2, dash: '8 5' },
  aid: { stroke: MUTED, width: 1, dash: '4 4', opacity: 0.85 },
};

// ---------- the finished figure ----------

/** The box that holds everything drawn, in construction units. */
function bounds(c) {
  const b = { x0: 0, x1: 0, y0: 0, y1: 0 };
  const add = (x, y) => {
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
  };
  for (const o of c.objects.values()) {
    if (o.style === 'hidden') continue;
    if (o.kind === 'point') add(o.x, o.y);
    else if (o.kind === 'segment' || o.kind === 'ray') { add(o.a.x, o.a.y); add(o.b.x, o.b.y); }
    else if (o.kind === 'circle') {
      if (o.arcMid !== undefined) {
        for (let k = 0; k <= 8; k++) {
          const t = o.arcMid - o.arcSweep / 2 + (o.arcSweep * k) / 8;
          add(o.cx + o.r * Math.cos(t), o.cy + o.r * Math.sin(t));
        }
      } else { add(o.cx - o.r, o.cy - o.r); add(o.cx + o.r, o.cy + o.r); }
    }
  }
  return b;
}

/** The part of the line p + t·d (t ≥ tMin) that lies in the box, as [t0, t1], or null. */
function clipLine(p, d, box, tMin = -Infinity) {
  let tMax = Infinity;
  for (const [pv, dv, lo, hi] of [[p.x, d.x, box.x0, box.x1], [p.y, d.y, box.y0, box.y1]]) {
    if (Math.abs(dv) < 1e-15) { if (pv < lo || pv > hi) return null; continue; }
    let t1 = (lo - pv) / dv;
    let t2 = (hi - pv) / dv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
  }
  return tMin <= tMax ? [tMin, tMax] : null;
}

/**
 * The finished construction as a standalone SVG document (a string).
 * `size` is the length of the longer side in pixels; `title` and `site` name the page in the SVG's own text.
 */
export function svgDocument(c, { size = 800, title = 'Construction', site = 'Golden Section' } = {}) {
  const b = bounds(c);
  const span = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
  const pad = span * 0.1; // room for labels
  const box = { x0: b.x0 - pad, x1: b.x1 + pad, y0: b.y0 - pad, y1: b.y1 + pad };
  const s = size / Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const W = (box.x1 - box.x0) * s;
  const H = (box.y1 - box.y0) * s;
  const X = (x) => (x - box.x0) * s;
  const Y = (y) => (box.y1 - y) * s;

  const out = [];
  const label = `${title}: compass-and-straightedge construction`;
  out.push(`<svg xmlns="${NS}" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}" role="img" aria-label="${esc(label)}">`);
  out.push(`<title>${esc(title)}</title>`);
  out.push(`<desc>${esc(title)}, from the ${esc(site)} pages. Units are the construction's own grid units.</desc>`);
  out.push(`<rect width="${f(W)}" height="${f(H)}" fill="#ffffff"/>`);

  const shapes = [];
  const points = [];
  for (const o of c.objects.values()) {
    if (o.builtin || o.style === 'hidden') continue;
    if (o.kind === 'point') { points.push(o); continue; }
    const st = STYLES[o.style] || STYLES.main;
    let d = '';
    if (o.kind === 'circle') {
      const rr = o.r * s;
      if (o.arcMid !== undefined) {
        const a0 = o.arcMid - o.arcSweep / 2;
        const a1 = o.arcMid + o.arcSweep / 2;
        const large = o.arcSweep > Math.PI ? 1 : 0;
        // A construction arc runs counterclockwise; the y axis is flipped, so the flag stays 0.
        d = `M${f(X(o.cx + o.r * Math.cos(a0)))} ${f(Y(o.cy + o.r * Math.sin(a0)))}A${f(rr)} ${f(rr)} 0 ${large} 0 ${f(X(o.cx + o.r * Math.cos(a1)))} ${f(Y(o.cy + o.r * Math.sin(a1)))}`;
      } else {
        const cx = X(o.cx);
        const cy = Y(o.cy);
        d = `M${f(cx + rr)} ${f(cy)}A${f(rr)} ${f(rr)} 0 1 0 ${f(cx - rr)} ${f(cy)}A${f(rr)} ${f(rr)} 0 1 0 ${f(cx + rr)} ${f(cy)}`;
      }
    } else {
      let p;
      let dir;
      let t;
      if (o.kind === 'line') { p = { x: o.x, y: o.y }; dir = { x: o.dx, y: o.dy }; t = clipLine(p, dir, box); }
      else if (o.kind === 'ray') { p = o.a; dir = { x: o.b.x - o.a.x, y: o.b.y - o.a.y }; t = clipLine(p, dir, box, 0); }
      else { p = o.a; dir = { x: o.b.x - o.a.x, y: o.b.y - o.a.y }; t = [0, 1]; }
      if (!t) continue;
      d = `M${f(X(p.x + t[0] * dir.x))} ${f(Y(p.y + t[0] * dir.y))}L${f(X(p.x + t[1] * dir.x))} ${f(Y(p.y + t[1] * dir.y))}`;
    }
    const attrs = [`d="${d}"`, 'fill="none"', `stroke="${st.stroke}"`, `stroke-width="${st.width}"`, 'stroke-linecap="round"'];
    if (st.dash) attrs.push(`stroke-dasharray="${st.dash}"`);
    if (st.opacity) attrs.push(`opacity="${st.opacity}"`);
    shapes.push(`<path ${attrs.join(' ')}/>`);
  }
  out.push(`<g class="shapes">${shapes.join('')}</g>`);

  const O = c.objects.get('O');
  for (const o of [...points, O]) {
    const x = X(o.x);
    const y = Y(o.y);
    const origin = o === O;
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="4.5" fill="${origin ? INK : '#fffdf8'}" stroke="#1f1c17" stroke-width="1.6"><title>${esc(`${o.id} = (${o.x.toFixed(6)}, ${o.y.toFixed(6)})`)}</title></circle>`);
    const label = o.label === undefined ? o.id : o.label;
    if (label === false || label === '') continue;
    const [ox, oy] = LABEL_OFFSETS[o.spec?.labelAt] || (o.builtin ? LABEL_OFFSETS.sw : LABEL_OFFSETS.ne);
    out.push(`<text x="${f(x + ox * 10)}" y="${f(y + oy * 10 + 5)}" text-anchor="${ox > 0 ? 'start' : ox < 0 ? 'end' : 'middle'}" font-family="Georgia, serif" font-size="15" font-weight="600" fill="#1f1c17" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${esc(label)}</text>`);
  }
  out.push('</svg>');
  return out.join('\n');
}

// ---------- GeoGebra commands ----------

/** A number as GeoGebra reads it: up to 15 significant digits, a dot, no exponent. */
export function ggbNum(v) {
  let t = String(Number(v.toPrecision(15)));
  if (/e/i.test(t)) t = v.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 15, maximumFractionDigits: 20 });
  return t === '-0' ? '0' : t;
}

const RESERVED = new Set(['e', 'i', 'x', 'y', 'z', 'pi', 'E', 'I']);
const NAME_OK = /^[A-Za-zΑ-ω][A-Za-z0-9Α-ω]*$/;

/**
 * GeoGebra labels for the construction's names. A name that GeoGebra would read as
 * something else (A1 is a spreadsheet cell, e is Euler's number, "x=1" is not a name)
 * becomes a subscript or a numbered object; every other name stays as it is.
 */
export function ggbNames(ids) {
  const map = new Map();
  const used = new Set();
  let n = 0;
  for (const id of ids) {
    let name = id;
    const cell = /^([A-Za-zΑ-ω]+)(\d+)$/.exec(id);
    if (cell) name = `${cell[1]}_${cell[2].length > 1 ? `{${cell[2]}}` : cell[2]}`;
    else if (!NAME_OK.test(id) || RESERVED.has(id)) name = `obj_${++n}`;
    while (used.has(name)) name = `obj_${++n}`;
    used.add(name);
    map.set(id, name);
  }
  return map;
}

/**
 * GeoGebra commands for a built construction: one per draw item, in order, and nothing
 * after them. GeoGebra's input takes one command per
 * row and drops the line breaks of a pasted block, so the page copies them wrapped in one
 * Execute command (geogebraScript below) rather than as separate lines.
 */
export function geogebraCommands(c) {
  const names = ggbNames([...c.objects.keys()]);
  const lines = [];
  const name = (id) => names.get(id);
  const pt = (x, y) => `(${ggbNum(x)}, ${ggbNum(y)})`;
  // Exact text in the data ("5√3/2") goes to GeoGebra as its decimal value.
  const ref = (r) => (Array.isArray(r) ? pt(exactValue(r[0]), exactValue(r[1])) : name(r));
  const straight = (o) => o.kind === 'line' || o.kind === 'segment' || o.kind === 'ray';

  // The page meets segments, rays and arcs as the whole line or circle they lie on; GeoGebra's
  // Intersect keeps to the drawn part. So every such curve that takes part in a meeting also gets
  // a hidden whole line or circle, and Intersect uses that one.
  const whole = new Map();
  const taken = new Set(names.values());
  let nw = 0;
  const wholeName = () => { let w; do w = `whole_${++nw}`; while (taken.has(w)); taken.add(w); return w; };
  for (const o of c.objects.values()) {
    if (o.kind !== 'point' || !o.spec?.on) continue;
    for (const k of o.spec.on) {
      const t = c.objects.get(k);
      if (t.kind === 'segment' || t.kind === 'ray' || (t.kind === 'circle' && t.arcMid !== undefined)) whole.set(k, wholeName());
    }
  }
  const meet = (k) => whole.get(k) ?? name(k);

  lines.push(`${name('O')} = (0, 0)`);
  const hidden = [];
  for (const step of c.steps) {
    for (const o of step.elements) {
      const id = name(o.id);
      const s = o.spec;
      switch (o.kind) {
        case 'point':
          if (s.at) lines.push(`${id} = ${ref(s.at)}`);
          else {
            const [a, b] = s.on.map((k) => c.objects.get(k));
            // Two straight lines meet once; otherwise name the meeting we mean by a nearby point.
            lines.push(`${id} = Intersect(${meet(a.id)}, ${meet(b.id)}${straight(a) && straight(b) ? '' : `, ${pt(o.x, o.y)}`})`);
          }
          break;
        case 'circle': {
          const center = ref(s.center ?? 'O');
          if (o.arcMid !== undefined) {
            const a0 = o.arcMid - o.arcSweep / 2;
            const a1 = o.arcMid + o.arcSweep / 2;
            lines.push(`${id} = CircularArc(${center}, ${pt(o.cx + o.r * Math.cos(a0), o.cy + o.r * Math.sin(a0))}, ${pt(o.cx + o.r * Math.cos(a1), o.cy + o.r * Math.sin(a1))})`);
          } else if (s.radius !== undefined) lines.push(`${id} = Circle(${center}, ${ggbNum(o.r)})`);
          else if (s.through !== undefined) lines.push(`${id} = Circle(${center}, ${ref(s.through)})`);
          else lines.push(`${id} = Circle(${center}, Distance(${ref(s.compass[0])}, ${ref(s.compass[1])}))`);
          break;
        }
        case 'line':
          if (s.x !== undefined) lines.push(`${id} = Line(${pt(o.x, 0)}, ${pt(o.x, 1)})`);
          else if (s.y !== undefined) lines.push(`${id} = Line(${pt(0, o.y)}, ${pt(1, o.y)})`);
          else if (Array.isArray(s.through) && s.through.length === 2 && !s.dir) lines.push(`${id} = Line(${ref(s.through[0])}, ${ref(s.through[1])})`);
          else lines.push(`${id} = Line(${ref(s.through)}, Vector(${s.dir === 'vertical' ? '(0, 1)' : '(1, 0)'}))`);
          break;
        case 'segment': lines.push(`${id} = Segment(${ref(s.from ?? 'O')}, ${ref(s.to)})`); break;
        case 'ray': lines.push(`${id} = Ray(${ref(s.from ?? 'O')}, ${ref(s.through)})`); break;
      }
      if (whole.has(o.id)) {
        const w = whole.get(o.id);
        if (o.kind === 'circle') lines.push(`${w} = Circle(${ref(s.center ?? 'O')}, ${ggbNum(o.r)})`);
        else lines.push(`${w} = Line(${ref(s.from ?? 'O')}, ${ref(o.kind === 'ray' ? s.through : s.to)})`);
        hidden.push(w);
      }
      if (o.style === 'hidden') hidden.push(id);
    }
  }
  for (const id of hidden) lines.push(`SetVisibleInView(${id}, 1, false)`);

  return lines;
}

/**
 * The commands as one line, Execute({"…", "…"}), which GeoGebra's Input Bar (Classic,
 * Graphing, Geometry, Calculator Suite) runs in order after one paste and Enter.
 */
export function geogebraScript(c) {
  const lines = geogebraCommands(c);
  for (const l of lines) if (l.includes('"')) throw new Error(`A GeoGebra command holds a double quote: ${l}`);
  return `Execute({${lines.map((l) => `"${l}"`).join(', ')}})`;
}
