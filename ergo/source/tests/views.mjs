import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const out = '/tmp/workshop-shots';
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
async function load(query) {
  await page.goto(`${base}/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__workshopReady === true, null, { timeout: 120000 });
  await page.waitForTimeout(400);
}
await load('progress=0.5&paused=1');
await page.evaluate(() => {
  const w = window.__workshop;
  w.camera.position.set(25, 9, 22);
  w.orbit.target.set(18, 1, 10);
  w.orbit.update();
});
await page.screenshot({ path: `${out}/dock-closeup.png` });
await load('progress=0.45&paused=1&xray=1');
await page.evaluate(() => window.__workshop.focusLevel('lower'));
await page.screenshot({ path: `${out}/xray-lower.png` });
await load('progress=1&paused=1&fp=1&x=1&y=-4.5&z=-2&yaw=0&pitch=0');
await page.screenshot({ path: `${out}/lower-interior.png` });
await load('progress=1&paused=1&fp=1&x=-14&y=-4.5&z=-4&yaw=1.5708&pitch=0');
await page.screenshot({ path: `${out}/vault-interior.png` });
await load('progress=1&paused=1');
const normalOpacity = await page.evaluate(() => {
  const issues = [];
  window.__workshop.scene.traverse((node) => {
    if (!node.userData.taskId) return;
    node.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) if (material.opacity !== 1 || material.transparent) issues.push({ taskId: node.userData.taskId, opacity: material.opacity, transparent: material.transparent });
    });
  });
  return issues;
});
console.log(JSON.stringify({ normalOpacity }, null, 2));
await browser.close();