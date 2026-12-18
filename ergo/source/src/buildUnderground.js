import * as THREE from 'three';
import { mats, xrayMaterials, box, beam, stoneBlock, roofPanel, addLantern } from './sceneKit.js';
import { WORLD, undergroundTimber, undergroundStone, roofMaterial } from './construction.js';
import { defineBranches } from './buildBranches.js';

export function defineUnderground(c) {
  const lowerCeilingMaterial = undergroundTimber.clone();
  xrayMaterials.roof.add(lowerCeilingMaterial);
  c.lowerCeilingMaterial = lowerCeilingMaterial;
  defineEntrance(c);
  defineLowerHall(c);
  defineBranches(c);
}

function defineEntrance(c) {
  const rampY = (z) => THREE.MathUtils.lerp(0, WORLD.undergroundY, (10 - z) / 16);
  [7.5, 1.5, -4].forEach((z, index) => {
    const y = rampY(z);
    const object = new THREE.Group();
    box(object, [4, 0.16, 5.2], [9, y - 0.1, z], mats.earth, 0.02);
    for (let i = 0; i < 7; i++) {
      const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + c.random() * 0.25, 0), mats.earth);
      clod.position.set(7.4 + c.random() * 3.2, y + 0.15, z - 2 + c.random() * 4);
      object.add(clod);
    }
    c.underground.add(object);
    c.addTask({
      id: `entrance-dig-${index}`, group: 'entranceDig', region: 'underground', access: 'entrance', kind: 'dig', action: 'shovel',
      crew: 4, duration: 15, requires: index === 0 ? ['site'] : [`entrance-dig-${index - 1}`],
      position: new THREE.Vector3(9, y, z), ground: new THREE.Vector3(9, y, z),
      workSpots: [new THREE.Vector3(8, y, z - 1), new THREE.Vector3(10, y, z - 1), new THREE.Vector3(8, y, z + 1), new THREE.Vector3(10, y, z + 1)],
      object, label: 'Excavate the covered entrance ramp'
    });
  });

  for (const side of [-1, 1]) {
    const x = 9 + side * 2.15;
    for (let i = 0; i < 4; i++) {
      const z = 8.5 - i * 4;
      const y = rampY(z);
      const object = new THREE.Group();
      for (let course = 0; course < 4; course++) stoneBlock(object, [0.65, 0.5, 4.0], [x, y + 0.25 + course * 0.5, z], i + course + side);
      c.underground.add(object);
      c.addTask({
        id: `entrance-wall-${side}-${i}`, group: 'entranceMasonry', region: 'underground', access: 'entrance',
        crew: 2, duration: 10, resources: { stone: 2 }, requires: ['entranceDig'],
        position: new THREE.Vector3(x, y + 1, z), ground: new THREE.Vector3(9, y, z),
        workSpots: [new THREE.Vector3(9 + side * 1.3, y, z - 0.5), new THREE.Vector3(9 + side * 1.3, y, z + 0.5)],
        object, payloadType: 'stone', label: 'Line the entrance with stone retaining walls'
      });
    }
  }

  const portal = new THREE.Group();
  for (const x of [6.8, 11.2]) {
    for (let i = 0; i < 5; i++) stoneBlock(portal, [0.85, 0.58, 1], [x, 0.29 + i * 0.58, 10.4], i);
  }
  for (let i = 0; i <= 8; i++) {
    const angle = i / 8 * Math.PI;
    const stone = stoneBlock(portal, [0.72, 0.55, 1.05], [9 + Math.cos(angle) * 2.2, 2.9 + Math.sin(angle) * 2.2, 10.4], i + 2);
    stone.rotation.z = angle - Math.PI / 2;
  }
  box(portal, [5.3, 0.24, 1.2], [9, 5.15, 10.4], undergroundStone, 0.04);
  addLantern(portal, [6.5, 2.9, 9.75], 0.9);
  addLantern(portal, [11.5, 2.9, 9.75], 0.9);
  c.underground.add(portal);
  c.addTask({
    id: 'entrance-portal', group: 'entranceMasonry', region: 'underground', access: 'entrance',
    crew: 4, duration: 17, resources: { stone: 5, iron: 1 }, requires: ['entranceDig'],
    position: new THREE.Vector3(9, 2.5, 10.4), ground: new THREE.Vector3(9, 0, 11.5),
    workSpots: [new THREE.Vector3(7.4, 0, 10.5), new THREE.Vector3(10.6, 0, 10.5), new THREE.Vector3(8, 0, 11.4), new THREE.Vector3(10, 0, 11.4)],
    object: portal, payloadType: 'stone', label: 'Set the arched stone entrance portal'
  });

  for (let i = 0; i < 7; i++) {
    const z = 10 - i * 2.4;
    const y = rampY(z);
    const object = new THREE.Group();
    for (let step = 0; step < 5; step++) {
      const stepZ = z - step * 0.48;
      const stepY = rampY(stepZ);
      box(object, [3.9, 0.18, 0.62], [9, stepY, stepZ], undergroundStone, 0.025);
      box(object, [3.95, 0.08, 0.13], [9, stepY + 0.13, stepZ + 0.22], undergroundTimber, 0.015);
    }
    c.underground.add(object);
    c.addTask({
      id: `entrance-floor-${i}`, group: 'entranceFloor', region: 'underground', access: 'entrance',
      crew: 2, duration: 10, resources: { stone: 1, timber: 1 }, requires: ['entranceDig'],
      position: new THREE.Vector3(9, y, z), ground: new THREE.Vector3(9, y, z),
      workSpots: [new THREE.Vector3(8, y, z), new THREE.Vector3(10, y, z)], object, payloadType: 'stone', label: 'Lay ramped steps and drainage treads'
    });
  }

  const canopy = new THREE.Group();
  for (const x of [6.7, 11.3]) {
    beam(canopy, [x, 0, 12.8], [x, 5.4, 12.8], 0.2, mats.timberDark);
    beam(canopy, [x, 5.4, 12.8], [9, 6.7, 8.7], 0.2, mats.timberDark);
  }
  beam(canopy, [6.7, 0, 8.7], [6.7, 5.7, 8.7], 0.18, mats.timberDark);
  beam(canopy, [11.3, 0, 8.7], [11.3, 5.7, 8.7], 0.18, mats.timberDark);
  roofPanel(canopy, 6.2, 9, 5.5, 6.85, 8.3, 13.1, roofMaterial);
  roofPanel(canopy, 9, 11.8, 6.85, 5.5, 8.3, 13.1, roofMaterial);
  c.underground.add(canopy);
  c.addTask({
    id: 'entrance-canopy', group: 'entranceMasonry', region: 'underground', access: 'entrance',
    crew: 4, duration: 14, resources: { timber: 4 }, requires: ['entranceDig'],
    position: new THREE.Vector3(9, 5, 10.6), ground: new THREE.Vector3(9, 0, 12),
    workSpots: [new THREE.Vector3(7, 0, 12), new THREE.Vector3(11, 0, 12), new THREE.Vector3(7, 0, 9), new THREE.Vector3(11, 0, 9)],
    object: canopy, label: 'Raise the snow-shedding entrance canopy'
  });
}

