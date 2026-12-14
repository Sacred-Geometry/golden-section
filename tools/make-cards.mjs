#!/usr/bin/env node
// Draws the share cards (og-image.png) from the pages themselves: the hub's logo, and each page's title drawing
// (the finished figure as js/thumb.js draws it for the hub, with its layers as the title drawing has them), with
// the words from data/pages.json (`card` for the hub; each page's `title` and `card.line`). No byline.
// The cards are 1200 × 630 laid out and saved at twice that, 2400 × 1260, for sharp previews.
//
//   node tools/make-cards.mjs            every card
//   node tools/make-cards.mjs pentagon   one page ("hub" for the hub)
//
// Needs Playwright and Chromium (as tools/smoke-steps.mjs). After a card changes, raise the ?v= on its
// og:image and twitter:image so the sites that cached the old card fetch the new one.

import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const hub = JSON.parse(await readFile(join(root, 'data/pages.json'), 'utf8'));
const only = process.argv[2];
const hubIndex = await readFile(join(root, 'index.html'), 'utf8');
const logo = /<svg class="hub-logo"[\s\S]*?<\/svg>/.exec(hubIndex)[0];

const STYLE = `
  html, body { margin: 0; background: var(--bg) !important; }
  body { width: 1200px; height: 630px; overflow: hidden; background: var(--bg); color: var(--ink); }
  .og { display: grid; grid-template-columns: 600px 1fr; align-items: center; height: 630px; padding: 0 70px; box-sizing: border-box; gap: 30px; }
  .og.hub { grid-template-columns: 420px 1fr; gap: 70px; padding: 0 80px 0 90px; }
  .og p.eyebrow { font: 600 21px/1 var(--sans); letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold-strong); margin: 0 0 18px; }
  .og.hub p.eyebrow { font: 26px/1 var(--serif); letter-spacing: 0; text-transform: none; color: var(--gold); }
  h1 { font: 400 66px/1.06 var(--serif); letter-spacing: -0.01em; margin: 0 0 34px; }
  .hub h1 { font-weight: 700; font-size: 64px; }
  p.line { font: 26px/1.45 var(--serif); color: var(--ink-soft); margin: 0; }
  .fig { width: 100%; height: 560px; display: block; }
  .hub .fig { height: 340px; }
  .hub-logo .logo-circle, .hub-logo .logo-tri { animation: none !important; stroke-dasharray: none !important; stroke-dashoffset: 0 !important; }
  .hub-logo .logo-mid, .hub-logo .logo-dot { animation: none !important; opacity: 1 !important; }
  .thumb-shape { animation: none !important; stroke-dasharray: none; stroke-dashoffset: 0 !important; }
  .thumb-shape.style-arcchord { stroke-dasharray: 7 5 !important; }
  .thumb-points * { animation: none !important; opacity: 1 !important; }`;

function cardHtml(kind, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/golden-section.css">
    <style>${STYLE}</style></head><body>${body}
    ${kind === 'page' ? `<script type="module">
      import { buildConstruction } from '/js/geometry.js';
      import { applyLayers, stagedConstruction, setHelpersHidden, thumbOf } from '/js/figure-data.js';
      import { drawThumb } from '/js/thumb.js';
      const data = await (await fetch(document.body.dataset.figure)).json();
      const c = buildConstruction(thumbOf(stagedConstruction(data.construction)));
      const titleOff = Object.fromEntries((data.layers || []).filter((l) => l.title === false).map((l) => [l.id, false]));
      applyLayers(c, data.layers, titleOff);
      setHelpersHidden(c, true);
      drawThumb(document.querySelector('.fig'), c, { pad: 0.04, clockwise: data.construction.arcsClockwise !== false });
      document.body.dataset.ready = '1';
    </script>` : '<script>document.body.dataset.ready = "1";</script>'}</body></html>`;
}

const jobs = [];
if (!only || only === 'hub') {
  const k = hub.card;
  jobs.push({ out: 'og-image.png', html: cardHtml('hub', `<div class="og hub">
    <div class="fig">${logo.replace('class="hub-logo"', 'class="hub-logo fig"')}</div>
    <div><p class="eyebrow">${esc(k.eyebrow)}</p><h1>${esc(k.title)}</h1><p class="line">${esc(k.line)}</p></div></div>`) });
}
for (const p of hub.pages) {
  if (only && only !== p.id) continue;
  if (p.standalone) continue; // its share card is made by hand
  jobs.push({ out: `${p.path}og-image.png`, figure: `/${p.path}figure.json`, html: cardHtml('page', `<div class="og">
    <div><p class="eyebrow">Golden Section</p><h1>${esc(p.title)}</h1><p class="line">${esc(p.card?.line || p.summary)}</p></div>
    <svg class="fig" role="img"></svg></div>`) });
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const job of jobs) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error(`${job.out}: ${e.message}`));
  await page.route('https://site.test/**', async (r) => {
    const u = new URL(r.request().url()).pathname;
    if (u === '/card.html') return r.fulfill({ body: job.html.replace('<body>', `<body data-figure="${job.figure || ''}">`), contentType: 'text/html' });
    const f = join(root, u);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ body: await readFile(f), contentType: TYPES[extname(f)] || 'application/octet-stream' });
  });
  await page.goto('https://site.test/card.html');
  await page.waitForSelector('body[data-ready="1"]');
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  await writeFile(join(root, job.out), png);
  console.log(`${job.out}  2400 × 1260, ${Math.round(png.length / 1024)} KB`);
  await page.close();
}
await browser.close();
