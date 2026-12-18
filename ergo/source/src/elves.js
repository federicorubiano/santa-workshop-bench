import * as THREE from 'three';
import { MathUtils } from 'three';
import { Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ELF_HEIGHT = 1.45;
export const CARRY_HAND_HEIGHT = 0.94;

const TAU = Math.PI * 2;
const CENTER = CARRY_HAND_HEIGHT + 0.13;
const lookLocal = new Vector3();

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.82,
    metalness: options.metalness ?? 0,
    flatShading: true,
    emissive: options.emissive ?? color,
    emissiveIntensity: options.glow ?? 0.055,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    depthWrite: options.depthWrite ?? true,
    side: options.side ?? THREE.FrontSide
  });
}

function hatGeometry() {
  const n = 7;
  const rings = [[0.18, 0, 0], [0.166, 0.055, 0.006], [0.115, 0.122, 0.026]];
  const positions = [];
  const indices = [];
  for (const [radius, y, x] of rings) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      positions.push(x + Math.cos(a) * radius, y, Math.sin(a) * radius);
    }
  }
  const tip = positions.length / 3;
  positions.push(0.07, 0.165, 0.018);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const a = r * n + i;
      const b = r * n + next;
      const d = (r + 1) * n + i;
      const c = (r + 1) * n + next;
      indices.push(a, d, b, b, d, c);
    }
  }
  for (let i = 0; i < n; i++) indices.push(14 + i, tip, 14 + (i + 1) % n);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const G = {
  sphere: new THREE.SphereGeometry(1, 7, 5),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 7),
  box: new THREE.BoxGeometry(1, 1, 1),
  stone: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.27, 5, 10),
  hat: hatGeometry()
};

const M = {
  skin: [0xf0bd91, 0xe0a178, 0xb97150, 0x805039].map(c => material(c, { glow: 0.045 })),
  beard: [0xfff7e8, 0xeee6d8, 0xd8d2c6].map(c => material(c, { glow: 0.07 })),
  trim: material(0xf0d69a, { glow: 0.06 }),
  belt: material(0x4b2d21),
  boot: material(0x38271f),
  sole: material(0x211914),
  metal: material(0x77808a, { metalness: 0.55, roughness: 0.45 }),
  steel: material(0xb8c7c9, { metalness: 0.65, roughness: 0.35 }),
  gold: material(0xe4b84f, { metalness: 0.35, roughness: 0.5, glow: 0.08 }),
  wood: material(0x8a5732),
  darkWood: material(0x51331f),
  eye: material(0x17130f, { glow: 0.02 }),
  paper: material(0xeee4c8),
  stone: material(0x7f8586),
  glass: material(0x8ad6df, { transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide, glow: 0.16 }),
  sack: material(0xb59661),
  red: material(0xc94b45),
  blue: material(0x4f83aa)
};

const TUNICS = [
  [0x2e7d4f, 0x8fbd52, 0x27633f, 0x294a38],
  [0xa4353b, 0xe0ad4d, 0x8c2931, 0x4b3030],
  [0x39845a, 0xeee0a6, 0x2c6848, 0x314b3d],
  [0xb83d45, 0x68a85d, 0x92303a, 0x4a3032],
  [0x28664a, 0xd4674e, 0x24573f, 0x2d4137],
  [0xc34b42, 0xf0d394, 0xa63836, 0x513333]
].map(([cloth, trim, hat, leg]) => ({
  cloth: material(cloth),
  trim: material(trim),
  hat: material(hat),
  leg: material(leg)
}));

