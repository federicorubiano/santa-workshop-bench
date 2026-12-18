import * as THREE from '../vendor/three.module.js';
import { MAT, box, cylinder, sphere, mesh, material, beamBetween, rope, crate, clamp, lerp, smooth, V3 } from './utils.js';
import { DELIVERIES, UNLOAD_TIME } from './plan.js';
import { DOCKS, riverCenter } from './world.js';

const GENERAL_CREW = [0, 1, 2, 3, 4, 5, 6, 7];

function makeElf(index) {
  const root = new THREE.Group();
  const visual = new THREE.Group(); root.add(visual);
  const tunics = ['#a9443c', '#356553', '#b07a3f', '#3f6576', '#8f4744', '#386b5b'];
  const tunic = material(tunics[index % tunics.length]);
  const skin = material(index % 3 ? '#dfac80' : '#c98e68');
  const beard = material(index % 2 ? '#e7d6b5' : '#c8b294');
  cylinder(visual, .27, .4, .78, [0, 1.12, 0], tunic, 9);
  box(visual, [.68, .12, .5], [0, .89, 0], MAT.woodDark);
  box(visual, [.13, .13, .06], [0, .89, .28], MAT.gold);
  sphere(visual, .3, [0, 1.75, 0], skin, 12);
  for (const x of [-.31, .31]) cylinder(visual, 0, .11, .28, [x, 1.78, 0], skin, 6, [0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2]).scale.z = .65;
  sphere(visual, .075, [0, 1.72, .285], skin, 8);
  cylinder(visual, 0, .26, .48, [0, 1.47, .16], beard, 8, [Math.PI * .08, 0, 0]);
  for (const x of [-.105, .105]) sphere(visual, .025, [x, 1.82, .275], MAT.black, 6);
  const hat = new THREE.Group(); visual.add(hat); hat.position.set(0, 2, 0); hat.rotation.z = index % 2 ? -.16 : .13;
  cylinder(hat, 0, .33, .68, [0, .22, 0], tunic, 9);
  cylinder(hat, .34, .34, .11, [0, -.08, 0], MAT.snowBright, 10);
  sphere(hat, .1, [0, .6, 0], MAT.snowBright, 8);
  const legs = [];
  for (const x of [-.18, .18]) {
    const leg = new THREE.Group(); leg.position.set(x, .78, 0); visual.add(leg);
    cylinder(leg, .115, .105, .58, [0, -.29, 0], tunic, 8);
    box(leg, [.26, .2, .42], [0, -.67, .08], MAT.woodDark); legs.push(leg);
  }
  const arms = [];
  for (const x of [-.4, .4]) {
    const arm = new THREE.Group(); arm.position.set(x, 1.43, 0); visual.add(arm);
    cylinder(arm, .105, .09, .57, [0, -.27, 0], tunic, 8);
    sphere(arm, .12, [0, -.58, 0], skin, 8); arms.push(arm);
  }
  const hammer = new THREE.Group(); arms[1].add(hammer); hammer.position.set(0, -.6, 0);
  cylinder(hammer, .035, .035, .62, [0, -.18, 0], MAT.woodLight, 7);
  box(hammer, [.4, .18, .2], [0, -.5, 0], MAT.iron);
  const pick = new THREE.Group(); arms[1].add(pick); pick.position.set(0, -.6, 0);
  cylinder(pick, .035, .035, .85, [0, -.22, 0], MAT.woodLight, 7);
  beamBetween(pick, [-.42, -.64, 0], [.42, -.64, 0], .09, MAT.ironLight);
  const trowel = new THREE.Group(); arms[1].add(trowel); trowel.position.set(0, -.58, 0);
  box(trowel, [.08, .4, .06], [0, -.15, 0], MAT.woodDark);
  cylinder(trowel, 0, .18, .42, [0, -.46, 0], MAT.ironLight, 3);
  const clipboard = new THREE.Group(); arms[0].add(clipboard); clipboard.position.set(0, -.55, .1);
  box(clipboard, [.42, .55, .05], [0, -.2, 0], MAT.woodLight);
  box(clipboard, [.35, .45, .015], [0, -.2, .035], MAT.snowBright);
  root.scale.setScalar(.82);
  root.userData = { visual, legs, arms, hammer, pick, trowel, clipboard, index };
  return root;
}

