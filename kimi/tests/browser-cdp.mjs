import { writeFile, mkdir } from 'node:fs/promises';

const PORT = process.env.CDP_PORT || 9333;
const BASE = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const mode = process.argv[2] || 'quick';

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.errors = []; }
  static async open() {
    const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    const cdp = new CDP(ws);
    ws.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const pending = cdp.pending.get(msg.id); if (!pending) return;
        cdp.pending.delete(msg.id); msg.error ? pending.reject(new Error(JSON.stringify(msg.error))) : pending.resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        cdp.errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        cdp.errors.push(msg.params.entry.text);
      }
    };
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    return cdp;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async load(path) {
    this.errors = [];
    await this.send('Page.navigate', { url: `${BASE}/${path}` });
    const started = Date.now();
    while (Date.now() - started < 60000) {
      await new Promise(r => setTimeout(r, 250));
      const ready = await this.eval('!!window.santa?.ready && !document.getElementById("loading")').catch(() => false);
      if (ready) break;
      if (Date.now() - started > 58000) throw new Error(`Page did not become ready: ${this.errors.join('\n')}`);
    }
    await this.eval('document.fonts.ready');
    await new Promise(r => setTimeout(r, 500));
    if (this.errors.length) throw new Error(this.errors.join('\n'));
  }
  async shot(name) {
    const image = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    await mkdir('artifacts', { recursive: true });
    await writeFile(`artifacts/${name}.png`, Buffer.from(image.data, 'base64'));
    const state = await this.eval('window.santa.snapshot()');
    console.log(`${name}: ${JSON.stringify(state)}`);
    return state;
  }
  close() { this.ws.close(); }
}

function assert(condition, message) { if (!condition) throw new Error(message); }
const cdp = await CDP.open();
try {
  if (mode === 'quick') {
    await cdp.load('?progress=25&paused=1'); await cdp.shot('25-construction');
  } else if (mode === 'shots') {
    for (const progress of [25, 50, 75, 100]) {
      await cdp.load(`?progress=${progress}&paused=1`);
      const state = await cdp.shot(`${progress}-construction`);
      assert(Math.abs(state.progress * 100 - progress) < 1.2, `Progress mismatch at ${progress}`);
      assert(state.completedHidden.length === 0, `Completed parts hidden at ${progress}: ${state.completedHidden}`);
    }
    await cdp.load('?time=185&paused=1&xray=1');
    const xray = await cdp.shot('underground-transparency');
    assert(xray.cutaway, 'Cutaway did not activate');
    assert(xray.activeJobs.some(j => j.includes('cut') || j.includes('vault')), 'No underground work active in capture');
    await cdp.load('?progress=100&paused=1&view=interior');
    const walk = await cdp.shot('first-person-workshop');
    assert(walk.mode === 'walk', 'First-person mode did not activate');
  } else if (mode === 'underground') {
    await cdp.load('?time=185&paused=1&view=gallery'); await cdp.shot('underground-work-first-person');
    await cdp.load('?time=185&paused=1&xray=1'); await cdp.shot('underground-transparency');
  } else if (mode === 'detail') {
    await cdp.load('?time=18.5&paused=1'); await cdp.shot('four-elf-frame-lift');
    await cdp.load('?time=14.5&paused=1'); await cdp.shot('four-elf-carry');
    await cdp.load('?time=3.4&paused=1'); await cdp.shot('timber-unloading');
    await cdp.load('?time=185&paused=1&view=gallery'); await cdp.shot('underground-work-first-person');
    await cdp.load('?progress=100&paused=1&view=vault'); await cdp.shot('finished-toy-vault');
  } else if (mode === 'test') {
    await cdp.load('?paused=1');
    const final = await cdp.eval('window.santa.fastForward(.2)');
    console.log('Accelerated full flow:', JSON.stringify(final));
    assert(final.stepsCompleted === final.totalSteps, 'Construction did not complete every step');
    assert(final.deliveriesDocked.length === 12, `Expected 12 dockings, saw ${final.deliveriesDocked.length}`);
    assert(final.stalls.length === 0, `Material stalls: ${final.stalls}`);
    assert(final.completedHidden.length === 0, `Hidden completed groups: ${final.completedHidden}`);
    assert(Object.values(final.stock).every(v => v >= 0), 'Material stock went negative');
    assert(final.invalidElfPositions === 0, 'Invalid elf transforms');
    await cdp.eval('window.santa.enterWalk("outside")');
    const entered = await cdp.eval('window.santa.moveTest(["KeyW"], 3.2)');
    console.log('Walk into workshop:', JSON.stringify(entered));
    assert(entered.foot[2] < 5.5 && entered.foot[1] > 0, 'Could not walk through the entrance');
    const wall = await cdp.eval('window.santa.moveTest(["KeyW"], 12)');
    assert(wall.foot[2] > -10 && wall.foot[2] < -8.5, `Back-wall collision failed: ${wall.foot}`);
    await cdp.eval('window.santa.teleport("portal")');
    const downstairs = await cdp.eval('window.santa.moveTest(["KeyW"], 2.4)');
    console.log('Walk down portal:', JSON.stringify(downstairs));
    assert(downstairs.foot[1] < -3.5, 'Portal stair did not descend to the tunnel floor');
    await cdp.eval('window.santa.teleport("works")');
    const vault = await cdp.eval('window.santa.moveTest(["KeyD"], 1.5)');
    assert(vault.canOccupy, 'Vault floor is not walkable');
    await cdp.eval('window.santa.teleport("works"); window.santa.setLook(Math.PI)');
    const insideStairs = await cdp.eval('window.santa.moveTest(["KeyW"], 2.2)');
    console.log('Climb internal stair:', JSON.stringify(insideStairs));
    assert(insideStairs.foot[1] > 0 && insideStairs.foot[2] > 4, 'Internal stair does not connect the vault to the main floor');
    await cdp.eval('window.santa.reset()');
    const reset = await cdp.eval('window.santa.snapshot()');
    assert(reset.progress < .02 && reset.mode === 'orbit' && !reset.cutaway, 'Reset did not restore the site');
    await cdp.load('?progress=50&paused=1');
    const before = await cdp.eval('window.santa.snapshot()');
    await cdp.eval('document.getElementById("cutaway").click()');
    const after = await cdp.eval('window.santa.snapshot()');
    assert(before.cutaway !== after.cutaway, 'Transparency button failed');
    await cdp.eval('document.getElementById("speed").click()');
    assert((await cdp.eval('window.santa.snapshot()')).speed === 2, 'Speed button failed');
    await cdp.eval('document.getElementById("walk").click()');
    assert((await cdp.eval('window.santa.snapshot()')).mode === 'walk', 'First-person button failed');
    if (cdp.errors.length) throw new Error(cdp.errors.join('\n'));
    console.log('All functional browser checks passed.');
  }
} finally { cdp.close(); }
