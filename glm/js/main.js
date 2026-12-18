import * as THREE from '../lib/three.module.js';
import { initEnv, groundH, ICE_Y, riverZ } from './env.js';
import { Elf } from './elf.js';
import { Yards, makeWareMesh } from './yards.js';
import { Build } from './build.js';
import { Xray } from './xray.js';
import { FPController } from './fp.js';

const qs = new URLSearchParams(location.search);
const TAB = 'T' + Math.random().toString(36).slice(2, 5);
const params = {};
for (const [k, v] of qs) params[k] = v;

const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = params.night === '1' ? 1.05 : 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 900);
const DEF_CAM = { pos: new THREE.Vector3(24, 17, 50), tgt: new THREE.Vector3(-1.5, 1.5, 20) };
camera.position.copy(DEF_CAM.pos);
camera.lookAt(DEF_CAM.tgt);

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const env = initEnv(scene, renderer);
const yards = new Yards(scene);
['log', 'log', 'log', 'stone', 'stone', 'stone', 'iron', 'iron', 'lantern', 'coal', 'plank'].forEach((t) => yards.addUnit(t));
const elves = [];
for (let i = 0; i < 12; i++) elves.push(new Elf(i, scene));
elves.forEach((e, i) => {
  const a = (i / 12) * Math.PI * 2;
  e.root.position.set(-8.5 + Math.cos(a) * (1.2 + (i % 3) * 0.5), 0, 18.5 + Math.sin(a) * (1.2 + (i % 3) * 0.5));
  e.yaw = a + Math.PI / 2;
});
const build = new Build(scene, yards, elves);
const xray = new Xray(scene, build);
const fp = new FPController(camera, renderer.domElement, build);
window.BUILD = build;
fetch('/log', { method: 'POST', body: TAB + ' BOOT OK elements=' + build.elements.length + ' elves=' + elves.length }).catch(() => {});

let simSpeed = params.speed ? parseFloat(params.speed) : 1;
let night = params.night === '1';
env.setNight(night);
build.setNightT(night ? 1 : 0);
if (night) {
  env.nightT = 1;
}

class OrbitLite {
  constructor(cam, dom) {
    this.cam = cam;
    this.dom = dom;
    this.target = DEF_CAM.tgt.clone();
    this.r = DEF_CAM.pos.distanceTo(this.target);
    this.theta = Math.atan2(DEF_CAM.pos.x - this.target.x, DEF_CAM.pos.z - this.target.z);
    this.phi = Math.acos((DEF_CAM.pos.y - this.target.y) / this.r);
    this.tr = this.r;
    this.ttheta = this.theta;
    this.tphi = this.phi;
    this.drag = null;
    dom.addEventListener('pointerdown', (e) => {
      if (fp.active) return;
      this.drag = { x: e.clientX, y: e.clientY, b: e.button };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.drag || fp.active) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      if (this.drag.b === 2 || this.drag.b === 1) {
        const panScale = this.tr * 0.0016;
        const fx = new THREE.Vector3().subVectors(this.cam.position, this.target).cross(this.cam.up).normalize();
        this.target.addScaledVector(fx, -dx * panScale);
        const up = new THREE.Vector3(0, 1, 0);
        this.target.addScaledVector(up, -dy * panScale * 0.7);
      } else {
        this.ttheta -= dx * 0.0055;
        this.tphi = Math.max(0.12, Math.min(1.45, this.tphi - dy * 0.0055));
      }
    });
    window.addEventListener('pointerup', () => (this.drag = null));
    dom.addEventListener('wheel', (e) => {
      if (fp.active) return;
      e.preventDefault();
      this.tr = Math.max(4, Math.min(130, this.tr * (1 + e.deltaY * 0.0011)));
    });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  update(dt) {
    if (this.freeze) return;
    this.theta += (this.ttheta - this.theta) * Math.min(1, dt * 7);
    this.phi += (this.tphi - this.phi) * Math.min(1, dt * 7);
    this.r += (this.tr - this.r) * Math.min(1, dt * 7);
    const sp = Math.sin(this.phi);
    this.cam.position.set(
      this.target.x + this.r * sp * Math.sin(this.theta),
      this.target.y + this.r * Math.cos(this.phi),
      this.target.z + this.r * sp * Math.cos(this.theta)
    );
    this.cam.lookAt(this.target);
  }
}
const orbit = new OrbitLite(camera, renderer.domElement);