function randomFrom(seed) {
  let h = 2166136261;
  const text = String(seed ?? 1);
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function add(parent, geometry, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  parent.add(object);
  return object;
}

function mergeDirect(group) {
  const buckets = new Map();
  const meshes = [];
  for (const child of [...group.children]) {
    if (!child.isMesh) continue;
    child.updateMatrix();
    const material = Array.isArray(child.material) ? child.material[0] : child.material;
    const attributes = Object.entries(child.geometry.attributes).map(([name, attribute]) => `${name}:${attribute.itemSize}`).sort().join(',');
    const key = `${material.uuid}:${attributes}`;
    if (!buckets.has(key)) buckets.set(key, { material, geometries: [], nodes: [] });
    let geometry = child.geometry.clone();
    if (geometry.index) geometry = geometry.toNonIndexed();
    geometry.applyMatrix4(child.matrix);
    buckets.get(key).geometries.push(geometry);
    buckets.get(key).nodes.push(child);
    meshes.push(child);
  }
  for (const child of meshes) group.remove(child);
  for (const { material, geometries, nodes } of buckets.values()) {
    const geometry = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
    if (!geometry) {
      for (const node of nodes) group.add(node);
      continue;
    }
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);
    for (const node of nodes) node.geometry.dispose();
  }
}

function makeTool() {
  const root = new THREE.Group();
  const variants = {};
  const hammer = new THREE.Group();
  add(hammer, G.cylinder, M.wood, 0, -0.12, 0, 0.022, 0.24, 0.022);
  add(hammer, G.box, M.metal, 0, -0.24, 0, 0.15, 0.06, 0.06);
  add(hammer, G.box, M.steel, 0.075, -0.24, 0, 0.035, 0.07, 0.07);
  variants.hammer = hammer;

  const saw = new THREE.Group();
  add(saw, G.box, M.darkWood, 0, -0.05, 0.015, 0.065, 0.12, 0.05);
  add(saw, G.box, M.steel, 0, -0.09, 0.19, 0.018, 0.1, 0.34);
  for (let i = 0; i < 7; i++) add(saw, G.box, M.metal, 0, -0.145, 0.07 + i * 0.04, 0.022, 0.018, 0.014);
  variants.saw = saw;

  const shovel = new THREE.Group();
  add(shovel, G.cylinder, M.wood, 0, -0.25, 0, 0.018, 0.5, 0.018);
  add(shovel, G.torus, M.darkWood, 0, -0.015, 0, 0.035, 0.035, 0.018).rotation.x = Math.PI / 2;
  const blade = add(shovel, G.cylinder, M.metal, 0, -0.52, 0.015, 0.09, 0.025, 0.12);
  blade.rotation.x = -0.22;
  add(shovel, G.box, M.steel, 0, -0.535, 0.115, 0.14, 0.018, 0.035);
  variants.shovel = shovel;

  const clipboard = new THREE.Group();
  add(clipboard, G.box, M.darkWood, 0, -0.08, 0.035, 0.16, 0.21, 0.022);
  add(clipboard, G.box, M.paper, 0, -0.075, 0.05, 0.13, 0.16, 0.006);
  add(clipboard, G.box, M.metal, 0, 0.035, 0.055, 0.07, 0.025, 0.018);
  variants.clipboard = clipboard;

  for (const [name, variant] of Object.entries(variants)) {
    variant.name = name;
    root.add(variant);
  }
  root.userData.variants = variants;
  return root;
}

