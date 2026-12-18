import { CatmullRomCurve3, Color, Group, Mesh, MeshStandardMaterial, PointLight, Vector3 } from 'three';
import { BoxGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, SphereGeometry, TorusGeometry, TubeGeometry } from 'three';
import { MathUtils, Shape } from 'three';

export const SLEIGH_LENGTH = 5.4;
export const SLEIGH_WIDTH = 2.1;
const BED = 0.65;
const G = {
  box: new BoxGeometry(1, 1, 1),
  ball: new SphereGeometry(1, 16, 12),
  cyl: new CylinderGeometry(1, 1, 1, 10),
  cone: new ConeGeometry(1, 1, 12),
  rock: new DodecahedronGeometry(1, 0),
  ring: new TorusGeometry(1, 0.07, 7, 24)
};
const INFO = {
  timber: [0.56, 1.95, 0.32],
  stone: [0.66, 0.64, 0.62],
  iron: [0.64, 0.68, 0.5],
  glass: [0.68, 0.5, 1.04],
  coal: [0.66, 0.64, 0.58],
  toys: [0.66, 0.64, 0.76]
};
const CM = {
  wood: [0x8a5730, 0xa86f3d, 0x744526].map(c => new MeshStandardMaterial({ color: c, roughness: 0.88 })),
  strap: new MeshStandardMaterial({ color: 0x34291f, roughness: 0.85 }),
  stone: [0x7c8587, 0x969c98, 0x626d72].map(c => new MeshStandardMaterial({ color: c, roughness: 0.96, flatShading: true })),
  iron: new MeshStandardMaterial({ color: 0x30383e, roughness: 0.36, metalness: 0.84 }),
  iron2: new MeshStandardMaterial({ color: 0x718087, roughness: 0.3, metalness: 0.9 }),
  crate: new MeshStandardMaterial({ color: 0x795033, roughness: 0.9 }),
  crate2: new MeshStandardMaterial({ color: 0xa47446, roughness: 0.87 }),
  glass: new MeshStandardMaterial({ color: 0x9edce8, emissive: 0x286473, emissiveIntensity: 0.6, transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false, side: 2 }),
  frame: new MeshStandardMaterial({ color: 0x493528, roughness: 0.7 }),
  sack: new MeshStandardMaterial({ color: 0x493d31, roughness: 1, flatShading: true }),
  coal: new MeshStandardMaterial({ color: 0x15191b, roughness: 0.82, flatShading: true }),
  red: new MeshStandardMaterial({ color: 0xa83236, roughness: 0.68 }),
  green: new MeshStandardMaterial({ color: 0x27634d, roughness: 0.68 }),
  gold: new MeshStandardMaterial({ color: 0xd5aa45, roughness: 0.42, metalness: 0.35 })
};

