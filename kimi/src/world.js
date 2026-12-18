import * as THREE from '../vendor/three.module.js';
import { MAT, box, cylinder, sphere, mesh, material, makeCanvasTexture, seeded, lantern, rope, beamBetween, V3 } from './utils.js';

export const DOCKS = [
  { x: 13.2, z: 7, stopX: 17.1, yard: [8.2, 0.32, 9.2] },
  { x: 14.0, z: -8, stopX: 17.2, yard: [8.4, 0.32, -8.5] },
];
export const riverCenter = z => 23 + Math.sin(z * 0.045) * 1.8 + Math.sin(z * 0.013) * 1.2;

function snowTexture() {
  const rand = seeded(98);
  const tex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d8e4e6'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 11000; i++) {
      const v = 200 + Math.floor(rand() * 45);
      ctx.fillStyle = `rgba(${v},${v + 5},${Math.min(255, v + 9)},${0.05 + rand() * 0.12})`;
      const r = 0.4 + rand() * 1.7;
      ctx.fillRect(rand() * w, rand() * h, r, r);
    }
    for (let i = 0; i < 34; i++) {
      ctx.strokeStyle = `rgba(143,174,181,${0.025 + rand() * 0.03})`;
      ctx.lineWidth = 1 + rand() * 3; ctx.beginPath();
      const y = rand() * h; ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * .25, y + rand() * 20, w * .75, y - rand() * 20, w, y + rand() * 8); ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 20);
  return tex;
}

function iceTexture() {
  const rand = seeded(813);
  const tex = makeCanvasTexture(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#6cb8bd'); g.addColorStop(.45, '#428e9e'); g.addColorStop(1, '#77bdba');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      ctx.strokeStyle = `rgba(207,244,236,${.025 + rand() * .09})`;
      ctx.lineWidth = .5 + rand() * 2;
      ctx.beginPath(); const x = rand() * w; const y = rand() * h;
      ctx.moveTo(x, y); ctx.bezierCurveTo(x + rand() * 60 - 30, y + 80, x + rand() * 80 - 40, y + 180, x + rand() * 60 - 30, y + 280); ctx.stroke();
    }
    for (let i = 0; i < 25; i++) {
      let x = rand() * w, y = rand() * h;
      ctx.strokeStyle = `rgba(220,249,244,${.18 + rand() * .24})`; ctx.lineWidth = .6 + rand();
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += rand() * 55 - 27; y += 18 + rand() * 45; ctx.lineTo(x, y); }
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 25 - rand() * 50, y + 45); ctx.stroke();
      }
    }
    for (let i = 0; i < 250; i++) {
      ctx.fillStyle = `rgba(223,247,241,${.05 + rand() * .14})`;
      ctx.beginPath(); ctx.arc(rand() * w, rand() * h, .5 + rand() * 2.3, 0, Math.PI * 2); ctx.fill();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  return tex;
}

function createSky(scene) {
  const sky = mesh(new THREE.SphereGeometry(190, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { top: { value: new THREE.Color('#061724') }, horizon: { value: new THREE.Color('#47717b') } },
    vertexShader: 'varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 horizon;varying vec3 vPos;void main(){float h=normalize(vPos).y;float f=pow(max(h,0.0),0.55);vec3 c=mix(horizon,top,f);c+=vec3(.11,.08,.045)*pow(1.0-max(h,0.0),7.0);gl_FragColor=vec4(c,1.0);}',
  }), scene, [0, 0, 0], [0, 0, 0], false);
  sky.frustumCulled = false;

  const rand = seeded(713);
  const positions = [];
  for (let i = 0; i < 480; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = .15 + rand() * 1.18;
    const r = 150;
    positions.push(Math.cos(theta) * Math.sin(phi) * r, Math.cos(phi) * r, Math.sin(theta) * Math.sin(phi) * r);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#dbe9df', size: .42, sizeAttenuation: true, transparent: true, opacity: .8, depthWrite: false }));
  scene.add(stars);

  const moonMat = material('#f5e8c4', { emissive: '#f5dca2', emissiveIntensity: 1.6 });
  sphere(scene, 3.2, [-56, 50, -102], moonMat, 32);
  const haloTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,232,179,.45)'); g.addColorStop(.3, 'rgba(225,225,184,.12)'); g.addColorStop(1, 'rgba(180,211,205,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(-56, 50, -102); halo.scale.set(19, 19, 1); scene.add(halo);

  const aurora = mesh(new THREE.PlaneGeometry(110, 22, 48, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: 'uniform float time;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.y+=sin(p.x*.085+time*.08)*2.0+sin(p.x*.16)*1.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
    fragmentShader: 'varying vec2 vUv;void main(){float edge=sin(vUv.y*3.14159);float bands=.55+.45*sin(vUv.x*34.0+vUv.y*5.0);vec3 c=mix(vec3(.12,.48,.39),vec3(.19,.35,.57),vUv.x);gl_FragColor=vec4(c,edge*edge*(.035+.025*bands));}',
  }), scene, [-5, 48, -112], [0, 0, -.09], false);
  return { aurora };
}