function makeLoads() {
  const root = new THREE.Group();
  const variants = {};
  const beam = new THREE.Group();
  add(beam, G.box, M.wood, 0, -0.055, 0, 0.84, 0.1, 0.11);
  add(beam, G.box, M.metal, -0.26, -0.055, 0, 0.025, 0.115, 0.12);
  add(beam, G.box, M.metal, 0.26, -0.055, 0, 0.025, 0.115, 0.12);
  variants.beam = beam;

  const stone = new THREE.Group();
  add(stone, G.stone, M.stone, 0, 0, 0, 0.18, 0.125, 0.15);
  variants.stone = stone;

  const crate = new THREE.Group();
  add(crate, G.box, M.wood, 0, 0, 0, 0.27, 0.24, 0.24);
  for (const x of [-0.115, 0.115]) add(crate, G.box, M.darkWood, x, 0, 0.125, 0.025, 0.25, 0.018);
  for (const y of [-0.1, 0.1]) add(crate, G.box, M.darkWood, 0, y, 0.13, 0.27, 0.025, 0.018);
  variants.crate = crate;

  const glass = new THREE.Group();
  add(glass, G.box, M.glass, 0, 0, 0, 0.31, 0.27, 0.025);
  for (const x of [-0.16, 0.16]) add(glass, G.box, M.metal, x, 0, 0, 0.018, 0.29, 0.035);
  for (const y of [-0.14, 0.14]) add(glass, G.box, M.metal, 0, y, 0, 0.33, 0.018, 0.035);
  variants.glass = glass;

  const sack = new THREE.Group();
  add(sack, G.sphere, M.sack, 0, -0.015, 0, 0.17, 0.18, 0.14);
  add(sack, G.cylinder, M.sack, 0, 0.16, 0, 0.055, 0.07, 0.05);
  add(sack, G.torus, M.belt, 0, 0.135, 0, 0.055, 0.055, 0.055).rotation.x = Math.PI / 2;
  variants.sack = sack;

  const toy = new THREE.Group();
  add(toy, G.box, M.red, 0, 0, 0, 0.2, 0.1, 0.1);
  add(toy, G.box, M.trim, 0.1, 0.08, 0, 0.08, 0.11, 0.08);
  add(toy, G.sphere, M.eye, 0.14, 0.1, 0.045, 0.012, 0.012, 0.012);
  for (const x of [-0.07, 0.07]) {
    for (const z of [-0.06, 0.06]) {
      const wheel = add(toy, G.cylinder, M.blue, x, -0.09, z, 0.045, 0.018, 0.045);
      wheel.rotation.z = Math.PI / 2;
    }
  }
  variants.toy = toy;

  for (const variant of Object.values(variants)) {
    variant.visible = false;
    root.add(variant);
  }
  root.userData.variants = variants;
  return root;
}

function defaultTool(role, random) {
  const value = String(role || '').toLowerCase();
  if (/saw|wood|lumber|carpenter/.test(value)) return 'saw';
  if (/dig|shovel|snow|miner/.test(value)) return 'shovel';
  if (/inspect|check|quality/.test(value)) return 'clipboard';
  if (/hammer|mason|builder|build|toy/.test(value)) return 'hammer';
  return ['hammer', 'saw', 'shovel'][Math.floor(random() * 3)];
}

function makeLimb(parent, side, skin, cloth, isArm) {
  const root = new THREE.Group();
  root.position.set(side * (isArm ? 0.215 : 0.105), isArm ? 0.26 : 0, 0);
  parent.add(root);
  if (isArm) {
    add(root, G.sphere, cloth, 0, -0.015, 0, 0.075, 0.085, 0.075);
    add(root, G.cylinder, cloth, 0, -0.09, 0, 0.065, 0.18, 0.065);
    const elbow = new THREE.Group();
    elbow.position.y = -0.18;
    root.add(elbow);
    add(elbow, G.sphere, skin, 0, 0, 0, 0.057, 0.057, 0.057);
    add(elbow, G.cylinder, skin, 0, -0.09, 0, 0.048, 0.18, 0.048);
    const wrist = new THREE.Group();
    wrist.position.y = -0.2;
    elbow.add(wrist);
    add(wrist, G.sphere, skin, 0, -0.015, 0.005, 0.06, 0.065, 0.055);
    return { root, elbow, wrist };
  }
  add(root, G.cylinder, cloth, 0, -0.1, 0, 0.075, 0.2, 0.075);
  const knee = new THREE.Group();
  knee.position.y = -0.21;
  root.add(knee);
  add(knee, G.sphere, cloth, 0, 0, 0, 0.064, 0.06, 0.064);
  add(knee, G.cylinder, cloth, 0, -0.085, 0, 0.056, 0.17, 0.056);
  const ankle = new THREE.Group();
  ankle.position.y = -0.18;
  knee.add(ankle);
  add(ankle, G.stone, M.boot, 0, -0.017, 0.045, 0.083, 0.047, 0.115);
  add(ankle, G.box, M.sole, 0, -0.06, 0.052, 0.15, 0.022, 0.2);
  add(ankle, G.sphere, M.boot, 0, -0.02, 0.112, 0.077, 0.04, 0.065);
  return { root, knee, ankle };
}

