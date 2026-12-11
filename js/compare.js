// The `compare` blocks of a figure.json: a table and a small chart per block, worked out from the exact
// values in the data (js/figure-data.js `compareFacts`). Used by js/figure-page.js beside the step player
// (the rows up to the current step) and in the "How close, turn by turn" section (every row).

import { minus } from './geometry.js';

const NS = 'http://www.w3.org/2000/svg';
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

/** A decimal for the tables: 6 places, or 4 significant figures with a power of ten once it gets small. */
export function decimal(v, places = 6) {
  if (v === 0) return '0';
  if (Math.abs(v) >= 1e-3) return minus(String(Number(v.toFixed(places))));
  const [m, e] = v.toExponential(3).split('e');
  return minus(`${m} × 10${String(Number(e)).split('').map((c) => SUP[c]).join('')}`);
}

/** "over Φ" / "under Φ" (or the block's own words), with a class for the badge colour. */
export const sideWord = (block, f) => (f.side === 'over' ? block.over || 'over' : f.side === 'under' ? block.under || 'under' : 'on target');

/** One row as a short card for the step panel. */
export function rowCard(block, f) {
  const h = block.heads || {};
  const main = h.label === '' ? `${h.value || 'value'} ${f.valueText}` : `${f.label} = ${decimal(f.value)}`;
  return `
    <div class="cmp-card">
      <p class="cmp-card-title">${esc(block.title)}</p>
      <p class="cmp-card-main num">${esc(main)} <span class="cmp-badge cmp-${f.side}">${esc(sideWord(block, f))}</span></p>
      <p class="cmp-card-gap num">${h.target ? `${esc(h.target)} ` : ''}${esc(f.targetText)} ≈ ${decimal(f.target)}<br>${esc(h.gap || 'gap')} = ${esc(f.gapText)} ≈ ${decimal(f.gap)}</p>
    </div>`;
}

/**
 * Draw a block's chart into `svg`. chart "value" plots each value against the block's one target (a level
 * line); chart "gap" plots value − target around a zero line. Options: upTo (only rows whose step is at most
 * this, for the step panel), current (the step to ring), mini (smaller text and fewer labels), onPick(step).
 */
