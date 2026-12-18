import * as THREE from '../lib/three.module.js';
import { M } from './mat.js';
import { sh, box, cyl, sph } from './props.js';
import { ICE_Y, riverZ } from './env.js';

export const DOCK_X = 10;

function riverPt(x) {
  return { x, y: ICE_Y, z: riverZ(x) };
}
function riverTangent(x) {
  const d = 0.5;
  const a = riverZ(x - d), b = riverZ(x + d);
  const dx = 2 * d, dz = b - a;
  const len = Math.hypot(dx, dz);
  return { x: dx / len, z: dz / len };
}

function makeAntler(mat) {
  const g = new THREE.Group();
  g.add(cyl(0.02, 0.03, 0.3, mat, 0, 0.15, 0, 5));
  const b1 = cyl(0.016, 0.02, 0.2, mat, 0.09, 0.22, 0, 5);
  b1.rotation.z = 0.9;
  g.add(b1);
  const b2 = cyl(0.014, 0.018, 0.16, mat, -0.07, 0.28, 0, 5);
  b2.rotation.z = -0.8;
  g.add(b2);
  return g;
}

export function makeReindeer() {
  const g = new THREE.Group();
  const body = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.85, 6, 10), M.furBrown));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.78;
  g.add(body);
  const chest = sph(0.3, M.furCream, 0.45, 0.78, 0);
  g.add(chest);
  const rump = sph(0.3, M.furBrown, -0.45, 0.78, 0);
  g.add(rump);
  const tail = sph(0.09, M.furCream, -0.68, 0.92, 0);
  g.add(tail);
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 8), M.furBrown));
  neck.position.set(0.52, 1.02, 0);
  neck.rotation.z = -0.5;
  g.add(neck);
  const head = new THREE.Group();
  head.position.set(0.78, 1.22, 0);
  const skull = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 4, 8), M.furBrown));
  skull.rotation.z = Math.PI / 2 - 0.15;
  head.add(skull);
  const snout = sph(0.1, M.furCream, 0.26, -0.05, 0);
  head.add(snout);
  const nose = sph(0.05, M.noseGlow, 0.36, -0.05, 0);
  head.add(nose);
  const eyeL = sph(0.028, new THREE.MeshStandardMaterial({ color: '#1c1410' }), 0.05, 0.06, 0.11);
  const eyeR = sph(0.028, eyeL.material, 0.05, 0.06, -0.11);
  head.add(eyeL, eyeR);
  const antL = makeAntler(M.timberDark);
  antL.position.set(-0.02, 0.14, 0.1);
  antL.rotation.x = -0.3;
  const antR = makeAntler(M.timberDark);
  antR.position.set(-0.02, 0.14, -0.1);
  antR.rotation.x = 0.3;
  head.add(antL, antR);
  g.add(head);
  g.userData.head = head;

  const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.75, 6);
  legGeo.translate(0, -0.375, 0);
  const legs = [];
  [[0.4, 0.2], [0.4, -0.2], [-0.42, 0.2], [-0.42, -0.2]].forEach(([lx, lz], i) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.72, lz);
    const leg = sh(new THREE.Mesh(legGeo, M.furBrown));
    leg.userData.cat = 'prop';
    hip.add(leg);
    const hoof = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 6), new THREE.MeshStandardMaterial({ color: '#20242c' })));
    hoof.position.y = -0.72;
    hip.add(hoof);
    g.add(hip);
    legs.push(hip);
  });
  g.userData.legs = legs;

  const collar = cyl(0.19, 0.19, 0.07, M.leatherRed, 0.42, 1.0, 0, 10);
  g.add(collar);
  for (let i = 0; i < 5; i++) {
    const bell = sph(0.035, M.gold, 0.42, 0.95 + Math.sin(i * 1.2) * 0.03, Math.cos(i * 1.2) * 0.17);
    g.add(bell);
  }
  const harness = box(0.05, 0.06, 0.68, M.leatherRed, 0.3, 0.95, 0);
  g.add(harness);
  return g;
}

