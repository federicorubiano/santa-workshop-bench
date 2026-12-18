import * as THREE from '../lib/three.module.js';
import { groundH } from './env.js';

export class FPController {
  constructor(camera, dom, build) {
    this.camera = camera;
    this.dom = dom;
    this.build = build;
    this.active = false;
    this.pos = new THREE.Vector3(0, 1.6, 14);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI;
    this.pitch = -0.05;
    this.keys = {};
    this.ray = new THREE.Raycaster();
    this.down = new THREE.Vector3(0, -1, 0);
    this.tmp = new THREE.Vector3();
    this.headT = 0;
    this.walking = false;
    this.lamp = new THREE.PointLight('#ffe2b0', 0, 7, 1.6);
    build.sceneRef = build;
    if (build.scene) build.scene.add(this.lamp);

    this.onKeyDown = (e) => {
      if (!this.active) return;
      this.keys[e.code] = true;
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    this.onKeyUp = (e) => {
      this.keys[e.code] = false;
    };
    this.onMouseMove = (e) => {
      if (!this.active || document.pointerLockElement !== this.dom) return;
      this.yaw -= e.movementX * 0.0023;
      this.pitch -= e.movementY * 0.0021;
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch));
    };
  }

  enter(spawn) {
    this.active = true;
    if (spawn) this.pos.copy(spawn);
    this.vel.set(0, 0, 0);
    this.dom.requestPointerLock?.();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
  }
  exit() {
    this.active = false;
    this.keys = {};
    if (document.pointerLockElement === this.dom) document.exitPointerLock?.();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
  }

  floorY() {
    const p = this.pos;
    const gh = groundH(p.x, p.z);
    let best = gh;
    this.ray.set(this.tmp.set(p.x, p.y + 1.2, p.z), this.down);
    this.ray.far = 8;
    const hits = this.ray.intersectObjects(this.build.walkables, false);
    if (hits.length) {
      const y = hits[0].point.y;
      if (p.y - 1.2 - y < 1.1 && y > best - 0.02) best = y;
    }
    return best;
  }

  update(dt) {
    if (!this.active) return;
    const k = this.keys;
    let fx = 0, fz = 0;
    if (k.KeyW || k.ArrowUp) fz += 1;
    if (k.KeyS || k.ArrowDown) fz -= 1;
    if (k.KeyA || k.ArrowLeft) fx -= 1;
    if (k.KeyD || k.ArrowRight) fx += 1;
    const run = k.ShiftLeft || k.ShiftRight;
    const speed = (this.pos.y < -0.5 ? 3.2 : 4.4) * (run ? 1.65 : 1);
    const dir = new THREE.Vector3(fx, 0, fz);
    if (dir.lengthSq() > 0) dir.normalize();
    const want = new THREE.Vector3(
      dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw),
      0,
      -dir.x * Math.sin(this.yaw) - dir.z * Math.cos(this.yaw)
    ).multiplyScalar(speed);
    this.walking = want.lengthSq() > 0.1;
    const accel = this.walking ? 12 : 16;
    this.vel.x += (want.x - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (want.z - this.vel.z) * Math.min(1, dt * accel);

    let nx = this.pos.x + this.vel.x * dt;
    let nz = this.pos.z + this.vel.z * dt;
    const R = 0.36;
    for (const b of this.build.colliders) {
      if (b.max.x < -60 || b.max.x > 60) continue;
      if (this.pos.y + 1.5 < b.min.y || this.pos.y - 0.05 > b.max.y) continue;
      const cx = Math.max(b.min.x, Math.min(nx, b.max.x));
      const cz = Math.max(b.min.z, Math.min(nz, b.max.z));
      const dx = nx - cx, dz = nz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        if (d2 < 1e-9) {
          nx += R;
        } else {
          const d = Math.sqrt(d2);
          const push = (R - d) / d;
          nx += dx * push;
          nz += dz * push;
        }
      }
    }
    if (this.build.collide) this.build.collide(nx, nz, this.pos);
    this.pos.x = nx;
    this.pos.z = nz;

    const fy = this.floorY();
    const targetY = fy + 1.62;
    if (this.pos.y < targetY - 0.02) {
      this.vel.y = 0;
      this.pos.y = Math.min(targetY, this.pos.y + Math.max(4.5, (targetY - this.pos.y) * 12) * dt);
    } else if (this.pos.y > targetY + 0.02) {
      this.vel.y -= 14 * dt;
      this.pos.y = Math.max(targetY, this.pos.y + this.vel.y * dt);
      if (this.pos.y <= targetY) this.vel.y = 0;
    } else this.pos.y = targetY;

    this.lamp.position.set(this.pos.x, this.pos.y + 0.1, this.pos.z);
    this.lamp.intensity = this.pos.y < -0.6 ? 5.5 : 0;
    if (this.walking) this.headT += dt * (run ? 11 : 8.5);
    const bob = this.walking ? Math.abs(Math.sin(this.headT)) * 0.045 : Math.sin(performance.now() * 0.0012) * 0.008;
    this.camera.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    this.camera.quaternion.copy(q);
    this.build.playerNear = this.pos;
  }
}
