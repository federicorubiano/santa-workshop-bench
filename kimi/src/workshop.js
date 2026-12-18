import * as THREE from '../vendor/three.module.js';
import { MAT, box, cylinder, sphere, mesh, material, beamBetween, rope, crate, lantern, sign, clamp, smooth, lerp } from './utils.js';
import { stockAt } from './plan.js';

const CX = -5, FLOOR = .18, VAULT_FLOOR = -3.8;
const woodVariants = [MAT.wood, MAT.woodLight, MAT.wall, MAT.wallAlt];

function pieces(group) { group.userData.pieces = [...group.children]; return group; }
function addPiece(group, obj) { group.add(obj); group.userData.pieces ||= []; group.userData.pieces.push(obj); return obj; }
function plank(parent, size, pos, index = 0, rotation = [0, 0, 0]) {
  const p = box(parent, size, pos, woodVariants[index % woodVariants.length], rotation);
  parent.userData.pieces ||= []; parent.userData.pieces.push(p); return p;
}

function makeBent(group, z) {
  group.position.set(CX, 0, z);
  const assembly = new THREE.Group(); group.add(assembly);
  for (const x of [-9, 9]) {
    box(assembly, [.65, 7, .65], [x, 3.5, 0], MAT.woodDark);
    box(assembly, [.82, .28, .82], [x, .18, 0], MAT.iron);
    for (const dir of [-1, 1]) beamBetween(assembly, [x, 5.1, 0], [x + dir * 2.2, 7, 0], .34, MAT.wood);
  }
  box(assembly, [18.8, .72, .7], [0, 7, 0], MAT.wood);
  for (const x of [-6, 0, 6]) cylinder(assembly, .09, .09, .82, [x, 7, 0], MAT.endGrain, 10, [Math.PI / 2, 0, 0]);
  const rig = new THREE.Group(); group.add(rig);
  beamBetween(rig, [-2.7, 0, 2.4], [0, 8.5, 0], .25, MAT.woodLight);
  beamBetween(rig, [2.7, 0, 2.4], [0, 8.5, 0], .25, MAT.woodLight);
  beamBetween(rig, [-2.2, 1.8, 1.9], [2.2, 1.8, 1.9], .15, MAT.wood);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 7, 0, 0, 8.5, 0, 0, 8.5, 0, 0, .1, 8], 3));
  const lines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#c4a875' })); group.add(lines);
  group.userData.assembly = assembly; group.userData.rig = rig; group.userData.lines = lines;
}

function makeRoofCourse(group, index) {
  const angle = Math.atan2(4, 9);
  const runAtEdge = 9 - index * 1.5;
  const run = runAtEdge - .75;
  const slopeWidth = Math.sqrt(1.5 * 1.5 + (1.5 * 4 / 9) ** 2) + .08;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const z = -10.4 + (j + .5) * 2.1;
      const p = box(group, [slopeWidth, .2, 2.06], [CX + side * run, 7 + (9 - run) * 4 / 9, z], (index + j) % 3 ? MAT.roof : MAT.roofAlt, [0, 0, side > 0 ? -angle : angle]);
      group.userData.pieces.push(p);
      if (j % 2 === 0) {
        const batten = box(group, [slopeWidth, .07, .08], [CX + side * run, 7.13 + (9 - run) * 4 / 9, z - 1], MAT.woodDark, [0, 0, side > 0 ? -angle : angle]);
        group.userData.pieces.push(batten);
      }
    }
  }
}

function wallPlanks(group, axis, fixed, start, end, openings = []) {
  const step = .58;
  let index = 0;
  for (let a = start; a < end - .01; a += step) {
    const mid = a + step / 2;
    const opening = openings.find(o => mid > o.min && mid < o.max);
    const addSegment = (y0, y1) => {
      if (y1 <= y0) return;
      const size = axis === 'x' ? [step - .025, y1 - y0, .34] : [.34, y1 - y0, step - .025];
      const pos = axis === 'x' ? [mid, (y0 + y1) / 2, fixed] : [fixed, (y0 + y1) / 2, mid];
      plank(group, size, pos, index);
    };
    if (opening) {
      addSegment(0, opening.bottom); addSegment(opening.top, 7);
    } else addSegment(0, 7);
    index++;
  }
}

function makeWindow(group, position, rotation, wide = 2.3) {
  group.position.set(...position); group.rotation.y = rotation;
  box(group, [wide + .25, .18, .22], [0, 1.35, 0], MAT.woodDark);
  box(group, [wide + .25, .18, .22], [0, -1.35, 0], MAT.woodDark);
  for (const x of [-wide / 2, wide / 2, 0]) box(group, [.13, 2.8, .2], [x, 0, 0], MAT.woodDark);
  box(group, [wide, .09, .18], [0, 0, 0], MAT.woodDark);
  const glass = box(group, [wide - .15, 2.55, .075], [0, 0, .025], MAT.glass);
  glass.castShadow = false;
  box(group, [wide + .55, .16, .48], [0, -1.48, .04], MAT.woodLight);
  const scaffold = new THREE.Group(); group.add(scaffold);
  box(scaffold, [wide + 1.1, .16, 1.15], [0, -2.15, .65], MAT.woodDark);
  for (const x of [-wide / 2, wide / 2]) for (const z of [.25, 1.05]) {
    box(scaffold, [.12, 2.15, .12], [x, -3.22, z], MAT.woodLight);
    beamBetween(scaffold, [x, -4.15, z], [x, -2.2, z + .7], .07, MAT.wood);
  }
  group.userData.scaffold = scaffold;
  group.userData.pieces = [...group.children];
}

