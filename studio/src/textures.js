// Procedural textures, painted on canvases at load. No image files.
import * as THREE from 'three';
import { rng } from './rng.js';

let ANISO = 4;
export const setAniso = a => { ANISO = Math.min(8, a || 1); };

function make(w, h, draw, { srgb = true, meters = [1, 1], wrap = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / meters[0], 1 / meters[1]); }
  t.anisotropy = ANISO; return t;
}
// smooth value noise: a tiny random canvas scaled up. nx,ny set the grain; anisotropic values give streaks.
function noise(g, w, h, r, nx, ny, alpha, mode = 'overlay', x = 0, y = 0) {
  const c = document.createElement('canvas'); c.width = nx; c.height = ny;
  const cx = c.getContext('2d'), d = cx.createImageData(nx, ny);
  for (let i = 0; i < nx * ny; i++) { const v = r() * 255 | 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  cx.putImageData(d, 0, 0);
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = mode; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(c, x, y, w, h); g.restore();
}
function grainLines(g, x, y, w, h, r, n, col, a, wav = 6) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let k = 0; k < n; k++) {
    g.strokeStyle = `rgba(${col},${a * (0.35 + r())})`; g.lineWidth = 0.5 + r() * 1.4;
    const yy = y + r() * h; g.beginPath(); g.moveTo(x - 2, yy);
    g.bezierCurveTo(x + w * 0.33, yy + (r() - 0.5) * wav, x + w * 0.66, yy + (r() - 0.5) * wav, x + w + 2, yy + (r() - 0.5) * wav); g.stroke();
  }
  g.restore();
}

/* ---- floor: wide greige wood-look planks, running front to back ---- */
const FLOOR_ROWS = 7, FLOOR_M = [2.44, 1.281];
function plankLayout(w, h, r, each) {
  const rh = h / FLOOR_ROWS, L = w / 2;
  for (let row = 0; row < FLOOR_ROWS; row++) {
    const off = (0.18 + r() * 0.64) * L;
    for (let k = 0; k < 2; k++) { const seed = (row * 7 + k * 13 + 5); for (const sh of [0, -w]) each(off + k * L + sh, row * rh, L, rh, seed); }
  }
}
export function floorTex() {
  const r = rng(11);
  const map = make(2048, 1024, (g, w, h) => {
    g.fillStyle = '#b3a898'; g.fillRect(0, 0, w, h);
    plankLayout(w, h, r, (x, y, pw, ph, seed) => {
      const q = rng(seed * 977 + 3), hue = 30 + q() * 6, sat = 13 + q() * 6, lit = 63 + q() * 7;
      g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip();
      g.fillStyle = `hsl(${hue},${sat}%,${lit}%)`; g.fillRect(x, y, pw, ph);
      noise(g, pw, ph, q, 4, 22, 0.26, 'overlay', x, y);
      noise(g, pw, ph, q, 60, 90, 0.1, 'overlay', x, y);
      grainLines(g, x, y, pw, ph, q, 40, '96,74,54', 0.1, 9);
      grainLines(g, x, y, pw, ph, q, 14, '255,248,236', 0.12, 6);
      if (q() < 0.5) { // a cathedral arch in the grain
        const cx = x + q() * pw, cy = y + ph * (0.3 + q() * 0.4); g.strokeStyle = 'rgba(90,70,52,.11)';
        for (let i = 1; i < 6; i++) { g.lineWidth = 1 + q(); g.beginPath(); g.ellipse(cx, cy, i * (30 + q() * 14), i * ph * 0.1, 0, 0, Math.PI * 2); g.stroke(); }
      }
      g.restore();
    });
    plankLayout(w, h, rng(11), (x, y, pw, ph) => { // seams
      g.fillStyle = 'rgba(62,50,42,.5)'; g.fillRect(x, y, 2, ph); g.fillRect(x, y, pw, 1.6);
      g.fillStyle = 'rgba(255,250,240,.2)'; g.fillRect(x + 2, y, 1.5, ph); g.fillRect(x, y + 1.6, pw, 1.4);
    });
  }, { meters: FLOOR_M });
  const bump = make(1024, 512, (g, w, h) => {
    g.fillStyle = '#909090'; g.fillRect(0, 0, w, h);
    noise(g, w, h, rng(5), 12, 256, 0.2, 'overlay');
    plankLayout(w, h, rng(11), (x, y, pw, ph) => { g.fillStyle = '#303030'; g.fillRect(x, y, 2, ph); g.fillRect(x, y, pw, 1.5); });
  }, { srgb: false, meters: FLOOR_M });
  return { map, bump };
}

