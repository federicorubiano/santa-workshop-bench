import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import './styles.css';
import { createEnvironment, WORLD } from './world.js';
import { Construction } from './construction.js';
import { DeliverySystem } from './delivery.js';
import { WorkshopSimulation } from './logistics.js';
import { FirstPersonController } from './navigation.js';
import { createWalkability } from './navigationConfig.js';
import { setXray } from './sceneKit.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(43, window.innerWidth / window.innerHeight, 0.06, 300);
const defaultPosition = new THREE.Vector3(26, 19, 31);
const defaultTarget = new THREE.Vector3(-1, 0, -3);
camera.position.copy(defaultPosition);

const orbit = new OrbitControls(camera, canvas);
orbit.target.copy(defaultTarget);
orbit.enableDamping = true;
orbit.dampingFactor = 0.065;
orbit.minDistance = 9;
orbit.maxDistance = 92;
orbit.maxPolarAngle = Math.PI * 0.485;
orbit.minPolarAngle = 0.16;
orbit.panSpeed = 0.7;
orbit.rotateSpeed = 0.62;
orbit.update();

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.inset = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
document.getElementById('labels').appendChild(labelRenderer.domElement);

const environment = createEnvironment(scene);
const construction = new Construction(scene);
let simulation;
const delivery = new DeliverySystem(scene, environment, construction.deliveryPlan, (arrival) => simulation.queueDelivery(arrival));
simulation = new WorkshopSimulation(scene, environment, construction, delivery);
const firstPerson = new FirstPersonController({
  camera,
  domElement: canvas,
  getGroundHeight: (x, z, current) => walkability.getGroundHeight(x, z, current),
  canOccupy: (x, z, radius) => walkability.canOccupy(x, z, radius),
  onLockChange: () => updateModeUI()
});
const walkability = createWalkability(construction, firstPerson);

const labels = [];
function addMapLabel(title, subtitle, position, visibleWhen = () => true) {
  const element = document.createElement('div');
  element.className = 'map-label';
  const text = document.createElement('span');
  text.textContent = title;
  const small = document.createElement('small');
  small.textContent = subtitle;
  element.append(text, small);
  const label = new CSS2DObject(element);
  label.position.copy(position);
  label.visible = false;
  scene.add(label);
  labels.push({ label, visibleWhen });
}

addMapLabel('Entrance', 'covered ramp', new THREE.Vector3(9, 4.4, 9.5), () => true);
addMapLabel('Lower workshop', 'assembly · −4.5 m', new THREE.Vector3(1, -1.1, -4), () => construction.progress > 0.2);
addMapLabel('West vault', 'toy storage', new THREE.Vector3(-14, -1, -4), () => construction.groupComplete('westLine'));
addMapLabel('North vault', 'gift reserve', new THREE.Vector3(2, -1, -17.5), () => construction.groupComplete('northLine'));

const ui = {
  phase: document.getElementById('phase'),
  percent: document.getElementById('percent'),
  fill: document.getElementById('progress-fill'),
  speed: document.getElementById('speed'),
  xray: document.getElementById('xray'),
  fp: document.getElementById('first-person'),
  reset: document.getElementById('reset'),
  activity: document.getElementById('activity'),
  stores: document.getElementById('stores'),
  levelNav: document.getElementById('level-nav'),
  location: document.getElementById('location'),
  crosshair: document.getElementById('crosshair'),
  hint: document.getElementById('hint')
};

const speeds = [1, 2, 4, 8, 16];
let speed = 1;
let running = true;
let transparent = false;
let savedView = null;
let hudTimer = 0;
let elapsed = 0;

function setSpeed(value) {
  speed = value;
  ui.speed.textContent = `${speed}×`;
  ui.speed.title = `Simulation speed ${speed}×`;
}

function setTransparent(enabled) {
  transparent = enabled;
  setXray(enabled);
  ui.xray.classList.toggle('active', enabled);
  ui.xray.setAttribute('aria-pressed', String(enabled));
  ui.levelNav.classList.toggle('visible', enabled && !firstPerson.active);
  for (const entry of labels) entry.label.visible = enabled && !firstPerson.active && entry.visibleWhen();
}

