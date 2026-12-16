// The Golden Section hub: one card per page in data/pages.json, each with a drawing of its finished
// figure built from the page's own figure.json, then the sibling pages. Adding a page is a data change only.

import { buildConstruction } from './geometry.js';
import { applyLayers, stagedConstruction, setHelpersHidden, thumbOf } from './figure-data.js';
import { initCalipers } from './calipers.js';
import { drawThumb } from './thumb.js';
import { initReplay } from './replay.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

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

async function main() {
  const res = await fetch('data/pages.json');
  if (!res.ok) throw new Error(`Could not load data/pages.json (${res.status}).`);
  const hub = await res.json();
  const live = hub.pages.filter((p) => p.status === 'live');
  const list = $('page-cards');
  list.innerHTML = live.map((p) => `
    <li class="page-card" data-page="${esc(p.id)}">
      ${p.standalone && p.card?.image
        ? `<img class="card-figure" src="${esc(p.card.image)}" alt="${esc(p.card.alt || p.title)}" width="800" height="600" loading="lazy">`
        : `<svg class="card-figure" role="img" aria-label="The finished figure of ${esc(p.title)}"></svg>`}
      <div class="card-body">
        <h3><a href="${esc(p.path)}">${esc(p.title)}</a></h3>
        <p>${esc(p.summary)}</p>
        <p class="card-meta" data-meta>${esc(p.source || '')}</p>
      </div>
    </li>`).join('');
  // Each card's drawing comes from the page's own data. The card shows no counts (steps, cuts), so a new construction never makes them drift.
  await Promise.all(live.filter((p) => !p.standalone).map(async (p) => { // a standalone page (its own script, no figure.json) shows its card image
    const card = list.querySelector(`[data-page="${CSS.escape(p.id)}"]`);
    try {
      const r = await fetch(`${p.path}figure.json`);
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      const full = stagedConstruction(data.construction); // a staged page: its first way
      const c = buildConstruction(thumbOf(full)); // the card's drawing (a page with thumbSteps: its first steps)
      const titleOff = Object.fromEntries((data.layers || []).filter((l) => l.title === false).map((l) => [l.id, false]));
      applyLayers(c, data.layers, titleOff); // layers that start off, or say "title": false, stay out of the card drawing
      setHelpersHidden(c, true); // a stage's working marks stay out of the finished figure
      drawThumb(card.querySelector('svg'), c, { pad: 0.05, clockwise: data.construction.arcsClockwise !== false });
    } catch {
      const svg = card.querySelector('svg'); // the link still works without the drawing
      svg.replaceChildren(); svg.removeAttribute('role'); svg.removeAttribute('aria-label'); svg.setAttribute('aria-hidden', 'true');
    }
  }));

  $('sister-cards').innerHTML = (hub.sisters || []).map((s) => `
    <li class="page-card">
      ${s.image ? `<img class="card-figure" src="${esc(s.image)}" alt="${esc(s.alt || s.title)}" width="800" height="600" loading="lazy">` : ''}
      <div class="card-body">
        <span class="card-tag">Sibling page ↗</span>
        <h3><a href="${esc(s.url)}">${esc(s.title)}</a></h3>
        <p>${esc(s.summary)}</p>
      </div>
    </li>`).join('');
  outward();
  void NS;
}

main().catch((err) => {
  console.error(err);
  const box = $('data-errors');
  box.hidden = false;
  box.textContent = `The list of constructions could not load: ${err.message}`;
});
