import { Euler, MathUtils, Vector3 } from 'three';

export const EYE_HEIGHT = 1.65;
export const WALK_SPEED = 3.2;
export const RUN_SPEED = 6.4;
export const PLAYER_RADIUS = 0.32;
export const ACCELERATION = 14;
export const DAMPING = 12;
export const GROUND_SMOOTHING = 12;
export const BOB_AMPLITUDE = 0.025;
export const BOB_FREQUENCY = 8.5;
export const LOOK_SENSITIVITY = 0.0022;
export const PITCH_LIMIT = Math.PI / 2 - 0.02;

export const MOVEMENT = Object.freeze({
  eyeHeight: EYE_HEIGHT,
  walkSpeed: WALK_SPEED,
  runSpeed: RUN_SPEED,
  radius: PLAYER_RADIUS,
  acceleration: ACCELERATION,
  damping: DAMPING,
  groundSmoothing: GROUND_SMOOTHING,
  bobAmplitude: BOB_AMPLITUDE,
  bobFrequency: BOB_FREQUENCY,
  lookSensitivity: LOOK_SENSITIVITY,
  pitchLimit: PITCH_LIMIT
});

const KEY_ACTIONS = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint'
};

const KEY_ALIASES = {
  w: 'forward',
  W: 'forward',
  ArrowUp: 'forward',
  s: 'backward',
  S: 'backward',
  ArrowDown: 'backward',
  a: 'left',
  A: 'left',
  ArrowLeft: 'left',
  d: 'right',
  D: 'right',
  ArrowRight: 'right',
  Shift: 'sprint'
};

function getDocument() {
  return typeof document === 'undefined' ? null : document;
}

function getWindow() {
  return typeof window === 'undefined' ? null : window;
}

function keyAction(event) {
  if (!event) return null;
  if (event.code && KEY_ACTIONS[event.code]) return KEY_ACTIONS[event.code];
  if (event.key && KEY_ALIASES[event.key]) return KEY_ALIASES[event.key];
  return null;
}

function readPosition(value, fallback) {
  const result = {
    x: fallback.x,
    y: fallback.y,
    z: fallback.z
  };
  if (Array.isArray(value)) {
    if (Number.isFinite(value[0])) result.x = value[0];
    if (Number.isFinite(value[1])) result.y = value[1];
    if (Number.isFinite(value[2])) result.z = value[2];
    return result;
  }
  if (!value || typeof value !== 'object') return result;
  if (Number.isFinite(value.x)) result.x = value.x;
  if (Number.isFinite(value.y)) result.y = value.y;
  if (Number.isFinite(value.z)) result.z = value.z;
  return result;
}

function boxBounds(box) {
  if (!box || typeof box !== 'object') return null;
  if (Number.isFinite(box.minX) && Number.isFinite(box.maxX) && Number.isFinite(box.minZ) && Number.isFinite(box.maxZ)) {
    return [box.minX, box.maxX, box.minZ, box.maxZ];
  }
  const min = box.min;
  const max = box.max;
  if (min && max && Number.isFinite(min.x) && Number.isFinite(max.x)) {
    const minZ = Number.isFinite(min.z) ? min.z : min.y;
    const maxZ = Number.isFinite(max.z) ? max.z : max.y;
    if (Number.isFinite(minZ) && Number.isFinite(maxZ)) {
      return [min.x, max.x, minZ, maxZ];
    }
  }
  if (Number.isFinite(box.x) && Number.isFinite(box.z)) {
    let halfX = Number.isFinite(box.halfX) ? box.halfX : box.halfWidth;
    let halfZ = Number.isFinite(box.halfZ) ? box.halfZ : box.halfDepth;
    if (!Number.isFinite(halfX) && box.size && Number.isFinite(box.size.x)) halfX = box.size.x / 2;
    if (!Number.isFinite(halfZ) && box.size && Number.isFinite(box.size.z)) halfZ = box.size.z / 2;
    if (!Number.isFinite(halfX) && Number.isFinite(box.width)) halfX = box.width / 2;
    if (!Number.isFinite(halfZ) && Number.isFinite(box.depth)) halfZ = box.depth / 2;
    if (Number.isFinite(halfX) && Number.isFinite(halfZ)) {
      return [box.x - halfX, box.x + halfX, box.z - halfZ, box.z + halfZ];
    }
  }
  return null;
}

