// Jack's actual furniture. Each builder returns { g, w, d }: a group standing on the floor at its center (front = +z) and its footprint.
import * as THREE from 'three';
import { M, tint } from './materials.js';
import { box, cyl, sph, lathe, tube, plane, shade, bake, boxGeo } from './geo.js';
import { rng } from './rng.js';
import { pothos, seedling, arching } from './plants.js';
import { screenTex } from './textures.js';
import { PI } from './config.js';

const P = (m, c) => { tint(m.geometry, c); return m; };
const BOOKS = ['#b8483a', '#2f5d8a', '#dcbf68', '#2e6b56', '#ece6d8', '#1f2a35', '#8a5a84', '#d07a3e', '#3c3f46', '#c9c2b2', '#7a2e2e', '#41688a', '#e6dccb'];

/* ---- cube shelves (white-stained oak), filled the way Jack has them ---- */
function bookRow(g, r, cx, cy, c, dp) {
  let x = cx - c / 2 + 0.012; const n = 6 + (r() * 5 | 0);
  for (let i = 0; i < n && x < cx + c / 2 - 0.05; i++) {
    const w = 0.018 + r() * 0.028, h = 0.19 + r() * 0.09, d = 0.14 + r() * 0.05;
    const b = P(box(w, h, d, M.paint, x + w / 2, cy, dp / 2 - d / 2 - 0.03 - r() * 0.015, { r: 0.003, seg: 1 }), r.pick(BOOKS));
    if (i > n - 3 && r() < 0.45) { b.rotation.z = -0.2 - r() * 0.12; b.position.x += 0.02; b.position.y -= 0.004; x += 0.035; }
    g.add(b); x += w + 0.002;
  }
}
function bookStack(g, r, cx, cy, dp) {
  let y = cy; const n = 2 + (r() * 3 | 0);
  for (let i = 0; i < n; i++) { const h = 0.02 + r() * 0.025, w = 0.2 + r() * 0.05, d = 0.14 + r() * 0.04; const b = P(box(w, h, d, M.paint, cx + (r() - 0.5) * 0.03, y, dp / 2 - d / 2 - 0.05, { r: 0.003, seg: 1 }), r.pick(BOOKS)); b.rotation.y = (r() - 0.5) * 0.3; g.add(b); y += h; }
  return y;
}
function basket(g, cx, cy, c, dp) { g.add(box(c - 0.028, c - 0.05, dp - 0.04, M.wicker, cx, cy + 0.002, 0.005, { r: 0.014 })); g.add(box(0.085, 0.026, 0.006, M.dark, cx, cy + c - 0.115, dp / 2 - 0.016)); g.add(box(c - 0.02, 0.012, dp - 0.032, M.wicker, cx, cy + c - 0.058, 0.005, { r: 0.005 })); }
function bin(g, cx, cy, c, dp, col) { g.add(P(box(c - 0.03, c - 0.07, dp - 0.05, M.paint, cx, cy + 0.002, 0.005, { r: 0.012 }), col)); g.add(P(box(0.07, 0.02, 0.006, M.paint, cx, cy + c - 0.14, dp / 2 - 0.02), '#d8d2c4')); }
function shoePair(g, r, cx, cy) { const c = r.pick(['#1e1e21', '#ebe8e2', '#3a516a', '#8a6a4a', '#b9b4aa']); for (const s of [-1, 1]) { g.add(P(box(0.095, 0.075, 0.27, M.paint, cx + s * 0.058, cy + 0.016, 0.03, { r: 0.03 }), c)); g.add(P(box(0.1, 0.02, 0.275, M.paint, cx + s * 0.058, cy, 0.03, { r: 0.008 }), '#efece6')); } }
// fill codes: B basket, b books, s stack, x bin, p plant, v vase, k black box, h shoes, . empty
export function cubeShelf(cols, rows, { legs = 0, fill = '', seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed), o = 0.038, i = 0.016, c = 0.335, dp = 0.39, w = cols * c + (cols - 1) * i + 2 * o, h = rows * c + (rows - 1) * i + 2 * o, y0 = legs;
  if (legs) { g.add(box(w - 0.03, 0.04, dp - 0.04, M.white, 0, legs - 0.04, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.02, 0.016, legs - 0.04, M.white, sx * (w / 2 - 0.07), 0, sz * (dp / 2 - 0.06), 10)); }
  g.add(box(w, o, dp, M.oak, 0, y0, 0, { grain: 'x' })); g.add(box(w, o, dp, M.oak, 0, y0 + h - o, 0, { grain: 'x' }));
  for (const s of [-1, 1]) g.add(box(o, h - 2 * o, dp, M.oak, s * (w / 2 - o / 2), y0 + o, 0, { grain: 'y' }));
  for (let k = 1; k < cols; k++) g.add(box(i, h - 2 * o, dp - 0.004, M.oak, -w / 2 + o + k * c + (k - 1) * i + i / 2, y0 + o, 0, { grain: 'y' }));
  for (let k = 1; k < rows; k++) g.add(box(w - 2 * o, i, dp - 0.004, M.oak, 0, y0 + o + k * c + (k - 1) * i, 0, { grain: 'x' }));
  const codes = fill.replace(/\s/g, ''); let live = [];
  for (let rr = 0; rr < rows; rr++) for (let k = 0; k < cols; k++) {
    const cx = -w / 2 + o + k * (c + i) + c / 2, cy = y0 + o + rr * (c + i), code = codes[rr * cols + k] || '.';
    if (code === 'B') basket(g, cx, cy, c, dp);
    else if (code === 'b') bookRow(g, r, cx, cy, c, dp);
    else if (code === 's') { const top = bookStack(g, r, cx, cy, dp); if (r() < 0.6) g.add(P(sph(0.035, M.gloss, cx + 0.02, top + 0.033, 0.06, 1, 0.95, 1, 12), r.pick(['#e6dccb', '#c98a4a', '#4c6a7a']))); }
    else if (code === 'x') bin(g, cx, cy, c, dp, r.pick(['#3f4146', '#56585c']));
    else if (code === 'k') { g.add(box(0.26, 0.2, 0.2, M.rubber, cx, cy, 0.04, { r: 0.02 })); g.add(box(0.14, 0.02, 0.04, M.dark, cx, cy + 0.2, 0.04, { r: 0.008 })); }
    else if (code === 'v') { g.add(P(lathe([[0.03, 0], [0.055, 0.03], [0.062, 0.1], [0.035, 0.17], [0.03, 0.2], [0.036, 0.22]], M.gloss, 16, cx - 0.04, cy, 0.06), r.pick(['#e9e4d8', '#c98a5a', '#5a7a8a']))); const fr = P(box(0.09, 0.12, 0.012, M.paint, cx + 0.08, cy, 0.0, { r: 0.004 }), '#e9e2d2'); fr.rotation.x = -0.15; g.add(fr); }
    else if (code === 'h') shoePair(g, r, cx, cy);
    else if (code === 'p') { const pl = pothos(seed * 7 + k, { trails: 3, trailLen: 0.3, bush: 9, R: 0.07, Hh: 0.11 }); pl.position.set(cx, cy, 0.09); live.push(pl); }
  }
  shade(g); bake(g); for (const p of live) g.add(p);
  return { g, w, d: dp, h: y0 + h };
}

