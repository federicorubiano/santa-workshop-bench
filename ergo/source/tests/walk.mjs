import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto(`${base}/?progress=1&paused=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__workshopReady === true, null, { timeout: 120000 });
await page.click('#first-person');
await page.waitForTimeout(300);
await page.keyboard.down('KeyW');
await page.waitForTimeout(2200);
await page.keyboard.up('KeyW');
const walked = await page.evaluate(() => window.__workshop.firstPerson);
const ground = await page.evaluate(() => {
  const w = window.__workshop;
  return {
    workshop: w.groundAt(-2, -2, 0.72),
    porch: w.groundAt(-2, 4.5, 0),
    portal: w.groundAt(9, 10, 0),
    rampTop: w.groundAt(9, 9.5, 0),
    rampMid: w.groundAt(9, 1, -2.5),
    rampBottom: w.groundAt(9, -6, -4.5),
    lower: w.groundAt(0, -5, -4.5),
    westTunnel: w.groundAt(-7, -4, -4.5),
    westVault: w.groundAt(-14, -4, -4.5),
    northTunnel: w.groundAt(2, -12, -4.5),
    northVault: w.groundAt(2, -17.5, -4.5),
    doorGap: w.canStand(-2, 2.5),
    wall: w.canStand(-8, 2.5)
  };
});
await page.evaluate(() => window.__workshop.exitFirstPerson());
await page.evaluate(() => window.__workshop.setTransparent(true));
const labels = await page.evaluate(() => [...document.querySelectorAll('.map-label')].map((el) => ({ text: el.textContent, visible: el.offsetParent !== null })));
const opacity = await page.evaluate(() => {
  const issues = [];
  for (const task of window.__workshop.taskStates) {
    if (!task.complete || !task.visible) continue;
  }
  const scene = window.__workshop.scene;
  scene.traverse((node) => {
    if (!node.isMesh || !node.visible || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) if (material.opacity < 1) issues.push({ name: node.name, opacity: material.opacity, transparent: material.transparent });
  });
  return issues.slice(0, 20);
});
console.log(JSON.stringify({ walked, ground, labels, opacity, errors }, null, 2));
await browser.close();