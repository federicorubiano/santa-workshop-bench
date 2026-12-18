import * as THREE from '../vendor/three.module.js';
import { buildTimeline, constructionProgress, timeForProgress, stockAt, PHASES, WARES, DELIVERIES, DURATION } from './plan.js';
import { createWorld } from './world.js';
import { Workshop } from './workshop.js';
import { Actors } from './actors.js';
import { CameraControls } from './controls.js';
import { collectCutaway, setCutaway, clamp } from './utils.js';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(43, window.innerWidth / window.innerHeight, .08, 380);
const timeline = buildTimeline();
const world = createWorld(scene);
const workshop = new Workshop(scene, timeline);
const actors = new Actors(scene, timeline, workshop, world.cranes);
const controls = new CameraControls(camera, canvas, workshop, {
  onMode: updateModeUI,
  onWalk: updateUndergroundPosition,
});

const cutawayMaterials = new Set();
collectCutaway(world.groundGroup, .12, cutawayMaterials);
collectCutaway(world.hillGroup, .08, cutawayMaterials);
world.siteGroup.traverse(obj => { if (obj.name === 'packed-snow-path') collectCutaway(obj, .12, cutawayMaterials); });
collectCutaway(workshop.shellGroup, .15, cutawayMaterials);
collectCutaway(workshop.floorGroup, .24, cutawayMaterials);
collectCutaway(workshop.geologyGroup, .07, cutawayMaterials);
for (const s of timeline.steps) {
  if (s.kind === 'excavate') collectCutaway(workshop.stepGroups.get(s.id), .09, cutawayMaterials);
  if (s.kind === 'vaultWall') collectCutaway(workshop.stepGroups.get(s.id), .24, cutawayMaterials);
  if (s.kind === 'raise' || s.kind === 'hammer') collectCutaway(workshop.stepGroups.get(s.id), .18, cutawayMaterials);
}

const $ = id => document.getElementById(id);
const ui = {
  phase: $('phase-name'), job: $('job-name'), clock: $('clock'), dot: $('phase-dot'), progress: $('progress-fill'),
  value: $('progress-value'), label: $('build-label'), crew: $('crew-count'), speed: $('speed'), speedValue: $('speed-value'),
  reset: $('reset'), cutaway: $('cutaway'), walk: $('walk'), manifest: $('manifest'), underground: $('underground'),
  depth: $('section-depth'), mapYou: $('map-you'), sectionHint: $('section-hint'), crosshair: $('crosshair'),
  walkTip: $('walk-tip'), orbitHint: $('orbit-hint'), toast: $('toast'), loading: $('loading'),
};

let simTime = 0, speed = 1, paused = false, cutaway = false, lastFrame = performance.now(), realTime = 0;
let completionNotified = false, toastTimer = 0;
const speeds = [1, 2, 4, 8, 16];

function showToast(message) {
  ui.toast.textContent = message; ui.toast.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), 2400);
}

function setCutawayState(enabled, notify = false) {
  cutaway = enabled; setCutaway(cutawayMaterials, enabled);
  ui.cutaway.setAttribute('aria-pressed', String(enabled));
  if (enabled && controls.mode === 'orbit') controls.focusUnderground('works');
  if (notify) showToast(enabled ? 'Cutaway on · select an underhill chamber' : 'Solid view restored');
  updateUndergroundUI();
}

function updateModeUI(mode) {
  const walking = mode === 'walk';
  ui.walk.setAttribute('aria-pressed', String(walking));
  ui.crosshair.classList.toggle('hidden', !walking);
  ui.walkTip.classList.toggle('hidden', !walking);
  ui.orbitHint.textContent = walking ? 'WASD to walk · Esc releases cursor' : 'Drag to orbit · scroll to explore';
  updateUndergroundUI();
}

function updateUndergroundPosition(foot) {
  const cx = 32 + clamp((foot.x + 18) / 18) * 142;
  const cy = foot.z > -5 ? 62 + clamp((foot.z + 5) / 19) * 50 : 62 - clamp((-5 - foot.z) / 5) * 26;
  ui.mapYou.setAttribute('cx', cx.toFixed(1)); ui.mapYou.setAttribute('cy', cy.toFixed(1));
  ui.depth.textContent = `${Math.max(0, -foot.y).toFixed(1)} m below the snow line`;
}