/* ---- TV: sits on the console and cycles Jack's work ---- */
export function tv() {
  const g = new THREE.Group(), w = 1.235, h = 0.715;
  g.add(box(w, h, 0.03, M.screen, 0, 0.065, 0, { r: 0.008 })); g.add(box(w - 0.3, h - 0.25, 0.03, M.rubber, 0, 0.15, -0.025, { r: 0.01 }));
  for (const s of [-1, 1]) { g.add(box(0.035, 0.07, 0.22, M.rubber, s * 0.45, 0, 0, { r: 0.008 })); }
  const scr = screenTex(640, 360), mat = new THREE.MeshBasicMaterial({ map: scr.t, toneMapped: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.03, h - 0.035), mat); p.position.set(0, 0.065 + h / 2 + 0.004, 0.0158); p.userData.noBake = true; p.userData.noCast = true; g.add(p);
  shade(g); bake(g);
  return { g, scr, mat };
}

/* ---- queen Murphy bed, folded up: a light-oak cabinet with a two-panel face ---- */
export function murphy() {
  const g = new THREE.Group(), w = 1.72, h = 2.18, d = 0.45;
  for (const s of [-1, 1]) g.add(box(0.045, h, d, M.murphy, s * (w / 2 - 0.0225), 0, 0, { grain: 'y' }));
  g.add(box(w, 0.05, d + 0.02, M.murphy, 0, h - 0.05, 0.01, { grain: 'x' })); g.add(box(w - 0.09, 0.08, d - 0.04, M.murphy, 0, 0, -0.01, { grain: 'x' }));
  g.add(box(w - 0.09, h - 0.05, 0.02, M.murphy, 0, 0, -d / 2 + 0.01, { grain: 'y' }));
  g.add(box(w - 0.1, 1.5, 0.035, M.murphy, 0, 0.075, d / 2 - 0.022, { grain: 'y', r: 0.004, seg: 1 }));
  g.add(box(w - 0.1, 0.52, 0.035, M.murphy, 0, 1.59, d / 2 - 0.014, { grain: 'y', r: 0.004, seg: 1 }));
  for (const s of [-1, 1]) g.add(box(0.016, 0.16, 0.022, M.black, s * 0.32, 1.3, d / 2 + 0.008, { r: 0.005, seg: 1 }));
  g.add(box(0.9, 0.07, 0.1, M.rubber, 0.1, h, -0.02, { r: 0.02 })); // the soundbar that lives on top
  shade(g); bake(g);
  return { g, w, d };
}