function animateElf(elf, pose, t, dt, snap) {
  const u = elf.userData;
  if (snap || pose.lock) elf.position.copy(pose.position);
  else elf.position.lerp(pose.position, 1 - Math.exp(-Math.max(0, dt) * (pose.carry ? 12 : 7)));
  if (Number.isFinite(pose.yaw)) {
    const delta = ((pose.yaw - elf.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
    elf.rotation.y += delta * (snap || pose.lock ? 1 : Math.min(1, dt * 8));
  }
  const mode = pose.mode || 'idle';
  const phase = t * (mode === 'walk' || mode === 'carry' ? 8 : 4) + u.index * 1.71;
  const walking = mode === 'walk' || mode === 'carry' || mode === 'pull';
  u.visual.position.y = walking ? Math.abs(Math.sin(phase)) * .045 : Math.sin(phase * .4) * .012;
  u.visual.rotation.x = 0;
  u.legs[0].rotation.x = walking ? Math.sin(phase) * .65 : 0;
  u.legs[1].rotation.x = walking ? -Math.sin(phase) * .65 : 0;
  u.arms[0].rotation.set(walking ? -Math.sin(phase) * .45 : 0, 0, .05);
  u.arms[1].rotation.set(walking ? Math.sin(phase) * .45 : 0, 0, -.05);
  u.hammer.visible = ['hammer', 'floor', 'roof'].includes(mode);
  u.pick.visible = mode === 'excavate'; u.trowel.visible = mode === 'masonry'; u.clipboard.visible = mode === 'plan';
  if (mode === 'carry') {
    u.arms[0].rotation.set(-1.45, 0, -.15); u.arms[1].rotation.set(-1.45, 0, .15);
    u.legs[0].rotation.x *= .65; u.legs[1].rotation.x *= .65;
  } else if (mode === 'pull') {
    u.arms[0].rotation.set(-1.1, 0, -.2); u.arms[1].rotation.set(-1.1, 0, .2); u.visual.rotation.x = -.14;
  } else if (mode === 'hammer' || mode === 'roof') {
    u.arms[1].rotation.x = -1.2 - Math.max(0, Math.sin(t * 8 + u.index)) * 1.35; u.arms[0].rotation.x = -1.1;
  } else if (mode === 'floor') {
    u.visual.position.y = -.35; u.legs[0].rotation.x = -1.1; u.legs[1].rotation.x = -.3;
    u.arms[1].rotation.x = -1.1 - Math.max(0, Math.sin(t * 9 + u.index)) * 1.25; u.arms[0].rotation.x = -1.2;
  } else if (mode === 'saw') {
    u.arms[0].rotation.x = -1.15 + Math.sin(t * 6) * .35; u.arms[1].rotation.x = -1.15 + Math.sin(t * 6) * .35;
    u.visual.rotation.x = Math.sin(t * 6) * .08;
  } else if (['glass', 'install', 'wiring'].includes(mode)) {
    u.arms[0].rotation.x = -2.25 + Math.sin(t * 3) * .08; u.arms[1].rotation.x = -2.25 - Math.sin(t * 3) * .08;
  } else if (mode === 'masonry') {
    u.visual.position.y = -.22; u.arms[1].rotation.x = -1.2 - Math.sin(t * 5) * .45; u.arms[0].rotation.x = -.8;
  } else if (mode === 'excavate') {
    u.arms[1].rotation.x = -1.2 - Math.max(0, Math.sin(t * 5 + u.index)) * 1.75;
    u.arms[0].rotation.x = -1.45 - Math.max(0, Math.sin(t * 5 + u.index)) * .7; u.visual.rotation.x = -.1;
  } else if (mode === 'plan') {
    u.arms[0].rotation.x = -1.3; u.arms[1].rotation.x = -1.05 + Math.sin(t * 1.7) * .25;
  } else if (mode === 'toys') {
    u.arms[0].rotation.x = -1.25 + Math.sin(t * 4 + u.index) * .25; u.arms[1].rotation.x = -1.25 - Math.sin(t * 4 + u.index) * .25;
  }
}

function makeReindeer(parent, x, z) {
  const root = new THREE.Group(); root.position.set(x, 0, z); parent.add(root);
  const fur = material('#866345'), dark = material('#4c4034');
  const body = sphere(root, .55, [0, 1.1, 0], fur, 10); body.scale.set(.72, .8, 1.35);
  beamBetween(root, [0, 1.25, -.45], [0, 1.75, -.85], .25, fur, false);
  const head = sphere(root, .28, [0, 1.82, -1.02], fur, 10); head.scale.set(.8, .9, 1.2);
  sphere(root, .11, [0, 1.75, -1.34], MAT.black, 8);
  for (const side of [-1, 1]) {
    beamBetween(root, [side * .14, 2.02, -.92], [side * .28, 2.55, -.8], .045, MAT.woodLight, false);
    beamBetween(root, [side * .25, 2.35, -.82], [side * .52, 2.63, -.83], .035, MAT.woodLight, false);
    beamBetween(root, [side * .23, 2.25, -.86], [side * .48, 2.36, -1.03], .035, MAT.woodLight, false);
  }
  const legs = [];
  for (const xx of [-.27, .27]) for (const zz of [-.42, .42]) {
    const leg = new THREE.Group(); leg.position.set(xx, .85, zz); root.add(leg);
    cylinder(leg, .065, .05, .78, [0, -.39, 0], dark, 7);
    box(leg, [.14, .1, .24], [0, -.8, -.03], MAT.black); legs.push(leg);
  }
  root.userData.legs = legs; return root;
}

function makeSleigh(index) {
  const root = new THREE.Group();
  const paint = material(['#a64137', '#315f55', '#43677d'][index], { roughness: .45 });
  box(root, [2.05, .3, 3.1], [0, .58, 0], MAT.woodDark);
  box(root, [1.8, .72, 2.55], [0, 1, .12], paint);
  box(root, [1.65, .22, 2.25], [0, 1.35, .15], MAT.woodLight);
  for (const x of [-1, 1]) {
    box(root, [.14, .85, 2.9], [x, 1.15, .05], paint, [0, 0, x * -.08]);
    box(root, [.11, .11, 3.15], [x * 1.05, 1.6, .05], MAT.gold);
    const curve = new THREE.CatmullRomCurve3([V3(x * .88, .25, 1.8), V3(x * .88, .12, .8), V3(x * .88, .12, -1.6), V3(x * .88, .3, -2.05), V3(x * .88, .75, -2.15)]);
    mesh(new THREE.TubeGeometry(curve, 24, .075, 7, false), MAT.ironLight, root);
    beamBetween(root, [x * .85, .18, -1], [x * .85, .65, -.8], .09, MAT.iron);
    beamBetween(root, [x * .85, .18, 1], [x * .85, .65, .8], .09, MAT.iron);
  }
  box(root, [2.15, .9, .15], [0, 1.25, 1.48], paint);
  // Small cargo lantern, built without another light source.
  box(root, [.25, .35, .25], [0, 1.85, -1.45], MAT.warmGlow);
  const deer = [makeReindeer(root, -.62, -4), makeReindeer(root, .62, -4)];
  for (const x of [-.62, .62]) rope(root, [[x * 1.3, .8, -1.3], [x, 1.1, -2.5], [x, 1.15, -3.7]], .025, MAT.rope);
  root.userData.deer = deer; return root;
}

function cargoFor(delivery) {
  const ware = Object.keys(delivery.wares)[0], items = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    if (ware === 'timber') {
      for (let j = 0; j < 3; j++) box(g, [.28, .28, 3.3], [(j - 1) * .31, .14, 0], MAT.wood);
      for (const z of [-1, 1]) rope(g, [[-.52, 0, z], [.52, 0, z], [.52, .45, z], [-.52, .45, z], [-.52, 0, z]], .022, MAT.iron);
    } else if (ware === 'boards') {
      for (let j = 0; j < 5; j++) box(g, [1.1, .12, 2.8], [0, .08 + j * .13, 0], j % 2 ? MAT.woodLight : MAT.wall);
    } else if (ware === 'bricks') {
      box(g, [1.35, .14, 1.1], [0, .07, 0], MAT.woodDark);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) box(g, [.36, .18, .85], [-.4 + x * .4, .24 + y * .19, 0], MAT.brick);
    } else if (ware === 'iron') {
      box(g, [1.1, 1, 1], [0, .5, 0], MAT.iron);
      cylinder(g, .13, .13, .85, [.27, 1.35, 0], MAT.iron, 9);
      box(g, [.6, .4, .04], [0, .5, .52], MAT.black);
    } else if (ware === 'glass') {
      crate(g, [0, 0, 0], 1, MAT.woodLight, 'GLASS');
      box(g, [.75, .07, .07], [0, .52, .56], MAT.glass);
    } else crate(g, [0, 0, 0], 1, ware === 'toys' ? MAT.red : MAT.woodLight, ware === 'toys' ? 'TOY PARTS' : 'IRON & WIRE');
    g.userData.ware = ware; items.push(g);
  }
  return items;
}