export function drawChart(svg, block, facts, { upTo = Infinity, current = null, mini = false, onPick = null } = {}) {
  svg.replaceChildren();
  // Drawn at the size it is shown (300 to 640 px wide), so the text stays readable on a phone.
  const W = Math.round(Math.min(640, Math.max(300, svg.getBoundingClientRect().width || (mini ? 320 : 640))));
  const H = mini ? 132 : Math.round(Math.min(230, Math.max(170, W * 0.36)));
  const m = mini ? { l: 40, r: 64, t: 12, b: 22 } : { l: 64, r: 84, t: 18, b: 34 }; // the right margin holds the over / under names
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const rows = mini ? facts.filter((f) => f.step !== undefined) : facts;
  const shown = rows.filter((f) => f.step === undefined || f.step <= upTo);
  const isGap = block.chart === 'gap';
  const yOf = (f) => (isGap ? f.gap : f.value);
  const level = isGap ? 0 : rows[0]?.target ?? 0;
  const ys = rows.map(yOf);
  let lo; let hi;
  if (isGap) { const a = Math.max(...ys.map(Math.abs)); lo = -a; hi = a; } else { lo = Math.min(level, ...ys); hi = Math.max(level, ...ys); }
  const pad = (hi - lo) * 0.08 || 1;
  lo -= pad; hi += pad;
  const n = rows.length;
  const x0 = m.l + 14; // room between the tick labels and the first dot
  const X = (k) => x0 + (n === 1 ? 0.5 : k / (n - 1)) * (W - x0 - m.r);
  const Y = (v) => m.t + ((hi - v) / (hi - lo)) * (H - m.t - m.b);

  // Level line: the target (or zero gap), with the two sides named.
  const gAxis = el('g', { class: 'cmp-axis' }, svg);
  el('line', { x1: m.l, x2: W - 2, y1: Y(level), y2: Y(level), class: 'cmp-level' }, gAxis);
  const levelText = isGap ? '0' : `${block.target} ≈ ${decimal(level, 3)}`;
  el('text', { x: m.l - 6, y: Y(level) + 4, class: 'cmp-tick cmp-level-label', 'text-anchor': 'end' }, gAxis).textContent = levelText.length > 8 && mini ? block.target : levelText;
  if (!mini || !isGap) {
    for (const v of isGap ? [hi - pad, lo + pad] : [Math.min(...ys), Math.max(...ys)]) {
      if (Math.abs(Y(v) - Y(level)) < 14) continue;
      el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'cmp-grid' }, gAxis);
      el('text', { x: m.l - 6, y: Y(v) + 4, class: 'cmp-tick', 'text-anchor': 'end' }, gAxis).textContent = decimal(v, 3);
    }
  }
  el('text', { x: W - 2, y: Y(level) - 6, class: 'cmp-side', 'text-anchor': 'end' }, gAxis).textContent = `▲ ${block.over || 'over'}`;
  el('text', { x: W - 2, y: Y(level) + 15, class: 'cmp-side', 'text-anchor': 'end' }, gAxis).textContent = `▼ ${block.under || 'under'}`;
  // Row numbers along the bottom (every other one when crowded).
  const every = Math.max(1, Math.ceil(24 / ((W - m.l - 14 - m.r) / Math.max(n - 1, 1))));
  rows.forEach((f, k) => {
    if (k % every) return;
    el('text', { x: X(k), y: H - m.b + (mini ? 15 : 18), class: 'cmp-tick', 'text-anchor': 'middle' }, gAxis).textContent = f.n;
  });
  if (!mini && block.heads?.n) el('text', { x: m.l - 6, y: H - m.b + 18, class: 'cmp-tick', 'text-anchor': 'end' }, gAxis).textContent = block.heads.n;

  // The zig-zag: a thin line through the rows so far, a dot per row, the current one ringed.
  const pts = shown.map((f) => [X(rows.indexOf(f)), Y(yOf(f))]);
  if (pts.length > 1) el('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: 'cmp-line' }, svg);
  const gDots = el('g', { class: 'cmp-dots' }, svg);
  shown.forEach((f, k) => {
    const [x, y] = pts[k];
    const g = el('g', { class: `cmp-dot cmp-${f.side}${f.step !== undefined && f.step === current ? ' is-now' : ''}${onPick && f.step !== undefined ? ' pickable' : ''}` }, gDots);
    el('title', {}, g).textContent = `${block.heads?.n || 'n'} ${f.n}: ${block.heads?.label === '' ? f.valueText : `${f.label} = ${decimal(f.value)}`}, ${sideWord(block, f)} ${f.targetText} ≈ ${decimal(f.target)} by ${decimal(Math.abs(f.gap))}`;
    if (f.step !== undefined && f.step === current) el('circle', { cx: x, cy: y, r: mini ? 8 : 9, class: 'cmp-ring' }, g);
    el('circle', { cx: x, cy: y, r: mini ? 4 : 4.5, class: 'cmp-mark' }, g);
    el('circle', { cx: x, cy: y, r: 12, class: 'cmp-hit' }, g);
    if (onPick && f.step !== undefined) g.addEventListener('click', () => onPick(f.step));
  });
}

/** The full table of a block; rows with a step are buttons that open it. */
export function tableHtml(block, facts, current = null) {
  const h = block.heads || {};
  const varies = new Set(facts.map((f) => f.targetText)).size > 1;
  return `
    <div class="cmp-table-wrap">
      <table class="cmp-table">
        <thead><tr>
          <th scope="col">${esc(h.n || 'n')}</th>
          ${h.label === '' ? '' : `<th scope="col">${esc(h.label || 'row')}</th>`}
          <th scope="col">${esc(h.value || 'value')}</th>
          ${varies ? `<th scope="col">${esc(h.target || 'target')}</th>` : ''}
          <th scope="col">${esc(h.gap || 'gap')}, exact</th>
          <th scope="col" class="r"><span class="sr-only">${esc(h.gap || 'gap')}, </span>decimal</th>
          <th scope="col"><span class="sr-only">side</span></th>
        </tr></thead>
        <tbody>${facts.map((f) => `
          <tr class="${f.step !== undefined && f.step === current ? 'is-now' : ''}${f.step === undefined ? ' beyond' : ''}">
            <th scope="row">${f.step !== undefined ? `<button type="button" class="cmp-step" data-step="${f.step}" aria-label="Show step ${f.step} on the figure">${esc(f.n)}</button>` : esc(f.n)}</th>
            ${h.label === '' ? '' : `<td class="num">${esc(f.label)}</td>`}
            <td class="num">${h.label === '' ? esc(f.valueText) : decimal(f.value)}</td>
            ${varies ? `<td class="num">${esc(f.targetText)}<span class="approx"> ≈ ${decimal(f.target)}</span></td>` : ''}
            <td class="num">${esc(f.gapText)}</td>
            <td class="num r">${decimal(f.gap)}</td>
            <td><span class="cmp-badge cmp-${f.side}"><span class="word">${esc(sideWord(block, f))}</span></span></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}