/* ---- woods ---- */
function wood(seed, base, dark, light, { n = 70, a = 0.1, bands = 0.35, size = 512, meters = [0.9, 0.45], wav = 5 } = {}) {
  const r = rng(seed);
  return make(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    noise(g, w, h, r, 4, 40, bands, 'overlay'); noise(g, w, h, r, 3, 12, bands * 0.6, 'soft-light');
    grainLines(g, 0, 0, w, h, r, n, dark, a, wav); grainLines(g, 0, 0, w, h, r, n * 0.3, light, a * 1.4, wav);
    noise(g, w, h, r, 128, 128, 0.07, 'overlay');
  }, { meters });
}
export const oakTex = () => wood(21, '#dfcfb4', '120,92,58', '255,248,232', { n: 90, a: 0.085 });
export const murphyTex = () => wood(22, '#d9c19b', '128,94,52', '255,244,220', { n: 110, a: 0.1, bands: 0.4 });
export const acaciaTex = () => wood(23, '#b07a4a', '70,40,18', '236,186,130', { n: 80, a: 0.16, bands: 0.5, meters: [0.7, 0.35] });
export const bambooTex = () => wood(24, '#d9b77e', '120,84,40', '250,228,180', { n: 60, a: 0.1, bands: 0.3, meters: [0.5, 0.25], wav: 2 });
export const darkWoodTex = () => wood(25, '#6a4a34', '30,18,10', '160,120,90', { n: 70, a: 0.2, bands: 0.5, meters: [0.6, 0.3] });
export function butcherTex() {
  const r = rng(31);
  return make(512, 512, (g, w, h) => {
    const strips = 12, sh = h / strips;
    for (let i = 0; i < strips; i++) { let x = -r() * w * 0.5; while (x < w) { const len = w * (0.35 + r() * 0.5); g.fillStyle = `hsl(${30 + r() * 8},${38 + r() * 16}%,${56 + r() * 14}%)`; g.fillRect(x, i * sh, len, sh); g.fillStyle = 'rgba(60,36,14,.25)'; g.fillRect(x, i * sh, 1.2, sh); x += len; } g.fillStyle = 'rgba(60,36,14,.18)'; g.fillRect(0, i * sh, w, 1); }
    noise(g, w, h, r, 4, 60, 0.3, 'overlay'); grainLines(g, 0, 0, w, h, r, 120, '80,48,20', 0.09, 3);
  }, { meters: [0.9, 0.5] });
}