export class Actors {
  constructor(scene, timeline, workshop, cranes) {
    this.scene = scene; this.timeline = timeline; this.workshop = workshop; this.cranes = cranes;
    this.elves = [];
    for (let i = 0; i < 12; i++) {
      const elf = makeElf(i); elf.position.set(-13 + (i % 6) * 2.1, 0, 12 + Math.floor(i / 6) * 2);
      scene.add(elf); this.elves.push(elf);
    }
    this.sleighs = [];
    for (let i = 0; i < 3; i++) { const s = makeSleigh(i); scene.add(s); this.sleighs.push({ root: s, deliveryId: null, items: [] }); }
    this.cart = this.createCart(); scene.add(this.cart);
    this.lastT = 0; this.deliveryPoses = new Map(); this.completedDockings = new Set();
  }

  createCart() {
    const g = new THREE.Group();
    box(g, [1.35, .7, 1.6], [0, .75, 0], MAT.iron);
    box(g, [1.15, .12, 1.35], [0, 1.1, 0], MAT.earth);
    for (const x of [-.72, .72]) for (const z of [-.5, .5]) cylinder(g, .23, .23, .12, [x, .28, z], MAT.ironLight, 10, [0, 0, Math.PI / 2]);
    for (const x of [-.45, .45]) beamBetween(g, [x, .45, .8], [x, .75, 2.2], .07, MAT.wood);
    g.visible = false; return g;
  }