function updateUndergroundUI() {
  const below = controls.mode === 'walk' && controls.foot.y < -.65;
  ui.underground.classList.toggle('hidden', !(cutaway || below));
  ui.sectionHint.textContent = controls.mode === 'walk' ? 'Walk with WASD · select a chamber to move' : 'Cutaway view · select a chamber to inspect';
  if (below) updateUndergroundPosition(controls.foot);
}

function updateHUD(t) {
  const constructionT = Math.min(t, DURATION);
  const progress = constructionProgress(constructionT, timeline);
  const active = timeline.steps.filter(s => constructionT >= s.start && constructionT < s.end);
  const latest = active[active.length - 1];
  const phaseIndex = constructionT >= DURATION ? 5 : latest?.phase ?? PHASES.findLastIndex(p => constructionT >= p.at);
  const phase = PHASES[Math.max(0, phaseIndex)];
  ui.phase.textContent = constructionT >= DURATION ? 'Workshop open' : phase.name;
  ui.job.textContent = constructionT >= DURATION ? 'The night shift is in full swing' : latest?.name || 'Preparing the site';
  ui.dot.style.background = phase.color; ui.dot.style.boxShadow = `0 0 12px ${phase.color}`;
  const seconds = Math.floor(constructionT);
  ui.clock.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  ui.progress.style.width = `${(progress * 100).toFixed(2)}%`;
  ui.value.textContent = `${Math.round(progress * 100)}%`;
  ui.label.textContent = constructionT >= DURATION ? 'CONSTRUCTION COMPLETE' : paused ? 'INSPECTION PAUSED' : 'CONSTRUCTION';
  ui.crew.textContent = constructionT >= DURATION ? 'Night shift · 12 elves' : `${active.reduce((n, s) => n + (Array.isArray(s.crew) ? s.crew.length : s.crew), 0)} building · 12 on site`;
  ui.speedValue.textContent = `${speed}×`;

  const unloading = DELIVERIES.some(d => t >= d.arrival && t < d.arrival + 5);
  ui.manifest.classList.toggle('visible', unloading && controls.mode === 'orbit');
  if (unloading) {
    const stock = stockAt(t, timeline);
    ui.manifest.innerHTML = '<h2>YARD MANIFEST</h2>' + Object.entries(stock).filter(([, qty]) => qty > 0).slice(0, 6).map(([ware, qty]) =>
      `<div class="stock-row"><i style="background:${WARES[ware].color}"></i><span>${WARES[ware].label}</span><span>${qty}</span></div>`).join('');
  }
  if (constructionT >= DURATION && !completionNotified) {
    completionNotified = true; showToast('Workshop open · walk inside or inspect the toy vaults');
  }
}

function updateAll(dt = 0) {
  const constructionT = Math.min(simTime, DURATION);
  const stock = stockAt(constructionT, timeline);
  world.update(realTime, constructionT);
  workshop.update(simTime, realTime, stock);
  actors.update(simTime, dt, paused ? 0 : dt * speed);
  controls.update(dt, constructionT);
  updateHUD(simTime); updateUndergroundUI();
}

function frame(now) {
  const dt = Math.min(.12, Math.max(0, (now - lastFrame) / 1000)); lastFrame = now; realTime += dt;
  if (!paused) simTime += dt * speed;
  updateAll(dt); renderer.render(scene, camera); requestAnimationFrame(frame);
}

ui.speed.addEventListener('click', () => {
  speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]; paused = false;
  ui.speedValue.textContent = `${speed}×`; showToast(`Simulation speed ${speed}×`);
});
ui.reset.addEventListener('click', () => reset());
ui.cutaway.addEventListener('click', () => setCutawayState(!cutaway, true));
ui.walk.addEventListener('click', () => {
  if (controls.mode === 'walk') { controls.exitWalk(); showToast('Orbit view'); }
  else { controls.enterWalk(simTime >= 241 ? 'interior' : 'outside'); showToast(simTime >= 241 ? 'Main workshop · stairs connect to the vaults' : 'Site walk · finished areas are accessible'); }
});
document.querySelectorAll('[data-visit]').forEach(button => button.addEventListener('click', () => {
  const location = button.dataset.visit;
  if (controls.mode === 'walk') controls.setWalkLocation(location);
  else controls.focusUnderground(location);
}));
window.addEventListener('keydown', e => {
  if (e.code === 'KeyX') setCutawayState(!cutaway, true);
  if (e.code === 'KeyP') { paused = !paused; updateHUD(simTime); }
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
});

