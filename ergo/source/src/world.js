import * as THREE from 'three';
import { mats, palette, xrayMaterials, box, beam, cylinder, seededRandom } from './sceneKit.js';

export const WORLD = {
  floorY: 0.72,
  undergroundY: -4.5,
  building: { minX: -13, maxX: 5, minZ: -11, maxZ: 3, wallTop: 5.1, ridgeY: 8.25 },
  entrance: { x: 9, topZ: 10, bottomZ: -6, minX: 7, maxX: 11 },
  stock: new THREE.Vector3(12.5, 0, 12),
  dock: new THREE.Vector3(18, 0, 10)
};

export function createEnvironment(scene) {
  const random = seededRandom(417);
  scene.background = new THREE.Color(0x0a192b);
  scene.fog = new THREE.FogExp2(0x142a41, 0.0058);

  const hemisphere = new THREE.HemisphereLight(0xa9c8e8, 0x33404a, 1.65);
  scene.add(hemisphere);
  const moonLight = new THREE.DirectionalLight(0xd8e9ff, 2.65);
  moonLight.position.set(-28, 45, 24);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -55;
  moonLight.shadow.camera.right = 55;
  moonLight.shadow.camera.top = 55;
  moonLight.shadow.camera.bottom = -55;
  moonLight.shadow.camera.near = 1;
  moonLight.shadow.camera.far = 120;
  moonLight.shadow.bias = -0.00025;
  moonLight.shadow.normalBias = 0.025;
  scene.add(moonLight);
  scene.add(new THREE.AmbientLight(0x8fa9bf, 0.32));

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(175, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x061222) },
        horizonColor: { value: new THREE.Color(0x29445c) },
        lowColor: { value: new THREE.Color(0x8aa7b7) }
      },
      vertexShader: 'varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vWorld; uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 lowColor; void main(){ float h=normalize(vWorld).y; vec3 c=mix(horizonColor,topColor,smoothstep(0.02,0.68,h)); c=mix(lowColor,c,smoothstep(-0.12,0.08,h)); gl_FragColor=vec4(c,1.0); }'
    })
  );
  scene.add(sky);

  const starPositions = [];
  for (let i = 0; i < 750; i++) {
    const theta = random() * Math.PI * 2;
    const phi = random() * Math.PI * 0.43;
    const radius = 155;
    starPositions.push(
      Math.cos(theta) * Math.sin(phi) * radius,
      Math.cos(phi) * radius,
      Math.sin(theta) * Math.sin(phi) * radius
    );
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({ color: 0xdcecff, size: 0.34, sizeAttenuation: true, transparent: true, opacity: 0.86 })
  );
  scene.add(stars);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xe6f1ff })
  );
  moon.position.set(-72, 76, -108);
  scene.add(moon);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), mats.snow);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.09;
  ground.receiveShadow = true;
  scene.add(ground);
  xrayMaterials.terrain.add(mats.snow);

  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(17, 0, -70),
    new THREE.Vector3(22, 0, -46),
    new THREE.Vector3(16, 0, -20),
    new THREE.Vector3(21, 0, 8),
    new THREE.Vector3(17, 0, 34),
    new THREE.Vector3(23, 0, 70)
  ], false, 'catmullrom', 0.35);
  const riverWidth = 7.6;
  const riverLength = riverCurve.getLength();
  const segments = 180;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = riverCurve.getPointAt(t);
    const tangent = riverCurve.getTangentAt(t).normalize();
    const normal = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const left = point.clone().addScaledVector(normal, riverWidth * 0.5);
    const right = point.clone().addScaledVector(normal, -riverWidth * 0.5);
    positions.push(left.x, 0.015, left.z, right.x, 0.015, right.z);
    uvs.push(0, t * 22, 1, t * 22);
    if (i < segments) {
      const n = i * 2;
      indices.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
    }
  }
  const riverGeometry = new THREE.BufferGeometry();
  riverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  riverGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  riverGeometry.setIndex(indices);
  riverGeometry.computeVertexNormals();
  const river = new THREE.Mesh(riverGeometry, mats.ice);
  river.receiveShadow = true;
  scene.add(river);

  const crackMaterial = new THREE.LineBasicMaterial({ color: 0xc6e6ec, transparent: true, opacity: 0.38 });
  for (let i = 0; i < 30; i++) {
    const t = 0.04 + random() * 0.92;
    const center = riverCurve.getPointAt(t);
    const tangent = riverCurve.getTangentAt(t);
    const normal = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const start = center.clone().addScaledVector(normal, (random() - 0.5) * 5.2);
    const points = [start.clone()];
    for (let j = 0; j < 4; j++) {
      start.addScaledVector(tangent, 0.35 + random() * 0.6);
      start.addScaledVector(normal, (random() - 0.5) * 0.75);
      points.push(start.clone().setY(0.035));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), crackMaterial);
    scene.add(line);
  }

  for (const side of [-1, 1]) {
    const bankPoints = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      const point = riverCurve.getPointAt(t);
      const tangent = riverCurve.getTangentAt(t);
      const normal = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      bankPoints.push(point.clone().addScaledVector(normal, side * (riverWidth * 0.5 + 0.22)).setY(0.08));
    }
    const bank = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bankPoints), 120, 0.42, 6, false), mats.snowLight);
    bank.scale.y = 0.38;
    bank.receiveShadow = true;
    scene.add(bank);
  }

  let dockT = 0.5;
  let closest = Infinity;
  for (let i = 0; i <= 500; i++) {
    const t = i / 500;
    const p = riverCurve.getPointAt(t);
    const d = Math.abs(p.z - 10);
    if (d < closest) {
      closest = d;
      dockT = t;
    }
  }
  const dockDistance = dockT * riverLength;
  const dockCenter = riverCurve.getPointAt(dockT);
  const dockTangent = riverCurve.getTangentAt(dockT).normalize();
  let dockNormal = new THREE.Vector3(dockTangent.z, 0, -dockTangent.x).normalize();
  if (dockNormal.x < 0) dockNormal.negate();
  const dockEnd = dockCenter.clone().addScaledVector(dockNormal, -1.55).setY(0.18);
  const dockStart = dockCenter.clone().addScaledVector(dockNormal, -6.0).setY(0.18);
  const dockGroup = new THREE.Group();
  scene.add(dockGroup);
  const dockYaw = Math.atan2(dockNormal.x, dockNormal.z);
  for (let i = 0; i < 9; i++) {
    const p = dockStart.clone().lerp(dockEnd, i / 8);
    const plank = box(dockGroup, [4.2, 0.2, 0.43], [p.x, p.y, p.z], mats.timberLight, 0.035);
    plank.rotation.y = dockYaw - Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    const offset = dockTangent.clone().multiplyScalar(side * 1.65);
    for (const at of [0.12, 0.52, 0.9]) {
      const p = dockStart.clone().lerp(dockEnd, at).add(offset);
      cylinder(dockGroup, 0.11, 0.14, 1.5, [p.x, 0.25, p.z], mats.timberDark, 8);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mats.snowLight);
      cap.position.set(p.x, 1.02, p.z);
      dockGroup.add(cap);
    }
  }
  beam(dockGroup, [dockStart.x, 0.02, dockStart.z], [dockEnd.x, 0.02, dockEnd.z], 0.18, mats.timberDark);
  const dockLamp = new THREE.Group();
  dockLamp.position.copy(dockEnd).add(new THREE.Vector3(0, 1.4, 0));
  box(dockLamp, [0.32, 0.44, 0.32], [0, 0, 0], mats.iron, 0.04);
  box(dockLamp, [0.2, 0.25, 0.2], [0, 0, 0], mats.glass, 0.025);
  const dockLight = new THREE.PointLight(0xffb45f, 22, 12, 2);
  dockLamp.add(dockLight);
  dockGroup.add(dockLamp);
  beam(dockGroup, [dockEnd.x, 0.18, dockEnd.z], [dockLamp.position.x, 1.4, dockLamp.position.z], 0.07, mats.iron);

  const mooring = [];
  for (const side of [-1, 1]) {
    const p = dockEnd.clone().addScaledVector(dockTangent, side * 1.45);
    const post = cylinder(dockGroup, 0.13, 0.17, 1.15, [p.x, 0.55, p.z], mats.timberDark, 8);
    post.userData.mooring = true;
    mooring.push(new THREE.Vector3(p.x, 0.95, p.z));
  }

  const treeGroup = new THREE.Group();
  scene.add(treeGroup);
  const trunkGeometry = new THREE.CylinderGeometry(0.13, 0.22, 2.1, 7);
  const crownGeometry = new THREE.ConeGeometry(1.5, 4.8, 9);
  const capGeometry = new THREE.ConeGeometry(1.17, 0.35, 9);
  const trunks = new THREE.InstancedMesh(trunkGeometry, mats.timberDark, 90);
  const crowns = new THREE.InstancedMesh(crownGeometry, mats.leaf, 270);
  const caps = new THREE.InstancedMesh(capGeometry, mats.snowLight, 90);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    let x = (random() - 0.5) * 125;
    let z = (random() - 0.5) * 125;
    if (x > -24 && x < 30 && z > -30 && z < 28) x += x < 0 ? -30 : 34;
    if (Math.abs(x - 20) < 9) x += 15;
    const scale = 0.65 + random() * 1.1;
    const rotation = random() * Math.PI;
    dummy.position.set(x, 1.05 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.rotation.set(0, rotation, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    for (let j = 0; j < 3; j++) {
      dummy.position.set(x, (2.7 + j * 1.25) * scale, z);
      dummy.scale.setScalar(scale * (1 - j * 0.2));
      dummy.updateMatrix();
      crowns.setMatrixAt(i * 3 + j, dummy.matrix);
    }
    dummy.position.set(x, 4.45 * scale, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  }
  for (const mesh of [trunks, crowns, caps]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.needsUpdate = true;
    treeGroup.add(mesh);
  }

  const mountainMaterial = new THREE.MeshStandardMaterial({ color: 0x273e52, roughness: 1 });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const radius = 105 + random() * 22;
    const mountain = new THREE.Mesh(new THREE.ConeGeometry(17 + random() * 14, 30 + random() * 30, 6), mountainMaterial);
    mountain.position.set(Math.cos(angle) * radius, 7, Math.sin(angle) * radius);
    mountain.rotation.y = random() * Math.PI;
    scene.add(mountain);
  }

  const snowGeometry = new THREE.BufferGeometry();
  const snowPositions = new Float32Array(650 * 3);
  for (let i = 0; i < 650; i++) {
    snowPositions[i * 3] = (random() - 0.5) * 100;
    snowPositions[i * 3 + 1] = random() * 35;
    snowPositions[i * 3 + 2] = (random() - 0.5) * 100;
  }
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowfall = new THREE.Points(
    snowGeometry,
    new THREE.PointsMaterial({ color: 0xeaf5ff, size: 0.085, transparent: true, opacity: 0.64, depthWrite: false })
  );
  scene.add(snowfall);

  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const context = smokeCanvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(225,232,235,.7)');
  gradient.addColorStop(1, 'rgba(225,232,235,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const smokeTexture = new THREE.CanvasTexture(smokeCanvas);
  const smokePositions = new Float32Array(32 * 3);
  const smokeGeometry = new THREE.BufferGeometry();
  smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
  const smoke = new THREE.Points(
    smokeGeometry,
    new THREE.PointsMaterial({ color: 0xd9e0e2, size: 1.7, map: smokeTexture, transparent: true, opacity: 0, depthWrite: false })
  );
  smoke.position.set(-9, 9.8, -7);
  scene.add(smoke);

  function frameAt(distance) {
    const t = THREE.MathUtils.clamp(distance / riverLength, 0, 1);
    const center = riverCurve.getPointAt(t);
    const tangent = riverCurve.getTangentAt(t).normalize();
    const normal = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    return {
      position: center.addScaledVector(normal, -0.5).setY(0.13),
      tangent,
      normal,
      t
    };
  }

  function update(dt, time) {
    const positions = snowfall.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      let y = positions.getY(i) - dt * (1.2 + (i % 7) * 0.08);
      if (y < 0) y = 30 + (i % 9);
      positions.setY(i, y);
      positions.setX(i, positions.getX(i) + Math.sin(time * 0.4 + i) * dt * 0.05);
    }
    positions.needsUpdate = true;
    stars.rotation.y = time * 0.002;
    const smokeArray = smoke.geometry.attributes.position;
    for (let i = 0; i < smokeArray.count; i++) {
      const life = (time * 0.12 + i / smokeArray.count) % 1;
      smokeArray.setXYZ(i, Math.sin(i * 4.1 + time * 0.3) * life * 1.4, life * 9, Math.cos(i * 2.7) * life * 0.8);
    }
    smokeArray.needsUpdate = true;
  }

  function setSmokeActive(active) {
    smoke.material.opacity = active ? 0.34 : 0;
  }

  return {
    riverCurve,
    riverLength,
    riverWidth,
    frameAt,
    dockDistance,
    dockCenter,
    dockTangent,
    dockNormal,
    dockStart,
    dockEnd,
    mooring,
    update,
    setSmokeActive,
    ground,
    snowfall,
    smoke
  };
}