  clearCargo(s) { for (const item of s.items) this.scene.remove(item); s.items = []; }
  setupCargo(s, delivery) {
    this.clearCargo(s); s.deliveryId = delivery.id; s.items = cargoFor(delivery);
    for (const item of s.items) this.scene.add(item);
  }

  updateSleighs(t) {
    this.deliveryPoses.clear();
    for (let i = 0; i < this.sleighs.length; i++) {
      const s = this.sleighs[i];
      const d = DELIVERIES.find(d => d.sleigh === i && t >= d.arrival - 16 && t <= d.arrival + 14);
      if (!d) { s.root.visible = false; this.clearCargo(s); s.deliveryId = null; continue; }
      if (s.deliveryId !== d.id) this.setupCargo(s, d);
      s.root.visible = true;
      const dock = DOCKS[d.dock];
      let x, z, yaw = 0;
      if (t < d.arrival - 4) {
        const q = smooth((t - d.arrival + 16) / 12);
        z = lerp(dock.z + 48, dock.z, q); x = riverCenter(z) - .7;
        yaw = Math.atan2(riverCenter(z + .2) - riverCenter(z - .2), .4) * .25;
      } else if (t < d.arrival) {
        const q = smooth((t - d.arrival + 4) / 4);
        z = dock.z; x = lerp(riverCenter(z) - .7, dock.stopX, q);
      } else if (t <= d.arrival + UNLOAD_TIME) {
        x = dock.stopX; z = dock.z; this.completedDockings.add(d.id);
      } else {
        const q = smooth((t - d.arrival - UNLOAD_TIME) / 9);
        z = lerp(dock.z, dock.z - 52, q); x = lerp(dock.stopX, riverCenter(z) - .7, q);
      }
      s.root.position.set(x, .13, z); s.root.rotation.y = yaw;
      const moving = t < d.arrival - .05 || t > d.arrival + UNLOAD_TIME;
      s.root.userData.deer.forEach((deer, j) => {
        deer.userData.legs.forEach((leg, k) => { leg.rotation.x = moving ? Math.sin(t * 8 + k * Math.PI + j) * .55 : 0; });
        deer.position.y = moving ? Math.abs(Math.sin(t * 8 + j)) * .035 : 0;
      });
      const ware = Object.keys(d.wares)[0], crane = this.cranes[d.dock];
      const unloading = t >= d.arrival && t <= d.arrival + UNLOAD_TIME;
      let currentTransfer = null;
      s.items.forEach((item, j) => {
        const local = new THREE.Vector3((j - 1) * .52, 1.48, .3 + (j % 2) * .5);
        if (!unloading) {
          if (t > d.arrival + UNLOAD_TIME) { item.visible = false; return; }
          item.visible = true; item.position.copy(s.root.localToWorld(local)); item.rotation.y = yaw;
          if (ware === 'timber' || ware === 'boards') item.position.y = 1.55 + j * .25;
          return;
        }
        const q = clamp((t - d.arrival - j * 1.15) / 2.25);
        if (q >= 1) { item.visible = false; return; }
        item.visible = true;
        const start = new THREE.Vector3(dock.stopX, ware === 'timber' || ware === 'boards' ? 1.4 : 1.05, dock.z);
        const end = new THREE.Vector3(dock.yard[0] + (j - 1) * .8, start.y, dock.yard[2]);
        if (ware === 'iron') {
          const cycle = ((t - d.arrival) / 1.65 + j * .3) % 1;
          crane.pivot.rotation.y = smooth(cycle < .72 ? cycle / .72 : 1 - (cycle - .72) / .28) * Math.PI;
          if (j === Math.floor((t - d.arrival) / 1.65) % 3) {
            crane.socket.getWorldPosition(item.position); currentTransfer = { q: cycle, position: item.position.clone(), ware };
          } else item.position.copy(start);
        } else {
          const pathQ = smooth(q); item.position.copy(start).lerp(end, pathQ);
          item.position.y += Math.sin(pathQ * Math.PI) * .12;
          item.rotation.y = ware === 'timber' || ware === 'boards' ? Math.PI / 2 : 0;
          if (q > 0 && q < 1) currentTransfer = { q, position: item.position.clone(), ware };
        }
      });
      if (!unloading) crane.pivot.rotation.y *= .9;
      if (unloading) this.makeDeliveryPoses(d, ware, currentTransfer);
    }
  }

