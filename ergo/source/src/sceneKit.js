import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const palette = {
  snow: 0xb9cbd8,
  snowLight: 0xdde8ee,
  ice: 0x77aebf,
  timber: 0x5a3828,
  timberLight: 0x8a5c38,
  timberDark: 0x32251f,
  plaster: 0xd9c9a8,
  stone: 0x64727a,
  stoneDark: 0x45545d,
  stoneLight: 0x85949a,
  iron: 0x26343a,
  glass: 0xf6bd68,
  red: 0xa93f3c,
  green: 0x2f6b52,
  gold: 0xd8a94f,
  earth: 0x5e4c3c
};

const cache = new Map();

function material(key, options) {
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial(options));
  return cache.get(key);
}

export const mats = {
  snow: material('snow', { color: palette.snow, roughness: 0.96 }),
  snowLight: material('snowLight', { color: palette.snowLight, roughness: 0.94 }),
  ice: material('ice', { color: palette.ice, roughness: 0.24, metalness: 0.08 }),
  timber: material('timber', { color: palette.timber, roughness: 0.83 }),
  timberLight: material('timberLight', { color: palette.timberLight, roughness: 0.8 }),
  timberDark: material('timberDark', { color: palette.timberDark, roughness: 0.88 }),
  plaster: material('plaster', { color: palette.plaster, roughness: 0.94 }),
  stone: material('stone', { color: palette.stone, roughness: 0.96 }),
  stoneDark: material('stoneDark', { color: palette.stoneDark, roughness: 0.98 }),
  stoneLight: material('stoneLight', { color: palette.stoneLight, roughness: 0.95 }),
  iron: material('iron', { color: palette.iron, roughness: 0.48, metalness: 0.65 }),
  glass: material('glass', {
    color: palette.glass,
    emissive: 0xe89542,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.05
  }),
  red: material('red', { color: palette.red, roughness: 0.72 }),
  green: material('green', { color: palette.green, roughness: 0.78 }),
  gold: material('gold', { color: palette.gold, roughness: 0.4, metalness: 0.62 }),
  earth: material('earth', { color: palette.earth, roughness: 1 }),
  black: material('black', { color: 0x142027, roughness: 0.86 }),
  rope: material('rope', { color: 0xb79a67, roughness: 1 }),
  toyRed: material('toyRed', { color: 0xc74e42, roughness: 0.65 }),
  toyBlue: material('toyBlue', { color: 0x4c8ca5, roughness: 0.65 }),
  toyYellow: material('toyYellow', { color: 0xe5b84f, roughness: 0.65 }),
  toyPink: material('toyPink', { color: 0xd68d9f, roughness: 0.72 }),
  leaf: material('leaf', { color: 0x234d43, roughness: 0.95 })
};

export const xrayMaterials = {
  terrain: new Set([mats.snow, mats.snowLight]),
  shell: new Set([mats.plaster, mats.timberLight]),
  frame: new Set([mats.timber, mats.timberDark]),
  roof: new Set()
};

export const xrayState = { enabled: false };

export function setXray(enabled) {
  xrayState.enabled = enabled;
  const apply = (set, opacity) => {
    for (const mat of set) {
      mat.transparent = enabled;
      mat.opacity = enabled ? opacity : 1;
      mat.depthWrite = !enabled;
      mat.needsUpdate = true;
    }
  };
  apply(xrayMaterials.terrain, 0.075);
  apply(xrayMaterials.shell, 0.17);
  apply(xrayMaterials.frame, 0.38);
  apply(xrayMaterials.roof, 0.14);
}

export function box(parent, size, position, mat = mats.timber, radius = 0.025) {
  const volume = size[0] * size[1] * size[2];
  const rounded = radius > 0 && volume < 0.18 && Math.min(...size) < 0.35;
  const geometry = rounded
    ? new RoundedBoxGeometry(size[0], size[1], size[2], 2, Math.min(radius, ...size) * 0.45)
    : new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function beam(parent, a, b, width = 0.18, mat = mats.timber, depth = width) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const length = direction.length();
  const mesh = box(parent, [width, length, depth], [0, 0, 0], mat, 0);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

export function cylinder(parent, radiusTop, radiusBottom, height, position, mat = mats.timber, segments = 8) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function stoneBlock(parent, size, position, variant = 0) {
  const choices = [mats.stone, mats.stoneDark, mats.stoneLight];
  const mesh = box(parent, size, position, choices[Math.abs(variant) % choices.length], 0.045);
  mesh.rotation.y = ((variant * 37) % 11 - 5) * 0.008;
  return mesh;
}

export function roofPanel(parent, x1, x2, y1, y2, z1, z2, mat = mats.timberDark) {
  const vertices = new Float32Array([
    x1, y1, z1, x2, y2, z1, x2, y2, z2,
    x1, y1, z1, x2, y2, z2, x1, y1, z2
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addPointLight(parent, position, color = 0xffb45f, intensity = 28, distance = 13) {
  const light = new THREE.PointLight(color, intensity, distance, 2);
  light.position.set(...position);
  parent.add(light);
  return light;
}

export function addLantern(parent, position, scale = 1) {
  const group = new THREE.Group();
  group.position.set(...position);
  box(group, [0.3 * scale, 0.42 * scale, 0.3 * scale], [0, 0, 0], mats.iron, 0.035);
  const glow = box(group, [0.2 * scale, 0.25 * scale, 0.2 * scale], [0, 0, 0], mats.glass, 0.025);
  glow.castShadow = false;
  addPointLight(group, [0, -0.05, 0], 0xffb45f, 26 * scale, 10 * scale);
  parent.add(group);
  return group;
}

export function clearGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
    });
  }
}

export function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function yawTo(direction) {
  return Math.atan2(direction.x, direction.z);
}