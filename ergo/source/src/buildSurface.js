import * as THREE from 'three';
import { mats, xrayMaterials, box, beam, cylinder, stoneBlock, addLantern } from './sceneKit.js';
import { WORLD, roofMaterial, roofSnow } from './construction.js';
import { defineEnvelope } from './buildEnvelope.js';

export function defineSurface(c) {
  defineSite(c);
  defineFoundation(c);
  defineFrame(c);
  defineEnvelope(c);
}

function defineSite(c) {
  const survey = new THREE.Group();
  const points = [[-13, 3], [5, 3], [5, -11], [-13, -11], [-13, 3]];
  for (const [x, z] of points) {
    cylinder(survey, 0.045, 0.06, 1, [x, 0.5, z], mats.timberLight, 6);
    box(survey, [0.18, 0.12, 0.04], [x, 0.92, z], mats.red, 0.01);
  }
  survey.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, 0.82, z))),
    new THREE.LineBasicMaterial({ color: 0xb54b40 })
  ));
  for (const [x, z] of [[8, 10], [10, 10], [8, 6], [10, 6]]) cylinder(survey, 0.04, 0.055, 0.8, [x, 0.4, z], mats.timberLight, 6);
  c.site.add(survey);
  c.addTask({
    id: 'survey', group: 'site', kind: 'inspect', action: 'inspect', crew: 3, duration: 9,
    position: new THREE.Vector3(-4, 0, 5), ground: new THREE.Vector3(-4, 0, 5),
    workSpots: [new THREE.Vector3(-7, 0, 4), new THREE.Vector3(-4, 0, 4), new THREE.Vector3(1, 0, 4)],
    object: survey, label: 'Survey and mark the works'
  });
  const clearing = new THREE.Group();
  box(clearing, [18, 0.05, 14], [-4, 0.015, -4], mats.snowLight, 0);
  for (let i = 0; i < 12; i++) {
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + c.random() * 0.3, 0), mats.snowLight);
    mound.position.set(-15 + c.random() * 3, 0.25, -11 + c.random() * 15);
    mound.scale.y = 0.55;
    clearing.add(mound);
  }
  c.site.add(clearing);
  c.addTask({
    id: 'clear', group: 'site', kind: 'dig', action: 'shovel', crew: 4, duration: 13,
    position: new THREE.Vector3(-4, 0, -4), ground: new THREE.Vector3(-4, 0, 2),
    workSpots: [new THREE.Vector3(-9, 0, 0), new THREE.Vector3(-2, 0, 0), new THREE.Vector3(2, 0, -5), new THREE.Vector3(-10, 0, -6)],
    object: clearing, label: 'Clear and level the building plot'
  });
}

function defineFoundation(c) {
  const positions = [];
  for (const x of [-12, -8, -4, 0, 4]) positions.push([x, 2.4], [x, -10.4]);
  positions.push([-12.4, -4], [4.4, -4]);
  positions.forEach(([x, z], index) => {
    const object = new THREE.Group();
    stoneBlock(object, [1.25, 0.42, 1.05], [x, 0.22, z], index);
    stoneBlock(object, [0.96, 0.3, 0.82], [x, 0.56, z], index + 3);
    c.surface.add(object);
    c.addTask({
      id: `foundation-${index}`, group: 'foundation', crew: 2, duration: 8, resources: { stone: 2 }, requires: ['site'],
      position: new THREE.Vector3(x, 0.55, z), ground: new THREE.Vector3(x, 0, z + 1.3),
      workSpots: [new THREE.Vector3(x - 0.75, 0, z + 0.8), new THREE.Vector3(x + 0.75, 0, z + 0.8)],
      object, payloadType: 'stone', label: 'Set stone foundation piers'
    });
  });

  const sills = new THREE.Group();
  beam(sills, [-12.3, 0.78, 2.3], [4.3, 0.78, 2.3], 0.28, mats.timberDark, 0.32);
  beam(sills, [-12.3, 0.78, -10.3], [4.3, 0.78, -10.3], 0.28, mats.timberDark, 0.32);
  c.surface.add(sills);
  c.addTask({
    id: 'sills', group: 'sills', crew: 4, duration: 13, resources: { timber: 4 }, requires: ['foundation'],
    position: new THREE.Vector3(-4, 0.8, -4), ground: new THREE.Vector3(-4, 0, 4),
    workSpots: [new THREE.Vector3(-10, 0.65, 2), new THREE.Vector3(-5, 0.65, 2), new THREE.Vector3(0, 0.65, 2), new THREE.Vector3(3, 0.65, 2)],
    object: sills, label: 'Lay the insulated timber sills'
  });

  const floorSections = [[-9.5, -7.4], [-3.5, -7.4], [2.4, -7.4], [-9.5, -1.4], [-3.5, -1.4], [2.4, -1.4]];
  floorSections.forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [5.7, 0.2, 5.7], [x, 0.78, z], mats.timber, 0.025);
    for (let i = 0; i < 12; i++) box(object, [0.035, 0.025, 5.55], [x - 2.75 + i * 0.5, 0.9, z], mats.timberLight, 0.005);
    c.surface.add(object);
    c.addTask({
      id: `floor-${index}`, group: 'floor', crew: 2, duration: 9, resources: { timber: 2 }, requires: ['sills'],
      position: new THREE.Vector3(x, 0.9, z), ground: new THREE.Vector3(x, 0.9, z + 1.2),
      workSpots: [new THREE.Vector3(x - 0.9, 0.9, z), new THREE.Vector3(x + 0.9, 0.9, z)],
      object, label: 'Lay the workshop floor deck'
    });
  });
}

