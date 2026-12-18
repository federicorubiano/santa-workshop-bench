import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mats, xrayMaterials, box, beam, cylinder, stoneBlock, clearGroup, seededRandom } from './sceneKit.js';
import { WORLD } from './world.js';
export { WORLD };
import { defineSurface } from './buildSurface.js';
import { defineUnderground } from './buildUnderground.js';
import { defineInterior } from './buildInterior.js';

export const undergroundTimber = mats.timber.clone();
export const undergroundTimberLight = mats.timberLight.clone();
export const undergroundStone = mats.stone.clone();
export const roofMaterial = mats.timberDark.clone();
export const roofSnow = new THREE.MeshStandardMaterial({ color: 0xd8e4ea, roughness: 0.94 });
xrayMaterials.roof.add(roofMaterial, roofSnow);

const resourceUnits = { timber: 8, stone: 8, iron: 4, glass: 3, coal: 4, toys: 4 };

export class Construction {
  constructor(scene) {
    this.scene = scene;
    this.tasks = [];
    this.taskMap = new Map();
    this.groups = new Map();
    this.totalWeight = 0;
    this.completedWeight = 0;
    this.surface = new THREE.Group();
    this.underground = new THREE.Group();
    this.site = new THREE.Group();
    this.scaffolding = new THREE.Group();
    this.spoil = new THREE.Group();
    scene.add(this.surface, this.underground, this.site, this.scaffolding, this.spoil);
    this.random = seededRandom(90210);
    this.spoilAmount = 0;
    this.createScaffolding();
    defineSurface(this);
    defineUnderground(this);
    defineInterior(this);
    this.totalWeight = this.tasks.reduce((sum, task) => sum + task.weight, 0);
    this.createDeliveryPlan();
  }

  createScaffolding() {
    this.scaffolding.visible = false;
    const material = undergroundTimberLight;
    for (const x of [-13.7, 5.9]) {
      for (const z of [-10, -5, 0, 3.7]) beam(this.scaffolding, [x, 0, z], [x, 5.1, z], 0.1, material);
    }
    for (const level of [2.55, 4.75]) {
      box(this.scaffolding, [1, 0.12, 15.2], [5.55, level, -3.2], material, 0.02);
      box(this.scaffolding, [18.4, 0.12, 0.9], [-4, level, 4], material, 0.02);
      for (let z = -10; z <= 2; z += 1.1) box(this.scaffolding, [0.95, 0.07, 0.08], [5.55, level + 0.08, z], mats.timberLight, 0.01);
    }
    for (let i = 0; i < 10; i++) {
      beam(this.scaffolding, [6.35, i * 0.48, -9], [6.35, i * 0.48 + 0.48, -8.25], 0.065, mats.timberDark);
      beam(this.scaffolding, [6.35, i * 0.48, -8.25], [6.35, i * 0.48 + 0.48, -9], 0.065, mats.timberDark);
    }
    beam(this.scaffolding, [6.35, 0, -9], [6.35, 4.9, -9], 0.07, mats.timberDark);
    beam(this.scaffolding, [6.35, 0, -8.25], [6.35, 4.9, -8.25], 0.07, mats.timberDark);
  }

  optimizeObject(object) {
    let meshCount = 0;
    let special = false;
    object.traverse((node) => {
      if (node.isMesh) {
        meshCount++;
        if (node.parent !== object) special = true;
      }
      if (node.isLight || node.isLine || node.isPoints) special = true;
    });
    if (special || meshCount < 5) return;
    object.updateMatrixWorld(true);
    const inverse = object.matrixWorld.clone().invert();
    const buckets = new Map();
    const originals = [];
    object.traverse((node) => {
      if (!node.isMesh) return;
      const material = Array.isArray(node.material) ? node.material[0] : node.material;
      const attributes = Object.entries(node.geometry.attributes).map(([name, attribute]) => `${name}:${attribute.itemSize}`).sort().join(',');
      const key = `${material.uuid}:${attributes}`;
      if (!buckets.has(key)) buckets.set(key, { material, geometries: [], nodes: [] });
      let geometry = node.geometry.clone();
      if (geometry.index) geometry = geometry.toNonIndexed();
      geometry.applyMatrix4(inverse.clone().multiply(node.matrixWorld));
      buckets.get(key).geometries.push(geometry);
      buckets.get(key).nodes.push(node);
      originals.push(node);
    });
    object.clear();
    for (const { material, geometries, nodes } of buckets.values()) {
      const merged = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
      if (!merged) {
        for (const node of nodes) object.add(node);
        continue;
      }
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      object.add(mesh);
      for (const node of nodes) node.geometry.dispose();
    }
  }

