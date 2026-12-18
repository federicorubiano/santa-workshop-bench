import * as THREE from '../vendor/three.module.js';
import { clamp, lerp } from './utils.js';

const DEFAULT = { target: new THREE.Vector3(-3, 1.2, 0), radius: 65, phi: 1.03, theta: .72 };

export class CameraControls {
  constructor(camera, canvas, workshop, callbacks = {}) {
    this.camera = camera; this.canvas = canvas; this.workshop = workshop; this.callbacks = callbacks;
    this.mode = 'orbit'; this.target = DEFAULT.target.clone(); this.radius = DEFAULT.radius;
    this.phi = DEFAULT.phi; this.theta = DEFAULT.theta;
    this.goal = { target: this.target.clone(), radius: this.radius, phi: this.phi, theta: this.theta };
    this.foot = new THREE.Vector3(-5, .18, 4.3); this.yaw = 0; this.pitch = -.04;
    this.keys = new Set(); this.dragging = false; this.dragButton = 0; this.lastX = 0; this.lastY = 0;
    this.simTime = 0; this.walkingSpeed = 3.5;
    this.bind(); this.updateOrbit(1, true);
  }

  bind() {
    this.canvas.addEventListener('pointerdown', e => {
      this.dragging = true; this.dragButton = e.button; this.lastX = e.clientX; this.lastY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
      if (this.mode === 'walk' && document.pointerLockElement !== this.canvas) this.lockPointer();
    });
    this.canvas.addEventListener('pointerup', e => { this.dragging = false; this.canvas.releasePointerCapture?.(e.pointerId); });
    this.canvas.addEventListener('pointermove', e => {
      if (this.mode === 'walk') {
        if (document.pointerLockElement !== this.canvas && !this.dragging) return;
        const dx = document.pointerLockElement === this.canvas ? e.movementX : e.clientX - this.lastX;
        const dy = document.pointerLockElement === this.canvas ? e.movementY : e.clientY - this.lastY;
        this.yaw -= dx * .0021; this.pitch = clamp(this.pitch - dy * .0019, -1.25, 1.25);
        this.lastX = e.clientX; this.lastY = e.clientY; return;
      }
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY; this.lastX = e.clientX; this.lastY = e.clientY;
      if (this.dragButton === 2 || e.shiftKey) {
        const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
        this.goal.target.addScaledVector(right, -dx * this.goal.radius * .0011);
        this.goal.target.addScaledVector(up, dy * this.goal.radius * .0011);
      } else {
        this.goal.theta -= dx * .005; this.goal.phi = clamp(this.goal.phi - dy * .004, .18, 1.48);
      }
    });
    this.canvas.addEventListener('wheel', e => {
      if (this.mode !== 'orbit') return;
      e.preventDefault(); this.goal.radius = clamp(this.goal.radius * Math.exp(e.deltaY * .00085), 8, 120);
    }, { passive: false });
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', e => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        this.keys.add(e.code); if (this.mode === 'walk') e.preventDefault();
      }
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  lockPointer() {
    try { const result = this.canvas.requestPointerLock?.(); if (result?.catch) result.catch(() => {}); } catch { /* Drag look remains available. */ }
  }

  setDefault(immediate = false) {
    this.mode = 'orbit'; this.camera.fov = 43; this.camera.updateProjectionMatrix(); this.goal = { target: DEFAULT.target.clone(), radius: DEFAULT.radius, phi: DEFAULT.phi, theta: DEFAULT.theta };
    if (immediate) this.updateOrbit(1, true);
  }

  focusUnderground(chamber = 'works') {
    if (this.mode === 'walk') { this.setWalkLocation(chamber); return; }
    const targets = { portal: new THREE.Vector3(-18, -1.4, 7), works: new THREE.Vector3(-8, -2, -4.5), vault: new THREE.Vector3(-1, -2, -5) };
    this.goal.target.copy(targets[chamber] || targets.works);
    this.goal.radius = chamber === 'portal' ? 34 : 40; this.goal.phi = .92; this.goal.theta = .68;
  }

  enterWalk(location = 'interior', requestLock = true) {
    this.mode = 'walk'; this.camera.fov = 58; this.camera.updateProjectionMatrix(); this.setWalkLocation(location);
    document.body.classList.add('walking');
    if (requestLock) this.lockPointer();
    this.callbacks.onMode?.('walk');
  }

  exitWalk() {
    if (this.mode !== 'walk') return;
    this.mode = 'orbit'; this.camera.fov = 43; this.camera.updateProjectionMatrix(); this.keys.clear(); document.body.classList.remove('walking');
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    this.goal.target.copy(this.foot); this.goal.target.y = Math.max(0, this.foot.y + 1);
    this.goal.radius = 35; this.goal.phi = 1.0; this.goal.theta = this.yaw;
    this.callbacks.onMode?.('orbit');
  }

  setWalkLocation(location) {
    const positions = {
      interior: [-5.7, .18, 4.5, -.08, -.02],
      portal: [-18, 0, 14.1, 0, -.12],
      works: [-11, -3.8, -2.3, 0, .02],
      vault: [2.35, -3.8, -2.55, .22, .02],
      gallery: [-6, -3.8, -5, -Math.PI / 2, 0],
      outside: [-5, 0, 15, 0, .03],
    };
    const p = positions[location] || positions.interior;
    this.foot.set(p[0], p[1], p[2]); this.yaw = p[3]; this.pitch = p[4];
    this.updateWalkCamera();
  }

  updateOrbit(dt, immediate = false) {
    const a = immediate ? 1 : 1 - Math.exp(-dt * 8);
    this.target.lerp(this.goal.target, a); this.radius = lerp(this.radius, this.goal.radius, a);
    this.phi = lerp(this.phi, this.goal.phi, a); this.theta = lerp(this.theta, this.goal.theta, a);
    const sinPhi = Math.sin(this.phi);
    this.camera.position.set(
      this.target.x + this.radius * sinPhi * Math.sin(this.theta),
      this.target.y + this.radius * Math.cos(this.phi),
      this.target.z + this.radius * sinPhi * Math.cos(this.theta),
    );
    this.camera.lookAt(this.target);
  }

  updateWalk(dt) {
    let forward = 0, strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
    const length = Math.hypot(forward, strafe) || 1; forward /= length; strafe /= length;
    const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 6 : this.walkingSpeed) * dt;
    const dx = (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * strafe) * speed;
    const dz = (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * strafe) * speed;
    if (dx || dz) {
      const y = this.foot.y;
      if (this.workshop.canOccupy(this.foot.x + dx, this.foot.z, y, this.simTime)) this.foot.x += dx;
      if (this.workshop.canOccupy(this.foot.x, this.foot.z + dz, y, this.simTime)) this.foot.z += dz;
    }
    const floor = this.workshop.getFloorHeight(this.foot.x, this.foot.z, this.foot.y, this.simTime);
    this.foot.y = lerp(this.foot.y, floor, 1 - Math.exp(-dt * 16));
    this.updateWalkCamera();
    this.callbacks.onWalk?.(this.foot, this.yaw);
  }

  updateWalkCamera() {
    this.camera.position.set(this.foot.x, this.foot.y + 1.62, this.foot.z);
    this.camera.rotation.order = 'YXZ'; this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  update(dt, simTime) {
    this.simTime = simTime;
    if (this.mode === 'walk') this.updateWalk(Math.min(dt, .05));
    else this.updateOrbit(dt);
  }
}
