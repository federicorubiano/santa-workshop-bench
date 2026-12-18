import * as THREE from 'three';
import { mats, box, beam, cylinder, addLantern } from './sceneKit.js';
import { WORLD, undergroundTimber, undergroundTimberLight } from './construction.js';

export function defineInterior(c) {
  [[-9, -3], [-9, -7], [-4, -8.5], [1, -7], [1, -2.5], [-4, -2]].forEach(([x, z], index) => {
    const object = createWorkbench(x, WORLD.floorY, z, index % 2 === 0 ? 0 : Math.PI / 2, false);
    c.surface.add(object);
    c.addTask({
      id: `bench-${index}`, group: 'furnish', access: 'interior', crew: 2, duration: 11,
      resources: { timber: 2, iron: 1 }, requires: ['glazing', 'roof'],
      position: new THREE.Vector3(x, WORLD.floorY + 0.9, z), ground: new THREE.Vector3(x, WORLD.floorY, z + 1),
      workSpots: [new THREE.Vector3(x - 0.8, WORLD.floorY, z), new THREE.Vector3(x + 0.8, WORLD.floorY, z)], object, label: 'Assemble a fitted toy-making bench'
    });
  });

  const stove = new THREE.Group();
  box(stove, [1.5, 1.55, 1.25], [-9, WORLD.floorY + 0.8, -7], mats.iron, 0.12);
  box(stove, [0.72, 0.52, 0.08], [-9, WORLD.floorY + 0.72, -6.35], mats.black, 0.04);
  const fire = box(stove, [0.48, 0.25, 0.05], [-9, WORLD.floorY + 0.66, -6.29], mats.glass, 0.02);
  fire.castShadow = false;
  cylinder(stove, 0.2, 0.24, 1.4, [-9, WORLD.floorY + 1.95, -7], mats.iron, 10);
  beam(stove, [-9, WORLD.floorY + 2.4, -7], [-9, 6.2, -7], 0.32, mats.iron);
  addLantern(stove, [-8.1, WORLD.floorY + 1.6, -6.5], 0.65);
  c.surface.add(stove);
  c.addTask({
    id: 'stove', group: 'furnish', access: 'interior', crew: 4, duration: 15, resources: { iron: 3, stone: 2 }, requires: ['glazing', 'roof'],
    position: new THREE.Vector3(-9, WORLD.floorY + 0.9, -7), ground: new THREE.Vector3(-8, WORLD.floorY, -6),
    workSpots: [new THREE.Vector3(-10, WORLD.floorY, -6.5), new THREE.Vector3(-8, WORLD.floorY, -6.5), new THREE.Vector3(-10, WORLD.floorY, -8), new THREE.Vector3(-8, WORLD.floorY, -8)],
    object: stove, payloadType: 'iron', label: 'Install the workshop heating stove'
  });

  [[-11.8, -4], [3.6, -4], [-4, -10], [3.5, -9.5]].forEach(([x, z], index) => {
    const object = new THREE.Group();
    for (let level = 0; level < 3; level++) box(object, [2.2, 0.12, 0.65], [x, WORLD.floorY + 0.55 + level * 0.72, z], mats.timberLight, 0.02);
    beam(object, [x - 0.9, WORLD.floorY, z], [x - 0.9, WORLD.floorY + 2.2, z], 0.09, mats.timberDark);
    beam(object, [x + 0.9, WORLD.floorY, z], [x + 0.9, WORLD.floorY + 2.2, z], 0.09, mats.timberDark);
    c.surface.add(object);
    c.addTask({
      id: `shelf-${index}`, group: 'furnish', access: 'interior', crew: 2, duration: 8, resources: { timber: 1 }, requires: ['glazing', 'roof'],
      position: new THREE.Vector3(x, WORLD.floorY + 1.1, z), ground: new THREE.Vector3(x, WORLD.floorY, z + 1),
      workSpots: [new THREE.Vector3(x - 0.7, WORLD.floorY, z + 0.8), new THREE.Vector3(x + 0.7, WORLD.floorY, z + 0.8)], object, label: 'Fit material and tool shelving'
    });
  });

  const toolWall = new THREE.Group();
  box(toolWall, [3.4, 1.8, 0.12], [-4, WORLD.floorY + 2.1, -10.7], mats.timberDark, 0.02);
  for (let i = 0; i < 8; i++) {
    const x = -5.35 + i * 0.39;
    if (i % 3 === 0) {
      beam(toolWall, [x, WORLD.floorY + 1.55, -10.55], [x, WORLD.floorY + 2.5, -10.55], 0.045, mats.iron);
      box(toolWall, [0.2, 0.15, 0.1], [x, WORLD.floorY + 2.55, -10.55], mats.iron, 0.015);
    } else cylinder(toolWall, 0.035, 0.035, 0.85, [x, WORLD.floorY + 2, -10.5], mats.timberLight, 6);
  }
  c.surface.add(toolWall);
  c.addTask({
    id: 'tool-wall', group: 'furnish', access: 'interior', crew: 2, duration: 9, resources: { iron: 2, timber: 1 }, requires: ['glazing', 'roof'],
    position: new THREE.Vector3(-4, WORLD.floorY + 2, -10.5), ground: new THREE.Vector3(-4, WORLD.floorY, -9.3),
    workSpots: [new THREE.Vector3(-5, WORLD.floorY, -9.5), new THREE.Vector3(-3, WORLD.floorY, -9.5)], object: toolWall, label: 'Hang the shared tool wall'
  });

  for (const [index, position] of [[0, [-4, 4.4, -3]], [1, [-4, 4.4, -9]]]) {
    const lantern = addLantern(c.surface, position, 0.9);
    c.addTask({
      id: `interior-lantern-${index}`, group: 'furnish', access: 'interior', crew: 1, duration: 6,
      resources: { glass: 1, iron: 1 }, requires: ['glazing', 'roof'],
      position: new THREE.Vector3(...position), ground: new THREE.Vector3(position[0], WORLD.floorY, position[2] + 1),
      workSpots: [new THREE.Vector3(position[0], WORLD.floorY, position[2] + 1)], object: lantern, payloadType: 'glass', label: 'Fit warm task lighting'
    });
  }

  [[-2, -4], [3, -4], [-2, -8], [4, -7]].forEach(([x, z], index) => {
    const object = createWorkbench(x, WORLD.undergroundY, z, index % 2 ? Math.PI / 2 : 0, true);
    c.underground.add(object);
    c.addTask({
      id: `lower-bench-${index}`, group: 'lowerFit', region: 'underground', access: 'lower', crew: 2, duration: 10,
      resources: { timber: 2, iron: 1 }, requires: ['lowerSupports', 'lowerCeiling'],
      position: new THREE.Vector3(x, WORLD.undergroundY + 0.9, z), ground: new THREE.Vector3(x, WORLD.undergroundY, z + 1),
      workSpots: [new THREE.Vector3(x - 0.8, WORLD.undergroundY, z), new THREE.Vector3(x + 0.8, WORLD.undergroundY, z)], object, label: 'Fit the lower assembly benches'
    });
  });

  for (const [index, [x, z]] of [[-3, -2], [5, -2], [-3, -8], [5, -8]].entries()) {
    const lantern = new THREE.Group();
    beam(lantern, [x, WORLD.undergroundY + 3.18, z], [x, WORLD.undergroundY + 2.9, z], 0.035, mats.iron);
    const fixture = addLantern(lantern, [x, WORLD.undergroundY + 2.72, z], 1.1);
    c.underground.add(lantern);
    c.addTask({
      id: `lower-lantern-${index}`, group: 'lowerFit', region: 'underground', access: 'lower', crew: 1, duration: 6,
      resources: { glass: 1, iron: 1 }, requires: ['lowerSupports', 'lowerCeiling'],
      position: new THREE.Vector3(x, WORLD.undergroundY + 2.5, z), ground: new THREE.Vector3(x, WORLD.undergroundY, z),
      workSpots: [new THREE.Vector3(x, WORLD.undergroundY, z + 0.7)], object: lantern, payloadType: 'glass', label: 'Light the lower assembly stations'
    });
  }

  const track = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.8, WORLD.undergroundY + 0.12, -2.5),
    new THREE.Vector3(5.5, WORLD.undergroundY + 0.12, -2.5),
    new THREE.Vector3(6.3, WORLD.undergroundY + 0.12, -6.5),
    new THREE.Vector3(-3.8, WORLD.undergroundY + 0.12, -8.8),
    new THREE.Vector3(-4.3, WORLD.undergroundY + 0.12, -5)
  ], true);
  track.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 100, 0.035, 6, true), mats.iron));
  c.underground.add(track);
  c.addTask({
    id: 'toy-track', group: 'lowerFit', region: 'underground', access: 'lower', crew: 2, duration: 10,
    resources: { iron: 2, timber: 1 }, requires: ['lowerSupports', 'lowerCeiling'], position: new THREE.Vector3(1, WORLD.undergroundY + 0.1, -5),
    ground: new THREE.Vector3(1, WORLD.undergroundY, -4), workSpots: [new THREE.Vector3(0, WORLD.undergroundY, -4), new THREE.Vector3(2, WORLD.undergroundY, -4)],
    object: track, payloadType: 'iron', label: 'Lay the toy test track'
  });

  const toyLocations = [
    { access: 'west', region: 'underground', position: new THREE.Vector3(-14.7, WORLD.undergroundY, -4), type: 'horse' },
    { access: 'west', region: 'underground', position: new THREE.Vector3(-14, WORLD.undergroundY, -6), type: 'blocks' },
    { access: 'north', region: 'underground', position: new THREE.Vector3(2, WORLD.undergroundY, -17.4), type: 'dolls' },
    { access: 'north', region: 'underground', position: new THREE.Vector3(3.8, WORLD.undergroundY, -17.4), type: 'balls' },
    { access: 'lower', region: 'underground', position: new THREE.Vector3(-2.8, WORLD.undergroundY, -6), type: 'train' },
    { access: 'lower', region: 'underground', position: new THREE.Vector3(4.5, WORLD.undergroundY, -2), type: 'crates' },
    { access: 'interior', region: 'surface', position: new THREE.Vector3(-4, WORLD.floorY, -4.5), type: 'horse' },
    { access: 'interior', region: 'surface', position: new THREE.Vector3(2.8, WORLD.floorY, -8.8), type: 'crates' }
  ];
  toyLocations.forEach((location, index) => {
    const object = createToySet(location.type, location.position, location.region === 'underground');
    (location.region === 'underground' ? c.underground : c.surface).add(object);
    c.addTask({
      id: `toys-${index}`, group: 'stocking', region: location.region, access: location.access,
      crew: 2, duration: 10, resources: { toys: 2 }, requires: ['vaultAFit', 'vaultBFit', 'furnish', 'lowerFit'],
      position: location.position.clone().add(new THREE.Vector3(0, 0.8, 0)), ground: location.position.clone(),
      workSpots: [location.position.clone().add(new THREE.Vector3(-0.7, 0, 0.5)), location.position.clone().add(new THREE.Vector3(0.7, 0, -0.5))],
      object, payloadType: 'toys', label: 'Stock and quality-check the toys'
    });
  });

  for (const [index, access, region] of [[0, 'interior', 'surface'], [1, 'lower', 'underground']]) {
    const position = region === 'surface' ? new THREE.Vector3(-7.8, WORLD.floorY, -7) : new THREE.Vector3(6.5, WORLD.undergroundY, -7.5);
    const object = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.black);
      coal.position.set(position.x + i % 3 * 0.24, position.y + 0.2 + Math.floor(i / 3) * 0.18, position.z + i % 2 * 0.2);
      object.add(coal);
    }
    box(object, [1, 0.14, 0.75], [position.x + 0.2, position.y + 0.07, position.z + 0.1], mats.iron, 0.02);
    (region === 'surface' ? c.surface : c.underground).add(object);
    c.addTask({
      id: `coal-${index}`, group: 'stocking', region, access, crew: 1, duration: 7, resources: { coal: 2 },
      requires: ['furnish', 'lowerFit'], position: position.clone().add(new THREE.Vector3(0, 0.3, 0)), ground: position,
      workSpots: [position.clone().add(new THREE.Vector3(0.6, 0, 0.5))], object, payloadType: 'coal', label: 'Stock coal for the workshop stoves'
    });
  }

  const sign = createSign();
  c.surface.add(sign);
  c.addTask({
    id: 'workshop-sign', group: 'finishing', access: 'surface', crew: 2, duration: 8, resources: { timber: 1, iron: 1 }, requires: ['stocking'],
    position: new THREE.Vector3(-4, 4.6, 2.4), ground: new THREE.Vector3(-4, 0, 4.5),
    workSpots: [new THREE.Vector3(-5, 0, 4), new THREE.Vector3(-3, 0, 4)], object: sign, label: 'Hang the North Pole workshop sign'
  });

  const wreath = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.16, 8, 20), mats.leaf);
  ring.position.set(-2.05, 3.25, 2.62);
  wreath.add(ring);
  const bow = box(wreath, [0.65, 0.22, 0.12], [-2.05, 2.7, 2.62], mats.red, 0.04);
  bow.rotation.z = 0.15;
  c.surface.add(wreath);
  c.addTask({
    id: 'wreath', group: 'finishing', access: 'surface', crew: 1, duration: 6, resources: { toys: 1 }, requires: ['stocking'],
position: new THREE.Vector3(-2.05, 3.2, 2.3), ground: new THREE.Vector3(-2.05, 0, 4),
      workSpots: [new THREE.Vector3(-2.05, 0, 4)], object: wreath, payloadType: 'toys', label: 'Hang the winter wreath'
  });

  const star = createStar();
  c.surface.add(star);
  c.addTask({
    id: 'final-inspection', group: 'finishing', kind: 'inspect', action: 'inspect', crew: 4, duration: 12, requires: ['stocking'],
    position: new THREE.Vector3(-4, 6.6, 2.4), ground: new THREE.Vector3(-4, 0, 5),
    workSpots: [new THREE.Vector3(-7, 0, 4.5), new THREE.Vector3(-4, 0, 4.5), new THREE.Vector3(-1, 0, 4.5), new THREE.Vector3(2, 0, 4.5)],
    object: star, label: 'Complete the final workshop inspection'
  });
}