  addTask(options) {
    const task = {
      id: options.id,
      group: options.group,
      region: options.region || 'surface',
      access: options.access || 'surface',
      kind: options.kind || 'build',
      action: options.action || 'hammer',
      crewSize: options.crew || 2,
      resources: options.resources || {},
      duration: (options.duration || 9) * 0.6,
      position: options.position || new THREE.Vector3(),
      ground: options.ground || options.position?.clone() || new THREE.Vector3(),
      workSpots: options.workSpots || [],
      requires: options.requires || [],
      object: options.object || null,
      payloadType: options.payloadType || null,
      label: options.label || options.id,
      order: this.tasks.length,
      complete: false,
      placed: false,
      progress: 0,
      assigned: false,
      weight: (options.duration || 9) * (options.crew || 2) * (options.weightScale || 1)
    };
    if (task.object) {
      this.optimizeObject(task.object);
      task.object.visible = false;
      task.object.userData.taskId = task.id;
      task.object.traverse((node) => {
        node.updateMatrixWorld(true);
        node.matrixAutoUpdate = false;
      });
    }
    this.tasks.push(task);
    this.taskMap.set(task.id, task);
    if (!this.groups.has(task.group)) this.groups.set(task.group, []);
    this.groups.get(task.group).push(task);
    return task;
  }

  groupComplete(group) {
    if (this.taskMap.has(group)) return this.taskMap.get(group).complete;
    const tasks = this.groups.get(group);
    return !tasks || tasks.every((task) => task.complete);
  }

  available(task) {
    return !task.complete && !task.assigned && task.requires.every((group) => this.groupComplete(group));
  }

  get progress() {
    return this.totalWeight ? this.completedWeight / this.totalWeight : 0;
  }

  get completedCount() {
    return this.tasks.reduce((count, task) => count + (task.complete ? 1 : 0), 0);
  }

  currentPhase() {
    const p = this.progress;
    if (p < 0.08) return 'Surveying the frozen site';
    if (p < 0.23) return 'Foundations and entrance works';
    if (p < 0.43) return 'Raising the timber frame';
    if (p < 0.61) return 'Roofing and tunnel linings';
    if (p < 0.79) return 'Fitting the workshops';
    if (p < 0.96) return 'Stocking the toy vaults';
    if (p < 1) return 'Final inspection';
    return 'Workshop complete';
  }

  markPlaced(task) {
    task.placed = true;
    if (task.object) task.object.visible = true;
  }

  completeTask(task) {
    if (task.complete) return;
    task.complete = true;
    task.assigned = false;
    this.completedWeight += task.weight;
    if (task.object) task.object.visible = true;
  }

  createDeliveryPlan() {
    const totals = {};
    for (const task of this.tasks) {
      for (const [resource, amount] of Object.entries(task.resources)) totals[resource] = (totals[resource] || 0) + amount;
    }
    this.requiredTotals = totals;
    const deliveryCount = 14;
    const deliveries = Array.from({ length: deliveryCount }, () => []);
    const unlock = { timber: 0, stone: 0, iron: 1, glass: 2, coal: 3, toys: 6 };
    for (const [resource, total] of Object.entries(totals)) {
      const unit = resourceUnits[resource];
      const count = Math.ceil((total * 1.16) / unit);
      for (let i = 0; i < count; i++) {
        const start = unlock[resource] ?? 0;
        const span = Math.max(1, deliveryCount - start);
        const index = Math.min(deliveryCount - 1, start + Math.floor(i * span / count));
        deliveries[index].push({ resource, quantity: unit });
      }
    }
    for (const delivery of deliveries) {
      delivery.sort((a, b) => Object.keys(resourceUnits).indexOf(a.resource) - Object.keys(resourceUnits).indexOf(b.resource));
    }
    this.deliveryPlan = deliveries;
  }

