import * as THREE from '../lib/three.module.js';
import { M, makeSignTexture, makeLabelSprite } from './mat.js';
import { groundH, ICE_Y, riverZ, RAMP } from './env.js';
import { sh, box, cyl, sph, makeLog, makePlankBundle, makeStake, makeStoneBlock, makeWorkbench, makeForge, makeShelfUnit, makeToy, TOY_TYPES, makeLadder, makeTruss, makeWindow, makeDoorPanel, makePost, makeBeam, makeScaffold, makeSignpost, makeHangingSign, makeBanner, makeWheelbarrow, makeHammer, makeSaw, makePickaxe, makeShovel, makeCampfire, makeLantern, makeCrate } from './props.js';
import { WARE, makeWareMesh } from './yards.js';
import { Runner } from './flow.js';
import { Sleigh } from './sleigh.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const WS = { x: 0, z: 26, hw: 7, hd: 5, floor: 0.35, wallTop: 4.55, eave: 4.75, ridge: 7.05 };
const TUN_FLOOR = -3.0;
const VAULT_FLOOR = -5.0;

const DOCK = { x: 10, bankZ: 6.9, midZ: 4.7, endZ: 3.5 };
const PORCH_DOOR_OUT = V3(0, 0, 19.4);
const PORCH_DOOR_IN = V3(0, WS.floor, 22.0);
const STAIR_TOP = V3(3.2, WS.floor, 28.2);
const STAIR_BOT = V3(6.35, TUN_FLOOR, 28.2);
const BASE_MID = V3(0, TUN_FLOOR, 27.5);
const TUN_GATE = V3(6.55, TUN_FLOOR, 27.5);
const VA_ENTRY = V3(0, VAULT_FLOOR, 33.5);
const VB_ENTRY = V3(7.0, VAULT_FLOOR, 34.0);
const SPOIL = V3(19.5, 0, 22.8);
const CAMPFIRE = V3(-8.5, 0, 18.5);

export const MAIN_TUN = [V3(10.8, TUN_FLOOR, 19.5), V3(8.2, TUN_FLOOR, 20.8), V3(6.8, TUN_FLOOR, 24.5), V3(6.8, TUN_FLOOR, 27.5)];
export const VTUN = [V3(2.2, TUN_FLOOR, 30.4), V3(1.4, -3.8, 32.2), V3(0.0, VAULT_FLOOR, 33.4)];
export const WTUN = [V3(1.4, -3.8, 32.2), V3(3.2, -4.6, 33.6), V3(5.2, VAULT_FLOOR, 34.5), V3(7.0, VAULT_FLOOR, 34.6)];
export const VAULT_A = { c: V3(0, VAULT_FLOOR, 36.5), len: 6, r: 2.05, zS: 33.5 };
export const VAULT_B = { c: V3(7.0, VAULT_FLOOR, 37.0), len: 5, r: 1.9, zS: 34.0 };

function pathLen(pts) {
  let l = 0;
  for (let i = 0; i < pts.length - 1; i++) l += pts[i].distanceTo(pts[i + 1]);
  return l;
}
function pathAt(pts, s) {
  for (let i = 0; i < pts.length - 1; i++) {
    const l = pts[i].distanceTo(pts[i + 1]);
    if (s <= l) {
      const t = s / l;
      return { p: pts[i].clone().lerp(pts[i + 1], t), d: pts[i + 1].clone().sub(pts[i]).normalize(), l };
    }
    s -= l;
  }
  const n = pts.length;
  return { p: pts[n - 1].clone(), d: pts[n - 2].clone().sub(pts[n - 1]).normalize(), l: 0.001 };
}

class TeamCarry {
  constructor(ctx, o) {
    this.ctx = ctx;
    this.elves = o.elves;
    this.piece = o.piece;
    this.grips = o.grips;
    this.path = o.path;
    this.speed = o.speed || 0.8;
    this.carryY = o.carryY !== undefined ? o.carryY : 0.55;
    this.install = o.install;
    this.s = 0;
    this.len = pathLen(this.path);
    this.done = false;
    this.phase = 'gather';
    this.bobT = Math.random() * 10;
    this.pcs = [];
    o.elves.forEach((e) => {
      e.busy = true;
      e.gripWorld = {};
      this.pcs.push({ e, grip: null });
    });
    this.spawn = o.spawn || null;
  }
  update(dt) {
    const P = this.path;
    if (this.phase === 'gather') {
      let all = true;
      this.grips.forEach((gr, i) => {
        const pc = this.pcs[i];
        if (!pc.arrived) {
          const pt = gr.stand;
          if (!pc.going) {
            pc.going = true;
            pc.e.goTo([pt], 1.25);
          }
          if (pc.e.state !== 'walk' && pc.e.state !== 'carry') {
            if (pc.e.pos.distanceTo(pt) < 0.6) pc.arrived = true;
            else pc.e.goTo([pt], 1.25);
          } else all = false;
          if (pc.e.pos.distanceTo(pt) < 0.35) pc.arrived = true;
        }
      });
      if (all) {
        this.phase = 'hoist';
        this.hoistT = 0;
      }
    } else if (this.phase === 'hoist') {
      this.hoistT += dt;
      const t = Math.min(1, this.hoistT / 1.6);
      this.piece.position.y = this.piece.userData.baseY + (this.carryY - 0) * t * 0.4 + 0;
      if (t >= 1) {
        this.phase = 'travel';
        this.elves.forEach((e) => e.setTool(null));
      }
    } else if (this.phase === 'travel') {
      this.s = Math.min(this.len, this.s + this.speed * dt);
      this.bobT += dt;
      const at = pathAt(P, this.s);
      const bob = Math.sin(this.bobT * 6.2) * 0.018;
      this.piece.position.copy(at.p).add(V3(0, this.carryY + bob, 0));
      const hd = at.d;
      const ax = this.piece.userData.alignAxis || V3(0, 1, 0);
      this.piece.quaternion.setFromUnitVectors(ax, hd);
      this.grips.forEach((gr, i) => {
        const pc = this.pcs[i];
        const a = this.s + gr.a;
        const at2 = pathAt(P, Math.max(0, Math.min(this.len, a)));
        const side = V3(hd.z, 0, -hd.x).multiplyScalar(gr.s);
        pc.e.root.position.copy(at2.p).add(side);
        pc.e.yaw = Math.atan2(hd.x, hd.z);
        pc.e.root.rotation.y = pc.e.yaw;
        pc.e.state = 'carry';
        pc.e.speed = this.speed;
        pc.e.phase += (this.speed * dt) / 0.3;
        const inv = pc.e.root.matrixWorld.clone().invert();
        const gripL = gr.lL ? this.piece.localToWorld(V3(...gr.lL)).applyMatrix4(inv) : null;
        const gripR = gr.lR ? this.piece.localToWorld(V3(...gr.lR)).applyMatrix4(inv) : null;
        pc.e.gripWorld = { left: gripL, right: gripR };
      });
      if (this.s >= this.len) {
        this.phase = 'install';
        this.iT = 0;
        this.iStart = { p: this.piece.position.clone(), q: this.piece.quaternion.clone() };
        this.iEnd = this.install;
        this.pcs.forEach((pc) => (pc.groundY = pc.e.root.position.y));
      }
    } else if (this.phase === 'install') {
      this.iT += dt;
      const t = Math.min(1, this.iT / this.install.dur);
      const et = t * t * (3 - 2 * t);
      this.piece.position.lerpVectors(this.iStart.p, this.iEnd.p, et);
      this.piece.quaternion.copy(this.iStart.q).slerp(this.iEnd.q, et);
      this.grips.forEach((gr, i) => {
        const pc = this.pcs[i];
        const dir = pc.e.pos.clone().sub(this.iEnd.p).setY(0).normalize();
        const r = 0.9 + t * 0.8;
        pc.e.root.position.set(this.iEnd.p.x + dir.x * r, pc.groundY !== undefined ? pc.groundY : this.iEnd.p.y, this.iEnd.p.z + dir.z * r);
        pc.e.yaw = Math.atan2(this.iEnd.p.x - pc.e.pos.x, this.iEnd.p.z - pc.e.pos.z);
        pc.e.root.rotation.y = pc.e.yaw;
        const inv = pc.e.root.matrixWorld.clone().invert();
        const gripL = gr.lL ? this.piece.localToWorld(V3(...gr.lL)).applyMatrix4(inv) : null;
        const gripR = gr.lR ? this.piece.localToWorld(V3(...gr.lR)).applyMatrix4(inv) : null;
        pc.e.gripWorld = { left: gripL, right: gripR };
        pc.e.state = 'carry';
      });
      if (t >= 1) {
        this.grips.forEach((_, i) => {
          const pc = this.pcs[i];
          pc.e.gripWorld = null;
          pc.e.state = 'idle';
        });
        this.done = true;
      }
    }
  }
}

export class Build {
  constructor(scene, yards, elves) {
    this.scene = scene;
    this.yards = yards;
    this.elves = elves;
    this.runners = [];
    this.teams = [];
    this.trackers = [];
    this.reserved = {};
    this.elements = [];
    this.colliders = [];
    this.walkables = [];
    this.doors = [];
    this.glowWins = [];
    this.sconces = [];
    this.sleighs = [];
    this.sleighTimer = 6;
    this.demandFn = () => ({});
    this.mooredSleigh = null;
    this.toyStations = [];
    this.toysPlaced = 0;
    this.toyRunners = [];
    this.simT = 0;
    this.piecesDone = {};
    this.debug = {};
    this.time = 0;
    this.sp = 1;
    this.makeMeshFn = (t) => makeWareMesh(t);
    this.buildStatics();
    this.plan();
  }