export function makeSleighBody() {
  const g = new THREE.Group();
  const deck = box(2.1, 0.1, 1.1, M.timberDark, 0, 0.42, 0);
  g.add(deck);
  [-0.52, 0.52].forEach((z) => {
    const rail = box(2.1, 0.34, 0.07, M.leatherRed, 0, 0.63, z);
    g.add(rail);
    for (let i = 0; i < 3; i++) {
      const slat = box(0.07, 0.3, 0.05, M.gold, -0.7 + i * 0.7, 0.62, z + (z > 0 ? 0.04 : -0.04));
      g.add(slat);
    }
  });
  const back = box(0.08, 0.5, 1.05, M.leatherRed, -1.02, 0.65, 0);
  g.add(back);
  const front = box(0.08, 0.24, 1.05, M.leatherRed, 1.02, 0.58, 0);
  g.add(front);
  const seat = box(0.55, 0.16, 0.9, M.leatherRed, -0.72, 0.6, 0);
  g.add(seat);
  [-0.42, 0.42].forEach((z) => {
    const runner = box(2.3, 0.07, 0.08, M.ironDark, 0, 0.14, z);
    g.add(runner);
    const curl = sh(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 10, Math.PI * 0.9), M.ironDark));
    curl.position.set(1.15, 0.22, z);
    curl.rotation.y = Math.PI / 2;
    curl.rotation.z = -0.5;
    g.add(curl);
    [[-0.9, 0.18], [0.9, 0.18]].forEach(([x]) => {
      g.add(box(0.06, 0.26, 0.06, M.timberDark, x, 0.28, z));
    });
  });
  const trim = box(2.12, 0.05, 0.05, M.gold, 0, 0.82, 0.54);
  g.add(trim);
  return g;
}

const trailGeo = new THREE.PlaneGeometry(0.34, 0.9);
trailGeo.rotateX(-Math.PI / 2);

export class Sleigh {
  constructor(scene, manager, manifest, makeMeshFn) {
    this.scene = scene;
    this.manager = manager;
    this.makeMeshFn = makeMeshFn;
    this.group = new THREE.Group();
    this.body = makeSleighBody();
    this.reindeer = makeReindeer();
    this.reindeer.position.set(2.35, 0, 0);
    this.group.add(this.body, this.reindeer);
    [[-0.42, 0.42], [0.42, 0.42]].forEach(([z]) => {
      const rope = cyl(0.012, 0.012, 1.35, M.rope, 1.62, 0.92, z, 5);
      rope.rotation.z = Math.PI / 2 - 0.18;
      this.group.add(rope);
    });
    scene.add(this.group);
    this.state = 'in';
    this.x = -105 - Math.random() * 40;
    this.lane = 0;
    this.laneTarget = 0;
    this.speed = 0;
    this.moorX = DOCK_X - 1.15;
    this.cargo = [];
    this.manifest = manifest;
    this.t = Math.random() * 10;
    this.trail = [];
    this.trailAcc = 0;
    this.stackCargo();
  }

  stackCargo() {
    this.cargo = [];
    this.manifest.forEach((item, i) => {
      const mesh = this.makeMeshFn(item.type);
      mesh.userData.ware = item.type;
      this.group.add(mesh);
      const col = i % 2;
      const row = Math.floor(i / 2);
      let p;
      if (item.type === 'log') p = { x: 0.05, y: 0.5 + row * 0.17, z: (col - 0.5) * 0.4 };
      else if (item.type === 'stone') p = { x: 0, y: 0.66 + row * 0.46, z: (col - 0.5) * 0.46 };
      else if (item.type === 'plank') p = { x: 0, y: 0.55 + row * 0.22, z: (col - 0.5) * 0.42 };
      else if (item.type === 'iron') p = { x: 0, y: 0.47 + row * 0.44, z: (col - 0.5) * 0.44 };
      else p = { x: 0, y: 0.47 + row * 0.34, z: (col - 0.5) * 0.42 };
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.set(0, item.type === 'log' ? Math.PI / 2 : 0, 0);
      this.cargo.push({ type: item.type, mesh, row, col });
    });
  }

