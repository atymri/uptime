// Playwright smoke test: loads the game, starts story mode, checks the HUD.
// Optional dev tool: `npm run test:smoke` (needs `npm i -D playwright-core`
// and a Chromium; set CHROMIUM_PATH if it is not on PATH). Not part of
// `npm test` so the default suite stays dependency-light.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright-core')); }
catch { console.log('smoke: playwright-core not installed, skipping'); process.exit(0); }
const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    const path = join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    res.setHeader('content-type', types[extname(path)] || 'application/octet-stream');
    res.end(await readFile(path));
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.waitForTimeout(800);
await page.click('[data-go="story"]');
await page.waitForTimeout(1200);
await page.click('[data-chapter="0"]');
await page.waitForTimeout(600);
await page.click('[data-level="0"]');
await page.waitForTimeout(1000);
const hud = await page.evaluate(() => document.getElementById('hud').innerText);
await browser.close(); server.close();
if (errors.length) { console.error('smoke FAIL page errors:', errors); process.exit(1); }
if (!/\d/.test(hud)) { console.error('smoke FAIL hud missing money chip:', hud); process.exit(1); }
console.log('smoke ok:', hud.replace(/\n+/g, ' | '));