function enterFirstPerson(position = new THREE.Vector3(-2, 0, 8), yaw = 0) {
  if (firstPerson.active) return;
  savedView = { position: camera.position.clone(), target: orbit.target.clone() };
  orbit.enabled = false;
  firstPerson.enter(position, yaw, true);
  updateModeUI();
}

function exitFirstPerson() {
  if (!firstPerson.active) return;
  firstPerson.exit();
  orbit.enabled = true;
  if (savedView) {
    camera.position.copy(savedView.position);
    orbit.target.copy(savedView.target);
    orbit.update();
  }
  updateModeUI();
}

function updateModeUI() {
  const active = firstPerson.active;
  document.body.classList.toggle('first-person', active);
  ui.fp.classList.toggle('active', active);
  ui.fp.setAttribute('aria-pressed', String(active));
  ui.fp.querySelector('span').textContent = active ? 'Exit walking' : 'First person';
  ui.crosshair.classList.toggle('hidden', !active);
  ui.location.classList.toggle('hidden', !active);
  ui.levelNav.classList.toggle('visible', transparent && !active);
  if (active) {
    ui.hint.textContent = 'WASD walk · Mouse look · Shift brisk · Esc release';
  } else {
    ui.hint.innerHTML = 'Drag to orbit <b>·</b> Scroll to zoom <b>·</b> Right-drag to pan';
  }
}

function focusLevel(level) {
  if (firstPerson.active) return;
  const views = {
    surface: { position: new THREE.Vector3(26, 19, 31), target: new THREE.Vector3(-1, 0, -3) },
    lower: { position: new THREE.Vector3(20, 10, 19), target: new THREE.Vector3(1, -4.2, -4) },
    vaults: { position: new THREE.Vector3(19, 9, 6), target: new THREE.Vector3(-3, -4.2, -11) }
  };
  const view = views[level];
  camera.position.copy(view.position);
  orbit.target.copy(view.target);
  orbit.update();
}

ui.speed.addEventListener('click', () => {
  const index = speeds.indexOf(speed);
  setSpeed(speeds[(index + 1) % speeds.length]);
});
ui.xray.addEventListener('click', () => setTransparent(!transparent));
ui.fp.addEventListener('click', () => firstPerson.active ? exitFirstPerson() : enterFirstPerson());
ui.reset.addEventListener('click', () => {
  window.location.href = window.location.pathname;
});
for (const button of document.querySelectorAll('#level-nav button')) {
  button.addEventListener('click', () => focusLevel(button.dataset.level));
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.code === 'KeyT') setTransparent(!transparent);
  if (event.code === 'KeyF') firstPerson.active ? exitFirstPerson() : enterFirstPerson();
  if (event.code === 'Escape' && firstPerson.active && !document.pointerLockElement) exitFirstPerson();
});

function formatStores() {
  const values = simulation.stock;
  const parts = [];
  for (const [key, label] of [['timber', 'Timber'], ['stone', 'Stone'], ['iron', 'Iron'], ['glass', 'Glass'], ['coal', 'Coal'], ['toys', 'Toys']]) {
    if (values[key] > 0) parts.push(`${label} ${values[key]}`);
  }
  return parts.length ? `Stores · ${parts.join(' · ')}` : 'Awaiting the first sleigh';
}

function updateHUD() {
  const progress = construction.progress;
  ui.phase.textContent = construction.currentPhase();
  ui.percent.textContent = `${Math.floor(progress * 100)}%`;
  ui.fill.style.width = `${Math.min(100, progress * 100)}%`;
  const debug = simulation.debug;
  const activeDelivery = delivery.active.find((item) => item.state === 'docked' || item.state === 'approach');
  if (progress >= 1) ui.activity.textContent = 'All stations operational';
  else if (activeDelivery?.state === 'docked') ui.activity.textContent = `Sleigh at anchor · ${activeDelivery.remaining} bundles to unload`;
  else if (activeDelivery?.state === 'approach') ui.activity.textContent = 'Sleigh inbound · materials for the next build stage';
  else ui.activity.textContent = `${debug.activeAgents} elves assigned · ${debug.idle} ready for work`;
  ui.stores.textContent = formatStores();
  if (firstPerson.active) {
    const location = walkability.locationAt(firstPerson.position);
    ui.location.querySelector('b').textContent = location;
  }
  for (const entry of labels) entry.label.visible = transparent && !firstPerson.active && entry.visibleWhen();
}