  makeDeliveryPoses(d, ware, transfer) {
    const dock = DOCKS[d.dock];
    const center = transfer?.position || new THREE.Vector3(dock.stopX, 1.05, dock.z);
    const poses = [];
    if (ware === 'timber') {
      for (let k = 0; k < 4; k++) poses.push({ position: new THREE.Vector3(center.x + (k < 2 ? -.8 : .8), .32, center.z + (k % 2 ? -1.25 : 1.25)), yaw: Math.PI / 2, mode: 'carry', carry: true, lock: true });
    } else if (ware === 'iron') {
      poses.push({ position: new THREE.Vector3(dock.x - .8, .32, dock.z - 1.2), yaw: 0, mode: 'plan' });
      poses.push({ position: new THREE.Vector3(dock.stopX - 1, .32, dock.z + .8), yaw: Math.PI / 2, mode: 'pull' });
    } else {
      for (let k = 0; k < 2; k++) poses.push({ position: new THREE.Vector3(center.x + (k ? .85 : -.85), .32, center.z), yaw: Math.PI / 2, mode: ware === 'bricks' ? 'pull' : 'carry', carry: true, lock: true });
    }
    poses.forEach((pose, k) => this.deliveryPoses.set(8 + k, pose));
  }

  defaultPose(id, t) {
    if (id === 0 || id === 1) return { position: new THREE.Vector3(id ? -9.5 : -12.5, 0, id ? 9.2 : 10.8), yaw: id ? -.7 : 2.4, mode: 'saw' };
    if (id === 2) return { position: new THREE.Vector3(-3.8, 0, 11), yaw: Math.PI, mode: 'plan' };
    if (id === 8) return { position: new THREE.Vector3(7, .05, 10), yaw: -Math.PI / 2, mode: 'walk' };
    if (id === 9) return { position: new THREE.Vector3(10, .05, 14), yaw: 0, mode: 'carry' };
    if (id === 10) return { position: new THREE.Vector3(12, .35, 5.5), yaw: Math.PI, mode: 'plan' };
    if (id === 11) return { position: new THREE.Vector3(9, .35, -6), yaw: Math.PI / 2, mode: 'walk' };
    const angle = id * 1.7 + t * .08;
    return { position: new THREE.Vector3(-5 + Math.sin(angle) * 5, 0, 9 + Math.cos(angle) * 1.5), yaw: angle + Math.PI, mode: 'walk' };
  }

