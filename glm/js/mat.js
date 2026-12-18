import * as THREE from '../lib/three.module.js';

function cv(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}
function tex(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function noise(ctx, size, alpha, n = 2600) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(Math.random() * 255);
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
}

function woodCanvas() {
  const [c, x] = cv(256);
  x.fillStyle = '#9c6b3f';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(${60 + Math.random() * 50},${30 + Math.random() * 20},${12},${0.12 + Math.random() * 0.18})`;
    x.lineWidth = 1 + Math.random() * 3;
    x.beginPath();
    const y0 = Math.random() * 256;
    x.moveTo(0, y0);
    for (let px = 0; px <= 256; px += 16) x.lineTo(px, y0 + Math.sin(px * 0.05 + i) * 4);
    x.stroke();
  }
  noise(x, 256, 0.05);
  return c;
}
function plankCanvas() {
  const [c, x] = cv(256);
  const cols = ['#b3804f', '#a87946', '#bd8a58', '#9e7042'];
  for (let p = 0; p < 8; p++) {
    x.fillStyle = cols[p % 4];
    x.fillRect(0, p * 32, 256, 31);
    x.fillStyle = 'rgba(50,28,10,.55)';
    x.fillRect(0, p * 32 + 31, 256, 1);
    for (let i = 0; i < 22; i++) {
      x.strokeStyle = 'rgba(120,80,40,.25)';
      x.beginPath();
      const y0 = p * 32 + Math.random() * 30;
      x.moveTo(0, y0);
      x.lineTo(256, y0 + (Math.random() - 0.5) * 6);
      x.stroke();
    }
  }
  noise(x, 256, 0.05);
  return c;
}
function stoneCanvas() {
  const [c, x] = cv(256);
  x.fillStyle = '#8d9aa8';
  x.fillRect(0, 0, 256, 256);
  const rows = 6, bw = 64, bh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 32;
    for (let b = -1; b < 5; b++) {
      const px = b * bw + off, py = r * bh;
      const g = 150 + Math.random() * 40;
      x.fillStyle = `rgb(${g - 22},${g - 8},${g + 6})`;
      x.fillRect(px + 1.5, py + 1.5, bw - 3, bh - 3);
      x.fillStyle = 'rgba(40,52,68,.4)';
      x.fillRect(px + 1.5, py + 1.5, bw - 3, 2);
      x.fillStyle = 'rgba(255,255,255,.13)';
      x.fillRect(px + 1.5, py + 1.5, bw - 3, 1.4);
    }
  }
  noise(x, 256, 0.07);
  return c;
}
function roofCanvas() {
  const [c, x] = cv(256);
  x.fillStyle = '#8a4a3c';
  x.fillRect(0, 0, 256, 256);
  const rows = 8, cols = 8, w = 32, h = 32;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (w / 2);
    for (let k = -1; k <= cols; k++) {
      const px = k * w + off, py = r * h;
      x.fillStyle = ['#8f4a3d', '#7e4236', '#96543f', '#87453a'][(r + k) & 3];
      x.beginPath();
      x.roundRect(px + 0.7, py + 0.7, w - 1.6, h - 1.4, 5);
      x.fill();
      x.fillStyle = 'rgba(255,225,205,.18)';
      x.fillRect(px + 1, py + 1.5, w - 2.6, 2.6);
    }
  }
  x.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 5; i++) {
    const y0 = Math.random() * 60;
    x.beginPath();
    x.moveTo(0, y0);
    for (let px = 0; px <= 256; px += 16) x.lineTo(px, y0 + Math.sin(px * 0.06 + i * 3) * 5);
    x.lineTo(256, 0);
    x.lineTo(0, 0);
    x.fill();
  }
  return c;
}
function iceCanvas() {
  const [c, x] = cv(256);
  const g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#bfe0f2');
  g.addColorStop(0.5, '#a8cdec');
  g.addColorStop(1, '#c4e4f4');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 26; i++) {
    x.lineWidth = 0.6 + Math.random();
    x.beginPath();
    let px = Math.random() * 256, py = Math.random() * 256;
    x.moveTo(px, py);
    for (let s = 0; s < 7; s++) {
      px += (Math.random() - 0.5) * 60;
      py += (Math.random() - 0.5) * 60;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  x.strokeStyle = 'rgba(120,160,200,.35)';
  for (let i = 0; i < 18; i++) {
    x.lineWidth = 0.6;
    x.beginPath();
    let px = Math.random() * 256, py = Math.random() * 256;
    x.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      px += (Math.random() - 0.5) * 50;
      py += (Math.random() - 0.5) * 50;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  noise(x, 256, 0.03, 800);
  return c;
}
function snowCanvas() {
  const [c, x] = cv(256);
  x.fillStyle = '#eef4fb';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const v = Math.random();
    x.fillStyle = v > 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(190,205,228,.35)';
    x.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);
  }
  for (let i = 0; i < 40; i++) {
    x.fillStyle = 'rgba(210,225,246,.4)';
    x.beginPath();
    x.ellipse(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 4 + Math.random() * 8, Math.random() * 3, 0, 7);
    x.fill();
  }
  return c;
}
function dirtCanvas() {
  const [c, x] = cv(128);
  x.fillStyle = '#6b4f36';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const g = 70 + Math.random() * 60;
    x.fillStyle = `rgba(${g + 30},${g + 10},${g - 20},.5)`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  for (let i = 0; i < 30; i++) {
    x.fillStyle = 'rgba(200,225,240,.5)';
    x.beginPath();
    x.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.5, 0, 7);
    x.fill();
  }
  return c;
}

const woodTex = tex(woodCanvas());
const plankTex = tex(plankCanvas());
const stoneTex = tex(stoneCanvas());
const roofTex = tex(roofCanvas());
const iceTex = tex(iceCanvas());
const snowTex = tex(snowCanvas());
const dirtTex = tex(dirtCanvas());

function mk(o, cat) {
  const m = new THREE.MeshStandardMaterial(o);
  m.userData.cat = cat;
  return m;
}

export const M = {
  snow: mk({ map: snowTex, roughness: 0.92, metalness: 0.0 }, 'terrain'),
  ice: mk({ map: iceTex, roughness: 0.16, metalness: 0.05, envMapIntensity: 0.7 }, 'terrain'),
  iceDeep: mk({ color: '#2c4a66', roughness: 0.4 }, 'terrain'),
  wood: mk({ map: woodTex, roughness: 0.8 }, 'ware'),
  timber: mk({ color: '#6e4526', roughness: 0.75 }, 'shell'),
  timberDark: mk({ color: '#52311a', roughness: 0.78 }, 'shell'),
  plank: mk({ map: plankTex, roughness: 0.85 }, 'shell'),
  plankFloor: mk({ map: plankTex.clone(), roughness: 0.7 }, 'interior'),
  stone: mk({ map: stoneTex, roughness: 0.9 }, 'shell'),
  stoneDark: mk({ color: '#6a7684', roughness: 0.92 }, 'underground'),
  stoneFloor: mk({ map: stoneTex.clone(), roughness: 0.85 }, 'underground'),
  roof: mk({ map: roofTex, roughness: 0.85 }, 'roof'),
  roofSnow: mk({ color: '#f2f7ff', roughness: 0.95 }, 'roof'),
  iron: mk({ color: '#3c4654', roughness: 0.45, metalness: 0.75 }, 'shell'),
  ironDark: mk({ color: '#272e38', roughness: 0.5, metalness: 0.7 }, 'underground'),
  gold: mk({ color: '#d8a13a', roughness: 0.35, metalness: 0.85 }, 'prop'),
  red: mk({ color: '#a32438', roughness: 0.7 }, 'shell'),
  green: mk({ color: '#1e6b45', roughness: 0.75 }, 'shell'),
  glass: mk({ color: '#ffe9b0', emissive: '#ffca6a', emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.1 }, 'shell'),
  coal: mk({ color: '#1d2126', roughness: 0.6 }, 'ware'),
  dirt: mk({ map: dirtTex, roughness: 1 }, 'underground'),
  tunnelEarth: mk({ color: '#4a3826', roughness: 1 }, 'underground'),
  rope: mk({ color: '#b68d55', roughness: 0.9 }, 'prop'),
  furBrown: mk({ color: '#7a4b2c', roughness: 0.9 }, 'prop'),
  furCream: mk({ color: '#e8d9c2', roughness: 0.9 }, 'prop'),
  leatherRed: mk({ color: '#8c2f33', roughness: 0.65 }, 'prop'),
  noseGlow: mk({ color: '#ff5a4a', emissive: '#ff2a18', emissiveIntensity: 1.4 }, 'prop'),
  lanternBody: mk({ color: '#2e3a48', roughness: 0.5, metalness: 0.6 }, 'ware'),
  lanternGlass: mk({ color: '#ffe3a0', emissive: '#ffc660', emissiveIntensity: 1.0, roughness: 0.3 }, 'ware'),
  canvasMat: mk({ color: '#c93b4b', roughness: 0.8 }, 'prop'),
  treeGreen: mk({ color: '#2b6146', roughness: 0.9 }, 'terrain'),
  treeGreen2: mk({ color: '#234f3a', roughness: 0.9 }, 'terrain'),
  trunk: mk({ color: '#5d4126', roughness: 0.9 }, 'terrain'),
  mountain: mk({ color: '#93a7c4', roughness: 0.95 }, 'terrain'),
  mountainSnow: mk({ color: '#e8f0fa', roughness: 0.9 }, 'terrain'),
  glow: mk({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1, transparent: true, opacity: 0.85, depthWrite: false }, 'fx'),
};

M.plankFloor.map.repeat.set(2, 2);
M.stoneFloor.map.repeat.set(2, 2);

export function makeCanvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeSignTexture(lines, w = 512, h = 192, bg = '#f5ecd7', fg = '#3d2314') {
  return makeCanvasTexture(w, h, (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#7a5a33';
    x.lineWidth = 10;
    x.strokeRect(6, 6, w - 12, h - 12);
    x.fillStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      const fs = ln.size || Math.floor(h / (n + 0.8));
      x.font = `700 ${fs}px Georgia, serif`;
      x.fillStyle = ln.color || fg;
      x.fillText(ln.text, w / 2, h * (i + 0.55) / n + (ln.dy || 0));
    });
  });
}

export function makeLabelSprite(text, opts = {}) {
  const t = makeSignTexture([{ text }], opts.w || 360, opts.h || 100, opts.bg || 'rgba(8,26,50,0.9)', opts.fg || '#8fe0ff');
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: !!opts.depthTest, opacity: 1 });
  const s = new THREE.Sprite(m);
  const sc = opts.scale || 3;
  s.scale.set(sc * (t.image.width / t.image.height) * 1.0, sc, 1);
  s.userData.label = true;
  return s;
}

const xrayCache = new Map();
export function xrayMatFor(src, opacity) {
  if (!xrayCache.has(src.uuid)) {
    const c = src.clone();
    c.transparent = true;
    c.opacity = opacity;
    c.depthWrite = false;
    c.side = THREE.DoubleSide;
    xrayCache.set(src.uuid, c);
  }
  const m = xrayCache.get(src.uuid);
  m.opacity = opacity;
  return m;
}
export function clearXrayCache() {
  xrayCache.clear();
}