  takeItem(idx) {
    const c = this.cargo[idx];
    if (!c) return null;
    this.cargo.splice(idx, 1);
    this.group.remove(c.mesh);
    return c.mesh;
  }

  update(dt, dockFree) {
    this.t += dt;
    const dockLaneZ = 1.9;
    if (this.state === 'in') {
      if (this.moorX - this.x < 30 && !dockFree) {
        this.state = 'hold';
      }
      this.laneTarget = 0;
      const dist = this.moorX - this.x;
      const targetSpeed = Math.min(7.2, Math.max(0.6, dist * 0.45));
      if (dist < 26) this.laneTarget = dockLaneZ * Math.min(1, (26 - dist) / 18);
      this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 1.4);
      this.x += this.speed * dt;
      if (dist <= 0.05 && this.speed < 0.9) {
        this.x = this.moorX;
        this.state = 'moored';
        this.manager.onMoored(this);
      }
    } else if (this.state === 'hold') {
      this.speed += (0 - this.speed) * Math.min(1, dt * 2);
      this.x += this.speed * dt;
      if (dockFree) {
        this.state = 'in';
      }
    } else if (this.state === 'moored') {
      this.speed *= Math.max(0, 1 - dt * 2);
      this.laneTarget = dockLaneZ;
      if (this.cargo.length === 0) {
        this.departTimer = (this.departTimer || 0) + dt;
        if (this.departTimer > 3) {
          this.state = 'out';
          this.manager.onDeparted(this);
        }
      }
    } else if (this.state === 'out') {
      this.laneTarget = 0;
      this.speed += (8.5 - this.speed) * Math.min(1, dt * 0.7);
      this.x += this.speed * dt;
      if (this.x > 130) {
        this.state = 'gone';
        this.group.visible = false;
      }
    }
    this.lane += (this.laneTarget - this.lane) * Math.min(1, dt * 1.2);

    const z = riverZ(this.x) + this.lane;
    const tan = riverTangent(this.x);
    const yaw = Math.atan2(tan.x, tan.z);
    this.group.position.set(this.x, ICE_Y + 0.02 + Math.sin(this.t * 7) * 0.008 * Math.min(this.speed, 4), z);
    this.group.rotation.y = yaw;
    const curv = (riverZ(this.x + 2) - riverZ(this.x - 2)) / 4;
    this.group.rotation.z = THREE.MathUtils.clamp(-curv * this.speed * 0.35, -0.09, 0.09);
    this.group.rotation.x = THREE.MathUtils.clamp(-(this.speed - (this.lastSpeed || 0)) * 0.008, -0.05, 0.05);
    this.lastSpeed = this.speed;

    const gallop = Math.min(this.speed / 7.2, 1);
    const ph = this.t * Math.PI * 2 * (1.2 + gallop * 3.4);
    const legs = this.reindeer.userData.legs;
    legs.forEach((leg, i) => {
      const base = i < 2 ? 0 : Math.PI * 0.9;
      const s = Math.sin(ph * (0.5 + gallop * 0.5) + base + (i % 2) * Math.PI);
      leg.rotation.x = s * (0.15 + gallop * 0.55);
    });
    this.reindeer.position.y = Math.abs(Math.sin(ph * 0.5)) * 0.05 * gallop + 0.02 * Math.sin(this.t * 6);
    this.reindeer.userData.head.rotation.z = -0.08 + Math.sin(this.t * 3.1) * 0.05 - gallop * 0.15;

    if (this.speed > 3.5 && this.state !== 'gone') {
      this.trailAcc += this.speed * dt;
      if (this.trailAcc > 0.9) {
        this.trailAcc = 0;
        const m = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
        m.position.set(this.x, ICE_Y + 0.012, z + (Math.random() - 0.5) * 0.5);
        m.rotation.y = yaw;
        this.scene.add(m);
        this.trail.push({ m, age: 0 });
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const tr = this.trail[i];
      tr.age += dt;
      tr.m.material.opacity = Math.max(0, 0.5 * (1 - tr.age / 5));
      if (tr.age > 5) {
        this.scene.remove(tr.m);
        this.trail.splice(i, 1);
      }
    }
  }
}
