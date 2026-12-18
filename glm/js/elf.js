import * as THREE from '../lib/three.module.js';
import { M } from './mat.js';
import { sh } from './props.js';
import { groundH } from './env.js';

const SKIN = new THREE.MeshStandardMaterial({ color: '#f2c49b', roughness: 0.65 });
SKIN.userData.cat = 'elf';
const BLACK = new THREE.MeshStandardMaterial({ color: '#201812', roughness: 0.5 });
BLACK.userData.cat = 'elf';

const TUNICS = ['#b03a3e', '#1f6d48', '#2b5f9e', '#8a4a9e', '#c07a2a', '#37788c', '#a83a5e', '#3e7a3e', '#5a4a9e', '#b05a2a'];
const HATS = ['#c9402f', '#2a7a4e', '#c9a02c', '#d05a7a', '#7a2a2a', '#2a5a8a'];

function makeArm() {
  const geo = new THREE.CylinderGeometry(0.042, 0.034, 1, 7);
  geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, SKIN.clone());
  m.material.color.offsetHSL(0, 0, -0.04);
  m.userData.cat = 'elf';
  m.castShadow = true;
  m.scale.y = 0.3;
  m.position.set(0.15, 0.75, 0);
  return m;
}

export class Elf {
  constructor(idx, scene) {
    this.idx = idx;
    this.root = new THREE.Group();
    this.yaw = 0;
    this.speed = 1.55;
    this.state = 'idle';
    this.phase = 0;
    this.path = null;
    this.seg = 0;
    this.segT = 0;
    this.workKind = null;
    this.workTarget = new THREE.Vector3();
    this.workTime = 0;
    this.workDur = 0;
    this.tool = null;
    this.load = null;
    this.loadMode = null;
    this.gripWorld = null;
    this.faceTarget = null;
    this.idleT = Math.random() * 10;
    this.busy = false;
    this.teamInfo = null;
    this.hatLamp = null;
    this.root.position.set(0, 0, 0);

    const g = this.root;
    this.hipL = new THREE.Group();
    this.hipL.position.set(0.085, 0.42, 0);
    this.hipR = new THREE.Group();
    this.hipR.position.set(-0.085, 0.42, 0);
    const legGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.4, 7);
    legGeo.translate(0, -0.2, 0);
    [this.hipL, this.hipR].forEach((hip) => {
      const leg = new THREE.Mesh(legGeo, SKIN);
      leg.castShadow = true;
      leg.userData.cat = 'elf';
      hip.add(leg);
      const boot = sh(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), BLACK));
      boot.scale.set(1, 0.7, 1.35);
      boot.position.set(0, -0.4, 0.03);
      hip.add(boot);
      g.add(hip);
    });

    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.44, 0);
    g.add(this.torso);
    const tunicMat = new THREE.MeshStandardMaterial({ color: TUNICS[idx % TUNICS.length], roughness: 0.75 });
    tunicMat.userData.cat = 'elf';
    const tunic = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.42, 10), tunicMat));
    tunic.position.y = 0.21;
    this.torso.add(tunic);
    const belt = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.17, 0.05, 10), BLACK));
    belt.position.y = 0.14;
    this.torso.add(belt);
    const buckle = sh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.02), M.gold));
    buckle.position.set(0, 0.14, 0.165);
    this.torso.add(buckle);
    const collar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.05, 10), new THREE.MeshStandardMaterial({ color: '#e8e2d4', roughness: 0.8 })));
    collar.material.userData.cat = 'elf';
    collar.position.y = 0.4;
    this.torso.add(collar);

    this.head = new THREE.Group();
    this.head.position.y = 0.44;
    this.torso.add(this.head);
    const headM = sh(new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), SKIN));
    this.head.add(headM);
    const nose = sh(new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 7), SKIN));
    nose.position.set(0, -0.005, 0.14);
    this.head.add(nose);
    [-0.052, 0.052].forEach((x) => {
      const eye = sh(new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 7), BLACK));
      eye.position.set(x, 0.035, 0.125);
      this.head.add(eye);
    });
    [-0.13, 0.13].forEach((x) => {
      const ear = sh(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 6), SKIN));
      ear.rotation.z = x > 0 ? -Math.PI / 2 : Math.PI / 2;
      ear.position.set(x, 0.01, 0.01);
      this.head.add(ear);
    });
    const hatMat = new THREE.MeshStandardMaterial({ color: HATS[idx % HATS.length], roughness: 0.8 });
    hatMat.userData.cat = 'elf';
    const hat = sh(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 10), hatMat));
    hat.position.set(0, 0.17, -0.01);
    hat.rotation.x = -0.12;
    this.head.add(hat);
    const pom = sh(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 7), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.9 })));
    pom.material.userData.cat = 'elf';
    pom.position.set(0, 0.35, -0.06);
    this.head.add(pom);
    this.hatTip = pom;

    this.armL = makeArm();
    this.armL.position.x = 0.155;
    this.armR = makeArm();
    this.armR.position.x = -0.155;
    this.torso.add(this.armL, this.armR);
    this.handL = sh(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 7), SKIN));
    this.handR = sh(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 7), SKIN));
    this.torso.add(this.handL, this.handR);
    this.toolHolder = new THREE.Group();
    this.torso.add(this.toolHolder);

    scene.add(this.root);
    this.root.position.set(0, 0, 0);
  }

  setHatLamp(on) {
    if (on && !this.hatLamp) {
      const lm = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 7), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffbf50', emissiveIntensity: 1.6 }));
      lm.userData.cat = 'elf';
      this.hatLamp = lm;
      this.hatTip.add(lm);
      lm.position.y = 0.04;
    } else if (!on && this.hatLamp) {
      this.hatLamp.removeFromParent();
      this.hatLamp = null;
    }
  }

  goTo(points, speed = 1.55) {
    this.path = points
      .map((p) => new THREE.Vector3(isFinite(p.x) ? p.x : 0, p.y !== undefined && isFinite(p.y) ? p.y : groundH(isFinite(p.x) ? p.x : 0, isFinite(p.z) ? p.z : 0), isFinite(p.z) ? p.z : 0))
    this.seg = 0;
    this.segT = 0;
    this.speed = speed;
    this.state = 'walk';
    const self = this;
    return () => self.state !== 'walk';
  }

  faceTo(p) {
    this.faceTarget = new THREE.Vector3(p.x, p.y || 0, p.z);
  }

  work(kind, target, dur, tool = null) {
    this.state = 'work';
    this.workKind = kind;
    this.workTarget = new THREE.Vector3().copy(target);
    this.workDur = dur;
    this.workTime = 0;
    this.workDir = new THREE.Vector3(target.x - this.root.position.x, 0, target.z - this.root.position.z);
    if (this.workDir.lengthSq() < 0.01) this.workDir.set(0, 0, 1);
    this.workDir.normalize();
    this.faceTarget = this.workTarget;
    this.setTool(tool);
    const self = this;
    return () => self.workTime >= self.workDur;
  }

  setTool(tool) {
    this.toolHolder.clear();
    this.tool = null;
    if (tool) {
      this.tool = tool;
      tool.group.position.set(0, 0, 0);
      this.toolHolder.add(tool.group);
    }
  }

  attachLoad(mesh, mode = 'front') {
    this.load = mesh;
    this.loadMode = mode;
    mesh.getWorldPosition(new THREE.Vector3());
    this.root.add(mesh);
    const s = mesh.scale;
    if (mode === 'front') mesh.position.set(0, 0.52, 0.34);
    else if (mode === 'high') mesh.position.set(0, 0.68, 0.3);
    else if (mode === 'back') mesh.position.set(0, 0.95, -0.18);
    mesh.rotation.set(0, 0, 0);
    return mesh;
  }

  detachLoad() {
    const m = this.load;
    if (m) {
      const wp = m.getWorldPosition(new THREE.Vector3());
      const wq = m.getWorldQuaternion(new THREE.Quaternion());
      this.root.remove(m);
      m.position.copy(wp);
      m.quaternion.copy(wq);
    }
    this.load = null;
    this.loadMode = null;
    return m;
  }

  update(dt) {
    const g = this.root;
    if (!isFinite(g.position.x) || !isFinite(g.position.y) || !isFinite(g.position.z)) {
      g.position.set(0, 0, 14.5);
      this.state = 'idle';
      this.path = null;
      this.gripWorld = null;
      this.load = null;
    }
    if (this.state === 'walk' && this.path) {
      const a = this.path[this.seg];
      const b = this.path[this.seg + 1];
      if (b) {
        const segLen = a.distanceTo(b);
        const step = this.speed * dt;
        this.segT += step / Math.max(segLen, 0.0001);
        if (this.segT >= 1) {
          this.segT = 0;
          this.seg++;
          if (this.seg >= this.path.length - 1) {
            this.state = 'idle';
            this.path = null;
          }
        }
        if (this.state === 'walk') {
          const t = this.segT;
          const px = a.x + (b.x - a.x) * t;
          const pz = a.z + (b.z - a.z) * t;
          const py = a.y + (b.y - a.y) * t;
          const dirYaw = Math.atan2(b.x - a.x, b.z - a.z);
          let dy = dirYaw - this.yaw;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          this.yaw += dy * Math.min(1, dt * 10);
          g.position.set(px, py, pz);
          this.phase += (this.speed * dt) / 0.34;
        }
      } else {
        this.state = 'idle';
        this.path = null;
      }
    }

    this.torso.position.y = 0.44;
    if (this.state === 'idle') this.idleT += dt;
    if (this.state === 'work') {
      this.workTime += dt;
      this.phase += dt * 3.2;
      if (this.workTarget) this.faceTarget = this.workTarget;
    }
    if (this.state === 'carry') this.phase += (this.speed * dt) / 0.34;
    if (this.state === 'walk' && this.load) this.state = 'carry';
    if (this.state === 'carry' && !this.load) this.state = 'walk';

    if (this.faceTarget) {
      const dYaw = Math.atan2(this.faceTarget.x - g.position.x, this.faceTarget.z - g.position.z);
      let dy = dYaw - this.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      this.yaw += dy * Math.min(1, dt * 6);
    }
    g.rotation.y = this.yaw;

    let bob = 0;
    let legL = 0, legR = 0;
    const moving = this.state === 'walk' || this.state === 'carry';
    if (moving) {
      const sw = Math.sin(this.phase * Math.PI);
      legL = sw * 0.62;
      legR = -sw * 0.62;
      bob = Math.abs(Math.cos(this.phase * Math.PI)) * 0.045;
      this.torso.rotation.x = 0.07;
    } else {
      this.torso.rotation.x = Math.sin(this.idleT * 1.4) * 0.015;
      const sway = Math.sin(this.idleT * 0.9) * 0.05;
      legL = sway;
      legR = -sway * 0.4;
      bob = Math.sin(this.idleT * 2.6) * 0.008;
    }
    this.hipL.rotation.x = legL;
    this.hipR.rotation.x = legR;
    this.head.rotation.y = Math.sin(this.idleT * 0.7) * 0.14 * (moving ? 0.3 : 1);

    const handL = new THREE.Vector3(0.19, 0.46 + bob, 0.02);
    const handR = new THREE.Vector3(-0.19, 0.46 + bob, 0.02);
    if (moving) {
      const sw = Math.sin(this.phase * Math.PI);
      handL.y += 0.06;
      handR.y += 0.06;
      handL.z = sw * 0.12;
      handR.z = -sw * 0.12;
      if (this.loadMode === 'front') {
        handL.set(0.12, 0.56, 0.38);
        handR.set(-0.12, 0.56, 0.38);
      } else if (this.loadMode === 'high') {
        handL.set(0.1, 0.66, 0.3);
        handR.set(-0.1, 0.66, 0.3);
      } else if (this.loadMode === 'back') {
        handL.set(0.1, 0.92, -0.1);
        handR.set(-0.1, 0.92, -0.1);
      }
    } else if (this.state === 'work') {
      this.workPose(handL, handR);
    }
    if (this.gripWorld && (this.state === 'walk' || this.state === 'carry')) {
      const inv = this.root.matrixWorld.clone().invert();
      const gp = (w) => {
        const v = w.clone().applyMatrix4(inv);
        if (v.length() > 1.4) v.setLength(1.4);
        return v;
      };
      const gl = this.gripWorld.left ? gp(this.gripWorld.left) : handL;
      const gr = this.gripWorld.right ? gp(this.gripWorld.right) : handR;
      handL.copy(gl);
      handR.copy(gr);
    }
    this.applyArm(this.armL, this.handL, handL, true);
    this.applyArm(this.armR, this.handR, handR, false);
  }

  workPose(handL, handR) {
    const t = this.workTarget;
    const local = this.root.worldToLocal(t.clone());
    const ph = Math.sin(this.phase * Math.PI);
    const k = this.workKind;
    this.torso.rotation.x = 0.1;
    if (k === 'hammer' || k === 'tap') {
      const h = k === 'tap' ? 0.1 : 0.26;
      handR.set(local.x - 0.02, local.y + 0.05 + Math.max(ph, 0) * h + 0.06, local.z + 0.06);
      handL.set(local.x - 0.16, local.y + 0.02, local.z + 0.12);
      this.torso.rotation.x = 0.14 + Math.max(ph, 0) * 0.1;
    } else if (k === 'saw') {
      handR.set(local.x + 0.1 + ph * 0.16, local.y + 0.1, local.z + 0.12);
      handL.set(local.x + ph * 0.16 - 0.06, local.y + 0.14, local.z + 0.16);
    } else if (k === 'dig' || k === 'shovel') {
      const up = k === 'dig' ? 0.6 : 0.34;
      const sw = Math.max(Math.sin(this.phase * Math.PI), 0);
      handR.set(local.x - 0.06, local.y + 0.2 + sw * up, local.z + 0.18);
      handL.set(local.x + 0.06, local.y + 0.32 + sw * up * 1.3, local.z + 0.22);
      this.torso.rotation.x = 0.12 + sw * 0.22;
    } else if (k === 'hang') {
      handR.set(local.x - 0.04, local.y - 0.06, local.z + 0.1);
      handL.set(local.x + 0.06, local.y - 0.02, local.z + 0.14);
      this.torso.rotation.x = -0.08;
    } else if (k === 'paint' || k === 'wipe') {
      handR.set(local.x + Math.cos(this.phase * Math.PI) * 0.14, local.y + 0.06, local.z + 0.1);
      handL.set(local.x - 0.14, local.y, local.z + 0.12);
    } else if (k === 'chop') {
      const sw = Math.max(Math.sin(this.phase * Math.PI), 0);
      handR.set(local.x - 0.03, local.y + 0.15 + sw * 0.4, local.z + 0.12);
      handL.set(local.x + 0.04, local.y + 0.28 + sw * 0.5, local.z + 0.16);
    } else if (k === 'cheer') {
      const hop = Math.abs(Math.sin(this.phase * Math.PI * 2));
      handL.set(0.16, 1.05 + hop * 0.15, 0.05);
      handR.set(-0.16, 1.1 - hop * 0.12, 0.05);
      this.torso.position.y = 0.44 + hop * 0.08;
      this.torso.rotation.x = -0.08;
    } else if (k === 'hoist') {
      const sw = Math.sin(this.phase * Math.PI * 2);
      handL.set(0.14, 0.95 + sw * 0.18, 0.14);
      handR.set(-0.14, 0.95 - sw * 0.18, 0.14);
      this.torso.rotation.x = 0.1 - sw * 0.05;
    } else if (k === 'measure') {
      handR.set(local.x + 0.1, 0.6, local.z + 0.16);
      handL.set(local.x - 0.05, 0.55, local.z + 0.1);
      this.torso.rotation.x = 0.05;
    }
  }

  applyArm(arm, handMesh, targetLocal, isLeft) {
    const shoulder = new THREE.Vector3(isLeft ? 0.155 : -0.155, 0.34, 0);
    const dir = targetLocal.clone().sub(shoulder);
    const len = Math.min(dir.length(), 0.36);
    if (dir.lengthSq() < 1e-6) dir.set(isLeft ? 1 : -1, -1, 0);
    dir.normalize();
    arm.position.copy(shoulder);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    arm.scale.set(1, len, 1);
    handMesh.position.copy(shoulder).addScaledVector(dir, len);
    if (this.tool && this.state === 'work' && isLeft === false) {
      const grip = new THREE.Vector3(shoulder.x, shoulder.y, 0).addScaledVector(dir, len * 0.96);
      this.toolHolder.position.copy(grip);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.toolHolder.quaternion.copy(q);
    }
  }

  get pos() {
    return this.root.position;
  }
}