/* ---- cloth ---- */
function weaveBump(size, cell, r, jitter = 0.25) {
  return (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
      const over = ((x / cell + y / cell) & 1) === 0, v = (over ? 168 : 96) + (r() - 0.5) * 255 * jitter;
      g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; if (over) g.fillRect(x, y + 1, cell, cell - 2); else g.fillRect(x + 1, y, cell - 2, cell);
    }
  };
}
export function fabricTex() { // heathered upholstery
  const r = rng(41);
  const map = make(256, 256, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = 208 + r() * 47 | 0; d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); noise(g, w, h, r, 24, 24, 0.25, 'overlay');
    g.globalAlpha = 0.1; for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? '#fff' : '#000'; g.fillRect(x, 0, 1, h); } g.globalAlpha = 1;
  }, { meters: [0.22, 0.22] });
  const bump = make(256, 256, weaveBump(256, 4, rng(42), 0.5), { srgb: false, meters: [0.11, 0.11] });
  return { map, bump };
}
export function linenTex() {
  const r = rng(43);
  return make(256, 256, (g, w, h) => { g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 256, 3, 0.2, 'multiply'); noise(g, w, h, r, 3, 256, 0.2, 'multiply'); noise(g, w, h, r, 128, 128, 0.12, 'overlay'); }, { meters: [0.3, 0.3] });
}
export function wickerTex() {
  const r = rng(44), draw = bump => (g, w, h) => {
    g.fillStyle = bump ? '#404040' : '#8a6a3f'; g.fillRect(0, 0, w, h);
    const cw = 32, ch = 16;
    for (let y = 0; y < h; y += ch) for (let x = -cw; x < w + cw; x += cw) {
      const ox = ((y / ch) & 1) * cw / 2, l = 0.72 + r() * 0.28;
      const gr = g.createLinearGradient(0, y, 0, y + ch);
      if (bump) { gr.addColorStop(0, '#505050'); gr.addColorStop(0.5, '#f0f0f0'); gr.addColorStop(1, '#505050'); }
      else { gr.addColorStop(0, `rgb(${150 * l | 0},${116 * l | 0},${70 * l | 0})`); gr.addColorStop(0.5, `rgb(${222 * l | 0},${186 * l | 0},${130 * l | 0})`); gr.addColorStop(1, `rgb(${140 * l | 0},${104 * l | 0},${60 * l | 0})`); }
      g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox + cw / 2, y + ch / 2, cw * 0.56, ch * 0.5, 0, 0, Math.PI * 2); g.fill();
    }
  };
  return { map: make(256, 256, draw(false), { meters: [0.16, 0.16] }), bump: make(256, 256, draw(true), { srgb: false, meters: [0.16, 0.16] }) };
}
// the big jute rug under the couch: one texture for the whole rug
export function rugTex() {
  const r = rng(45);
  const draw = bump => (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#d9c9ab'; g.fillRect(0, 0, w, h);
    const row = 10;
    for (let y = 0; y < h; y += row) for (let x = -20; x < w; x += 20) {
      const ox = ((y / row) & 1) * 10, v = r();
      if (bump) { const gr = g.createLinearGradient(x + ox, 0, x + ox + 20, 0); gr.addColorStop(0, '#585858'); gr.addColorStop(0.5, '#e0e0e0'); gr.addColorStop(1, '#585858'); g.fillStyle = gr; }
      else g.fillStyle = `hsl(${36 + v * 6},${30 + v * 12}%,${68 + v * 14}%)`;
      g.fillRect(x + ox + 1, y + 1, 18, row - 2);
    }
    if (!bump) {
      noise(g, w, h, r, 16, 16, 0.22, 'overlay');
      const b = w * 0.045; g.strokeStyle = 'rgba(126,98,60,.7)'; g.lineWidth = b * 0.55; g.strokeRect(b, b * w / h * 0.7, w - 2 * b, h - 2 * b * w / h * 0.7);
      g.strokeStyle = 'rgba(248,240,222,.75)'; g.lineWidth = b * 0.18; g.strokeRect(b * 1.9, b * 1.9 * w / h * 0.7, w - 3.8 * b, h - 3.8 * b * w / h * 0.7);
    }
  };
  return { map: make(1024, 1024, draw(false), { wrap: false }), bump: make(1024, 1024, draw(true), { srgb: false, wrap: false }) };
}
export function runnerTex() {
  const r = rng(46);
  return make(256, 1024, (g, w, h) => {
    g.fillStyle = '#d8cbb3'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) { g.fillStyle = `rgba(120,98,66,${0.1 + r() * 0.14})`; g.fillRect(0, y, w, 2.5); }
    noise(g, w, h, r, 64, 8, 0.2, 'overlay');
    g.strokeStyle = 'rgba(112,90,60,.55)'; g.lineWidth = 9; g.strokeRect(13, 13, w - 26, h - 26);
    g.strokeStyle = 'rgba(112,90,60,.3)'; g.lineWidth = 3; g.strokeRect(27, 27, w - 54, h - 54);
  }, { wrap: false });
}
// Apollo's snuffle mat and the door mat
export function stripeTex(a, b, n = 14) { return make(128, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect(0, i * h / n, w, h / n * 0.42); noise(g, w, h, rng(47), 64, 64, 0.2, 'overlay'); }, { wrap: false }); }
// the throw on the couch: orange and olive
export function throwTex() {
  const r = rng(48);
  return make(256, 256, (g, w, h) => {
    g.fillStyle = '#d9913f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? '#6f7a45' : '#f2e3c4'; const x = r() * w, y = r() * h, s = 14 + r() * 30; g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#6f7a45'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, s * 0.55, 0, Math.PI * 1.4); g.stroke(); }
    noise(g, w, h, r, 128, 128, 0.14, 'overlay');
  }, { meters: [0.5, 0.5] });
}