export function createElf({ seed = 1, role = 'builder' } = {}) {
  const random = randomFrom(`${seed}:${role}`);
  const palette = TUNICS[Math.floor(random() * TUNICS.length)];
  const skin = M.skin[Math.floor(random() * M.skin.length)];
  const beard = M.beard[Math.floor(random() * M.beard.length)];
  const root = new THREE.Group();
  root.name = `Elf_${role}`;

  const body = new THREE.Group();
  body.position.y = 0.68;
  root.add(body);
  add(body, G.sphere, palette.cloth, 0, 0.06, 0, 0.235 * (0.96 + random() * 0.08), 0.27, 0.165);
  add(body, G.cylinder, palette.cloth, 0, -0.15, 0, 0.22, 0.11, 0.16);
  add(body, G.cylinder, M.belt, 0, -0.03, 0, 0.236, 0.027, 0.172);
  add(body, G.box, M.gold, 0, -0.03, 0.17, 0.06, 0.052, 0.018);
  for (const y of [0.05, 0.13]) add(body, G.sphere, palette.trim, 0, y, 0.161, 0.018, 0.018, 0.012);
  add(body, G.cylinder, skin, 0, 0.31, 0, 0.055, 0.06, 0.055);
  add(body, G.sphere, palette.trim, -0.055, 0.285, 0.095, 0.06, 0.035, 0.035);
  add(body, G.sphere, palette.trim, 0.055, 0.285, 0.095, 0.06, 0.035, 0.035);

  const head = new THREE.Group();
  head.position.y = 0.36;
  head.rotation.order = 'YXZ';
  body.add(head);
  add(head, G.sphere, skin, 0, 0.135, 0, 0.17, 0.185, 0.16);
  for (const side of [-1, 1]) {
    add(head, G.sphere, skin, side * 0.164, 0.14, 0, 0.042, 0.058, 0.034);
    add(head, G.sphere, M.eye, side * 0.058, 0.175, 0.149, 0.018, 0.022, 0.014);
    add(head, G.sphere, palette.trim, side * 0.058, 0.207, 0.137, 0.034, 0.012, 0.012);
  }
  add(head, G.sphere, skin, 0, 0.12, 0.169, 0.04, 0.035, 0.05);
  add(head, G.stone, beard, 0, -0.005, 0.095, 0.14, 0.115, 0.075);
  const beardStyle = Math.floor(random() * 3);
  if (beardStyle === 0) add(head, G.stone, beard, 0, -0.085, 0.1, 0.085, 0.075, 0.06);
  if (beardStyle === 1) {
    add(head, G.stone, beard, -0.09, -0.035, 0.085, 0.07, 0.085, 0.06);
    add(head, G.stone, beard, 0.09, -0.035, 0.085, 0.07, 0.085, 0.06);
  }
  if (beardStyle === 2) add(head, G.stone, beard, 0, -0.045, 0.11, 0.12, 0.07, 0.065);
  for (const side of [-1, 1]) add(head, G.sphere, beard, side * 0.035, 0.085, 0.163, 0.048, 0.025, 0.025);
  add(head, G.cylinder, palette.hat, 0, 0.252, 0, 0.195, 0.018, 0.175);
  add(head, G.hat, palette.hat, 0, 0.245, 0);
  add(head, G.cylinder, palette.trim, 0, 0.27, 0, 0.172, 0.018, 0.156);

  const armL = makeLimb(body, -1, skin, palette.cloth, true);
  const armR = makeLimb(body, 1, skin, palette.cloth, true);
  const legL = makeLimb(root, -1, skin, palette.leg, false);
  const legR = makeLimb(root, 1, skin, palette.leg, false);
  legL.root.position.y = legR.root.position.y = 0.47;
  mergeDirect(body);
  mergeDirect(head);

  const tool = makeTool();
  tool.position.set(0, -0.02, 0.015);
  armR.wrist.add(tool);
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, CENTER, 0.37);
  root.add(carryAnchor);
  const loads = makeLoads();
  carryAnchor.add(loads);

  const rest = {
    bodyY: 0.68, bodyX: 0, bodyZ: 0, breathe: 0,
    headX: 0, headY: 0,
    armL: { x: -0.12, y: 0, z: -0.14, e: -0.22 },
    armR: { x: -0.1, y: 0, z: 0.14, e: -0.2 },
    legL: { x: 0, z: -0.025, k: 0, a: 0 },
    legR: { x: 0, z: 0.025, k: 0, a: 0 },
    anchorX: 0, anchorY: CENTER, anchorZ: 0.37, anchorRX: 0,
    toolX: 0, toolY: 0, toolZ: 0
  };
  const current = JSON.parse(JSON.stringify(rest));
  const target = JSON.parse(JSON.stringify(rest));
  const roleTool = defaultTool(role, random);
  for (const [name, variant] of Object.entries(tool.userData.variants)) variant.visible = name === roleTool;
  root.userData.parts = { armL: armL.root, armR: armR.root, legL: legL.root, legR: legR.root, body, head, tool, carryAnchor };
  root.userData.role = role;
  root.userData.seed = seed;
  root.userData.elf = {
    roleTool, rest, current, target, armL, armR, legL, legR, loads,
    phase: random() * TAU, actionKey: '', actionTime: 0, time: 0,
    look: new Vector3()
  };
  root.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return root;
}

