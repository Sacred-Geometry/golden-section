// One construction page of the Golden Section hub. Every page folder (triangle/, …) has the same
// index.html shell and its own figure.json; this script fills the shell from that file:
// title, the figure with its step player, the golden cuts, the points table, the checks and the sources,
// plus, when the data has them, extra layer switches and the "compare" tables and charts (js/compare.js).
// The figure engine (js/geometry.js, js/figure.js) and the calipers are shared with golden-angle.

import { buildConstruction, minus, fmtSci } from './geometry.js';
import { Figure } from './figure.js';
import { initCalipers } from './calipers.js';
import { drawThumb } from './thumb.js';
import { initReplay } from './replay.js';
import { pointMap, cutFacts, compareFacts, applyLayers, mirrorFigure, stagedConstruction, defaultWay, setHelpersHidden, segment, slug, spiralFacts, circleFacts, circlePairFacts, thumbOf, logSpiralAt, pitchOf, evalExact, TARGETS } from './figure-data.js';
import { svgDocument, geogebraCommands, geogebraScript } from './export.js';
import { drawChart, rowCard, tableHtml } from './compare.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const dec = (v, d = 4) => minus(String(Number(v.toFixed(d))));
const dec12 = (v) => minus(v.toFixed(12));
const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const scrollMotion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}
const errorBox = $('data-errors');
function fail(msg) { errorBox.hidden = false; errorBox.textContent = msg; }

// Links that leave the page open in a new tab, also those added later.
function outward(root = document) {
  for (const a of root.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }
}
outward();

// Φ and φ box: collapsed until opened; a link to #phi opens it.
const phiBody = $('phi-body');
const phiBtn = $('phi-toggle');
function setPhi(open) {
  phiBody.hidden = !open;
  phiBtn.setAttribute('aria-expanded', String(open));
  phiBtn.textContent = open ? 'Click to hide' : 'Click to expand';
}
phiBtn.addEventListener('click', () => setPhi(phiBody.hidden));
for (const a of document.querySelectorAll('a[href="#phi"]')) a.addEventListener('click', () => setPhi(true));
window.addEventListener('hashchange', () => { if (location.hash === '#phi') setPhi(true); });
if (location.hash === '#phi') setPhi(true);
initCalipers($('calipers'), $('calipers-open'), $('calipers-readout'));
initReplay();

// The other constructions, from the hub's list, at the end of the page: the one before and the one after.
async function moreConstructions(id) {
  const res = await fetch('../data/pages.json');
  if (!res.ok) return; // the header still links back to the hub
  const live = (await res.json()).pages.filter((p) => p.status === 'live');
  const k = live.findIndex((p) => p.id === id);
  if (k < 0 || live.length < 2) return;
  const link = (p, word, cls) => (p ? `<a class="more-link ${cls}" href="../${esc(p.path)}"><span class="more-word">${word}</span><span class="more-title">${esc(p.title)}</span></a>` : '');
  const nav = document.createElement('nav');
  nav.className = 'more-pages';
  nav.setAttribute('aria-label', 'More constructions');
  nav.innerHTML = `${link(live[k - 1], '← Previous construction', 'more-prev')}${link(live[k + 1], 'Next construction →', 'more-next')}
    <a class="more-all" href="../#constructions">All constructions</a>`;
  document.querySelector('main').append(nav);
}