function reset() {
  simTime = 0; speed = 1; paused = false; completionNotified = false;
  actors.completedDockings.clear(); controls.setDefault(true); setCutawayState(false);
  document.body.classList.remove('walking'); updateModeUI('orbit'); updateAll(0);
  showToast('Site reset · construction restarted');
}

function seekTime(value, pause = true) {
  simTime = clamp(Number(value) || 0, 0, 10000); paused = pause; completionNotified = simTime >= DURATION;
  updateAll(0); renderer.render(scene, camera);
}

// A small deterministic inspection API also keeps browser verification fast.
window.santa = {
  ready: true,
  setTime: seekTime,
  setProgress(value, pause = true) { seekTime(timeForProgress(clamp(Number(value) / 100), timeline), pause); },
  setSpeed(value) { if (speeds.includes(value)) speed = value; paused = false; },
  setCutaway(value) { setCutawayState(!!value); renderer.render(scene, camera); },
  enterWalk(location = 'interior') { controls.enterWalk(location, false); updateAll(0); renderer.render(scene, camera); },
  exitWalk() { controls.exitWalk(); },
  teleport(location) { controls.setWalkLocation(location); updateAll(0); renderer.render(scene, camera); },
  setLook(yaw, pitch = controls.pitch) { controls.yaw = yaw; controls.pitch = pitch; controls.updateWalkCamera(); },
  focusUnderground(location) { controls.focusUnderground(location); },
  reset,
  fastForward(step = .1) {
    const wasPaused = paused; paused = true;
    for (let t = simTime; t <= DURATION + .001; t += step) {
      simTime = Math.min(t, DURATION); world.update(t * .02, simTime); workshop.update(simTime, t, stockAt(simTime, timeline)); actors.update(simTime, 0, 0);
    }
    simTime = DURATION; paused = wasPaused; updateAll(0); renderer.render(scene, camera);
    return this.snapshot();
  },
  snapshot() {
    const completed = timeline.steps.filter(s => simTime >= s.end);
    return {
      time: simTime, progress: constructionProgress(Math.min(simTime, DURATION), timeline), speed, paused, cutaway,
      mode: controls.mode, phase: ui.phase.textContent, job: ui.job.textContent,
      stepsCompleted: completed.length, totalSteps: timeline.steps.length,
      completedHidden: completed.filter(s => !workshop.stepGroups.get(s.id)?.visible).map(s => s.id),
      activeJobs: timeline.steps.filter(s => simTime >= s.start && simTime < s.end).map(s => s.id),
      deliveriesDocked: [...actors.completedDockings], stock: stockAt(Math.min(simTime, DURATION), timeline), stalls: timeline.stalls,
      camera: { position: camera.position.toArray(), foot: controls.foot.toArray(), yaw: controls.yaw },
      renderer: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
      elves: actors.elves.length,
      invalidElfPositions: actors.elves.filter(e => !Number.isFinite(e.position.x + e.position.y + e.position.z)).length,
    };
  },
  moveTest(keys, seconds = 1) {
    for (const key of keys) controls.keys.add(key);
    for (let t = 0; t < seconds; t += 1 / 60) controls.updateWalk(1 / 60);
    controls.keys.clear(); renderer.render(scene, camera);
    return { foot: controls.foot.toArray(), canOccupy: workshop.canOccupy(controls.foot.x, controls.foot.z, controls.foot.y, Math.min(simTime, DURATION)) };
  },
};

const params = new URLSearchParams(location.search);
if (params.has('progress')) simTime = timeForProgress(clamp(Number(params.get('progress')) / 100), timeline);
if (params.has('time')) simTime = clamp(Number(params.get('time')), 0, 10000);
if (params.has('speed') && speeds.includes(Number(params.get('speed')))) speed = Number(params.get('speed'));
paused = params.get('paused') === '1';
if (params.get('xray') === '1') setCutawayState(true);
if (params.has('view')) controls.enterWalk(params.get('view'), false);
else updateModeUI('orbit');
updateAll(0); renderer.render(scene, camera);
requestAnimationFrame(frame);
setTimeout(() => ui.loading.classList.add('out'), 250);
setTimeout(() => ui.loading.remove(), 1100);

if (timeline.stalls.length) console.warn('Material schedule stalls:', timeline.stalls);