const $ = (id) => document.getElementById(id);
const btnSpeed = $('btnSpeed'), btnNight = $('btnNight'), btnX = $('btnXray'), btnFP = $('btnFP'), btnReset = $('btnReset');
const SPEEDS = [1, 2, 4, 8, 16];
let speedIdx = SPEEDS.indexOf(simSpeed);
if (speedIdx < 0) speedIdx = 0;
function updSpeedBtn() {
  simSpeed = SPEEDS[speedIdx];
  btnSpeed.textContent = simSpeed + '\u00d7';
  btnSpeed.classList.toggle('on', simSpeed > 1);
}
updSpeedBtn();
btnSpeed.onclick = () => {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  updSpeedBtn();
};
btnNight.onclick = () => setNight(!night);
function setNight(v) {
  night = v;
  env.setNight(v);
  btnNight.classList.toggle('on', v);
}
btnX.onclick = () => setXray(!xray.on);
function setXray(v) {
  xray.set(v);
  btnX.classList.toggle('on', v);
}
btnFP.onclick = () => setFP(!fp.active);
function setFP(v) {
  if (v) {
    const spawn = new THREE.Vector3(0, groundH(0, 19.8) + 1.62, 19.8);
    fp.enter(spawn);
    fp.yaw = 0.4;
    fp.pitch = -0.05;
    $('fphint').style.display = 'block';
    $('hint').style.display = 'none';
    $('controls').style.bottom = '60px';
  } else {
    fp.exit();
    $('fphint').style.display = 'none';
    $('hint').style.display = 'block';
    $('controls').style.bottom = '16px';
    orbit.tr = Math.max(orbit.tr, 26);
  }
  btnFP.classList.toggle('on', v);
  btnFP.textContent = v ? 'Exit' : 'Walk';
}
btnReset.onclick = () => location.reload();
renderer.domElement.addEventListener('click', () => {
  if (fp.active && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => {
  if (fp.active && document.pointerLockElement !== renderer.domElement) {
  }
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    updSpeedBtn();
  } else if (e.code === 'KeyT') setXray(!xray.on);
  else if (e.code === 'KeyN') setNight(!night);
  else if (e.code === 'KeyF') setFP(!fp.active);
  else if (e.code === 'KeyR') location.reload();
  else if (e.code === 'Escape' && fp.active) setFP(false);
});

let hudAcc = 0;
function updHUD() {
  const p = build.progress();
  $('pfill').style.width = (p * 100).toFixed(1) + '%';
  $('pct').textContent = Math.round(p * 100) + '% \u00b7 ' + build.phaseName();
  $('phase').textContent = build.phaseName();
  const ug = build.undergroundInfo();
  const chip = $('ugchip');
  if (ug) {
    chip.style.display = 'block';
    chip.innerHTML = ug;
  } else chip.style.display = 'none';
}

function step(simDt, visual = true) {
  build.tick(simDt);
  build.update(simDt);
  for (const e of elves) e.update(simDt);
  if (visual) {
    env.update(simDt, camera);
    build.setNightT(env.nightT);
  }
}

async function snap(name) {
  if (AUTO) {
    renderer.setSize(1280, 720, false);
    camera.aspect = 1280 / 720;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
  const blob = await new Promise((res) => renderer.domElement.toBlob(res, 'image/png'));
  try {
    await fetch('/shot?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
  } catch (e) {
    console.error('shot failed', e);
  }
  console.log('[snap]', name);
}
function samplePixels() {
  const gl = renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const buf = new Uint8Array(4 * 9);
  const pts = [[640, 360], [600, 360], [680, 360], [640, 320], [640, 400], [560, 360], [720, 360], [640, 280], [640, 440]];
  const out = [];
  for (const [x, y] of pts) {
    const one = new Uint8Array(4);
    gl.readPixels(x, h - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
    out.push([x, y, one[0], one[1], one[2]]);
  }
  return out;
}
async function log(msg) {
  try {
    await fetch('/log', { method: 'POST', body: msg });
  } catch (e) {}
}

const AUTO = params.auto ? params.auto.split(',') : null;
const harness = { i: 0, busy: false, started: false };
function ffChunk(cond, maxSteps = 3000) {
  let sim = 0;
  for (let k = 0; k < maxSteps; k++) {
    step(0.05, false);
    sim += 0.05;
    if (cond()) break;
  }
  return sim;
}
async function harnessTick() {
  if (!AUTO || harness.started) return;
  harness.started = true;
  while (harness.i < AUTO.length) {
    const cmd = AUTO[harness.i].trim();
    harness.busy = true;
    if (cmd.startsWith('p')) {
      const target = parseInt(cmd.slice(1)) / 100;
      let stall = 0;
      let lastP = -1;
      let chunkN = 0;
      const t0r = performance.now();
      while (build.progress() < target - 0.001) {
        const before = build.progress();
        const simAdv = ffChunk(() => build.progress() >= target - 0.001);
        await new Promise((r) => setTimeout(r, 25));
        const p = build.progress();
        chunkN++;
        if (chunkN % 4 === 0) await log(TAB + ' chunk p=' + p.toFixed(3) + ' simAdv=' + simAdv.toFixed(0) + ' simT=' + build.simT.toFixed(0) + ' realMs=' + (performance.now() - t0r).toFixed(0));
        if (Math.abs(p - before) < 1e-6) stall += 1;
        else stall = 0;
        if (stall > 30) {
          await log(TAB + ' STALL p=' + p.toFixed(3) + ' simT=' + build.simT.toFixed(0) + ' idle=' + build.idleElves().length + ' runners=' + build.runners.length + ' sleighs=' + build.sleighs.length + ' moored=' + (build.mooredSleigh ? 'yes' : 'no') + ' yards=' + JSON.stringify(Object.keys(yards.byType).reduce((a, k) => (a[k] = yards.count(k), a), {})));
          break;
        }
        lastP = p;
      }
      build.setNightT(night ? 1 : 0);
      await snap('auto_' + cmd);
      await log(TAB + ' shot done ' + cmd + ' progress=' + build.progress().toFixed(3));
      harness.i++;
    } else if (cmd === 'xray') {
      const cond = () => build.phaseActive(6) && build.phaseFrac(6) >= 0.35 && build.phaseFrac(6) < 0.95 && build.simT > 60;
      let xrGuard = 0;
      while (!cond()) {
        ffChunk(cond);
        await new Promise((r) => setTimeout(r, 25));
        xrGuard++;
        if (xrGuard > 200) {
          await log('XRAY GUARD BREAK frac6=' + build.phaseFrac(6));
          break;
        }
      }
      setXray(true);
      xray.applyAll();
      await new Promise((r) => setTimeout(r, 350));
      await snap('auto_xray');
      await log('shot done xray frac6=' + build.phaseFrac(6).toFixed(2));
      harness.i++;
    } else if (cmd === 'fp') {
      while (build.progress() < 0.999) {
        ffChunk(() => build.progress() >= 0.999);
        await new Promise((r) => setTimeout(r, 25));
      }
      setXray(false);
      build.setNightT(night ? 1 : 0);
      fp.enter(new THREE.Vector3(0.8, 0.35 + 1.62, 24.2));
      fp.yaw = 3.35;
      fp.pitch = -0.06;
      for (let k = 0; k < 40; k++) {
        fp.update(1 / 30);
      }
      await snap('auto_fp');
      fp.exit();
      await log('shot done fp progress=' + build.progress().toFixed(3));
      harness.i++;
    } else if (cmd === 'winclose') {
      while (build.progress() < 0.999) {
        ffChunk(() => build.progress() >= 0.999);
        await new Promise((r) => setTimeout(r, 25));
      }
      setNight(true);
      env.nightT = 1;
      build.setNightT(1);
      for (let k = 0; k < 12; k++) env.update(0.6, camera);
      orbit.freeze = true;
      camera.position.set(-3.4, 2.5, 17.2);
      camera.lookAt(-3.5, 2.2, 20.9);
      camera.updateMatrixWorld();
      renderer.setSize(1280, 720, false);
      camera.aspect = 1280 / 720;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      await new Promise((r) => setTimeout(r, 200));
      await snap('auto_winclose');
      const px = new Uint8Array(4);
      renderer.readRenderTargetPixels ? null : null;
      await log('winclose sampled: ' + JSON.stringify(samplePixels()));
      const w0 = build.elements.find((e) => e.id === 'winS0');
      const w1 = build.elements.find((e) => e.id === 'winS1');
      const ray3 = new THREE.Raycaster();
      ray3.camera = camera;
      orbit.freeze = false;
      orbit.update(1);
      camera.updateMatrixWorld();
      const ndc = new THREE.Vector2((602 / 1280) * 2 - 1, 1 - (344 / 720) * 2);
      ray3.setFromCamera(ndc, camera);
      ray3.far = 300;
      const h3 = ray3.intersectObjects(scene.children, true);
      let o3 = 'PIXELRAY 602,344 hits=' + h3.length;
      h3.slice(0, 6).forEach((h) => {
        o3 += `\n  d=${h.distance.toFixed(1)} cat=${h.object.material && h.object.material.userData ? h.object.material.userData.cat : '?'} color=${h.object.material && h.object.material.color ? '#' + h.object.material.color.getHexString() : '?'} p=${JSON.stringify(h.point.toArray().map((v) => +v.toFixed(1)))}`;
      });
      await log(o3);
      const g0 = w0 && w0.instMesh ? w0.instMesh.children[0] : null;
      await log('winclose els: winS0=' + (w0 ? w0.state + '/done=' + w0.done : 'MISSING') + ' pos=' + (w0 && w0.instMesh ? JSON.stringify(w0.instMesh.position.toArray().map((v) => +v.toFixed(2))) : 'noinst') +
        ' glassEI=' + (g0 ? g0.material.emissiveIntensity.toFixed(2) : '?') + ' glassE=' + (g0 ? g0.material.emissive.getHexString() : '?') + ' glassCat=' + (g0 && g0.material.userData ? g0.material.userData.cat : '?'));
      orbit.freeze = false;
      harness.i++;
    } else if (cmd === 'night') {
      while (build.progress() < 0.999) {
        ffChunk(() => build.progress() >= 0.999);
        await new Promise((r) => setTimeout(r, 25));
      }
      setNight(true);
      env.nightT = 1;
      build.setNightT(1);
      for (let k = 0; k < 12; k++) env.update(0.6, camera);
      await new Promise((r) => setTimeout(r, 400));
      await snap('auto_night');
      await log('shot done night');
      harness.i++;
    } else {
      harness.i++;
    }
  }
  await log(TAB + ' AUTOTEST COMPLETE ' + AUTO.join(','));
}

const loader = $('loader');
let first = true;
let frameN = 0;
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.06, clock.getDelta());
  frameN++;
  if (!fp.active) orbit.update(dt);
  if (AUTO) {
    if (!harness.busy) step(dt);
  } else {
    let rem = dt * simSpeed;
    let guard = 0;
    while (rem > 0.0001 && guard++ < 40) {
      const s = Math.min(0.05, rem);
      step(s);
      rem -= s;
    }
  }
  xray.update(dt);
  fp.update(dt);
  if (fp.active) build.playerNear = fp.pos;
  hudAcc += dt;
  if (hudAcc > 0.25) {
    hudAcc = 0;
    updHUD();
  }
  if (!AUTO || frameN % 60 === 0) renderer.render(scene, camera);
  if (first) {
    first = false;
    loader.style.display = 'none';
  }
}
loop();
if (AUTO) {
  let hb = 0;
  let lastP = -1;
  let same = 0;
  setInterval(() => {
    if (hb > 400) return;
    hb++;
    const p = build.progress();
    if (Math.abs(p - lastP) < 1e-6) same++;
    else same = 0;
    lastP = p;
    let msg = 'HB' + TAB + ' #' + hb + ' p=' + p.toFixed(3) + ' simT=' + build.simT.toFixed(0) + ' busy=' + harness.busy;
    if (same >= 2) {
      msg += ' STALLED\n';
      msg += 'elves: ' + build.elves.map((e) => e.idx + ':' + e.state + (e.busy ? 'B' : 'f') + '/' + (e.heldBy || '-') + (e.load ? 'L' : '') + '@' + e.pos.x.toFixed(1) + ',' + e.pos.y.toFixed(1) + ',' + e.pos.z.toFixed(1)).join(' | ');
      msg += '\nstarted els: ' + build.elements.filter((e) => e.state === 'started' || e.state === 'work').map((e) => e.id).join(',');
      msg += '\nyards: ' + JSON.stringify(Object.keys(build.yards.byType).reduce((a, k) => (a[k] = build.yards.count(k), a), {}));
      msg += ' reserved: ' + JSON.stringify(build.reserved);
      msg += '\nrunners: ' + build.runners.map((r) => (r.elId || '?') + (r.wait && r.wait.until ? ':until' : r.wait ? ':t=' + (r.wait.t || 0).toFixed(1) : '') + (r.children ? ':par' + r.children.filter((c) => !c.done).length : '')).join(' ') + ' teams: ' + build.teams.length + ' sleighs: ' + build.sleighs.map((sl) => sl.state + ':' + sl.cargo.length).join(',');
    }
    fetch('/log', { method: 'POST', body: msg }).catch(() => {});
  }, 3000);
    setTimeout(() => {
      fetch('/log', { method: 'POST', body: 'setTimeout fired, calling harnessTick' }).catch(() => {});
      harnessTick();
    }, 60);
  }
  if (params.probe) {
    setTimeout(() => {
      const ray = new THREE.Raycaster();
      ray.camera = camera;
      ray.set(camera.position, new THREE.Vector3(15, -0.7, 3).sub(camera.position).normalize());
      ray.far = 200;
      const hits = ray.intersectObjects(scene.children, true);
      let out = 'PROBE hits:';
      hits.slice(0, 10).forEach((h) => {
        out += `\n d=${h.distance.toFixed(1)} cat=${h.object.material && h.object.material.userData ? h.object.material.userData.cat : '?'} op=${h.object.material ? h.object.material.opacity : 1}`;
      });
      out += '\nPROBE total: ' + hits.length + ' cam=' + camera.position.toArray().map((v) => v.toFixed(1));
      const ray3 = new THREE.Raycaster();
      ray3.camera = camera;
      const ndc = new THREE.Vector2((602 / 1280) * 2 - 1, 1 - (344 / 720) * 2);
      ray3.setFromCamera(ndc, camera);
      ray3.far = 200;
      const h3 = ray3.intersectObjects(scene.children, true);
      let o3 = '\nRAY-PIXEL 602,344 hits: ' + h3.length;
      h3.slice(0, 5).forEach((h) => {
        o3 += `\n  d=${h.distance.toFixed(1)} cat=${h.object.material && h.object.material.userData ? h.object.material.userData.cat : '?'} matColor=${h.object.material && h.object.material.color ? '#' + h.object.material.color.getHexString() : '?'} p=${JSON.stringify(h.point.toArray().map((v) => +v.toFixed(1)))}`;
      });
      out += o3;
      const ray2 = new THREE.Raycaster();
      ray2.camera = camera;
      ray2.set(new THREE.Vector3(15, 10, 3), new THREE.Vector3(0, -1, 0));
      ray2.far = 30;
      const hits2 = ray2.intersectObjects(scene.children, true);
      out += '\nDOWN hits: ' + hits2.slice(0, 6).map((h) => h.distance.toFixed(1) + ':' + (h.object.material && h.object.material.userData ? h.object.material.userData.cat : '?')).join(' ');
      out += '\nchildren types: ' + scene.children.map((c) => c.type).join(',');
      import('./mat.js').then((mm) => {
        fetch('/log', { method: 'POST', body: 'MAT glass.ei=' + mm.M.glass.emissiveIntensity.toFixed(2) + ' lantern.ei=' + mm.M.lanternGlass.emissiveIntensity.toFixed(2) + ' nightT=' + env.nightT }).catch(() => {});
      });
      fetch('/log', { method: 'POST', body: out }).catch(() => {});
    }, 5000);
  }