function resetTarget(data, time) {
  const { rest: r, target: p } = data;
  p.bodyY = r.bodyY + Math.sin(time * 2) * 0.004;
  p.bodyX = 0;
  p.bodyZ = Math.sin(time * 0.7) * 0.008;
  p.breathe = Math.sin(time * 2) * 0.008;
  p.headX = Math.sin(time * 0.6) * 0.025;
  p.headY = Math.sin(time * 0.43) * 0.06;
  for (const key of ['armL', 'armR', 'legL', 'legR']) Object.assign(p[key], r[key]);
  p.anchorX = 0;
  p.anchorY = CENTER;
  p.anchorZ = 0.37;
  p.anchorRX = 0;
  p.toolX = p.toolY = p.toolZ = 0;
  p.armL.x += Math.sin(time * 1.3) * 0.018;
  p.armR.x += Math.sin(time * 1.3 + 1) * 0.018;
}

function walkPose(p, phase, amount) {
  const swing = Math.sin(phase);
  const opposite = Math.sin(phase + Math.PI);
  p.legL.x = swing * 0.55 * amount;
  p.legR.x = opposite * 0.55 * amount;
  p.legL.k = Math.max(0, -Math.cos(phase)) * 0.62 * amount;
  p.legR.k = Math.max(0, Math.cos(phase)) * 0.62 * amount;
  p.legL.a = -p.legL.x * 0.45 - p.legL.k * 0.55;
  p.legR.a = -p.legR.x * 0.45 - p.legR.k * 0.55;
  p.bodyY += Math.abs(Math.cos(phase)) * 0.024 * amount;
  p.bodyX = 0.045;
  p.bodyZ = swing * 0.022 * amount;
  return swing;
}

function carryArms(p) {
  p.armL.x = -1.08;
  p.armR.x = -1.08;
  p.armL.z = 0.08;
  p.armR.z = -0.08;
  p.armL.e = p.armR.e = -0.8;
  p.bodyX = -0.04;
  p.toolX = 1.75;
}

