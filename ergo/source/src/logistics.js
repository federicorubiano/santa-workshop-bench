import * as THREE from 'three';
import { createElf, updateElf, CARRY_HAND_HEIGHT } from './elves.js';
import { mats, box, beam, clearGroup } from './sceneKit.js';
import { WORLD } from './world.js';

const RESOURCE_ORDER = ['timber', 'stone', 'iron', 'glass', 'coal', 'toys'];
const PACE = 1.15;

export class WorkshopSimulation {
  constructor(scene, environment, construction, deliverySystem) {
    this.scene = scene;
    this.environment = environment;
    this.construction = construction;
    this.delivery = deliverySystem;
    this.time = 0;
    this.agents = [];
    this.jobs = [];
    this.pendingHaul = [];
    this.stock = { timber: 0, stone: 0, iron: 0, glass: 0, coal: 0, toys: 0 };
    this.assignTimer = 0;
    this.stockVisuals = {};
    this.stockRoot = new THREE.Group();
    scene.add(this.stockRoot);
    for (const resource of RESOURCE_ORDER) {
      const group = new THREE.Group();
      this.stockRoot.add(group);
      this.stockVisuals[resource] = group;
      this.updateStockVisual(resource);
    }
    this.spawnElves();
    this.ambientSpots = [
      ...[[-9, -3], [-9, -7], [-4, -8.5], [1, -7], [1, -2.5], [-4, -2]].map(([x, z]) => ({ access: 'interior', region: 'surface', position: new THREE.Vector3(x, WORLD.floorY, z + 0.8) })),
      ...[[-2, -4], [3, -4], [-2, -8], [4, -7]].map(([x, z]) => ({ access: 'lower', region: 'underground', position: new THREE.Vector3(x, WORLD.undergroundY, z + 0.8) })),
      { access: 'west', region: 'underground', position: new THREE.Vector3(-14, WORLD.undergroundY, -4) },
      { access: 'north', region: 'underground', position: new THREE.Vector3(2, WORLD.undergroundY, -17.5) },
      { access: 'surface', region: 'surface', position: new THREE.Vector3(9, 0, 13) },
      { access: 'surface', region: 'surface', position: new THREE.Vector3(-4, 0, 7) }
    ];
  }

  spawnElves() {
    for (let i = 0; i < 26; i++) {
      const role = i % 5 === 0 ? 'foreman' : i % 3 === 0 ? 'digger' : i % 3 === 1 ? 'builder' : 'hauler';
      const elf = createElf({ seed: 120 + i * 17, role });
      const angle = i / 26 * Math.PI * 2;
      const radius = 4 + i % 4;
      elf.position.set(12 + Math.cos(angle) * radius, 0, 12 + Math.sin(angle) * radius);
      this.scene.add(elf);
      this.agents.push({
        elf,
        id: i,
        role,
        job: null,
        slot: 0,
        path: null,
        pathIndex: 1,
        speed: 0,
        mode: 'idle',
        load: 'none',
        lookAt: null,
        ambient: false,
        ambientTimer: 0
      });
    }
  }