function createRiver(parent) {
  const positions = [], uvs = [], indices = [];
  const segments = 100;
  for (let i = 0; i <= segments; i++) {
    const z = -85 + i * 1.7;
    const c = riverCenter(z);
    positions.push(c - 5.8, .035, z, c + 5.8, .035, z);
    uvs.push(0, i / segments, 1, i / segments);
    if (i < segments) {
      const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(indices); geo.computeVertexNormals();
  const iceMat = new THREE.MeshStandardMaterial({ map: iceTexture(), color: '#a0d5d1', roughness: .28, metalness: .22 });
  const river = mesh(geo, iceMat, parent, [0, 0, 0], [0, 0, 0]); river.receiveShadow = true; river.castShadow = false;
  for (const side of [-1, 1]) {
    const points = [];
    for (let z = -85; z <= 85; z += 3) points.push(V3(riverCenter(z) + side * 6.05, .12, z));
    const bank = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 160, .46, 7, false), MAT.snowBright, parent);
    bank.scale.y = .55;
  }
  return river;
}

function createForest(parent) {
  const rand = seeded(407);
  const trees = [];
  for (let i = 0; i < 105; i++) {
    let x, z;
    do { x = (rand() - .5) * 145; z = (rand() - .5) * 135; } while ((x > -29 && x < 34 && z > -26 && z < 28) || Math.abs(x - riverCenter(z)) < 8);
    const h = 5 + rand() * 7;
    trees.push({ x, z, h, r: h * (.2 + rand() * .035), rot: rand() * Math.PI });
  }
  const trunkGeo = new THREE.CylinderGeometry(.18, .28, 1, 7);
  const coneGeo = new THREE.ConeGeometry(1, 1, 8);
  const trunk = new THREE.InstancedMesh(trunkGeo, MAT.woodDark, trees.length);
  const greens = [material('#173f3c'), material('#1c4943'), material('#24534a')];
  const layers = greens.map(m => new THREE.InstancedMesh(coneGeo, m, trees.length));
  const snowLayers = [0, 1].map(() => new THREE.InstancedMesh(coneGeo, MAT.snow, trees.length));
  const dummy = new THREE.Object3D();
  trees.forEach((tree, i) => {
    dummy.position.set(tree.x, tree.h * .18, tree.z); dummy.scale.set(1, tree.h * .36, 1); dummy.rotation.y = tree.rot; dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    layers.forEach((layer, j) => {
      const y = tree.h * (.37 + j * .19); const r = tree.r * (1 - j * .22); const hh = tree.h * (.52 - j * .055);
      dummy.position.set(tree.x, y, tree.z); dummy.scale.set(r, hh, r); dummy.rotation.y = tree.rot + j * .4; dummy.updateMatrix(); layer.setMatrixAt(i, dummy.matrix);
    });
    snowLayers.forEach((layer, j) => {
      const y = tree.h * (.37 + j * .19) + tree.h * .12; const r = tree.r * (1 - j * .22) * .86; const hh = tree.h * .25;
      dummy.position.set(tree.x, y, tree.z); dummy.scale.set(r, hh, r); dummy.rotation.y = tree.rot + j * .4; dummy.updateMatrix(); layer.setMatrixAt(i, dummy.matrix);
    });
  });
  for (const m of [trunk, ...layers, ...snowLayers]) { m.castShadow = true; m.receiveShadow = true; parent.add(m); }
}