function random(seed) {
  let h = 2166136261;
  const s = String(seed ?? 'sleigh');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function part(parent, geo, material, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
  const m = new Mesh(geo, material);
  m.position.set(...p);
  m.scale.set(...s);
  m.rotation.set(...r);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (p, s, q, m) => part(p, G.box, m, q, s);
const ball = (p, s, q, m) => part(p, G.ball, m, q, s);
function rod(parent, a, b, radius, material, sides = 8) {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const m = part(parent, new CylinderGeometry(radius, radius, d.length(), sides), material, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  return m;
}
function tube(parent, points, radius, material, segments = 36) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'centripetal');
  return part(parent, new TubeGeometry(curve, segments, radius, 7, false), material);
}
function materials(color, accent, rng) {
  const body = new Color(color);
  const trim = new Color(accent);
  const coats = [0x7a4c30, 0x8b5a38, 0x684333, 0x936344];
  const coat = new Color(coats[Math.floor(rng() * coats.length)]);
  const standard = (c, roughness = 0.8, metalness = 0) => new MeshStandardMaterial({ color: c, roughness, metalness });
  return {
    body: standard(body, 0.55, 0.08), dark: standard(body.clone().multiplyScalar(0.5), 0.65),
    trim: standard(trim, 0.28, 0.72), trim2: standard(trim.clone().multiplyScalar(0.78), 0.4, 0.58),
    wood: standard(0x57311f, 0.8), wood2: standard(0x93603a, 0.76),
    iron: standard(0x252b30, 0.42, 0.75), leather: standard(0x38231b, 0.9),
    leather2: standard(0x68412c, 0.84), coat: standard(coat, 0.94),
    coat2: standard(coat.clone().multiplyScalar(1.22), 0.94), coat3: standard(coat.clone().multiplyScalar(0.66), 0.96),
    hoof: standard(0x211c19, 0.78), antler: standard(0xc4a274, 0.82),
    eye: standard(0x090807, 0.16), nose: standard(0x241b18, 0.5),
    glow: new MeshStandardMaterial({ color: 0xffd487, emissive: 0xff9d35, emissiveIntensity: 2.8, transparent: true, opacity: 0.82 })
  };
}
function panel(front = false) {
  const s = new Shape();
  if (front) {
    s.moveTo(-0.82, 0.61); s.lineTo(0.82, 0.61); s.lineTo(0.82, 1.13);
    s.quadraticCurveTo(0.78, 1.34, 0.47, 1.4);
    s.quadraticCurveTo(0, 1.55, -0.47, 1.4);
    s.quadraticCurveTo(-0.78, 1.34, -0.82, 1.13);
  } else {
    s.moveTo(-1.82, 0.61); s.lineTo(1.34, 0.61); s.lineTo(1.48, 1.16);
    s.quadraticCurveTo(1.38, 1.34, 1.02, 1.3); s.lineTo(-1.34, 1.08);
    s.quadraticCurveTo(-1.62, 1.09, -1.72, 1.31);
    s.quadraticCurveTo(-1.91, 1.34, -1.94, 1.1);
  }
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: front ? 0.11 : 0.09, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.022, bevelThickness: 0.022 });
  if (front) g.translate(0, 0, -0.055);
  else { g.rotateY(-Math.PI / 2); g.translate(0.045, 0, 0); }
  return g;
}
function lantern(mats) {
  const g = new Group();
  part(g, G.cyl, mats.trim, [0, 0.19, 0], [0.17, 0.055, 0.17]);
  part(g, G.cone, mats.trim, [0, 0.27, 0], [0.19, 0.13, 0.19]);
  part(g, G.cyl, mats.trim, [0, -0.19, 0], [0.17, 0.055, 0.17]);
  part(g, G.cyl, mats.glow, [0, 0, 0], [0.125, 0.31, 0.125]);
  for (const y of [-0.15, 0.15]) part(g, G.ring, mats.trim, [0, y, 0], [0.14, 0.14, 0.14], [Math.PI / 2, 0, 0]);
  for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) rod(g, [x, -0.16, z], [x, 0.19, z], 0.014, mats.trim, 6);
  const light = new PointLight(0xffb45c, 7, 5.5, 2);
  g.add(light);
  g.userData.light = light;
  return g;
}
function reindeer(mats, x, index, rng) {
  const a = new Group();
  a.position.set(x, 0, 5.5);
  const phase = index * Math.PI + rng() * 0.4;
  ball(a, [0.38, 0.47, 0.72], [0, 1.28, 0], mats.coat);
  ball(a, [0.35, 0.44, 0.38], [0, 1.3, 0.55], mats.coat);
  ball(a, [0.26, 0.19, 0.36], [0, 1.04, 0.12], mats.coat2);
  ball(a, [0.14, 0.13, 0.2], [0, 1.66, -0.87], mats.coat2);
  rod(a, [0, 1.48, 0.48], [0, 1.91, 0.88], 0.23, mats.coat, 12);
  rod(a, [0, 1.47, -0.62], [0, 1.65, -0.9], 0.11, mats.coat3, 8);
  const head = new Group();
  head.position.set(0, 1.94, 0.88);
  a.add(head);
  ball(head, [0.25, 0.27, 0.39], [0, 0, 0.17], mats.coat);
  ball(head, [0.2, 0.155, 0.25], [0, -0.07, 0.49], mats.coat2);
  ball(head, [0.145, 0.105, 0.085], [0, -0.055, 0.7], mats.nose);
  for (const side of [-1, 1]) {
    ball(head, [0.034, 0.038, 0.025], [side * 0.205, 0.075, 0.34], mats.eye);
    part(head, G.cone, mats.coat3, [side * 0.21, 0.28, -0.015], [0.095, 0.25, 0.075], [0, 0, side * -0.55]);
    tube(head, [[side * 0.12, 0.22, 0.02], [side * 0.2, 0.5, -0.04], [side * 0.3, 0.76, 0.02], [side * 0.27, 1.02, 0.14], [side * 0.38, 1.19, 0.2]], 0.026, mats.antler, 18);
    rod(head, [side * 0.2, 0.5, -0.04], [side * 0.4, 0.62, -0.2], 0.022, mats.antler, 6);
    rod(head, [side * 0.27, 0.73, 0.01], [side * 0.08, 0.88, 0.23], 0.02, mats.antler, 6);
    rod(head, [side * 0.28, 0.93, 0.1], [side * 0.51, 0.99, 0.08], 0.018, mats.antler, 6);
  }
  const harness = new Group();
  a.add(harness);
  box(harness, [0.65, 0.075, 0.64], [0, 1.7, -0.12], mats.leather2);
  box(harness, [0.69, 0.025, 0.68], [0, 1.744, -0.12], mats.trim2);
  for (const z of [-0.37, 0.31]) {
    part(harness, G.ring, mats.leather, [0, 1.3, z], [0.405, 0.49, 0.405]);
    part(harness, G.ring, mats.trim2, [0, 1.3, z + 0.035], [0.41, 0.495, 0.41]);
  }
  for (const side of [-1, 1]) {
    rod(harness, [side * 0.37, 1.65, -0.36], [side * 0.38, 1.2, -0.36], 0.022, mats.trim, 6);
    rod(harness, [side * 0.39, 1.62, 0.31], [side * 0.38, 1.13, 0.31], 0.022, mats.trim, 6);
  }
  const legs = [];
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const pivot = new Group();
    pivot.position.set(side * 0.22, 0.98, front ? 0.47 : -0.46);
    a.add(pivot);
    part(pivot, G.cyl, mats.coat3, [0, -0.22, 0], [0.075, 0.44, 0.075]);
    const knee = new Group();
    knee.position.y = -0.44;
    pivot.add(knee);
    part(knee, G.cyl, mats.coat3, [0, -0.21, 0], [0.05, 0.42, 0.05]);
    box(knee, [0.13, 0.12, 0.2], [0, -0.45, 0.035], mats.hoof);
    legs.push({ pivot, knee, front, phase: (front ? 0 : Math.PI) + (side === 1 ? 0.45 : Math.PI + 0.45) });
  }
  a.userData = { head, harness, legs, phase, index };
  return a;
}
function reins(root, mats, x) {
  const g = new Group();
  for (const side of [-1, 1]) {
    tube(g, [[x + side * 0.15, 1.9, 6.92], [x + side * 0.2, 1.7, 6.25], [x * 0.85 + side * 0.34, 1.36, 4.2], [x * 0.55, 1.19, 1.55]], 0.016, mats.leather);
    tube(g, [[x + side * 0.37, 1.43, 5.82], [x + side * 0.46, 1.13, 4.75], [x * 0.8 + side * 0.28, 0.83, 3.1], [x * 0.65, 0.72, 1.48]], 0.019, mats.leather2);
  }
  root.add(g);
  return g;
}
function cargoItem(type) {
  const g = new Group();
  if (type === 'timber') {
    for (let i = 0; i < 7; i++) {
      const row = i < 4 ? 0 : 1, n = row ? 3 : 4, col = row ? i - 4 : i;
      box(g, [0.12, 0.12, 1.95], [(col - (n - 1) / 2) * 0.135, 0.065 + row * 0.125, 0], CM.wood[i % 3]);
    }
    for (const z of [-0.64, 0.64]) {
      box(g, [0.57, 0.025, 0.055], [0, 0.263, z], CM.strap);
      box(g, [0.035, 0.28, 0.055], [-0.27, 0.14, z], CM.strap);
      box(g, [0.035, 0.28, 0.055], [0.27, 0.14, z], CM.strap);
    }
  } else if (type === 'stone') {
    [[-0.17, 0.18, -0.1, 0.24, 0.18, 0.25], [0.17, 0.17, 0.02, 0.23, 0.17, 0.24], [-0.08, 0.19, 0.22, 0.2, 0.19, 0.16], [0.02, 0.47, 0.01, 0.23, 0.16, 0.22]].forEach((b, i) => part(g, G.rock, CM.stone[i % 3], b.slice(0, 3), b.slice(3), [i * 0.08, i * 0.2, 0]));
  } else if (type === 'iron') {
    box(g, [0.62, 0.07, 0.66], [0, 0.035, 0], CM.iron);
    for (const x of [-0.28, 0.28]) for (const z of [-0.3, 0.3]) box(g, [0.045, 0.4, 0.045], [x, 0.23, z], CM.iron2);
    for (const y of [0.14, 0.4]) {
      box(g, [0.61, 0.04, 0.04], [0, y, -0.3], CM.iron2); box(g, [0.61, 0.04, 0.04], [0, y, 0.3], CM.iron2);
      box(g, [0.04, 0.04, 0.61], [-0.28, y, 0], CM.iron2); box(g, [0.04, 0.04, 0.61], [0.28, y, 0], CM.iron2);
    }
    for (let i = 0; i < 5; i++) {
      box(g, [0.055, 0.31, 0.07], [-0.19 + i * 0.095, 0.23, 0], CM.iron);
      box(g, [0.07, 0.025, 0.44], [-0.19 + i * 0.095, 0.4, 0], CM.iron2);
    }
  } else if (type === 'glass') {
    box(g, [0.68, 0.07, 0.5], [0, 0.035, 0], CM.frame); box(g, [0.68, 0.055, 0.5], [0, 0.99, 0], CM.frame);
    for (const x of [-0.315, 0.315]) for (const z of [-0.22, 0.22]) box(g, [0.045, 0.96, 0.045], [x, 0.5, z], CM.frame);
    for (let i = -1; i <= 1; i++) {
      box(g, [0.58, 0.79, 0.018], [0, 0.53, i * 0.075], CM.glass);
      box(g, [0.61, 0.025, 0.035], [0, 0.16, i * 0.075], CM.frame);
    }
  } else if (type === 'coal') {
    [[-0.18, 0.23, -0.12, 0.23], [0.18, 0.22, -0.1, 0.22], [-0.14, 0.24, 0.18, 0.21], [0.17, 0.23, 0.19, 0.22], [0.01, 0.45, 0.01, 0.23]].forEach((s, i) => {
      part(g, G.rock, CM.sack, s.slice(0, 3), [s[3], s[3] * 1.08, s[3] * 0.92], [i * 0.3, i * 0.4, 0]);
      part(g, G.cone, CM.strap, [s[0], s[1] + s[3], s[2]], [s[3] * 0.42, 0.09, s[3] * 0.42]);
    });
    for (let i = 0; i < 7; i++) part(g, G.rock, CM.coal, [Math.cos(i * 2.35) * 0.25, 0.055, Math.sin(i * 2.35) * 0.24], [0.07, 0.055, 0.065], [i, i * 0.5, 0]);
  } else {
    box(g, [0.64, 0.07, 0.62], [0, 0.035, 0], CM.crate);
    for (const x of [-0.29, 0.29]) for (const z of [-0.28, 0.28]) box(g, [0.05, 0.45, 0.05], [x, 0.245, z], CM.crate2);
    for (const y of [0.16, 0.35]) {
      box(g, [0.62, 0.09, 0.035], [0, y, -0.28], CM.crate2); box(g, [0.62, 0.09, 0.035], [0, y, 0.28], CM.crate2);
      box(g, [0.035, 0.09, 0.58], [-0.29, y, 0], CM.crate2); box(g, [0.035, 0.09, 0.58], [0.29, y, 0], CM.crate2);
    }
    box(g, [0.17, 0.17, 0.17], [-0.16, 0.48, 0.06], CM.red);
    box(g, [0.15, 0.15, 0.15], [0.08, 0.45, -0.08], CM.green);
    ball(g, [0.105, 0.105, 0.105], [0.15, 0.51, 0.15], CM.gold);
    box(g, [0.34, 0.055, 0.3], [-0.12, 0.64, 0.03], CM.crate);
    box(g, [0.34, 0.055, 0.3], [-0.12, 0.72, 0.03], CM.crate2);
    for (const x of [-0.26, 0.02]) box(g, [0.04, 0.26, 0.04], [x, 0.64, 0.03], CM.crate2);
    ball(g, [0.09, 0.09, 0.09], [-0.12, 0.83, 0.03], CM.red);
  }
  return g;
}
function layout(types) {
  const ends = [-0.62, -0.62], compact = types.length > 4 ? 0.86 : 1;
  return types.map((type, index) => {
    const info = INFO[type], lane = types.length === 1 ? 0 : ends[0] <= ends[1] ? 0 : 1;
    const depth = info[1] * compact;
    let z = ends[lane] + depth / 2;
    if (z + depth / 2 > 1.36) z = 1.36 - depth / 2;
    ends[lane] = Math.max(ends[lane], z + depth / 2 + 0.055);
    return { x: types.length === 1 ? 0 : lane ? 0.36 : -0.36, y: BED + 0.015, z, scale: compact, type, index };
  });
}