/* ---- hard surfaces ---- */
export function plasterBump() { const r = rng(51); return make(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 96, 96, 0.5, 'overlay'); noise(g, w, h, r, 24, 24, 0.25, 'overlay'); }, { srgb: false, meters: [0.5, 0.5] }); }
export function concreteTex() {
  const r = rng(52);
  return make(512, 512, (g, w, h) => {
    g.fillStyle = '#c4bdb0'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 6, 6, 0.14, 'overlay'); noise(g, w, h, r, 40, 40, 0.12, 'overlay'); noise(g, w, h, r, 256, 256, 0.12, 'overlay');
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(70,62,52,${0.02 + r() * 0.03})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 8 + r() * 26, r() * 3, 0, Math.PI * 2); g.fill(); }
  }, { meters: [1.6, 1.6] });
}
// horizontal lap siding: 6 boards per tile; the bump map makes the shadow line under each lap
export function sidingTex() {
  const draw = bump => (g, w, h) => {
    const n = 4, bh = h / n;
    for (let i = 0; i < n; i++) { const gr = g.createLinearGradient(0, i * bh, 0, (i + 1) * bh);
      if (bump) { gr.addColorStop(0, '#000'); gr.addColorStop(0.1, '#fff'); gr.addColorStop(1, '#8a8a8a'); }
      else { gr.addColorStop(0, '#b9b5ac'); gr.addColorStop(0.06, '#ffffff'); gr.addColorStop(1, '#f4f1ea'); }
      g.fillStyle = gr; g.fillRect(0, i * bh, w, bh); }
    if (!bump) noise(g, w, h, rng(53), 6, 96, 0.08, 'multiply');
  };
  return { map: make(64, 256, draw(false), { meters: [0.6, 0.6] }), bump: make(64, 256, draw(true), { srgb: false, meters: [0.6, 0.6] }) };
}
export function terracottaTex() { const r = rng(54); return make(256, 256, (g, w, h) => { g.fillStyle = '#c4703f'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 8, 8, 0.4, 'overlay'); noise(g, w, h, r, 64, 64, 0.2, 'overlay'); noise(g, w, h, r, 5, 3, 0.25, 'soft-light'); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(250,236,214,${0.04 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 22, 3 + r() * 10, 0, 0, Math.PI * 2); g.fill(); } }, { meters: [0.4, 0.4] }); }
export function soilTex() { const r = rng(55); return make(128, 128, (g, w, h) => { g.fillStyle = '#3a2c22'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 64, 64, 0.5, 'overlay'); for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.3 ? 'rgba(236,230,214,.8)' : 'rgba(20,14,10,.6)'; g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); } }, { meters: [0.25, 0.25] }); }
export function barkTex() { const r = rng(56); return make(128, 256, (g, w, h) => { g.fillStyle = '#8b7355'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 40, 6, 0.6, 'overlay'); noise(g, w, h, r, 64, 128, 0.25, 'overlay'); }, { meters: [0.2, 0.3] }); }
// a palm trunk: pale grey-brown with the ring scars old fronds leave. U runs up the trunk.
export function palmTrunkTex() {
  const r = rng(71), draw = bump => (g, w, h) => {
    g.fillStyle = bump ? '#909090' : '#a58f76'; g.fillRect(0, 0, w, h);
    if (!bump) { noise(g, w, h, r, 96, 8, 0.5, 'overlay'); noise(g, w, h, r, 12, 24, 0.22, 'overlay'); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(70,52,38,.38)'); gr.addColorStop(0.3, 'rgba(70,52,38,0)'); gr.addColorStop(0.86, 'rgba(120,118,84,0)'); gr.addColorStop(1, 'rgba(96,110,62,.4)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    const rr = rng(72); let x = 2; while (x < w) { const ww = 2 + rr() * 2.5; g.fillStyle = bump ? '#303030' : `rgba(72,54,40,${0.22 + rr() * 0.24})`; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y * 0.09 + x) * 1.6, y); for (let y = h; y >= 0; y -= 8) g.lineTo(x + ww + Math.sin(y * 0.09 + x) * 1.6, y); g.closePath(); g.fill(); if (!bump) { g.fillStyle = 'rgba(236,222,196,.22)'; g.fillRect(x + ww + 1, 0, 2.5, h); } x += 11 + rr() * 9; }
  };
  const map = make(1024, 64, draw(false), { wrap: false }), bump = make(1024, 64, draw(true), { wrap: false, srgb: false });
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map, bump };
}
export function steelRough() { const r = rng(57); return make(256, 256, (g, w, h) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 3, 256, 0.55, 'overlay'); }, { srgb: false, meters: [0.5, 0.5] }); }
export function quartzTex() { const r = rng(58); return make(256, 256, (g, w, h) => { g.fillStyle = '#f1efea'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 10, 10, 0.12, 'multiply'); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,116,108,${0.1 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); } }, { meters: [0.6, 0.6] }); }
export function tileBump() { return make(128, 128, (g, w, h) => { g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#202020'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }, { srgb: false, meters: [0.1, 0.1] }); }
export function dogBedTex() { const r = rng(59); return make(128, 128, (g, w, h) => { g.fillStyle = '#5b5e63'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.strokeStyle = 'rgba(200,204,210,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 8, y + 2); g.lineTo(x + 14, y + 8); g.lineTo(x + 8, y + 14); g.lineTo(x + 2, y + 8); g.closePath(); g.stroke(); } noise(g, w, h, r, 64, 64, 0.2, 'overlay'); }, { meters: [0.3, 0.3] }); }

/* ---- wall art: four small coastal prints, painted here ---- */
export function artTex(kind) {
  const r = rng(90 + kind.length * 7 + kind.charCodeAt(0)), W = 384, H = kind === 'palms' ? 538 : kind === 'boards' ? 290 : 274;
  const wave = (g, y, amp, len, ph, col, w, h) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); g.lineTo(0, y); for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.37) + ph * 2.1) * amp * 0.35); g.lineTo(w, h); g.closePath(); g.fill(); };
  const t = make(W, H, (g, w, h) => {
    if (kind === 'sunset') {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.58); sky.addColorStop(0, '#f7e2c4'); sky.addColorStop(0.6, '#f4b98f'); sky.addColorStop(1, '#ee8f72'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(w * 0.62, h * 0.56, h * 0.17, Math.PI, 0); g.fill();
      const cols = ['#3a8f9c', '#2f7c93', '#286a88', '#20577a', '#1a476b']; cols.forEach((c, i) => wave(g, h * (0.56 + i * 0.075), 4 + i * 1.6, 30 + i * 9, r() * 6, c, w, h));
      g.strokeStyle = 'rgba(255,248,232,.7)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const y = h * (0.6 + i * 0.075), ph = r() * 6; g.beginPath(); for (let x = w * (0.1 + r() * 0.3); x < w * (0.55 + r() * 0.4); x += 6) g.lineTo(x, y + Math.sin(x / 30 + ph) * 3); g.stroke(); }
      wave(g, h * 0.9, 5, 60, 1.2, '#f1dcb2', w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.9 + Math.sin(x / 60 + 1.2) * 5 + Math.sin(x / 22.2 + 2.52) * 1.75); g.stroke();
    } else if (kind === 'palms') {
      g.fillStyle = '#f3e9d6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e4694b'; g.beginPath(); g.arc(w * 0.56, h * 0.36, w * 0.27, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f3e9d6'; for (let i = 0; i < 4; i++) g.fillRect(0, h * (0.42 + i * 0.035), w, 3 + i * 1.5);
      const palm = (x, y, hh, lean) => { g.strokeStyle = '#1f4a45'; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - hh * 0.5, x + lean, y - hh); g.stroke(); const cx = x + lean, cy = y - hh; g.lineWidth = 6; for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + i * 0.105) + (r() - 0.5) * 0.1, L = hh * (0.34 + r() * 0.1); g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * L * 0.6, cy + Math.sin(a) * L * 0.75 - L * 0.12, cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.55 + L * 0.3); g.stroke(); } };
      palm(w * 0.3, h * 0.84, h * 0.5, 34); palm(w * 0.68, h * 0.84, h * 0.36, -22);
      wave(g, h * 0.82, 5, 46, 0.6, '#1f4a45', w, h); wave(g, h * 0.88, 4, 34, 2.2, '#2f7c86', w, h); wave(g, h * 0.93, 3, 28, 4, '#8fc3bd', w, h);
      g.fillStyle = '#f3e9d6'; g.fillRect(0, h * 0.955, w, h); g.fillStyle = '#1f4a45'; g.font = '600 21px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('P A C I F I C   B E A C H', w / 2, h * 0.988);
    } else if (kind === 'waves') {
      g.fillStyle = '#eef0e8'; g.fillRect(0, 0, w, h);
      ['#dcebe4', '#b7d9d3', '#88c2c2', '#559fae', '#2e7391', '#1f5273', '#173f5d'].forEach((c, i) => wave(g, h * (0.2 + i * 0.105), 9 - i * 0.6, 44 + i * 5, r() * 6, c, w, h));
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const y = h * (0.235 + i * 0.105), ph = r() * 6; g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x / (40 + i * 5) + ph) * 6); g.stroke(); }
    } else {
      g.fillStyle = '#f4eee1'; g.fillRect(0, 0, w, h);
      [['#e4694b', '#f4eee1'], ['#e7b54a', '#1f4a45'], ['#3f8fa8', '#f4eee1'], ['#1f4a45', '#e7b54a']].forEach(([c, st], i) => { const cx = w * (0.17 + i * 0.22), top = h * 0.1, bot = h * 0.9, hw = w * 0.075; g.fillStyle = c; g.beginPath(); g.moveTo(cx, top); g.bezierCurveTo(cx + hw * 1.25, top + (bot - top) * 0.3, cx + hw * 1.1, bot - 12, cx, bot); g.bezierCurveTo(cx - hw * 1.1, bot - 12, cx - hw * 1.25, top + (bot - top) * 0.3, cx, top); g.fill(); g.strokeStyle = st; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, top + 12); g.lineTo(cx, bot - 10); g.stroke(); if (i % 2) { g.lineWidth = 5; g.beginPath(); g.moveTo(cx - hw * 0.8, h * 0.52); g.lineTo(cx + hw * 0.8, h * 0.52); g.stroke(); } });
    }
    noise(g, w, h, r, 96, 96, 0.1, 'overlay');
  }, { wrap: false });
  return t;
}