function createMountains(parent) {
  const rand = seeded(88);
  const rock = material('#39535a', { flatShading: true });
  for (let i = 0; i < 15; i++) {
    const angle = Math.PI * (.72 + i * .085);
    const r = 100 + rand() * 22;
    const h = 18 + rand() * 28;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r - 18;
    const mountain = cylinder(parent, 0, 13 + rand() * 13, h, [x, h / 2 - 2, z], rock, 5 + Math.floor(rand() * 3), [0, rand() * 2, 0]);
    mountain.scale.z = .65 + rand() * .5;
    const cap = cylinder(parent, 0, 4.5 + h * .09, h * .32, [x, h * .84 - 2, z], MAT.snow, 5, [0, mountain.rotation.y, 0]);
    cap.scale.z = mountain.scale.z;
  }
}

function createDock(parent, data, index, cranes) {
  const g = new THREE.Group(); parent.add(g);
  const start = 8.4, end = data.stopX + .8;
  for (let x = start; x < end; x += .62) {
    box(g, [.57, .24, 3.25], [x, .25, data.z], (Math.round(x * 10) % 3 ? MAT.wood : MAT.woodLight));
  }
  for (const x of [9, 12.5, 16.5]) for (const z of [data.z - 1.4, data.z + 1.4]) {
    cylinder(g, .16, .2, 2.1, [x, -.45, z], MAT.woodDark, 8);
    cylinder(g, .22, .22, .12, [x, .66, z], MAT.snowBright, 8);
  }
  for (const z of [data.z - 1.55, data.z + 1.55]) {
    beamBetween(g, [8.4, .04, z], [end, .04, z], .18, MAT.woodDark);
  }
  lantern(g, [9, 2.1, data.z + 1.4], .8);
  beamBetween(g, [9, .3, data.z + 1.4], [9, 2.45, data.z + 1.4], .11, MAT.iron);

  const root = new THREE.Group(); root.position.set(data.x, .38, data.z - 1.15); g.add(root);
  cylinder(root, .33, .46, .45, [0, .22, 0], MAT.iron, 10);
  box(root, [.46, 4.3, .46], [0, 2.4, 0], MAT.woodDark);
  beamBetween(root, [-1.2, .3, 0], [0, 4.1, 0], .19, MAT.wood);
  const pivot = new THREE.Group(); pivot.position.y = 4.55; root.add(pivot);
  box(pivot, [4.5, .28, .3], [1.35, 0, 0], MAT.woodLight);
  beamBetween(pivot, [-.7, -.1, 0], [1.7, 0, 0], .13, MAT.iron);
  const ropeMesh = cylinder(pivot, .026, .026, 2.2, [3.25, -1.1, 0], MAT.rope, 6);
  const hook = mesh(new THREE.TorusGeometry(.18, .045, 6, 10, Math.PI * 1.55), MAT.iron, pivot, [3.25, -2.24, 0], [0, 0, .5]);
  const socket = new THREE.Group(); socket.position.set(3.25, -3.1, 0); pivot.add(socket);
  cranes.push({ root, pivot, socket, ropeMesh, hook, index });
  return g;
}