export function resolveCircleAABB(x, z, radius, boxes) {
  let px = Number.isFinite(x) ? x : 0;
  let pz = Number.isFinite(z) ? z : 0;
  const r = Math.max(0, Number.isFinite(radius) ? radius : 0);
  const list = Array.isArray(boxes) ? boxes : boxes ? [boxes] : [];
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const box of list) {
      const bounds = boxBounds(box);
      if (!bounds) continue;
      const minX = bounds[0];
      const maxX = bounds[1];
      const minZ = bounds[2];
      const maxZ = bounds[3];
      const closestX = Math.max(minX, Math.min(px, maxX));
      const closestZ = Math.max(minZ, Math.min(pz, maxZ));
      let dx = px - closestX;
      let dz = pz - closestZ;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq >= r * r) continue;
      if (distanceSq > 1e-12) {
        const distance = Math.sqrt(distanceSq);
        const push = r - distance;
        px += (dx / distance) * push;
        pz += (dz / distance) * push;
      } else {
        const left = px - minX;
        const right = maxX - px;
        const bottom = pz - minZ;
        const top = maxZ - pz;
        const nearest = Math.min(left, right, bottom, top);
        if (nearest === left) px = minX - r;
        else if (nearest === right) px = maxX + r;
        else if (nearest === bottom) pz = minZ - r;
        else pz = maxZ + r;
      }
      moved = true;
    }
    if (!moved) break;
  }
  return { x: px, z: pz };
}

export class FirstPersonController {
  constructor({ camera, domElement, getGroundHeight, canOccupy, onLockChange } = {}) {
    this.camera = camera || null;
    this.domElement = domElement || null;
    this.getGroundHeight = typeof getGroundHeight === 'function' ? getGroundHeight : null;
    this.canOccupy = typeof canOccupy === 'function' ? canOccupy : null;
    this.onLockChange = typeof onLockChange === 'function' ? onLockChange : null;
    this._active = false;
    this._disposed = false;
    this._locked = false;
    this._lockState = false;
    this._pointerLockSupported = true;
    this._dragging = false;
    this._lastDragX = 0;
    this._lastDragY = 0;
    this._keys = new Set();
    this._position = new Vector3();
    this._velocity = new Vector3();
    this._ground = 0;
    this._footY = 0;
    this._yaw = 0;
    this._pitch = 0;
    this._bobPhase = 0;
    this._bob = 0;
    this._euler = new Euler(0, 0, 0, 'YXZ');
    this._listeners = [];
    this._bindEvents();
  }

  get active() {
    return this._active;
  }

  get position() {
    return this._position.clone();
  }

  get yaw() {
    return this._yaw;
  }

  enter(position, yaw, requestLock = true) {
    if (this._disposed) return;
    const next = readPosition(position, this._position);
    this._position.set(next.x, next.y, next.z);
    this._ground = next.y;
    this._footY = next.y;
    const ground = this._sampleGround(next.x, next.z, this._ground);
    if (ground !== null) {
      this._ground = ground;
      this._footY = ground;
      this._position.y = ground;
    }
    this._syncAnglesFromCamera();
    if (Number.isFinite(yaw)) this._yaw = yaw;
    this._velocity.set(0, 0, 0);
    this._bobPhase = 0;
    this._active = true;
    this._updateCamera(0);
    if (requestLock) this._requestPointerLock();
  }

  setView(position, yaw = 0, pitch = 0) {
    if (this._disposed) return;
    if (this._isLocked()) this.exit();
    const next = readPosition(position, this._position);
    this._position.set(next.x, next.y, next.z);
    this._ground = next.y;
    this._footY = next.y;
    const ground = this._sampleGround(next.x, next.z, this._ground);
    if (ground !== null) {
      this._ground = ground;
      this._footY = ground;
      this._position.y = ground;
    }
    this._yaw = Number.isFinite(yaw) ? yaw : 0;
    this._pitch = MathUtils.clamp(Number.isFinite(pitch) ? pitch : 0, -PITCH_LIMIT, PITCH_LIMIT);
    this._velocity.set(0, 0, 0);
    this._active = true;
    this._updateCamera(0);
  }