  buildStatics() {
    const S = this.scene;
    this.dock = new THREE.Group();
    const dz = [DOCK.bankZ, DOCK.midZ, DOCK.endZ];
    dz.forEach((z, i) => {
      [-0.55, 0.55].forEach((x) => {
        const post = cyl(0.07, 0.09, 1.6, M.timberDark, DOCK.x + x, groundH(DOCK.x + x, z) - 0.6 + (z === DOCK.endZ ? -0.7 : 0), z, 7);
        this.dock.add(post);
      });
      const plank = box(1.5, 0.07, 0.62, M.plankFloor, DOCK.x, 0.32 + (i === 0 ? 0.06 : 0.1 - i * 0.02), z);
      plank.rotation.y = 0.02 * (i - 1);
      this.dock.add(plank);
    });
    for (let i = 0; i < 3; i++) {
      this.dock.add(box(1.52, 0.08, 0.5, M.plank, DOCK.x, 0.26, (DOCK.endZ + DOCK.bankZ) / 2 + i * 0.0));
    }
    const moor1 = makePost(1.05, M.timberDark);
    moor1.position.set(DOCK.x - 0.62, 0.32, DOCK.endZ + 0.4);
    const moor2 = makePost(1.05, M.timberDark);
    moor2.position.set(DOCK.x + 0.62, 0.32, DOCK.endZ + 0.4);
    this.dock.add(moor1, moor2);
    const lampPole = cyl(0.05, 0.07, 2.6, M.timberDark, DOCK.x - 0.9, 1.3, DOCK.bankZ - 0.3, 6);
    const lamp = makeLantern();
    lamp.position.set(DOCK.x - 0.9, 2.0, DOCK.bankZ - 0.3);
    this.dock.add(lampPole, lamp);
    this.sconces.push(lamp);
    this.dockLampLight = new THREE.PointLight('#ffc477', 0, 7, 2);
    this.dockLampLight.position.set(DOCK.x - 0.9, 2.3, DOCK.bankZ - 0.3);
    this.dock.add(this.dockLampLight);
    S.add(this.dock);
    this.addCollider(V3(DOCK.x, 0, DOCK.midZ), 1.6, 1, 4);

    this.fire = makeCampfire();
    this.fire.position.set(CAMPFIRE.x, groundH(CAMPFIRE.x, CAMPFIRE.z), CAMPFIRE.z);
    S.add(this.fire);
    [[-1.6, 0], [1.7, 0.3], [0.4, 1.8], [-0.7, -1.7]].forEach(([x, z]) => {
      const seat = makeLog(1.2, 0.18);
      seat.position.set(CAMPFIRE.x + x, groundH(CAMPFIRE.x + x, CAMPFIRE.z + z) + 0.16, CAMPFIRE.z + z);
      seat.rotation.y = Math.atan2(z, x) + Math.PI / 2;
      S.add(seat);
    });

    this.spoilHeap = sh(new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.2, 9), M.dirt));
    this.spoilHeap.position.set(SPOIL.x, 0.0, SPOIL.z);
    this.spoilHeap.scale.set(0.35, 0.15, 0.35);
    S.add(this.spoilHeap);

    this.smokePool = [];
    for (let i = 0; i < 10; i++) {
      const sm = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#cfd8e2', transparent: true, opacity: 0, depthWrite: false }));
      sm.scale.set(0.6, 0.6, 1);
      S.add(sm);
      this.smokePool.push({ s: sm, t: Math.random() * 6 });
    }
    this.chimneyTop = V3(-3.5, 8.0, 28.5);
  }

  addCollider(c, w, h, d) {
    const b = new THREE.Box3().setFromCenterAndSize(V3(c.x, c.y + h / 2, c.z), V3(w, h, d));
    this.colliders.push(b);
    return b;
  }
  addColliderBox(min, max) {
    this.colliders.push(new THREE.Box3(min, max));
  }
  addWalkable(m) {
    this.walkables.push(m);
  }

  progress() {
    let done = 0, tot = 0;
    for (const el of this.elements) {
      tot += el.weight;
      if (el.done) done += el.weight;
    }
    return tot ? done / tot : 0;
  }
  phaseFrac(p) {
    let done = 0, tot = 0;
    for (const el of this.elements) {
      if (el.phase !== p) continue;
      tot += el.weight;
      if (el.done) done += el.weight;
    }
    return tot ? done / tot : 0;
  }
  phaseActive(p) {
    if (p === 0) return true;
    if (p === 1) return this.phaseFrac(0) >= 1;
    if (p === 2) return this.phaseFrac(1) >= 0.5;
    if (p === 3) return this.phaseFrac(2) >= 0.8;
    if (p === 4) return this.phaseFrac(3) >= 1;
    if (p === 5) return this.phaseFrac(4) >= 0.5;
    if (p === 6) return this.phaseFrac(1) >= 1;
    if (p === 7) return this.phaseFrac(5) >= 1 && this.phaseFrac(6) >= 1;
    return false;
  }
  phaseName() {
    const names = ['Site preparation', 'Stone foundations', 'Raising the timber frame', 'Walls & grand entrance', 'Roof & chimney', 'Interior fit-out', 'Digging tunnels & vaults', 'Lights, tree & toy production'];
    let cur = 0;
    for (let p = 7; p >= 0; p--) {
      if (this.phaseActive(p) && this.phaseFrac(p) < 1) {
        cur = p;
        break;
      }
      if (p === 0) cur = 7;
    }
    if (this.progress() >= 1) return 'Workshop complete!';
    return names[cur];
  }
  undergroundInfo() {
    const f6 = this.phaseFrac(6);
    if (f6 >= 1) return null;
    const done = this.elements.filter((e) => e.phase === 6 && e.done).length;
    const tot = this.elements.filter((e) => e.phase === 6).length;
    return `⛏ <b>Underground</b> ${done}/${tot} steps · ramp −3 m · vaults −5 m`;
  }

  idleElves() {
    return this.elves.filter((e) => !e.busy);
  }
  takeElves(n, tag) {
    const free = this.idleElves();
    const got = free.slice(0, n);
    got.forEach((e) => {
      e.busy = true;
      e.heldBy = tag || 'anon';
    });
    return got;
  }
  releaseElves(list) {
    list.forEach((e) => {
      e.busy = false;
      e.heldBy = null;
      e.gripWorld = null;
      e.setTool(null);
      e.setHatLamp(false);
      if (e.state === 'work' || e.state === 'carry') {
        e.state = 'idle';
        e.path = null;
        e.load = null;
        e.loadMode = null;
      }
    });
  }

  makeMesh(t) {
    return this.makeMeshFn(t);
  }

  planManifest() {
    const need = {};
    for (const el of this.elements) {
      if (el.done || el.state === 'work') continue;
      if (!this.phaseActive(el.phase)) continue;
      if (!el.cost) continue;
      for (const [w, n] of Object.entries(el.cost)) need[w] = (need[w] || 0) + n;
    }
    const manifest = [];
    for (const [w, n] of Object.entries(need)) {
      const deficit = n * 1.4 - this.yards.count(w) - this.incoming(w);
      for (let i = 0; i < Math.min(deficit, 5); i++) manifest.push({ type: w });
    }
    if (manifest.length === 0) {
      ['log', 'stone', 'iron', 'coal', 'lantern', 'plank'].forEach((w) => {
        if (this.yards.count(w) < 3) manifest.push({ type: w });
      });
    }
    return manifest.slice(0, 10);
  }
  incoming(w) {
    let n = 0;
    for (const s of this.sleighs) {
      if (s.state === 'moored' || s.state === 'in' || s.state === 'hold') {
        for (const c of s.cargo) if (c.type === w) n++;
      }
    }
    return n;
  }

  update(dt) {
    this.simT += dt;
    for (let i = this.runners.length - 1; i >= 0; i--) {
      this.runners[i].step(dt);
      if (this.runners[i].done) this.runners.splice(i, 1);
    }
    for (let i = this.teams.length - 1; i >= 0; i--) {
      this.teams[i].update(dt);
      if (this.teams[i].done) this.teams.splice(i, 1);
    }
    for (let i = this.trackers.length - 1; i >= 0; i--) {
      if (this.trackers[i](dt)) this.trackers.splice(i, 1);
    }

    for (const el of this.elements) {
      if (!el.done && el.state === 'work' && el.parts && el.parts.length && !el.hoist && !el.custom) {
        let f = 0;
        if (el.workers) {
          for (const w of el.workers) f = Math.max(f, Math.min(1, w.workTime / (w.workDur || 1)));
        }
        const nShow = Math.floor(f * el.parts.length) + (f >= 1 ? el.parts.length : 0);
        while (el.shown < Math.min(nShow, el.parts.length)) {
          el.parts[el.shown].visible = true;
          if (el.pile && el.pile.length) {
            const m = el.pile.pop();
            this.scene.remove(m);
          }
          el.shown++;
        }
      }
    }

    const dockFree = !this.mooredSleigh;
    for (let i = this.sleighs.length - 1; i >= 0; i--) {
      const s = this.sleighs[i];
      if (s.state === 'hold' && !this.seenHold) this.seenHold = true;
      s.update(dt, dockFree);
      if (s.state === 'gone') {
        s.group.removeFromParent();
        this.sleighs.splice(i, 1);
        this.respawnTimer = 8 + Math.random() * 6;
      }
    }
    this.sleighTimer -= dt;
    const active = this.sleighs.filter((s) => s.state !== 'gone').length;
    if (this.sleighTimer <= 0 && active < 2) {
      const manifest = this.planManifest();
      if (manifest.length) {
        const s = new Sleigh(this.scene, this, manifest, (t) => this.makeMesh(t));
        this.sleighs.push(s);
        this.sleighTimer = 14 + Math.random() * 8;
      } else this.sleighTimer = 5;
    }

    for (const d of this.doors) {
      let want = 0;
      for (const e of this.elves) {
        if (e.pos.distanceTo(d.pos) < 1.7) want = 1;
      }
      if (this.playerNear && this.playerNear.distanceTo(d.pos) < 1.9) want = 1;
      d.cur += (want * d.max - d.cur) * Math.min(1, dt * 2.4);
      d.pivot.rotation.y = d.side * d.cur;
    }

    for (const pr of this.pairs) {
      if (pr[0].gripWorld || pr[1].gripWorld) continue;
      const a = pr[0].root.position, b = pr[1].root.position;
      const dx = b.x - a.x, dz = b.z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 0.36 && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = (0.6 - d) * 0.5;
        const ux = dx / d, uz = dz / d;
        a.x -= ux * push * 0.5;
        a.z -= uz * push * 0.5;
        b.x += ux * push * 0.5;
        b.z += uz * push * 0.5;
      }
    }

    this.updateAmbient(dt);
  }

  updateAmbient(dt) {
    const fl = this.fire.userData.flame;
    fl.scale.set(1 + Math.sin(this.simT * 11) * 0.15, 1 + Math.sin(this.simT * 8.3) * 0.2, 1);
    this.fire.userData.glow.intensity = 6 + Math.sin(this.simT * 9.1) * 1.5;
    if (this.forgeLight) {
      this.forgeLight.intensity = this.forgeOn ? 4 + Math.sin(this.simT * 13) * 1.2 : 0;
    }
    if (this.forgeOn && this.smokePool) {
      for (const sm of this.smokePool) {
        sm.t += dt * 0.55;
        if (sm.t > 1) {
          sm.t = 0;
          sm.s.position.copy(this.chimneyTop);
        }
        const t = sm.t;
        sm.s.position.x = this.chimneyTop.x + Math.sin(t * 5 + sm.s.id) * t * 1.2;
        sm.s.position.y = this.chimneyTop.y + t * 3.4;
        sm.s.position.z = this.chimneyTop.z + Math.cos(t * 3.2) * t * 0.8;
        const sc = 0.5 + t * 1.8;
        sm.s.scale.set(sc, sc, 1);
        sm.s.material.opacity = 0.32 * (1 - t);
      }
    }
  }

  onMoored(sleigh) {
    this.mooredSleigh = sleigh;
    const gen = (function* (ctx, sl) {
      while (sl.cargo.length > 0 && sl.state === 'moored') {
        const idle = ctx.idleElves();
        if (idle.length >= 1) {
          const item = sl.cargo[sl.cargo.length - 1];
          const mode = WARE[item.type].carry;
          if (mode === 'team2') {
            if (idle.length >= 2) {
              const pair = ctx.takeElves(2, 'unload');
              yield* ctx.unloadTrip(pair, sl, item.type);
              ctx.releaseElves(pair);
            } else yield 0.4;
          } else {
            const one = ctx.takeElves(1, 'unload');
            yield* ctx.unloadTrip(one, sl, item.type);
            ctx.releaseElves(one);
          }
        } else yield 0.5;
      }
    })(this, sleigh);
    this.runners.push(new Runner(gen));
  }
  onDeparted(sleigh) {
    if (this.mooredSleigh === sleigh) this.mooredSleigh = null;
  }

  *unloadTrip(elves, sleigh, type) {
    const mode = WARE[type].carry;
    const take = sleigh.takeItem(sleigh.cargo.findIndex((c) => c.type === type));
    if (!take) return;
    const mesh = take;
    this.scene.add(mesh);
    mesh.position.copy(sleigh.group.position).add(V3(0, 0.6, 0));
    const yard = this.yards.yardFor(type);
    const ypt = V3(yard.x, groundH(yard.x, yard.z), yard.z);
    const pierTop = V3(DOCK.x, 0.4, DOCK.endZ + 0.2);
    if (mode === 'roll') {
      const e = elves[0];
      yield { until: e.goTo([V3(DOCK.x, 0.42, DOCK.endZ + 0.3)], 1.4) };
      e.faceTo(mesh.position);
      yield 0.4;
      const route = [V3(DOCK.x, 0.42, DOCK.midZ), V3(DOCK.x, 0.2, DOCK.bankZ), V3(yard.x - 1.2, 0, yard.z - 1), ypt.clone().add(V3(0, 0, 0.2))];
      yield { until: e.goTo(route, 1.0) };
      const dir = new THREE.Vector3();
      let rot = 0;
      this.trackers.push(() => {
        if (e.state !== 'walk' && e.state !== 'carry') return true;
        dir.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
        mesh.position.copy(e.pos).addScaledVector(dir, 0.55);
        mesh.position.y = e.pos.y + 0.17;
        rot += 0.06;
        mesh.rotation.set(rot, e.yaw, 0, 'YXZ');
        e.gripWorld = {
          left: mesh.getWorldPosition(V3(0.12, 0.02, -0.3)).add(V3(0, 0, 0)),
          right: mesh.getWorldPosition(V3(-0.12, 0.02, -0.3)),
        };
        const g = new THREE.Vector3(0, 0, -0.4).applyAxisAngle(V3(0, 1, 0), e.yaw);
        e.gripWorld = {
          left: e.pos.clone().addScaledVector(dir, 0.5).add(g).add(V3(0, 0.75, 0)),
          right: e.pos.clone().addScaledVector(dir, 0.5).sub(g).add(V3(0, 0.75, 0)),
        };
        return false;
      });
      yield { until: () => e.state === 'idle' };
      mesh.rotation.set(0, 0, 0);
      this.yards.addUnit(type, mesh);
    } else if (mode === 'team2') {
      mesh.userData.baseY = mesh.position.y;
      mesh.userData.alignAxis = V3(0, 1, 0);
      const path = [sleigh.group.position.clone().add(V3(0, 0.5, 0)), V3(DOCK.x, 0.42, DOCK.endZ + 0.3), V3(DOCK.x, 0.2, DOCK.bankZ), V3(yard.x - 0.8, 0, yard.z - 0.9), ypt.clone().add(V3(0, 0.3, 0))];
      const grips = [
        { a: -0.55, s: 0.55, lL: [0.7, -0.1, 0.06], lR: [0.45, -0.1, 0.1], stand: V3(DOCK.x - 0.7, 0.42, DOCK.endZ + 0.4) },
        { a: -0.55, s: -0.55, lL: [-0.45, -0.1, 0.1], lR: [-0.7, -0.1, 0.06], stand: V3(DOCK.x + 0.7, 0.42, DOCK.endZ + 0.4) },
      ];
      const final = { p: path[path.length - 1].clone(), q: new THREE.Quaternion() };
      const team = new TeamCarry(this, { elves, piece: mesh, grips, path, carryY: 0.45, speed: 1.0, install: { p: final.p, q: final.q, dur: 0.5 } });
      this.teams.push(team);
      yield { until: () => team.done };
      this.yards.addUnit(type, mesh);
    } else {
      const e = elves[0];
      yield { until: e.goTo([V3(DOCK.x, 0.42, DOCK.endZ + 0.3)], 1.4) };
      e.faceTo(mesh.position);
      yield 0.35;
      const loadMode = mode === 'soloBack' ? 'back' : mode === 'soloShoulder' ? 'back' : 'front';
      e.attachLoad(mesh, loadMode);
      const route = [V3(DOCK.x, 0.42, DOCK.midZ), V3(DOCK.x, 0.2, DOCK.bankZ), ypt.clone().add(V3(0.6, 0, 0.9))];
      yield { until: e.goTo(route, mode === 'soloFront' ? 0.95 : 1.2) };
      e.detachLoad();
      this.yards.addUnit(type, mesh);
    }
  }

  *needElves(n, tag) {
    yield { until: () => this.idleElves().length >= n };
    const got = this.takeElves(n, tag);
    while (got.length < n) got.push(...this.takeElves(n - got.length, tag));
    return got;
  }

  *fetchTrip(elf, ware, el, opts = {}) {
    if (!el.staging) el.staging = el.piece ? V3(el.piece.spawn.x, el.piece.spawn.y, el.piece.spawn.z + 1.1) : V3(0, 0, 14);
    const yard = this.yards.yardFor(ware);
    if (!yard || this.yards.count(ware) === 0) return;
    const mode = WARE[ware].carry;
    const approach = V3(yard.x + 0.9, groundH(yard.x + 0.9, yard.z), yard.z + 0.9);
    yield { until: elf.goTo([approach], 1.5) };
    if (this.yards.count(ware) === 0) return;
    const unit = this.yards.takeUnit(ware);
    if (!unit) return;
    const mesh = unit.mesh;
    const staging = el.staging;
    const viaIn = el.via || [];
    const dropPt = V3(staging.x + (Math.random() - 0.5) * 0.8, staging.y, staging.z + (Math.random() - 0.5) * 0.8);
    if (mode === 'roll') {
      const route = [V3(yard.x, groundH(yard.x, yard.z), yard.z + 1), ...viaIn, dropPt];
      yield { until: elf.goTo(route, 1.05) };
      this.scene.add(mesh);
      mesh.position.copy(elf.pos);
      const dir = new THREE.Vector3();
      let rot = 0;
      let done = false;
      this.trackers.push(() => {
        if (done) return true;
        if (elf.state !== 'walk' && elf.state !== 'carry') {
          done = true;
          return true;
        }
        dir.set(Math.sin(elf.yaw), 0, Math.cos(elf.yaw));
        mesh.position.copy(elf.pos).addScaledVector(dir, 0.55);
        mesh.position.y = elf.pos.y + 0.17;
        rot += 0.055;
        mesh.rotation.set(rot, elf.yaw, 0, 'YXZ');
        const g = new THREE.Vector3(0, 0, -0.42).applyAxisAngle(V3(0, 1, 0), elf.yaw);
        elf.gripWorld = {
          left: elf.pos.clone().addScaledVector(dir, 0.5).add(g).add(V3(0, 0.72, 0)),
          right: elf.pos.clone().addScaledVector(dir, 0.5).sub(g).add(V3(0, 0.72, 0)),
        };
        return false;
      });
      yield { until: () => elf.state === 'idle' };
      mesh.rotation.set(0, 0, 0);
      el.pile.push(mesh);
      this.scene.add(mesh);
      mesh.position.copy(dropPt).add(V3(0, 0.14, 0));
      elf.gripWorld = null;
    } else if (mode === 'team2') {
      return { mesh, ware };
    } else {
      elf.attachLoad(mesh, mode === 'soloBack' ? 'back' : 'front');
      const route = [V3(yard.x + 0.9, groundH(yard.x + 0.9, yard.z + 1.3), yard.z + 1.3), ...viaIn, dropPt];
      yield { until: elf.goTo(route, mode === 'soloFront' ? 0.95 : 1.2) };
      elf.detachLoad();
      el.pile.push(mesh);
      this.scene.add(mesh);
      mesh.position.copy(dropPt).add(V3(0, 0.1, 0));
    }
  }

  *teamFetchTrip(pair, ware, el) {
    const yard = this.yards.yardFor(ware);
    if (this.yards.count(ware) === 0) return;
    if (pair.length < 2) return;
    const [e1, e2] = pair;
    const stand1 = V3(yard.x + 0.8, groundH(yard.x + 0.8, yard.z - 0.8), yard.z - 0.8);
    const stand2 = V3(yard.x - 0.8, groundH(yard.x - 0.8, yard.z - 0.8), yard.z - 0.8);
    yield { par: [(function* () { yield { until: e1.goTo([stand1], 1.4) }; })(), (function* () { yield { until: e2.goTo([stand2], 1.4) }; })()] };
    if (this.yards.count(ware) === 0) return;
    const unit = this.yards.takeUnit(ware);
    if (!unit) return;
    const mesh = unit.mesh;
    this.scene.add(mesh);
    mesh.userData.baseY = mesh.position.y;
    mesh.userData.alignAxis = V3(0, 1, 0);
    const staging = el.staging;
    const viaIn = el.via || [];
    const path = [stand1.clone().add(V3(0, 0.4, 0)), ...viaIn.map((v) => v.clone()), V3(staging.x, staging.y, staging.z)];
    const grips = [
      { a: -0.6, s: 0.5, lL: [0.55, -0.05, 0.05], lR: [0.3, -0.05, 0.08], stand: stand1 },
      { a: -0.6, s: -0.5, lL: [-0.3, -0.05, 0.08], lR: [-0.55, -0.05, 0.05], stand: stand2 },
    ];
    const final = { p: V3(staging.x, staging.y + 0.1, staging.z), q: new THREE.Quaternion() };
    const team = new TeamCarry(this, { elves: [e1, e2], piece: mesh, grips, path, carryY: 0.45, speed: 1.05, install: { ...final, dur: 0.6 } });
    this.teams.push(team);
    yield { until: () => team.done };
    el.pile.push(mesh);
  }

  startElement(el) {
    el.state = 'started';
    el.pile = [];
    el.shown = 0;
    el.taken = {};
    if (el.onBuild) el.onBuild();
    let gen;
    if (el.custom) gen = el.id === 'toys' ? this.toysTask(el) : this.celebrationTask(el);
    else if (el.hoist) gen = this.hoistTask(el);
    else gen = el.piece ? this.pieceTask(el) : this.assembledTask(el);
    const rr = new Runner(gen);
    rr.elId = el.id;
    this.runners.push(rr);
  }

  *assembledTask(el) {
    const workers = yield* this.needElves(el.workers, el.id);
    el.workers = workers;
    const trips = [];
    if (el.cost) {
      const entries = Object.entries(el.cost).filter(([w]) => WARE[w].carry !== 'team2');
      for (const [w, n] of entries) for (let i = 0; i < n; i++) trips.push({ w, solo: true });
    }
    let round = 0;
    while (trips.length) {
      const gens = [];
      for (let i = 0; i < workers.length && trips.length; i++) {
        const trip = trips.shift();
        if (trip.solo) gens.push((function* (c, e, w, ell) { yield* c.fetchTrip(e, w, ell); })(this, workers[i], trip.w, el));
      }
      if (gens.length) yield { par: gens };
      round++;
      if (round > 30) break;
    }
    if (el.cost) {
      for (const [w, n] of Object.entries(el.cost)) {
        if (WARE[w].carry !== 'team2') continue;
        for (let i = 0; i < n; i++) yield* this.teamFetchTrip(workers.slice(0, 2), w, el);
      }
    }
    el.state = 'work';
    const gens = workers.map((w, i) => this.workRoutine(w, el, i));
    if (el.barrow) gens.push(this.barrowLoop(el, workers[workers.length - 1]));
    yield { par: gens };
    yield 0.4;
    this.finishElement(el);
    this.releaseElves(workers);
    for (const m of el.pile) this.scene.remove(m);
    el.pile = [];
  }

  *workRoutine(elf, el, i) {
    const pt = el.workPts[Math.min(i, el.workPts.length - 1)];
    const route = el.workVia ? [...el.workVia, pt] : [pt];
    yield { until: elf.goTo(route, 1.35) };
    if (el.underground) elf.setHatLamp(true);
    if (el.climb) {
      yield* this.climbTo(elf, el.climb);
    }
    const face = el.facePt ? V3(el.facePt.x, el.facePt.y, el.facePt.z) : pt;
    elf.faceTo(face);
    const tool = this.toolFor(el.workKind);
    yield { until: elf.work(el.workKind, face, el.workDur, tool) };
    elf.state = 'idle';
    elf.setTool(null);
  }

  *climbTo(elf, spec) {
    const from = elf.pos.clone();
    const to = spec;
    let t = 0;
    elf.state = 'idle';
    const done = { v: false };
    this.trackers.push((dt) => {
      if (done.v) return true;
      t += dt / 1.4;
      const e = Math.min(1, t);
      elf.root.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, from.z + (to.z - from.z) * e);
      elf.phase += dt * 4;
      elf.gripWorld = { left: V3(0.14, 0.95, 0.1), right: V3(-0.14, 0.8, 0.1) };
      if (e >= 1) {
        done.v = true;
        elf.gripWorld = null;
        return true;
      }
      return false;
    });
    yield { until: () => done.v };
  }

  *pieceTask(el) {
    const bld = this;
    const workers = yield* this.needElves(el.piece.team, el.id);
    el.workers = workers;
    const trips = [];
    if (el.cost) for (const [w, n] of Object.entries(el.cost)) for (let i = 0; i < n; i++) trips.push({ w, solo: WARE[w].carry !== 'team2' });
    while (trips.length) {
      const gens = [];
      for (let i = 0; i < workers.length && trips.length; i++) {
        const trip = trips.shift();
        if (trip.solo) gens.push((function* (c, e, w, ell) { yield* c.fetchTrip(e, w, ell); })(this, workers[i], trip.w, el));
      }
      if (gens.length) yield { par: gens };
    }
    if (el.piece.team2Fetch) {
      for (const [w, n] of Object.entries(el.cost || {})) {
        if (WARE[w].carry !== 'team2') continue;
        for (let i = 0; i < n; i++) yield* this.teamFetchTrip(workers.slice(0, 2), w, el);
      }
    }
    const mesh = el.piece.make();
    this.scene.add(mesh);
    mesh.position.copy(el.piece.spawn);
    const ax = el.piece.alignAxis || V3(0, 1, 0);
    mesh.quaternion.setFromUnitVectors(ax, V3(Math.sin(el.piece.spawnYaw), 0, Math.cos(el.piece.spawnYaw)));
    mesh.userData.baseY = el.piece.spawn.y;
    mesh.userData.alignAxis = ax.clone();
    if (el.piece.preAssemble) {
      const asm = workers[0];
      yield { until: asm.goTo([V3(el.piece.spawn.x + 0.7, el.piece.spawn.y + 0.05, el.piece.spawn.z + 0.7), el.piece.spawn], 1.3) };
      asm.faceTo(el.piece.spawn);
      yield { until: asm.work('hammer', el.piece.spawn, el.piece.preAssemble, bld.toolFor('hammer')) };
      asm.setTool(null);
    }
    const grips = el.piece.grips;
    const path = el.piece.path.map((p) => p.clone());
    let install;
    if (el.piece.ropes) {
      const end = path[path.length - 1].clone().add(V3(0, el.piece.carryY, 0));
      install = { p: end, q: mesh.quaternion.clone(), dur: 0.05 };
    } else {
      install = { p: el.piece.final, q: el.piece.finalQuat(), dur: el.piece.installDur || 1.8 };
    }
    const team = new TeamCarry(this, { elves: workers, piece: mesh, grips, path, carryY: el.piece.carryY, speed: el.piece.speed, install });
    this.teams.push(team);
    yield { until: () => team.done };
    if (el.piece.ropes) {
      const RP = el.piece.ropes;
      yield { par: workers.map((w, i) => (function* (e) {
        yield { until: e.goTo([V3(0, 4.66, 21.6), V3(0, 4.42, 20.4)], 1.1) };
        yield* bld.climbTo(e, V3(0, 2.64, 19.9));
        yield { until: e.goTo([V3(0, 1.35, 17.3), V3(0.6, 0.06, 16.3), V3(2.5, 0, 15.0), V3(9.6, 0, 17.5), V3(9.6, 0, 33.5), RP.pullerPts[i]], 1.35) };
      })(w)) };
      const ropeM = [];
      for (let r = 0; r < 4; r++) {
        const rc = cyl(0.022, 0.022, 1, M.rope, 0, 0, 0, 5);
        this.scene.add(rc);
        ropeM.push(rc);
      }
      const startP = mesh.position.clone(), startQ = mesh.quaternion.clone();
      const fq = el.piece.finalQuat();
      const hoist = { t: 0 };
      this.trackers.push((dt) => {
        hoist.t += dt / RP.dur;
        const e = Math.min(1, hoist.t);
        const et = e * e * (3 - 2 * e);
        mesh.position.lerpVectors(startP, el.piece.final, et);
        mesh.quaternion.copy(startQ).slerp(fq, et);
        const ends = [mesh.localToWorld(V3(-7.1, 0, 0)), mesh.localToWorld(V3(7.1, 0, 0))];
        for (let side = 0; side < 2; side++) {
          const apex = RP.apexes[side];
          const pull = RP.pullerPts[side].clone().add(V3(0, 1.1, 0));
          this.ropeSeg(ropeM[side * 2], ends[side], apex);
          this.ropeSeg(ropeM[side * 2 + 1], apex, pull);
        }
        if (e >= 1) {
          ropeM.forEach((r) => r.removeFromParent());
          return true;
        }
        return false;
      });
      yield { par: workers.map((w) => (function* (e) {
        e.faceTo(V3(0, 7, 26));
        yield { until: e.work('hoist', V3(0, 6.5, 26), RP.dur + 0.4) };
      })(w)) };
    }
    el.instMesh = mesh;
    if (el.piece.after) el.piece.after(mesh);
    if (el.piece.ropes) {
      this.finishElement(el);
      this.releaseElves(workers);
      return;
    }
    const taps = Math.min(2, workers.length);
    const tapPt = el.piece.tapPt || el.piece.final;
    yield { par: workers.slice(0, taps).map((w) => (function* (e) { yield { until: e.goTo([V3(tapPt.x + (Math.random() - 0.5), el.piece.tapY !== undefined ? el.piece.tapY : tapPt.y - 0.4, tapPt.z + (Math.random() - 0.5))], 1.2) }; e.faceTo(tapPt); yield { until: e.work('hammer', tapPt, 2.4, this.toolFor('hammer')) }; }).call(this, w)) };
    this.finishElement(el);
    this.releaseElves(workers);
  }

  toolFor(kind) {
    if (!this.tools) this.tools = {};
    if (kind === 'hammer' || kind === 'tap') return { group: makeHammer() };
    if (kind === 'saw') return { group: makeSaw() };
    if (kind === 'dig') return { group: makePickaxe() };
    if (kind === 'shovel') return { group: makeShovel() };
    return null;
  }

  finishElement(el) {
    el.done = true;
    el.state = 'done';
    if (el.parts) el.parts.forEach((p) => (p.visible = true));
    if (el.onDone) el.onDone();
    for (const m of el.pile || []) this.scene.remove(m);
  }

  toolForBind() {
    return this.toolFor.bind(this);
  }


  setNightT(t) {
    this.nightT = t;
    M.glass.emissiveIntensity = 0.06 + t * 2.8;
    M.lanternGlass.emissiveIntensity = 0.7 + t * 3.1;
    if (this.dockLampLight) this.dockLampLight.intensity = 1.2 + t * 5;
    if (this.interiorLights) this.interiorLights.forEach((l) => (l.intensity = 11.0 + t * 4.0));
    if (this.tunnelLights) this.tunnelLights.forEach((l) => (l.intensity = 0.7 + t * 3.2));
  }

  plan() {
    const S = this.scene;
    const els = this.elements;
    const self = this;
    this.pairs = [];
    for (let i = 0; i < this.elves.length; i++)
      for (let j = i + 1; j < this.elves.length; j++) this.pairs.push([this.elves[i], this.elves[j]]);
    const E = (o) => {
      o.state = null;
      o.done = false;
      o.weight = o.weight || 6 + (o.cost ? Object.values(o.cost).reduce((a, b) => a + b, 0) * 2 : 0) + (o.workDur || 8) * 0.7;
      els.push(o);
      return o;
    };
    const walk = (m) => this.addWalkable(m);
    const col = (c, w, h, d) => this.addCollider(c, w, h, d);

    const stakePts = [[-6.5, 18.5], [6.5, 18.5], [6.5, 33.5], [-6.5, 33.5]];
    this.vaultSlots = { A: [], B: [] };
    E({
      id: 'stakeout', phase: 0, workers: 2, workKind: 'measure', workDur: 7, weight: 5,
      staging: V3(-2, 0, 17.5),
      workPts: [V3(-5.8, 0, 19.5), V3(5.8, 0, 19.5)],
      facePt: V3(0, 0.5, 21),
      onBuild() {
        self.parts = this.parts = [];
        stakePts.forEach(([x, z]) => {
          const st = makeStake();
          st.position.set(x, groundH(x, z), z);
          st.visible = false;
          S.add(st);
          this.parts.push(st);
        });
      },
    });

    const foundSegs = [];
    [-5.25, -1.75, 1.75, 5.25].forEach((x) => foundSegs.push({ x, z: 21, ry: 0, len: 3.5 }));
    [-5.25, -1.75, 1.75, 5.25].forEach((x) => foundSegs.push({ x, z: 31, ry: 0, len: 3.5 }));
    [23.5, 28.5].forEach((z) => foundSegs.push({ x: -7, z, ry: Math.PI / 2, len: 5 }));
    [23.5, 28.5].forEach((z) => foundSegs.push({ x: 7, z, ry: Math.PI / 2, len: 5 }));
    foundSegs.forEach((sg, i) => {
      const cx = Math.cos(sg.ry) * 0, sy = 0;
      const px = sg.x + Math.sin(sg.ry) * 0, pz = sg.z + Math.cos(sg.ry) * 0;
      E({
        id: 'found' + i, phase: 1, cost: { stone: 2 }, workers: 2, workKind: 'hammer', workDur: 8,
        staging: V3(sg.x, 0, sg.z + (sg.z < 26 ? -2.6 : 2.6)),
        workPts: [V3(sg.x - 0.8, 0, sg.z + (sg.z < 26 ? -1.4 : 1.4)), V3(sg.x + 0.8, 0, sg.z + (sg.z < 26 ? -1.4 : 1.4))],
        facePt: V3(sg.x, 0.4, sg.z),
        onBuild() {
          this.parts = [];
          for (let b = 0; b < 4; b++) {
            const bx = sg.ry === 0 ? box(sg.len / 4 - 0.05, 0.55, 0.62, M.stone, sg.x - sg.len / 2 + sg.len / 8 + (b * sg.len) / 4, 0.275, sg.z + (sg.z < 26 ? -0.28 : 0.28)) : box(0.62, 0.55, sg.len / 4 - 0.05, M.stone, sg.x + (sg.x < 0 ? -0.28 : 0.28), 0.275, sg.z - sg.len / 2 + sg.len / 8 + (b * sg.len) / 4);
            bx.visible = false;
            S.add(bx);
            this.parts.push(bx);
          }
        },
        onDone() {
          if (sg.ry === 0) col(V3(sg.x, 0, sg.z + (sg.z < 26 ? -0.28 : 0.28)), sg.len, 0.6, 0.7);
          else col(V3(sg.x + (sg.x < 0 ? -0.28 : 0.28), 0, sg.z), 0.7, 0.6, sg.len);
        },
      });
    });

    E({
      id: 'scaffoldMain', phase: 2, cost: { log: 1, plank: 2 }, workers: 3, workKind: 'hammer', workDur: 14, weight: 16,
      staging: V3(-2.5, 0, 17.5),
      workPts: [V3(-2.2, 0, 17.2), V3(0.4, 0, 17.2), V3(2.6, 0, 17.2)],
      facePt: V3(0, 1.2, 18.2),
      onBuild() {
        this.parts = [];
        const grp = new THREE.Group();
        [[-2.8, 17.2], [2.8, 17.2], [-2.8, 20.6], [2.8, 20.6]].forEach(([x, z]) => {
          const p = box(0.14, 4.5, 0.14, M.timberDark, x, 2.25, z);
          grp.add(p);
          this.parts.push(p);
        });
        [2.6, 4.35].forEach((y) => {
          const pl = box(6.1, 0.09, 3.7, M.plank, 0, y, 18.9);
          grp.add(pl);
          this.parts.push(pl);
          walk(pl);
        });
        for (let r = 0; r < 9; r++) {
          const t = r / 8;
          const rp = box(1.15, 0.07, 2.0, M.plank, -0.0 + 0, 0.12 + t * 2.5, 16.9 - t * 0.0 + t * 0);
          rp.position.set(0, 0.12 + t * 2.5, 16.9 - t * 1.5);
          rp.rotation.x = Math.atan2(2.55, 3.0);
          grp.add(rp);
          this.parts.push(rp);
          walk(rp);
        }
        const brace = box(6.0, 0.09, 0.09, M.timber, 0, 1.9, 18.9);
        grp.add(brace);
        this.parts.push(brace);
        S.add(grp);
        self.scaffoldTop = V3(0, 2.64, 18.9);
        self.scaffoldHigh = V3(0, 4.39, 18.9);
      },
      onDone() {
        col(V3(0, 2.2, 19), 6.4, 4.4, 3.2);
      },
    });

    const colX = [-5.2, -1.8, 1.8, 5.2];
    const colZ = [23, 26, 29];
    const columns = [];
    colX.forEach((x) => columns.push({ x, z: 21, ry: 0 }));
    colX.forEach((x) => columns.push({ x, z: 31, ry: 0 }));
    colZ.forEach((z) => columns.push({ x: -7, z, ry: Math.PI / 2 }));
    colZ.forEach((z) => columns.push({ x: 7, z, ry: Math.PI / 2 }));
    columns.forEach((cd, i) => {
      const H = 4.15;
      E({
        id: 'col' + i, phase: 2, cost: { log: 1 }, weight: 10,
        piece: {
          team: 2, carryY: 0.62, speed: 0.85, installDur: 2.6,
          make: () => {
            const g = new THREE.Group();
            g.add(box(0.26, H, 0.26, M.timberDark, 0, H / 2, 0));
            g.add(box(0.34, 0.12, 0.34, M.timber, 0, 0.1, 0));
            g.add(box(0.34, 0.12, 0.34, M.timber, 0, H - 0.1, 0));
            return g;
          },
          spawn: V3(4.5 + (i % 4) * 1.3, 0.18, 12.2 + (i % 3) * 0.5),
          spawnYaw: Math.PI / 2,
          path: [V3(4.5 + (i % 4) * 1.3, 0, 12.6), V3(2.5, 0, 15.5), V3(cd.x * 0.4, 0, 17.5 + (cd.z - 21) * 0.25), V3(cd.x, 0, cd.z), V3(cd.x, 0.42 + H / 2, cd.z)],
          final: V3(cd.x, 0.42 + H / 2, cd.z),
          finalQuat: () => new THREE.Quaternion(),
          grips: [
            { a: -0.72, s: 0.5, lL: [0.1, -0.78, 0], lR: [-0.1, -0.78, 0], stand: V3(4.5 + (i % 4) * 1.3 - 0.6, 0, 12.6 - 0.8) },
            { a: -0.72, s: -0.5, lL: [0.1, -0.78, 0], lR: [-0.1, -0.78, 0], stand: V3(4.5 + (i % 4) * 1.3 + 0.6, 0, 12.6 - 0.8) },
          ],
          tapPt: V3(cd.x, 1.4, cd.z),
        },
      });
    });

    const beams = [
      { x: 0, z: 21, ry: 0, len: 14.2 },
      { x: 0, z: 31, ry: 0, len: 14.2 },
      { x: -7, z: 26, ry: Math.PI / 2, len: 10.2 },
      { x: 7, z: 26, ry: Math.PI / 2, len: 10.2 },
    ];
    beams.forEach((bd, i) => {
      E({
        id: 'beam' + i, phase: 2, cost: { log: 2 }, weight: 12,
        prereq: () => els.find((e) => e.id === 'col' + [0, 4, 8, 11][i]).done,
        piece: {
          team: 4, carryY: 0.58, speed: 0.72, installDur: 2.2, alignAxis: V3(1, 0, 0), team2Fetch: true,
          make: () => {
            const g = new THREE.Group();
            g.add(box(bd.len, 0.26, 0.26, M.timberDark, 0, 0, 0));
            return g;
          },
          spawn: V3(5.2, 0.16, 12.3),
          spawnYaw: Math.PI / 2,
          path: [V3(5.2, 0, 12.6), V3(2.5, 0, 15.5), V3(0, 0, 18.5), V3(0, 2.72, 19), V3(0, 4.42, 20.2), V3(bd.x, 4.68, bd.z)],
          final: V3(bd.x, 4.68, bd.z),
          finalQuat: () => new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), bd.ry),
          grips: [
            { a: -bd.len * 0.35, s: 0.55, lL: [bd.len * 0.35, 0, 0.05], lR: [bd.len * 0.25, 0, 0.05], stand: V3(4.4, 0, 12.0) },
            { a: -bd.len * 0.35, s: -0.55, lL: [-bd.len * 0.25, 0, 0.05], lR: [-bd.len * 0.35, 0, 0.05], stand: V3(6.0, 0, 12.0) },
            { a: bd.len * 0.35, s: 0.55, lL: [-bd.len * 0.35, 0, 0.05], lR: [-bd.len * 0.25, 0, 0.05], stand: V3(4.4, 0, 13.4) },
            { a: bd.len * 0.35, s: -0.55, lL: [bd.len * 0.25, 0, 0.05], lR: [bd.len * 0.35, 0, 0.05], stand: V3(6.0, 0, 13.4) },
          ],
          tapPt: V3(bd.x + (bd.ry === 0 ? 1 : 0), 4.6, bd.z + (bd.ry === 0 ? 0 : 1)),
          tapY: 0,
        },
      });
    });

    colX.forEach((x, i) => {
      E({
        id: 'truss' + i, phase: 2, cost: { log: 2 }, weight: 13,
        prereq: () => els.find((e) => e.id === 'beam0').done && els.find((e) => e.id === 'beam1').done,
        piece: {
          team: 4, carryY: 1.35, speed: 0.6, installDur: 2.4, alignAxis: V3(0, 0, 1), team2Fetch: true,
          make: () => {
            const g = makeTruss(10.2, 2.4);
            g.rotation.y = Math.PI / 2;
            const w = new THREE.Group();
            w.add(g);
            return w;
          },
          spawn: V3(6.5, 0.05, 13.5),
          spawnYaw: Math.PI,
          path: [V3(6.5, 0, 14), V3(3.5, 0, 16.5), V3(0, 0, 17.8), V3(0, 2.6, 19), V3(0, 4.42, 20.4), V3(0, 4.66, 21.4), V3(x * 0.3, 4.66, 22.5), V3(x, 4.72, 26)],
          final: V3(x, 4.72, 26),
          finalQuat: () => new THREE.Quaternion(),
          grips: [
            { a: -1.15, s: 0.6, lL: [0.1, -1.28, 0.2], lR: [-0.12, -1.28, 0.2], stand: V3(5.6, 0, 13.2) },
            { a: -1.15, s: -0.6, lL: [0.12, -1.28, -0.2], lR: [-0.1, -1.28, -0.2], stand: V3(7.4, 0, 13.2) },
            { a: 1.15, s: 0.6, lL: [-0.12, -1.28, 0.2], lR: [0.1, -1.28, 0.2], stand: V3(5.6, 0, 14.6) },
            { a: 1.15, s: -0.6, lL: [-0.1, -1.28, -0.2], lR: [0.12, -1.28, -0.2], stand: V3(7.4, 0, 14.6) },
          ],
          tapPt: V3(x, 5.6, 26),
          tapY: 4.7,
        },
      });
    });

    E({
      id: 'ridge', phase: 4, cost: { log: 1 }, weight: 12,
      prereq: () => els.filter((e) => e.id.startsWith('truss') && e.done).length >= 4,
      piece: {
        team: 2, carryY: 0.6, speed: 0.8, installDur: 2, alignAxis: V3(1, 0, 0),
        make: () => {
          const g = new THREE.Group();
          g.add(box(14.2, 0.24, 0.3, M.timberDark, 0, 0, 0));
          return g;
        },
        spawn: V3(5.8, 0.16, 12.3), spawnYaw: Math.PI / 2,
        path: [V3(5.8, 0, 12.6), V3(2.5, 0, 15.5), V3(0, 0, 17.8), V3(0, 2.6, 19), V3(0, 4.42, 20.4), V3(0, 4.66, 21.4), V3(0, 4.66, 23.2)],
        final: V3(0, 7.3, 26),
        finalQuat: () => new THREE.Quaternion(),
        grips: [
          { a: -4.5, s: 0.55, lL: [4.2, 0, 0.06], lR: [3.6, 0, 0.06], stand: V3(4.9, 0, 12.0) },
          { a: 4.5, s: -0.55, lL: [-3.6, 0, 0.06], lR: [-4.2, 0, 0.06], stand: V3(6.7, 0, 13.0) },
        ],
        ropes: {
          apexes: [V3(-1.8, 7.15, 26), V3(1.8, 7.15, 26)],
          pullerPts: [V3(-4.2, 0, 30.2), V3(4.2, 0, 30.2)],
          dur: 5,
        },
      },
    });

    const gapsS = [[-7, -5.2], [-5.2, -1.8], [1.8, 5.2], [5.2, 7]];
    const wallRows = (cx, cz, w, alongX, hasWin) => {
      const parts = [];
      const holeHalf = hasWin ? 0.95 : 0;
      const holeRows = hasWin ? [2, 3, 4] : [];
      for (let r = 0; r < 9; r++) {
        const y = 0.55 + r * 0.45;
        if (holeRows.includes(r)) {
          [-1, 1].forEach((sgn) => {
            const segW = w / 2 - holeHalf;
            const m = alongX
              ? box(segW, 0.44, 0.14, M.plank, cx + sgn * (holeHalf + segW / 2), y, cz)
              : box(0.14, 0.44, segW, M.plank, cx, y, cz + sgn * (holeHalf + segW / 2));
            m.visible = false;
            S.add(m);
            parts.push(m);
          });
        } else {
          const m = alongX
            ? box(w, 0.44, 0.14, M.plank, cx, y, cz)
            : box(0.14, 0.44, w, M.plank, cx, y, cz);
          m.visible = false;
          S.add(m);
          parts.push(m);
        }
      }
      if (hasWin) {
        [-1, 1].forEach((sgn) => {
          const trim = alongX
            ? box(0.16, 1.6, 0.18, M.timberDark, cx + sgn * holeHalf, 2.35, cz)
            : box(0.18, 1.6, 0.16, M.timberDark, cx, 2.35, cz + sgn * holeHalf);
          trim.visible = false;
          S.add(trim);
          parts.push(trim);
        });
      }
      return parts;
    };
    gapsS.forEach((g, i) => {
      E({
        id: 'wallS' + i, phase: 3, cost: { plank: 1, log: 1 }, workers: 3, workKind: 'saw', workDur: 15, weight: 14,
        staging: V3((g[0] + g[1]) / 2, 0, 17.6),
        workPts: [V3(g[0] + 0.6, 0, 20.2), V3((g[0] + g[1]) / 2, 0, 20.1), V3(g[1] - 0.6, 0, 20.2)],
        facePt: V3((g[0] + g[1]) / 2, 2.4, 21),
        onBuild() {
          this.parts = wallRows((g[0] + g[1]) / 2, 21, g[1] - g[0] - 0.34, true, i === 1 || i === 2);
        },
        onDone() { col(V3((g[0] + g[1]) / 2, 2.3, 21), g[1] - g[0], 4.2, 0.3); },
      });
    });
    [[-3.5], [3.5]].forEach(([wx], i) => {
      E({
        id: 'winS' + i, phase: 3, cost: { plank: 1, iron: 1 }, weight: 9, prereq: () => els.find((e) => e.id === 'wallS' + (i === 0 ? 1 : 2)).done,
        piece: {
          team: 2, carryY: 1.45, speed: 0.85, installDur: 1.6, alignAxis: V3(0, 0, 1), preAssemble: 4, team2Fetch: true,
          make: () => makeWindow(1.5, 1.35),
          spawn: V3(6.8, 0.08, 15.5), spawnYaw: 0,
          path: [V3(6.8, 0, 15.8), V3(wx + 2.2, 0, 18.6), V3(wx, 0, 19.6), V3(wx, 2.15, 20.6), V3(wx, 2.2, 20.87)],
          final: V3(wx, 2.2, 20.87),
          finalQuat: () => new THREE.Quaternion(),
          grips: [
            { a: -0.5, s: 0.45, lL: [0.5, -0.9, 0.08], lR: [0.3, -0.9, 0.08], stand: V3(6.2, 0, 15.3) },
            { a: -0.5, s: -0.45, lL: [-0.3, -0.9, 0.08], lR: [-0.5, -0.9, 0.08], stand: V3(7.4, 0, 15.3) },
          ],
          tapPt: V3(wx, 1.1, 20.82), tapY: 0,
        },
      });
    });
    E({
      id: 'wallSDoor', phase: 3, cost: { plank: 1 }, workers: 2, workKind: 'saw', workDur: 10, weight: 9,
      prereq: () => els.find((e) => e.id === 'wallS1').done,
      staging: V3(0, 0, 17.6),
      workPts: [V3(-1.2, 0, 20.2), V3(1.2, 0, 20.2)],
      facePt: V3(0, 3.4, 21),
      onBuild() {
        this.parts = [];
        const lintel = box(3.85, 0.24, 0.2, M.timberDark, 0, 2.68, 21);
        lintel.visible = false;
        S.add(lintel);
        this.parts.push(lintel);
        for (let r = 5; r < 9; r++) {
          const y = 0.55 + r * 0.45;
          const m = box(3.55, 0.44, 0.14, M.plank, 0, y, 21);
          m.visible = false;
          S.add(m);
          this.parts.push(m);
        }
      },
      onDone() { col(V3(0, 3.4, 21), 3.6, 1.9, 0.3); },
    });
    const gapsN = [[-7, -5.2], [-5.2, -1.8], [-1.8, 1.8], [1.8, 5.2], [5.2, 7]];
    gapsN.forEach((g, i) => {
      E({
        id: 'wallN' + i, phase: 3, cost: { plank: 1, log: 1 }, workers: 3, workKind: 'saw', workDur: 15, weight: 14,
        staging: V3((g[0] + g[1]) / 2, 0, 34.5),
        workPts: [V3(g[0] + 0.6, 0, 31.8), V3((g[0] + g[1]) / 2, 0, 31.9), V3(g[1] - 0.6, 0, 31.8)],
        facePt: V3((g[0] + g[1]) / 2, 2.4, 31),
        onBuild() {
          this.parts = wallRows((g[0] + g[1]) / 2, 31, g[1] - g[0] - 0.34, true, i === 1 || i === 3);
        },
        onDone() { col(V3((g[0] + g[1]) / 2, 2.3, 31), g[1] - g[0], 4.2, 0.3); },
      });
    });
    [[-3.5], [3.5]].forEach(([wx], i) => {
      E({
        id: 'winN' + i, phase: 3, cost: { plank: 1, iron: 1 }, weight: 9, prereq: () => els.find((e) => e.id === 'wallN' + (i === 0 ? 1 : 3)).done,
        piece: {
          team: 2, carryY: 1.45, speed: 0.85, installDur: 1.6,
          make: () => makeWindow(1.5, 1.35),
          spawn: V3(6.8, 0.08, 24.5), spawnYaw: 0,
          path: [V3(6.8, 0, 24.8), V3(6.2, 0, 29.5), V3(wx + 2.5, 0, 33.8), V3(wx, 0, 32.8), V3(wx, 2.15, 31.35), V3(wx, 2.2, 31.15)],
          final: V3(wx, 2.2, 31.15),
          finalQuat: () => new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI),
          grips: [
            { a: -0.5, s: 0.45, lL: [0.5, -0.9, 0.08], lR: [0.3, -0.9, 0.08], stand: V3(6.2, 0, 24.2) },
            { a: -0.5, s: -0.45, lL: [-0.3, -0.9, 0.08], lR: [-0.5, -0.9, 0.08], stand: V3(7.4, 0, 24.2) },
          ],
          tapPt: V3(wx, 1.1, 31.15), tapY: 0,
        },
      });
    });

    [-1, 1].forEach((sgn) => {
      const gaps = [[21.2, 23], [23, 26], [26, 29], [29, 30.8]];
      gaps.forEach((g, i) => {
        const hasWin = i === 1 || i === 2;
        E({
          id: 'wall' + (sgn < 0 ? 'W' : 'E') + i, phase: 3, cost: { plank: 1, log: 1 }, workers: 3, workKind: 'saw', workDur: 14, weight: 12,
          staging: V3(sgn * 9.5, 0, (g[0] + g[1]) / 2),
          workPts: [V3(sgn * 7.8, 0, g[0] + 0.4), V3(sgn * 7.9, 0, (g[0] + g[1]) / 2), V3(sgn * 7.8, 0, g[1] - 0.4)],
          facePt: V3(sgn * 7, 2.4, (g[0] + g[1]) / 2),
          onBuild() {
            this.parts = wallRows(sgn * 7, (g[0] + g[1]) / 2, g[1] - g[0] - 0.34, false, i === 1 || i === 2);
          },
          onDone() { col(V3(sgn * 7, 2.3, (g[0] + g[1]) / 2), 0.3, 4.2, g[1] - g[0]); },
        });
      });
    });

    [-1, 1].forEach((sgn) => {
      [[24.5], [27.5]].forEach(([wz], i) => {
        E({
          id: 'win' + (sgn < 0 ? 'W' : 'E') + i, phase: 3, cost: { plank: 1, iron: 1 }, weight: 9,
          prereq: () => els.find((e) => e.id === 'wall' + (sgn < 0 ? 'W' : 'E') + (i === 0 ? 1 : 2)).done,
          piece: {
            team: 2, carryY: 1.45, speed: 0.85, installDur: 1.6, alignAxis: V3(0, 0, 1), preAssemble: 4, team2Fetch: true,
            make: () => makeWindow(1.5, 1.35),
            spawn: V3(6.8, 0.08, 15.5), spawnYaw: 0,
            path: [V3(6.8, 0, 15.8), V3(sgn * 10.5, 0, wz + 2.2), V3(sgn * 9.3, 0, wz), V3(sgn * 7.6, 0, wz), V3(sgn * 7.15, 2.15, wz), V3(sgn * 7.15, 2.2, wz)],
            final: V3(sgn * 7.15, 2.2, wz),
            finalQuat: () => new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), sgn < 0 ? -Math.PI / 2 : Math.PI / 2),
            grips: [
              { a: -0.5, s: 0.45, lL: [0.5, -0.9, 0.08], lR: [0.3, -0.9, 0.08], stand: V3(6.2, 0, 15.3) },
              { a: -0.5, s: -0.45, lL: [-0.3, -0.9, 0.08], lR: [-0.5, -0.9, 0.08], stand: V3(7.4, 0, 15.3) },
            ],
            tapPt: V3(sgn * 7.15, 1.1, wz), tapY: 0,
          },
        });
      });
    });

    [-1, 1].forEach((sgn, gi) => {
      const shape = new THREE.Shape();
      shape.moveTo(-5.1, 0);
      shape.lineTo(5.1, 0);
      shape.lineTo(0, 2.5);
      shape.closePath();
      E({
        id: 'gable' + gi, phase: 4, cost: { plank: 1, log: 1 }, workers: 2, workKind: 'saw', workDur: 16, weight: 12,
        staging: V3(sgn * 9.5, 0, 26),
        workVia: [V3(2.5, 0, 15.0), V3(0.6, 0.05, 16.4), V3(0, 1.35, 17.4), V3(0, 2.64, 18.4), V3(0, 2.64, 19.8)],
        climb: V3(0, 4.4, 20.3),
        workPts: [
          [V3(0, 4.4, 20.3), V3(sgn * 0.8, 4.68, 21.3), V3(sgn * 4.5, 4.68, 24.6)],
          [V3(0, 4.4, 20.3), V3(sgn * 0.8, 4.68, 21.3), V3(sgn * 4.5, 4.68, 27.4)],
        ],
        facePt: V3(sgn * 7, 5.5, 26),
        onBuild() {
          this.parts = [];
          const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
          for (let r = 0; r < 3; r++) {
            const m = sh(new THREE.Mesh(geo, M.plank));
            m.scale.set(1, 1, 1);
            m.position.set(sgn * 7, 4.55 + r * 0, 26 + sgn * -0.0);
            m.rotation.y = sgn < 0 ? -Math.PI / 2 : Math.PI / 2;
            m.visible = false;
            if (r > 0) m.scale.set(1 - r * 0.33, 1 - r * 0.34, 1);
            if (r > 0) m.position.y = 4.55 + r * 0.85;
            S.add(m);
            this.parts.push(m);
          }
          const rwin = sh(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 18), M.timberDark));
          rwin.position.set(sgn * 7.15, 5.7, 26);
          rwin.rotation.y = sgn < 0 ? -Math.PI / 2 : Math.PI / 2;
          rwin.visible = false;
          S.add(rwin);
          this.parts.push(rwin);
          const rglas = sh(new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), M.glass));
          rglas.position.set(sgn * 7.16, 5.7, 26);
          rglas.rotation.y = sgn < 0 ? -Math.PI / 2 : Math.PI / 2;
          rglas.visible = false;
          S.add(rglas);
          this.parts.push(rglas);
        },
      });
    });

    E({
      id: 'porchPlatform', phase: 3, cost: { stone: 2 }, workers: 2, workKind: 'hammer', workDur: 10, weight: 9,
      staging: V3(2.5, 0, 17.8),
      workPts: [V3(-1.8, 0, 19.2), V3(1.8, 0, 19.2)],
      facePt: V3(0, 0.4, 20.2),
      onBuild() {
        this.parts = [];
        const plat = box(5.4, 0.38, 1.6, M.stone, 0, 0.17, 20.2);
        plat.visible = false;
        S.add(plat);
        this.parts.push(plat);
        walk(plat);
        const st1 = box(5.0, 0.19, 0.42, M.stone, 0, 0.095, 19.15);
        const st2 = box(4.6, 0.1, 0.4, M.stone, 0, 0.05, 18.7);
        st1.visible = st2.visible = false;
        S.add(st1, st2);
        this.parts.push(st1, st2);
        walk(st1);
        walk(st2);
      },
    });

    [-2.35, 2.35].forEach((px, i) => {
      E({
        id: 'porchPost' + i, phase: 3, cost: { log: 1 }, weight: 8,
        prereq: () => els.find((e) => e.id === 'porchPlatform').done,
        piece: {
          team: 2, carryY: 0.62, speed: 0.8, installDur: 2.2,
          make: () => {
            const g = new THREE.Group();
            g.add(box(0.22, 2.85, 0.22, M.timberDark, 0, 1.425, 0));
            g.add(box(0.3, 0.09, 0.3, M.gold, 0, 1.9, 0));
            return g;
          },
          spawn: V3(4.5, 0.18, 12.2), spawnYaw: Math.PI / 2,
          path: [V3(4.5, 0, 12.6), V3(2.8, 0, 16.2), V3(px, 0, 18.9), V3(px, 0.35, 20.0), V3(px, 0.35 + 1.425, 20.0)],
          final: V3(px, 0.35 + 1.425, 20.0),
          finalQuat: () => new THREE.Quaternion(),
          grips: [
            { a: -0.7, s: 0.5, lL: [0.1, -0.7, 0], lR: [-0.1, -0.7, 0], stand: V3(3.9, 0, 11.8) },
            { a: -0.7, s: -0.5, lL: [0.1, -0.7, 0], lR: [-0.1, -0.7, 0], stand: V3(5.1, 0, 11.8) },
          ],
          tapPt: V3(px, 1.5, 20.0), tapY: 0.4,
        },
      });
    });

    E({
      id: 'porchRoof', phase: 3, cost: { plank: 2, log: 1 }, workers: 2, workKind: 'hammer', workDur: 16, weight: 12,
      prereq: () => els.find((e) => e.id === 'porchPost0').done && els.find((e) => e.id === 'porchPost1').done,
      staging: V3(2.5, 0.35, 18.9),
      workPts: [V3(-1.6, 0.35, 20.3), V3(1.6, 0.35, 20.3)],
      facePt: V3(0, 2.6, 20.1),
      onBuild() {
        this.parts = [];
        [[-2.6, 18.9, 3.6, 20.05], [2.6, 18.9, 3.6, 20.05]].forEach(([px, pz1, , pz2]) => {
          const r1 = box(0.14, 0.14, Math.hypot(pz2 - pz1, 4.0 - 2.8), M.timberDark, px, 3.4, (pz1 + pz2) / 2);
          r1.rotation.x = Math.atan2(4.0 - 2.8, pz2 - pz1);
          r1.visible = false;
          S.add(r1);
          this.parts.push(r1);
        });
        const tie = box(5.6, 0.14, 0.14, M.timberDark, 0, 4.2, 20.05);
        tie.visible = false;
        S.add(tie);
        this.parts.push(tie);
        const ridge = box(5.9, 0.16, 0.16, M.timberDark, 0, 4.55, 19.6);
        ridge.visible = false;
        S.add(ridge);
        this.parts.push(ridge);
        [[-1], [1]].forEach(([s]) => {
          const pn = box(3.0, 0.09, 2.5, M.plank, 0, 3.85 + s * 0, 19.5);
          pn.rotation.x = s * Math.atan2(4.55 - 3.6, 19.6 - 20.6);
          pn.rotation.z = 0;
          pn.position.set(0, (4.55 + 3.6) / 2 - 0.1, s < 0 ? 21.1 : 19.6 - 0.35);
          pn.scale.set(1, 1, 1);
          pn.visible = false;
          S.add(pn);
          this.parts.push(pn);
          const cap = box(3.0, 0.12, 2.3, M.roofSnow, pn.position.x, pn.position.y + 0.08, pn.position.z);
          cap.rotation.copy(pn.rotation);
          cap.visible = false;
          S.add(cap);
          this.parts.push(cap);
        });
      },
    });

    E({
      id: 'porchSign', phase: 3, cost: { iron: 1 }, workers: 1, workKind: 'hang', workDur: 8, weight: 6,
      prereq: () => els.find((e) => e.id === 'porchRoof').done,
      staging: V3(2.5, 0.35, 18.5),
      workPts: [V3(0, 0.35, 19.7)],
      facePt: V3(0, 3.35, 19.7),
      onBuild() {
        this.parts = [];
        const sg = makeHangingSign("SANTA'S WORKSHOP", 3.4);
        sg.position.set(0, 3.3, 19.75);
        sg.visible = false;
        S.add(sg);
        this.parts.push(sg);
      },
    });

    E({
      id: 'doorsBuild', phase: 3, cost: { plank: 2, iron: 1 }, workers: 2, workKind: 'saw', workDur: 16, weight: 10,
      prereq: () => els.find((e) => e.id === 'porchPlatform').done,
      staging: V3(-4.5, 0, 18.6),
      workPts: [V3(-5.3, 0.35, 18.9), V3(-3.7, 0.35, 18.9)],
      facePt: V3(-4.5, 0.6, 18.6),
      onBuild() {
        this.parts = [];
        [[-0.55], [0.55]].forEach(([dx], i) => {
          const d = makeDoorPanel(1.08, 2.2);
          d.position.set(-4.5 + dx, 0.35, 18.6);
          d.rotation.x = -Math.PI / 2;
          d.visible = false;
          S.add(d);
          this.parts.push(d);
        });
      },
    });

    [-1, 1].forEach((sgn, i) => {
      E({
        id: 'doorHang' + i, phase: 3, weight: 8,
        prereq: () => els.find((e) => e.id === 'doorsBuild').done && els.find((e) => e.id === 'wallS1').done,
        onBuild() {
          const b = els.find((e) => e.id === 'doorsBuild');
          const idx = i === 0 ? 1 : 0;
          if (b && b.parts && b.parts[idx]) b.parts[idx].removeFromParent();
        },
        piece: {
          team: 2, carryY: 1.3, speed: 0.8, installDur: 1.8, alignAxis: V3(0, 0, 1),
          make: () => makeDoorPanel(1.08, 2.2),
          spawn: V3(-4.5 + sgn * 0.55, 0.4, 18.6), spawnYaw: Math.PI / 2,
          path: [V3(-4.5 + sgn * 0.55, 0.9, 18.9), V3(-1.6, 0.9, 19.4), V3(sgn * 0.54, 1.3, 20.3), V3(sgn * 0.54, 1.3, 20.92)],
          final: V3(sgn * 0.54, 0.37, 20.92),
          finalQuat: () => new THREE.Quaternion(),
          grips: [
            { a: -0.45, s: 0.42, lL: [0.14, -0.62, 0.06], lR: [0.02, -0.62, 0.06], stand: V3(-5.6, 0.35, 18.3) },
            { a: -0.45, s: -0.42, lL: [-0.02, -0.62, 0.06], lR: [-0.14, -0.62, 0.06], stand: V3(-3.4, 0.35, 18.3) },
          ],
          tapPt: V3(sgn * 0.54, 1.0, 20.9), tapY: 0.35,
          after: (mesh) => {
            const pivot = new THREE.Group();
            pivot.position.set(sgn * 1.08, 0.37, 20.92);
            S.add(pivot);
            mesh.position.set(-sgn * 0.54, 0, 0);
            pivot.add(mesh);
            self.doors.push({ pivot, side: -sgn, max: 1.9, cur: 0, pos: V3(sgn * 0.54, 1, 21.4) });
          },
        },
      });
    });

    E({
      id: 'porchLanterns', phase: 5, cost: { lantern: 2 }, workers: 2, workKind: 'hang', workDur: 9, weight: 6,
      prereq: () => els.find((e) => e.id === 'porchPost0').done,
      staging: V3(-10.5, 0, 15),
      workPts: [V3(-2.35, 0.35, 20.3), V3(2.35, 0.35, 20.3)],
      facePt: V3(-2.35, 2.1, 20.0),
      onBuild() {
        this.parts = [];
        [-2.35, 2.35].forEach((px) => {
          const l = makeLantern();
          l.position.set(px, 2.35, 20.2);
          l.visible = false;
          S.add(l);
          this.parts.push(l);
        });
      },
    });

    const roofSlopeAng = Math.atan2(WS.ridge - WS.eave, 5.6);
    ['S', 'N'].forEach((sl, si) => {
      const zc = sl === 'S' ? 23.2 : 28.8;
      const yc = (WS.eave + WS.ridge) / 2 + 0.04;
      E({
        id: 'roof' + sl, phase: 4, cost: { plank: 3 }, workers: 3, workKind: 'hammer', workDur: 26, weight: 22,
        hoist: true,
        hoistBase: V3(5.2, 0, sl === 'S' ? 19.5 : 32.5),
        hoistTop: V3(5.2, 4.6, sl === 'S' ? 20.5 : 31.5),
        ladder: V3(5.5, 0, sl === 'S' ? 20.3 : 31.7),
        ladderTop: V3(5.2, 4.9, sl === 'S' ? 21.2 : 30.8),
        staging: V3(4.5, 0, sl === 'S' ? 18.5 : 34.5),
        workVia: [V3(6.4, 0, 17.6), V3(5.6, 0, sl === 'S' ? 19.7 : 32.4)],
        climb: V3(5.2, 4.95, sl === 'S' ? 21.2 : 30.7),
        workPts: [
          [V3(5.2, 4.95, sl === 'S' ? 21.2 : 30.7), V3(3.5, 5.5, sl === 'S' ? 22.3 : 29.5), V3(-3.2, yc + 0.5, sl === 'S' ? zc - 0.4 : zc + 0.4)],
          [V3(5.2, 4.95, sl === 'S' ? 21.2 : 30.7), V3(0.5, 6.3, sl === 'S' ? 23.2 : 28.8), V3(0, yc + 0.5, zc)],
          [V3(5.2, 4.95, sl === 'S' ? 21.2 : 30.7), V3(3.5, 5.5, sl === 'S' ? 22.3 : 29.5), V3(3.2, yc + 0.5, sl === 'S' ? zc + 0.4 : zc - 0.4)],
        ],
        facePt: V3(0, yc + 0.3, zc),
        onBuild() {
          this.parts = [];
          if (!self.ladderPlaced) {
            self.ladderPlaced = true;
            const l1 = makeLadder(5.2);
            l1.position.set(5.5, 0, 20.3);
            l1.rotation.x = 0.24;
            l1.rotation.y = Math.PI;
            S.add(l1);
            const l2 = makeLadder(5.2);
            l2.position.set(-5.5, 0, 31.7);
            l2.rotation.x = -0.24;
            S.add(l2);
          }
          const w = sl === 'S' ? -1 : 1;
          [-5.6, -2.8, 0, 2.8, 5.6].forEach((x) => {
            const pn = box(2.75, 0.1, 6.1, M.roof, x, yc, zc);
            pn.rotation.x = w * roofSlopeAng;
            pn.visible = false;
            S.add(pn);
            this.parts.push(pn);
            walk(pn);
          });
        },
      });
    });

    E({
      id: 'ridgeCap', phase: 4, cost: { plank: 1 }, workers: 2, workKind: 'hammer', workDur: 10, weight: 8,
      prereq: () => els.find((e) => e.id === 'roofS').done && els.find((e) => e.id === 'roofN').done,
      staging: V3(4.5, 0, 34.5),
      workVia: [V3(-6.4, 0, 17.6), V3(-5.6, 0, 32.4)],
      climb: V3(-5.2, 4.95, 30.7),
      workPts: [
        [V3(-5.2, 4.95, 30.7), V3(-4.2, 5.5, 29.5), V3(-2.8, WS.ridge + 0.55, 26)],
        [V3(-5.2, 4.95, 30.7), V3(-1.0, 6.4, 28.4), V3(2.8, WS.ridge + 0.55, 26)],
      ],
      facePt: V3(0, WS.ridge + 0.4, 26),
      onBuild() {
        this.parts = [];
        const cap = box(14.4, 0.3, 0.6, M.roofSnow, 0, WS.ridge + 0.2, 26);
        cap.visible = false;
        S.add(cap);
        this.parts.push(cap);
      },
    });

    E({
      id: 'chimney', phase: 4, cost: { stone: 2, iron: 1 }, workers: 3, workKind: 'hammer', workDur: 14, weight: 10,
      prereq: () => els.find((e) => e.id === 'roofN').done,
      hoist: true,
      hoistBase: V3(4.4, 0, 33.6),
      hoistTop: V3(-2.6, 6.6, 29.6),
      staging: V3(4.4, 0, 33.4),
      workVia: [V3(-6.4, 0, 17.6), V3(-5.6, 0, 32.4)],
      climb: V3(-5.2, 4.95, 30.7),
      workPts: [
        [V3(-5.2, 4.95, 30.7), V3(-4.6, 5.35, 29.4), V3(-4.2, 6.1, 28.5)],
        [V3(-5.2, 4.95, 30.7), V3(-2.4, 6.3, 28.6), V3(-2.8, 6.1, 28.5)],
      ],
      facePt: V3(-3.5, 6.4, 28.5),
      onBuild() {
        this.parts = [];
        for (let r = 0; r < 4; r++) {
          const c = box(0.98, 0.62, 0.98, M.stone, -3.5, 5.45 + r * 0.62 + 0.31, 28.5);
          c.visible = false;
          S.add(c);
          this.parts.push(c);
        }
        const cap = box(1.2, 0.16, 1.2, M.stoneDark, -3.5, 8.05, 28.5);
        cap.visible = false;
        S.add(cap);
        this.parts.push(cap);
        const band = box(1.04, 0.1, 1.04, M.ironDark, -3.5, 7.6, 28.5);
        band.visible = false;
        S.add(band);
        this.parts.push(band);
      },
    });

    const floorZones = [
      { z0: 21.7, z1: 26.4, cost: 4 },
      { z0: 26.4, z1: 29.8, cost: 4 },
      { z0: 29.8, z1: 30.6, cost: 2 },
    ];
    floorZones.forEach((fz, i) => {
      E({
        id: 'floor' + i, phase: 5, cost: { plank: fz.cost }, workers: 3, workKind: 'hammer', workDur: 20, weight: 14,
        prereq: () => els.find((e) => e.id === 'porchPlatform').done,
        staging: V3(1.5, 0.05, 25.5),
        via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN, V3(0, 0.1, 23)],
        workPts: [V3(-4.5, 0.05, (fz.z0 + fz.z1) / 2), V3(0, 0.05, fz.z0 + 0.4), V3(4.5, 0.05, (fz.z0 + fz.z1) / 2)],
        facePt: V3(0, 0.4, (fz.z0 + fz.z1) / 2),
        workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN, V3(0, 0.05, 23)],
        onBuild() {
          this.parts = [];
          for (let z = fz.z0; z < fz.z1; z += 0.34) {
            const inHole = z >= 26.5 && z <= 29.85;
            const spans = inHole ? [[-6.6, 3.0]] : [[-6.6, 6.6]];
            spans.forEach(([xa, xb]) => {
              const p = box(xb - xa, 0.1, 0.31, M.plankFloor, (xa + xb) / 2, 0.3, z);
              p.visible = false;
              S.add(p);
              this.parts.push(p);
              walk(p);
            });
          }
        },
      });
    });

    E({
      id: 'stairs', phase: 5, cost: { log: 1, plank: 2 }, workers: 3, workKind: 'hammer', workDur: 20, weight: 14,
      prereq: () => els.find((e) => e.id === 'floor1').done && els.find((e) => e.id === 'floor2').done,
      staging: V3(1.5, WS.floor, 25.5),
      via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      workPts: [V3(3.7, WS.floor, 27.2), V3(5.0, WS.floor, 26.9), V3(6.1, WS.floor, 26.9)],
      facePt: V3(5.0, WS.floor - 0.6, 28.2),
      workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN, V3(2, WS.floor, 24)],
      onBuild() {
        this.parts = [];
        for (let s = 0; s < 16; s++) {
          const st = box(3.1, 0.21, 0.22, M.plankFloor, 3.15 + 0.216 + s * 0.216, WS.floor - 0.105 - s * 0.21, 28.2);
          st.visible = false;
          S.add(st);
          this.parts.push(st);
          walk(st);
        }
        const rail = box(0.06, 0.06, 3.9, M.timberDark, 3.05, WS.floor + 0.55, 28.2);
        rail.rotation.z = Math.atan2(3.3, 3.46);
        rail.visible = false;
        S.add(rail);
        this.parts.push(rail);
        for (let p = 0; p < 3; p++) {
          const post = box(0.06, 0.85, 0.06, M.timberDark, 3.05, WS.floor - 0.1 - p * 1.32, 27.1 + p * 1.3);
          post.visible = false;
          S.add(post);
          this.parts.push(post);
        }
      },
    });

    [[-2.6], [0], [2.6]].forEach(([bx], i) => {
      E({
        id: 'bench' + i, phase: 5, cost: { plank: 2, iron: 1 }, workers: 2, workKind: 'hammer', workDur: 13, weight: 9,
        prereq: () => els.find((e) => e.id === 'floor0').done,
        staging: V3(1.5, WS.floor, 25.5),
        via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
        workPts: [V3(bx, WS.floor, 23.3), V3(bx, WS.floor, 22.4)],
        facePt: V3(bx, WS.floor + 0.9, 23.9),
        workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
        onBuild() {
          this.parts = [];
          const b = makeWorkbench(2.0);
          b.position.set(bx, WS.floor, 23.9);
          b.visible = false;
          S.add(b);
          this.parts.push(b);
        },
        onDone() { col(V3(bx, WS.floor + 0.45, 23.9), 2.0, 0.9, 0.75); },
      });
    });
    self.benchPts = [V3(-2.6, WS.floor, 23.3), V3(0, WS.floor, 23.3), V3(2.6, WS.floor, 23.3)];
    self.benchFace = [V3(-2.6, WS.floor + 0.85, 23.9), V3(0, WS.floor + 0.85, 23.9), V3(2.6, WS.floor + 0.85, 23.9)];

    E({
      id: 'forge', phase: 5, cost: { stone: 2, iron: 2, coal: 1 }, workers: 3, workKind: 'hammer', workDur: 22, weight: 16,
      prereq: () => els.find((e) => e.id === 'floor0').done,
      staging: V3(1.5, WS.floor, 25.5),
      via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      workPts: [V3(-4.4, WS.floor, 26.2), V3(-4.4, WS.floor, 28.8), V3(-3.4, WS.floor, 27.5)],
      facePt: V3(-5.1, WS.floor + 0.9, 27.5),
      workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      onBuild() {
        this.parts = [];
        const f = makeForge();
        f.position.set(-5.2, WS.floor, 27.5);
        f.rotation.y = Math.PI / 2;
        f.visible = false;
        S.add(f);
        this.parts.push(f);
      },
      onDone() {
        col(V3(-5.2, WS.floor + 0.7, 27.5), 1.5, 1.5, 1.6);
        self.forgeOn = true;
        if (!self.forgeLight) {
          self.forgeLight = new THREE.PointLight('#ff9a4a', 0, 8, 2);
          self.forgeLight.position.set(-5.2, WS.floor + 1.1, 27.5);
          S.add(self.forgeLight);
        }
      },
    });

    E({
      id: 'shelves', phase: 5, cost: { plank: 3, log: 1 }, workers: 2, workKind: 'hammer', workDur: 18, weight: 12,
      prereq: () => els.find((e) => e.id === 'floor2').done,
      staging: V3(1.5, WS.floor, 25.5),
      via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      workPts: [V3(-4.5, WS.floor, 29.6), V3(1.8, WS.floor, 29.6)],
      facePt: V3(-1.5, WS.floor + 1, 30.2),
      workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      onBuild() {
        this.parts = [];
        [-5.4, -2.8, -0.2, 2.4].forEach((sx) => {
          const sh = makeShelfUnit(1.9, 2.0);
          sh.position.set(sx, WS.floor, 30.25);
          sh.rotation.y = Math.PI;
          sh.visible = false;
          S.add(sh);
          this.parts.push(sh);
        });
      },
      onDone() { [-5.4, -2.8, -0.2, 2.4].forEach((sx) => col(V3(sx, WS.floor + 1, 30.25), 1.9, 2.0, 0.45)); },
    });

    E({
      id: 'interiorLanterns', phase: 5, cost: { lantern: 4 }, workers: 2, workKind: 'hang', workDur: 24, weight: 10,
      prereq: () => els.find((e) => e.id === 'floor0').done,
      staging: V3(1.5, WS.floor, 25.5),
      via: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      workPts: [V3(-5.5, WS.floor, 22.2), V3(5.5, WS.floor, 22.2)],
      facePt: V3(-5.5, 2.8, 21.4),
      workVia: [PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN],
      onBuild() {
        this.parts = [];
        const spots = [[-5.5, 21.4], [5.5, 21.4], [-5.5, 30.6], [5.5, 30.6], [0, 30.6], [0, 21.4]];
        spots.forEach(([lx, lz]) => {
          const l = makeLantern();
          l.position.set(lx, 2.9, lz + (lz < 26 ? 0.2 : -0.2));
          l.visible = false;
          S.add(l);
          this.parts.push(l);
          self.sconces.push(l);
        });
        if (!self.interiorLights) {
          self.interiorLights = [];
          [[-3, 25.5], [3, 26.5]].forEach(([lx, lz]) => {
            const pl = new THREE.PointLight('#ffbe6e', 0, 9, 1.8);
            pl.position.set(lx, 3.1, lz);
            S.add(pl);
            self.interiorLights.push(pl);
          });
        }
      },
    });

    E({
      id: 'banner', phase: 5, cost: { plank: 1 }, workers: 1, workKind: 'hang', workDur: 6, weight: 4,
      prereq: () => els.find((e) => e.id === 'wallS1').done,
      staging: V3(2.5, 0.35, 18.9),
      workPts: [V3(0, 0.35, 19.6)],
      facePt: V3(0, 3.6, 21),
      onBuild() {
        this.parts = [];
        const b = makeBanner('NICE LIST ONLY', 3.2);
        b.position.set(0, 3.6, 20.8);
        b.visible = false;
        S.add(b);
        this.parts.push(b);
      },
    });

    this.planUnderground(E, els);
    this.planFinale(E, els);
  }

  planUnderground(E, els) {
    const S = this.scene;
    const self = this;
    const col = (c, w, h, d) => this.addCollider(c, w, h, d);
    const walk = (m) => this.addWalkable(m);

    E({
      id: 'rampShed', phase: 6, cost: { log: 2, plank: 2 }, workers: 3, workKind: 'hammer', workDur: 18, weight: 14,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(13.0, 0, 18.5), V3(17.0, 0, 18.5), V3(18.6, 0, 20.5)],
      facePt: V3(15.5, 1.6, 19.5),
      onBuild() {
        this.parts = [];
        const posts = [[11.4, 18.8], [11.4, 20.2], [18.6, 18.8], [18.6, 20.2]];
        posts.forEach(([x, z]) => {
          const p = box(0.16, 2.6, 0.16, M.timberDark, x, 1.3, z);
          p.visible = false;
          S.add(p);
          this.parts.push(p);
        });
        const roof1 = box(7.6, 0.07, 1.9, M.plank, 15.0, 2.85, 19.5);
        roof1.rotation.z = 0.32;
        roof1.visible = false;
        S.add(roof1);
        this.parts.push(roof1);
        const roof2 = box(7.6, 0.07, 1.9, M.plank, 15.0, 2.25, 19.5);
        roof2.rotation.z = 0.32;
        roof2.visible = false;
        S.add(roof2);
        this.parts.push(roof2);
        const cap = box(7.8, 0.1, 2.1, M.roofSnow, 15.0, 2.75, 19.5);
        cap.rotation.z = 0.32;
        cap.visible = false;
        S.add(cap);
        this.parts.push(cap);
      },
    });

    E({
      id: 'rampFloor', phase: 6, cost: { stone: 2 }, workers: 2, workKind: 'hammer', workDur: 14, weight: 10,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(13.0, -1.2, 19.5), V3(16.5, -0.7, 19.5)],
      facePt: V3(14.0, -0.4, 19.5),
      underground: true,
      onBuild() {
        this.parts = [];
        for (let r = 0; r < 6; r++) {
          const t0 = RAMP.xBot + (RAMP.xTop - RAMP.xBot) * (r / 6);
          const t1 = RAMP.xBot + (RAMP.xTop - RAMP.xBot) * ((r + 1) / 6);
          const y0 = RAMP.yBot * (1 - (t0 - RAMP.xBot) / (RAMP.xTop - RAMP.xBot));
          const y1 = RAMP.yBot * (1 - (t1 - RAMP.xBot) / (RAMP.xTop - RAMP.xBot));
          const fl = box(t1 - t0, 0.12, 1.6, M.stoneFloor, (t0 + t1) / 2, (y0 + y1) / 2 - 0.06, 19.5);
          fl.rotation.z = Math.atan2(y1 - y0, t1 - t0);
          fl.visible = false;
          S.add(fl);
          this.parts.push(fl);
          walk(fl);
        }
        [-1, 1].forEach((sgn) => {
          const w = box(7.4, 1.5, 0.1, M.plank, 14.4, -1.4, 19.5 + sgn * 0.78);
          w.rotation.z = 0.34;
          w.visible = false;
          S.add(w);
          this.parts.push(w);
        });
      },
    });

    E({
      id: 'portal', phase: 6, weight: 9, cost: { log: 1 }, workers: 2, workKind: 'hammer', workDur: 10,
      prereq: () => els.find((e) => e.id === 'rampFloor').done,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(11.1, -2.55, 18.9), V3(11.1, -2.55, 20.1)],
      facePt: V3(10.8, -1.6, 19.5),
      underground: true,
      onBuild() {
        this.parts = [];
        const g = new THREE.Group();
        g.add(box(0.2, 2.5, 0.2, M.timberDark, -1.05, 1.25, 0));
        g.add(box(0.2, 2.5, 0.2, M.timberDark, 1.05, 1.25, 0));
        g.add(box(2.4, 0.24, 0.24, M.timberDark, 0, 2.55, 0));
        g.add(box(0.14, 0.14, 2.3, M.timber, 0, 2.78, 0));
        g.position.set(10.85, -3.0, 19.5);
        g.rotation.y = Math.PI / 2;
        g.visible = false;
        S.add(g);
        this.parts.push(g);
      },
    });

    this.tunnelSegs = [];
    const RAMP_OUT = [V3(11.9, -2.35, 19.5), V3(13.4, -1.75, 19.5), V3(17.8, -0.18, 19.5), V3(19.0, 0, 19.5), V3(19.5, 0, 22.6)];
    const BASE_TO_PORTAL = [V3(4.5, TUN_FLOOR, 28.2), V3(6.8, TUN_FLOOR, 27.5), V3(6.8, TUN_FLOOR, 24.5), V3(8.2, TUN_FLOOR, 20.8), V3(10.8, TUN_FLOOR, 19.5)];
    const segmentPolyline = (pts, segLen) => {
      const out = [pts[0].clone()];
      let carry = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = a.distanceTo(b);
        let d = 0;
        while (true) {
          const need = segLen - carry;
          if (d + need < len) {
            d += need;
            out.push(a.clone().lerp(b, d / len));
            carry = 0;
          } else {
            carry += len - d;
            break;
          }
        }
      }
      if (out[out.length - 1].distanceTo(pts[pts.length - 1]) < 0.9 && out.length > 1) out.pop();
      out.push(pts[pts.length - 1].clone());
      return out;
    };
    const addTunnelRun = (pts, idBase, opts = {}) => {
      const SEGLEN = opts.segLen || 2.55;
      const segPts = segmentPolyline(pts, SEGLEN);
      const runBack = opts.backRoute || [];
      for (let i = 0; i < segPts.length - 1; i++) {
        const a = segPts[i], b = segPts[i + 1];
        const mid = a.clone().lerp(b, 0.5);
        const dir = b.clone().sub(a).normalize();
        const yaw = Math.atan2(dir.x, dir.z);
        const len = a.distanceTo(b);
        const id = idBase + i;
        this.tunnelSegs.push({ id, a, b, mid, dir });
        const back = [];
        for (let k = i; k >= 0; k--) back.push(segPts[k].clone());
        const barrowRoute = [...back, ...runBack, ...RAMP_OUT];
        E({
          id, phase: 6, cost: { stone: 1, log: 1 }, workers: 3, workKind: 'dig', workDur: 22, weight: 20,
          staging: V3(14.5, 0, 22.5),
          workPts: [
            V3(mid.x - dir.x * 0.85, mid.y, mid.z - dir.z * 0.85 + Math.cos(yaw) * 0.55),
            V3(mid.x - dir.x * 0.85, mid.y, mid.z - dir.z * 0.85 - Math.cos(yaw) * 0.55),
            V3(mid.x - dir.x * 1.7, mid.y, mid.z - dir.z * 1.7),
          ],
          facePt: V3(b.x, b.y + 0.9, b.z),
          underground: true, barrow: true, barrowRoute,
          onBuild() {
            this.parts = [];
            const carve = new THREE.Group();
            const alongX = Math.abs(dir.x) > Math.abs(dir.z);
            const fw = alongX ? box(len + 0.25, 0.1, 2.1, M.dirt, 0, -0.05, 0) : box(2.1, 0.1, len + 0.25, M.dirt, 0, -0.05, 0);
            const wl = alongX ? box(len + 0.25, 2.4, 0.35, M.dirt, 0, 1.1, -1.12) : box(0.35, 2.4, len + 0.25, M.dirt, -1.12, 1.1, 0);
            const wr = alongX ? box(len + 0.25, 2.4, 0.35, M.dirt, 0, 1.1, 1.12) : box(0.35, 2.4, len + 0.25, M.dirt, 1.12, 1.1, 0);
            const cl = alongX ? box(len + 0.25, 0.4, 2.4, M.dirt, 0, 2.45, 0) : box(2.4, 0.4, len + 0.25, M.dirt, 0, 2.45, 0);
            carve.add(fw, wl, wr, cl);
            carve.position.copy(mid);
            carve.rotation.y = yaw + (alongX ? Math.PI / 2 : 0);
            carve.visible = false;
            S.add(carve);
            this.parts.push(carve);
            const line = new THREE.Group();
            const fl = alongX ? box(len, 0.12, 1.9, M.stoneFloor, 0, 0.06, 0) : box(1.9, 0.12, len, M.stoneFloor, 0, 0.06, 0);
            const pl = box(0.15, 2.2, 0.15, M.timberDark, alongX ? -len / 2 + 0.08 : 0, 1.16, alongX ? 0 : -len / 2 + 0.08);
            const pr = box(0.15, 2.2, 0.15, M.timberDark, alongX ? -len / 2 + 0.08 : 0, 1.16, alongX ? 0 : len / 2 - 0.08);
            const lint = alongX ? box(0.16, 0.22, 2.06, M.timberDark, -len / 2 + 0.08, 2.37, 0) : box(2.06, 0.22, 0.16, M.timberDark, 0, 2.37, -len / 2 + 0.08);
            const sp1 = alongX ? box(len, 1.2, 0.08, M.plank, 0, 0.72, -0.95) : box(0.08, 1.2, len, M.plank, -0.95, 0.72, 0);
            const sp2 = alongX ? box(len, 1.2, 0.08, M.plank, 0, 0.72, 0.95) : box(0.08, 1.2, len, M.plank, 0.95, 0.72, 0);
            const cp = alongX ? box(len, 0.09, 2.0, M.plank, 0, 2.46, 0) : box(2.0, 0.09, len, M.plank, 0, 2.46, 0);
            line.add(fl, pl, pr, lint, sp1, sp2, cp);
            line.position.copy(mid);
            line.rotation.y = yaw + (alongX ? Math.PI / 2 : 0);
            line.visible = false;
            S.add(line);
            this.lineParts = [fl, pl, pr, lint, sp1, sp2, cp];
            walk(fl);
            const nrm = V3(Math.cos(yaw), 0, -Math.sin(yaw));
            if (alongX) {
              col(V3(mid.x, mid.y + 1.2, mid.z + 1.18), len + 0.2, 2.4, 0.4);
              col(V3(mid.x, mid.y + 1.2, mid.z - 1.18), len + 0.2, 2.4, 0.4);
            } else {
              col(V3(mid.x + 1.18, mid.y + 1.2, mid.z), 0.4, 2.4, len + 0.2);
              col(V3(mid.x - 1.18, mid.y + 1.2, mid.z), 0.4, 2.4, len + 0.2);
            }
            if (i % 2 === 0) {
              const lamp = makeLantern();
              lamp.position.set(mid.x - dir.x * len * 0.35, mid.y + 1.6, mid.z - dir.z * len * 0.35);
              lamp.scale.set(0.75, 0.75, 0.75);
              lamp.visible = false;
              S.add(lamp);
              this.lampPart = lamp;
              self.sconces.push(lamp);
              if (i % 4 === 0) {
                const pl2 = new THREE.PointLight('#ffc477', 0, 6, 2);
                pl2.position.copy(lamp.position);
                S.add(pl2);
                if (!self.tunnelLights) self.tunnelLights = [];
                self.tunnelLights.push(pl2);
              }
            }
            if (opts.arrowAt === i) {
              const arr = makeSignTexture([{ text: 'VAULT →', size: 40 }], 256, 96, '#274a66', '#bfe8ff');
              const am = sh(new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.43), new THREE.MeshStandardMaterial({ map: arr, roughness: 0.8 })));
              am.material.userData.cat = 'underground';
              am.position.set(mid.x + nrm.x * 0.98, mid.y + 1.5, mid.z + nrm.z * 0.98);
              am.rotation.y = yaw + (alongX ? Math.PI / 2 : 0) + Math.PI / 2;
              am.visible = false;
              S.add(am);
              this.lampPart2 = am;
            }
          },
          onDone() {
            if (this.lineParts) this.lineParts.forEach((p) => (p.visible = true));
            if (this.lampPart) this.lampPart.visible = true;
            if (this.lampPart2) this.lampPart2.visible = true;
          },
        });
      }
    };
    addTunnelRun(MAIN_TUN, 'tunA', { arrowAt: 1 });
    E({
      id: 'basementCarve', phase: 6, cost: {}, workers: 4, workKind: 'dig', workDur: 30, weight: 20,
      prereq: () => els.find((e) => e.id === 'tunA3').done,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(-4, TUN_FLOOR, 23), V3(4, TUN_FLOOR, 23), V3(-3, TUN_FLOOR, 29.4), V3(4, TUN_FLOOR, 29.4)],
      facePt: V3(-2, TUN_FLOOR + 1, 26),
      underground: true, barrow: true,
      barrowRoute: [V3(2.4, TUN_FLOOR, 29.6), V3(3.4, TUN_FLOOR, 28.6), V3(4.5, TUN_FLOOR, 28.2), V3(6.8, TUN_FLOOR, 27.5), V3(6.8, TUN_FLOOR, 24.5), V3(8.2, TUN_FLOOR, 20.8), V3(10.8, TUN_FLOOR, 19.5)],
      onBuild() {
        this.parts = [];
        const room = box(12.6, 3.4, 8.4, M.dirt, 0, TUN_FLOOR + 1.55, 26);
        room.visible = false;
        S.add(room);
        this.parts.push(room);
      },
    });
    E({
      id: 'basementFloor', phase: 6, cost: { stone: 3 }, workers: 3, workKind: 'hammer', workDur: 18, weight: 14,
      prereq: () => els.find((e) => e.id === 'basementCarve').done,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(-3, TUN_FLOOR, 23.5), V3(2, TUN_FLOOR, 23.5), V3(-3, TUN_FLOOR, 29)],
      facePt: V3(-2, TUN_FLOOR + 0.3, 26),
      underground: true,
      onBuild() {
        this.parts = [];
        for (let r = 0; r < 3; r++) {
          const fl = box(12.4, 0.14, 2.7, M.stoneFloor, 0, TUN_FLOOR + 0.07, 22.2 + r * 2.7);
          fl.visible = false;
          S.add(fl);
          this.parts.push(fl);
          walk(fl);
        }
      },
    });
    E({
      id: 'basementWalls', phase: 6, cost: { stone: 3, log: 1 }, workers: 3, workKind: 'hammer', workDur: 22, weight: 16,
      prereq: () => els.find((e) => e.id === 'basementFloor').done,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(-5.5, TUN_FLOOR, 24), V3(5.5, TUN_FLOOR, 29.5), V3(-5.5, TUN_FLOOR, 29.5)],
      facePt: V3(0, TUN_FLOOR + 1.4, 26),
      underground: true,
      onBuild() {
        this.parts = [];
        const add = (w, h, d, x, y, z) => {
          const m = box(w, h, d, M.stone, x, y, z);
          m.visible = false;
          S.add(m);
          this.parts.push(m);
          return m;
        };
        add(13, 3.4, 0.35, 0, TUN_FLOOR + 1.7, 21.9);
        add(13, 3.4, 0.35, 0, TUN_FLOOR + 1.7, 30.1);
        add(0.35, 3.4, 8, -6.3, TUN_FLOOR + 1.7, 26);
        add(0.35, 1.0, 8, 6.3, TUN_FLOOR + 2.9, 26);
        add(0.35, 2.4, 1.4, 6.3, TUN_FLOOR + 0.8, 22.8);
        add(0.35, 2.4, 1.9, 6.3, TUN_FLOOR + 0.8, 31.55 - 3.6);
      },
      onDone() {
        col(V3(0, TUN_FLOOR + 1.7, 21.9), 13, 3.4, 0.5);
        col(V3(0, TUN_FLOOR + 1.7, 30.1), 13, 3.4, 0.5);
        col(V3(-6.3, TUN_FLOOR + 1.7, 26), 0.5, 3.4, 8);
        col(V3(6.3, TUN_FLOOR + 1.0, 22.8), 0.5, 2.4, 1.5);
        col(V3(6.3, TUN_FLOOR + 1.0, 27.95), 0.5, 2.4, 1.8);
      },
    });
    addTunnelRun(VTUN, 'tunV', { segLen: 2.45, backRoute: [V3(1.5, -3.0, 29.4), V3(3.4, -3.0, 28.6), V3(4.5, TUN_FLOOR, 28.2), V3(6.8, TUN_FLOOR, 27.5), V3(6.8, TUN_FLOOR, 24.5), V3(8.2, TUN_FLOOR, 20.8), V3(10.8, TUN_FLOOR, 19.5)] });
    addTunnelRun(WTUN, 'tunW', { segLen: 2.4, arrowAt: 2, backRoute: [V3(1.8, -3.4, 31.2), V3(2.2, TUN_FLOOR, 30.4), V3(1.5, -3.0, 29.4), V3(3.4, -3.0, 28.6), V3(4.5, TUN_FLOOR, 28.2), V3(6.8, TUN_FLOOR, 27.5), V3(6.8, TUN_FLOOR, 24.5), V3(8.2, TUN_FLOOR, 20.8), V3(10.8, TUN_FLOOR, 19.5)] });

    const vaultBuild = (V, tag, entryW) => {
      E({
        id: tag + 'carve', phase: 6, cost: {}, workers: 3, workKind: 'dig', workDur: 26, weight: 18,
        prereq: () => els.find((e) => e.id === (tag === 'VA' ? 'tunV1' : 'tunW2')).done,
        staging: V3(14.5, 0, 22.5),
        workPts: [V.c.clone().add(V3(-1.5, 0, -1)), V.c.clone().add(V3(1.5, 0, -1)), V.c.clone().add(V3(0, 0, -2))],
        facePt: V.c.clone().add(V3(0, 0.5, -1.5)),
        underground: true, barrow: true,
        barrowRoute: [
          V3(V.c.x, V.c.y, V.c.z - V.len / 2 - 0.6),
          V3(0.4, VAULT_FLOOR, 33.0), V3(1.5, -3.6, 31.6), V3(2.2, TUN_FLOOR, 30.4), V3(1.5, -3.0, 29.4), V3(3.4, -3.0, 28.6),
          V3(4.5, TUN_FLOOR, 28.2), V3(6.8, TUN_FLOOR, 27.5), V3(6.8, TUN_FLOOR, 24.5), V3(8.2, TUN_FLOOR, 20.8), V3(10.8, TUN_FLOOR, 19.5),
        ],
        onBuild() {
          this.parts = [];
          const room = box(V.r * 2 + 0.9, 4.2, V.len + 0.9, M.dirt, V.c.x, V.c.y + 1.6, V.c.z);
          room.visible = false;
          S.add(room);
          this.parts.push(room);
        },
      });
      E({
        id: tag + 'floor', phase: 6, cost: { stone: 2 }, workers: 2, workKind: 'hammer', workDur: 14, weight: 10,
        prereq: () => els.find((e) => e.id === tag + 'carve').done,
        staging: V3(14.5, 0, 22.5),
        workPts: [V.c.clone().add(V3(-1, 0, -1.5)), V.c.clone().add(V3(1, 0, -1.5))],
        facePt: V.c.clone().add(V3(0, 0.3, 0)),
        underground: true,
        onBuild() {
          this.parts = [];
          const fl = box(V.r * 2, 0.14, V.len, M.stoneFloor, V.c.x, V.c.y + 0.07, V.c.z);
          fl.visible = false;
          S.add(fl);
          this.parts.push(fl);
          walk(fl);
        },
      });
      E({
        id: tag + 'rings1', phase: 6, cost: { stone: 2, log: 1 }, workers: 3, workKind: 'hammer', workDur: 20, weight: 15,
        prereq: () => els.find((e) => e.id === tag + 'floor').done,
        staging: V3(14.5, 0, 22.5),
        workPts: [
          V.c.clone().add(V3(-V.r + 0.4, 0, -V.len / 2 + 0.8)),
          V.c.clone().add(V3(V.r - 0.4, 0, -V.len / 2 + 0.8)),
          V.c.clone().add(V3(-V.r + 0.4, 0, V.len / 2 - 0.8)),
        ],
        facePt: V.c.clone().add(V3(0, 2.2, 0)),
        underground: true,
        onBuild() {
          this.parts = [];
          const ringGeo = new THREE.CylinderGeometry(V.r + 0.12, V.r + 0.12, 0.6, 14, 1, true, 0, Math.PI);
          for (let r = 0; r < 4; r++) {
            const m = sh(new THREE.Mesh(ringGeo, M.stone));
            m.material = M.stone.clone();
            m.material.side = THREE.DoubleSide;
            m.rotation.x = -Math.PI / 2;
            m.rotation.z = 0;
            m.position.set(V.c.x, V.c.y + 2.6 - V.r + 0.0, V.c.z - V.len / 2 + 0.5 + r * 0.72);
            m.visible = false;
            S.add(m);
            this.parts.push(m);
          }
          [[-1], [1]].forEach(([sgn]) => {
            const w = box(0.28, 1.4, V.len, M.stone, V.c.x + sgn * (V.r + 0.05), V.c.y + 0.7 + (2.6 - V.r) - 0.7 + 0.7, V.c.z);
            w.visible = false;
            S.add(w);
            this.parts.push(w);
          });
        },
      });
      E({
        id: tag + 'rings2', phase: 6, cost: { stone: 2, log: 1 }, workers: 3, workKind: 'hammer', workDur: 20, weight: 15,
        prereq: () => els.find((e) => e.id === tag + 'rings1').done,
        staging: V3(14.5, 0, 22.5),
        workPts: [
          V.c.clone().add(V3(-V.r + 0.4, 0, 0.4)),
          V.c.clone().add(V3(V.r - 0.4, 0, 0.4)),
          V.c.clone().add(V3(0, 0, -1.8)),
        ],
        facePt: V.c.clone().add(V3(0, 2.2, 0)),
        underground: true,
        onBuild() {
          this.parts = [];
          const ringGeo = new THREE.CylinderGeometry(V.r + 0.12, V.r + 0.12, 0.6, 14, 1, true, 0, Math.PI);
          for (let r = 0; r < 4; r++) {
            const m = sh(new THREE.Mesh(ringGeo, M.stone.clone()));
            m.material.side = THREE.DoubleSide;
            m.rotation.x = -Math.PI / 2;
            m.position.set(V.c.x, V.c.y + 2.6 - V.r, V.c.z - V.len / 2 + 0.5 + (r + 4) * 0.72);
            m.visible = false;
            S.add(m);
            this.parts.push(m);
          }
          const capGeo = new THREE.CircleGeometry(V.r + 0.12, 14, 0, Math.PI);
          const capN = sh(new THREE.Mesh(capGeo, M.stone.clone()));
          capN.material.side = THREE.DoubleSide;
          capN.rotation.x = -Math.PI / 2;
          capN.position.set(V.c.x, V.c.y + 2.6 - V.r, V.c.z + V.len / 2 - 0.02);
          capN.visible = false;
          S.add(capN);
          this.parts.push(capN);
          const capS1 = box(V.r * 2 - entryW, 2.5, 0.35, M.stone, V.c.x - (entryW / 2 + (V.r - entryW / 2) / 2), V.c.y + 1.25, V.c.z - V.len / 2);
          const capS2 = box(V.r * 2 - entryW, 2.5, 0.35, M.stone, V.c.x + (entryW / 2 + (V.r - entryW / 2) / 2), V.c.y + 1.25, V.c.z - V.len / 2);
          capS1.visible = capS2.visible = false;
          S.add(capS1, capS2);
          this.parts.push(capS1, capS2);
          const head = box(entryW + 0.2, 1.0, 0.35, M.stone, V.c.x, V.c.y + 2.0, V.c.z - V.len / 2);
          head.visible = false;
          S.add(head);
          this.parts.push(head);
        },
        onDone() {
          col(V3(V.c.x - (entryW + V.r) / 2 - 0.15, V.c.y + 1.2, V.c.z - V.len / 2), 1.6, 2.4, 0.4);
          col(V3(V.c.x + (entryW + V.r) / 2 + 0.15, V.c.y + 1.2, V.c.z - V.len / 2), 1.6, 2.4, 0.4);
        },
      });
      E({
        id: tag + 'fit', phase: 6, cost: { plank: 2, lantern: 1 }, workers: 2, workKind: 'hammer', workDur: 18, weight: 12,
        prereq: () => els.find((e) => e.id === tag + 'rings2').done,
        staging: V3(14.5, 0, 22.5),
        workPts: [V.c.clone().add(V3(-1, 0, -0.5)), V.c.clone().add(V3(1, 0, -0.5))],
        facePt: V.c.clone().add(V3(0, 1.2, 0)),
        underground: true,
        onBuild() {
          this.parts = [];
          [-1, 1].forEach((sgn) => {
            const sh = makeShelfUnit(2.4, 1.8);
            sh.position.set(V.c.x + sgn * (V.r - 0.35), V.c.y, V.c.z + 0.3);
            sh.rotation.y = sgn * Math.PI / 2;
            sh.visible = false;
            S.add(sh);
            this.parts.push(sh);
            const slots = [];
            for (let lv = 0; lv < 3; lv++)
              for (let sl = 0; sl < 4; sl++)
                slots.push(V3(V.c.x + sgn * (V.r - 0.55), V.c.y + 0.38 + lv * 0.55, V.c.z + 0.3 + (sl - 1.5) * 0.55));
            if (!self.vaultSlots) self.vaultSlots = { A: [], B: [] };
            self.vaultSlots[tag === 'VA' ? 'A' : 'B'].push(...slots);
            const lamp = makeLantern();
            lamp.position.set(V.c.x + sgn * (V.r - 0.28), V.c.y + 1.5, V.c.z - V.len / 2 + 0.45);
            lamp.scale.set(0.75, 0.75, 0.75);
            lamp.visible = false;
            S.add(lamp);
            this.parts.push(lamp);
            self.sconces.push(lamp);
          });
          if (!self.tunnelLights) self.tunnelLights = [];
          const pl = new THREE.PointLight('#ffc477', 0, 6, 2);
          pl.position.set(V.c.x, V.c.y + 1.6, V.c.z);
          S.add(pl);
          self.tunnelLights.push(pl);
        },
      });
    };
    vaultBuild(VAULT_A, 'VA', 1.9);
    vaultBuild(VAULT_B, 'VB', 1.9);

    E({
      id: 'vaultDoor', phase: 6, weight: 24, cost: { iron: 2 },
      prereq: () => els.find((e) => e.id === 'VAfit').done,
      piece: {
        team: 4, carryY: 1.25, speed: 0.55, installDur: 2.2,
        make: () => {
          const g = new THREE.Group();
          g.add(box(1.8, 2.25, 0.14, M.iron, 0, 1.125, 0));
          for (let r = 0; r < 5; r++) {
            g.add(sph(0.05, M.ironDark, -0.7 + (r % 2) * 1.4, 0.5 + Math.floor(r / 2) * 0.6, 0.1));
          }
          const wheel = sh(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 14), M.gold));
          wheel.position.set(0.6, 1.1, 0.14);
          g.add(wheel);
          g.add(box(1.9, 0.14, 0.2, M.gold, 0, 2.3, 0));
          return g;
        },
        spawn: V3(-6.4, 0.1, 13.4), spawnYaw: Math.PI / 2,
        path: [
          V3(-6.4, 0.8, 14.2), V3(4, 0, 16.8), V3(13, -1.6, 19.2), V3(10.9, -2.4, 19.5),
          V3(9.2, TUN_FLOOR, 19.9), V3(7.4, TUN_FLOOR, 20.6), V3(6.8, TUN_FLOOR, 24.5), V3(6.8, TUN_FLOOR, 27.5),
          V3(4.5, TUN_FLOOR, 28.5), V3(2.4, TUN_FLOOR + 0.1, 29.6), V3(1.5, -3.6, 31.6), V3(0.4, VAULT_FLOOR, 33.0), V3(0, VAULT_FLOOR + 1.25, 33.45),
        ],
        final: V3(0, VAULT_FLOOR + 0.03, 33.42),
        finalQuat: () => new THREE.Quaternion(),
        grips: [
          { a: -0.55, s: 0.62, lL: [0.5, 0.55, 0.09], lR: [0.25, 0.55, 0.09], stand: V3(-7.2, 0, 13.0) },
          { a: -0.55, s: -0.62, lL: [-0.25, 0.55, 0.09], lR: [-0.5, 0.55, 0.09], stand: V3(-5.6, 0, 13.0) },
          { a: 0.55, s: 0.62, lL: [0.5, -0.55, 0.09], lR: [0.25, -0.55, 0.09], stand: V3(-7.2, 0, 14.6) },
          { a: 0.55, s: -0.62, lL: [-0.25, -0.55, 0.09], lR: [-0.5, -0.55, 0.09], stand: V3(-5.6, 0, 14.6) },
        ],
        tapPt: V3(0, VAULT_FLOOR + 1.2, 33.42), tapY: VAULT_FLOOR,
        after: (mesh) => {
          const pivot = new THREE.Group();
          pivot.position.set(-0.9, VAULT_FLOOR + 0.03, 33.42);
          S.add(pivot);
          mesh.position.set(0.9, 0, 0);
          pivot.add(mesh);
          const st = { t: 1.7 };
          self.trackers.push((dt) => {
            st.t = Math.max(0, st.t - dt);
            pivot.rotation.y = st.t;
            return st.t <= 0;
          });
          self.doors.push({ pivot, side: -1, max: 1.75, cur: 0, pos: V3(0, VAULT_FLOOR + 1, 33.6) });
        },
      },
    });

    E({
      id: 'vaultSigns', phase: 6, cost: { plank: 1 }, workers: 2, workKind: 'hammer', workDur: 8, weight: 5,
      prereq: () => els.find((e) => e.id === 'rampShed').done,
      staging: V3(14.5, 0, 22.5),
      workPts: [V3(13.5, 0, 17.6), V3(1.5, 0, 33.4)],
      facePt: V3(13.5, 1.2, 17.6),
      onBuild() {
        this.parts = [];
        const s1 = makeSignpost('VAULT ACCESS', 1.5);
        s1.position.set(13.6, 0, 17.6);
        s1.rotation.y = 0.4;
        s1.visible = false;
        S.add(s1);
        this.parts.push(s1);
        const s2 = makeSignpost('TOY VAULT A', 1.4);
        s2.position.set(0.5, 0, 32.6);
        s2.rotation.y = 0.1;
        s2.visible = false;
        S.add(s2);
        this.parts.push(s2);
      },
    });
  }

  planFinale(E, els) {
    const S = this.scene;
    const self = this;
    E({
      id: 'stringLights', phase: 7, cost: { lantern: 2 }, workers: 2, workKind: 'hang', workDur: 16, weight: 8,
      staging: V3(2.5, 0, 18.5),
      workPts: [V3(-4.5, 0, 20.3), V3(4.5, 0, 20.3)],
      facePt: V3(0, 4.4, 21),
      onBuild() {
        this.parts = [];
        const wire = box(13.5, 0.03, 0.03, M.ironDark, 0, 4.42, 20.72);
        wire.visible = false;
        S.add(wire);
        this.parts.push(wire);
        for (let i = 0; i < 9; i++) {
          const l = makeLantern();
          l.scale.set(0.62, 0.62, 0.62);
          l.position.set(-6 + i * 1.5, 4.28, 20.72);
          l.visible = false;
          S.add(l);
          this.parts.push(l);
          self.sconces.push(l);
        }
        [-1, 1].forEach((sgn) => {
          for (let i = 0; i < 4; i++) {
            const t = (i + 0.5) / 4;
            const l = makeLantern();
            l.scale.set(0.6, 0.6, 0.6);
            l.position.set(sgn * 7.02, 4.82 + t * 2.1, 21.4 + t * 4.6);
            l.visible = false;
            S.add(l);
            this.parts.push(l);
            self.sconces.push(l);
          }
        });
      },
    });
    E({
      id: 'tree', phase: 7, weight: 12, cost: { log: 1 },
      piece: {
        team: 3, carryY: 1.15, speed: 0.55, installDur: 2.8,
        make: () => {
          const g = new THREE.Group();
          const trunk = cyl(0.14, 0.2, 1.6, M.trunk, 0, 0.8, 0, 7);
          g.add(trunk);
          [[1.5, 1.25, 2.2], [1.25, 1.05, 3.2], [0.95, 0.85, 4.05]].forEach(([r, rr, y]) => {
            const c = sh(new THREE.Mesh(new THREE.ConeGeometry(r, rr * 2, 9), M.treeGreen));
            c.position.y = y;
            g.add(c);
          });
          const cap = sh(new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.6, 9), M.roofSnow));
          cap.position.y = 4.35;
          g.add(cap);
          const starMat = M.gold.clone();
          starMat.userData.cat = 'prop';
          starMat.emissive = new THREE.Color('#ffd257');
          starMat.emissiveIntensity = 0.5;
          const star = sh(new THREE.Mesh(new THREE.OctahedronGeometry(0.22), starMat));
          star.position.y = 4.9;
          g.add(star);
          return g;
        },
        spawn: V3(-16, 0.4, 9.5), spawnYaw: 0,
        path: [V3(-16, 1.2, 10.5), V3(-10, 0, 13.5), V3(-1.5, 0, 15.8), V3(6.5, 0, 15.8), V3(6.5, 1.15, 15.8)],
        final: V3(6.5, 0, 15.8),
        finalQuat: () => new THREE.Quaternion(),
        grips: [
          { a: -1.1, s: 0.5, lL: [0.12, -0.9, 0], lR: [-0.12, -0.9, 0], stand: V3(-16.6, 0, 9.0) },
          { a: -1.1, s: -0.5, lL: [0.12, -0.9, 0], lR: [-0.12, -0.9, 0], stand: V3(-15.4, 0, 9.0) },
          { a: 1.1, s: 0, lL: [0.12, 0.9, 0], lR: [-0.12, 0.9, 0], stand: V3(-16, 0, 11.2) },
        ],
        tapPt: V3(6.5, 0.8, 15.8), tapY: 0,
      },
      onBuild() {
        this.parts = [];
        for (let i = 0; i < 8; i++) {
          const b = sh(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 7), new THREE.MeshStandardMaterial({ color: ['#d8434f', '#ffd75e', '#4fa3d8'][i % 3], roughness: 0.4 })));
          b.material.userData.cat = 'prop';
          b.material.emissive = new THREE.Color(['#d8434f', '#ffd75e', '#4fa3d8'][i % 3]);
          b.material.emissiveIntensity = 0.55;
          b.position.set(6.5 + Math.sin(i * 2.3) * 0.7, 1.6 + i * 0.42, 15.8 + Math.cos(i * 2.3) * 0.7);
          b.visible = false;
          S.add(b);
          this.parts.push(b);
        }
      },
    });

    E({
      id: 'toys', phase: 7, weight: 55, workDur: 1,
      custom: true,
      prereq: () => els.find((e) => e.id === 'VAfit').done && els.find((e) => e.id === 'VBfit').done && els.find((e) => e.id === 'vaultDoor').done,
      onBuild() {
        this.started = false;
      },
    });
    E({
      id: 'celebration', phase: 7, weight: 6,
      prereq: () => els.find((e) => e.id === 'toys').done && els.filter((e) => e.phase === 7 && !e.done && e.id !== 'celebration').length === 0,
      workDur: 1, custom: true,
      onBuild() { this.started = false; },
    });
  }


  ropeSeg(mesh, a, b) {
    const dir = b.clone().sub(a);
    const len = Math.max(0.05, dir.length());
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
    mesh.scale.set(1, len, 1);
  }

  *hoistTask(el) {
    const bld = this;
    const workers = yield* this.needElves(el.workers, el.id);
    el.workers = workers;
    const hauler = workers[0];
    const roofers = workers.slice(1);
    const trips = [];
    for (const [w, n] of Object.entries(el.cost || {})) for (let i = 0; i < n; i++) trips.push(w);
    const roofGen = (function* () {
      yield { par: roofers.map((r, i) => (function* () {
        if (el.workVia && el.workVia.length) yield { until: r.goTo(el.workVia, 1.3) };
        yield* bld.climbTo(r, el.climb);
        const leg = Array.isArray(el.workPts[i]) ? el.workPts[i] : [el.workPts[i]];
        yield { until: r.goTo(leg, 1.1) };
        el.state = 'work';
        yield { until: r.work(el.workKind, el.facePt, el.workDur, bld.toolFor(el.workKind)) };
      })()) };
    })();
    this.runners.push(new Runner(roofGen));
    const rope = cyl(0.02, 0.02, 1, M.rope, 0, 0, 0, 5);
    rope.visible = false;
    this.scene.add(rope);
    for (const t of trips) yield* this.fetchTrip(hauler, t, el);
    el.state = 'work';
    el.hoisted = 0;
    let guard = 0;
    while (el.hoisted < el.parts.length && guard++ < 300) {
      if (!el.pile.length) {
        if (roofers.every((r) => r.state === 'idle')) break;
        yield 0.35;
        continue;
      }
      const m = el.pile.shift();
      const start = m.position.clone();
      const end = el.hoistTop.clone();
      rope.visible = true;
      const t = { v: 0 };
      this.trackers.push((dt) => {
        t.v += dt / 2.3;
        const e = Math.min(1, t.v);
        m.position.lerpVectors(start, end, e);
        m.rotation.y += dt * 2;
        this.ropeSeg(rope, el.hoistBase.clone().add(V3(0, 0.25, 0)), m.position.clone().add(V3(0, 0.1, 0)));
        return e >= 1;
      });
      yield 2.3;
      this.scene.remove(m);
      el.parts[el.hoisted].visible = true;
      el.hoisted++;
    }
    rope.removeFromParent();
    yield { until: () => roofers.every((r) => r.state === 'idle') };
    this.finishElement(el);
    this.releaseElves(workers);
  }

  *barrowLoop(el, elf) {
    const barrow = makeWheelbarrow();
    this.scene.add(barrow);
    elf.setHatLamp(true);
    const trips = Math.max(2, Math.floor(el.workDur / 11));
    for (let t = 0; t < trips; t++) {
      const wp = el.workPts[el.workPts.length - 1];
      yield { until: elf.goTo([V3(wp.x + 0.6, wp.y, wp.z + 0.4)], 1.25) };
      yield { until: elf.work('shovel', el.facePt, 2.6, this.toolFor('shovel')) };
      elf.setTool(null);
      const dirtBlobs = [];
      for (let b = 0; b < 3; b++) {
        const db = sph(0.11, M.dirt, (Math.random() - 0.5) * 0.4, 0.42 + b * 0.07, (Math.random() - 0.5) * 0.25);
        barrow.add(db);
        dirtBlobs.push(db);
      }
      const route = [...el.barrowRoute, V3(SPOIL.x, 0, SPOIL.z - 1.2)];
      yield { until: elf.goTo(route, 1.15) };
      const done = { v: false };
      this.trackers.push(() => {
        if (done.v) return true;
        const dir = V3(Math.sin(elf.yaw), 0, Math.cos(elf.yaw));
        barrow.position.copy(elf.pos).addScaledVector(dir, 0.62);
        barrow.position.y = elf.pos.y;
        barrow.rotation.y = elf.yaw;
        const perp = V3(dir.z, 0, -dir.x);
        elf.gripWorld = {
          left: elf.pos.clone().addScaledVector(dir, 0.5).addScaledVector(perp, 0.16).add(V3(0, 0.3, 0)),
          right: elf.pos.clone().addScaledVector(dir, 0.5).addScaledVector(perp, -0.16).add(V3(0, 0.3, 0)),
        };
        return false;
      });
      yield { until: () => elf.state === 'idle' };
      done.v = true;
      elf.gripWorld = null;
      yield { until: elf.work('shovel', V3(SPOIL.x - 0.6, 0.4, SPOIL.z - 1.2), 1.4, this.toolFor('shovel')) };
      elf.setTool(null);
      dirtBlobs.forEach((d) => d.removeFromParent());
      const sc = Math.min(1.5, this.spoilHeap.scale.x * 1.06);
      this.spoilHeap.scale.set(sc, sc * 0.82, sc);
      this.spoilHeap.position.y = this.spoilHeap.scale.y * 0.5;
    }
    barrow.removeFromParent();
  }

  *carryToy(elf, toy, slot, vault) {
    const bp = toy.position.clone();
    yield { until: elf.goTo([V3(bp.x, WS.floor, bp.z + 0.6)], 1.4) };
    this.scene.remove(toy);
    elf.attachLoad(toy, 'front');
    toy.scale.setScalar(0.9);
    const route = [
      V3(0.4, WS.floor, 22.6), V3(0, WS.floor, 24.5), V3(2.2, WS.floor, 27.4), STAIR_TOP, STAIR_BOT,
      BASE_MID, V3(2.2, TUN_FLOOR, 29.6), V3(1.5, -3.6, 31.4),
    ];
    if (vault === 'A') {
      route.push(V3(0.2, VAULT_FLOOR, 33.2), V3(0, VAULT_FLOOR, 35.4), V3(slot.x, VAULT_FLOOR, slot.z + 0.5), slot.clone());
    } else {
      route.push(V3(1.0, -4.4, 32.6), V3(3.2, -4.6, 33.6), V3(5.2, VAULT_FLOOR, 34.5), V3(7.0, VAULT_FLOOR, 35.8), V3(slot.x, VAULT_FLOOR, slot.z + 0.5), slot.clone());
    }
    yield { until: elf.goTo(route, 1.25) };
    elf.detachLoad();
    toy.position.copy(slot);
    toy.rotation.y = Math.random() * 6.28;
  }

  *toysTask(el) {
    const bld = this;
    el.state = 'work';
    const TARGET = 12;
    const makers = yield* this.needElves(3, 'toys');
    let produced = 0;
    const toyQueue = [];
    const stations = [0, 1, 2].map((i) => ({ pt: bld.benchPts[i], face: bld.benchFace[i] }));
    const makerGens = makers.map((m, i) => (function* () {
      yield { until: m.goTo([PORCH_DOOR_OUT, V3(0, 0.35, 19.9), PORCH_DOOR_IN, V3(stations[i].pt.x, WS.floor, 22.4), stations[i].pt], 1.35) };
      m.setHatLamp(false);
      while (!el.done && produced < TARGET + 4) {
        const kind = i === 1 ? 'saw' : 'hammer';
        yield { until: m.work(kind, stations[i].face, 5.0, bld.toolFor(kind)) };
        m.setTool(null);
        const toy = makeToy(TOY_TYPES[Math.floor(Math.random() * TOY_TYPES.length)]);
        toy.position.set(stations[i].face.x + (Math.random() - 0.5) * 0.25, WS.floor + 0.9, stations[i].face.z + 0.1);
        toy.scale.setScalar(0.01);
        bld.scene.add(toy);
        const gs = { v: 0.01 };
        bld.trackers.push((dt) => {
          gs.v = Math.min(1, gs.v + dt * 1.5);
          toy.scale.setScalar(0.9 * gs.v);
          return gs.v >= 1;
        });
        toyQueue.push(toy);
        produced++;
      }
    })());
    const makerRunners = makerGens.map((g) => new Runner(g));
    makerRunners.forEach((r) => this.runners.push(r));
    while (this.toysPlaced < TARGET && !el.done) {
      if (!toyQueue.length) {
        yield 0.4;
        continue;
      }
      if (this.idleElves().length < 1) {
        yield 0.4;
        continue;
      }
      const e = this.takeElves(1, 'toyhaul')[0];
      const toy = toyQueue.shift();
      const vault = this.toysPlaced % 2 === 0 ? 'A' : 'B';
      const slots = this.vaultSlots[vault];
      if (!slots || !slots.length) {
        this.releaseElves([e]);
        this.toysPlaced++;
        continue;
      }
      const slot = slots[Math.floor(this.toysPlaced / 2) % slots.length];
      yield* this.carryToy(e, toy, slot, vault);
      this.releaseElves([e]);
      this.toysPlaced++;
    }
    this.finishElement(el);
    el.state = 'done';
    yield { until: () => makerRunners.every((r) => r.done) };
    this.releaseElves(makers);
  }

  *celebrationTask(el) {
    el.state = 'work';
    const all = this.elves.slice();
    all.forEach((e) => (e.busy = true));
    yield { par: all.map((e, i) => (function* () {
      const px = -6.5 + (i % 7) * 2.1 + Math.random() * 0.6;
      const pz = 15.6 + Math.floor(i / 7) * 1.7 + Math.random() * 0.5;
      yield { until: e.goTo([V3(px, 0, pz)], 1.45) };
    })()) };
    yield { par: all.map((e) => (function* () {
      e.faceTo(V3(0, 3, 21));
      yield { until: e.work('cheer', V3(0, 2.2, 21), 9) };
    })()) };
    all.forEach((e) => (e.busy = false));
    this.finishElement(el);
    this.celebrated = true;
  }

  tick(dt) {
    let started = 0;
    const cap = 6;
    const fr = [];
    for (let p = 0; p <= 7; p++) fr[p] = this.phaseFrac(p);
    const act = (p) => {
      if (p === 0) return true;
      if (p === 1) return fr[0] >= 1;
      if (p === 2) return fr[1] >= 0.5;
      if (p === 3) return fr[2] >= 0.8;
      if (p === 4) return fr[3] >= 1;
      if (p === 5) return fr[4] >= 0.5;
      if (p === 6) return fr[1] >= 1;
      if (p === 7) return fr[5] >= 1 && fr[6] >= 1;
      return false;
    };
    for (const el of this.elements) {
      if (started >= cap) break;
      if (el.done || el.state) continue;
      if (!act(el.phase)) continue;
      if (el.prereq && !el.prereq()) continue;
      if (el.cost) {
        let ok = true;
        for (const [w, n] of Object.entries(el.cost)) {
          if (this.yards.count(w) < n) ok = false;
        }
        if (!ok) continue;
      }
      const idle = this.idleElves().length;
      if (idle < (el.piece ? el.piece.team : el.workers)) continue;
      if (this.runners.length >= 7) continue;
      this.startElement(el);
      started++;
    }
  }
}
