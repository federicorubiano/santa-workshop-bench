import * as THREE from 'three';
import { createSleigh, setSleighCargo, removeSleighCargo, updateSleigh } from './sleighs.js';

export class DeliverySystem {
  constructor(scene, environment, plan, onArrive) {
    this.scene = scene;
    this.environment = environment;
    this.plan = plan.filter((items) => items.length > 0);
    this.onArrive = onArrive;
    this.active = [];
    this.fleet = [];
    this.nextDispatch = 1.5;
    this.dispatchIndex = 0;
    this.completedDeliveries = 0;
    this.totalCargoDelivered = 0;
    for (let i = 0; i < 3; i++) {
      const sleigh = createSleigh({
        color: [0x8f2836, 0x1f5a43, 0x384c70][i],
        accent: 0xd7ad4b,
        seed: `north-star-${i}`
      });
      sleigh.visible = false;
      scene.add(sleigh);
      this.fleet.push(sleigh);
    }
  }

  dispatch() {
    const items = this.plan[this.dispatchIndex];
    if (!items) return;
    let sleigh = this.fleet.find((candidate) => !candidate.visible && !this.active.some((delivery) => delivery.sleigh === candidate));
    if (!sleigh) return;
    sleigh.visible = true;
    const delivery = {
      sleigh,
      items: items.map((item, index) => ({ ...item, cargoIndex: index, picked: false })),
      remaining: items.length,
      state: 'approach',
      distance: 0,
      speed: 0,
      timer: 0,
      index: this.dispatchIndex,
      mooringLines: null
    };
    setSleighCargo(sleigh, items.map((item) => item.resource));
    delivery.cargoEntries = [...sleigh.userData.cargo.userData.items];
    this.active.push(delivery);
    this.dispatchIndex++;
    this.nextDispatch = this.time + 28;
  }

  update(dt, time) {
    this.time = time;
    const dockBusy = this.active.some((delivery) => delivery.state === 'approach' || delivery.state === 'docked');
    if (time >= this.nextDispatch && this.dispatchIndex < this.plan.length && !dockBusy) this.dispatch();
    for (const delivery of this.active) {
      delivery.timer += dt;
      if (delivery.state === 'approach') {
        const remaining = this.environment.dockDistance - delivery.distance;
        const targetSpeed = remaining < 13 ? THREE.MathUtils.clamp(remaining / 3.2, 0.8, 7.2) : 7.2;
        delivery.speed = THREE.MathUtils.damp(delivery.speed, targetSpeed, 2.4, dt);
        delivery.distance += delivery.speed * dt;
        if (remaining < 0.22) {
          delivery.distance = this.environment.dockDistance;
          delivery.speed = 0;
          delivery.state = 'docked';
          delivery.timer = 0;
          this.createMooring(delivery);
          this.onArrive(delivery);
        }
      } else if (delivery.state === 'docked') {
        delivery.speed = 0;
        if (delivery.remaining <= 0 && delivery.timer > 7) delivery.state = 'depart';
      } else if (delivery.state === 'depart') {
        delivery.speed = THREE.MathUtils.damp(delivery.speed, 7.5, 1.2, dt);
        delivery.distance += Math.max(1.2, delivery.speed) * dt;
        if (delivery.distance > this.environment.riverLength + 8) {
          delivery.sleigh.visible = false;
          delivery.state = 'gone';
          if (delivery.mooringLines) delivery.mooringLines.visible = false;
        }
      }
      if (delivery.state !== 'gone') {
        const frame = this.environment.frameAt(delivery.distance);
        delivery.sleigh.position.copy(frame.position);
        delivery.sleigh.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
        updateSleigh(delivery.sleigh, dt, time, delivery.speed);
      }
    }
    this.active = this.active.filter((delivery) => delivery.state !== 'gone');
  }

  createMooring(delivery) {
    const group = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const start = this.environment.mooring[i];
      const local = new THREE.Vector3(i === 0 ? -0.85 : 0.85, 0.85, i === 0 ? -1.3 : 1.3);
      const end = delivery.sleigh.localToWorld(local.clone());
      const curve = new THREE.CatmullRomCurve3([
        start.clone(),
        start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, -0.18, 0)),
        end
      ]);
      const rope = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 12, 0.025, 5, false),
        new THREE.MeshStandardMaterial({ color: 0xb79a67, roughness: 1 })
      );
      group.add(rope);
    }
    this.scene.add(group);
    delivery.mooringLines = group;
  }

  pickCargo(delivery, item) {
    if (item.picked) return;
    item.picked = true;
    const index = delivery.cargoEntries.indexOf(item.cargoEntry);
    if (index >= 0) {
      const currentIndex = delivery.sleigh.userData.cargo.userData.items.indexOf(item.cargoEntry);
      if (currentIndex >= 0) removeSleighCargo(delivery.sleigh, currentIndex);
    }
    delivery.remaining--;
    this.totalCargoDelivered++;
    if (delivery.remaining === 0) {
      this.completedDeliveries++;
      delivery.timer = Math.max(delivery.timer, 4.5);
    }
  }

  get debug() {
    return {
      dispatched: this.dispatchIndex,
      completed: this.completedDeliveries,
      active: this.active.map((delivery) => ({
        index: delivery.index,
        state: delivery.state,
        remaining: delivery.remaining,
        distance: Math.round(delivery.distance * 10) / 10
      }))
    };
  }
}