export function createWorld(scene) {
  scene.fog = new THREE.FogExp2('#173943', .0063);
  const sky = createSky(scene);
  const hemi = new THREE.HemisphereLight('#9cc6d5', '#38525a', 2.0); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#c7deed', 2.4); moon.position.set(-35, 55, 32);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -48; moon.shadow.camera.right = 48; moon.shadow.camera.top = 42; moon.shadow.camera.bottom = -42;
  moon.shadow.camera.near = 1; moon.shadow.camera.far = 150; moon.shadow.bias = -.0004; moon.shadow.normalBias = .035;
  scene.add(moon);
  const rim = new THREE.DirectionalLight('#e8b67c', .65); rim.position.set(25, 18, -35); scene.add(rim);

  const groundGroup = new THREE.Group(); scene.add(groundGroup);
  const groundMat = new THREE.MeshStandardMaterial({ map: snowTexture(), color: '#e1eceb', roughness: .96 });
  const ground = mesh(new THREE.PlaneGeometry(180, 180), groundMat, groundGroup, [0, -.14, 0], [-Math.PI / 2, 0, 0]);
  ground.receiveShadow = true; ground.castShadow = false;
  createRiver(groundGroup);
  createForest(groundGroup); createMountains(groundGroup);

  const hillGroup = new THREE.Group(); scene.add(hillGroup);
  const hill = sphere(hillGroup, 1, [-18, 1.4, 1], MAT.snow, 24);
  hill.scale.set(8.5, 5.5, 10); hill.rotation.y = .25;
  const rand = seeded(991);
  const hillChunks = [];
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, r = 4 + rand() * 4;
    const rock = sphere(hillGroup, .8 + rand() * 1.3, [-18 + Math.cos(a) * r, .3 + rand() * 2, 1 + Math.sin(a) * r], i % 3 ? MAT.snow : MAT.stoneLight, 7);
    rock.scale.y = .65 + rand(); hillChunks.push(rock);
  }

  const siteGroup = new THREE.Group(); scene.add(siteGroup);
  // Packed-snow paths keep the site readable from the opening camera.
  const pathMat = material('#b9cdd0', { roughness: 1 });
  box(siteGroup, [8, .06, 25], [-5, -.06, 18], pathMat, [0, .08, 0], false).name = 'packed-snow-path';
  box(siteGroup, [18, .06, 4], [6, -.055, 8], pathMat, [0, -.06, 0], false).name = 'packed-snow-path';
  box(siteGroup, [16, .06, 3], [8, -.055, -8], pathMat, [0, 0, 0], false).name = 'packed-snow-path';
  for (const [x, z] of [[-9, 13], [0, 13], [-22, 14], [-15, 14]]) {
    beamBetween(siteGroup, [x, 0, z], [x, 2.6, z], .1, MAT.iron);
    lantern(siteGroup, [x, 2.45, z], .85);
  }

  const cranes = [];
  DOCKS.forEach((d, i) => createDock(siteGroup, d, i, cranes));

  const snowCount = 650;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) { snowPos[i * 3] = (rand() - .5) * 105; snowPos[i * 3 + 1] = rand() * 38; snowPos[i * 3 + 2] = (rand() - .5) * 100; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#eef5ec', size: .12, transparent: true, opacity: .65, depthWrite: false }));
  scene.add(snow);

  return {
    groundGroup, hillGroup, hill, hillChunks, siteGroup, cranes,
    update(t, constructionT) {
      sky.aurora.material.uniforms.time.value = t;
      const p = snow.geometry.attributes.position;
      for (let i = 0; i < snowCount; i++) {
        let y = (snowPos[i * 3 + 1] - t * (.36 + (i % 7) * .035)) % 38;
        if (y < 0) y += 38;
        p.array[i * 3 + 1] = y;
        p.array[i * 3] = snowPos[i * 3] + Math.sin(t * .25 + i) * .5;
      }
      p.needsUpdate = true;
      const excavation = Math.max(0, Math.min(1, (constructionT - 125) / 68));
      hill.visible = excavation < .98;
      hill.scale.y = 5.5 * (1 - excavation * .74);
      hill.position.y = 1.4 - excavation * 1.3;
      hillChunks.forEach((chunk, i) => {
        const threshold = i / hillChunks.length;
        chunk.visible = excavation < threshold + .25;
        chunk.position.y -= 0; // Geometry stays deterministic while the cut advances.
      });
    },
  };
}