async function main() {
  const res = await fetch('figure.json');
  if (!res.ok) throw new Error(`Could not load figure.json (${res.status}).`);
  const data = await res.json();
  moreConstructions(data.id).catch(() => {});
  // The figure now shown: the data's own, or its mirror image when the page's mirror switch is on.
  // A page with `construction.stages` (the pentagon page) joins them, with the default way of the stage that has ways.
  const stages = data.construction.stages || null;
  let way = stages ? defaultWay(data.construction) : null;
  let cons = stagedConstruction(data.construction, way);
  let c = buildConstruction(cons);
  const stageName = (k) => `Stage ${k + 1} · ${stages[k].name}`;
  let pts = pointMap(data);
  c.objects.get('O').spec = { labelAt: cons.originLabelAt || 'sw' };
  const layers = data.layers || [];
  const layerOn = Object.fromEntries(layers.map((l) => [l.id, l.checked !== false]));
  applyLayers(c, layers, layerOn); // a layer that starts off stays out of the title drawing too
  // a layer with "title": false (the pentagon page's circles) is left out of the title drawing and the hub card
  const titleLayers = { ...layerOn, ...Object.fromEntries(layers.filter((l) => l.title === false).map((l) => [l.id, false])) };
  const cuts = data.cuts || [];
  const spirals = data.spirals || [];
  const circlePairs = data.circlePairs || [];
  const compare = (data.compare || []).map((block) => ({ block, facts: compareFacts(block) }));

  // ----- text from the data -----
  $('page-title').textContent = data.title;
  $('page-lede').textContent = data.lede;
  $('page-unit').textContent = data.unit;
  // the title drawing is the finished figure, without a stage's working marks (a page with thumbSteps: its first steps)
  const heroC = buildConstruction(thumbOf(cons));
  heroC.objects.get('O').spec = { labelAt: cons.originLabelAt || 'sw' };
  applyLayers(heroC, layers, titleLayers);
  setHelpersHidden(heroC, true);
  drawThumb($('hero-figure'), heroC, { pad: 0.04, clockwise: data.construction.arcsClockwise !== false });
  // "What was checked": a titled check folds under its title, the first one open; a plain string is a paragraph.
  $('checks').innerHTML = (data.checks || []).map((t, k) => (typeof t === 'string' ? `<li>${esc(t)}</li>`
    : `<li><details${k === 0 ? ' open' : ''}><summary>${esc(t.title)}</summary><p>${esc(t.text)}</p></details></li>`)).join('');
  $('sources-list').innerHTML = (data.sources || []).map((s) => `
    <li><h3>${esc(s.label)}</h3><p>${esc(s.text)}</p>${s.url ? `<p><a href="${esc(s.url)}">${esc(s.link || s.url)} ↗</a></p>` : ''}</li>`).join('');
  $('points-intro').textContent = data.legend?.intro || '';
  $('points-was').textContent = data.legend?.was || 'Source letter';
  function renderPoints() {
    $('points-body').innerHTML = [...pts.values()].map((p) => `
      <tr data-point="${esc(p.id)}"><th scope="row" class="pt-letter"><button type="button" class="pt-pick" aria-label="Show point ${esc(p.id)} on the figure">${esc(p.id)}</button></th>
      <td class="num">(${esc(p.exact.join(', '))})</td>
      <td class="num r">(${dec(p.x)}, ${dec(p.y)})</td>
      <td>${esc(p.where || '')}</td><td class="pt-letter">${esc(p.was || '–')}</td></tr>`).join('');
  }
  renderPoints();
  outward();

  // ----- the figure -----
  const svg = $('figure');
  const fig = new Figure(svg, { readout: $('readout') });
  const info = $('info');
  fig.drawAngle = () => {}; // these pages measure lengths, not an angle: Completed shows no wedge
  const gMarks = el('g', { class: 'layer-marks' });
  svg.appendChild(gMarks);
  const show = { labels: true, grid: false };
  let recipe = cons.steps;
  let N = recipe.length;
  let step = null; // null: the finished figure; 0…N-1: a step; N: Completed
  let earlyAt = null; // the Completed screen after the choice (the data's construction.choice): the steps it counts
  let cutNow = null; // index into data.cuts while a cut is lit
  let spiralNow = null; // index into data.spirals while a spiral is drawn
  let spiralPlay = false; // draw the picked spiral in, arc by arc (once per pick or Replay, not on every redraw)
  let spiralLog = false; // also draw the true logarithmic spiral through the picked spiral's points
  let circleNow = null; // index into data.circlePairs while a pair of circles is lit
  let pointNow = null; // id of a point picked on the figure or in the table
  const P = (id) => pts.get(id);

  function line(g, A, B, cls) {
    const [x0, y0] = fig.px(A.x, A.y);
    const [x1, y1] = fig.px(B.x, B.y);
    el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: cls }, g);
  }
  function drawCut() {
    if (cutNow === null) return;
    const cut = data.cuts[cutNow];
    const f = cutFacts(data, pts, cut);
    const g = el('g', { class: `cut-layer cut-${f.kind}` }, gMarks);
    if (f.kind === 'chords') {
      // The arc from one end to the other through the cut point, then the two chords.
      const O = P('O');
      const r = Math.hypot(f.long.to.x - O.x, f.long.to.y - O.y) * fig.view.scale;
      const [x0, y0] = fig.px(f.long.from.x, f.long.from.y);
      const [x1, y1] = fig.px(f.long.to.x, f.long.to.y);
      const [x2, y2] = fig.px(f.short.to.x, f.short.to.y);
      el('path', { d: `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}`, class: 'cut-arc' }, g);
    } else line(g, f.whole.from, f.whole.to, 'cut-whole');
    line(g, f.long.from, f.long.to, 'cut-part cut-long');
    line(g, f.short.from, f.short.to, 'cut-part cut-short');
    const [x, y] = fig.px(f.long.to.x, f.long.to.y);
    el('circle', { cx: x, cy: y, r: 10, class: 'cut-ring' }, g);
  }
  // A spiral from the Spirals tab, over the finished figure: its arcs (clockwise, drawn in one after another), the
  // points it passes through, its eye, and any extra lines and marks; `rotate` repeats it turned about O.
  // A smooth logarithmic spiral, sampled finely, from t0 to t1 (in turns), as one path.
  function logPath(g, eye, start, turn, growth, t0, t1, clockwise, R = (p) => fig.px(p.x, p.y), cls = 'log-curve') {
    const n = Math.max(2, Math.ceil((t1 - t0) * Math.max(8, turn / 3)));
    let d = '';
    for (let i = 0; i <= n; i++) {
      const [x, y] = R(logSpiralAt(eye, start, turn, growth, t0 + ((t1 - t0) * i) / n, clockwise));
      d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    return el('path', { d, class: cls }, g);
  }
  // "curves" (the spiral page): the true logarithmic spiral, shown while its layer is on. With "byStep" the step
  // player draws it as far as the turns shown so far (turn n ends at t = n).
  function drawCurves() {
    for (const cv of data.curves || []) {
      if (cv.layer && !layerOn[cv.layer]) continue;
      const t0 = Number(cv.from ?? 0);
      let t1 = Number(cv.to ?? 1);
      if (cv.byStep && !fig.completed) t1 = Math.min(t1, fig.shown); // one turn per step: no further than the steps shown
      if (t1 <= t0) continue;
      const g = el('g', { class: 'curve-layer' }, gMarks);
      logPath(g, pts.get(cv.eye), pts.get(cv.start), Number(cv.turn), evalExact(cv.growth), t0, t1, cons.arcsClockwise !== false);
    }
  }
  function drawSpiral() {
    svg.classList.toggle('spiral-on', spiralNow !== null);
    if (spiralNow === null) return;
    const f = spiralFacts(data, pts, spirals[spiralNow]);
    const g = el('g', { class: `spiral-layer${spiralPlay && !matchMedia('(prefers-reduced-motion: reduce)').matches ? ' play' : ''}` }, gMarks);
    spiralPlay = false;
    const n = f.arcs.length;
    f.rotate.forEach((deg, copy) => {
      const t = (deg * Math.PI) / 180;
      const R = (p) => fig.px(p.x * Math.cos(t) - p.y * Math.sin(t), p.x * Math.sin(t) + p.y * Math.cos(t));
      for (const [a, b] of f.lines) { const [x0, y0] = R(a); const [x1, y1] = R(b); el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: 'spiral-line' }, g); }
      f.arcs.forEach((a, k) => {
        const [x0, y0] = R(a.from);
        const [x1, y1] = R(a.to);
        const r = a.r * fig.view.scale;
        const path = el('path', { d: `M${x0} ${y0}A${r} ${r} 0 ${a.sweep > 180 ? 1 : 0} 1 ${x1} ${y1}`, class: 'spiral-arc', pathLength: 1 }, g);
        path.style.setProperty('--i', String(k + copy * 0.25));
      });
      for (const p of f.through) { const [x, y] = R(p); el('circle', { cx: x, cy: y, r: 4, class: 'spiral-dot' }, g).style.setProperty('--i', String(n)); }
      for (const m of f.marks) { const [x, y] = R(m); el('circle', { cx: x, cy: y, r: 3.2, class: 'spiral-mark' }, g).style.setProperty('--i', String(n)); }
      if (spiralLog) { // the true logarithmic spiral through the same points, on in toward the eye or out from it
        const t0 = f.growth > 1 ? -4 : 0;
        const t1 = f.growth > 1 ? n : n + 4;
        logPath(g, f.eye, f.through[0], f.turn, f.growth, t0, t1, true, R, 'log-curve spiral-log').style.setProperty('--i', String(n));
      }
      const [ex, ey] = R(f.eye);
      const eye = el('g', { class: 'spiral-eye' }, g);
      eye.style.setProperty('--i', String(n));
      el('circle', { cx: ex, cy: ey, r: 6 }, eye);
      el('path', { d: `M${ex - 9} ${ey}H${ex + 9}M${ex} ${ey - 9}V${ey + 9}` }, eye);
    });
  }
  // A pair from the Circles tab, over the finished figure: the outer circle solid, the inner one dashed, each with
  // its radius from O and dots where it passes through a point or touches a line.
  function drawCirclePair() {
    svg.classList.toggle('circle-on', circleNow !== null);
    if (circleNow === null) return;
    const f = circlePairFacts(circleFacts(data, pts), circlePairs[circleNow]);
    const g = el('g', { class: 'circle-layer' }, gMarks);
    const [ox, oy] = fig.px(f.outer.center.x, f.outer.center.y);
    for (const [ci, cls] of [[f.outer, 'circle-outer'], [f.inner, 'circle-inner']]) {
      const r = ci.r * fig.view.scale;
      el('circle', { cx: ox, cy: oy, r, class: 'circle-band' }, g);
      el('circle', { cx: ox, cy: oy, r, class: `circle-line ${cls}` }, g);
      line(g, ci.center, ci.at, `circle-radius ${cls}`);
      for (const q of [...ci.through, ...ci.touches.map((t) => t.foot)]) {
        const [x, y] = fig.px(q.x, q.y);
        el('circle', { cx: x, cy: y, r: 4.2, class: `circle-dot ${cls}` }, g);
      }
    }
  }
  function drawMarks() {
    gMarks.replaceChildren();
    drawCurves();
    drawSpiral();
    drawCirclePair();
    drawCut();
    if (pointNow && P(pointNow)) {
      const [x, y] = fig.px(P(pointNow).x, P(pointNow).y);
      el('circle', { cx: x, cy: y, r: 11, class: 'mark selected' }, gMarks);
    }
  }
  const pointShown = (id) => { const o = fig.c.objects.get(id); return o && (o.builtin || fig.completed || o.step < fig.shown); };
  function pointText(id) {
    const p = P(id);
    return `<strong>${esc(id)}</strong> = (${esc(p.exact.join(', '))}) ≈ (${dec(p.x)}, ${dec(p.y)})${p.where ? `: ${esc(p.where)}` : ''}${p.was ? ` <span class="muted">(${esc(p.was)} on goldennumber.net)</span>` : ''}.`;
  }
  function refreshInfo() {
    if (pointNow && pointShown(pointNow)) { info.innerHTML = pointText(pointNow); return; }
    if (spiralNow !== null) {
      const sp = spirals[spiralNow];
      info.innerHTML = `<strong>${esc(sp.title)}</strong>: ${esc(sp.path || '')}, each arc ${esc(String(sp.turn))}° clockwise, each radius ${esc(sp.growth)} times the last. The cross marks its eye.`;
      return;
    }
    if (circleNow !== null) {
      const pr = circlePairs[circleNow];
      const f = circlePairFacts(circleFacts(data, pts), pr);
      info.innerHTML = `<strong>${esc(cap(f.outer.name))} ÷ ${esc(f.inner.name)}</strong>: radius ${esc(f.outer.radius)} ≈ ${dec(f.outer.r)} (solid) ÷ radius ${esc(f.inner.radius)} ≈ ${dec(f.inner.r)} (dashed) = ${esc(f.ratioText)} ≈ ${dec(f.value, 6)}${f.golden ? '' : ', not golden'}.`;
      return;
    }
    if (cutNow !== null) {
      const cut = data.cuts[cutNow];
      const f = cutFacts(data, pts, cut);
      info.innerHTML = `<strong>${esc(cut.id)}</strong>: ${esc(f.long.name)} ≈ ${dec(f.long.value)}, ${esc(f.short.name)} ≈ ${dec(f.short.value)}, so ${esc(f.long.name)} ÷ ${esc(f.short.name)} = ${dec(f.ratio, 6)} = ${esc(f.target)}.`;
      return;
    }
    info.textContent = step === null || step >= N ? 'Hover, tap or Tab to a point for its exact coordinates.' : '';
  }
  // Every drawn point takes focus and a pointer: the info bar gives its exact coordinates.
  function tagPoints() {
    for (const g of fig.layers.points.querySelectorAll('g.point')) {
      const id = g.querySelector('title')?.textContent.split(' = ')[0];
      if (!id || !pts.has(id)) continue;
      const p = P(id);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', `${id} = (${p.exact.join(', ')}), about (${dec(p.x, 3)}, ${dec(p.y, 3)}). ${p.where || ''}`);
      const [x, y] = fig.px(p.x, p.y);
      el('circle', { cx: x, cy: y, r: 13, class: 'hit' }, g);
      const pick = () => { pointNow = id; drawMarks(); refreshInfo(); };
      g.addEventListener('focus', pick);
      g.addEventListener('pointerenter', pick);
      g.addEventListener('click', pick);
    }
  }
  const render0 = fig.render.bind(fig);
  // "compassStyles": only arcs of these styles get the engine's compass while they are new (a spiral step
  // draws several arcs at once). The engine adds one g.compass per new circle, in drawing order.
  const compassStyles = data.construction.compassStyles;
  function trimCompasses() {
    if (!compassStyles) return;
    const current = fig.completed ? -1 : fig.shown - 1;
    const arcs = [...fig.c.objects.values()].filter((o) => o.kind === 'circle' && !o.builtin && o.style !== 'hidden' && o.step === current);
    fig.layers.points.querySelectorAll('g.compass').forEach((g, k) => { if (!compassStyles.includes(arcs[k]?.baseStyle ?? arcs[k]?.style)) g.remove(); });
  }
  // House rule: circles and arcs are drawn clockwise, and the engine does so. "arcsClockwise": false (set by
  // the mirror switch, e.g. the spiral's Counter-clockwise view) reverses each arc's path and its compass,
  // so the draw-in follows the mirrored figure's own direction.
  const ARC = /^M(\S+) (\S+)A(\S+) (\S+) 0 ([01]) ([01]) (\S+) (\S+)$/;
  const FULL = /^(M\S+ \S+A\S+ \S+ 0 1 )([01])( \S+ \S+A\S+ \S+ 0 1 )([01])( \S+ \S+)$/;
  function reverseArcs() {
    if (cons.arcsClockwise !== false) return;
    for (const path of fig.layers.shapes.querySelectorAll('path.shape')) {
      const d = path.getAttribute('d') || '';
      const m = ARC.exec(d);
      const f = !m && FULL.exec(d);
      if (m) path.setAttribute('d', `M${m[7]} ${m[8]}A${m[3]} ${m[4]} 0 ${m[5]} ${1 - Number(m[6])} ${m[1]} ${m[2]}`);
      else if (f) path.setAttribute('d', `${f[1]}${1 - Number(f[2])}${f[3]}${1 - Number(f[4])}${f[5]}`);
    }
    for (const g of fig.layers.points.querySelectorAll('g.compass')) {
      const leg = g.querySelector('.compass-leg');
      const line = leg?.querySelector('line');
      const pen = leg?.querySelector('.compass-pencil');
      if (!line || !pen) continue;
      const sweep = parseFloat(leg.style.getPropertyValue('--sweep'));
      const rad = (sweep * Math.PI) / 180; // where the pen stopped: the start of the reversed arc
      const [cx, cy] = [Number(line.getAttribute('x1')), Number(line.getAttribute('y1'))];
      const [dx, dy] = [Number(line.getAttribute('x2')) - cx, Number(line.getAttribute('y2')) - cy];
      const x = cx + dx * Math.cos(rad) - dy * Math.sin(rad);
      const y = cy + dx * Math.sin(rad) + dy * Math.cos(rad);
      line.setAttribute('x2', x); line.setAttribute('y2', y);
      pen.setAttribute('cx', x); pen.setAttribute('cy', y);
      leg.style.setProperty('--sweep', `${-sweep}deg`);
      leg.style.transform = `rotate(${-sweep}deg)`;
    }
  }
  fig.render = (animate) => {
    // a stage's working marks (items marked "helper") show during that stage only
    if (cons.helperEnd) setHelpersHidden(fig.c, fig.completed || fig.shown > cons.helperEnd);
    render0(animate);
    trimCompasses();
    reverseArcs();
    drawMarks();
    tagPoints();
    svg.classList.toggle('hide-labels', !show.labels);
    svg.classList.toggle('show-grid', show.grid);
    svg.classList.toggle('narrow', fig.size.w < 560);
  };
  svg.addEventListener('pointerleave', () => { if (pointNow) { pointNow = null; drawMarks(); refreshInfo(); } });
  // "fitShown": during the steps the view fits what is drawn so far, so a figure that grows (a spiral)
  // starts large and zooms out step by step. The overview and Completed fit everything.
  const fitShown = !!data.construction.fitShown;
  if (fitShown) {
    const bounds0 = fig.bounds.bind(fig);
    fig.bounds = () => {
      if (step === null || fig.completed) return bounds0();
      const later = [...fig.c.objects.values()].filter((o) => !o.builtin && o.step >= fig.shown && o.style !== 'hidden');
      for (const o of later) { o.fitStyle = o.style; o.style = 'hidden'; }
      try { return bounds0(); } finally { for (const o of later) o.style = o.fitStyle; }
    };
  }
  const refit = (animate) => { if (fitShown && !fig.userMoved) fig.fit(animate); };
  fig.set(c);

  $('zoom-in').addEventListener('click', () => fig.zoom(1.4));
  $('zoom-out').addEventListener('click', () => fig.zoom(1 / 1.4));
  $('zoom-fit').addEventListener('click', () => { pointNow = null; fig.fit(true); refreshInfo(); });
  $('show-labels').addEventListener('change', (e) => { show.labels = e.target.checked; fig.render(false); });
  // Grid switches. "Triangular grid" (golden-angle's S16) swaps the square background for a triangular one;
  // it turns the grid on, and turning the grid off turns it off too. Only the background changes.
  const gridBox = $('show-grid');
  const triBox = $('tri-grid');
  gridBox.addEventListener('change', () => {
    show.grid = gridBox.checked;
    if (!show.grid && triBox.checked) { triBox.checked = false; fig.setTriangular(false); } else fig.render(false);
  });
  triBox.addEventListener('change', () => {
    if (triBox.checked && !gridBox.checked) { gridBox.checked = true; show.grid = true; }
    fig.setTriangular(triBox.checked);
  });
  // Extra switches from the data's "layers" (e.g. the golden spiral on the spiral page).
  const layerBox = document.querySelector('.layers');
  for (const l of layers) {
    const lab = document.createElement('label');
    lab.className = 'switch';
    lab.innerHTML = `<input type="checkbox" id="layer-${esc(l.id)}"${layerOn[l.id] ? ' checked' : ''}> ${esc(l.label)}`;
    layerBox.appendChild(lab);
    lab.querySelector('input').addEventListener('change', (e) => {
      layerOn[l.id] = e.target.checked;
      layerNote = null;
      applyLayers(c, layers, layerOn);
      if (!fig.userMoved) fig.fit(false); else fig.render(false);
    });
  }
  // A step must show what it draws: going to a step that draws in a layer that is switched off (the spiral's arcs
  // and their compass arcs, the circles about O) turns that layer back on, ticks its switch and says so in the step.
  let layerNote = null; // the labels of the layers a step turned back on, for that step's panel
  function showLayersFor(i) {
    layerNote = null;
    const off = layers.filter((l) => !layerOn[l.id]);
    if (!off.length) return;
    const fresh = [...c.objects.values()].filter((o) => !o.builtin && o.step === i && o.baseStyle !== 'hidden' && o.baseStyle !== undefined);
    const turnOn = off.filter((l) => fresh.some((o) => (l.styles || []).includes(o.baseStyle)));
    if (!turnOn.length) return;
    for (const l of turnOn) {
      layerOn[l.id] = true;
      const box = $(`layer-${l.id}`);
      if (box) box.checked = true;
    }
    applyLayers(c, layers, layerOn);
    layerNote = turnOn.map((l) => l.label);
  }
  // "mirror": a switch that shows the figure in a mirror (x → −x), e.g. the spiral turning the other way.
  // The title drawing keeps the data's own direction. The step, the layers and the view mode carry over.
  const mirror = data.construction.mirror;
  if (mirror) {
    const lab = document.createElement('label');
    lab.className = 'switch';
    lab.innerHTML = `<input type="checkbox" id="mirror-switch"> ${esc(mirror.label || 'Mirror image')}`;
    layerBox.appendChild(lab);
    lab.querySelector('input').addEventListener('change', (e) => setMirror(e.target.checked));
  }
  function setMirror(on) {
    const f = on ? mirrorFigure(data) : { construction: data.construction, points: data.points, unit: data.unit };
    cons = f.construction;
    c = buildConstruction(cons);
    c.objects.get('O').spec = { labelAt: cons.originLabelAt || 'sw' };
    applyLayers(c, layers, layerOn);
    pts = pointMap({ ...data, points: f.points });
    $('page-unit').textContent = f.unit;
    renderPoints();
    pointNow = null;
    fig.set(c);
    const s = step;
    if (s === null) showOverview(false, { hash: false });
    else { step = null; goStep(s, { focus: false, hash: false }); }
  }

  // ----- export: print sheet, SVG, GeoGebra commands (ported from golden-angle's S11) -----
  // They read the figure now shown (the mirror image and the layer switches carry over).
  const exportStatus = (text) => {
    const out = $('export-status');
    out.textContent = text;
    clearTimeout(exportStatus.timer);
    exportStatus.timer = setTimeout(() => { out.textContent = ''; }, 4000);
  };
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const box = document.createElement('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.append(box);
      box.select();
      box.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      box.remove();
      return ok;
    }
  }
  const exportSvg = () => svgDocument(fig.c, { title: data.title });
  function buildPrintSheet() {
    const built = buildConstruction(cons);
    built.objects.get('O').spec = { labelAt: cons.originLabelAt || 'sw' };
    applyLayers(built, layers, layerOn);
    setHelpersHidden(built, true);
    const items = built.steps.map((st) => `<li>${esc(st.caption)}</li>`);
    const steps = stages
      ? stages.map((st, k) => `<h3>${esc(stageName(k))}</h3><ol>${items.filter((_, i) => cons.stageOf[i] === k).join('')}</ol>`).join('')
      : `<ol>${items.join('')}</ol>`;
    const cutList = cuts.length ? `<h2>Golden cuts</h2><ol>${cuts.map((ct, k) => `<li>${esc(ct.id)}: ${esc(facts[k].long.name)} ÷ ${esc(facts[k].short.name)} = ${esc(facts[k].target)} <span class="num">(${esc(ct.work)})</span></li>`).join('')}</ol>` : '';
    $('print-sheet').innerHTML = `
      <h1>${esc(data.title)}</h1>
      <p class="ps-sub">Golden Section${data.short ? ` · ${esc(data.short)}` : ''}</p>
      <div class="ps-figure">${svgDocument(built, { title: data.title })}</div>
      <p>${esc($('page-unit').textContent)}</p>
      <h2>Steps</h2>
      ${steps}
      ${cutList}
      <p class="ps-foot">Golden Section by Giacomo Aureo · Made with AI · ${esc(location.origin + location.pathname)}</p>`;
  }
  window.addEventListener('beforeprint', buildPrintSheet);
  $('export-print').addEventListener('click', () => { buildPrintSheet(); window.print(); });
  $('export-svg').addEventListener('click', async () => {
    exportStatus(await copyText(exportSvg()) ? 'SVG copied.' : 'Could not copy. Your browser blocked the clipboard.');
  });
  $('export-ggb').addEventListener('click', async () => {
    const n = geogebraCommands(fig.c).length;
    exportStatus(await copyText(geogebraScript(fig.c)) ? `Copied one Execute command that runs ${n} steps. In GeoGebra, paste it into a single input row and press Enter.` : 'Could not copy. Your browser blocked the clipboard.');
  });

  // ----- tabs: the steps and the golden cuts share the panel beside the figure -----
  const ALL_TABS = ['recipe', 'cuts', 'spirals', 'circles'];
  const tabCount = { cuts: cuts.length, spirals: spirals.length, circles: circlePairs.length };
  const TABS = ALL_TABS.filter((n) => n === 'recipe' || tabCount[n]); // the tabs this page shows
  const tabEls = Object.fromEntries(ALL_TABS.map((n) => [n, $(`tab-${n}`)]));
  let tab = 'recipe';
  const tabHash = (n) => (n === 'cuts' ? (cutNow === null ? '#cuts' : `#cut-${slug(data.cuts[cutNow].id)}`)
    : n === 'spirals' ? (spiralNow === null ? '#spirals' : `#spiral-${slug(spirals[spiralNow].id)}`)
      : n === 'circles' ? (circleNow === null ? '#circles' : `#circle-${slug(circlePairs[circleNow].id)}`) : hashFor(step));
  function showTab(name, { focus = false } = {}) {
    tab = name;
    for (const n of ALL_TABS) {
      if (!tabEls[n]) continue;
      const on = n === name;
      tabEls[n].setAttribute('aria-selected', String(on));
      tabEls[n].tabIndex = on ? 0 : -1;
      $(n).hidden = !on;
    }
    if (focus) tabEls[name].focus();
  }
  for (const n of TABS) {
    tabEls[n].addEventListener('click', () => { if (n !== 'recipe') stopPlay(); showTab(n); setHash(tabHash(n)); });
    tabEls[n].addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation(); // the step player also listens for the arrow keys
      const i = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (TABS.indexOf(n) + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
      if (TABS[i] !== 'recipe') stopPlay(); // the player would switch back at its next step
      showTab(TABS[i], { focus: true });
    });
  }

  // ----- the step player (same ids, classes and function names as golden-angle and nine-square) -----
  const panel = $('recipe');
  const PLAY_MS = 3000;
  const PLAY_LABEL = '<span aria-hidden="true">▶</span> Play';
  const PAUSE_LABEL = '<span aria-hidden="true">❚❚</span> Pause';
  const baseLabel = svg.getAttribute('aria-label');
  const playing = { on: false, timer: null };
  const wayTail = () => (stages && way !== defaultWay(data.construction) ? `-${way}` : ''); // #recipe-2-measure
  const hashFor = (i) => (i === null ? '#recipe' : i >= N ? `#recipe-done${wayTail()}` : `#recipe-${i + 1}${wayTail()}`);

  // ----- stages: the stage with `ways` lets the reader pick one; every way ends with the same corners -----
  const wayStage = stages ? stages.findIndex((st) => st.ways) : -1;
  const stageStart = (k) => cons.stageOf.indexOf(k);
  const stageLen = (k) => cons.stageOf.filter((x) => x === k).length;
  function setWay(id) {
    if (wayStage < 0 || id === way || !stages[wayStage].ways.some((w) => w.id === id)) return false;
    stopPlay();
    way = id;
    cons = stagedConstruction(data.construction, way);
    c = buildConstruction(cons);
    c.objects.get('O').spec = { labelAt: cons.originLabelAt || 'sw' };
    applyLayers(c, layers, layerOn);
    recipe = cons.steps;
    N = recipe.length;
    pointNow = null;
    fig.set(c);
    return true;
  }
  function waysHtml(compact) {
    const st = stages[wayStage];
    return `<div class="ways" role="group" aria-label="${esc(stageName(wayStage))}: ways to find the corners">
      ${compact ? '' : `<p class="way-intro">${esc(st.intro)}</p>`}
      ${st.ways.map((w) => `<button type="button" class="way${w.id === way ? ' on' : ''}" data-way="${esc(w.id)}" aria-pressed="${w.id === way}"><span class="way-label">${esc(w.label)}</span>${compact && w.id !== way ? '' : `<span class="way-sum">${esc(w.summary)}</span>`}</button>`).join('')}
    </div>`;
  }
  function chooseWay(id) { // choosing a way starts the stage again (the overview stays the overview)
    const was = step;
    if (!setWay(id)) return;
    step = null;
    if (was === null) showOverview(false); else goStep(0, { focus: false });
    panel.querySelector('.way.on')?.focus({ preventScroll: true });
  }
  const bindWays = () => panel.querySelectorAll('.way').forEach((b) => b.addEventListener('click', () => chooseWay(b.dataset.way)));
  const setHash = (h) => history.replaceState(null, '', location.pathname + location.search + h);

  function stopPlay() {
    playing.on = false;
    clearTimeout(playing.timer);
    const b = $('play');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = PLAY_LABEL; }
  }
  function schedule() {
    clearTimeout(playing.timer);
    playing.timer = setTimeout(() => {
      if (!playing.on) return;
      const a = document.activeElement;
      goStep(step + 1, { auto: true, focus: false });
      // focus stays where the reader put it (a switch, a zoom button); if the step rebuilt it, it goes to the player
      if (!a || a === document.body || !a.isConnected) ($('play') && playing.on ? $('play') : $('done') || $('next'))?.focus({ preventScroll: true });
    }, PLAY_MS);
  }
  function startPlay() {
    playing.on = true;
    if (step === null || step >= N) goStep(0, { auto: true }); else schedule();
    const b = $('play');
    if (b) { b.setAttribute('aria-pressed', 'true'); b.innerHTML = PAUSE_LABEL; b.focus({ preventScroll: true }); }
  }
  const togglePlay = () => (playing.on ? stopPlay() : startPlay());

  function showOverview(animate = false, { hash = true } = {}) {
    stopPlay();
    step = null;
    earlyAt = null;
    fig.show(N, false, animate);
    refit(animate);
    svg.setAttribute('aria-label', baseLabel);
    if (hash) setHash('#recipe');
    const golden = cuts.filter((ct) => (ct.ratio || 'Φ') === 'Φ').length;
    const groups = (data.groups || []).map((g) => ({ ...g, n: cuts.filter((ct) => ct.group === g.id).length })).filter((g) => g.n);
    panel.innerHTML = `
      <h3 id="recipe-title">${esc(data.construction.name)}</h3>
      <dl class="stats">
        <div><dt>Steps</dt><dd class="num">${N}</dd></div>
        ${stages ? `<div><dt>Ways to find the corners</dt><dd class="num">${stages[wayStage].ways.length}</dd></div>` : ''}
        ${cuts.length ? `<div><dt>Golden cuts</dt><dd class="num">${golden}</dd></div>` : ''}
        ${spirals.length ? `<div><dt>Spirals</dt><dd class="num">${spirals.length}</dd></div>` : ''}
        ${circlePairs.length ? `<div><dt>Circles about O</dt><dd class="num">${(data.circles || []).length}</dd></div>` : ''}
        ${groups.map((g) => `<div><dt>${esc(g.title)}</dt><dd class="num">${g.n}</dd></div>`).join('')}
        ${(data.construction.stats || []).map((st) => `<div><dt>${esc(st.label)}</dt><dd class="num">${esc(st.value)}</dd></div>`).join('')}
      </dl>
      <p class="step-text">${esc(cons.overview || '')}</p>
      ${stages ? `<p class="stage-name">${esc(stageName(wayStage))}</p>${waysHtml(false)}` : ''}
      <div class="step-nav"><button type="button" class="primary" id="start-steps">See steps to construct <span aria-hidden="true">→</span></button></div>
      ${cuts.length ? '<button type="button" class="link" id="to-cuts">Show the golden cuts</button>' : ''}
      ${spirals.length ? '<button type="button" class="link" id="to-spirals">Show the spirals</button>' : ''}
      ${circlePairs.length ? '<button type="button" class="link" id="to-circles">Compare the circles</button>' : ''}
      ${compare.length ? '<a class="link" href="#compare">See every row of the comparison</a>' : ''}`;
    $('start-steps').addEventListener('click', () => goStep(0));
    if (stages) bindWays();
    $('to-cuts')?.addEventListener('click', () => { showTab('cuts', { focus: true }); setHash('#cuts'); });
    $('to-spirals')?.addEventListener('click', () => { showTab('spirals', { focus: true }); setHash('#spirals'); });
    $('to-circles')?.addEventListener('click', () => { showTab('circles', { focus: true }); setHash('#circles'); });
    renderCompare();
    refreshInfo();
  }

  /**
   * After a step change, keep the steps and the Back / Next buttons on screen with the least scrolling.
   * Wide layout: the side column scrolls inside itself; if the steps scrolled out of its view, bring them back.
   * Narrow layout (figure sticky on top, steps under it): put the step heading just under the figure; the
   * buttons then stick to the bottom of the screen. The scroll is instant, in the same frame as the change.
   */
  function keepStepInView() {
    const side = document.querySelector('.side');
    const r = panel.getBoundingClientRect();
    if (matchMedia('(min-width: 821px)').matches) {
      const s = side.getBoundingClientRect();
      if (r.top < s.top || r.top > s.bottom - 200) side.scrollTop += document.querySelector('.tabs').getBoundingClientRect().top - s.top;
    } else {
      const under = document.querySelector('.stage').getBoundingClientRect().bottom + 4;
      if (r.top < under || r.top > innerHeight - 200) window.scrollBy({ top: r.top - under, behavior: 'instant' });
    }
  }
  function goStep(i, { auto = false, focus = true, hash = true } = {}) {
    if (!auto) stopPlay();
    i = Math.max(0, Math.min(i, N));
    if (tab !== 'recipe') showTab('recipe');
    if (i === step) return;
    const forward = step === null || i > step;
    step = i;
    pointNow = null;
    if (cutNow !== null) { cutNow = null; renderCuts(); }
    if (spiralNow !== null) { spiralNow = null; renderSpirals(); }
    if (circleNow !== null) { circleNow = null; renderCircles(); }
    const done = i === N;
    if (!done) earlyAt = null;
    const shown = done ? (earlyAt ?? N) : i + 1; // the steps on the figure now (fewer after a Complete at the choice)
    const atChoice = !done && !!cons.choice && i === cons.choice.after - 1;
    if (auto && atChoice) stopPlay(); // autoplay waits at the choice, for the reader to decide
    if (!done) showLayersFor(i); else layerNote = null;
    fig.show(shown, done && earlyAt === null, forward);
    refit(forward);
    if (hash) setHash(hashFor(i));
    const dots = recipe.slice(0, done ? shown : N).map((_, k) => `<button type="button" class="dot${k < i ? ' past' : ''}${k === i ? ' now' : ''}${stages && k > 0 && cons.stageOf[k] !== cons.stageOf[k - 1] ? ' stage-start' : ''}" data-step="${k}" aria-label="Step ${k + 1}"${k === i ? ' aria-current="step"' : ''}></button>`).join('')
      + `<button type="button" class="dot end${done ? ' now' : ''}" data-step="${N}" aria-label="Completed"${done ? ' aria-current="step"' : ''}></button>`;
    if (!done) {
      const k = stages ? cons.stageOf[i] : null; // the stage of this step, when the page has stages
      const where = stages ? `Stage ${k + 1}, step ${i - stageStart(k) + 1} of ${stageLen(k)}` : `Step ${i + 1} of ${N}`;
      svg.setAttribute('aria-label', `${where}: ${c.steps[i].caption}`);
      panel.innerHTML = `
        <h3 id="recipe-title">${esc(data.construction.name)}</h3>
        <p class="eyebrow">${esc(where)}</p>
        ${stages ? `<p class="stage-name">${esc(stages[k].name)}</p>` : ''}
        ${stages && k === wayStage ? waysHtml(true) : ''}
        ${layerNote ? `<p class="layer-note small">This step draws in ${layerNote.map((t) => `“${esc(t)}”`).join(' and ')}, which was switched off, so it is switched back on. The switch${layerNote.length > 1 ? 'es are' : ' is'} above the figure.</p>` : ''}
        <p class="step-text" aria-live="polite">${esc(c.steps[i].caption)}</p>
        ${atChoice ? `<div class="choice" role="group" aria-label="Complete here or keep going">
          <p class="choice-text">${esc(cons.choice.text)}</p>
          <button type="button" class="secondary" id="complete-early">Complete with ${cons.choice.after} turns</button>
        </div>` : ''}
        ${compareNow(i + 1)}
        <div class="dots">${dots}</div>
        <div class="step-nav">
          <button type="button" class="secondary" id="back" ${i === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> Back</button>
          <button type="button" class="primary" id="next">${i === N - 1 ? 'Complete' : atChoice ? 'Keep going' : 'Next'} <span aria-hidden="true">→</span></button>
          <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
        </div>
        <button type="button" class="link" id="exit">Show the finished figure</button>
        <p class="hint">Tip: use the ← → keys; P plays or pauses; Esc shows the finished figure.</p>`;
      $('next').addEventListener('click', () => goStep(i + 1));
      $('complete-early')?.addEventListener('click', () => { earlyAt = cons.choice.after; goStep(N); });
      $('back').addEventListener('click', () => goStep(i - 1));
      if (stages && k === wayStage) bindWays();
      $('exit').addEventListener('click', () => showOverview());
      $('play').addEventListener('click', togglePlay);
      if (playing.on) { const b = $('play'); b.setAttribute('aria-pressed', 'true'); b.innerHTML = PAUSE_LABEL; schedule(); if (focus) b.focus({ preventScroll: true }); }
      else if (focus) $('next').focus({ preventScroll: true });
    } else {
      stopPlay();
      svg.setAttribute('aria-label', `${baseLabel}: completed.`);
      panel.innerHTML = `
        <h3 id="recipe-title">${esc(data.construction.name)}</h3>
        <p class="completed" aria-live="polite"><span class="check" aria-hidden="true">✓</span> Completed</p>
        <p class="step-text">${esc((earlyAt !== null ? cons.choice.completed : cons.completed) || '')}</p>
        ${compareNow(shown)}
        <div class="dots">${dots}</div>
        <div class="step-nav">
          <button type="button" class="secondary" id="back"><span aria-hidden="true">←</span> Back</button>
          <button type="button" class="secondary" id="replay">Replay</button>
          <button type="button" class="primary" id="done">Done</button>
          <button type="button" class="secondary play" id="play" aria-pressed="false">${PLAY_LABEL}</button>
        </div>`;
      $('play').addEventListener('click', () => { step = null; startPlay(); });
      $('back').addEventListener('click', () => goStep(shown - 1));
      $('replay').addEventListener('click', () => { step = null; goStep(0); });
      $('done').addEventListener('click', () => showOverview());
      if (focus) $('done').focus({ preventScroll: true });
    }
    panel.querySelectorAll('.dots .dot').forEach((b) => b.addEventListener('click', () => goStep(Number(b.dataset.step))));
    panel.querySelectorAll('svg.cmp-chart').forEach((sv) => {
      const k = Number(sv.dataset.block);
      drawChart(sv, compare[k].block, compare[k].facts, { upTo: shown, current: shown, mini: true });
    });
    renderCompare();
    refreshInfo();
    if (focus && !auto) keepStepInView();
  }

  // ----- compare: the rows of the current step beside the player, every row in its own section -----
  // Steps count from 1 in the data ("step": 3 is the third step).
  function compareNow(s) {
    const html = compare.map(({ block, facts }, k) => {
      const f = facts.find((r) => r.step === s);
      if (!f) return '';
      return `${rowCard(block, f)}<svg class="cmp-chart mini" data-block="${k}" role="img" aria-label="${esc(block.title)}: the rows up to this step"></svg>`;
    }).join('');
    return html ? `<div class="cmp-now">${html}</div>` : '';
  }
  const compareBox = $('compare-body');
  function renderCompare() {
    if (!compare.length || !compareBox) return;
    const cur = step === null ? null : Math.min(step + 1, N);
    compareBox.innerHTML = compare.map(({ block }, k) => `
      <article class="cmp-block" id="compare-${esc(block.id)}">
        <h3>${esc(block.title)}</h3>
        ${block.intro ? `<p class="muted">${esc(block.intro)}</p>` : ''}
        <svg class="cmp-chart" data-block="${k}" role="img" aria-label="${esc(block.title)}: chart of the table below"></svg>
        ${tableHtml(block, compare[k].facts, cur)}
      </article>`).join('');
    compareBox.querySelectorAll('svg.cmp-chart').forEach((sv) => {
      const k = Number(sv.dataset.block);
      drawChart(sv, compare[k].block, compare[k].facts, { current: cur, onPick: openStep });
    });
    compareBox.querySelectorAll('.cmp-step').forEach((b) => b.addEventListener('click', () => openStep(Number(b.dataset.step))));
  }
  function openStep(s) { // renderCompare rebuilds the button that was clicked, so focus moves to the player
    goStep(s - 1);
    $('explorer').scrollIntoView({ block: 'start', behavior: scrollMotion() });
  }
  if (compare.length) {
    $('compare').hidden = false;
    $('nav-compare').hidden = false;
    let lastW = 0; let t = null; // the charts are drawn at their shown size: redraw when that changes
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (compareBox.clientWidth !== lastW) { lastW = compareBox.clientWidth; renderCompare(); } }, 150); });
  }

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'Escape') {
      if (step !== null && tab === 'recipe') { showOverview(); return; }
      if (cutNow !== null) { selectCut(null); return; }
      if (spiralNow !== null) { selectSpiral(null); return; }
      if (circleNow !== null) { selectCircle(null); return; }
      if (pointNow) { pointNow = null; drawMarks(); refreshInfo(); }
      return;
    }
    if (step === null || tab !== 'recipe' || e.altKey || e.ctrlKey || e.metaKey) return; // Alt+← is the browser's Back
    if (e.key === 'ArrowRight') { e.preventDefault(); goStep(step + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goStep(step - 1); }
    if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) { // P works with focus on Next or a dot too, as the hint says
      e.preventDefault();
      if (step >= N) step = null;
      togglePlay();
    }
  });

  // ----- golden cuts: pick a row, see the cut on the figure and the ratio worked out -----
  const cutsBox = $('cuts-body');
  const facts = data.cuts.map((ct) => cutFacts(data, pts, ct));
  const exactOf = (s) => (s.exact ? `${esc(s.exact)} ≈ ${dec(s.value)}` : `≈ ${dec(s.value)}`);
  function cutDetail(k) {
    const ct = data.cuts[k];
    const f = facts[k];
    const gap = f.gap === 0 ? '0' : fmtSci(f.gap, 2);
    const arcs = f.kind === 'chords'
      ? `<dt>Arcs</dt><dd class="num">arc ${esc(f.long.name)} = ${dec(f.arcLong, 2)}°, arc ${esc(f.short.name)} = ${dec(f.arcShort, 2)}°, ratio ${dec(f.arcLong / f.arcShort, 3)}: not golden.</dd>` : '';
    return `
      <h3 id="cut-title">${esc(ct.id)}</h3>
      <p class="cut-statement num">${esc(f.long.name)} ÷ ${esc(f.short.name)} = ${esc(f.target)}</p>
      <dl class="cut-facts">
        <dt>Where</dt><dd>${f.kind === 'chords' ? `${esc(ct.at)} on the circle, between ${esc(ct.from)} and ${esc(ct.to)}` : `${esc(ct.at)} cuts ${esc(f.whole.name)}`}.</dd>
        <dt>Long</dt><dd class="num">${esc(f.long.name)} = ${exactOf(f.long)}</dd>
        <dt>Short</dt><dd class="num">${esc(f.short.name)} = ${exactOf(f.short)}</dd>
        ${f.kind === 'chords' ? '' : `<dt>Whole</dt><dd class="num">${esc(f.whole.name)} = ${exactOf(f.whole)}</dd>`}
        ${arcs}
        <dt>Exactly</dt><dd class="num">${esc(ct.work)}</dd>
        <dt>Computed</dt><dd class="num">${esc(f.long.name)} ÷ ${esc(f.short.name)} = ${dec12(f.ratio)}<br>${esc(f.target)} = ${dec12(f.targetValue)}<br><span class="muted">gap ${gap}, computer rounding</span></dd>
        ${ct.was ? `<dt>Source row</dt><dd>${esc(ct.was)} <span class="muted">(goldennumber.net letters)</span></dd>` : ''}
      </dl>
      ${ct.note ? `<p class="cut-note">${esc(ct.note)}</p>` : ''}`;
  }
  function renderCuts() {
    const rows = (g) => data.cuts.map((ct, k) => (ct.group !== g.id ? '' : `
      <li><button type="button" class="cut-row" data-cut="${k}" aria-pressed="${k === cutNow}">
        <span class="cut-name">${esc(ct.id)}</span><span class="cut-eq num">${esc(facts[k].long.name)} ÷ ${esc(facts[k].short.name)} = ${esc(facts[k].target)}</span>
      </button></li>`)).join('');
    cutsBox.innerHTML = `
      <div id="cut-detail" class="cut-detail" aria-live="polite">${cutNow === null
        ? '<p class="muted">Pick a row. Its segment and cut point light up on the figure (long part solid, short part dashed), with the exact lengths and the ratio worked out here.</p>'
        : cutDetail(cutNow)}</div>
      ${cutNow === null ? '' : '<button type="button" class="link" id="cut-clear">Clear the highlight</button>'}
      ${data.groups.map((g) => `
        <h3 class="cut-group">${esc(g.title)}</h3>
        ${g.intro ? `<p class="cut-group-intro muted small">${esc(g.intro)}</p>` : ''}
        <ul class="cut-list">${rows(g)}</ul>`).join('')}`;
    cutsBox.querySelectorAll('.cut-row').forEach((b) => b.addEventListener('click', () => selectCut(Number(b.dataset.cut))));
    $('cut-clear')?.addEventListener('click', () => selectCut(null));
  }
  function showLit() { // keep the figure in view after a row is picked
    const r = svg.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) svg.scrollIntoView({ block: 'nearest', behavior: scrollMotion() });
  }
  function selectCut(k, { hash = true } = {}) {
    k = k === cutNow ? null : k;
    const hadFocus = cutsBox.contains(document.activeElement); // renderCuts rebuilds the focused row
    if (k !== null && step !== null) showOverview(false, { hash: false }); // cuts are shown on the finished figure
    if (k !== null && spiralNow !== null) { spiralNow = null; renderSpirals(); }
    if (k !== null && circleNow !== null) { circleNow = null; renderCircles(); }
    cutNow = k;
    pointNow = null;
    showTab('cuts');
    if (hash) setHash(k === null ? '#cuts' : `#cut-${slug(data.cuts[k].id)}`);
    drawMarks(); refreshInfo(); renderCuts();
    if (k !== null) {
      showLit();
      cutsBox.querySelector(`.cut-row[data-cut="${k}"]`)?.focus({ preventScroll: true });
    } else if (hadFocus) tabEls.cuts.focus({ preventScroll: true });
  }
  renderCuts();
  tabEls.cuts.hidden = !cuts.length; // a page with no golden cuts (the spiral page) has no cuts tab
  if (tabEls.spirals) tabEls.spirals.hidden = !spirals.length;
  if (tabEls.circles) tabEls.circles.hidden = !circlePairs.length;
  if (TABS.length === 1) tabEls.recipe.closest('.tabs').classList.add('single');

  // ----- spirals: pick one, see it drawn over the finished figure, with its arcs worked out -----
  const spiralsBox = $('spirals-body');
  const ptText = (p) => (p.name || `(${p.exact.join(', ')})`);
  function spiralDetail(k) {
    const sp = spirals[k];
    const f = spiralFacts(data, pts, sp);
    const grows = f.growth > 1;
    const eye = f.eye.name === 'O' ? 'O, the center' : `(${esc(f.eye.exact.join(', '))}) ≈ (${dec(f.eye.x)}, ${dec(f.eye.y)})`;
    const rows = f.arcs.map((a) => `<li><span class="num">${esc(ptText(a.from))} → ${esc(ptText(a.to))}</span>, about
      ${a.center.name ? `<strong>${esc(a.center.name)}</strong>` : `<span class="num">(${esc(a.center.exact.join(', '))})</span>`},
      radius <span class="num">${a.radiusText ? `${esc(a.radiusText)} ≈ ` : '≈ '}${dec(a.r)}</span></li>`).join('');
    const g = `${esc(String(sp.growth ?? 'φ'))} ≈ ${dec(f.growth, 3)}`; // the data's exact factor (φ, Φ, φ², …) and its value
    return `
      <h3 id="spiral-title">${esc(sp.title)}</h3>
      <p class="cut-statement num">${esc(sp.path || '')}</p>
      <p class="spiral-text">${esc(sp.text || '')}</p>
      <dl class="cut-facts">
        <dt>Turn</dt><dd>each arc ${esc(String(sp.turn))}° clockwise</dd>
        <dt>${grows ? 'Grows' : 'Shrinks'}</dt><dd>each radius ${g} times the last, and each point ${g} times as far from the eye as the one before</dd>
        <dt>Eye</dt><dd class="num">${eye}</dd>
        <dt>Pitch</dt><dd>the true spiral through these points crosses every circle about the eye at ${dec(pitchOf(f.turn, f.growth), 2)}°</dd>
        ${f.rotate.length > 1 ? `<dt>Copies</dt><dd>turned ${f.rotate.slice(1).map((d) => `${d}°`).join(', ')} about O</dd>` : ''}
      </dl>
      <h4 class="cut-group">Arcs, in drawing order</h4>
      <ol class="spiral-arcs">${rows}</ol>
      <button type="button" class="hero-replay spiral-replay" id="spiral-replay">↻ Replay</button>`;
  }
  function renderSpirals() {
    if (!spiralsBox || !spirals.length) return;
    const rows = (g) => spirals.map((sp, k) => (sp.group !== g.id ? '' : `
      <li><button type="button" class="cut-row" data-spiral="${k}" aria-pressed="${k === spiralNow}">
        <span class="cut-name">${esc(sp.title)}</span><span class="cut-eq num">${esc(sp.path || '')}</span>
      </button></li>`)).join('');
    spiralsBox.innerHTML = `
      <label class="switch spiral-log-switch"><input type="checkbox" id="spiral-log"${spiralLog ? ' checked' : ''}> True logarithmic spiral too (dashed)</label>
      <div id="spiral-detail" class="cut-detail" aria-live="polite">${spiralNow === null
        ? '<p class="muted">Pick a spiral. It is drawn over the finished figure, clockwise, arc by arc, with its centers and radii worked out here.</p>'
        : spiralDetail(spiralNow)}</div>
      ${spiralNow === null ? '' : '<button type="button" class="link" id="spiral-clear">Clear the spiral</button>'}
      ${(data.spiralGroups || []).map((g) => `
        <h3 class="cut-group">${esc(g.title)}</h3>
        ${g.intro ? `<p class="cut-group-intro muted small">${esc(g.intro)}</p>` : ''}
        <ul class="cut-list">${rows(g)}</ul>`).join('')}`;
    spiralsBox.querySelectorAll('.cut-row').forEach((b) => b.addEventListener('click', () => selectSpiral(Number(b.dataset.spiral))));
    $('spiral-clear')?.addEventListener('click', () => selectSpiral(null));
    $('spiral-log').addEventListener('change', (e) => { spiralLog = e.target.checked; drawMarks(); });
    const replay = $('spiral-replay');
    if (replay) {
      replay.hidden = matchMedia('(prefers-reduced-motion: reduce)').matches;
      replay.addEventListener('click', () => { spiralPlay = true; drawMarks(); });
    }
  }
  function selectSpiral(k, { hash = true } = {}) {
    k = k === spiralNow ? null : k;
    const hadFocus = spiralsBox.contains(document.activeElement);
    if (k !== null && step !== null) showOverview(false, { hash: false }); // spirals are drawn over the finished figure
    if (k !== null && cutNow !== null) { cutNow = null; renderCuts(); }
    if (k !== null && circleNow !== null) { circleNow = null; renderCircles(); }
    spiralNow = k;
    spiralPlay = k !== null;
    pointNow = null;
    showTab('spirals');
    if (hash) setHash(tabHash('spirals'));
    drawMarks(); refreshInfo(); renderSpirals();
    if (k !== null) {
      showLit();
      spiralsBox.querySelector(`.cut-row[data-spiral="${k}"]`)?.focus({ preventScroll: true });
    } else if (hadFocus) tabEls.spirals.focus({ preventScroll: true });
  }
  renderSpirals();

  // ----- circles about O: pick a pair, see both circles lit on the finished figure, with the ratio worked out -----
  const circlesBox = $('circles-body');
  function circleDetail(k) {
    const pr = circlePairs[k];
    const f = circlePairFacts(circleFacts(data, pts), pr);
    const about = (ci) => `${esc(ci.label)}; radius <span class="num">${esc(ci.radius)} ≈ ${dec(ci.r)}</span>`;
    return `
      <h3 id="circle-title">${esc(cap(f.outer.name))} ÷ ${esc(f.inner.name)}</h3>
      <p class="cut-statement num">${esc(f.outer.radius)} ÷ ${esc(f.inner.radius)} = ${esc(f.ratioText)} <span class="circle-badge${f.golden ? ' golden' : ''}">${f.golden ? 'golden' : 'not golden'}</span></p>
      <dl class="cut-facts">
        <dt>Outer</dt><dd><strong>${esc(f.outer.name)}</strong> (solid), ${about(f.outer)}</dd>
        <dt>Inner</dt><dd><strong>${esc(f.inner.name)}</strong> (dashed), ${about(f.inner)}</dd>
        <dt>Exactly</dt><dd class="num">${esc(pr.work)}</dd>
        <dt>Computed</dt><dd class="num">${esc(f.outer.name)} ÷ ${esc(f.inner.name)} = ${dec12(f.value)}<br>${esc(f.ratioText)} = ${dec12(f.claimed)}</dd>
      </dl>
      ${pr.note ? `<p class="cut-note">${esc(pr.note)}</p>` : ''}`;
  }
  function renderCircles() {
    if (!circlesBox || !circlePairs.length) return;
    const cf = circleFacts(data, pts);
    const rows = (g) => circlePairs.map((pr, k) => {
      if (pr.group !== g.id) return '';
      const f = circlePairFacts(cf, pr);
      return `
      <li><button type="button" class="cut-row" data-circle="${k}" aria-pressed="${k === circleNow}">
        <span class="cut-name">${esc(cap(f.outer.name))} ÷ ${esc(f.inner.name)}</span><span class="cut-eq num">${esc(f.outer.radius)} ÷ ${esc(f.inner.radius)} = ${esc(f.ratioText)}</span>
      </button></li>`;
    }).join('');
    circlesBox.innerHTML = `
      <div id="circle-detail" class="cut-detail" aria-live="polite">${circleNow === null
        ? '<p class="muted">Pick a pair. Both circles light up on the finished figure (the outer one solid, the inner one dashed), each with its radius from O, and the ratio of the radii is worked out here.</p>'
        : circleDetail(circleNow)}</div>
      ${circleNow === null ? '' : '<button type="button" class="link" id="circle-clear">Clear the circles</button>'}
      ${(data.circleGroups || []).map((g) => `
        <h3 class="cut-group">${esc(g.title)}</h3>
        ${g.intro ? `<p class="cut-group-intro muted small">${esc(g.intro)}</p>` : ''}
        <ul class="cut-list">${rows(g)}</ul>`).join('')}`;
    circlesBox.querySelectorAll('.cut-row').forEach((b) => b.addEventListener('click', () => selectCircle(Number(b.dataset.circle))));
    $('circle-clear')?.addEventListener('click', () => selectCircle(null));
  }
  function selectCircle(k, { hash = true } = {}) {
    k = k === circleNow ? null : k;
    const hadFocus = circlesBox.contains(document.activeElement);
    if (k !== null && step !== null) showOverview(false, { hash: false }); // the circles are lit on the finished figure
    if (k !== null && cutNow !== null) { cutNow = null; renderCuts(); }
    if (k !== null && spiralNow !== null) { spiralNow = null; renderSpirals(); }
    circleNow = k;
    pointNow = null;
    showTab('circles');
    if (hash) setHash(tabHash('circles'));
    drawMarks(); refreshInfo(); renderCircles();
    if (k !== null) {
      showLit();
      circlesBox.querySelector(`.cut-row[data-circle="${k}"]`)?.focus({ preventScroll: true });
    } else if (hadFocus) tabEls.circles.focus({ preventScroll: true });
  }
  renderCircles();

  // Points table: a row lights its point on the finished figure.
  $('points-body').addEventListener('click', (e) => {
    const row = e.target.closest('tr[data-point]');
    if (!row) return;
    const id = row.dataset.point;
    const drawn = (w) => w.steps.some((st) => st.draw.some((it) => it.point === id));
    if (pts.get(id)?.helper && stages) { // a stage's working point: show it at the end of the stage that draws it
      const ways = stages[wayStage].ways;
      const w = ways.find((x) => x.id === way && drawn(x)) || ways.find(drawn);
      if (w) { const moved = setWay(w.id); if (moved) step = null; goStep(cons.helperEnd - 1, { focus: false }); }
    } else if (step !== null) showOverview(false);
    pointNow = id; drawMarks(); refreshInfo();
    $('explorer').scrollIntoView({ block: 'start', behavior: scrollMotion() });
  });

  // #recipe-4 is step 4; #recipe-done is Completed; #recipe the finished figure; #cuts the cuts tab;
  // #cut-f-on-ej lights one cut; #spirals the spirals tab; #spiral-golden-in draws one spiral;
  // #circles the circles tab; #circle-ring-l-to-ring-v lights one pair of circles.
  function fromHash(initial) {
    const m = /^#cut-([a-z0-9-]+)$/.exec(location.hash.toLowerCase());
    if (m) {
      const k = data.cuts.findIndex((ct) => slug(ct.id) === m[1]);
      if (k >= 0) { if (k !== cutNow) selectCut(k, { hash: false }); $('explorer').scrollIntoView({ block: 'start' }); return; }
    }
    if (location.hash === '#cuts') { showTab('cuts'); if (!initial) $('explorer').scrollIntoView({ block: 'start' }); return; }
    const sm = /^#spiral-([a-z0-9-]+)$/.exec(location.hash.toLowerCase());
    if (sm) {
      const k = spirals.findIndex((sp) => slug(sp.id) === sm[1]);
      if (k >= 0) { if (k !== spiralNow) selectSpiral(k, { hash: false }); $('explorer').scrollIntoView({ block: 'start' }); return; }
    }
    const cm = /^#circle-([a-z0-9-]+)$/.exec(location.hash.toLowerCase());
    if (cm) {
      const k = circlePairs.findIndex((pr) => slug(pr.id) === cm[1]);
      if (k >= 0) { if (k !== circleNow) selectCircle(k, { hash: false }); $('explorer').scrollIntoView({ block: 'start' }); return; }
    }
    if (location.hash === '#circles' && circlePairs.length) { showTab('circles'); if (!initial) $('explorer').scrollIntoView({ block: 'start' }); return; }
    if (location.hash === '#spirals' && spirals.length) { showTab('spirals'); if (!initial) $('explorer').scrollIntoView({ block: 'start' }); return; }
    const r = /^#recipe-(\d+|done)(?:-([a-z0-9]+))?$/.exec(location.hash);
    if (r) {
      if (r[2]) setWay(r[2]);
      const i = r[1] === 'done' ? N : Number(r[1]) - 1;
      if (i >= 0 && i <= N) { goStep(i, { focus: false, hash: false }); if (!initial) panel.scrollIntoView({ block: 'nearest' }); return; }
    }
    if (!initial && location.hash === '#recipe') { showTab('recipe'); if (step !== null) showOverview(false, { hash: false }); }
  }
  window.addEventListener('hashchange', () => fromHash(false));
  showOverview(false, { hash: false });
  fromHash(true);
  void segment; void TARGETS;
}

main().catch((err) => {
  console.error(err);
  fail(`This page could not load its figure: ${err.message}`);
});