/* ---- gray loveseat with a chaise, a throw and two pillows ---- */
function drape(pts, width, wav, seed, mat) { // a strip of cloth laid along a path
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), nu = 8, nv = 22, r = rng(seed), pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) { const t = j / nv, c = curve.getPointAt(t), tan = curve.getTangentAt(t), nrm = new THREE.Vector3(0, tan.z, -tan.y).normalize();
    for (let i = 0; i <= nu; i++) { const s = i / nu - 0.5, k = Math.sin(s * 9 + t * 5 + seed) * wav + (r() - 0.5) * wav * 0.5; pos.push(c.x + s * width + Math.sin(t * 7) * 0.02, c.y + nrm.y * k, c.z + nrm.z * k); uv.push(s * width, t * curve.getLength()); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.userData.noBake = true; return m;
}
export function sofa() {
  const g = new THREE.Group(), F = M.fabric, F2 = M.fabric2, w = 2.56, d = 1.63, cw = 0.93, ax = 0.17, Dl = 0.95, zb = -d / 2, lx0 = -w / 2, lx1 = w / 2 - cw, R = { r: 0.05, seg: 4 };
  for (const [x, z] of [[lx0 + 0.07, zb + 0.07], [lx0 + 0.07, zb + Dl - 0.07], [w / 2 - 0.07, zb + 0.07], [w / 2 - 0.07, d / 2 - 0.07], [lx1, zb + Dl - 0.07]]) g.add(cyl(0.022, 0.018, 0.07, M.dark, x, 0, z, 10));
  g.add(box(lx1 - lx0 + 0.06, 0.27, Dl, F, (lx0 + lx1) / 2 + 0.03, 0.07, zb + Dl / 2, { r: 0.035, seg: 3 }));
  g.add(box(cw, 0.27, d, F, w / 2 - cw / 2, 0.07, 0, { r: 0.035, seg: 3 }));
  g.add(box(w, 0.5, 0.2, F, 0, 0.32, zb + 0.1, { r: 0.07, seg: 4 }));
  g.add(box(ax, 0.34, Dl - 0.02, F, lx0 + ax / 2, 0.32, zb + Dl / 2, { r: 0.07, seg: 4 }));
  g.add(box(ax, 0.34, d - 0.02, F, w / 2 - ax / 2, 0.32, 0, { r: 0.07, seg: 4 }));
  const sw = (lx1 - (lx0 + ax)) / 2, cz = zb + 0.2 + (Dl - 0.2) / 2;
  for (let k = 0; k < 2; k++) {
    g.add(box(sw - 0.012, 0.15, Dl - 0.2, F2, lx0 + ax + sw * k + sw / 2, 0.33, cz, { r: 0.06, seg: 4 }));
    const b = box(sw - 0.03, 0.44, 0.2, F2, lx0 + ax + sw * k + sw / 2, 0.45, zb + 0.3, { r: 0.085, seg: 4 }); b.rotation.x = -0.16; g.add(b);
  }
  g.add(box(cw - ax - 0.02, 0.15, d - 0.21, F2, w / 2 - cw / 2 - ax / 2, 0.33, zb + 0.2 + (d - 0.21) / 2, { r: 0.06, seg: 4 }));
  { const b = box(cw - ax - 0.04, 0.44, 0.2, F2, w / 2 - cw / 2 - ax / 2, 0.45, zb + 0.3, { r: 0.085, seg: 4 }); b.rotation.x = -0.16; g.add(b); }
  // pillows at the loveseat end, a laptop on the chaise arm
  for (const [x, z, ry, rz] of [[lx0 + 0.42, zb + 0.42, 0.5, 0.85], [lx0 + 0.3, zb + 0.6, 1.2, 0.7]]) { const p = box(0.46, 0.13, 0.46, M.linen, x, 0.62, z, { r: 0.06, seg: 4 }); p.rotation.set(0, ry, rz); g.add(p); }
  { const l = box(0.33, 0.016, 0.23, M.rubber, w / 2 - cw / 2 - 0.02, 0.482, d / 2 - 0.3, { r: 0.006, seg: 1 }); l.rotation.y = 0.2; g.add(l); g.add(box(0.045, 0.014, 0.16, M.dark, w / 2 - cw / 2 + 0.06, 0.498, d / 2 - 0.3, { r: 0.005, seg: 1 })); }
  shade(g); bake(g);
  // the orange and olive throw, tossed over the back by the chaise
  const tm = M.throw; tm.side = THREE.DoubleSide;
  const th = drape([[0.42, 0.5, zb + 0.62], [0.42, 0.5, zb + 0.42], [0.44, 0.66, zb + 0.3], [0.46, 0.845, zb + 0.14], [0.48, 0.84, zb + 0.0], [0.5, 0.6, zb - 0.035], [0.5, 0.3, zb - 0.04]], 0.62, 0.012, 3, tm);
  th.castShadow = th.receiveShadow = true; g.add(th);
  return { g, w, d };
}

/* ---- the desk: butcher block on a black frame, monitor, lamp, keys, a mug ---- */
export function desk() {
  const g = new THREE.Group(), w = 1.2, d = 0.6, h = 0.74;
  g.add(box(w, 0.036, d, M.butcher, 0, h - 0.036, 0, { r: 0.006, seg: 1, grain: 'x' }));
  for (const s of [-1, 1]) { g.add(box(0.05, 0.03, d - 0.06, M.black, s * (w / 2 - 0.08), 0, 0)); g.add(box(0.05, h - 0.066, 0.05, M.black, s * (w / 2 - 0.08), 0.03, 0.02)); g.add(box(0.05, 0.03, d - 0.12, M.black, s * (w / 2 - 0.08), h - 0.066, 0)); }
  g.add(box(w - 0.2, 0.05, 0.03, M.black, 0, h - 0.1, -d / 2 + 0.07));
  // monitor on a stand, webcam on top
  g.add(box(0.62, 0.37, 0.028, M.screen, 0.05, h + 0.13, -0.17, { r: 0.008 })); g.add(box(0.05, 0.16, 0.035, M.black, 0.05, h, -0.2)); g.add(box(0.24, 0.012, 0.17, M.black, 0.05, h, -0.19, { r: 0.004, seg: 1 })); g.add(box(0.07, 0.022, 0.03, M.rubber, 0.05, h + 0.5, -0.17, { r: 0.008 }));
  const scr = screenTex(512, 300), smat = new THREE.MeshBasicMaterial({ map: scr.t, toneMapped: false });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.596, 0.346), smat); sp.position.set(0.05, h + 0.13 + 0.185, -0.1555); sp.userData.noBake = true; sp.userData.noCast = true; g.add(sp);
  // keyboard, mouse and pad
  g.add(box(0.7, 0.004, 0.28, M.rubber, 0.08, h, 0.1, { r: 0.002, seg: 1 }));
  g.add(box(0.36, 0.018, 0.12, M.dark, 0.0, h + 0.004, 0.1, { r: 0.006, seg: 1 }));
  { const kc = document.createElement('canvas'); kc.width = 256; kc.height = 84; const x = kc.getContext('2d'); x.fillStyle = '#26262a'; x.fillRect(0, 0, 256, 84); x.fillStyle = '#4a4b52'; for (let rr = 0; rr < 5; rr++) for (let k = 0; k < 15; k++) { if (rr === 4 && k > 3 && k < 10) continue; x.fillRect(5 + k * 16.6, 5 + rr * 15.4, 13.4, 12); } x.fillRect(5 + 4 * 16.6, 5 + 4 * 15.4, 96, 12);
    const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace; const kp = plane(0.352, 0.114, new THREE.MeshStandardMaterial({ map: kt, roughness: 0.6 }), 0.0, h + 0.0225, 0.1); kp.userData.noBake = true; kp.userData.noCast = true; kp.receiveShadow = true; g.add(kp); }
  g.add(P(box(0.06, 0.03, 0.1, M.gloss, 0.3, h + 0.004, 0.11, { r: 0.02, seg: 3 }), '#e9e7e2'));
  // mug of coffee (steam comes later), notebook and pen
  { const mg = new THREE.Group(); mg.position.set(-0.3, h, 0.12); mg.add(P(lathe([[0.034, 0], [0.04, 0.006], [0.041, 0.09], [0.036, 0.09], [0.035, 0.012], [0.001, 0.012]], M.gloss, 18), '#f4f1ea')); const cf = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), M.gloss); P(cf, '#3a2416'); cf.rotation.x = -PI / 2; cf.position.y = 0.078; mg.add(cf);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 12, PI), M.gloss); P(hd, '#f4f1ea'); hd.rotation.z = -PI / 2; hd.position.set(0.04, 0.047, 0); mg.add(hd); mg.rotation.y = 0.7; g.add(mg); g.userData.mug = new THREE.Vector3(-0.3, h + 0.1, 0.12); }
  { const nb = P(box(0.15, 0.014, 0.21, M.paint, 0.46, h, 0.1, { r: 0.003, seg: 1 }), '#A8382C'); nb.rotation.y = -0.22; g.add(nb); const pg = P(box(0.142, 0.004, 0.2, M.paint, 0.46, h + 0.012, 0.1), '#f4efe2'); pg.rotation.y = -0.22; g.add(pg); const pen = P(cyl(0.004, 0.004, 0.14, M.gloss, 0.46, h + 0.02, 0.12, 6), '#1f1f22'); pen.rotation.set(PI / 2, 0, 0.5); g.add(pen); }
  // warm desk lamp on the left
  { const lg = new THREE.Group(); lg.position.set(-0.45, h, -0.16); lg.add(cyl(0.055, 0.065, 0.02, M.dark, 0, 0, 0, 18)); lg.add(cyl(0.008, 0.008, 0.2, M.dark, 0, 0.02, 0, 8));
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.13, 22, 1, true), M.shadeLamp); sh.position.y = 0.27; sh.userData.noBake = true; sh.castShadow = false; lg.add(sh);
    const bulb = sph(0.03, M.bulb, 0, 0.25, 0, 1, 1, 1, 10); bulb.userData.noBake = true; bulb.userData.noCast = true; lg.add(bulb); g.add(lg); g.userData.lamp = new THREE.Vector3(-0.45, h + 0.27, -0.16); }
  // a small plant by the monitor
  { const pl = seedling(41, 1, 'ceramic', 0.045); pl.position.set(0.5, h, -0.18); pl.userData.noBake = true; g.add(pl); }
  shade(g); bake(g);
  return { g, w, d, scr, smat };
}
export function chair() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, l = box(0.29, 0.028, 0.04, M.white, Math.cos(a) * 0.145, 0.05, Math.sin(a) * 0.145, { r: 0.012 }); l.rotation.y = -a; g.add(l); g.add(sph(0.026, M.rubber, Math.cos(a) * 0.28, 0.026, Math.sin(a) * 0.28, 1, 1, 1, 10)); }
  g.add(cyl(0.024, 0.03, 0.33, M.chrome, 0, 0.07, 0, 12));
  g.add(box(0.47, 0.06, 0.45, M.white, 0, 0.4, 0.01, { r: 0.028, seg: 3 }));
  g.add(box(0.42, 0.035, 0.4, M.rubber, 0, 0.455, 0.02, { r: 0.016, seg: 3 }));
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.4, 20, 1, true, PI - 0.85, 1.7), M.white.clone()); back.material.side = THREE.DoubleSide; back.position.set(0, 0.66, 0.04); g.add(back);
  shade(g); bake(g);
  return { g, w: 0.56, d: 0.56 };
}