function defineFrame(c) {
  const posts = [];
  for (const x of [-12.4, -8.1, -4, -0.1, 4.4]) posts.push([x, 2.5], [x, -10.5]);
  posts.forEach(([x, z], index) => {
    const object = new THREE.Group();
    box(object, [0.34, 4.35, 0.34], [x, 2.94, z], mats.timber, 0.035);
    box(object, [0.54, 0.16, 0.54], [x, 0.94, z], mats.timberDark, 0.025);
    beam(object, [x, 4.65, z], [x + (x < -4 ? 1.15 : -1.15), 3.7, z], 0.16, mats.timber);
    c.surface.add(object);
    c.addTask({
      id: `post-${index}`, group: 'frame', crew: index % 5 === 0 ? 4 : 2, duration: 11, resources: { timber: 2 }, requires: ['floor'],
      position: new THREE.Vector3(x, 3, z), ground: new THREE.Vector3(x, WORLD.floorY, z + (z > 0 ? 1.1 : -1.1)),
      workSpots: [new THREE.Vector3(x - 0.65, WORLD.floorY, z), new THREE.Vector3(x + 0.65, WORLD.floorY, z), new THREE.Vector3(x, WORLD.floorY, z + 0.65), new THREE.Vector3(x, WORLD.floorY, z - 0.65)],
      object, label: 'Raise and brace timber posts'
    });
  });

  const segments = [
    [-12.4, -8.1, 2.5], [-8.1, -4, 2.5], [-4, -0.1, 2.5], [-0.1, 4.4, 2.5],
    [-12.4, -8.1, -10.5], [-8.1, -4, -10.5], [-4, -0.1, -10.5], [-0.1, 4.4, -10.5]
  ];
  segments.forEach(([x1, x2, z], index) => {
    const object = new THREE.Group();
    beam(object, [x1, 5.05, z], [x2, 5.05, z], 0.27, mats.timberDark, 0.34);
    c.surface.add(object);
    c.addTask({
      id: `plate-${index}`, group: 'frame', crew: 2, duration: 9, resources: { timber: 1 }, requires: ['floor'],
      position: new THREE.Vector3((x1 + x2) / 2, 5.05, z), ground: new THREE.Vector3((x1 + x2) / 2, WORLD.floorY, z + 1),
      workSpots: [new THREE.Vector3(x1 + 0.4, WORLD.floorY, z), new THREE.Vector3(x2 - 0.4, WORLD.floorY, z)],
      object, label: 'Set wall plates and tie beams'
    });
  });

  for (const [index, z] of [2.5, -10.5].entries()) {
    const object = new THREE.Group();
    beam(object, [-12.4, 5.05, z], [4.4, 5.05, z], 0.25, mats.timberDark, 0.3);
    beam(object, [-12.4, 5.05, z], [-4, 8.1, z], 0.2, mats.timber);
    beam(object, [4.4, 5.05, z], [-4, 8.1, z], 0.2, mats.timber);
    beam(object, [-4, 5.05, z], [-4, 8.1, z], 0.16, mats.timberLight);
    for (const x of [-9.5, -6.8, -1.2, 1.6]) {
      const t = (x + 12.4) / 16.8;
      const top = t < 0.5 ? THREE.MathUtils.lerp(5.05, 8.1, t * 2) : THREE.MathUtils.lerp(8.1, 5.05, (t - 0.5) * 2);
      beam(object, [x, 5.05, z], [x, top, z], 0.1, mats.timberLight);
    }
    const vertices = new Float32Array([-12.25, 5.1, z, 4.25, 5.1, z, -4, 8.0, z]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    const fillMaterial = mats.plaster.clone();
    fillMaterial.side = THREE.DoubleSide;
    xrayMaterials.shell.add(fillMaterial);
    const fill = new THREE.Mesh(geometry, fillMaterial);
    fill.castShadow = true;
    object.add(fill);
    c.surface.add(object);
    c.addTask({
      id: `gable-${index}`, group: 'frame', crew: 4, duration: 14, resources: { timber: 4 }, requires: ['floor'],
      position: new THREE.Vector3(-4, 6, z), ground: new THREE.Vector3(-4, WORLD.floorY, z + (z > 0 ? 1 : -1)),
      workSpots: [new THREE.Vector3(-9, WORLD.floorY, z), new THREE.Vector3(-5, WORLD.floorY, z), new THREE.Vector3(-2, WORLD.floorY, z), new THREE.Vector3(2, WORLD.floorY, z)],
      object, label: 'Close and brace the gable ends'
    });
  }

  for (const [index, z] of [-10.1, -6.8, -3.5, -0.2, 2.2].entries()) {
    const object = new THREE.Group();
    beam(object, [-12.6, 5.12, z], [4.6, 5.12, z], 0.22, mats.timberDark);
    beam(object, [-12.6, 5.12, z], [-4, 8.1, z], 0.2, mats.timber);
    beam(object, [4.6, 5.12, z], [-4, 8.1, z], 0.2, mats.timber);
    beam(object, [-12.6, 5.12, z], [-4, 5.12, z], 0.13, mats.timberLight);
    beam(object, [-4, 5.12, z], [-4, 8.1, z], 0.14, mats.timberLight);
    beam(object, [-8.3, 6.62, z], [-4, 5.12, z], 0.12, mats.timberLight);
    beam(object, [0.3, 6.62, z], [-4, 5.12, z], 0.12, mats.timberLight);
    c.surface.add(object);
    c.addTask({
      id: `truss-${index}`, group: 'roofFrame', crew: 4, duration: 16, resources: { timber: 4 }, requires: ['frame'],
      position: new THREE.Vector3(-4, 6.6, z), ground: new THREE.Vector3(-4, WORLD.floorY, z + 1.3),
      workSpots: [new THREE.Vector3(-11.7, 5.2, z), new THREE.Vector3(3.8, 5.2, z), new THREE.Vector3(-4, WORLD.floorY, z + 1), new THREE.Vector3(-4, WORLD.floorY, z - 1)],
      object, label: 'Raise roof trusses with the four-elf crew'
    });
  }

  const roofBays = [[-10.5, -8.1], [-8.1, -5.7], [-5.7, -3.3], [-3.3, -0.9], [-0.9, 1.5], [1.5, 2.8]];
  roofBays.forEach(([z1, z2], index) => {
    for (const side of [-1, 1]) {
      const object = new THREE.Group();
      const x1 = side < 0 ? -13.2 : -4;
      const x2 = side < 0 ? -4 : 5.2;
      const y1 = side < 0 ? 5.15 : 8.18;
      const y2 = side < 0 ? 8.18 : 5.15;
      const vertices = new Float32Array([x1, y1, z1, x2, y2, z1, x2, y2, z2, x1, y1, z1, x2, y2, z2, x1, y1, z2]);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      const panel = new THREE.Mesh(geometry, roofMaterial);
      panel.castShadow = true;
      panel.receiveShadow = true;
      object.add(panel);
      for (let course = 0; course < 6; course++) {
        const t = course / 6;
        const next = Math.min(1, t + 0.17);
        if (index === 0) {
          beam(object,
            [THREE.MathUtils.lerp(x1, x2, t), THREE.MathUtils.lerp(y1, y2, t) + 0.08, z1],
            [THREE.MathUtils.lerp(x1, x2, next), THREE.MathUtils.lerp(y1, y2, next) + 0.08, z1],
            0.055, roofSnow, 0.07);
        }
        beam(object,
          [THREE.MathUtils.lerp(x1, x2, t), THREE.MathUtils.lerp(y1, y2, t) + 0.08, z2],
          [THREE.MathUtils.lerp(x1, x2, next), THREE.MathUtils.lerp(y1, y2, next) + 0.08, z2],
          0.055, roofSnow, 0.07);
      }
      c.surface.add(object);
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      c.addTask({
        id: `roof-${index}-${side}`, group: 'roof', crew: 2, duration: 10, resources: { timber: 1 }, requires: ['roofFrame'],
        position: new THREE.Vector3(midX, midY, (z1 + z2) / 2), ground: new THREE.Vector3(midX, WORLD.floorY, (z1 + z2) / 2 + 1),
        workSpots: [new THREE.Vector3(midX - 1.1, midY + 0.2, z1 + 0.4), new THREE.Vector3(midX + 1.1, midY - 0.1, z2 - 0.4)],
        object, label: 'Lay insulated roof deck and shingles'
      });
    }
  });
}