  exit() {
    this._active = false;
    this._dragging = false;
    this._keys.clear();
    if (this._isLocked()) {
      const doc = getDocument();
      if (doc && typeof doc.exitPointerLock === 'function') {
        try {
          doc.exitPointerLock();
        } catch {
        }
        this._locked = false;
        this._setLockState(false);
      }
    }
  }

  update(dt) {
    if (!this._active || this._disposed) return;
    const step = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.1);
    const forward = (this._keys.has('forward') ? 1 : 0) - (this._keys.has('backward') ? 1 : 0);
    const strafe = (this._keys.has('right') ? 1 : 0) - (this._keys.has('left') ? 1 : 0);
    const hasInput = forward !== 0 || strafe !== 0;
    let directionX = 0;
    let directionZ = 0;
    if (hasInput) {
      const length = Math.hypot(forward, strafe) || 1;
      const forwardAmount = forward / length;
      const strafeAmount = strafe / length;
      const sin = Math.sin(this._yaw);
      const cos = Math.cos(this._yaw);
      directionX = -sin * forwardAmount + cos * strafeAmount;
      directionZ = -cos * forwardAmount - sin * strafeAmount;
    }
    const speed = this._keys.has('sprint') ? RUN_SPEED : WALK_SPEED;
    const smoothing = hasInput ? ACCELERATION : DAMPING;
    const targetX = directionX * speed;
    const targetZ = directionZ * speed;
    if (step > 0) {
      this._velocity.x = MathUtils.damp(this._velocity.x, targetX, smoothing, step);
      this._velocity.z = MathUtils.damp(this._velocity.z, targetZ, smoothing, step);
    }
    if (!hasInput && Math.hypot(this._velocity.x, this._velocity.z) < 0.001) {
      this._velocity.x = 0;
      this._velocity.z = 0;
    }
    let x = this._position.x;
    let z = this._position.z;
    const nextX = x + this._velocity.x * step;
    if (this._canStand(nextX, z)) {
      x = nextX;
    } else {
      this._velocity.x = 0;
    }
    const nextZ = z + this._velocity.z * step;
    if (this._canStand(x, nextZ)) {
      z = nextZ;
    } else {
      this._velocity.z = 0;
    }
    this._position.x = x;
    this._position.z = z;
    const ground = this._sampleGround(x, z, this._ground);
    if (ground !== null) this._ground = ground;
    if (step > 0) {
      const blend = 1 - Math.exp(-GROUND_SMOOTHING * step);
      this._footY += (this._ground - this._footY) * blend;
    }
    this._position.y = this._footY;
    const planarSpeed = Math.hypot(this._velocity.x, this._velocity.z);
    if (planarSpeed > 0.05 && step > 0) {
      this._bobPhase += step * BOB_FREQUENCY * (0.6 + 0.4 * Math.min(planarSpeed / WALK_SPEED, 1));
    }
    const bob = Math.sin(this._bobPhase) * BOB_AMPLITUDE * Math.min(planarSpeed / WALK_SPEED, 1);
    this._bob = bob;
    this._updateCamera(bob);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.exit();
    for (const listener of this._listeners) {
      const target = listener[0];
      if (target && typeof target.removeEventListener === 'function') {
        target.removeEventListener(listener[1], listener[2], listener[3]);
      }
    }
    this._listeners.length = 0;
  }

  _listen(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, options);
    this._listeners.push([target, type, handler, options]);
  }

  _bindEvents() {
    const doc = getDocument();
    const win = getWindow();
    this._listen(win, 'keydown', event => this._onKeyDown(event));
    this._listen(win, 'keyup', event => this._onKeyUp(event));
    this._listen(win, 'blur', () => {
      this._keys.clear();
      this._dragging = false;
    });
    this._listen(doc, 'pointerlockchange', () => this._onPointerLockChange());
    this._listen(doc, 'pointerlockerror', () => this._onPointerLockError());
    this._listen(doc, 'mousemove', event => this._onMouseMove(event));
    this._listen(doc, 'mouseup', () => this._onMouseUp());
    this._listen(this.domElement, 'mousedown', event => this._onMouseDown(event));
    this._listen(win, 'mouseup', () => this._onMouseUp());
  }

  _onKeyDown(event) {
    const action = keyAction(event);
    if (!action) return;
    this._keys.add(action);
    if (this._active && event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
  }

  _onKeyUp(event) {
    const action = keyAction(event);
    if (!action) return;
    this._keys.delete(action);
    if (this._active && event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
  }

  _onMouseDown(event) {
    if (!this._active || this._isLocked()) return;
    if (event && Number.isFinite(event.button) && event.button !== 0) return;
    this._dragging = true;
    this._lastDragX = event && Number.isFinite(event.clientX) ? event.clientX : 0;
    this._lastDragY = event && Number.isFinite(event.clientY) ? event.clientY : 0;
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
  }

  _onMouseMove(event) {
    if (!this._active || !event) return;
    if (this._isLocked()) {
      const dx = Number.isFinite(event.movementX) ? event.movementX : 0;
      const dy = Number.isFinite(event.movementY) ? event.movementY : 0;
      this._applyLook(dx, dy);
      return;
    }
    if (!this._dragging) return;
    const clientX = Number.isFinite(event.clientX) ? event.clientX : this._lastDragX;
    const clientY = Number.isFinite(event.clientY) ? event.clientY : this._lastDragY;
    let dx = Number.isFinite(event.movementX) ? event.movementX : 0;
    let dy = Number.isFinite(event.movementY) ? event.movementY : 0;
    if (!dx && !dy) {
      dx = clientX - this._lastDragX;
      dy = clientY - this._lastDragY;
    }
    this._lastDragX = clientX;
    this._lastDragY = clientY;
    this._applyLook(dx, dy);
  }

  _onMouseUp() {
    this._dragging = false;
  }

  _applyLook(dx, dy) {
    this._yaw -= dx * LOOK_SENSITIVITY;
    this._pitch -= dy * LOOK_SENSITIVITY;
    this._pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this._pitch));
    this._updateCamera(this._bob);
  }

  _requestPointerLock() {
    const element = this.domElement;
    if (!element || typeof element.requestPointerLock !== 'function') {
      this._pointerLockSupported = false;
      return;
    }
    if (!this._pointerLockSupported) return;
    try {
      const result = element.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(() => this._onPointerLockError());
      }
    } catch {
      this._onPointerLockError();
    }
  }

  _onPointerLockChange() {
    const locked = this._isLocked();
    this._locked = locked;
    if (locked) {
      this._pointerLockSupported = true;
      this._dragging = false;
    }
    this._setLockState(locked);
  }

  _onPointerLockError() {
    this._pointerLockSupported = false;
    this._locked = false;
    this._setLockState(false);
  }

  _setLockState(locked) {
    if (this._lockState === locked) return;
    this._lockState = locked;
    if (this.onLockChange) this.onLockChange(locked);
  }

  _isLocked() {
    const doc = getDocument();
    return Boolean(doc && this.domElement && doc.pointerLockElement === this.domElement);
  }

  _sampleGround(x, z, currentGround) {
    if (!this.getGroundHeight) return null;
    const ground = this.getGroundHeight(x, z, currentGround);
    return typeof ground === 'number' && Number.isFinite(ground) ? ground : null;
  }

  _canStand(x, z) {
    if (!this.canOccupy) return true;
    return this.canOccupy(x, z, PLAYER_RADIUS) !== false;
  }

  _syncAnglesFromCamera() {
    const camera = this.camera;
    if (!camera) return;
    if (camera.quaternion) {
      this._euler.setFromQuaternion(camera.quaternion, 'YXZ');
      this._yaw = this._euler.y;
      this._pitch = MathUtils.clamp(this._euler.x, -PITCH_LIMIT, PITCH_LIMIT);
    } else if (camera.rotation) {
      this._yaw = Number.isFinite(camera.rotation.y) ? camera.rotation.y : 0;
      this._pitch = MathUtils.clamp(Number.isFinite(camera.rotation.x) ? camera.rotation.x : 0, -PITCH_LIMIT, PITCH_LIMIT);
    }
  }

  _updateCamera(bob) {
    const camera = this.camera;
    if (!camera) return;
    if (camera.rotation) {
      camera.rotation.order = 'YXZ';
      camera.rotation.x = this._pitch;
      camera.rotation.y = this._yaw;
      camera.rotation.z = 0;
    }
    if (camera.position) {
      camera.position.x = this._position.x;
      camera.position.y = this._footY + EYE_HEIGHT + bob;
      camera.position.z = this._position.z;
    }
  }
}