export function clearSleighCargo(sleigh) {
  const cargo = sleigh?.userData?.cargo;
  if (!cargo) return null;
  for (const child of [...cargo.children]) cargo.remove(child);
  cargo.userData.items = [];
  return cargo;
}
export function removeSleighCargo(sleigh, index) {
  const items = sleigh?.userData?.cargo?.userData?.items;
  if (!items || !Number.isInteger(index) || index < 0 || index >= items.length) return null;
  const [entry] = items.splice(index, 1);
  sleigh.userData.cargo.remove(entry.group);
  return entry.group;
}
export function setSleighCargo(sleigh, items) {
  const cargo = sleigh?.userData?.cargo;
  if (!cargo) return null;
  clearSleighCargo(sleigh);
  const types = (Array.isArray(items) ? items : []).map(type => INFO[type] ? type : 'toys');
  for (const place of layout(types)) {
    const group = cargoItem(place.type);
    group.position.set(place.x, place.y, place.z);
    group.scale.set(place.scale, 1, place.scale);
    group.userData = { cargoType: place.type, layout: place };
    cargo.add(group);
    cargo.userData.items.push({ type: place.type, group });
  }
  return cargo;
}
export function createSleigh({ color, accent, seed } = {}) {
  const rng = random(seed);
  const mats = materials(color ?? (rng() > 0.5 ? 0x921f32 : 0x17533c), accent ?? 0xd7ad4b, rng);
  const sleigh = new Group();
  sleigh.name = 'DeliverySleigh';
  const body = new Group();
  sleigh.add(body);
  const rx = SLEIGH_WIDTH * 0.37;
  for (const x of [-rx, rx]) {
    tube(body, [[x, 0.28, -2.65], [x, 0.15, -2.46], [x, 0.105, -1.88], [x, 0.105, 1.42], [x, 0.15, 2.02], [x, 0.38, 2.43], [x, 0.72, 2.66], [x, 1.01, 2.54], [x, 1.12, 2.25]], 0.085, mats.wood, 56);
    tube(body, [[x, 0.35, -2.48], [x, 0.2, -2.1], [x, 0.18, -1.6], [x, 0.18, 1.52], [x, 0.25, 2.03], [x, 0.52, 2.43], [x, 0.86, 2.48]], 0.018, mats.wood2, 48);
    ball(body, [0.1, 0.1, 0.1], [x, 1.12, 2.25], mats.trim);
    for (const z of [-1.28, 0.88]) {
      rod(body, [x, 0.14, z], [x * 0.9, 0.61, z + 0.08], 0.052, mats.wood);
      ball(body, [0.07, 0.07, 0.07], [x, 0.18, z], mats.trim2);
    }
  }
  for (const z of [-1.25, 0.92]) rod(body, [-rx, 0.25, z], [rx, 0.25, z], 0.045, mats.iron);
  box(body, [1.42, 0.18, 2.86], [0, 0.44, -0.13], mats.wood);
  box(body, [1.66, 0.16, 3.25], [0, 0.57, -0.15], mats.wood2);
  for (let z = -1.62; z <= 1.3; z += 0.32) box(body, [1.57, 0.035, 0.055], [0, 0.66, z], mats.wood);
  box(body, [1.7, 0.075, 0.12], [0, 0.68, 1.43], mats.trim2);
  const sideGeo = panel();
  for (const x of [-0.8, 0.8]) {
    part(body, sideGeo, mats.body, [x, 0, 0]);
    tube(body, [[x, 1.13, -1.93], [x, 1.32, -1.72], [x, 1.1, -1.34], [x, 1.3, 1.02], [x, 1.18, 1.45]], 0.047, mats.wood2, 40);
    tube(body, [[x * 1.015, 1.16, -1.94], [x * 1.015, 1.35, -1.72], [x * 1.015, 1.13, -1.34], [x * 1.015, 1.33, 1.02], [x * 1.015, 1.21, 1.47]], 0.022, mats.trim, 40);
  }
  part(body, panel(true), mats.body, [0, 0, 1.43]);
  tube(body, [[-0.82, 1.15, 1.5], [-0.58, 1.37, 1.5], [0, 1.48, 1.5], [0.58, 1.37, 1.5], [0.82, 1.15, 1.5]], 0.035, mats.trim, 32);
  part(body, G.ring, mats.trim, [0, 1.04, 1.515], [0.29, 0.29, 0.29]);
  ball(body, [0.075, 0.075, 0.05], [0, 1.04, 1.54], mats.trim);
  box(body, [1.58, 0.58, 0.12], [0, 0.91, -1.79], mats.dark);
  box(body, [1.65, 0.07, 0.18], [0, 1.22, -1.79], mats.trim);
  box(body, [1.42, 0.13, 0.54], [0, 0.98, -1.18], mats.wood2);
  box(body, [1.34, 0.08, 0.47], [0, 1.075, -1.17], mats.dark);
  box(body, [1.43, 0.42, 0.12], [0, 1.33, -1.48], mats.body);
  box(body, [1.5, 0.055, 0.16], [0, 1.55, -1.48], mats.trim);
  const lanterns = [-0.91, 0.91].map((x, i) => {
    const lamp = lantern(mats);
    lamp.position.set(x, 1.42, 1.34);
    lamp.userData.baseY = 1.42;
    lamp.userData.phase = i * Math.PI;
    body.add(lamp);
    return lamp;
  });
  const animals = [-0.5, 0.5].map((x, i) => {
    const animal = reindeer(mats, x, i, rng);
    sleigh.add(animal);
    return animal;
  });
  const reinGroups = [-0.5, 0.5].map(x => reins(sleigh, mats, x));
  const cargo = new Group();
  cargo.name = 'Cargo';
  cargo.userData.items = [];
  body.add(cargo);
  sleigh.userData = { cargo, animals, lanterns, body, reins: reinGroups, gait: 0, seed };
  return sleigh;
}
export function updateSleigh(sleigh, dt = 0.016, time = 0, speed = 0) {
  const u = sleigh?.userData;
  if (!u?.animals) return sleigh;
  const step = Math.min(0.1, Math.max(0, dt || 0));
  const target = MathUtils.clamp(speed || 0, 0, 8) / 8;
  u.gait += (target - u.gait) * (1 - Math.exp(-step * 5));
  const pace = time * (2.2 + u.gait * 5);
  const stride = 0.025 + u.gait * 0.46;
  u.body.position.y = Math.sin(pace * 2) * 0.009 * u.gait;
  u.reins.forEach((rein, i) => { rein.position.y = Math.sin(pace * 2 + i) * 0.008 * u.gait; });
  u.animals.forEach((animal, i) => {
    const data = animal.userData;
    const phase = pace + data.phase;
    animal.position.y = Math.sin(phase * 2) * 0.022 * u.gait + Math.sin(time * 1.4 + i) * 0.004;
    animal.rotation.z = Math.sin(phase) * 0.012 * u.gait;
    data.head.rotation.x = Math.sin(time * 0.9 + data.phase) * 0.035 + Math.sin(phase * 2) * 0.025 * u.gait;
    data.head.rotation.y = Math.sin(time * 0.55 + i) * 0.045;
    data.harness.position.y = Math.sin(phase * 2 + 0.4) * 0.012 * u.gait;
    data.harness.rotation.z = Math.sin(phase) * 0.012 * u.gait;
    for (const leg of data.legs) {
      const swing = Math.sin(phase + leg.phase);
      leg.pivot.rotation.x = swing * stride * (leg.front ? 1 : -0.9);
      leg.knee.rotation.x = 0.06 + Math.max(0, Math.sin(phase + leg.phase + 0.8)) * stride * 0.8;
    }
  });
  u.lanterns.forEach(lamp => {
    lamp.rotation.z = Math.sin(time * 1.5 + lamp.userData.phase) * (0.025 + u.gait * 0.035);
    lamp.rotation.x = Math.cos(time * 1.2 + lamp.userData.phase) * 0.02;
    lamp.position.y = lamp.userData.baseY + Math.sin(time * 1.8 + lamp.userData.phase) * 0.012;
    lamp.userData.light.intensity = 7 + Math.sin(time * 7 + lamp.userData.phase) * 0.45;
  });
  return sleigh;
}