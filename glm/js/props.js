import * as THREE from '../lib/three.module.js';
import { M, makeSignTexture } from './mat.js';

export function sh(m) {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 10) {
  const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat));
  m.position.set(x, y, z);
  return m;
}
export function sph(r, mat, x = 0, y = 0, z = 0) {
  const m = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat));
  m.position.set(x, y, z);
  return m;
}

export function makeLog(len, r = 0.17) {
  const g = new THREE.Group();
  const body = cyl(r, r * 0.96, len, M.wood);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const end = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.03, 10), M.timberDark));
  end.rotation.z = Math.PI / 2;
  end.position.x = len / 2 - 0.015;
  g.add(end);
  return g;
}
export function makePlank(len, w = 0.28, t = 0.05) {
  return box(len, t, w, M.plank, 0, 0, 0);
}
export function makePlankBundle(n = 4, len = 2.2) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) g.add(makePlank(len, 0.3, 0.045).translateY(i * 0.07));
  const tie1 = box(0.06, 0.06, 0.4, M.rope, -len / 3, n * 0.035, 0);
  const tie2 = box(0.06, 0.06, 0.4, M.rope, len / 3, n * 0.035, 0);
  g.add(tie1, tie2);
  return g;
}
export function makeStoneBlock() {
  const g = new THREE.Group();
  const b = box(0.62, 0.42, 0.42, M.stone, 0, 0.21, 0);
  b.rotation.y = 0.08;
  g.add(b);
  const c = box(0.5, 0.1, 0.34, M.stoneDark, 0, 0.46, 0);
  g.add(c);
  return g;
}
export function makeCrate(w, mat = M.plank, topLoad = null) {
  const g = new THREE.Group();
  const b = box(w, w * 0.72, w, mat, 0, w * 0.36, 0);
  g.add(b);
  const e = w * 0.06;
  g.add(box(w + 0.01, e, e, M.timberDark, 0, 0.03, w / 2 - e / 2));
  g.add(box(w + 0.01, e, e, M.timberDark, 0, w * 0.72 - 0.02, w / 2 - e / 2));
  g.add(box(w + 0.01, e, e, M.timberDark, 0, 0.03, -w / 2 + e / 2));
  g.add(box(w + 0.01, e, e, M.timberDark, 0, w * 0.72 - 0.02, -w / 2 + e / 2));
  if (topLoad) {
    topLoad.position.y = w * 0.72 + 0.06;
    g.add(topLoad);
  }
  return g;
}
export function makeIronIngotCrate(w = 0.6) {
  const g = makeCrate(w, M.timberDark);
  for (let i = 0; i < 3; i++) {
    const ing = box(w * 0.7, 0.08, 0.16, M.iron, 0, w * 0.72 + 0.1, (i - 1) * 0.19);
    ing.rotation.y = 0.12 * i;
    g.add(ing);
  }
  return g;
}
export function makeLantern() {
  const g = new THREE.Group();
  const body = box(0.22, 0.3, 0.22, M.lanternBody, 0, 0.15, 0);
  g.add(body);
  const core = sh(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.15), M.lanternGlass));
  core.position.y = 0.15;
  g.add(core);
  const cap = sh(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.1, 4), M.lanternBody));
  cap.position.y = 0.35;
  cap.rotation.y = Math.PI / 4;
  g.add(cap);
  const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12), M.iron));
  ring.position.y = 0.43;
  g.add(ring);
  g.userData.glowCore = core;
  return g;
}
export function makeStake() {
  const g = new THREE.Group();
  g.add(cyl(0.02, 0.03, 0.9, M.timberDark, 0, 0.45, 0, 6));
  const ribbon = box(0.05, 0.28, 0.01, M.red, 0, 0.78, 0);
  g.add(ribbon);
  return g;
}
export function makePost(h, mat = M.timber) {
  const g = new THREE.Group();
  const p = box(0.22, h, 0.22, mat, 0, h / 2, 0);
  g.add(p);
  g.add(box(0.3, 0.08, 0.3, M.timberDark, 0, 0.04, 0));
  if (h > 2) g.add(box(0.34, 0.1, 0.34, M.timberDark, 0, h - 0.05, 0));
  return g;
}
export function makeBeam(len, w = 0.22) {
  return box(len, w, w, M.timberDark, 0, 0, 0);
}
export function makeTruss(span, rise = 2.2) {
  const g = new THREE.Group();
  const tie = box(span, 0.2, 0.16, M.timberDark, 0, 0.1, 0);
  g.add(tie);
  const rLen = Math.sqrt((span / 2) ** 2 + rise ** 2);
  const ang = Math.atan2(rise, span / 2);
  const r1 = box(rLen, 0.16, 0.14, M.timberDark, -span / 4, rise / 2 + 0.1, 0);
  r1.rotation.z = -ang;
  const r2 = box(rLen, 0.16, 0.14, M.timberDark, span / 4, rise / 2 + 0.1, 0);
  r2.rotation.z = ang;
  g.add(r1, r2);
  g.add(box(0.14, rise, 0.14, M.timberDark, 0, rise / 2 + 0.1, 0));
  const s1 = box(Math.hypot(span / 4, rise / 2) * 0.98, 0.09, 0.09, M.timber, -span / 4.6, rise / 4 + 0.12, 0);
  s1.rotation.z = Math.atan2(rise / 2, span / 4);
  const s2 = box(Math.hypot(span / 4, rise / 2) * 0.98, 0.09, 0.09, M.timber, span / 4.6, rise / 4 + 0.12, 0);
  s2.rotation.z = -Math.atan2(rise / 2, span / 4);
  g.add(s1, s2);
  return g;
}
export function makeWindow(w = 0.9, h = 1.05) {
  const g = new THREE.Group();
  const glass = box(w - 0.14, h - 0.14, 0.05, M.glass, 0, h / 2, 0);
  g.add(glass);
  const fT = 0.09;
  g.add(box(w, fT, 0.14, M.timberDark, 0, h - fT / 2, 0));
  g.add(box(w, fT, 0.14, M.timberDark, 0, fT / 2, 0));
  g.add(box(fT, h, 0.14, M.timberDark, -w / 2 + fT / 2, h / 2, 0));
  g.add(box(fT, h, 0.14, M.timberDark, w / 2 - fT / 2, h / 2, 0));
  g.add(box(0.05, h - 0.14, 0.1, M.timberDark, 0, h / 2, 0.02));
  g.add(box(w - 0.14, 0.05, 0.1, M.timberDark, 0, h / 2, 0.02));
  g.userData.glass = glass;
  return g;
}
export function makeDoorPanel(w = 1.05, h = 2.15) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) g.add(box(w / 4 - 0.01, h, 0.07, M.plank, -w / 2 + w / 8 + (i * w) / 4, h / 2, 0));
  g.add(box(w * 0.9, 0.09, 0.05, M.timberDark, 0, h * 0.72, 0.05));
  g.add(box(w * 0.9, 0.09, 0.05, M.timberDark, 0, h * 0.3, 0.05));
  const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 14), M.gold));
  ring.position.set(w * 0.3, h * 0.5, 0.08);
  g.add(ring);
  return g;
}
export function makeWorkbench(w = 1.9) {
  const g = new THREE.Group();
  const top = box(w, 0.09, 0.72, M.plankFloor, 0, 0.82, 0);
  g.add(top);
  [-w / 2 + 0.1, w / 2 - 0.1].forEach((x) => {
    g.add(box(0.09, 0.82, 0.09, M.timberDark, x, 0.41, 0.26));
    g.add(box(0.09, 0.82, 0.09, M.timberDark, x, 0.41, -0.26));
  });
  g.add(box(w - 0.2, 0.07, 0.6, M.plank, 0, 0.35, 0));
  g.add(box(0.16, 0.1, 0.26, M.iron, w / 2 - 0.28, 0.92, 0.18));
  const toy = box(0.16, 0.14, 0.1, M.canvasMat, -w / 2 + 0.3, 0.935, 0.12);
  g.add(toy);
  return g;
}
export function makeForge() {
  const g = new THREE.Group();
  const base = box(1.5, 0.75, 1.1, M.stone, 0, 0.375, 0);
  g.add(base);
  const hearth = box(1.0, 0.16, 0.7, M.stoneDark, 0, 0.83, 0.05);
  g.add(hearth);
  const hood = sh(new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 4), M.iron));
  hood.position.set(0, 1.5, -0.18);
  hood.rotation.y = Math.PI / 4;
  g.add(hood);
  g.add(cyl(0.17, 0.17, 1.0, M.iron, 0, 2.35, -0.18, 8));
  const coalPile = sph(0.22, M.coal, 0.3, 0.93, 0.05);
  coalPile.scale.y = 0.55;
  g.add(coalPile);
  const anvil = new THREE.Group();
  anvil.add(box(0.3, 0.16, 0.2, M.ironDark, 0, 0.08, 0));
  anvil.add(box(0.42, 0.14, 0.24, M.ironDark, 0, 0.22, 0));
  anvil.add(box(0.16, 0.1, 0.14, M.ironDark, 0.1, 0.33, 0));
  anvil.position.set(-0.55, 0.91, 0.3);
  g.add(anvil);
  return g;
}
export function makeShelfUnit(w = 1.7, h = 1.9) {
  const g = new THREE.Group();
  [-w / 2, w / 2].forEach((x) => g.add(box(0.08, h, 0.08, M.timberDark, x, h / 2, 0)));
  for (let i = 0; i < 3; i++) g.add(box(w, 0.06, 0.42, M.plank, 0, 0.35 + i * (h - 0.7) / 2, 0));
  return g;
}
const TOY_COLORS = ['#c94b5e', '#3e8e6d', '#3f6fae', '#d8973c', '#8f5fb0', '#c9c3b2'];
export function makeToy(type, ci = Math.floor(Math.random() * 6)) {
  const mat = new THREE.MeshStandardMaterial({ color: TOY_COLORS[ci], roughness: 0.6 });
  mat.userData.cat = 'prop';
  const dk = new THREE.MeshStandardMaterial({ color: '#5a4032', roughness: 0.7 });
  dk.userData.cat = 'prop';
  const g = new THREE.Group();
  if (type === 'horse') {
    g.add(box(0.24, 0.1, 0.08, mat, 0, 0.1, 0));
    g.add(box(0.07, 0.1, 0.07, mat, -0.11, 0.18, 0));
    g.add(box(0.08, 0.08, 0.05, mat, 0.12, 0.19, 0));
    g.add(cyl(0.012, 0.012, 0.2, dk, -0.08, -0.02, 0.04, 5));
    g.add(cyl(0.012, 0.012, 0.2, dk, 0.08, -0.02, -0.04, 5));
  } else if (type === 'ball') {
    g.add(sph(0.1, mat, 0, 0.1, 0));
    const band = sh(new THREE.Mesh(new THREE.TorusGeometry(0.101, 0.018, 6, 16), dk));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.1;
    g.add(band);
  } else if (type === 'train') {
    g.add(box(0.24, 0.14, 0.13, mat, 0, 0.11, 0));
    g.add(box(0.09, 0.09, 0.09, dk, -0.17, 0.075, 0));
    g.add(cyl(0.02, 0.02, 0.1, M.ironDark, 0.08, 0.21, 0, 6));
    [-0.07, 0.07].forEach((x) => {
      g.add(cyl(0.045, 0.045, 0.03, dk, x, 0.045, 0.07, 8));
      g.add(cyl(0.045, 0.045, 0.03, dk, x, 0.045, -0.07, 8));
    });
  } else if (type === 'teddy') {
    g.add(sph(0.09, mat, 0, 0.1, 0));
    g.add(sph(0.062, mat, 0, 0.2, 0));
    g.add(sph(0.022, dk, 0.05, 0.25, 0));
    g.add(sph(0.022, dk, -0.05, 0.25, 0));
    g.add(sph(0.03, mat, 0.09, 0.09, 0));
    g.add(sph(0.03, mat, -0.09, 0.09, 0));
    g.add(sph(0.042, mat, 0.09, 0.03, 0.02));
    g.add(sph(0.042, mat, -0.09, 0.03, 0.02));
  } else if (type === 'robot') {
    g.add(box(0.13, 0.15, 0.1, mat, 0, 0.12, 0));
    g.add(box(0.1, 0.09, 0.09, dk, 0, 0.24, 0));
    g.add(cyl(0.008, 0.008, 0.05, M.ironDark, 0.04, 0.31, 0, 5));
    g.add(box(0.04, 0.14, 0.04, mat, 0.095, 0.13, 0));
    g.add(box(0.04, 0.14, 0.04, mat, -0.095, 0.13, 0));
    g.add(box(0.05, 0.03, 0.05, dk, 0.04, 0.03, 0.03));
    g.add(box(0.05, 0.03, 0.05, dk, -0.04, 0.03, 0.03));
  } else {
    g.add(cyl(0.07, 0.075, 0.11, mat, 0, 0.055, 0, 10));
    g.add(cyl(0.085, 0.085, 0.02, dk, 0, 0.12, 0, 10));
    const t1 = box(0.05, 0.05, 0.01, M.gold, 0, 0.12, 0.087);
    g.add(t1);
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}
export const TOY_TYPES = ['horse', 'ball', 'train', 'teddy', 'robot', 'drum'];

export function makeLadder(h) {
  const g = new THREE.Group();
  [-0.22, 0.22].forEach((x) => g.add(box(0.06, h, 0.05, M.timberDark, x, h / 2, 0)));
  for (let y = 0.32; y < h; y += 0.32) g.add(box(0.44, 0.045, 0.05, M.timber, 0, y, 0));
  return g;
}
export function makeScaffold(w, h) {
  const g = new THREE.Group();
  const hw = w / 2;
  [[-hw, -0.2], [hw, -0.2], [-hw, 0.2], [hw, 0.2]].forEach(([x, z]) => {
    g.add(box(0.09, h, 0.09, M.timberDark, x, h / 2, z));
  });
  g.add(box(w, 0.06, 0.6, M.plank, 0, h * 0.5, 0));
  g.add(box(w, 0.06, 0.6, M.plank, 0, h, 0));
  const leg = box(Math.hypot(w, h) * 0.96, 0.06, 0.06, M.timber, 0, h / 2, 0.24);
  leg.rotation.z = Math.atan2(h, w);
  g.add(leg);
  const leg2 = box(Math.hypot(w, h) * 0.96, 0.06, 0.06, M.timber, 0, h / 2, -0.24);
  leg2.rotation.z = -Math.atan2(h, w);
  g.add(leg2);
  return g;
}
export function makeSignpost(text, w = 1.1) {
  const g = new THREE.Group();
  g.add(cyl(0.05, 0.06, 1.5, M.timberDark, 0, 0.75, 0, 7));
  const boardMat = new THREE.MeshStandardMaterial({ map: makeSignTexture([{ text, size: 44 }], 256, 96), roughness: 0.8 });
  boardMat.userData.cat = 'prop';
  const board = sh(new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.375, 0.05), boardMat));
  board.position.y = 1.28;
  g.add(board);
  const arrow = sh(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), M.gold));
  arrow.rotation.z = -Math.PI / 2;
  arrow.position.set(-w / 2 - 0.1, 1.28, 0.03);
  g.add(arrow);
  return g;
}
export function makeHangingSign(text, w = 2.6) {
  const g = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ map: makeSignTexture([{ text, size: 74 }], 640, 160), roughness: 0.8 });
  boardMat.userData.cat = 'prop';
  const board = sh(new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.25, 0.07), boardMat));
  board.position.y = 0.16;
  g.add(board);
  [-w / 2 + 0.2, w / 2 - 0.2].forEach((x) => {
    const chain = cyl(0.015, 0.015, 0.5, M.iron, x, 0.5, 0.05, 5);
    g.add(chain);
  });
  return g;
}
export function makeBanner(text, w = 5.4) {
  const mat = new THREE.MeshStandardMaterial({ map: makeSignTexture([{ text, size: 88 }], 1024, 224, '#8c2333', '#ffe9c4'), roughness: 0.75 });
  mat.userData.cat = 'shell';
  const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.22, 0.06), mat));
  return m;
}
export function makeWheelbarrow() {
  const g = new THREE.Group();
  const tub = box(0.72, 0.3, 0.5, M.plank, 0, 0.34, 0);
  g.add(tub);
  const wheel = cyl(0.16, 0.16, 0.07, M.ironDark, 0, 0.16, 0.36, 10);
  wheel.rotation.x = Math.PI / 2;
  wheel.rotation.z = Math.PI / 2;
  g.add(wheel);
  [[-0.2, 0.34], [0.2, 0.34]].forEach(([x]) => {
    g.add(box(0.05, 0.05, 0.7, M.timberDark, x * 1.2, 0.24, -0.2));
  });
  g.add(box(0.5, 0.06, 0.06, M.timberDark, 0, 0.05, -0.52));
  return g;
}
export function makeHammer() {
  const g = new THREE.Group();
  g.add(cyl(0.02, 0.024, 0.26, M.timber, 0, 0.13, 0, 6));
  g.add(box(0.1, 0.06, 0.06, M.ironDark, 0, 0.26, 0));
  g.userData.gripY = 0.02;
  return g;
}
export function makeSaw() {
  const g = new THREE.Group();
  g.add(box(0.4, 0.055, 0.008, M.iron, 0, 0.14, 0));
  g.add(box(0.12, 0.05, 0.02, M.timberDark, -0.2, 0.2, 0));
  g.userData.gripY = 0.2;
  return g;
}
export function makePickaxe() {
  const g = new THREE.Group();
  g.add(cyl(0.018, 0.022, 0.44, M.timber, 0, 0.22, 0, 6));
  const head = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.05, 0.3, 6), M.ironDark));
  head.rotation.z = Math.PI / 2;
  head.position.y = 0.42;
  g.add(head);
  g.userData.gripY = 0.05;
  return g;
}
export function makeShovel() {
  const g = new THREE.Group();
  g.add(cyl(0.016, 0.02, 0.7, M.timber, 0, 0.35, 0, 6));
  g.add(box(0.16, 0.2, 0.02, M.ironDark, 0, 0.78, 0));
  g.userData.gripY = 0.05;
  return g;
}
export function makeCampfire() {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const log = cyl(0.06, 0.07, 0.5, M.timberDark, Math.cos(i) * 0.3, 0.05, Math.sin(i) * 0.3, 6);
    log.rotation.z = Math.PI / 2.3;
    log.rotation.y = i * 1.05;
    g.add(log);
  }
  const flame = sh(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 7), new THREE.MeshStandardMaterial({ color: '#ff9d3c', emissive: '#ff7a1a', emissiveIntensity: 2.2, transparent: true, opacity: 0.95 })));
  flame.position.y = 0.28;
  g.add(flame);
  const glow = new THREE.PointLight('#ffa04a', 8, 9, 2);
  glow.position.y = 0.7;
  g.add(glow);
  g.userData.flame = flame;
  g.userData.glow = glow;
  return g;
}
export function makeSpoonTongs() {
  const g = new THREE.Group();
  g.add(box(0.03, 0.5, 0.03, M.ironDark, -0.1, 0.25, 0));
  g.add(box(0.03, 0.5, 0.03, M.ironDark, 0.1, 0.25, 0));
  g.add(box(0.24, 0.03, 0.03, M.ironDark, 0, 0.06, 0));
  return g;
}
