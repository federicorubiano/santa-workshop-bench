import * as THREE from 'three';
import { mats, xrayMaterials, box, beam, stoneBlock, addLantern } from './sceneKit.js';
import { WORLD, undergroundTimber, undergroundStone } from './construction.js';

function archShell(cx, cz, width, depth, springY, rise, material) {
  const across = 12;
  const along = Math.max(2, Math.ceil(depth / 1.2));
  const positions = [];
  const indices = [];
  for (let j = 0; j <= along; j++) {
    const z = cz - depth / 2 + depth * j / along;
    for (let i = 0; i <= across; i++) {
      const angle = Math.PI * i / across;
      positions.push(cx + Math.cos(angle) * width / 2, springY + Math.sin(angle) * rise, z);
    }
  }
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < across; i++) {
      const a = j * (across + 1) + i;
      const b = a + across + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shellMaterial = material.clone();
  shellMaterial.side = THREE.DoubleSide;
  xrayMaterials.roof.add(shellMaterial);
  const mesh = new THREE.Mesh(geometry, shellMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function defineBranches(c) {
  defineWest(c);
  defineNorth(c);
}

function defineWest(c) {
  const y = WORLD.undergroundY;
  for (let i = 0; i < 2; i++) {
    const x = -7 - i * 2.2;
    const object = new THREE.Group();
    box(object, [2.2, 0.15, 3], [x, y - 0.08, -4], mats.earth, 0);
    c.underground.add(object);
    c.addTask({
      id: `west-dig-${i}`, group: 'westDig', region: 'underground', access: 'west', kind: 'dig', action: 'shovel',
      crew: 4, duration: 15, requires: i === 0 ? ['lowerLining'] : ['west-dig-0'],
      position: new THREE.Vector3(x, y, -4), ground: new THREE.Vector3(x, y, -4),
      workSpots: [new THREE.Vector3(x - 0.6, y, -4.8), new THREE.Vector3(x + 0.6, y, -4.8), new THREE.Vector3(x - 0.6, y, -3.2), new THREE.Vector3(x + 0.6, y, -3.2)],
      object, label: 'Drive the west tunnel heading'
    });
  }
  for (let i = 0; i < 3; i++) {
    const x = -5.8 - i * 1.7;
    const object = new THREE.Group();
    box(object, [1.65, 0.2, 3.1], [x, y - 0.1, -4], undergroundStone, 0.02);
    object.add(archShell(x, -4, 3.05, 1.6, y + 2.35, 0.72, undergroundStone));
    for (const z of [-5.45, -2.55]) {
      for (let course = 0; course < 4; course++) stoneBlock(object, [1.55, 0.5, 0.42], [x, y + 0.25 + course * 0.5, z], i + course);
      beam(object, [x - 0.7, y + 0.3, z], [x - 0.7, y + 2.4, z], 0.14, undergroundTimber);
      beam(object, [x + 0.7, y + 0.3, z], [x + 0.7, y + 2.4, z], 0.14, undergroundTimber);
    }
    for (let a = 1; a <= 5; a++) {
      const t = a / 5;
      const previous = (a - 1) / 5;
      beam(object,
        [x, y + 2.35 + Math.sin(previous * Math.PI) * 0.72, THREE.MathUtils.lerp(-5.4, -2.6, previous)],
        [x, y + 2.35 + Math.sin(t * Math.PI) * 0.72, THREE.MathUtils.lerp(-5.4, -2.6, t)],
        0.15, undergroundTimber);
    }
    c.underground.add(object);
    c.addTask({
      id: `west-line-${i}`, group: 'westLine', region: 'underground', access: 'west',
      crew: 2, duration: 11, resources: { stone: 2, timber: 1 }, requires: ['westDig'],
      position: new THREE.Vector3(x, y + 1.2, -4), ground: new THREE.Vector3(x, y, -4),
      workSpots: [new THREE.Vector3(x, y, -4.7), new THREE.Vector3(x, y, -3.3)], object, payloadType: 'stone', label: 'Line and rib the west tunnel'
    });
  }
  defineVault(c, 'west', 'westLine');
}

function defineNorth(c) {
  const y = WORLD.undergroundY;
  for (let i = 0; i < 2; i++) {
    const z = -12 - i * 2.2;
    const object = new THREE.Group();
    box(object, [3, 0.15, 2.2], [2, y - 0.08, z], mats.earth, 0);
    c.underground.add(object);
    c.addTask({
      id: `north-dig-${i}`, group: 'northDig', region: 'underground', access: 'north', kind: 'dig', action: 'shovel',
      crew: 4, duration: 15, requires: i === 0 ? ['lowerLining'] : ['north-dig-0'],
      position: new THREE.Vector3(2, y, z), ground: new THREE.Vector3(2, y, z),
      workSpots: [new THREE.Vector3(1.2, y, z - 0.6), new THREE.Vector3(2.8, y, z - 0.6), new THREE.Vector3(1.2, y, z + 0.6), new THREE.Vector3(2.8, y, z + 0.6)],
      object, label: 'Drive the north tunnel heading'
    });
  }
  for (let i = 0; i < 3; i++) {
    const z = -11.3 - i * 1.45;
    const object = new THREE.Group();
    box(object, [3.1, 0.2, 1.45], [2, y - 0.1, z], undergroundStone, 0.02);
    object.add(archShell(2, z, 3.0, 1.4, y + 2.35, 0.72, undergroundStone));
    for (const x of [0.55, 3.45]) {
      for (let course = 0; course < 4; course++) stoneBlock(object, [0.42, 0.5, 1.35], [x, y + 0.25 + course * 0.5, z], i + course);
      beam(object, [x, y + 0.3, z - 0.6], [x, y + 2.4, z - 0.6], 0.14, undergroundTimber);
      beam(object, [x, y + 0.3, z + 0.6], [x, y + 2.4, z + 0.6], 0.14, undergroundTimber);
    }
    for (let a = 1; a <= 5; a++) {
      const t = a / 5;
      const previous = (a - 1) / 5;
      beam(object,
        [THREE.MathUtils.lerp(0.6, 3.4, previous), y + 2.35 + Math.sin(previous * Math.PI) * 0.72, z],
        [THREE.MathUtils.lerp(0.6, 3.4, t), y + 2.35 + Math.sin(t * Math.PI) * 0.72, z],
        0.15, undergroundTimber);
    }
    c.underground.add(object);
    c.addTask({
      id: `north-line-${i}`, group: 'northLine', region: 'underground', access: 'north',
      crew: 2, duration: 11, resources: { stone: 2, timber: 1 }, requires: ['northDig'],
      position: new THREE.Vector3(2, y + 1.2, z), ground: new THREE.Vector3(2, y, z),
      workSpots: [new THREE.Vector3(1.2, y, z), new THREE.Vector3(2.8, y, z)], object, payloadType: 'stone', label: 'Line and rib the north tunnel'
    });
  }
  defineVault(c, 'north', 'northLine');
}

function defineVault(c, branch, requiredGroup) {
  const y = WORLD.undergroundY;
  const west = branch === 'west';
  const group = west ? 'vaultA' : 'vaultB';
  const fitGroup = west ? 'vaultAFit' : 'vaultBFit';
  const center = west ? new THREE.Vector3(-14, y, -4) : new THREE.Vector3(2, y, -17.5);
  const width = west ? 6 : 8;
  const depth = west ? 8 : 5;
  const walls = [
    [-width / 2, 0, 0.45, depth, 'z'], [width / 2, 0, 0.45, depth, 'z'],
    [0, -depth / 2, width, 0.45, 'x'], [0, depth / 2, width, 0.45, 'x']
  ];
  walls.forEach(([dx, dz, w, d, axis], index) => {
    const x = center.x + dx;
    const z = center.z + dz;
    const object = new THREE.Group();
    const hasDoor = west ? index === 1 : index === 2;
    if (axis === 'x') {
      for (let course = 0; course < 5; course++) {
        if (hasDoor) {
          stoneBlock(object, [w * 0.32, 0.48, d], [x - w * 0.34, y + 0.24 + course * 0.5, z], index + course);
          stoneBlock(object, [w * 0.32, 0.48, d], [x + w * 0.34, y + 0.24 + course * 0.5, z], index + course + 1);
          if (course > 3) stoneBlock(object, [w * 0.35, 0.48, d], [x, y + 0.24 + course * 0.5, z], index + course);
        } else {
          for (let p = -w / 2; p < w / 2; p += 1.05) stoneBlock(object, [1, 0.48, d], [x + p, y + 0.24 + course * 0.5, z], index + course);
        }
      }
    } else {
      for (let course = 0; course < 5; course++) {
        for (let p = -d / 2; p < d / 2; p += 1.05) stoneBlock(object, [w, 0.48, 1], [x, y + 0.24 + course * 0.5, z + p], index + course);
      }
    }
    c.underground.add(object);
    c.addTask({
      id: `${branch}-vault-wall-${index}`, group, region: 'underground', access: branch,
      crew: 2, duration: 12, resources: { stone: 3 }, requires: [requiredGroup],
      position: new THREE.Vector3(x, y + 1.3, z), ground: new THREE.Vector3(x, y, z),
      workSpots: [new THREE.Vector3(x - 0.6, y, z + 0.6), new THREE.Vector3(x + 0.6, y, z - 0.6)], object, payloadType: 'stone',
      label: west ? 'Build the west toy vault masonry' : 'Build the north toy vault masonry'
    });
  });

  const floor = new THREE.Group();
  box(floor, [width, 0.22, depth], [center.x, y - 0.1, center.z], undergroundStone, 0.02);
  for (let i = 0; i < 8; i++) {
    const p = -width / 2 + (i + 0.5) * width / 8;
    beam(floor, [p, y + 0.02, center.z - depth / 2], [p, y + 0.02, center.z + depth / 2], 0.018, mats.stoneLight);
  }
  c.underground.add(floor);
  c.addTask({
    id: `${branch}-vault-floor`, group, region: 'underground', access: branch,
    crew: 2, duration: 10, resources: { stone: 2 }, requires: [requiredGroup],
    position: new THREE.Vector3(center.x, y, center.z), ground: new THREE.Vector3(center.x, y, center.z + 1),
    workSpots: [new THREE.Vector3(center.x - 1, y, center.z), new THREE.Vector3(center.x + 1, y, center.z)], object: floor, payloadType: 'stone',
    label: 'Lay the dry, insulated vault floor'
  });

  const roof = new THREE.Group();
  roof.add(archShell(center.x, center.z, width, depth, y + 2.45, 1.2, undergroundStone));
  for (let rib = 0; rib < 4; rib++) {
    const z = center.z - depth / 2 + 0.6 + rib * (depth - 1.2) / 3;
    for (let a = 1; a <= 6; a++) {
      const t0 = (a - 1) / 6;
      const t1 = a / 6;
      beam(roof,
        [center.x - width / 2 + t0 * width, y + 2.45 + Math.sin(t0 * Math.PI) * 1.2, z],
        [center.x - width / 2 + t1 * width, y + 2.45 + Math.sin(t1 * Math.PI) * 1.2, z],
        0.16, undergroundTimber);
    }
  }
  addLantern(roof, [center.x, y + 2.45, center.z], 1.05);
  addLantern(roof, [center.x, y + 2.35, center.z + (west ? 2.6 : 1.6)], 0.85);
  c.underground.add(roof);
  c.addTask({
    id: `${branch}-vault-roof`, group, region: 'underground', access: branch,
    crew: 4, duration: 15, resources: { timber: 3, stone: 2 }, requires: [requiredGroup],
    position: new THREE.Vector3(center.x, y + 2.8, center.z), ground: new THREE.Vector3(center.x, y, center.z),
    workSpots: [new THREE.Vector3(center.x - 1.4, y, center.z - 1), new THREE.Vector3(center.x + 1.4, y, center.z - 1), new THREE.Vector3(center.x - 1.4, y, center.z + 1), new THREE.Vector3(center.x + 1.4, y, center.z + 1)],
    object: roof, label: 'Close the vault with a load-bearing ribbed arch'
  });

  const door = new THREE.Group();
  const doorPosition = west ? new THREE.Vector3(-11, y, -4) : new THREE.Vector3(2, y, -15);
  const doorFrame = new THREE.Group();
  doorFrame.position.copy(doorPosition);
  doorFrame.rotation.y = west ? Math.PI / 2 : 0;
  box(doorFrame, [0.24, 2.8, 0.42], [-1.15, 1.4, 0], mats.iron, 0.035);
  box(doorFrame, [0.24, 2.8, 0.42], [1.15, 1.4, 0], mats.iron, 0.035);
  beam(doorFrame, [-1.15, 2.8, 0], [1.15, 2.8, 0], 0.22, mats.iron);
  const leaf = new THREE.Group();
  leaf.position.set(-1.05, 0, 0);
  leaf.rotation.y = -1.15;
  box(leaf, [1.95, 2.55, 0.16], [0.98, 1.3, 0], undergroundTimber, 0.025);
  for (let yy = 0.35; yy < 2.5; yy += 0.42) box(leaf, [1.9, 0.06, 0.2], [0.98, yy, 0], mats.iron, 0.012);
  doorFrame.add(leaf);
  door.add(doorFrame);
  c.underground.add(door);
  c.addTask({
    id: `${branch}-vault-door`, group, region: 'underground', access: branch,
    crew: 4, duration: 14, resources: { iron: 2, timber: 2 }, requires: [requiredGroup],
    position: doorPosition.clone().add(new THREE.Vector3(0, 1.4, 0)), ground: doorPosition.clone(),
    workSpots: [doorPosition.clone().add(new THREE.Vector3(-1, 0, 1)), doorPosition.clone().add(new THREE.Vector3(1, 0, 1)), doorPosition.clone().add(new THREE.Vector3(-1, 0, -1)), doorPosition.clone().add(new THREE.Vector3(1, 0, -1))],
    object: door, payloadType: 'iron', label: 'Hang the insulated vault door'
  });

  for (let i = 0; i < 4; i++) {
    const shelfPosition = west ? new THREE.Vector3(-16.3, y, -6.5 + i * 1.65) : new THREE.Vector3(-0.8 + i * 1.85, y, -19.1);
    const object = new THREE.Group();
    for (let level = 0; level < 3; level++) {
      if (west) {
        box(object, [0.8, 0.12, 1.45], [shelfPosition.x, y + 0.55 + level * 0.72, shelfPosition.z], undergroundTimber, 0.02);
        beam(object, [shelfPosition.x - 0.3, y, shelfPosition.z - 0.6], [shelfPosition.x - 0.3, y + 2.1, shelfPosition.z - 0.6], 0.08, undergroundTimber);
        beam(object, [shelfPosition.x + 0.3, y, shelfPosition.z + 0.6], [shelfPosition.x + 0.3, y + 2.1, shelfPosition.z + 0.6], 0.08, undergroundTimber);
      } else {
        box(object, [1.6, 0.12, 0.72], [shelfPosition.x, y + 0.55 + level * 0.72, shelfPosition.z], undergroundTimber, 0.02);
        beam(object, [shelfPosition.x - 0.65, y, shelfPosition.z], [shelfPosition.x - 0.65, y + 2.1, shelfPosition.z], 0.08, undergroundTimber);
        beam(object, [shelfPosition.x + 0.65, y, shelfPosition.z], [shelfPosition.x + 0.65, y + 2.1, shelfPosition.z], 0.08, undergroundTimber);
      }
    }
    c.underground.add(object);
    c.addTask({
      id: `${branch}-shelf-${i}`, group: fitGroup, region: 'underground', access: branch,
      crew: 2, duration: 9, resources: { timber: 1, iron: 1 }, requires: [group],
      position: shelfPosition.clone().add(new THREE.Vector3(0, 1, 0)), ground: shelfPosition.clone(),
      workSpots: [shelfPosition.clone().add(new THREE.Vector3(-0.6, 0, 0.6)), shelfPosition.clone().add(new THREE.Vector3(0.6, 0, -0.6))],
      object, label: 'Fit ventilated toy storage racks'
    });
  }
}