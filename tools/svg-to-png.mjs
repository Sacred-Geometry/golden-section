#!/usr/bin/env node
// Draws SVG text to PNG files with a clear background, for tools/make-icons.py.
// Reads [{ svg, size, to }] from standard input. Needs Playwright and Chromium (as tools/make-cards.mjs).
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
let text = '';
for await (const part of process.stdin) text += part;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const { svg, size, to } of JSON.parse(text)) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:none}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: to, omitBackground: true });
}
await browser.close();
