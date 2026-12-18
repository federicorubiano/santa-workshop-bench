import * as THREE from '../lib/three.module.js';
import { M } from './mat.js';

export const ICE_Y = -0.72;
export const RAMP = { xBot: 10.8, xTop: 18.0, z: 19.5, yBot: -3.0, halfW: 0.75 };
const RIVER_W = 4.2;

export function riverZ(x) {
  return 4 * Math.sin(x * 0.028) + 1.5 * Math.sin(x * 0.011 + 2);
}
function smoothstep(a, b, t) {
  t = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function groundH(x, z) {
  const d = Math.abs(z - riverZ(x));
  let h = -1.6 * (1 - smoothstep(0, RIVER_W, d));
  h += 0.45 * Math.exp(-Math.pow(d - (RIVER_W + 2.2), 2) / 3.2);
  const rdz = Math.abs(z - 19.5);
  if (x > 9.9 && x < 19.3 && rdz < 1.5) {
    const rt = smoothstep(10.8, 18.0, x);
    const rampY = -3.0 * (1 - rt);
    const edge = 1 - smoothstep(0.75, 1.5, rdz);
    h = h * (1 - edge) + rampY * edge;
  }
  const ox = Math.max(-24 - x, x - 30, 0);
  const oz = Math.max(8 - z, z - 42, 0);
  const ox2 = Math.max(2 - x, x - 14, 0);
  const oz2 = Math.max(1 - z, z - 10, 0);
  const m = Math.min(smoothstep(0, 15, Math.max(ox, oz)), smoothstep(0, 9, Math.max(ox2, oz2)));
  const bumps =
    0.5 * Math.sin(x * 0.045) * Math.sin(z * 0.05 + 1.7) +
    0.3 * Math.sin(x * 0.11 + z * 0.07 + 4) +
    0.18 * Math.sin(x * 0.23 - z * 0.13);
  h += bumps * m * (d > RIVER_W + 3 ? 1 : 0.3);
  return h;
}

function skyDome() {
  const geo = new THREE.SphereGeometry(600, 24, 14);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color('#3f7fc4') },
      uBottom: { value: new THREE.Color('#e8f2fb') },
      uHorizon: { value: new THREE.Color('#cfe4f6') },
    },
    vertexShader: `varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop,uBottom,uHorizon; varying vec3 vW;
      void main(){ float h = normalize(vW).y; float t = smoothstep(0.0,0.45,h);
      vec3 c = mix(uHorizon, uTop, t); c = mix(uBottom, c, smoothstep(-0.08,0.03,h)); gl_FragColor = vec4(c,1.); }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return { mesh: m, mat };
}

function stars() {
  const n = 700;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 0.9);
    const r = 540;
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.9 + 15;
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#dfe9ff', size: 1.6, transparent: true, opacity: 0, sizeAttenuation: true, depthWrite: false });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

export function initEnv(scene, renderer) {
  const sky = skyDome();
  scene.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0xe8f0ff, 0.85);
  scene.add(hemi);
  const amb = new THREE.AmbientLight(0x40506a, 0.35);
  scene.add(amb);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sun.position.set(46, 52, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -58;
  sun.shadow.camera.right = 58;
  sun.shadow.camera.top = 58;
  sun.shadow.camera.bottom = -58;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 180;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.5;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 0, 22);
  const moon = new THREE.DirectionalLight(0x9db8ff, 0);
  moon.position.set(-60, 70, -40);
  scene.add(moon);

  const starPts = stars();
  scene.add(starPts);
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: '#eef3ff' }));
  moonMesh.position.set(-190, 200, -140);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.35, depthWrite: false }));
  moonGlow.scale.set(60, 60, 1);
  moonMesh.add(moonGlow);
  moonMesh.visible = false;
  scene.add(moonMesh);

  const SIZE = 470, SEG = 220;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  g.rotateX(-Math.PI / 2);
  const posAttr = g.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    posAttr.setY(i, groundH(x, z));
  }
  g.computeVertexNormals();
  M.snow.map.repeat.set(46, 46);
  const ground = new THREE.Mesh(g, M.snow);
  ground.receiveShadow = true;
  ground.userData.cat = 'terrain';
  scene.add(ground);

  const iceHalf = 4.4;
  const steps = 180;
  const icePos = [];
  const iceIdx = [];
  for (let i = 0; i <= steps; i++) {
    const x = -160 + (320 * i) / steps;
    const zc = riverZ(x);
    icePos.push(x, ICE_Y - 0.03, zc - iceHalf, x, ICE_Y, zc, x, ICE_Y - 0.03, zc + iceHalf);
    if (i > 0) {
      const b = (i - 1) * 3;
      iceIdx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
    }
  }
  const ig = new THREE.BufferGeometry();
  ig.setAttribute('position', new THREE.Float32BufferAttribute(icePos, 3));
  ig.setIndex(iceIdx);
  ig.computeVertexNormals();
  M.ice.map.repeat.set(50, 3);
  const ice = new THREE.Mesh(ig, M.ice);
  ice.receiveShadow = true;
  ice.userData.cat = 'terrain';
  scene.add(ice);

  const trees = new THREE.Group();
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function addTree(x, z, s) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.1 * s, 7), M.trunk);
    trunk.position.y = 0.55 * s;
    t.add(trunk);
    const c1 = [M.treeGreen, M.treeGreen2][Math.floor(rand() * 2)];
    const c2 = c1 === M.treeGreen ? M.treeGreen2 : M.treeGreen;
    const h1 = 1.5 * s, h2 = 1.3 * s, h3 = 1.1 * s;
    const cones = [
      [h1, 1.45 * s, 1.5 * s, c1],
      [h2, 1.15 * s, 2.5 * s, c2],
      [h3, 0.85 * s, 3.4 * s, c1],
    ];
    cones.forEach(([h, r, y, mat]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat);
      c.position.y = y;
      c.castShadow = true;
      t.add(c);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.5, 8), M.roofSnow);
      cap.position.y = y + h * 0.28;
      t.add(cap);
    });
    t.position.set(x, groundH(x, z), z);
    t.rotation.y = rand() * 6.28;
    trees.add(t);
  }
  for (let i = 0; i < 46; i++) {
    const x = (rand() - 0.5) * 210;
    const z = (rand() - 0.5) * 200;
    if (x > -26 && x < 30 && z > 4 && z < 42) continue;
    if (x > -2 && x < 22 && z > -14 && z < 12) continue;
    if (Math.abs(z - riverZ(x)) < 10) continue;
    addTree(x, z, 1.4 + rand() * 1.7);
  }
  for (let i = 0; i < 9; i++) {
    addTree(-30 - rand() * 8, -16 - rand() * 12, 1.5 + rand());
    addTree(30 + rand() * 10, -14 - rand() * 12, 1.5 + rand());
  }
  scene.add(trees);

  const mountains = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + rand() * 0.3;
    const r = 235 + rand() * 70;
    const h = 55 + rand() * 70;
    const x = Math.cos(a) * r, z = Math.sin(a) * r + 20;
    const m1 = new THREE.Mesh(new THREE.ConeGeometry(h * 0.95, h, 7), M.mountain);
    m1.position.set(x, h / 2 - 6, z);
    const m2 = new THREE.Mesh(new THREE.ConeGeometry(h * 0.5, h * 0.4, 7), M.mountainSnow);
    m2.position.set(x, h * 0.8 - 6, z);
    mountains.add(m1, m2);
  }
  scene.add(mountains);

  const SNOW_N = 900;
  const sp = new Float32Array(SNOW_N * 3);
  const sv = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < SNOW_N; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 120;
    sp[i * 3 + 1] = Math.random() * 46 + 2;
    sp[i * 3 + 2] = (Math.random() - 0.5) * 120;
    sv[i * 3] = (Math.random() - 0.5) * 1.2;
    sv[i * 3 + 1] = -(0.7 + Math.random() * 1.4);
    sv[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  scene.add(snow);

  const env = {
    nightT: 0,
    nightTarget: 0,
    groundH,
    ground,
    ice,
    sun,
    moon,
    hemi,
    amb,
    snow,
    setNight(v) {
      env.nightTarget = v ? 1 : 0;
    },
    update(dt, camera) {
      env.nightT += Math.min(1, Math.abs(env.nightTarget - env.nightT) < 0.02 ? Math.abs(env.nightTarget - env.nightT) : dt * 0.55) * Math.sign(env.nightTarget - env.nightT || 1);
      const t = env.nightT;
      sky.mat.uniforms.uTop.value.set('#3f7fc4').lerp(new THREE.Color('#0b1636'), t);
      sky.mat.uniforms.uBottom.value.set('#e8f2fb').lerp(new THREE.Color('#141f42'), t);
      sky.mat.uniforms.uHorizon.value.set('#cfe4f6').lerp(new THREE.Color('#1c2c55'), t);
      scene.fog.color.set('#d4e6f8').lerp(new THREE.Color('#0d1730'), t);
      scene.fog.density = 0.0034 + t * 0.0016;
      sun.intensity = 2.1 * (1 - t) + 0.04;
      moon.intensity = 0.62 * t;
      hemi.intensity = 0.85 * (1 - t) + 0.22;
      hemi.color.set('#cfe8ff').lerp(new THREE.Color('#31456e'), t);
      hemi.groundColor.set('#e8f0ff').lerp(new THREE.Color('#101a30'), t);
      amb.intensity = 0.35 * (1 - t) + 0.16;
      amb.color.set('#40506a').lerp(new THREE.Color('#2a3a5e'), t);
      starPts.material.opacity = t;
      moonMesh.visible = t > 0.05;
      moonGlow.material.opacity = 0.35 * t;

      const cp = camera.position;
      const p = snowGeo.attributes.position;
      for (let i = 0; i < SNOW_N; i++) {
        let px = p.getX(i) + sv[i * 3] * dt;
        let py = p.getY(i) + sv[i * 3 + 1] * dt;
        let pz = p.getZ(i) + sv[i * 3 + 2] * dt;
        if (py < -2) {
          px = cp.x + (Math.random() - 0.5) * 110;
          py = cp.y + 24 + Math.random() * 22;
          pz = cp.z + (Math.random() - 0.5) * 110;
        }
        if (Math.abs(px - cp.x) > 62) px = cp.x - Math.sign(px - cp.x) * 62;
        if (Math.abs(pz - cp.z) > 62) pz = cp.z - Math.sign(pz - cp.z) * 62;
        p.setXYZ(i, px, py, pz);
      }
      p.needsUpdate = true;
    },
  };
  scene.fog = new THREE.FogExp2('#d4e6f8', 0.0034);
  return env;
}