function defineLowerHall(c) {
  const y = WORLD.undergroundY;
  [[-2, -7], [4, -7], [-2, -1], [5, -4]].forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [6.4, 0.14, 5.5], [x, y - 0.05, z], mats.earth, 0);
    c.underground.add(object);
    c.addTask({
      id: `lower-dig-${index}`, group: 'lowerExcavation', region: 'underground', access: 'lower', kind: 'dig', action: 'shovel',
      crew: 4, duration: 17, requires: index < 2 ? ['entranceMasonry', 'entranceFloor'] : [`lower-dig-${index - 2}`],
      position: new THREE.Vector3(x, y, z), ground: new THREE.Vector3(x, y, z),
      workSpots: [new THREE.Vector3(x - 1.5, y, z - 1), new THREE.Vector3(x + 1.5, y, z - 1), new THREE.Vector3(x - 1.5, y, z + 1), new THREE.Vector3(x + 1.5, y, z + 1)],
      object, label: 'Excavate the lower assembly hall'
    });
  });

  [[-3, -7], [4, -7], [-3, -1], [4, -1]].forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [6.7, 0.22, 5.7], [x, y - 0.1, z], undergroundStone, 0.02);
    for (let i = -3; i <= 3; i++) beam(object, [x + i * 0.9, y + 0.03, z - 2.7], [x + i * 0.9, y + 0.03, z + 2.7], 0.018, mats.stoneLight);
    c.underground.add(object);
    c.addTask({
      id: `lower-floor-${index}`, group: 'lowerLining', region: 'underground', access: 'lower',
      crew: 2, duration: 10, resources: { stone: 2 }, requires: ['lowerExcavation'],
      position: new THREE.Vector3(x, y, z), ground: new THREE.Vector3(x, y, z + 1),
      workSpots: [new THREE.Vector3(x - 0.8, y, z), new THREE.Vector3(x + 0.8, y, z)], object, payloadType: 'stone', label: 'Lay the lower hall stone floor'
    });
  });

  const walls = [
    [-5, -7.75, 0.45, 4.5, 'z'], [-5, -0.25, 0.45, 4.5, 'z'],
    [9, -8.5, 0.45, 3, 'z'], [9, -3.5, 0.45, 3, 'z'],
    [2, 2, 14, 0.45, 'x'], [-2.25, -10, 5.5, 0.45, 'x'], [6.25, -10, 5.5, 0.45, 'x']
  ];
  walls.forEach(([x, z, w, d, axis], index) => {
    const object = new THREE.Group();
    const horizontal = axis === 'x';
    for (let course = 0; course < 5; course++) {
      const yy = y + 0.25 + course * 0.52;
      if (horizontal) {
        for (let p = -w / 2; p < w / 2; p += 1.05) stoneBlock(object, [1, 0.48, d], [x + p, yy, z], index + course);
      } else {
        for (let p = -d / 2; p < d / 2; p += 1.05) stoneBlock(object, [w, 0.48, 1], [x, yy, z + p], index + course);
      }
    }
    c.underground.add(object);
    c.addTask({
      id: `lower-wall-${index}`, group: 'lowerLining', region: 'underground', access: 'lower',
      crew: 2, duration: 12, resources: { stone: 3, timber: 1 }, requires: ['lowerExcavation'],
      position: new THREE.Vector3(x, y + 1.4, z), ground: new THREE.Vector3(x, y, z),
      workSpots: [new THREE.Vector3(x - 0.7, y, z + 0.7), new THREE.Vector3(x + 0.7, y, z - 0.7)], object, payloadType: 'stone', label: 'Raise the lower hall retaining walls'
    });
  });

  [[-1.5, -7], [5.5, -7], [-1.5, -1], [5.5, -1]].forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [7, 0.18, 6], [x, y + 3.25, z], c.lowerCeilingMaterial, 0.02);
    for (let beamZ = -2.5; beamZ <= 2.5; beamZ += 1.25) {
      beam(object, [x - 3.4, y + 3.1, z + beamZ], [x + 3.4, y + 3.1, z + beamZ], 0.16, undergroundTimber);
    }
    c.underground.add(object);
    c.addTask({
      id: `lower-ceiling-${index}`, group: 'lowerCeiling', region: 'underground', access: 'lower',
      crew: 2, duration: 10, resources: { timber: 2 }, requires: ['lowerLining'],
      position: new THREE.Vector3(x, y + 3.1, z), ground: new THREE.Vector3(x, y, z),
      workSpots: [new THREE.Vector3(x - 1, y, z), new THREE.Vector3(x + 1, y, z)], object, label: 'Close the insulated lower-hall ceiling'
    });
  });

  [[-4.2, -8.8], [3.8, -8.8], [-4.2, -0.8], [3.8, -0.8]].forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [0.36, 3.1, 0.36], [x, y + 1.55, z], undergroundTimber, 0.035);
    beam(object, [x - 1.7, y + 2.75, z], [x, y + 3.35, z], 0.22, undergroundTimber);
    beam(object, [x, y + 3.35, z], [x + 1.7, y + 2.75, z], 0.22, undergroundTimber);
    box(object, [0.65, 0.25, 0.65], [x, y + 0.15, z], undergroundStone, 0.04);
    c.underground.add(object);
    c.addTask({
      id: `lower-support-${index}`, group: 'lowerSupports', region: 'underground', access: 'lower',
      crew: 4, duration: 14, resources: { timber: 2, stone: 1 }, requires: ['lowerLining'],
      position: new THREE.Vector3(x, y + 1.8, z), ground: new THREE.Vector3(x, y, z + 1),
      workSpots: [new THREE.Vector3(x - 1, y, z), new THREE.Vector3(x + 1, y, z), new THREE.Vector3(x, y, z + 1), new THREE.Vector3(x, y, z - 1)],
      object, label: 'Install insulated supports and ceiling beams'
    });
  });
}

export { roofMaterial };