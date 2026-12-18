import * as THREE from 'three';
import { mats, box, beam, stoneBlock, roofPanel, addLantern } from './sceneKit.js';
import { WORLD, roofMaterial } from './construction.js';

export function defineEnvelope(c) {
  const bays = [
    { x: -10.25, z: 2.5, w: 4.1, axis: 'x', window: true },
    { x: -6.05, z: 2.5, w: 3.9, axis: 'x', door: true },
    { x: -2.05, z: 2.5, w: 3.7, axis: 'x' },
    { x: 2.15, z: 2.5, w: 4.1, axis: 'x', window: true },
    { x: -10.25, z: -10.5, w: 4.1, axis: 'x', window: true },
    { x: -6.05, z: -10.5, w: 3.9, axis: 'x' },
    { x: -2.05, z: -10.5, w: 3.7, axis: 'x' },
    { x: 2.15, z: -10.5, w: 4.1, axis: 'x', window: true },
    { x: -12.4, z: -7.2, w: 5.7, axis: 'z' },
    { x: -12.4, z: -1.3, w: 5.7, axis: 'z' },
    { x: 4.4, z: -7.2, w: 5.7, axis: 'z' },
    { x: 4.4, z: -1.3, w: 5.7, axis: 'z' }
  ];
  bays.forEach((bay, index) => {
    const object = new THREE.Group();
    const horizontal = bay.axis === 'x';
    const length = bay.w + 0.25;
    const addPanel = (along, y, width, height) => {
      const size = horizontal ? [width, height, 0.18] : [0.18, height, width];
      const position = horizontal ? [bay.x + along, y, bay.z] : [bay.x, y, bay.z + along];
      box(object, size, position, mats.plaster, 0.02);
    };
    if (bay.window) {
      addPanel(-length * 0.32, 2.9, length * 0.34, 3.8);
      addPanel(length * 0.32, 2.9, length * 0.34, 3.8);
      addPanel(0, 1.48, length * 0.34, 0.95);
      addPanel(0, 4.35, length * 0.34, 0.95);
      addPanel(0, 3.72, length, 0.14);
      addPanel(0, 2.02, length, 0.14);
    } else if (bay.door) {
      addPanel(-length * 0.4, 2.9, length * 0.18, 3.8);
      addPanel(length * 0.4, 2.9, length * 0.18, 3.8);
      addPanel(0, 4.35, length * 0.64, 0.95);
    } else {
      addPanel(0, 2.92, length, 3.82);
      for (let p = -length / 2 + 0.45; p < length / 2; p += 0.72) addPanel(p, 2.92, 0.09, 3.85);
    }
    if (!bay.door) {
      const size = horizontal ? [length, 0.55, 0.28] : [0.28, 0.55, length];
      box(object, size, [bay.x, 1.15, bay.z], mats.stoneDark, 0.025);
    }
    c.surface.add(object);
    const target = new THREE.Vector3(bay.x, 2.8, bay.z);
    const ground = horizontal
      ? new THREE.Vector3(bay.x, WORLD.floorY, bay.z + (bay.z > 0 ? 1 : -1))
      : new THREE.Vector3(bay.x + (bay.x > 0 ? 1 : -1), WORLD.floorY, bay.z);
    c.addTask({
      id: `wall-${index}`, group: 'walls', crew: 2, duration: 11, resources: { timber: 1 }, requires: ['frame'],
      position: target, ground, workSpots: [ground.clone().add(new THREE.Vector3(-0.6, 0, 0)), ground.clone().add(new THREE.Vector3(0.6, 0, 0))],
      object, label: 'Fit timber studs and insulated wall panels'
    });

    if (bay.window) {
      const windowObject = new THREE.Group();
      const frame = new THREE.Group();
      frame.position.set(bay.x, 2.95, bay.z);
      frame.rotation.y = horizontal ? 0 : Math.PI / 2;
      box(frame, [1.85, 1.75, 0.16], [0, 0, 0], mats.timberDark, 0.025);
      box(frame, [1.48, 1.38, 0.18], [0, 0, 0.02], mats.glass, 0.015);
      beam(frame, [0, -0.75, 0.12], [0, 0.75, 0.12], 0.07, mats.timberLight);
      beam(frame, [-0.78, 0, 0.12], [0.78, 0, 0.12], 0.07, mats.timberLight);
      box(frame, [2.1, 0.12, 0.42], [0, -0.95, 0.08], mats.timberLight, 0.025);
      windowObject.add(frame);
      c.surface.add(windowObject);
      c.addTask({
        id: `window-${index}`, group: 'glazing', crew: 2, duration: 10, resources: { glass: 2, iron: 1 }, requires: ['walls'],
        position: new THREE.Vector3(bay.x, 2.95, bay.z), ground: ground.clone(),
        workSpots: [ground.clone().add(new THREE.Vector3(-0.6, 0, 0)), ground.clone().add(new THREE.Vector3(0.6, 0, 0))],
        object: windowObject, payloadType: 'glass', label: 'Glaze and seal the windows'
      });
    }

    if (bay.door) {
      const doorObject = new THREE.Group();
      box(doorObject, [0.18, 3.4, 0.35], [-3.0, 2.45, 2.5], mats.timberDark, 0.025);
      box(doorObject, [0.18, 3.4, 0.35], [-1.1, 2.45, 2.5], mats.timberDark, 0.025);
      beam(doorObject, [-3.0, 4.12, 2.5], [-1.1, 4.12, 2.5], 0.18, mats.timberDark);
      const leftDoor = new THREE.Group();
      leftDoor.position.set(-2.95, 2.4, 2.55);
      leftDoor.rotation.y = -1.85;
      box(leftDoor, [0.92, 2.85, 0.12], [0.46, 0, 0], mats.timberLight, 0.035);
      for (let p = 0.15; p < 0.9; p += 0.19) box(leftDoor, [0.035, 2.7, 0.03], [p, 0, 0.08], mats.iron, 0.005);
      doorObject.add(leftDoor);
      const rightDoor = new THREE.Group();
      rightDoor.position.set(-1.15, 2.4, 2.55);
      rightDoor.rotation.y = 1.85;
      box(rightDoor, [0.92, 2.85, 0.12], [-0.46, 0, 0], mats.timberLight, 0.035);
      doorObject.add(rightDoor);
      addLantern(doorObject, [-3.4, 3.4, 3], 0.8);
      addLantern(doorObject, [-0.7, 3.4, 3], 0.8);
      c.surface.add(doorObject);
      c.addTask({
        id: 'main-door', group: 'glazing', crew: 2, duration: 11, resources: { timber: 1, iron: 1 }, requires: ['walls'],
        position: new THREE.Vector3(-2.05, 2.4, 2.5), ground: new THREE.Vector3(-2.05, 0, 4.5),
        workSpots: [new THREE.Vector3(-3, 0, 4), new THREE.Vector3(-1, 0, 4)], object: doorObject, label: 'Hang insulated entrance doors'
      });
    }
  });

  const porch = new THREE.Group();
  box(porch, [4.2, 0.28, 2], [-2.05, 0.45, 4], mats.stoneDark, 0.04);
  box(porch, [4.8, 0.18, 0.75], [-2.05, 0.18, 5.1], mats.stoneLight, 0.03);
  beam(porch, [-4.05, 0.65, 4.5], [-4.05, 4.4, 4.5], 0.15, mats.timberDark);
  beam(porch, [-0.05, 0.65, 4.5], [-0.05, 4.4, 4.5], 0.15, mats.timberDark);
  beam(porch, [-4.35, 4.4, 4.5], [0.25, 4.4, 4.5], 0.18, mats.timberDark);
  roofPanel(porch, -4.35, -2.05, 4.45, 5.35, 3.2, 4.8, roofMaterial);
  roofPanel(porch, -2.05, 0.25, 5.35, 4.45, 3.2, 4.8, roofMaterial);
  c.surface.add(porch);
  c.addTask({
    id: 'porch', group: 'exterior', crew: 2, duration: 11, resources: { timber: 2, stone: 1 }, requires: ['glazing'],
position: new THREE.Vector3(-2.05, 2.2, 4.2), ground: new THREE.Vector3(-2.05, 0, 5.8),
      workSpots: [new THREE.Vector3(-3.5, 0, 5.3), new THREE.Vector3(-0.6, 0, 5.3)], object: porch, label: 'Build the sheltered front porch'
  });

  const chimney = new THREE.Group();
  for (let i = 0; i < 8; i++) stoneBlock(chimney, [1.15, 0.42, 0.95], [-9, 6.4 + i * 0.4, -7], i);
  box(chimney, [1.38, 0.18, 1.16], [-9, 9.55, -7], mats.stoneDark, 0.035);
  box(chimney, [0.74, 0.06, 0.58], [-9, 9.67, -7], mats.black, 0);
  c.surface.add(chimney);
  c.addTask({
    id: 'chimney', group: 'exterior', crew: 2, duration: 13, resources: { stone: 4 }, requires: ['roof'],
    position: new THREE.Vector3(-9, 7.6, -7), ground: new THREE.Vector3(-9, WORLD.floorY, -5.5),
    workSpots: [new THREE.Vector3(-9.6, 7, -7), new THREE.Vector3(-8.4, 7.4, -7)], object: chimney, payloadType: 'stone', label: 'Raise the insulated masonry chimney'
  });
}