function fastForward(target) {
  const step = 1 / 20;
  let guard = 0;
  while (construction.progress < target - 0.00001 && simulation.time < 1200 && guard < 30000) {
    delivery.update(step, simulation.time);
    simulation.update(step);
    guard++;
  }
  environment.update(0.016, simulation.time);
  construction.scaffolding.visible = construction.progress > 0.12 && construction.progress < 0.84;
  environment.setSmokeActive(construction.taskMap.get('stove')?.complete);
  updateHUD();
}

const params = new URLSearchParams(window.location.search);
if (params.has('speed')) {
  const requested = Number(params.get('speed'));
  if (speeds.includes(requested)) setSpeed(requested);
}
if (params.has('paused')) running = false;
const requestedProgress = params.has('progress') ? THREE.MathUtils.clamp(Number(params.get('progress')), 0, 1) : null;
if (requestedProgress !== null && Number.isFinite(requestedProgress) && requestedProgress > 0) fastForward(requestedProgress);
if (params.get('xray') === '1') setTransparent(true);
if (params.get('fp') === '1') {
  savedView = { position: camera.position.clone(), target: orbit.target.clone() };
  orbit.enabled = false;
  const position = new THREE.Vector3(
    Number(params.get('x') ?? -2),
    Number(params.get('y') ?? 0),
    Number(params.get('z') ?? 8)
  );
  firstPerson.setView(position, Number(params.get('yaw') ?? 0), Number(params.get('pitch') ?? 0));
  updateModeUI();
}

const clock = new THREE.Clock();
function animate() {
  const realDt = Math.min(clock.getDelta(), 0.06);
  elapsed += realDt;
  if (running) {
    let remaining = realDt * speed;
    let steps = 0;
    while (remaining > 0.00001 && steps < 40) {
      const step = Math.min(remaining, 1 / 20);
      delivery.update(step, simulation.time);
      simulation.update(step);
      remaining -= step;
      steps++;
    }
  }
  environment.update(realDt, simulation.time);
  construction.scaffolding.visible = construction.progress > 0.12 && construction.progress < 0.84;
  environment.setSmokeActive(construction.taskMap.get('stove')?.complete);
  if (firstPerson.active) firstPerson.update(realDt);
  else orbit.update();
  hudTimer -= realDt;
  if (hudTimer <= 0) {
    updateHUD();
    hudTimer = 0.15;
  }
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

window.__workshop = {
  get progress() { return construction.progress; },
  get time() { return simulation.time; },
  get paused() { return !running; },
  set paused(value) { running = !value; },
  get speed() { return speed; },
  setSpeed,
  setTransparent,
  focusLevel,
  setFirstPerson(position, yaw = 0, pitch = 0) {
    savedView = { position: camera.position.clone(), target: orbit.target.clone() };
    orbit.enabled = false;
    firstPerson.setView(position, yaw, pitch);
    updateModeUI();
  },
  exitFirstPerson,
  get firstPerson() {
    return { active: firstPerson.active, position: firstPerson.position, yaw: firstPerson.yaw, location: walkability.locationAt(firstPerson.position) };
  },
  fastForward,
  setProgress(value) { fastForward(THREE.MathUtils.clamp(value, 0, 1)); },
  get stats() {
    return {
      progress: construction.progress,
      time: simulation.time,
      phase: construction.currentPhase(),
      tasks: construction.completedCount,
      totalTasks: construction.tasks.length,
      simulation: simulation.debug,
      delivery: delivery.debug,
      required: construction.requiredTotals
    };
  },
  get invisibleBuilt() {
    return construction.tasks.filter((task) => task.complete && task.object && !task.object.visible).map((task) => task.id);
  },
  get taskStates() {
    return construction.tasks.map((task) => ({ id: task.id, group: task.group, complete: task.complete, assigned: task.assigned, progress: task.progress, visible: task.object?.visible ?? null }));
  },
  groundAt(x, z, y = 0) { return walkability.getGroundHeight(x, z, y); },
  canStand(x, z) { return walkability.canOccupy(x, z, 0.32); },
  get scene() { return scene; },
  get camera() { return camera; },
  get orbit() { return orbit; }
};

updateHUD();
renderer.render(scene, camera);
labelRenderer.render(scene, camera);
requestAnimationFrame(() => {
  document.getElementById('loading').classList.add('done');
  window.__workshopReady = true;
});