/* ---- bamboo plant stand, two tiers ---- */
export function plantStand() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; const l = box(0.028, 0.7, 0.028, M.bamboo, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, { grain: 'y' }); l.rotation.set(Math.sin(a) * -0.06, 0, Math.cos(a) * 0.06); g.add(l); }
  for (const y of [0.2, 0.66]) { for (let k = 0; k < 5; k++) g.add(box(0.3, 0.014, 0.05, M.bamboo, 0, y, -0.12 + k * 0.06, { grain: 'x' })); for (const s of [-1, 1]) g.add(box(0.022, 0.022, 0.3, M.bamboo, s * 0.14, y - 0.022, 0)); }
  shade(g); bake(g);
  return { g, w: 0.34, d: 0.34 };
}

/* ---- Apollo's things ---- */
export function cot() {
  const g = new THREE.Group(), w = 1.24, d = 0.81;
  for (const s of [-1, 1]) { const r = cyl(0.015, 0.015, d, M.black, 0, 0, 0, 8); r.rotation.x = PI / 2; r.position.set(s * (w / 2 - 0.02), 0.18, 0); g.add(r); const q = cyl(0.015, 0.015, w, M.black, 0, 0, 0, 8); q.rotation.z = PI / 2; q.position.set(0, 0.18, s * (d / 2 - 0.02)); g.add(q); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.014, 0.018, 0.18, M.black, sx * (w / 2 - 0.035), 0, sz * (d / 2 - 0.035), 8));
  g.add(box(w - 0.03, 0.012, d - 0.03, M.cot, 0, 0.176, 0));
  // the gray bolster bed that sits on top
  g.add(box(w - 0.1, 0.07, d - 0.08, M.dogBed, 0, 0.188, 0, { r: 0.03, seg: 3 }));
  for (const s of [-1, 1]) g.add(box(w - 0.08, 0.11, 0.12, M.dogBed, 0, 0.21, s * (d / 2 - 0.09), { r: 0.05, seg: 4 }));
  g.add(box(0.12, 0.11, d - 0.2, M.dogBed, -w / 2 + 0.1, 0.21, 0, { r: 0.05, seg: 4 }));
  shade(g); bake(g);
  return { g, w, d };
}
export function bowls() {
  const g = new THREE.Group(), w = 0.52, d = 0.28, grey = '#8f9498';
  for (const s of [-1, 1]) g.add(P(box(0.03, 0.26, d, M.paint, s * (w / 2 - 0.02), 0, 0, { r: 0.008, seg: 1 }), grey));
  g.add(P(box(w, 0.025, d, M.paint, 0, 0.26, 0, { r: 0.008, seg: 1 }), grey));
  for (const s of [-1, 1]) { g.add(lathe([[0.07, 0], [0.1, 0.06], [0.105, 0.06], [0.078, -0.004], [0.001, -0.004]], M.steel, 20, s * 0.125, 0.232, 0)); const f = new THREE.Mesh(new THREE.CircleGeometry(0.088, 18), M.gloss); P(f, s < 0 ? '#6a4a30' : '#9fc4d8'); f.rotation.x = -PI / 2; f.position.set(s * 0.125, 0.276, 0); g.add(f); }
  shade(g); bake(g);
  return { g, w, d };
}
export function snuffle() {
  const g = new THREE.Group(), w = 0.6, d = 0.45, r = rng(9);
  g.add(P(box(w, 0.016, d, M.paint, 0, 0, 0, { r: 0.007, seg: 1 }), '#2f62a8'));
  for (let i = 0; i < 130; i++) { const s = P(box(0.022, 0.05 + r() * 0.02, 0.006, M.paint, (r() - 0.5) * (w - 0.05), 0.012, (r() - 0.5) * (d - 0.05)), r.pick(['#3f78c4', '#356ab3', '#5a94d8', '#3f78c4', '#6aa85a'])); s.rotation.set((r() - 0.5) * 1.3, r() * PI, (r() - 0.5) * 1.3); g.add(s); }
  shade(g); bake(g);
  return { g, w, d };
}
export function toys() { // the green ring from the photo, a rope and a spare ball
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 24), M.paint); P(ring, '#57b84a'); ring.rotation.x = PI / 2; ring.position.y = 0.03; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 24), M.paint); P(ring2, '#2f6fb0'); ring2.rotation.x = PI / 2; ring2.position.y = 0.045; g.add(ring2);
  shade(g); return { g, w: 0.26, d: 0.26 };
}