function makeOven(group, upper = false) {
  if (!upper) {
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        if (row < 3 && col > 1 && col < 4) continue;
        const b = box(group, [.54, .27, 1.65], [-11.4 + col * .55 + (row % 2) * .12, .16 + row * .28, -7], (row + col) % 3 ? MAT.brick : MAT.mortar);
        group.userData.pieces.push(b);
      }
    }
    const arch = mesh(new THREE.TorusGeometry(.82, .18, 8, 20, Math.PI), MAT.brick, group, [-10, 1.0, -6.12], [0, 0, 0]); group.userData.pieces.push(arch);
    box(group, [3.8, .25, 2.1], [-10, 1.55, -7], MAT.stoneLight);
  } else {
    box(group, [1.9, 1.6, 1.5], [-10, 2.4, -7], MAT.iron);
    for (const x of [-10.75, -9.25]) for (const z of [-7.55, -6.45]) box(group, [.14, .65, .14], [x, 1.55, z], MAT.iron);
    box(group, [1.2, .78, .06], [-10, 2.25, -6.22], MAT.black);
    cylinder(group, .3, .3, 6.2, [-10, 6.25, -7], MAT.brick, 12);
    for (let y = 3.5; y < 9.3; y += .45) cylinder(group, .34, .34, .07, [-10, y, -7], MAT.mortar, 12);
    cylinder(group, .48, .38, .3, [-10, 9.45, -7], MAT.iron, 12);
    group.userData.pieces.push(...group.children);
  }
}

function makeStairs(group, inside = false) {
  const n = inside ? 14 : 12;
  const x = inside ? -12 : -18;
  const zTop = inside ? 4 : 14;
  const zBottom = inside ? -2 : 6;
  const yTop = inside ? FLOOR : 0;
  const yBottom = VAULT_FLOOR;
  for (let i = 0; i < n; i++) {
    const p = i / (n - 1);
    const z = lerp(zTop, zBottom, p), y = lerp(yTop, yBottom, p);
    const tread = box(group, [inside ? 2.25 : 3.25, .18, Math.abs(zTop - zBottom) / n + .12], [x, y - .09, z], i % 2 ? MAT.wood : MAT.woodLight);
    group.userData.pieces.push(tread);
    if (!inside && i % 2 === 0) {
      const riser = box(group, [3.25, Math.abs(yTop - yBottom) / n + .05, .14], [x, y + .12, z + .25], MAT.woodDark);
      group.userData.pieces.push(riser);
    }
  }
  for (const side of [-1, 1]) {
    const xx = x + side * (inside ? 1.17 : 1.7);
    beamBetween(group, [xx, yTop + 1, zTop], [xx, yBottom + 1, zBottom], .1, MAT.woodDark);
    for (let i = 0; i < 5; i++) {
      const p = i / 4;
      beamBetween(group, [xx, lerp(yTop, yBottom, p), lerp(zTop, zBottom, p)], [xx, lerp(yTop, yBottom, p) + 1, lerp(zTop, zBottom, p)], .09, MAT.wood);
    }
  }
  group.userData.pieces.push(...group.children.filter(c => !group.userData.pieces.includes(c)));
}

function makePortal(group) {
  for (const x of [-20, -16]) {
    box(group, [.55, 4.2, .7], [x, -1.65, 10.2], MAT.woodDark);
    box(group, [.85, .45, 1], [x, -3.55, 10.2], MAT.stoneLight);
    beamBetween(group, [x, .1, 10.2], [x + (x < -18 ? 1.3 : -1.3), 1.1, 10.2], .45, MAT.wood);
  }
  box(group, [5.1, .65, .8], [-18, 1.05, 10.2], MAT.woodDark);
  box(group, [5.5, .18, 1.1], [-18, 1.45, 10.2], MAT.snowBright);
  sign(group, 'UNDERHILL', 'TOY VAULTS · AUTHORIZED ELVES', [3.4, .82], [-18, .9, 10.64]);
  for (const x of [-20.4, -15.6]) lantern(group, [x, -.2, 10.7], .9);
  group.userData.pieces.push(...group.children);
}

function makeShoring(group, second) {
  const frames = second ? [-16, -12, -8, -4, 0] : [5, 2, -1, -4];
  for (const a of frames) {
    const x = second ? a : -18, z = second ? -5 : a;
    if (second) {
      for (const zz of [-6.75, -3.25]) box(group, [.32, 3.15, .32], [x, -2.2, zz], MAT.woodDark);
      box(group, [.35, .35, 3.85], [x, -.65, -5], MAT.wood);
    } else {
      for (const xx of [-19.75, -16.25]) box(group, [.32, 3.15, .32], [xx, -2.2, z], MAT.woodDark);
      box(group, [3.85, .35, .35], [-18, -.65, z], MAT.wood);
    }
    for (const side of [-1, 1]) {
      if (second) beamBetween(group, [x, -1.5, -5 + side * 1.75], [x, -.65, -5 + side * .9], .16, MAT.woodLight);
      else beamBetween(group, [-18 + side * 1.75, -1.5, z], [-18 + side * .9, -.65, z], .16, MAT.woodLight);
    }
  }
  group.userData.pieces.push(...group.children);
}

function makeTunnelFloor(group, second) {
  if (second) {
    let i = 0;
    for (let x = -18; x < 4; x += .55) plank(group, [.51, .16, 3.3], [x, -3.88, -5], i++);
  } else {
    let i = 0;
    for (let z = -5; z < 7; z += .55) plank(group, [3.3, .16, .51], [-18, -3.88, z], i++);
  }
}

function makeRawGallery(group) {
  group.userData.pieces.push(box(group, [22.5, .38, 3.8], [-7, -.48, -5], MAT.earth));
  for (const z of [-6.9, -3.1]) {
    for (const [x, width] of [[-16.6, 2.8], [-5.25, 3.5]]) {
      group.userData.pieces.push(box(group, [width, 3.4, .38], [x, -2.05, z], MAT.earth));
    }
  }
  group.userData.pieces.push(box(group, [.5, 3.4, 4.1], [4.25, -2.05, -5], MAT.earth));
}

