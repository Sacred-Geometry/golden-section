// A small static drawing of a finished construction (no grid, no labels unless asked), for the hub's
// cards and a page's title. It reads a construction built by js/geometry.js `buildConstruction`.

const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

/** Bounds of every drawn object (hidden ones left out), in drawing units. */
function boundsOf(c) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const add = (x, y) => { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
  for (const o of c.objects.values()) {
    if (o.style === 'hidden' || o.style === 'compass' || o.style === 'aid') continue;
    if (o.kind === 'point') add(o.x, o.y);
    else if (o.kind === 'segment' || o.kind === 'ray') { add(o.a.x, o.a.y); add(o.b.x, o.b.y); }
    else if (o.kind === 'circle' && o.arcMid === undefined) { add(o.cx - o.r, o.cy - o.r); add(o.cx + o.r, o.cy + o.r); }
  }
  return b;
}

/**
 * Draw construction `c` into `svg`. Options: pad (share of the size, default 0.06), points (true draws
 * the dots), labels (true adds the letters), clockwise (default true, the house rule: arcs and circles draw in
 * clockwise; false draws arcs counterclockwise, for a page whose data sets "arcsClockwise": false).
 */
export function drawThumb(svg, c, { pad = 0.06, points = true, labels = false, clockwise = true } = {}) {
  svg.replaceChildren();
  const b = boundsOf(c);
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const p = Math.max(w, h) * pad;
  const box = { x0: b.x0 - p, x1: b.x1 + p, y0: b.y0 - p, y1: b.y1 + p };
  // The drawing's y points up; the SVG's y points down, so every y is drawn as −y.
  svg.setAttribute('viewBox', `${box.x0} ${-box.y1} ${box.x1 - box.x0} ${box.y1 - box.y0}`);
  const unit = (box.x1 - box.x0) / 100; // labels and dots scale with the drawing
  const g = el('g', { class: 'thumb' }, svg);
  const cls = (o) => `thumb-shape style-${o.style || 'main'}`;
  const line = (x0, y0, x1, y1, o) => el('path', { d: `M${x0} ${-y0}L${x1} ${-y1}`, class: cls(o), 'vector-effect': 'non-scaling-stroke', pathLength: 1 }, g);
  for (const o of c.objects.values()) {
    if (o.builtin || o.style === 'hidden' || o.style === 'compass' || o.style === 'aid' || o.kind === 'point') continue; // compass and aid arcs are working marks
    if (o.kind === 'circle') {
      if (o.arcMid !== undefined) {
        const a0 = o.arcMid - o.arcSweep / 2;
        const a1 = o.arcMid + o.arcSweep / 2;
        const [x0, y0] = [o.cx + o.r * Math.cos(a0), o.cy + o.r * Math.sin(a0)];
        const [x1, y1] = [o.cx + o.r * Math.cos(a1), o.cy + o.r * Math.sin(a1)];
        const large = o.arcSweep > Math.PI ? 1 : 0;
        const d = clockwise ? `M${x1} ${-y1}A${o.r} ${o.r} 0 ${large} 1 ${x0} ${-y0}` : `M${x0} ${-y0}A${o.r} ${o.r} 0 ${large} 0 ${x1} ${-y1}`;
        el('path', { d, class: cls(o), 'vector-effect': 'non-scaling-stroke', pathLength: 1 }, g);
      } else {
        el('circle', { cx: o.cx, cy: -o.cy, r: o.r, class: cls(o), 'vector-effect': 'non-scaling-stroke', pathLength: 1 }, g);
      }
    } else if (o.kind === 'segment') line(o.a.x, o.a.y, o.b.x, o.b.y, o);
    else if (o.kind === 'line' || o.kind === 'ray') {
      // Clip to the box: a line both ways, a ray from its start.
      const px = o.kind === 'line' ? o.x : o.a.x;
      const py = o.kind === 'line' ? o.y : o.a.y;
      let dx = o.kind === 'line' ? o.dx : o.b.x - o.a.x;
      let dy = o.kind === 'line' ? o.dy : o.b.y - o.a.y;
      const n = Math.hypot(dx, dy); dx /= n; dy /= n;
      let t0 = o.kind === 'line' ? -Infinity : 0;
      let t1 = Infinity;
      for (const [pv, dv, lo, hi] of [[px, dx, box.x0, box.x1], [py, dy, box.y0, box.y1]]) {
        if (Math.abs(dv) < 1e-12) continue;
        let a = (lo - pv) / dv; let z = (hi - pv) / dv;
        if (a > z) [a, z] = [z, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, z);
      }
      if (t0 < t1) line(px + t0 * dx, py + t0 * dy, px + t1 * dx, py + t1 * dy, o);
    }
  }
  if (!points) return;
  const dots = el('g', { class: 'thumb-points' }, svg);
  for (const o of c.objects.values()) {
    if (o.kind !== 'point' || o.style === 'hidden') continue;
    el('circle', { cx: o.x, cy: -o.y, r: unit * 1.1, class: o.builtin ? 'thumb-dot origin' : 'thumb-dot', 'vector-effect': 'non-scaling-stroke' }, dots);
    if (labels && !o.builtin) {
      el('text', { x: o.x + unit * 2.2, y: -o.y - unit * 2.2, class: 'thumb-label', 'font-size': unit * 5 }, dots).textContent = o.id;
    }
  }
}