export function updateElf(elf, dt = 1 / 60, state = {}) {
  const data = elf?.userData?.elf;
  if (!data) return elf;
  const step = Math.min(Math.max(dt || 0, 0), 0.1);
  const mode = state.mode || 'idle';
  const load = state.load || 'none';
  const speed = Number.isFinite(state.speed) ? Math.max(0, state.speed) : 0;
  const time = Number.isFinite(state.time) ? state.time : data.time + step;
  data.time = time;
  const key = `${mode}:${load}`;
  if (data.actionKey !== key) {
    data.actionKey = key;
    data.actionTime = 0;
  } else data.actionTime += step;

  const p = data.target;
  resetTarget(data, time);
  const moving = mode === 'walk' || (mode === 'carry' && speed > 0.05);
  const walkAmount = moving
    ? MathUtils.clamp(speed > 0 ? speed / 1.2 : mode === 'walk' ? 0.8 : 0, 0, 1)
    : 0;
  if (moving && walkAmount > 0) {
    data.phase += step * (5.2 + walkAmount * 2.3);
    walkPose(p, data.phase, walkAmount);
  }

  const hasLoad = load !== 'none';
  const carrying = mode === 'carry' || (hasLoad && !['hammer', 'saw', 'shovel', 'inspect', 'place'].includes(mode));
  if (carrying) {
    carryArms(p);
    p.anchorY += p.bodyY - 0.68;
    if (mode === 'walk' && !hasLoad) {
      p.armL.x = -0.12 - Math.sin(data.phase) * 0.45 * walkAmount;
      p.armR.x = -0.1 + Math.sin(data.phase) * 0.45 * walkAmount;
      p.armL.z = -0.14;
      p.armR.z = 0.14;
      p.armL.e = p.armR.e = -0.28;
      p.toolX = 0;
    }
  } else if (mode === 'walk') {
    const swing = Math.sin(data.phase) * 0.48 * walkAmount;
    p.armL.x = -0.12 - swing;
    p.armR.x = -0.1 + swing;
    p.armL.e = p.armR.e = -0.3;
  }

  if (mode === 'hammer') {
    const top = Math.pow(0.5 + 0.5 * Math.cos(data.actionTime * 7.5), 1.3);
    p.armR.x = -0.35 - top * 1.2;
    p.armR.e = -0.25 - top * 0.2;
    p.armR.z = 0.12;
    p.armL.x = -0.65;
    p.armL.e = -1.05;
    p.armL.z = -0.18;
    p.bodyX = 0.12 + (1 - top) * 0.05;
    p.headX = 0.25;
    p.toolX = -(p.armR.x + p.armR.e) * 0.45;
  } else if (mode === 'saw') {
    const stroke = Math.sin(data.actionTime * 8);
    p.armR.x = -0.48 + stroke * 0.16;
    p.armR.e = -0.32 + stroke * 0.1;
    p.armL.x = -0.55;
    p.armL.e = -0.65;
    p.bodyX = 0.18;
    p.headX = 0.28;
    p.toolX = -(p.armR.x + p.armR.e);
  } else if (mode === 'shovel') {
    const lift = 0.5 + 0.5 * Math.sin(data.actionTime * 5);
    p.armR.x = p.armL.x = -0.3 - lift * 0.65;
    p.armR.e = p.armL.e = -0.25 - lift * 0.35;
    p.armR.z = 0.08;
    p.armL.z = -0.08;
    p.bodyX = 0.2 + lift * 0.14;
    p.bodyY = 0.64;
    p.headX = 0.25;
    p.legL.x = p.legR.x = -0.18;
    p.legL.k = p.legR.k = 0.3;
    p.toolX = -(p.armR.x + p.armR.e);
  } else if (mode === 'place') {
    const place = MathUtils.smoothstep(data.actionTime, 0.15, 1.15);
    carryArms(p);
    p.armL.x = p.armR.x = -1.08 + place * 0.68;
    p.armL.e = p.armR.e = -0.8 + place * 0.55;
    p.bodyX = -0.04 + place * 0.42;
    p.bodyY = 0.68 - place * 0.11;
    p.legL.x = p.legR.x = -0.35 * place;
    p.legL.k = p.legR.k = 0.65 * place;
    p.legL.a = p.legR.a = -0.2 * place;
    const restHeight = { beam: 0.07, stone: 0.13, crate: 0.14, glass: 0.16, sack: 0.17, toy: 0.14 }[load] ?? 0.15;
    p.anchorY = MathUtils.lerp(CENTER, restHeight, place);
    p.anchorZ = MathUtils.lerp(0.37, 0.59, place);
    p.toolX = MathUtils.lerp(1.75, 0.4, place);
  } else if (mode === 'inspect') {
    p.armR.x = -0.85;
    p.armR.e = -1.15;
    p.armR.z = 0.12;
    p.armL.x = -0.35;
    p.armL.e = -0.5;
    p.headY = Math.sin(data.actionTime * 0.7) * 0.4;
    p.headX = 0.12;
    p.toolX = 0.65;
  }

  if (state.lookAt && Number.isFinite(state.lookAt.x) && Number.isFinite(state.lookAt.y) && Number.isFinite(state.lookAt.z)) {
    elf.updateMatrixWorld(true);
    lookLocal.copy(state.lookAt);
    elf.worldToLocal(lookLocal);
    const distance = Math.max(0.05, Math.hypot(lookLocal.x, lookLocal.z));
    p.headY = MathUtils.clamp(Math.atan2(lookLocal.x, lookLocal.z), -1.05, 1.05);
    p.headX = MathUtils.clamp(-Math.atan2(lookLocal.y - 1.17, distance), -0.35, 0.45);
  }

  const variants = data.loads.userData.variants;
  const showLoad = hasLoad && !['hammer', 'saw', 'shovel', 'inspect'].includes(mode);
  for (const [name, variant] of Object.entries(variants)) variant.visible = showLoad && name === load;
  data.loads.visible = showLoad;
  const toolName = mode === 'hammer' ? 'hammer'
    : mode === 'saw' ? 'saw'
      : mode === 'shovel' ? 'shovel'
        : mode === 'inspect' ? 'clipboard'
          : data.roleTool;
  for (const [name, variant] of Object.entries(elf.userData.parts.tool.userData.variants)) variant.visible = name === toolName;

  const blend = 1 - Math.exp(-step * 14);
  const c = data.current;
  for (const key of ['bodyY', 'bodyX', 'bodyZ', 'breathe', 'headX', 'headY', 'anchorX', 'anchorY', 'anchorZ', 'anchorRX', 'toolX', 'toolY', 'toolZ']) {
    c[key] = MathUtils.lerp(c[key], p[key], blend);
  }
  for (const key of ['armL', 'armR', 'legL', 'legR']) {
    for (const joint of Object.keys(c[key])) c[key][joint] = MathUtils.lerp(c[key][joint], p[key][joint], blend);
  }

  const parts = elf.userData.parts;
  parts.body.position.y = c.bodyY;
  parts.body.rotation.set(c.bodyX, 0, c.bodyZ);
  parts.body.scale.set(1 + c.breathe * 0.35, 1 + c.breathe, 1 + c.breathe * 0.5);
  parts.head.rotation.set(c.headX, c.headY, 0);
  for (const key of ['armL', 'armR']) {
    const limb = data[key];
    limb.root.rotation.set(c[key].x, c[key].y, c[key].z);
    limb.elbow.rotation.x = c[key].e;
  }
  for (const key of ['legL', 'legR']) {
    const limb = data[key];
    limb.root.rotation.set(c[key].x, 0, c[key].z);
    limb.knee.rotation.x = c[key].k;
    limb.ankle.rotation.x = c[key].a;
  }
  parts.carryAnchor.position.set(c.anchorX, c.anchorY, c.anchorZ);
  parts.carryAnchor.rotation.x = c.anchorRX;
  parts.tool.rotation.set(c.toolX, c.toolY, c.toolZ);
  return elf;
}