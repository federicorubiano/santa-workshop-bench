import * as THREE from '../lib/three.module.js';
import { xrayMatFor } from './mat.js';
import { makeLabelSprite } from './mat.js';
import { MAIN_TUN, VTUN, WTUN, VAULT_A, VAULT_B } from './build.js';

const OPACITY = {
  terrain: 0.26,
  shell: 0.2,
  roof: 0.17,
  interior: 0.8,
  underground: 1.0,
  ware: 0.6,
  prop: 0.88,
  elf: 1.0,
  fx: 1.0,
};

export class Xray {
  constructor(scene, build) {
    this.scene = scene;
    this.build = build;
    this.on = false;
    this.applied = new Map();
    this.acc = 0;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.builtBoxes = [];
    this.buildOverlay();
  }

  buildOverlay() {
    const mkLine = (pts, color, op) => {
      const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y + 0.15, p.z)));
      const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });
      const l = new THREE.Line(g, m);
      l.userData.cat = 'fx';
      this.group.add(l);
    };
    mkLine([new THREE.Vector3(18.2, 0, 19.5), new THREE.Vector3(10.8, -3, 19.5)], 0x6fe3ff, 0.9);
    mkLine([...MAIN_TUN, ...VTUN], 0x6fe3ff, 0.9);
    mkLine(WTUN, 0x6fe3ff, 0.9);
    [VAULT_A, VAULT_B].forEach((V) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(V.r, 0.07, 6, 40),
        new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.75, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(V.c.x, V.c.y + 0.2, V.c.z);
      this.group.add(ring);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(V.r, 24),
        new THREE.MeshBasicMaterial({ color: 0x2fa8d8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(V.c.x, V.c.y + 0.18, V.c.z);
      this.group.add(disc);
    });
    const labels = [
      ['RAMP −3 m', 15.5, 1.6, 19.5],
      ['TUNNEL', 7.5, -1.2, 22],
      ['VAULT A', VAULT_A.c.x, VAULT_A.c.y + 1.4, VAULT_A.c.z],
      ['VAULT B', VAULT_B.c.x, VAULT_B.c.y + 1.4, VAULT_B.c.z],
    ];
    labels.forEach(([t, x, y, z]) => {
      const s = makeLabelSprite(t, { bg: 'rgba(6,30,54,0.92)', fg: '#7fe4ff', scale: 2.2, depthTest: false });
      s.position.set(x, y, z);
      s.material.depthTest = false;
      this.group.add(s);
    });
  }

  applyOne(o) {
    if (!o.isMesh) return;
    const mat = o.material;
    if (!mat || !mat.userData || !mat.userData.cat) return;
    const cat = mat.userData.cat;
    const op = OPACITY[cat];
    if (op === undefined) return;
    if (this.applied.has(o)) return;
    this.applied.set(o, mat);
    o.material = xrayMatFor(mat, op);
    o.userData.xrShadow = o.castShadow;
    if (op < 0.9) o.castShadow = false;
  }

  restoreOne(o) {
    if (!o.isMesh) return;
    const orig = this.applied.get(o);
    if (!orig) return;
    o.material = orig;
    o.castShadow = o.userData.xrShadow !== undefined ? o.userData.xrShadow : true;
    this.applied.delete(o);
  }

  applyAll() {
    this.scene.traverse((o) => this.applyOne(o));
  }
  restoreAll() {
    for (const [o, mat] of this.applied) {
      o.material = mat;
      o.castShadow = o.userData.xrShadow !== undefined ? o.userData.xrShadow : true;
    }
    this.applied.clear();
  }

  set(v) {
    this.on = v;
    if (v) this.applyAll();
    else this.restoreAll();
    this.group.visible = v;
  }

  update(dt) {
    if (!this.on) return;
    this.acc += dt;
    if (this.acc > 0.5) {
      this.acc = 0;
      this.applyAll();
      const segs = this.build.tunnelSegs || [];
      segs.forEach((sg) => {
        const el = this.build.elements.find((e) => e.id === sg.id);
        if (el && el.done && !sg.xrBox) {
          const mid = sg.mid;
          const alongX = Math.abs(sg.dir.x) > Math.abs(sg.dir.z);
          const len = sg.a.distanceTo(sg.b);
          const b = new THREE.Mesh(
            new THREE.BoxGeometry(alongX ? len : 2.1, 2.3, alongX ? 2.1 : len),
            new THREE.MeshBasicMaterial({ color: 0x59ffa8, transparent: true, opacity: 0.13, depthWrite: false })
          );
          b.position.set(mid.x, mid.y + 1.15, mid.z);
          this.group.add(b);
          sg.xrBox = b;
        }
      });
    }
  }
}