  constructionPose(s, id, slot, t) {
    const p = clamp((t - s.start) / s.duration), pos = new THREE.Vector3(...s.site);
    let mode = 'hammer', yaw = 0, lock = false;
    if (s.kind === 'raise') {
      const z = s.site[2];
      if (p < .2) {
        const offset = 6 * (1 - smooth(clamp(p / .15))), xs = [-11.8, -8.2, -1.8, 1.8];
        pos.set(xs[slot], 0, z + offset - 7); mode = 'carry'; lock = true;
      } else if (p < .78) {
        if (slot < 2) { pos.set(-7 + slot * 4, 0, z + 7.5); mode = 'pull'; yaw = Math.PI; }
        else { pos.set(slot === 2 ? -13.2 : 3.2, 0, z + .8); mode = 'install'; yaw = slot === 2 ? -Math.PI / 2 : Math.PI / 2; }
      } else {
        pos.set(slot % 2 ? 3.1 : -13.1, 0, z + (slot < 2 ? .65 : -.65)); yaw = slot % 2 ? Math.PI / 2 : -Math.PI / 2;
      }
    } else if (s.kind === 'glass') {
      const side = s.index === 1 || s.index === 3; pos.y = 2.15;
      if (side) { pos.x += s.index === 1 ? .85 : -.85; pos.z += slot ? .75 : -.75; yaw = s.index === 1 ? -Math.PI / 2 : Math.PI / 2; }
      else { pos.x += slot ? 1.25 : -1.25; pos.z += .85; yaw = Math.PI; }
      mode = 'glass';
    } else if (s.kind === 'roof') {
      const side = slot % 2 ? 1 : -1, run = 8.2 - s.index * 1.5;
      pos.set(-5 + side * run, 7.35 + (9 - run) * 4 / 9, -4 + slot * 4); mode = 'roof'; yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    } else if (s.kind === 'excavate') {
      pos.y = -3.8;
      if (slot === 0) { mode = 'excavate'; pos.x += .5; pos.z += .4; yaw = Math.PI; }
      else {
        const q = (Math.sin((t - s.start) * .55) + 1) / 2;
        if (s.index === 0 || s.index === 1) { pos.set(-18 + (slot === 1 ? -.45 : .45), -3.8, lerp(-2, 7, q)); yaw = q > .5 ? 0 : Math.PI; }
        else { pos.set(lerp(-4, -17, q), -3.8, -5 + (slot === 1 ? -.5 : .5)); yaw = Math.PI / 2; }
        mode = 'pull';
      }
    } else if (['shoring', 'tunnelFloor', 'vaultFloor', 'vaultWall', 'racks', 'hoist', 'conveyor', 'insideStairs'].includes(s.kind)) {
      pos.y = s.kind === 'insideStairs' ? lerp(-3.6, .1, p) : -3.8;
      pos.x += slot ? 1.15 : -1.15; pos.z += slot ? .7 : -.5;
      mode = s.kind === 'vaultWall' ? 'masonry' : ['shoring', 'hoist'].includes(s.kind) ? 'install' : 'floor'; yaw = slot ? -Math.PI / 2 : Math.PI / 2;
    } else if (['stairs', 'entrance', 'portal'].includes(s.kind)) {
      pos.y = s.kind === 'stairs' ? lerp(0, -3.6, p) : 0; pos.x += slot ? 2.1 : -2.1; pos.z += 1;
      mode = s.kind === 'entrance' ? 'masonry' : 'hammer'; yaw = Math.PI;
    } else if (s.kind === 'floor') {
      pos.y = .2; pos.x += slot ? 2.3 : -2.3; pos.z += slot ? 1.5 : -1.5; mode = 'floor'; yaw = Math.PI;
    } else if (['masonry', 'stove'].includes(s.kind)) {
      pos.x += slot ? 2.2 : -1.6; pos.z += 1.8; mode = s.kind === 'masonry' ? 'masonry' : 'install'; yaw = Math.PI;
    } else if (s.kind === 'toys') {
      pos.y = -3.8; pos.x += slot ? 2 : -2; pos.z += 1.3; mode = 'toys'; yaw = Math.PI;
    } else if (s.kind === 'wiring') {
      pos.y = s.site[2] === -5 ? -3.8 : 0; pos.x += slot ? 1 : -1; mode = 'wiring'; yaw = Math.PI;
    } else if (['fire', 'open'].includes(s.kind)) {
      pos.x += slot ? 2 : -2; pos.z += 2; mode = 'plan'; yaw = Math.PI;
    } else if (s.kind === 'dormer') {
      pos.y = 9.1; pos.x += 1; pos.z += slot ? 1.4 : -1.4; mode = 'install'; yaw = -Math.PI / 2;
    } else {
      pos.x += slot ? 1.4 : -1.4; pos.z += 1.1; mode = s.kind === 'survey' ? 'plan' : 'hammer'; yaw = Math.PI;
    }
    return { position: pos, mode, yaw, lock };
  }