function createWorkbench(x, y, z, rotation = 0, underground = false) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  const timber = underground ? undergroundTimber : mats.timber;
  const light = underground ? undergroundTimberLight : mats.timberLight;
  box(group, [2.4, 0.18, 1.05], [0, 0.92, 0], light, 0.035);
  for (const dx of [-0.95, 0.95]) for (const dz of [-0.36, 0.36]) box(group, [0.16, 0.9, 0.16], [dx, 0.45, dz], timber, 0.025);
  box(group, [0.3, 0.28, 0.32], [-0.75, 1.14, 0], mats.iron, 0.035);
  beam(group, [0.35, 1.05, 0.35], [1.05, 1.55, 0.35], 0.045, mats.iron);
  box(group, [0.12, 0.38, 0.12], [1.05, 1.55, 0.35], mats.timberLight, 0.02);
  box(group, [0.45, 0.16, 0.3], [0.25, 1.08, -0.15], mats.toyBlue, 0.025);
  return group;
}

function createToySet(type, position, underground) {
  const group = new THREE.Group();
  group.position.copy(position);
  const timber = underground ? undergroundTimber : mats.timberLight;
  if (type === 'horse') {
    box(group, [1.15, 0.18, 0.35], [0, 0.75, 0], timber, 0.06);
    for (const x of [-0.4, 0.4]) for (const z of [-0.25, 0.25]) cylinder(group, 0.04, 0.04, 0.65, [x, 0.35, z], timber, 6);
    box(group, [0.28, 0.48, 0.3], [0.48, 1.0, 0], mats.toyRed, 0.04);
    box(group, [0.26, 0.26, 0.3], [0.48, 1.32, 0], mats.toyYellow, 0.04);
  } else if (type === 'blocks') {
    for (let i = 0; i < 9; i++) box(group, [0.32, 0.32, 0.32], [i % 3 * 0.34 - 0.34, 0.18 + Math.floor(i / 3) * 0.33, 0], [mats.toyRed, mats.toyBlue, mats.toyYellow][i % 3], 0.025);
  } else if (type === 'dolls') {
    for (let i = 0; i < 5; i++) {
      cylinder(group, 0.13, 0.18, 0.4, [i * 0.35 - 0.7, 0.25, 0], i % 2 ? mats.toyPink : mats.toyBlue, 8);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mats.snowLight);
      head.position.set(i * 0.35 - 0.7, 0.56, 0);
      group.add(head);
    }
  } else if (type === 'balls') {
    for (let i = 0; i < 7; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), [mats.toyRed, mats.toyBlue, mats.toyYellow][i % 3]);
      ball.position.set(i % 3 * 0.4 - 0.4, 0.2 + Math.floor(i / 3) * 0.28, i % 2 * 0.3);
      group.add(ball);
    }
  } else if (type === 'train') {
    for (let i = 0; i < 4; i++) {
      box(group, [0.58, 0.28, 0.4], [i * 0.65 - 1, 0.25, 0], i === 0 ? mats.iron : [mats.toyRed, mats.toyBlue, mats.toyYellow][i % 3], 0.035);
      for (const x of [-0.2, 0.2]) cylinder(group, 0.1, 0.1, 0.08, [i * 0.65 - 1 + x, 0.1, 0.22], mats.black, 10).rotation.x = Math.PI / 2;
    }
  } else {
    for (let i = 0; i < 4; i++) {
      box(group, [0.75, 0.55, 0.7], [i % 2 * 0.8 - 0.4, 0.3 + Math.floor(i / 2) * 0.58, 0], timber, 0.025);
      box(group, [0.78, 0.06, 0.72], [i % 2 * 0.8 - 0.4, 0.58 + Math.floor(i / 2) * 0.58, 0], mats.red, 0.015);
    }
  }
  group.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  return group;
}

function createSign() {
  const group = new THREE.Group();
  box(group, [4.4, 0.82, 0.16], [-4, 4.55, 2.3], mats.timberDark, 0.05);
  if (typeof document === 'undefined') return group;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 144;
  const context = canvas.getContext('2d');
  context.fillStyle = '#38271f';
  context.fillRect(0, 0, 768, 144);
  context.strokeStyle = '#d7ad4b';
  context.lineWidth = 8;
  context.strokeRect(8, 8, 752, 128);
  context.fillStyle = '#f1d58b';
  context.font = '600 54px Georgia';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText("SANTA'S WORKSHOP", 384, 75);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.66), new THREE.MeshBasicMaterial({ map: texture }));
  face.position.set(-4, 4.55, 2.39);
  group.add(face);
  return group;
}

function createStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 === 0 ? 0.72 : 0.32;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  const star = new THREE.Mesh(geometry, mats.gold);
  star.position.set(-4, 7.25, 2.65);
  star.castShadow = true;
  return star;
}

export { createWorkbench };