function makeRawRoom(group, center, size) {
  const [x, z] = center, [w, d] = size;
  const raw = MAT.earth;
  const parts = [
    box(group, [w, .4, d], [x, -.48, z], raw),
    box(group, [w, 3.4, .45], [x, -2.05, z - d / 2], raw),
  ];
  // Raw cuts share the same gallery openings as the later masonry lining.
  for (const side of [-1, 1]) for (const dz of [-2.75, 2.75]) {
    parts.push(box(group, [.45, 3.4, 1.5], [x + side * w / 2, -2.05, z + dz], raw));
  }
  if (x < -5) {
    parts.push(box(group, [1.8, 3.4, .45], [-14.1, -2.05, z + d / 2], raw));
    parts.push(box(group, [3.8, 3.4, .45], [-8.9, -2.05, z + d / 2], raw));
  } else parts.push(box(group, [w, 3.4, .45], [x, -2.05, z + d / 2], raw));
  group.userData.pieces.push(...parts);
  for (let i = 0; i < 9; i++) {
    const rock = sphere(group, .35 + (i % 3) * .12, [x - w / 2 + .5 + (i * 1.37) % (w - 1), -3.45, z - d / 2 + .5 + (i * 1.91) % (d - 1)], MAT.stone, 7);
    rock.scale.y = .6; group.userData.pieces.push(rock);
  }
}

