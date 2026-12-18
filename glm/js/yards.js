import * as THREE from '../lib/three.module.js';
import { M } from './mat.js';
import { sh, box, cyl, sph, makeLog, makePlankBundle, makeStoneBlock, makeIronIngotCrate, makeCrate, makeLantern, makeSignpost } from './props.js';
import { groundH } from './env.js';

export const WARE = {
  log: { label: 'Timber', carry: 'roll' },
  plank: { label: 'Planks', carry: 'team2' },
  stone: { label: 'Stone', carry: 'team2' },
  iron: { label: 'Iron', carry: 'soloBack' },
  lantern: { label: 'Lanterns', carry: 'soloFront' },
  coal: { label: 'Coal', carry: 'soloShoulder' },
};

export function makeWareMesh(type) {
  if (type === 'log') return makeLog(2.3, 0.16);
  if (type === 'plank') return makePlankBundle(4, 2.2);
  if (type === 'stone') return makeStoneBlock();
  if (type === 'iron') return makeIronIngotCrate(0.56);
  if (type === 'lantern') {
    const g = makeCrate(0.44, M.timberDark);
    const l = makeLantern();
    l.position.y = 0.32;
    l.visible = true;
    g.add(l);
    return g;
  }
  if (type === 'coal') {
    const g = new THREE.Group();
    const sack = sph(0.24, new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.85 }), 0, 0.24, 0);
    sack.scale.set(1, 0.85, 0.9);
    g.add(sack);
    g.add(cyl(0.06, 0.1, 0.1, M.rope, 0, 0.44, 0, 6));
    return g;
  }
  return makeCrate(0.4);
}

function shed(w, d, h) {
  const g = new THREE.Group();
  [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].forEach(([x, z]) => {
    g.add(box(0.1, h, 0.1, M.timberDark, x, h / 2, z));
  });
  const roof1 = box(w + 0.7, 0.06, d * 0.62, M.plank, 0, h + 0.16, -d * 0.22);
  roof1.rotation.x = 0.42;
  const roof2 = box(w + 0.7, 0.06, d * 0.62, M.plank, 0, h + 0.16, d * 0.22);
  roof2.rotation.x = -0.42;
  g.add(roof1, roof2);
  g.add(box(w + 0.7, 0.1, 0.12, M.timberDark, 0, h + 0.36, 0));
  return g;
}

class Yard {
  constructor(scene, name, x, z, layoutFn, rot = 0) {
    this.scene = scene;
    this.name = name;
    this.x = x;
    this.z = z;
    this.y = groundH(x, z);
    this.rot = rot;
    this.units = [];
    this.layoutFn = layoutFn;
    this.group = new THREE.Group();
    this.group.position.set(x, this.y, z);
    this.group.rotation.y = rot;
    scene.add(this.group);
  }
  addUnit(type, mesh = null) {
    const m = mesh || makeWareMesh(type);
    const p = this.layoutFn(this.units.length);
    this.group.add(m);
    m.position.set(p.x, p.y, p.z);
    m.rotation.set(0, (p.ry || 0) + (type === 'log' ? Math.PI / 2 : 0), 0);
    this.units.push({ type, mesh: m });
    return m;
  }
  takeUnit() {
    const u = this.units.pop();
    if (!u) return null;
    this.group.remove(u.mesh);
    return u;
  }
  get count() {
    return this.units.length;
  }
  topMesh() {
    return this.units.length ? this.units[this.units.length - 1].mesh : null;
  }
}

export class Yards {
  constructor(scene) {
    this.scene = scene;
    this.byType = {};

    const sign = (t, x, z, ry) => {
      const s = makeSignpost(t);
      s.position.set(x, groundH(x, z), z);
      s.rotation.y = ry;
      scene.add(s);
    };

    this.timber = new Yard(scene, 'Timber', 3.2, 12.4, (i) => {
      const level = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.36 : 0.36;
      return { x: side, y: 0.18 + level * 0.33, z: 0 };
    });
    const cribRail1 = box(0.14, 0.5, 2.9, M.timberDark, -0.75, 0.25, 0);
    const cribRail2 = box(0.14, 0.5, 2.9, M.timberDark, 0.75, 0.25, 0);
    this.timber.group.add(cribRail1, cribRail2);
    this.byType.log = this.timber;
    sign('TIMBER', 3.2, 14.6, Math.PI * 0.05);

    this.planks = new Yard(scene, 'Planks', -2.2, 12.6, (i) => {
      const level = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.34 : 0.34;
      return { x: 0, y: 0.52 + level * 0.2, z: side };
    });
    const trestA = box(0.16, 0.55, 0.16, M.timberDark, -1.0, 0.27, 0);
    const trestB = box(0.16, 0.55, 0.16, M.timberDark, 1.0, 0.27, 0);
    this.planks.group.add(trestA, trestB);
    this.byType.plank = this.planks;
    sign('PLANKS', -2.2, 14.8, -0.1);

    this.stone = new Yard(scene, 'Stone', 14.6, 12.2, (i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      return { x: (col - 1) * 0.68, y: 0.02, z: row * 0.52 };
    });
    this.byType.stone = this.stone;
    sign('STONE', 14.6, 14.4, 0.15);

    this.ironShedPos = [-7.4, 11.8];
    this.iron = new Yard(scene, 'Iron', -7.4, 11.8, (i) => {
      const level = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.34 : 0.34;
      return { x: 0, y: 0.04 + level * 0.42, z: side };
    });
    const shed1 = shed(2.2, 1.6, 1.5);
    this.iron.group.add(shed1);
    this.byType.iron = this.iron;
    sign('IRON', -7.4, 14.0, -0.12);

    this.lantern = new Yard(scene, 'Lanterns', -11.6, 13.6, (i) => {
      const level = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.28 : 0.28;
      return { x: 0, y: 0.62 + level * 0.34, z: side };
    });
    const shelf = box(2.0, 0.08, 1.0, M.plank, 0, 0.56, 0);
    const shelfPosts = [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]].map(([x, z]) => box(0.08, 0.56, 0.08, M.timberDark, x, 0.28, z));
    this.lantern.group.add(shelf, ...shelfPosts);
    this.byType.lantern = this.lantern;
    sign('LANTERNS', -11.6, 15.8, -0.15);

    this.coal = new Yard(scene, 'Coal', -4.6, 15.4, (i) => {
      const row = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.3 : 0.3;
      return { x: side, y: 0.02, z: row * 0.5 };
    });
    this.byType.coal = this.coal;
    sign('COAL', -4.6, 17.6, -0.08);

    this.seeded = false;
  }
  yardFor(type) {
    return this.byType[type];
  }
  count(type) {
    const y = this.byType[type];
    return y ? y.count : 0;
  }
  takeUnit(type) {
    const y = this.byType[type];
    return y ? y.takeUnit() : null;
  }
  addUnit(type, mesh = null) {
    const y = this.byType[type];
    return y ? y.addUnit(type, mesh) : null;
  }
}