  updateStockVisual(resource) {
    const group = this.stockVisuals[resource];
    clearGroup(group);
    const quantity = this.stock[resource];
    const count = Math.min(10, Math.ceil(quantity / 4));
    const origin = WORLD.stock;
    const offsets = {
      timber: [-3.2, 0, -1.4], stone: [-1.5, 0, -2.2], iron: [0.2, 0, -2.2],
      glass: [1.5, 0, -1.4], coal: [2.7, 0, -0.4], toys: [2.4, 0, 1.2]
    };
    const offset = offsets[resource];
    for (let i = 0; i < count; i++) {
      const x = origin.x + offset[0] + i % 3 * 0.5;
      const z = origin.z + offset[2] + Math.floor(i / 3) * 0.55;
      if (resource === 'timber') box(group, [0.22, 0.22, 2.5], [x, 0.15 + Math.floor(i / 3) * 0.24, z], mats.timberLight, 0.025);
      else if (resource === 'stone') box(group, [0.65, 0.42, 0.55], [x, 0.22 + Math.floor(i / 3) * 0.4, z], mats.stone, 0.04);
      else if (resource === 'iron') box(group, [0.58, 0.42, 0.58], [x, 0.22, z], mats.iron, 0.03);
      else if (resource === 'glass') box(group, [0.55, 0.85, 0.18], [x, 0.43, z], mats.glass, 0.02);
      else if (resource === 'coal') {
        const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), mats.black);
        sack.position.set(x, 0.3, z);
        group.add(sack);
      } else box(group, [0.62, 0.55, 0.62], [x, 0.29, z], mats.timberLight, 0.03);
    }
  }

  addStock(resource, quantity) {
    this.stock[resource] += quantity;
    this.updateStockVisual(resource);
  }

  canAfford(resources) {
    return Object.entries(resources).every(([resource, amount]) => this.stock[resource] >= amount);
  }

  reserve(resources) {
    for (const [resource, amount] of Object.entries(resources)) {
      this.stock[resource] -= amount;
      this.updateStockVisual(resource);
    }
  }

  queueDelivery(delivery) {
    for (const item of delivery.items) {
      item.cargoEntry = delivery.cargoEntries[item.cargoIndex];
      this.pendingHaul.push({ delivery, item, resource: item.resource, quantity: item.quantity });
    }
  }

  assignJobs() {
    const idle = this.agents.filter((agent) => !agent.job && !agent.ambient);
    if (!idle.length) return;
    const available = [...idle];
    const take = (count) => available.splice(0, count);

    if (this.pendingHaul.length && this.jobs.filter((job) => job.kind === 'haul').length < 3) {
      const haul = this.pendingHaul[0];
      const crewSize = ['timber', 'stone', 'iron'].includes(haul.resource) ? 2 : 1;
      if (available.length >= crewSize) {
        this.pendingHaul.shift();
        this.createHaulJob(haul, take(crewSize));
      }
    }
    if (!available.length) return;

    const regionLoad = { surface: 0, underground: 0 };
    for (const job of this.jobs) {
      if (job.task) regionLoad[job.task.region] += job.crew.length;
    }
    const candidates = this.construction.tasks.filter((task) => this.construction.available(task) && this.canAfford(task.resources));
    candidates.sort((a, b) => {
      const scoreA = a.order * 0.04 + regionLoad[a.region] * 0.7;
      const scoreB = b.order * 0.04 + regionLoad[b.region] * 0.7;
      return scoreA - scoreB;
    });
    for (const task of candidates) {
      if (available.length < task.crewSize) continue;
      const crew = take(task.crewSize);
      this.createBuildJob(task, crew);
      regionLoad[task.region] += crew.length;
      if (!available.length) break;
    }
  }

  createBuildJob(task, crew) {
    task.assigned = true;
    this.reserve(task.resources);
    const hasMaterials = Object.keys(task.resources).length > 0;
    const job = {
      kind: 'build', task, crew, hasMaterials, stage: hasMaterials ? 'fetch' : 'toSite',
      timer: 0, path: null, distance: 0, payload: null, hoist: null
    };
    this.jobs.push(job);
    crew.forEach((agent, slot) => {
      agent.job = job;
      agent.slot = slot;
      agent.ambient = false;
      agent.load = 'none';
    });
    if (hasMaterials) {
      for (const agent of crew) {
        const target = WORLD.stock.clone().add(new THREE.Vector3((agent.slot - (crew.length - 1) / 2) * 0.7, 0, 1.4));
        this.setAgentPath(agent, [agent.elf.position.clone(), target], 1.75);
      }
    } else {
      const center = this.crewCenter(crew);
      job.path = this.makePath(this.construction.approachPath(task, center));
      job.stage = 'toSite';
    }
  }

  createHaulJob(haul, crew) {
    const job = {
      kind: 'haul', haul, crew, stage: 'toDock', timer: 0, path: null, distance: 0, payload: null
    };
    this.jobs.push(job);
    crew.forEach((agent, slot) => {
      agent.job = job;
      agent.slot = slot;
      agent.load = 'none';
      const target = this.environment.dockEnd.clone().add(new THREE.Vector3(0, 0, (slot - (crew.length - 1) / 2) * 0.7));
      this.setAgentPath(agent, [agent.elf.position.clone(), target], 1.85);
    });
  }

  setAgentPath(agent, points, speed) {
    agent.path = points;
    agent.pathIndex = 1;
    agent.speed = speed;
    if (points.length === 1) agent.path = null;
  }

  crewCenter(crew) {
    const center = new THREE.Vector3();
    for (const agent of crew) center.add(agent.elf.position);
    return center.multiplyScalar(1 / crew.length);
  }

  makePath(points) {
    const path = { points, lengths: [0], total: 0 };
    for (let i = 1; i < points.length; i++) {
      path.total += points[i].distanceTo(points[i - 1]);
      path.lengths.push(path.total);
    }
    return path;
  }

  samplePath(path, distance) {
    const d = THREE.MathUtils.clamp(distance, 0, path.total);
    let index = 1;
    while (index < path.lengths.length - 1 && path.lengths[index] < d) index++;
    const start = path.points[index - 1];
    const end = path.points[index];
    const segment = path.lengths[index] - path.lengths[index - 1] || 1;
    const t = (d - path.lengths[index - 1]) / segment;
    const position = start.clone().lerp(end, t);
    const tangent = end.clone().sub(start).normalize();
    if (tangent.lengthSq() < 0.01) tangent.set(0, 0, 1);
    return { position, tangent };
  }

  update(dt) {
    this.time += dt;
    this.assignTimer -= dt;
    if (this.assignTimer <= 0) {
      this.assignJobs();
      this.assignTimer = 0.3;
    }
    for (const job of [...this.jobs]) this.updateJob(job, dt);
    for (const agent of this.agents) this.updateAgent(agent, dt);
    if (this.construction.progress >= 1) this.updateAmbient(dt);
  }

  updateJob(job, dt) {
    if (job.kind === 'build') this.updateBuildJob(job, dt);
    else this.updateHaulJob(job, dt);
  }

  updateBuildJob(job, dt) {
    const { task, crew } = job;
    if (job.stage === 'fetch') {
      if (crew.every((agent) => !agent.path)) {
        job.stage = 'pickup';
        job.timer = 0;
        job.payload = this.construction.createPayload(task);
        job.payload.position.copy(this.crewCenter(crew)).add(new THREE.Vector3(0, 1.05, 0));
        this.scene.add(job.payload);
      }
    } else if (job.stage === 'toSite') {
      job.distance += dt * 1.55 * PACE;
      this.positionCrewOnPath(job, job.distance);
      if (job.distance >= job.path.total) this.startWork(job);
    } else if (job.stage === 'pickup') {
      job.timer += dt;
      for (const agent of crew) agent.mode = 'place';
      job.payload.position.y = 0.65 + Math.min(1, job.timer / 0.8) * 0.45;
      if (job.timer >= 0.8) {
        job.stage = 'carry';
        job.path = this.makePath(this.construction.approachPath(task, this.crewCenter(crew)));
        job.distance = 0;
      }
    } else if (job.stage === 'carry') {
      job.distance += dt * (task.crewSize >= 4 ? 1.05 : 1.35) * PACE;
      const frame = this.positionCrewOnPath(job, job.distance);
      const payloadData = job.payload.userData.payload;
      job.payload.position.copy(frame.position).add(new THREE.Vector3(0, CARRY_HAND_HEIGHT + payloadData.height * 0.35, 0));
      job.payload.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      if (job.distance >= job.path.total) {
        job.stage = 'place';
        job.timer = 0;
        job.placeStart = job.payload.position.clone();
        job.placeEnd = task.position.clone();
        if (task.position.y - task.ground.y > 1.6) job.hoist = this.createHoist(task);
      }
    } else if (job.stage === 'place') {
      job.timer += dt;
      const t = Math.min(1, job.timer / 1.25);
      const eased = t * t * (3 - 2 * t);
      job.payload.position.lerpVectors(job.placeStart, job.placeEnd, eased);
      if (job.hoist) this.updateHoist(job.hoist, job.payload.position);
      this.positionCrewAtWork(job, eased);
      if (t >= 1) {
        if (job.payload.parent) job.payload.parent.remove(job.payload);
        if (job.hoist) {
          if (job.hoist.group.parent) job.hoist.group.parent.remove(job.hoist.group);
          job.hoist = null;
        }
        this.construction.markPlaced(task);
        this.startWork(job);
      }
    } else if (job.stage === 'work') {
      task.progress += dt;
      if (task.progress >= task.duration) {
        this.construction.completeTask(task);
        if (task.kind === 'dig') this.construction.addSpoil(4);
        this.finishJob(job);
      }
    }
  }

  updateHaulJob(job, dt) {
    if (job.stage === 'toDock') {
      if (job.crew.every((agent) => !agent.path)) {
        job.stage = 'pickup';
        job.timer = 0;
        job.payload = this.construction.createPayload({
          resources: { [job.haul.resource]: job.haul.quantity },
          crewSize: job.crew.length,
          payloadType: job.haul.resource
        });
        job.payload.position.copy(this.crewCenter(job.crew)).add(new THREE.Vector3(0, 1, 0));
        this.scene.add(job.payload);
      }
    } else if (job.stage === 'pickup') {
      job.timer += dt;
      for (const agent of job.crew) agent.mode = 'place';
      if (job.timer >= 0.75) {
        this.delivery.pickCargo(job.haul.delivery, job.haul.item);
        job.stage = 'carry';
        const start = this.crewCenter(job.crew);
        const end = WORLD.stock.clone();
        job.path = this.makePath([
          start,
          this.environment.dockStart.clone(),
          new THREE.Vector3(12.5, 0, 10),
          end
        ]);
        job.distance = 0;
      }
    } else if (job.stage === 'carry') {
      job.distance += dt * 1.45 * PACE;
      const frame = this.positionCrewOnPath(job, job.distance);
      const data = job.payload.userData.payload;
      job.payload.position.copy(frame.position).add(new THREE.Vector3(0, CARRY_HAND_HEIGHT + data.height * 0.35, 0));
      job.payload.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      if (job.distance >= job.path.total) {
        job.stage = 'dropoff';
        job.timer = 0;
      }
    } else if (job.stage === 'dropoff') {
      job.timer += dt;
      job.payload.position.y = 1.05 - Math.min(1, job.timer / 0.65) * 0.75;
      if (job.timer >= 0.7) {
        if (job.payload.parent) job.payload.parent.remove(job.payload);
        this.addStock(job.haul.resource, job.haul.quantity);
        this.finishJob(job);
      }
    }
  }

  positionCrewOnPath(job, distance) {
    const frame = this.samplePath(job.path, distance);
    const yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
    const side = new THREE.Vector3(frame.tangent.z, 0, -frame.tangent.x).normalize();
    const payloadLength = job.payload?.userData?.payload?.length || 0.9;
    job.crew.forEach((agent, slot) => {
      let along = 0;
      let lateral = 0;
      if (job.payload) {
        if (job.crew.length === 1) {
          along = 0;
          lateral = 0;
        } else if (job.crew.length === 2) {
          along = slot === 0 ? -payloadLength * 0.55 : payloadLength * 0.55;
        } else {
          along = (slot < 2 ? -1 : 1) * payloadLength * 0.34;
          lateral = (slot % 2 === 0 ? -1 : 1) * 0.58;
        }
      } else {
        along = (slot - (job.crew.length - 1) / 2) * 0.7;
        lateral = job.crew.length > 2 ? (slot % 2 === 0 ? -0.45 : 0.45) : 0;
      }
      const position = frame.position.clone().addScaledVector(frame.tangent, along).addScaledVector(side, lateral);
      agent.elf.position.copy(position);
      agent.elf.rotation.y = yaw;
      agent.mode = job.payload ? 'carry' : 'walk';
      agent.speed = job.payload ? 1.25 : 1.5;
    });
    return frame;
  }

  positionCrewAtWork(job, t) {
    for (const agent of job.crew) {
      const spot = job.task.workSpots[agent.slot % Math.max(1, job.task.workSpots.length)] || job.task.ground;
      agent.elf.position.lerp(spot, Math.min(1, t * 1.4));
      const direction = job.task.position.clone().sub(agent.elf.position);
      agent.elf.rotation.y = Math.atan2(direction.x, direction.z);
      agent.mode = 'place';
    }
  }

  startWork(job) {
    job.stage = 'work';
    job.timer = 0;
    for (const agent of job.crew) {
      const spots = job.task.workSpots;
      const spot = spots[agent.slot % Math.max(1, spots.length)] || job.task.ground;
      agent.elf.position.copy(spot);
      agent.path = null;
      agent.mode = job.task.action;
      agent.speed = 0;
      agent.lookAt = job.task.position;
      const direction = job.task.position.clone().sub(agent.elf.position);
      agent.elf.rotation.y = Math.atan2(direction.x, direction.z);
    }
    if (job.task.kind !== 'dig' && job.task.kind !== 'inspect') this.construction.markPlaced(job.task);
  }

  finishJob(job) {
    const index = this.jobs.indexOf(job);
    if (index >= 0) this.jobs.splice(index, 1);
    for (const agent of job.crew) {
      agent.job = null;
      agent.path = null;
      agent.mode = 'idle';
      agent.load = 'none';
      agent.lookAt = null;
      agent.ambientTimer = 0;
    }
    if (job.task) job.task.assigned = false;
  }

  createHoist(task) {
    const group = new THREE.Group();
    const x = task.position.x + 1.5;
    const z = task.position.z + 0.4;
    const baseY = task.ground.y;
    beam(group, [x - 0.7, baseY, z], [x, task.position.y + 2, z], 0.12, mats.timberDark);
    beam(group, [x + 0.7, baseY, z], [x, task.position.y + 2, z], 0.12, mats.timberDark);
    beam(group, [x - 0.55, baseY + 1.4, z], [x + 0.55, baseY + 1.4, z], 0.1, mats.timberDark);
    const anchor = new THREE.Vector3(x, task.position.y + 2, z);
    const ropeGeometry = new THREE.BufferGeometry().setFromPoints([anchor, task.position]);
    const rope = new THREE.Line(ropeGeometry, new THREE.LineBasicMaterial({ color: 0xb79a67 }));
    group.add(rope);
    this.scene.add(group);
    return { group, rope, anchor };
  }

  updateHoist(hoist, position) {
    hoist.rope.geometry.dispose();
    hoist.rope.geometry = new THREE.BufferGeometry().setFromPoints([hoist.anchor, position]);
  }

  updateAgent(agent, dt) {
    if (agent.path) {
      const target = agent.path[agent.pathIndex];
      if (!target) {
        agent.path = null;
      } else {
        const current = agent.elf.position;
        const direction = target.clone().sub(current);
        const distance = direction.length();
        const step = agent.speed * PACE * dt;
        if (distance <= step || distance < 0.04) {
          current.copy(target);
          agent.pathIndex++;
          if (agent.pathIndex >= agent.path.length) agent.path = null;
        } else {
          direction.normalize();
          current.addScaledVector(direction, step);
          agent.elf.rotation.y = Math.atan2(direction.x, direction.z);
        }
        agent.mode = agent.load !== 'none' ? 'carry' : 'walk';
      }
    }
    if (!agent.job && !agent.path && !agent.ambient) agent.mode = 'idle';
    const state = {
      time: this.time,
      speed: agent.path ? agent.speed : 0,
      mode: agent.mode,
      load: agent.load,
      lookAt: agent.lookAt
    };
    updateElf(agent.elf, dt, state);
  }

  updateAmbient(dt) {
    for (const agent of this.agents) {
      if (agent.job) continue;
      agent.ambientTimer -= dt;
      if (!agent.ambient && agent.ambientTimer <= 0) {
        const spot = this.ambientSpots[agent.id % this.ambientSpots.length];
        const task = { ground: spot.position, access: spot.access, position: spot.position };
        this.setAgentPath(agent, this.construction.approachPath(task, agent.elf.position), 1.25);
        agent.ambient = true;
        agent.lookAt = spot.position;
        agent.ambientTimer = 18 + agent.id % 9;
      } else if (agent.ambient && !agent.path) {
        agent.mode = agent.id % 4 === 0 ? 'inspect' : agent.id % 3 === 0 ? 'saw' : 'hammer';
        agent.speed = 0;
      }
    }
  }

  get debug() {
    const jobs = {};
    for (const job of this.jobs) jobs[job.stage] = (jobs[job.stage] || 0) + 1;
    return {
      time: Math.round(this.time * 10) / 10,
      stock: { ...this.stock },
      pendingHaul: this.pendingHaul.length,
      jobs,
      idle: this.agents.filter((agent) => !agent.job).length,
      complete: this.construction.completedCount,
      total: this.construction.tasks.length,
      activeAgents: this.agents.filter((agent) => agent.job).length
    };
  }
}