  createPayload(task) {
    const group = new THREE.Group();
    let type = task.payloadType;
    if (!type) type = Object.entries(task.resources).sort((a, b) => b[1] - a[1])[0]?.[0] || 'timber';
    let length = 1.2;
    let height = 0.75;
    if (type === 'timber') {
      length = task.crewSize >= 4 ? 3.8 : 2.3;
      const count = task.crewSize >= 4 ? 2 : 1;
      for (let i = 0; i < count; i++) box(group, [0.24, 0.24, length], [0, i * 0.27, 0], mats.timberLight, 0.035);
      height = count * 0.27;
    } else if (type === 'stone') {
      length = 1.2;
      stoneBlock(group, [1, 0.68, 0.86], [0, 0, 0], 2);
      stoneBlock(group, [0.65, 0.42, 0.62], [0, 0.54, 0], 4);
      height = 0.78;
    } else if (type === 'glass') {
      length = 1.25;
      box(group, [1.02, 1.25, 0.1], [0, 0.18, 0], mats.glass, 0.02);
      box(group, [1.16, 0.1, 0.18], [0, -0.43, 0], mats.timberDark, 0.02);
      box(group, [1.16, 0.1, 0.18], [0, 0.79, 0], mats.timberDark, 0.02);
      height = 1.15;
    } else if (type === 'iron') {
      length = 1.05;
      box(group, [0.9, 0.62, 0.9], [0, 0, 0], mats.iron, 0.04);
      for (let i = -1; i <= 1; i++) beam(group, [i * 0.22, 0.34, -0.38], [i * 0.22, 0.34, 0.38], 0.055, mats.iron);
    } else if (type === 'toys') {
      length = 1.15;
      box(group, [0.95, 0.72, 1.1], [0, 0, 0], mats.timberLight, 0.04);
      box(group, [0.72, 0.08, 0.08], [0, 0.4, 0], mats.red, 0.02);
      height = 0.78;
    } else {
      length = 0.9;
      const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), type === 'coal' ? mats.black : mats.timberDark);
      sack.scale.y = 1.12;
      group.add(sack);
      height = 0.85;
    }
    group.userData.payload = { type, length, height };
    group.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return group;
  }

  approachPath(task, from) {
    const target = task.ground.clone();
    const points = [from.clone()];
    const add = (x, y, z) => points.push(new THREE.Vector3(x, y, z));
    if (task.access === 'surface' || task.access === 'interior') {
      add(12.5, 0, 7);
      if (task.access === 'interior') {
        add(7, 0, 5);
        add(-4, 0, 5);
        add(-4, WORLD.floorY, 3.5);
        add(target.x, WORLD.floorY, target.z);
      } else {
        if (task.position.x > -3 && task.position.z < -7) {
          add(7, 0, 5);
          add(7, target.y, -13);
          add(target.x, target.y, -13);
        } else {
          add(7, 0, 5);
          add(target.x, target.y, Math.max(4.4, Math.min(6, target.z + 2)));
        }
        add(target.x, target.y, target.z);
      }
    } else {
      add(12.5, 0, 10);
      add(9, 0, 9.5);
      if (task.access === 'entrance') add(target.x, target.y, target.z);
      else {
        for (const [x, z] of [[9, 5], [9, 1], [9, -3], [9, -6]]) {
          add(x, THREE.MathUtils.lerp(0, WORLD.undergroundY, (10 - z) / 16), z);
        }
        if (task.access === 'lower') {
          add(7, WORLD.undergroundY, -4);
          add(4, WORLD.undergroundY, -4);
        } else if (task.access === 'west') {
          add(7, WORLD.undergroundY, -4);
          add(1, WORLD.undergroundY, -4);
          add(-7, WORLD.undergroundY, -4);
        } else if (task.access === 'north') {
          add(7, WORLD.undergroundY, -4);
          add(2, WORLD.undergroundY, -7);
          add(2, WORLD.undergroundY, -12);
        }
        add(target.x, target.y, target.z);
      }
    }
    return points.filter((point, index) => index === 0 || point.distanceToSquared(points[index - 1]) > 0.02);
  }

  addSpoil(amount) {
    this.spoilAmount += amount;
    const visible = Math.min(18, Math.floor(this.spoilAmount / 2));
    while (this.spoil.children.length < visible) {
      const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + this.random() * 0.35, 0), mats.earth);
      mound.position.set(13.5 + this.random() * 2.5, 0.25 + this.random() * 0.3, 5 + this.random() * 3);
      mound.scale.y = 0.55;
      mound.castShadow = true;
      this.spoil.add(mound);
    }
  }

  reset() {
    this.completedWeight = 0;
    this.spoilAmount = 0;
    clearGroup(this.spoil);
    for (const task of this.tasks) {
      task.complete = false;
      task.placed = false;
      task.progress = 0;
      task.assigned = false;
      if (task.object) task.object.visible = false;
    }
  }
}