function makeVaultWalls(group, second) {
  const x = second ? 0 : -11, z = -5, w = second ? 7 : 8, d = 7;
  const blockMat = second ? MAT.stoneLight : MAT.stone;
  // Block walls have real door gaps on the gallery axis.
  for (let xx = x - w / 2 + .35; xx < x + w / 2; xx += .7) {
    for (let row = 0; row < 7; row++) {
      const back = box(group, [.66, .39, .36], [xx + (row % 2) * .08, -3.58 + row * .41, z - d / 2], (row + Math.round(xx)) % 4 ? blockMat : MAT.mortar);
      group.userData.pieces.push(back);
      if (!(x < -5 && xx > -13.2 && xx < -10.8 && row < 6)) {
        const front = box(group, [.66, .39, .36], [xx, -3.58 + row * .41, z + d / 2], blockMat);
        group.userData.pieces.push(front);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let zz = z - d / 2 + .35; zz < z + d / 2; zz += .7) {
      if (zz > -6.35 && zz < -3.65) continue;
      for (let row = 0; row < 7; row++) {
        const b = box(group, [.36, .39, .66], [x + side * w / 2, -3.58 + row * .41, zz], blockMat);
        group.userData.pieces.push(b);
      }
    }
  }
  for (const xx of [x - w / 2 + .25, x + w / 2 - .25]) for (const zz of [z - d / 2 + .25, z + d / 2 - .25]) {
    box(group, [.28, 3.1, .28], [xx, -2.25, zz], MAT.woodDark);
  }
  box(group, [w + .3, .25, d + .3], [x, -.68, z], MAT.woodDark);
  group.userData.pieces.push(...group.children.filter(c => !group.userData.pieces.includes(c)));
}

function makeVaultFloor(group, second) {
  const x = second ? 0 : -11, w = second ? 6.7 : 7.7;
  let i = 0;
  for (let xx = x - w / 2 + .3; xx < x + w / 2; xx += .55) {
    // The assembly-vault stairwell remains physically open.
    if (!second && xx > -13.25 && xx < -10.75) {
      plank(group, [.51, .14, 4.6], [xx, -3.87, -5.9], i++);
    } else plank(group, [.51, .14, 6.7], [xx, -3.87, -5], i++);
  }
  for (const z of [-8.1, -1.9]) box(group, [w, .12, .16], [x, -3.74, z], MAT.iron);
}

function makeRacks(group) {
  for (const x of [-2.4, .1, 2.25]) {
    for (const xx of [x - .85, x + .85]) for (const z of [-7.9, -7]) box(group, [.13, 2.75, .13], [xx, -2.4, z], MAT.woodDark);
    for (const y of [-3.55, -2.65, -1.75]) {
      box(group, [1.9, .14, 1.1], [x, y, -7.45], MAT.woodLight);
      if (y > -3) {
        crate(group, [x - .38, y + .08, -7.42], .42, MAT.woodLight, 'TOYS');
        crate(group, [x + .38, y + .08, -7.42], .42, MAT.wood, 'PARTS');
      }
    }
  }
  group.userData.pieces.push(...group.children);
}

function makeHoist(group) {
  for (const x of [-9.1, -6.9]) box(group, [.25, 3.05, .25], [x, -2.25, -2.2], MAT.woodDark);
  box(group, [2.6, .3, .35], [-8, -.75, -2.2], MAT.wood);
  const wheel = mesh(new THREE.TorusGeometry(.42, .09, 8, 18), MAT.iron, group, [-8, -1.15, -2.2], [0, Math.PI / 2, 0]);
  for (let a = 0; a < 6; a++) beamBetween(wheel, [0, 0, 0], [Math.cos(a * Math.PI / 3) * .38, Math.sin(a * Math.PI / 3) * .38, 0], .04, MAT.iron);
  const ropeMesh = cylinder(group, .025, .025, 1.9, [-8, -2.1, -2.2], MAT.rope, 6);
  const load = new THREE.Group(); group.add(load); load.position.set(-8, -3.45, -2.2);
  box(load, [1.35, .14, 1.1], [0, 0, 0], MAT.woodDark);
  crate(load, [0, .08, 0], .62, MAT.woodLight, 'PARTS');
  group.userData.load = load; group.userData.rope = ropeMesh; group.userData.pieces = [...group.children];
}

function makeConveyor(group) {
  const length = 13;
  box(group, [length, .18, 1.25], [-3.6, -2.75, -4.8], MAT.iron);
  box(group, [length - .2, .08, 1.02], [-3.6, -2.62, -4.8], MAT.black);
  for (let x = -9.8; x <= 2.8; x += .65) {
    cylinder(group, .12, .12, 1.17, [x, -2.58, -4.8], MAT.ironLight, 10, [Math.PI / 2, 0, 0]);
  }
  for (const x of [-9.5, -6, -2.5, 1.8]) for (const z of [-5.25, -4.35]) box(group, [.16, 1.05, .16], [x, -3.3, z], MAT.iron);
  const motor = cylinder(group, .35, .35, .7, [2.8, -2.95, -5.55], MAT.copper, 12, [Math.PI / 2, 0, 0]);
  group.userData.rollers = group.children.filter(c => c.geometry?.type === 'CylinderGeometry');
  group.userData.motor = motor; group.userData.pieces = [...group.children];
}

function makeMainFloor(group, joists) {
  if (joists) {
    for (let z = -9.5; z < 6; z += 1.35) {
      box(group, [17.6, .32, .25], [CX, -.02, z], MAT.woodDark);
    }
  } else {
    let i = 0;
    for (let x = -13.75; x < 4; x += .55) {
      if (x > -13.25 && x < -10.75) {
        plank(group, [.51, .16, 7.4], [x, .1, -6.1], i++);
        plank(group, [.51, .16, 1.6], [x, .1, 5.1], i++);
      } else plank(group, [.51, .16, 15.65], [x, .1, -2], i++);
    }
  }
  group.userData.pieces.push(...group.children.filter(c => !group.userData.pieces.includes(c)));
}

function makeBench(group, x, z, rotation = 0) {
  const b = new THREE.Group(); b.position.set(x, FLOOR, z); b.rotation.y = rotation; group.add(b);
  box(b, [3.3, .22, 1.25], [0, 1.2, 0], MAT.woodLight);
  for (const xx of [-1.4, 1.4]) for (const zz of [-.45, .45]) box(b, [.18, 1.2, .18], [xx, .6, zz], MAT.woodDark);
  box(b, [3.1, .1, .85], [0, .35, 0], MAT.wood);
  box(b, [3.3, 1.35, .12], [0, 1.95, -.58], MAT.woodDark);
  for (let i = 0; i < 5; i++) {
    beamBetween(b, [-1.2 + i * .55, 2.3, -.48], [-1.2 + i * .55, 1.75 + (i % 2) * .2, -.48], .055, i % 2 ? MAT.ironLight : MAT.copper);
  }
  box(b, [.48, .32, .42], [-.85, 1.47, 0], MAT.red);
  cylinder(b, .17, .17, .6, [.6, 1.5, 0], MAT.gold, 10, [0, 0, Math.PI / 2]);
  group.userData.pieces.push(b);
}

function makeMachines(group) {
  for (const [x, z] of [[0, -5], [0, -1], [-6, -5]]) {
    const m = new THREE.Group(); m.position.set(x, FLOOR, z); group.add(m);
    box(m, [2.1, .25, 1.15], [0, .25, 0], MAT.iron);
    for (const xx of [-.75, .75]) box(m, [.32, 1.1, .65], [xx, .85, 0], MAT.iron);
    const wheel = mesh(new THREE.TorusGeometry(.48, .08, 8, 20), MAT.copper, m, [-.72, 1.3, 0], [0, Math.PI / 2, 0]);
    for (let a = 0; a < 6; a++) beamBetween(wheel, [0, 0, 0], [Math.cos(a * Math.PI / 3) * .43, Math.sin(a * Math.PI / 3) * .43, 0], .04, MAT.iron);
    cylinder(m, .16, .16, 1.5, [0, 1.3, 0], MAT.ironLight, 10, [0, 0, Math.PI / 2]);
    box(m, [.4, .65, .45], [.65, 1.45, 0], MAT.red);
    group.userData.wheels ||= []; group.userData.wheels.push(wheel); group.userData.pieces.push(m);
  }
}

function makeDormer(group, index) {
  const z = index ? 2 : -6;
  group.position.set(-.25, 9.1, z);
  box(group, [2.3, 2.2, 2.6], [0, 1.05, 0], MAT.wall);
  box(group, [.12, 1.55, 1.4], [1.18, 1.05, 0], MAT.glass);
  for (const zz of [-.82, 0, .82]) box(group, [.18, 1.9, .12], [1.28, 1.05, zz], MAT.woodDark);
  for (const y of [.15, 1.05, 2]) box(group, [.18, .12, 1.85], [1.28, y, 0], MAT.woodDark);
  for (const side of [-1, 1]) {
    box(group, [2.9, .18, 1.85], [0, 2.45, side * .72], MAT.roof, [side * .58, 0, 0]);
    box(group, [2.95, .08, .16], [0, 2.97, 0], MAT.snowBright);
  }
  group.userData.pieces.push(...group.children);
}

function makeToy(parent, index, position = [0, 0, 0]) {
  const g = new THREE.Group(); parent.add(g); g.position.set(...position);
  const colors = [MAT.red, MAT.green, MAT.gold, MAT.copper];
  if (index % 3 === 0) {
    box(g, [.48, .3, .3], [0, .18, 0], colors[index % 4]);
    for (const x of [-.17, .17]) for (const z of [-.17, .17]) cylinder(g, .09, .09, .06, [x, .08, z], MAT.iron, 8, [Math.PI / 2, 0, 0]);
  } else if (index % 3 === 1) {
    box(g, [.34, .42, .26], [0, .25, 0], colors[index % 4]);
    sphere(g, .17, [0, .55, 0], MAT.woodLight, 10);
    cylinder(g, 0, .2, .28, [0, .76, 0], MAT.red, 8);
  } else {
    box(g, [.5, .13, .35], [0, .12, 0], colors[index % 4]);
    box(g, [.22, .32, .22], [.08, .32, 0], MAT.woodLight);
    beamBetween(g, [-.25, .22, 0], [.3, .22, 0], .05, MAT.iron);
  }
  g.scale.setScalar(.85); return g;
}

export class Workshop {
  constructor(scene, timeline) {
    this.scene = scene; this.timeline = timeline;
    this.root = new THREE.Group(); scene.add(this.root);
    this.shellGroup = new THREE.Group(); this.root.add(this.shellGroup);
    this.floorGroup = new THREE.Group(); this.root.add(this.floorGroup);
    this.undergroundGroup = new THREE.Group(); this.root.add(this.undergroundGroup);
    this.interiorGroup = new THREE.Group(); this.root.add(this.interiorGroup);
    this.stepGroups = new Map(); this.colliders = []; this.stockMeshes = [];
    this.createGeology();
    this.createSite();
    for (const s of timeline.steps) this.createStep(s);
    this.createStockyard();
    this.createLights();
  }

  groupFor(s, shell = false) {
    const g = new THREE.Group(); g.userData.pieces = []; g.userData.step = s;
    (shell ? this.shellGroup : s.phase >= 2 && s.phase <= 3 ? this.undergroundGroup : this.root).add(g);
    this.stepGroups.set(s.id, g); return g;
  }

  collider(size, pos, stepId, minY = 0, maxY = 7) {
    this.colliders.push({ minX: pos[0] - size[0] / 2, maxX: pos[0] + size[0] / 2, minZ: pos[2] - size[2] / 2, maxZ: pos[2] + size[2] / 2, minY, maxY, stepId });
  }

  createGeology() {
    this.geologyGroup = new THREE.Group(); this.root.add(this.geologyGroup);
    const earth = material('#405153', { roughness: 1 });
    box(this.geologyGroup, [26.5, 4, .55], [-8.2, -2.35, -10.1], earth);
    box(this.geologyGroup, [.55, 4, 26], [-21.1, -2.35, 2.5], earth);
    box(this.geologyGroup, [.55, 4, 9.2], [4.65, -2.35, -5.5], earth);
    box(this.geologyGroup, [7.9, 4, .55], [-17.15, -2.35, -1.05], earth);
    box(this.geologyGroup, [15.6, 4, .55], [-3, -2.35, -1.05], earth);
  }

  createSite() {
    this.siteProps = new THREE.Group(); this.root.add(this.siteProps);
    for (const x of [-12.2, -9.8]) {
      beamBetween(this.siteProps, [x - .5, 0, 10], [x + .5, 1.1, 10], .13, MAT.woodDark);
      beamBetween(this.siteProps, [x + .5, 0, 10], [x - .5, 1.1, 10], .13, MAT.woodDark);
      box(this.siteProps, [1.5, .15, .35], [x, 1.05, 10], MAT.wood);
    }
    cylinder(this.siteProps, .32, .32, 3.4, [-11, 1.35, 10], MAT.wood, 12, [0, 0, Math.PI / 2]);
    for (let x = -12.3; x < -9.5; x += .4) cylinder(this.siteProps, .325, .325, .025, [x, 1.35, 10], MAT.endGrain, 12, [0, 0, Math.PI / 2]);
    this.sawBlade = box(this.siteProps, [1.9, .32, .045], [-11, 1.65, 10.05], MAT.ironLight);
    for (let i = 0; i < 12; i++) cylinder(this.siteProps, 0, .055, .13, [-11.85 + i * .15, 1.46, 10.05], MAT.ironLight, 3, [0, 0, Math.PI]);
    const planTable = new THREE.Group(); this.siteProps.add(planTable); planTable.position.set(-3, 0, 10);
    box(planTable, [2.3, .16, 1.35], [0, 1.05, 0], MAT.woodLight);
    for (const x of [-.9, .9]) for (const z of [-.45, .45]) box(planTable, [.14, 1, .14], [x, .5, z], MAT.woodDark);
    const paper = material('#d9e1d4');
    box(planTable, [1.65, .025, .95], [0, 1.15, 0], paper, [0, .1, 0]);
    for (let i = 0; i < 4; i++) box(planTable, [1.2 - i * .12, .012, .018], [0, 1.17, -.3 + i * .18], MAT.green, [0, .1, 0], false);
  }

  createStep(s) {
    const g = this.groupFor(s, ['roof', 'wall', 'glass', 'dormer', 'stove', 'cupola'].includes(s.kind));
    switch (s.kind) {
      case 'survey': {
        for (const x of [-14, 4]) for (const z of [-10, 6]) {
          box(g, [.12, 1.1, .12], [x, .5, z], MAT.woodLight);
          rope(g, [[x, .75, z], [CX, .75, z]], .018, MAT.rope);
        }
        rope(g, [[-14, .76, -10], [4, .76, -10], [4, .76, 6], [-14, .76, 6], [-14, .76, -10]], .022, MAT.rope);
        g.userData.pieces.push(...g.children); break;
      }
      case 'carpentry': {
        if (s.id === 'sill') {
          for (const z of [-10, 6]) box(g, [18.6, .45, .55], [CX, .1, z], MAT.woodDark);
          for (const x of [-14, 4]) box(g, [.55, .45, 16], [x, .1, -2], MAT.woodDark);
        } else if (s.id === 'cupola') {
          box(g, [3.2, .35, 3.2], [-5, 11.2, -2], MAT.woodDark);
          for (const x of [-6.25, -3.75]) for (const z of [-3.25, -.75]) box(g, [.22, 2.1, .22], [x, 12.25, z], MAT.woodLight);
          for (const z of [-3.15, -.85]) box(g, [2.35, 1.45, .07], [-5, 12.25, z], MAT.glass);
          cylinder(g, 0, 2.65, 1.7, [-5, 14.1, -2], MAT.roof, 4, [0, Math.PI / 4, 0]);
          sphere(g, .18, [-5, 15.1, -2], MAT.gold, 10);
          beamBetween(g, [-5, 14.9, -2], [-5, 15.8, -2], .07, MAT.gold);
        }
        g.userData.pieces.push(...g.children); break;
      }
      case 'raise': makeBent(g, s.site[2]); break;
      case 'hammer': {
        for (const z of [-8, -2, 4]) {
          box(g, [18.4, .38, .38], [CX, 7.75, z], MAT.woodDark);
          for (const x of [-14, 4]) {
            box(g, [.85, .65, .05], [x, 6.65, z + .36], MAT.iron);
            for (const y of [6.45, 6.8]) cylinder(g, .06, .06, .12, [x, y, z + .42], MAT.ironLight, 8, [Math.PI / 2, 0, 0]);
          }
        }
        box(g, [.45, .45, 16.8], [CX, 11.05, -2], MAT.woodDark);
        g.userData.pieces.push(...g.children); break;
      }
      case 'roof': makeRoofCourse(g, s.index); break;
      case 'wall': {
        if (s.id === 'back-wall') {
          wallPlanks(g, 'x', -10, -14, 4, [{ min: -8, max: -5.5, bottom: 3, top: 5.6 }]);
          this.collider([18, 7, .4], [CX, 3.5, -10], s.id);
        } else if (s.id === 'left-wall') {
          wallPlanks(g, 'z', -14, -10, 6, [{ min: -6, max: -3.4, bottom: 3, top: 5.6 }, { min: .2, max: 2.8, bottom: 3, top: 5.6 }]);
          this.collider([.4, 7, 16], [-14, 3.5, -2], s.id);
        } else if (s.id === 'right-wall') {
          wallPlanks(g, 'z', 4, -10, 6, [{ min: -6, max: -3.4, bottom: 3, top: 5.6 }, { min: .2, max: 2.8, bottom: 3, top: 5.6 }]);
          this.collider([.4, 7, 16], [4, 3.5, -2], s.id);
        } else {
          wallPlanks(g, 'x', 6, -14, -6.7, [{ min: -11.8, max: -9.2, bottom: 3, top: 5.6 }]);
          wallPlanks(g, 'x', 6, -3.3, 4, [{ min: -.9, max: 1.5, bottom: 3, top: 5.6 }]);
          box(g, [3.4, 2.8, .34], [CX, 5.6, 6], MAT.wall);
          box(g, [3.8, .42, .6], [CX, 4.12, 6], MAT.woodDark);
          this.collider([7.3, 7, .4], [-10.35, 3.5, 6], s.id);
          this.collider([7.3, 7, .4], [.35, 3.5, 6], s.id);
        }
        g.userData.pieces.push(...g.children.filter(c => !g.userData.pieces.includes(c))); break;
      }
      case 'glass': {
        const configs = [
          [[.3, 4.3, 6.22], 0, 2.2], [[4.22, 4.3, -4.7], Math.PI / 2, 2.3],
          [[-10.5, 4.3, 6.22], 0, 2.25], [[-14.22, 4.3, -4.7], Math.PI / 2, 2.3],
        ];
        const c = configs[s.index]; makeWindow(g, c[0], c[1], c[2]); break;
      }
      case 'masonry': makeOven(g, false); this.collider([3.5, 2, 2], [-10, 1, -7], s.id, 0, 2); break;
      case 'stove': makeOven(g, true); break;
      case 'entrance': {
        for (const x of [-20.2, -15.8]) {
          for (let z = 10; z < 16; z += .75) for (let y = 0; y < 3; y++) {
            const b = box(g, [.55, .36, .7], [x, -.2 + y * .37 - (z - 10) * .15, z], (y + Math.round(z)) % 4 ? MAT.stone : MAT.stoneLight);
            g.userData.pieces.push(b);
          }
        }
        box(g, [5.4, .2, 6.5], [-18, -.12, 13], MAT.stoneLight);
        break;
      }
      case 'stairs': makeStairs(g, false); break;
      case 'portal': makePortal(g); break;
      case 'excavate': {
        if (s.index === 0) {
          for (let z = 6; z > -5; z -= 1.2) {
            const part = new THREE.Group(); g.add(part);
            box(part, [3.8, .35, 1.2], [-18, -.48, z], MAT.earth);
            for (const x of [-19.9, -16.1]) box(part, [.3, 3.4, 1.2], [x, -2.1, z], MAT.earth);
            g.userData.pieces.push(part);
          }
        } else if (s.index === 2) makeRawGallery(g);
        else makeRawRoom(g, s.index === 1 ? [-11, -5] : [0, -5], s.index === 1 ? [8, 7] : [7, 7]);
        break;
      }
      case 'shoring': makeShoring(g, s.index === 1); break;
      case 'tunnelFloor': makeTunnelFloor(g, s.index === 1); break;
      case 'vaultWall': makeVaultWalls(g, s.index === 1); break;
      case 'vaultFloor': makeVaultFloor(g, s.index === 1); break;
      case 'racks': makeRacks(g); break;
      case 'hoist': makeHoist(g); break;
      case 'conveyor': makeConveyor(g); break;
      case 'floor': makeMainFloor(g, s.id === 'joists'); if (s.id === 'floorboards') this.floorGroup.add(g); break;
      case 'dormer': makeDormer(g, s.index); break;
      case 'benches': {
        makeBench(g, -2.8, 2.4, Math.PI); makeBench(g, -2.8, -2.1, 0); makeBench(g, -8, 2.4, Math.PI);
        this.collider([3.5, 1.5, 1.4], [-2.8, .8, 2.4], s.id, 0, 1.6);
        this.collider([3.5, 1.5, 1.4], [-2.8, .8, -2.1], s.id, 0, 1.6); break;
      }
      case 'machines': makeMachines(g); this.collider([2.3, 1.8, 1.4], [0, .9, -5], s.id, 0, 2); break;
      case 'insideStairs': makeStairs(g, true); break;
      case 'trim': {
        for (let x = -13.5; x <= 3.6; x += 1.05) {
          sphere(g, .09, [x, 6.65 + Math.sin(x) * .16, 6.5], MAT.warmGlow, 8);
          if (x < 3) rope(g, [[x, 6.72, 6.48], [x + .52, 6.48, 6.48], [x + 1.05, 6.65 + Math.sin(x + 1.05) * .16, 6.5]], .018, MAT.iron);
        }
        for (const z of [-9, -5, -1, 3]) lantern(g, [3.4, 5.8, z], .85);
        for (const x of [-13.3, -10.7]) {
          beamBetween(g, [x, 1.1, -2], [x, 1.1, 4], .09, MAT.woodDark);
          for (const z of [-2, 0, 2, 4]) beamBetween(g, [x, .15, z], [x, 1.1, z], .08, MAT.wood);
        }
        // Snow caps sit above, never coplanar with, the roof boards.
        box(g, [.38, .18, 17.2], [-5, 11.35, -2], MAT.snowBright);
        for (const x of [-14.25, 4.25]) box(g, [.48, .2, 17.2], [x, 7.15, -2], MAT.snowBright);
        g.userData.pieces.push(...g.children); break;
      }
      case 'fire': {
        const glow = box(g, [1.2, .65, .08], [-10, .75, -6.08], MAT.warmGlow); g.userData.glow = glow;
        for (let i = 0; i < 7; i++) cylinder(g, .1, .13, .8, [-10.5 + i * .16, .55, -5.98], i % 2 ? MAT.red : MAT.gold, 7, [Math.PI / 2, 0, .4]);
        const light = new THREE.PointLight('#ff9b45', 0, 18, 2); light.position.set(-10, 2, -5.5); g.add(light); g.userData.light = light;
        g.userData.pieces.push(...g.children.filter(c => c.isMesh)); break;
      }
      case 'wiring': {
        for (const [x, z] of [[-8, -3], [0, -3], [-5, 3], [-11, -5], [0, -5]]) {
          const underground = z === -5 && (x === -11 || x === 0);
          const y = underground ? -1 : 5.4;
          beamBetween(g, [x, y + 1.1, z], [x, y + .35, z], .045, MAT.iron);
          lantern(g, [x, y, z], underground ? .85 : 1.15);
          const l = new THREE.PointLight('#ffd18a', underground ? 10 : 14, underground ? 10 : 13, 2);
          l.position.set(x, y - .2, z); g.add(l);
        }
        g.userData.pieces.push(...g.children.filter(c => c.isMesh)); break;
      }
      case 'toys': {
        g.userData.toys = [];
        for (let i = 0; i < 18; i++) { const toy = makeToy(g, i); g.userData.toys.push(toy); g.userData.pieces.push(toy); }
        break;
      }
      case 'doors': {
        const left = new THREE.Group(), right = new THREE.Group();
        left.position.set(-6.65, FLOOR, 6.05); right.position.set(-3.35, FLOOR, 6.05); g.add(left, right);
        box(left, [1.58, 3.75, .2], [.79, 1.88, 0], MAT.green);
        box(right, [1.58, 3.75, .2], [-.79, 1.88, 0], MAT.green);
        for (const pivot of [left, right]) {
          for (const y of [.5, 1.85, 3.25]) box(pivot, [1.4, .12, .24], [pivot === left ? .79 : -.79, y, 0], MAT.gold);
          sphere(pivot, .08, [pivot === left ? 1.35 : -1.35, 1.8, .17], MAT.gold, 8);
        }
        g.userData.left = left; g.userData.right = right;
        sign(g, 'SANTA’S WORKSHOP', 'NORTHLIGHT TOY CO. · EST. 1826', [5.8, 1.3], [-5, 5.45, 6.28]);
        g.userData.pieces.push(...g.children); break;
      }
      case 'open': {
        for (const [x, z] of [[-7, 8], [-3, 8], [-8, 9.2], [-2.2, 9.4]]) crate(g, [x, .02, z], .65, MAT.red, 'FOR SANTA');
        const wreath = mesh(new THREE.TorusGeometry(.63, .17, 8, 20), MAT.green, g, [-5, 4.95, 6.5]);
        for (let i = 0; i < 8; i++) sphere(wreath, .07, [Math.cos(i * Math.PI / 4) * .62, Math.sin(i * Math.PI / 4) * .62, .12], MAT.red, 8);
        g.userData.pieces.push(...g.children); break;
      }
      default: g.userData.pieces.push(...g.children);
    }
    g.visible = false;
  }

  createStockyard() {
    this.stockyard = new THREE.Group(); this.root.add(this.stockyard);
    const positions = [[8, 11], [10, 11], [8, 13], [10, 13], [6.5, 11], [6.5, 13], [12, 11], [12, 13]];
    Object.keys(stockAt(0, this.timeline)).forEach((ware, i) => {
      const g = new THREE.Group(); this.stockyard.add(g); g.position.set(positions[i][0], .02, positions[i][1]);
      if (ware === 'timber') {
        for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) box(g, [3, .28, .28], [0, .2 + y * .29, z * .36], MAT.wood);
        for (const x of [-.9, .9]) rope(g, [[x, .05, -.2], [x, .9, -.2], [x, .9, .55], [x, .05, .55]], .025, MAT.iron);
      } else if (ware === 'boards') {
        for (let y = 0; y < 6; y++) box(g, [2.8, .12, 1.05], [0, .1 + y * .13, 0], y % 2 ? MAT.woodLight : MAT.wall);
        for (const x of [-.8, .8]) box(g, [.05, .85, 1.1], [x, .4, 0], MAT.rope);
      } else if (ware === 'bricks') {
        box(g, [1.6, .16, 1.25], [0, .08, 0], MAT.woodDark);
        for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) box(g, [.45, .2, .48], [-.5 + x * .5 + (y % 2) * .08, .26 + y * .21, -.28 + z * .55], MAT.brick);
      } else if (ware === 'iron') {
        box(g, [1.2, 1.15, 1.1], [0, .58, 0], MAT.iron);
        cylinder(g, .16, .16, 1.2, [.3, 1.6, 0], MAT.iron, 10);
        box(g, [.65, .45, .04], [0, .55, .57], MAT.black);
      } else crate(g, [0, 0, 0], 1, ware === 'toys' ? MAT.red : MAT.woodLight, ware.toUpperCase());
      this.stockMeshes.push({ ware, group: g });
    });
  }

  createLights() {
    this.warmFill = new THREE.PointLight('#ffc47a', 0, 30, 2); this.warmFill.position.set(-5, 5, -1); this.scene.add(this.warmFill);
    this.vaultFill = new THREE.PointLight('#e8b76e', 0, 20, 2); this.vaultFill.position.set(-7, -1.3, -5); this.scene.add(this.vaultFill);
  }

  setBuild(group, p, speed = 2.1) {
    const list = group.userData.pieces || [];
    const amount = clamp(p * speed);
    list.forEach((part, i) => { part.visible = amount >= i / Math.max(1, list.length); });
  }

  update(t, realT, stock) {
    for (const s of this.timeline.steps) {
      const g = this.stepGroups.get(s.id);
      if (!g) continue;
      if (t < s.start) { g.visible = false; continue; }
      g.visible = true;
      const p = clamp((t - s.start) / s.duration);
      if (s.kind === 'raise') {
        const q = smooth(clamp((p - .2) / .58));
        const carry = smooth(clamp(p / .15));
        const lower = smooth(clamp((p - .15) / .05));
        g.userData.assembly.rotation.x = -Math.PI / 2 * (1 - q);
        g.userData.assembly.position.z = 6 * (1 - carry);
        g.userData.assembly.position.y = 1.2 * (1 - lower);
        g.userData.rig.visible = p > .15 && p < .88;
        g.userData.lines.visible = p > .15 && p < .88;
        const end = new THREE.Vector3(0, 7, 0).applyEuler(g.userData.assembly.rotation).add(g.userData.assembly.position);
        const a = g.userData.lines.geometry.attributes.position;
        a.setXYZ(0, end.x, end.y, end.z); a.needsUpdate = true;
      } else if (s.kind === 'doors') {
        this.setBuild(g, p, 3);
        const open = smooth(clamp((t - this.timeline.steps.find(x => x.id === 'open').start) / 4));
        g.userData.left.rotation.y = open * 1.28;
        g.userData.right.rotation.y = -open * 1.28;
      } else if (s.kind === 'toys') {
        g.userData.toys.forEach((toy, i) => {
          toy.visible = p * 1.6 > i / 18 || t >= s.end;
          const travel = t < s.end ? (i / 18) * .75 : ((t - s.end) * .13 + i / 18) % 1;
          toy.position.set(-9.6 + travel * 12.1, -2.48, -4.8);
          toy.rotation.y = Math.sin(i * 3) * .2;
        });
      } else {
        this.setBuild(g, p, s.kind === 'excavate' ? 1 : 2.2);
      }
      if (s.kind === 'glass') g.userData.scaffold.visible = p < .99;
      if (s.kind === 'hoist' && t >= s.start) {
        const cycle = (Math.sin((t - s.start) * .55) + 1) / 2;
        g.userData.load.position.y = -3.45 + cycle * 1.25;
        g.userData.rope.scale.y = 1 - cycle * .55;
        g.userData.rope.position.y = -1.15 - (1.9 * (1 - cycle * .55)) / 2;
      }
      if (s.kind === 'conveyor' && t >= s.end) for (const r of g.userData.rollers) r.rotation.y = t * 2;
      if (s.kind === 'machines' && t >= s.end) for (const w of g.userData.wheels) w.rotation.z = t * 1.8;
      if (s.kind === 'fire') {
        const q = clamp((t - s.start) / 3);
        g.userData.light.intensity = q * (18 + Math.sin(realT * 9) * 1.8);
        g.userData.glow.scale.y = .9 + Math.sin(realT * 11) * .08;
      }
    }
    for (const item of this.stockMeshes) item.group.visible = stock[item.ware] > 0;
    this.warmFill.intensity = t > 272 ? 20 : t > 90 ? 4 : 0;
    this.vaultFill.intensity = t > 272 ? 10 : t > 217 ? 4 : 0;
  }

  done(id, t) { const s = this.timeline.steps.find(x => x.id === id); return !!s && t >= s.end; }
  started(id, t) { const s = this.timeline.steps.find(x => x.id === id); return !!s && t >= s.start; }

  getFloorHeight(x, z, currentY, t) {
    const inInsideStair = x > -13.2 && x < -10.8 && z > -2.2 && z < 4.25;
    if (inInsideStair && this.done('inside-stairs', t) && (currentY < .55 || z > 3.5)) {
      return lerp(VAULT_FLOOR, FLOOR, clamp((z + 2) / 6));
    }
    if (x > -19.65 && x < -16.35 && z > 5.8 && z < 14.3 && this.done('entry-stairs', t)) {
      return lerp(VAULT_FLOOR, 0, clamp((z - 6) / 8));
    }
    if (currentY < -.65 && this.isUndergroundWalkable(x, z, t)) return VAULT_FLOOR;
    if (x > -13.75 && x < 3.75 && z > -9.75 && z < 5.8 && this.done('floorboards', t)) return FLOOR;
    return 0;
  }

  isUndergroundWalkable(x, z, t) {
    if (!this.done('tunnel-floor-1', t)) return false;
    const corridor = x > -19.55 && x < -16.45 && z > -6.5 && z < 6.2;
    const cross = this.done('tunnel-floor-2', t) && x > -18.2 && x < 3.25 && z > -6.35 && z < -3.65;
    const room1 = this.done('room-floor-1', t) && x > -14.65 && x < -7.35 && z > -8.15 && z < -1.85;
    const room2 = this.done('vault-floor-2', t) && x > -3.15 && x < 3.15 && z > -8.15 && z < -1.85;
    const stair = this.done('inside-stairs', t) && x > -13.2 && x < -10.8 && z > -2.2 && z < 4.2;
    const entry = this.done('entry-stairs', t) && x > -19.6 && x < -16.4 && z > 5.8 && z < 14.2;
    return corridor || cross || room1 || room2 || stair || entry;
  }

  canOccupy(x, z, y, t, radius = .3) {
    if (x < -48 || x > 45 || z < -42 || z > 43) return false;
    if (y < -.65 && !this.isUndergroundWalkable(x, z, t)) return false;
    for (const c of this.colliders) {
      if (!this.started(c.stepId, t)) continue;
      if (y + 1.6 < c.minY || y > c.maxY) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) return false;
    }
    return true;
  }

  activeColliders(t) { return this.colliders.filter(c => this.started(c.stepId, t)); }
}
