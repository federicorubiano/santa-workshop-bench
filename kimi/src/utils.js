import * as THREE from '../vendor/three.module.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...options });
}

export const MAT = {
  snow: material('#d9e6e9', { roughness: 0.96 }),
  snowBright: material('#edf4f2', { roughness: 0.92 }),
  ice: material('#5baeb7', { roughness: 0.24, metalness: 0.24 }),
  wood: material('#9a623b'),
  woodLight: material('#c18a54'),
  woodDark: material('#55392b'),
  endGrain: material('#d3a56c'),
  wall: material('#b77b4d'),
  wallAlt: material('#aa6c43'),
  roof: material('#385c59'),
  roofAlt: material('#2f504e'),
  stone: material('#667678'),
  stoneLight: material('#879597'),
  brick: material('#a95742'),
  mortar: material('#b9b5a7'),
  iron: material('#34464b', { metalness: 0.68, roughness: 0.38 }),
  ironLight: material('#71878b', { metalness: 0.72, roughness: 0.3 }),
  copper: material('#b66b46', { metalness: 0.65, roughness: 0.34 }),
  red: material('#a43e36'),
  green: material('#315e4d'),
  gold: material('#d8aa52', { metalness: 0.35, roughness: 0.4 }),
  rope: material('#a68b62'),
  glass: material('#8cc6cb', { roughness: 0.12, metalness: 0.12, transparent: true, opacity: 0.55, emissive: '#e8a858', emissiveIntensity: 0.18 }),
  warmGlow: material('#ffd78c', { emissive: '#ffb34f', emissiveIntensity: 2.4, roughness: 0.45 }),
  tunnel: material('#465354'),
  earth: material('#596362'),
  black: material('#172a2c'),
};

export function mesh(geometry, mat, parent, position = [0, 0, 0], rotation = [0, 0, 0], shadows = true) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(...position);
  m.rotation.set(...rotation);
  m.castShadow = shadows;
  m.receiveShadow = shadows;
  if (parent) parent.add(m);
  return m;
}

export function box(parent, size, position, mat = MAT.wood, rotation = [0, 0, 0], shadows = true) {
  return mesh(new THREE.BoxGeometry(...size), mat, parent, position, rotation, shadows);
}

export function cylinder(parent, radiusTop, radiusBottom, height, position, mat = MAT.wood, segments = 10, rotation = [0, 0, 0]) {
  return mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), mat, parent, position, rotation);
}

export function sphere(parent, radius, position, mat, segments = 12) {
  return mesh(new THREE.SphereGeometry(radius, segments, Math.max(6, segments / 2)), mat, parent, position);
}

export function beamBetween(parent, a, b, thickness, mat = MAT.wood, square = true) {
  const start = Array.isArray(a) ? V3(...a) : a.clone();
  const end = Array.isArray(b) ? V3(...b) : b.clone();
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const length = start.distanceTo(end);
  const g = square ? new THREE.BoxGeometry(thickness, length, thickness) : new THREE.CylinderGeometry(thickness / 2, thickness / 2, length, 8);
  const m = mesh(g, mat, parent, mid.toArray());
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), end.clone().sub(start).normalize());
  return m;
}

export function rope(parent, points, radius = 0.035, mat = MAT.rope) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => Array.isArray(p) ? V3(...p) : p));
  return mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 5), radius, 6, false), mat, parent);
}

export function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function labelTexture(text, subtitle = '', colors = {}) {
  const bg = colors.bg || '#19383a';
  const fg = colors.fg || '#f4dfae';
  return makeCanvasTexture(768, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c89d52';
    ctx.lineWidth = 12;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = 'rgba(244,223,174,.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, w - 60, h - 60);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.font = '600 66px Georgia, serif';
    ctx.fillText(text, w / 2, subtitle ? h * 0.43 : h * 0.52);
    if (subtitle) {
      ctx.font = '500 25px Arial, sans-serif';
      ctx.letterSpacing = '5px';
      ctx.fillStyle = '#c6d7d0';
      ctx.fillText(subtitle, w / 2, h * 0.72);
    }
  });
}

export function sign(parent, text, subtitle, size, position, rotation = [0, 0, 0]) {
  const tex = labelTexture(text, subtitle);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
  box(parent, [size[0] + 0.18, size[1] + 0.18, 0.16], position, MAT.woodDark, rotation);
  const face = mesh(new THREE.PlaneGeometry(...size), mat, parent, [position[0], position[1], position[2] + 0.086], rotation, false);
  return face;
}

export function crate(parent, position, scale = 1, mat = MAT.woodLight, label = '') {
  const g = new THREE.Group();
  g.position.set(...position);
  g.scale.setScalar(scale);
  parent.add(g);
  box(g, [1.25, 0.95, 1.05], [0, 0.48, 0], mat);
  for (const x of [-0.57, 0.57]) box(g, [0.1, 1.02, 1.12], [x, 0.5, 0], MAT.woodDark);
  for (const z of [-0.48, 0.48]) box(g, [1.32, 0.1, 0.09], [0, 0.5, z], MAT.woodDark);
  if (label) {
    const tex = makeCanvasTexture(256, 96, (ctx, w, h) => {
      ctx.fillStyle = '#e8d7ae'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#6a4b35'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#3a4641'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 30px Arial'; ctx.fillText(label, w / 2, h / 2);
    });
    mesh(new THREE.PlaneGeometry(0.75, 0.28), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), g, [0, 0.52, 0.531], [0, 0, 0], false);
  }
  return g;
}

export function lantern(parent, position, scale = 1) {
  const g = new THREE.Group();
  g.position.set(...position); g.scale.setScalar(scale); parent.add(g);
  box(g, [0.34, 0.48, 0.34], [0, 0, 0], MAT.warmGlow);
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) beamBetween(g, [x, -0.3, z], [x, 0.3, z], 0.04, MAT.iron);
  cylinder(g, 0, 0.36, 0.22, [0, 0.37, 0], MAT.iron, 4, [0, Math.PI / 4, 0]);
  box(g, [0.48, 0.08, 0.48], [0, -0.3, 0], MAT.iron);
  return g;
}

export function collectCutaway(root, opacity, registry) {
  const clones = new Map();
  root.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const original = obj.material;
    if (!clones.has(original)) {
      const clone = original.clone();
      clone.userData.originalOpacity = original.opacity;
      clone.userData.originalTransparent = original.transparent;
      clone.userData.originalDepthWrite = original.depthWrite;
      clone.userData.cutawayOpacity = opacity;
      clones.set(original, clone);
      registry.add(clone);
    }
    obj.material = clones.get(original);
  });
}

export function setCutaway(registry, enabled) {
  for (const mat of registry) {
    if (enabled) {
      mat.transparent = true;
      mat.opacity = mat.userData.cutawayOpacity;
      mat.depthWrite = false;
    } else {
      mat.opacity = mat.userData.originalOpacity;
      mat.transparent = mat.userData.originalTransparent;
      mat.depthWrite = mat.userData.originalDepthWrite;
    }
    mat.needsUpdate = true;
  }
}

export function visibleAt(group, t, start, end, buildFraction = 0.22) {
  if (t < start) { group.visible = false; return 0; }
  group.visible = true;
  return clamp((t - start) / Math.max(0.001, Math.min(buildFraction, end - start)));
}

export function pointOnPath(points, t) {
  const lengths = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const l = points[i - 1].distanceTo(points[i]);
    lengths.push(l); total += l;
  }
  let d = clamp(t) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i]) return points[i - 1].clone().lerp(points[i], d / lengths[i]);
    d -= lengths[i];
  }
  return points[points.length - 1].clone();
}