  update(t, realDt, simDt) {
    const snap = Math.abs(t - this.lastT) > 2 || simDt === 0; this.lastT = t;
    this.updateSleighs(t);
    const assignments = new Map(this.deliveryPoses), occupied = new Set([...assignments.keys()]);
    const active = this.timeline.steps.filter(s => t >= s.start && t < s.end);
    for (const s of active.filter(s => Array.isArray(s.crew))) s.crew.forEach((id, slot) => {
      if (!occupied.has(id)) { assignments.set(id, this.constructionPose(s, id, slot, t)); occupied.add(id); }
    });
    for (const s of active.filter(s => !Array.isArray(s.crew))) {
      let assigned = 0;
      for (const id of GENERAL_CREW) {
        if (occupied.has(id)) continue;
        assignments.set(id, this.constructionPose(s, id, assigned, t)); occupied.add(id);
        if (++assigned >= s.crew) break;
      }
    }
    for (const s of this.timeline.steps) {
      if (!Array.isArray(s.crew) || t < s.start - 3 || t >= s.start) continue;
      s.crew.forEach((id, slot) => {
        if (occupied.has(id)) return;
        assignments.set(id, this.constructionPose(s, id, slot, s.start)); occupied.add(id);
      });
    }
    this.elves.forEach((elf, id) => animateElf(elf, assignments.get(id) || this.defaultPose(id, t), t, simDt, snap));
    this.workshop.sawBlade.position.x = -11 + Math.sin(t * 6) * .55;
    const cut = active.find(s => s.kind === 'excavate');
    if (cut) {
      const q = (Math.sin((t - cut.start) * .55) + 1) / 2; this.cart.visible = true;
      if (cut.index === 0 || cut.index === 1) { this.cart.position.set(-18, -3.8, lerp(-2, 7, q) + 1.4); this.cart.rotation.y = 0; }
      else { this.cart.position.set(lerp(-4, -17, q) + 1.4, -3.8, -5); this.cart.rotation.y = Math.PI / 2; }
    } else this.cart.visible = false;
  }
}
