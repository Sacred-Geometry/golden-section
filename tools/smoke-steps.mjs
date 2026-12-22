#!/usr/bin/env node
// Browser smoke test of the step player: every page, every way of a staged page, stepped with Next from step 1
// to Completed, twice: with every layer switch on, and with every layer switch turned off first (a step that
// draws in a layer that is off must turn it back on). At each step the figure must show at least one item new
// in that step (a shape or point marked is-new that is not hidden). A step may also put working marks away.
//
//   node tools/smoke-steps.mjs            needs Playwright and Chromium (not run in CI)
//
// The repo is served from disk with page.route, so no local server is needed.

import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const hub = JSON.parse(await readFile(join(root, 'data/pages.json'), 'utf8'));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const problems = [];
for (const page of hub.pages) {
  if (page.standalone) continue; // its own page elsewhere: no figure.json, no step player here
  const data = JSON.parse(await readFile(join(root, page.path, 'figure.json'), 'utf8'));
  const wayStage = (data.construction.stages || []).find((st) => st.ways);
  const ways = wayStage ? wayStage.ways.map((w, k) => (k === 0 ? '' : `-${w.id}`)) : [''];
  for (const way of ways) {
    for (const layersOff of [false, true]) {
      const label = `${page.path}${way ? ` way ${way.slice(1)}` : ''}${layersOff ? ', layers off' : ''}`;
      const p = await browser.newPage({ viewport: { width: 1100, height: 900 } });
      p.on('pageerror', (e) => problems.push(`${label}: page error: ${e.message}`));
      await p.route('https://site.test/**', (r) => {
        let u = new URL(r.request().url()).pathname;
        if (u.endsWith('/')) u += 'index.html';
        const f = join(root, u);
        if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
        return readFile(f).then((body) => r.fulfill({ body, contentType: TYPES[extname(f)] || 'application/octet-stream' }));
      });
      await p.goto(`https://site.test/${page.path}#recipe-1${way}`);
      await p.waitForSelector('#recipe .step-nav #next');
      if (layersOff) {
        await p.evaluate(() => { for (const b of document.querySelectorAll('.layers input[id^="layer-"]')) if (b.checked) b.click(); });
        await p.evaluate(() => { location.hash = '#recipe'; });
        await p.waitForTimeout(100);
        await p.evaluate((w) => { location.hash = `#recipe-1${w}`; }, way);
        await p.waitForSelector('#recipe .step-nav #next');
      }
      const fresh = () => p.evaluate(() => [...document.querySelectorAll('#figure .is-new')]
        .filter((e) => !/style-hidden/.test(e.getAttribute('class') || '') && getComputedStyle(e).display !== 'none').length);
      if (!(await fresh())) problems.push(`${label}: step 1 shows nothing new.`);
      for (let k = 2; ; k++) {
        const next = await p.$('#recipe #next');
        if (!next) break; // Completed
        const atLast = /Complete/.test(await next.textContent());
        await next.click();
        await p.waitForTimeout(60);
        if (atLast) break;
        if (!(await fresh())) problems.push(`${label}: step ${k} shows nothing new.`);
      }
      await p.close();
    }
  }
  console.log(`${page.path}  ${ways.length} way(s), stepped with layers on and off`);
}
await browser.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Every step shows something new.');