/* ---- black floor lamp: a pole, a hook over the top and one big globe ---- */
export function floorLamp() {
  const g = new THREE.Group();
  g.add(cyl(0.13, 0.14, 0.02, M.black, 0, 0, -0.05, 28)); g.add(cyl(0.011, 0.011, 1.62, M.black, 0, 0.02, -0.05, 10));
  g.add(tube([[0, 1.62, -0.05], [0, 1.72, -0.02], [0, 1.75, 0.07], [0, 1.7, 0.16], [0, 1.6, 0.17], [0, 1.5, 0.17]], 0.011, M.black, 20, 8));
  g.add(cyl(0.03, 0.03, 0.06, M.black, 0, 1.44, 0.17, 12));
  shade(g); bake(g);
  const bulb = sph(0.078, M.bulb, 0, 1.37, 0.17, 1, 1.05, 1, 16); bulb.castShadow = false; g.add(bulb);
  const light = new THREE.PointLight('#ffcd98', 0, 7, 1.7); light.position.set(0, 1.37, 0.17); g.add(light);
  return { g, w: 0.34, d: 0.4, light };
}
export function runner() { const m = new THREE.Mesh(boxGeo(0.7, 0.01, 3.0, { fit: true }), M.runner); m.position.y = 0.005; m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return { g, w: 0.7, d: 3.0 }; }
export function rug() { const m = new THREE.Mesh(boxGeo(2.0, 0.014, 2.9, { fit: true, r: 0.006 }), M.rug); m.position.y = 0.007; m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return { g, w: 2.0, d: 2.9 }; }

