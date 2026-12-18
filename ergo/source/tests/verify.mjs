import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const outDir = process.env.SHOT_DIR || '/tmp/workshop-shots';
await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});

async function load(query, name) {
  await page.goto(`${base}/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__workshopReady === true, null, { timeout: 120000 });
  await page.waitForTimeout(500);
  const stats = await page.evaluate(() => window.__workshop.stats);
  const invisible = await page.evaluate(() => window.__workshop.invisibleBuilt);
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  return { stats, invisible };
}

const results = {};
for (const progress of [25, 50, 75, 100]) {
  results[`p${progress}`] = await load(`progress=${progress / 100}&paused=1`, `progress-${progress}`);
}
results.xray = await load('progress=0.45&paused=1&xray=1', 'xray-underground');
results.fp = await load('progress=1&paused=1&fp=1&x=-4&y=0.72&z=-2&yaw=0&pitch=0', 'first-person-interior');

await page.goto(`${base}/?progress=1&paused=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__workshopReady === true);
await page.click('#first-person');
await page.waitForTimeout(500);
const walking = await page.evaluate(() => ({ active: window.__workshop.firstPerson.active, position: window.__workshop.firstPerson.position }));
await page.keyboard.down('KeyW');
await page.waitForTimeout(700);
await page.keyboard.up('KeyW');
const afterWalk = await page.evaluate(() => window.__workshop.firstPerson.position);
await page.keyboard.press('KeyT');
const xrayPressed = await page.evaluate(() => document.getElementById('xray').getAttribute('aria-pressed'));
await page.keyboard.press('Escape');
results.controls = { walking, afterWalk, xrayPressed, errors };
await browser.close();
console.log(JSON.stringify(results, null, 2));
if (errors.length) process.exitCode = 2;