/* ---- leaves: a grey-green detail map. Each plant tints it with vertex colors ---- */
export function leafTex() {
  return make(128, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c9c9c9'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#c9c9c9'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const v = g.createLinearGradient(0, h, 0, 0); v.addColorStop(0, 'rgba(0,0,0,.2)'); v.addColorStop(0.35, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(255,255,255,.12)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,235,.5)'; g.lineWidth = 2.2;
    for (let i = 1; i < 11; i++) { const y = h - i * h / 11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y + 12); g.quadraticCurveTo(w / 2 + s * w * 0.25, y, w / 2 + s * w * 0.5, y - 20); g.stroke(); } }
    g.strokeStyle = 'rgba(255,255,230,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    noise(g, w, h, rng(61), 32, 64, 0.2, 'overlay');
  }, { wrap: false });
}
export function screenTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return { c, g: c.getContext('2d'), t }; }
export function bookTex() { // spines: a strip of 16 book colors with title bands
  const r = rng(62), cols = ['#b8483a', '#2f5d8a', '#dcbf68', '#2e6b56', '#ece6d8', '#1f2a35', '#8a5a84', '#d07a3e', '#3c3f46', '#c9c2b2', '#7a2e2e', '#41688a', '#e3d9c0', '#56704a', '#2b2b2e', '#a8674a'];
  return make(256, 64, (g, w, h) => { cols.forEach((c, i) => { const x = i * 16; g.fillStyle = c; g.fillRect(x, 0, 16, h); g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(20,18,16,.6)'; g.fillRect(x + 2, 8 + r() * 10, 12, 3 + r() * 8); if (r() < 0.6) g.fillRect(x + 4, 40 + r() * 8, 8, 2); }); }, { wrap: false });
}