/* ---- by the door: coat hooks with a jacket and a leash ---- */
export function coatHooks() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.1, 0.022, M.oak, 0, 1.62, 0.011, { grain: 'x' })); for (let i = 0; i < 5; i++) { const h = cyl(0.012, 0.016, 0.05, M.oak, -0.2 + i * 0.1, 1.645, 0.045, 8); h.rotation.x = PI / 2; g.add(h); }
  const j = P(box(0.42, 0.78, 0.1, M.paint, -0.1, 0.86, 0.075, { r: 0.05, seg: 3 }), '#2f3a33'); j.scale.set(1, 1, 1); g.add(j);
  g.add(P(box(0.12, 0.6, 0.07, M.paint, -0.34, 0.92, 0.07, { r: 0.035, seg: 3 }), '#2a342e')); g.add(P(box(0.12, 0.6, 0.07, M.paint, 0.14, 0.92, 0.07, { r: 0.035, seg: 3 }), '#2a342e'));
  g.add(tube([[0.2, 1.66, 0.06], [0.24, 1.3, 0.05], [0.2, 1.0, 0.045], [0.23, 1.25, 0.04], [0.21, 1.66, 0.05]], 0.006, new THREE.MeshStandardMaterial({ color: '#A8382C', roughness: 0.8 }), 30, 5));
  shade(g); bake(g);
  return { g };
}
// a pair of sneakers and a tote by the door
export function entryThings() {
  const g = new THREE.Group(), r = rng(77);
  shoePair(g, r, 0, 0); g.children.forEach(c => { c.position.z -= 0.03; });
  const tote = P(box(0.36, 0.3, 0.14, M.paint, 0.55, 0, 0.02, { r: 0.03, seg: 3 }), '#1f2023'); tote.rotation.y = 0.3; g.add(tote);
  shade(g); bake(g); return { g };
}
