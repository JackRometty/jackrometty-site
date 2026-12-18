// Plants with real leaves. Each leaf is a small folded, curved blade; each plant is merged into a couple of meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, tint } from './materials.js';
import { rng, lerp } from './rng.js';
import { cyl, sph, lathe, tube, box, shade, bake } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

/* ---- one leaf: base at the origin, grows along +Y, top side faces +Z, width along X ---- */
const SHAPES = {
  ovate: t => Math.pow(Math.sin(PI * Math.pow(t, 0.72)), 0.85),
  lance: t => Math.pow(Math.min(1, t * 5), 0.6) * Math.pow(1 - t * t * t, 0.75),
  blade: t => Math.pow(Math.min(1, t * 9), 0.5) * Math.pow(1 - Math.pow(t, 2.2), 0.9),
  heart: t => Math.pow(Math.sin(PI * Math.pow(t, 0.5)), 0.7) * (1.12 - 0.3 * t),
  round: t => Math.pow(Math.sin(PI * t), 0.5),
  paddle: t => Math.pow(Math.sin(PI * Math.pow(t, 0.9)), 0.6),
};
export function leafGeo({ len = 0.1, wid = 0.05, shape = 'ovate', fold = 0.3, bend = 0.5, segs = 5, twist = 0 } = {}) {
  const f = SHAPES[shape], n = segs + 1, pos = new Float32Array(n * 9), uv = new Float32Array(n * 6), idx = [];
  let y = 0, z = 0; const ds = len / segs;
  for (let i = 0; i < n; i++) {
    const t = i / segs, phi = bend * Math.pow(t, 1.4), w = (wid / 2) * f(Math.min(0.999, Math.max(0.001, t)));
    if (i > 0) { const ph = bend * Math.pow((i - 0.5) / segs, 1.4); y += Math.cos(ph) * ds; z -= Math.sin(ph) * ds; }
    const tw = twist * t, cf = Math.cos(fold), sf = Math.sin(fold), ct = Math.cos(tw), st = Math.sin(tw);
    // local frame at this point of the midrib: X across, N = the top side
    const Ny = Math.sin(phi), Nz = Math.cos(phi);
    const Xx = ct, Xy = st * Ny, Xz = st * Nz, Mx = -st, My = ct * Ny, Mz = ct * Nz;
    const ax = w * cf, an = w * sf;
    pos.set([-ax * Xx + an * Mx, y - ax * Xy + an * My, z - ax * Xz + an * Mz, 0, y, z, ax * Xx + an * Mx, y + ax * Xy + an * My, z + ax * Xz + an * Mz], i * 9);
    uv.set([0, t, 0.5, t, 1, t], i * 6);
    if (i < segs) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

/* ---- a batch: add leaves with a matrix and colors, get one mesh back ---- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _x = V(), _y = V(), _z = V(), _s = V(), _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();
export class Leaves {
  constructor(mat = M.leaf) { this.mat = mat; this.list = []; }
  // pos: base point. dir: the way the leaf grows. up: roughly where its top side faces. col: base color, tip: tip color, edge: edge color
  add(geo, pos, dir, up, scale, col, tip, edge) {
    _y.copy(dir).normalize(); _z.copy(up).addScaledVector(_y, -up.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(0.3, 0.2, 0.9).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z);
    _m.makeBasis(_x, _y, _z); _m.scale(_s.setScalar(scale)); _m.setPosition(pos);
    const g = geo.clone(); g.applyMatrix4(_m);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), u = geo.attributes.uv;
    _c1.set(col); _c2.set(tip || col); if (edge) _c3.set(edge);
    for (let i = 0; i < n; i++) { const t = u.getY(i), e = Math.abs(u.getX(i) - 0.5) * 2; let r = lerp(_c1.r, _c2.r, t), gg = lerp(_c1.g, _c2.g, t), b = lerp(_c1.b, _c2.b, t);
      if (edge) { r = lerp(r, _c3.r, e * e); gg = lerp(gg, _c3.g, e * e); b = lerp(b, _c3.b, e * e); }
      c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.list.push(g);
  }
  mesh() { if (!this.list.length) return null; const g = mergeGeometries(this.list, false); this.list.forEach(x => x.dispose()); this.list = []; const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; return m; }
}
function stemMesh(points, r0, r1, mat, seg = 10, rs = 6) {
  const m = tube(points, r0, mat, seg, rs);
  if (r1 !== r0) { const p = m.geometry.attributes.position, curve = new THREE.CatmullRomCurve3(points), N = seg + 1, ring = rs + 1; for (let i = 0; i < N; i++) { const c = curve.getPointAt(i / seg), k = lerp(1, r1 / r0, i / seg); for (let j = 0; j < ring; j++) { const q = i * ring + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } m.geometry.computeVertexNormals(); }
  return m;
}
const shadeCol = (hex, r, amt = 0.12) => { const c = new THREE.Color(hex); c.offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * amt); return c; };

/* ---- pots ---- */
export function pot(kind, R = 0.12, Hh = 0.14) {
  const g = new THREE.Group();
  if (kind === 'terracotta') {
    g.add(lathe([[R * 0.62, 0], [R * 0.66, 0.004], [R * 0.9, Hh * 0.78], [R * 1.0, Hh * 0.78], [R * 1.03, Hh * 0.84], [R * 1.03, Hh], [R * 0.9, Hh], [R * 0.86, Hh * 0.9]], M.terracotta, 28));
  } else if (kind === 'nursery') {
    g.add(lathe([[R * 0.74, 0], [R * 0.76, 0.005], [R * 0.97, Hh * 0.86], [R * 1.04, Hh * 0.88], [R * 1.05, Hh], [R * 0.95, Hh], [R * 0.93, Hh * 0.92]], M.blackPot, 28));
  } else if (kind === 'ceramic') {
    g.add(lathe([[R * 0.8, 0], [R * 0.98, 0.012], [R, Hh * 0.2], [R, Hh], [R * 0.9, Hh], [R * 0.9, Hh * 0.9]], M.ceramic, 28));
  } else if (kind === 'grey') {
    g.add(lathe([[R * 0.7, 0], [R * 0.75, 0.006], [R, Hh * 0.94], [R, Hh], [R * 0.9, Hh], [R * 0.88, Hh * 0.9]], M.greyPot, 24));
  }
  const soil = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 20), M.soil); soil.rotation.x = -PI / 2; soil.position.y = Hh * 0.9; g.add(soil);
  g.userData.top = Hh * 0.9; g.userData.R = R;
  return g;
}
export function saucer(R = 0.1, mat = M.terracotta) { return lathe([[0.001, 0], [R * 0.85, 0], [R, 0.018], [R * 0.94, 0.018], [R * 0.82, 0.007], [0.001, 0.007]], mat, 24); }

function finish(g, leaves, extra = []) { const lm = leaves.mesh(); const fol = new THREE.Group(); if (lm) fol.add(lm); for (const e of extra) fol.add(e); g.add(fol); g.userData.foliage = fol; shade(g); bake(fol); return g; }

/* ---- the lemon tree: lanky shoots, glossy pointed leaves, a few lemons ---- */
export function lemonTree(seed = 3) {
  const r = rng(seed), g = pot('nursery', 0.27, 0.36), L = new Leaves(M.leaf), extra = [], y0 = g.userData.top;
  const leaf = leafGeo({ len: 0.095, wid: 0.045, shape: 'ovate', fold: 0.35, bend: 0.55, segs: 4 });
  const trunkTop = V(0.03, y0 + 0.5, 0.01);
  extra.push(stemMesh([V(0, y0 - 0.02, 0), V(0.035, y0 + 0.2, -0.01), V(0.015, y0 + 0.36, 0.02), trunkTop], 0.02, 0.016, M.bark, 8, 7));
  const shoots = 7;
  for (let s = 0; s < shoots; s++) {
    const a = s / shoots * PI * 2 + r() * 0.6, lean = 0.16 + r() * 0.3, len = 0.5 + r() * 0.42, start = trunkTop.clone().add(V(0, -r() * 0.2, 0));
    const p1 = start.clone().add(V(Math.cos(a) * lean * 0.45, len * 0.4, Math.sin(a) * lean * 0.45)), p2 = start.clone().add(V(Math.cos(a) * lean * 0.9, len * 0.75, Math.sin(a) * lean * 0.9)), p3 = start.clone().add(V(Math.cos(a) * lean * 1.15 + (r() - 0.5) * 0.1, len, Math.sin(a) * lean * 1.15 + (r() - 0.5) * 0.1));
    const pts = [start, p1, p2, p3]; extra.push(stemMesh(pts, 0.009, 0.004, M.bark, 8, 5));
    const curve = new THREE.CatmullRomCurve3(pts), n = 11 + (r() * 6 | 0);
    for (let i = 0; i < n; i++) {
      const t = 0.18 + (i / n) * 0.82, p = curve.getPointAt(t), tan = curve.getTangentAt(t), ang = i * 2.4 + r(), side = V(Math.cos(ang), 0.1, Math.sin(ang));
      const dir = side.clone().multiplyScalar(0.8).addScaledVector(tan, 0.55).add(V(0, 0.15 - t * 0.2, 0));
      const young = t > 0.75; L.add(leaf, p, dir, V(0, 1, 0).addScaledVector(side, -0.2), 0.8 + r() * 0.55, shadeCol(young ? '#86ad3c' : '#4f8538', r), shadeCol(young ? '#b4cf58' : '#6b9d40', r));
    }
    if (s % 2 === 0) { const p = curve.getPointAt(0.45 + r() * 0.3); const lm = sph(0.03, M.lemon, p.x + 0.02, p.y - 0.045, p.z, 1, 1.25, 1, 12); lm.rotation.z = r() - 0.5; extra.push(lm); extra.push(cyl(0.0025, 0.0025, 0.03, M.stem, p.x + 0.02, p.y - 0.02, p.z, 4)); }
  }
  return finish(g, L, extra);
}

/* ---- Audrey ficus: tall thin trunks with big matte oval leaves ---- */
export function ficusAudrey(seed = 4, height = 1.55) {
  const r = rng(seed), g = pot('terracotta', 0.17, 0.3), L = new Leaves(M.leafMatte), extra = [], y0 = g.userData.top;
  const leaf = leafGeo({ len: 0.17, wid: 0.105, shape: 'ovate', fold: 0.2, bend: 0.35, segs: 5 });
  for (const [k, hh, off] of [[0, height, 0], [1, height * 0.72, 0.9]]) {
    const a0 = off + r(), lean = 0.06 + r() * 0.08;
    const pts = [V(k * 0.04 - 0.02, y0 - 0.02, 0), V(Math.cos(a0) * lean * 0.5, y0 + hh * 0.4, Math.sin(a0) * lean * 0.5), V(Math.cos(a0) * lean, y0 + hh * 0.75, Math.sin(a0) * lean), V(Math.cos(a0) * lean * 1.6, y0 + hh, Math.sin(a0) * lean * 1.6)];
    extra.push(stemMesh(pts, 0.013, 0.006, M.bark, 10, 6));
    const curve = new THREE.CatmullRomCurve3(pts), n = k ? 8 : 13;
    for (let i = 0; i < n; i++) {
      const t = 0.42 + (i / (n - 1)) * 0.58, p = curve.getPointAt(Math.min(1, t)), ang = i * 2.39 + a0, side = V(Math.cos(ang), 0, Math.sin(ang));
      const up = 0.25 + t * 0.6, dir = side.clone().multiplyScalar(1 - up * 0.5).add(V(0, up, 0));
      const pet = p.clone().addScaledVector(dir.clone().normalize(), 0.035);
      extra.push(stemMesh([p, pet], 0.003, 0.0025, M.stem, 1, 4));
      const young = i > n - 3;
      L.add(leaf, pet, dir, V(0, 1, 0).addScaledVector(side, -0.6), (0.75 + r() * 0.4) * (young ? 0.7 : 1), shadeCol(young ? '#6e9c48' : '#3d7741', r, 0.08), shadeCol(young ? '#8fb65a' : '#4a8a4a', r, 0.08));
    }
  }
  return finish(g, L, extra);
}

/* ---- topiary: a ball of small leaves on a stick ---- */
export function topiary(seed = 5, ball = 0.14, stem = 0.3) {
  const r = rng(seed), g = pot('terracotta', 0.115, 0.2), L = new Leaves(M.leafMatte), extra = [], y0 = g.userData.top;
  const leaf = leafGeo({ len: 0.03, wid: 0.016, shape: 'round', fold: 0.3, bend: 0.4, segs: 2 });
  extra.push(stemMesh([V(0, y0 - 0.01, 0), V(0.008, y0 + stem * 0.5, 0.004), V(0, y0 + stem, 0)], 0.008, 0.006, M.bark, 4, 5));
  const c = V(0, y0 + stem + ball * 0.85, 0);
  const core = sph(ball * 0.82, M.paint, c.x, c.y, c.z, 1, 1, 1, 14); tint(core.geometry, '#33502a'); extra.push(core);
  const n = 300;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, th = Math.acos(1 - 2 * u), ph = i * 2.39996, d = V(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    const p = c.clone().addScaledVector(d, ball * (0.8 + r() * 0.16)), dir = d.clone().add(V(r() - 0.5, r() - 0.2, r() - 0.5).multiplyScalar(0.9));
    L.add(leaf, p, dir, d, 0.8 + r() * 0.7, shadeCol('#56793c', r, 0.14), shadeCol('#7d9c55', r, 0.14));
  }
  return finish(g, L, extra);
}

/* ---- snake plant: upright swords with yellow edges ---- */
export function snakePlant(seed = 6, h = 0.5, potKind = 'terracotta') {
  const r = rng(seed), g = pot(potKind, 0.105, 0.17), L = new Leaves(M.leaf), y0 = g.userData.top;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = i * 2.2 + r(), rad = 0.015 + r() * 0.045, hh = h * (0.55 + r() * 0.5), lean = 0.06 + r() * 0.16;
    const leaf = leafGeo({ len: hh, wid: 0.05 + r() * 0.015, shape: 'blade', fold: 0.28, bend: 0.12 + r() * 0.12, segs: 5, twist: (r() - 0.5) * 0.9 });
    const dir = V(Math.cos(a) * lean, 1, Math.sin(a) * lean), up = V(-Math.cos(a), 0.2, -Math.sin(a));
    L.add(leaf, V(Math.cos(a) * rad, y0 - 0.01, Math.sin(a) * rad), dir, up, 1, shadeCol('#3f6b3c', r, 0.08), shadeCol('#4f7c44', r, 0.08), '#c9c46a');
  }
  return finish(g, L);
}

/* ---- pothos: heart leaves, bushy on top with vines trailing over the edge ---- */
export function pothos(seed = 7, { trails = 4, trailLen = 0.45, bush = 14, potKind = 'ceramic', R = 0.1, Hh = 0.15, col = '#4c8a3e', col2 = '#86b34d' } = {}) {
  const r = rng(seed), g = pot(potKind, R, Hh), L = new Leaves(M.leaf), extra = [], y0 = g.userData.top;
  const leaf = leafGeo({ len: 0.075, wid: 0.062, shape: 'heart', fold: 0.22, bend: 0.5, segs: 4 });
  for (let i = 0; i < bush; i++) {
    const a = i * 2.39 + r(), el = 0.5 + r() * 0.9, len = 0.07 + r() * 0.1, dir = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    const p0 = V(Math.cos(a) * R * 0.3, y0, Math.sin(a) * R * 0.3), p1 = p0.clone().addScaledVector(dir, len);
    extra.push(stemMesh([p0, p1], 0.0028, 0.002, M.stem, 1, 4));
    L.add(leaf, p1, dir.clone().add(V(0, -0.35, 0)), V(0, 1, 0), 0.8 + r() * 0.6, shadeCol(r() < 0.3 ? col2 : col, r), shadeCol(col2, r));
  }
  for (let v = 0; v < trails; v++) {
    const a = v / trails * PI * 2 + r() * 0.8, len = trailLen * (0.6 + r() * 0.6), ox = Math.cos(a), oz = Math.sin(a);
    const pts = [V(ox * R * 0.5, y0 + 0.01, oz * R * 0.5), V(ox * R * 1.08, Hh + 0.035, oz * R * 1.08), V(ox * (R + 0.05), Hh - len * 0.35, oz * (R + 0.05)), V(ox * (R + 0.03) + (r() - 0.5) * 0.05, Hh - len * 0.7, oz * (R + 0.03) + (r() - 0.5) * 0.05), V(ox * (R + 0.05), Hh - len, oz * (R + 0.05))];
    extra.push(stemMesh(pts, 0.003, 0.002, M.stem, 12, 4));
    const curve = new THREE.CatmullRomCurve3(pts), n = Math.round(len / 0.045) + 2;
    for (let i = 0; i < n; i++) { const t = 0.2 + (i / n) * 0.8, p = curve.getPointAt(Math.min(1, t)), s = i % 2 ? 1 : -1; const side = V(-oz * s * 0.5 + ox * 0.75, -0.55, ox * s * 0.5 + oz * 0.75);
      L.add(leaf, p, side, V(ox, 0.5, oz), (0.7 + r() * 0.5) * (1 - t * 0.25), shadeCol(r() < 0.25 ? col2 : col, r), shadeCol(col2, r)); }
  }
  return finish(g, L, extra);
}

/* ---- a vine climbing a bamboo pole ---- */
export function vinePole(seed = 8, h = 1.35) {
  const r = rng(seed), g = pot('nursery', 0.12, 0.2), L = new Leaves(M.leaf), extra = [], y0 = g.userData.top;
  extra.push(cyl(0.007, 0.008, h, M.bamboo, 0, y0 - 0.03, 0, 6));
  const leaf = leafGeo({ len: 0.07, wid: 0.055, shape: 'heart', fold: 0.25, bend: 0.5, segs: 4 });
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 9; pts.push(V(Math.cos(a) * 0.022, y0 + t * (h - 0.12), Math.sin(a) * 0.022)); }
  extra.push(stemMesh(pts, 0.003, 0.002, M.stem, 40, 4));
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 30; i++) { const t = 0.05 + i / 30 * 0.95, p = curve.getPointAt(Math.min(1, t)), a = i * 2.39 + r(), side = V(Math.cos(a), -0.15 + r() * 0.5, Math.sin(a));
    L.add(leaf, p.clone().addScaledVector(side, 0.02), side, V(0, 1, 0), 0.7 + r() * 0.6, shadeCol(r() < 0.4 ? '#9dbb4f' : '#5c9440', r), shadeCol('#a9c860', r)); }
  return finish(g, L, extra);
}

/* ---- small things for the slatted shelf and the table ---- */
export function seedling(seed = 9, kind = 0, potKind = 'terracotta', R = 0.058) {
  const r = rng(seed), g = pot(potKind, R, R * 1.75), L = new Leaves(M.leaf), extra = [], y0 = g.userData.top;
  if (kind === 0) { // two or three broad leaves on short stems
    const leaf = leafGeo({ len: 0.09, wid: 0.06, shape: 'ovate', fold: 0.25, bend: 0.6, segs: 4 });
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + r(), d = V(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6), p = V(0, y0, 0).addScaledVector(d, 0.05 + r() * 0.04); extra.push(stemMesh([V(0, y0, 0), p], 0.003, 0.002, M.stem, 1, 4)); L.add(leaf, p, d.clone().add(V(0, -0.5, 0)), V(0, 1, 0), 0.7 + r() * 0.5, shadeCol('#6aa644', r), shadeCol('#9cc85a', r)); }
  } else if (kind === 1) { // a succulent rosette
    const leaf = leafGeo({ len: 0.05, wid: 0.026, shape: 'lance', fold: 0.5, bend: -0.3, segs: 3 });
    for (let i = 0; i < 16; i++) { const a = i * 2.39996, el = 0.25 + (i / 16) * 1.1, d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); L.add(leaf, V(0, y0, 0), d, V(0, 1, 0), 1.25 - i * 0.03, shadeCol('#7fa58a', r, 0.06), shadeCol('#a9c9a6', r, 0.06)); }
  } else { // a little herb: a tuft of small leaves
    const leaf = leafGeo({ len: 0.04, wid: 0.026, shape: 'ovate', fold: 0.3, bend: 0.5, segs: 3 });
    for (let i = 0; i < 6; i++) { const a = i * 2.39 + r(), lean = 0.15 + r() * 0.35, hh = 0.07 + r() * 0.08, top = V(Math.cos(a) * lean * hh, y0 + hh, Math.sin(a) * lean * hh); extra.push(stemMesh([V(0, y0, 0), top], 0.002, 0.0015, M.stem, 1, 4));
      for (let k = 0; k < 5; k++) { const t = 0.35 + k / 5 * 0.65, p = V(0, y0, 0).lerp(top, t), b = k * 2.39 + i, d = V(Math.cos(b), 0.5, Math.sin(b)); L.add(leaf, p, d, V(0, 1, 0), 0.8 + r() * 0.5, shadeCol('#5a9a3e', r), shadeCol('#8dbd54', r)); } }
  }
  return finish(g, L, extra);
}
// arching glossy leaves from the soil: a peace lily when dark, a dracaena when striped
export function arching(seed = 10, { n = 18, len = 0.32, wid = 0.075, col = '#2f6a36', col2 = '#4f8a45', edge, potKind = 'terracotta', R = 0.12, Hh = 0.2, shape = 'lance', spread = 1 } = {}) {
  const r = rng(seed), g = pot(potKind, R, Hh), L = new Leaves(M.leaf), y0 = g.userData.top;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r() * 0.4, el = (1.25 - (i / n) * 0.75 * spread) + (r() - 0.5) * 0.2, ll = len * (0.6 + r() * 0.55);
    const leaf = leafGeo({ len: ll, wid: wid * (0.8 + r() * 0.4), shape, fold: 0.3, bend: 0.7 + r() * 0.7, segs: 6 });
    const d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    L.add(leaf, V(Math.cos(a) * 0.015, y0 - 0.005, Math.sin(a) * 0.015), d, V(0, 1, 0), 1, shadeCol(col, r, 0.08), shadeCol(col2, r, 0.08), edge);
  }
  return finish(g, L);
}

/* ---- outdoor: agave, beach grass, bird of paradise ---- */
export function agave(seed = 11, s = 1) {
  const r = rng(seed), g = new THREE.Group(), L = new Leaves(M.leafMatte);
  for (let i = 0; i < 22; i++) { const a = i * 2.39996, el = 0.2 + (i / 22) * 1.15, ll = (0.5 - i * 0.012) * s; const leaf = leafGeo({ len: ll, wid: 0.11 * s, shape: 'lance', fold: 0.55, bend: -0.25 + r() * 0.5, segs: 5 });
    L.add(leaf, V(0, 0.02, 0), V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), V(0, 1, 0), 1, shadeCol('#6f9a8a', r, 0.06), shadeCol('#8fb3a0', r, 0.06), '#b9cfae'); }
  return finish(g, L);
}
export function grassTuft(seed = 12, s = 1, col = '#a9ad6a', col2 = '#d6cf93') {
  const r = rng(seed), g = new THREE.Group(), L = new Leaves(M.leafMatte);
  for (let i = 0; i < 26; i++) { const a = r() * PI * 2, el = 0.75 + r() * 0.7, ll = (0.3 + r() * 0.35) * s; const leaf = leafGeo({ len: ll, wid: 0.014 * s, shape: 'blade', fold: 0.5, bend: 0.5 + r() * 1.3, segs: 5 });
    L.add(leaf, V((r() - 0.5) * 0.08 * s, 0, (r() - 0.5) * 0.08 * s), V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), V(0, 1, 0), 1, shadeCol(col, r, 0.1), shadeCol(col2, r, 0.1)); }
  return finish(g, L);
}
export function birdOfParadise(seed = 13, s = 1) {
  const r = rng(seed), g = new THREE.Group(), L = new Leaves(M.leafMatte), extra = [];
  for (let i = 0; i < 9; i++) { const a = i * 2.39996 + r() * 0.3, lean = 0.12 + r() * 0.3, hh = (0.7 + r() * 0.55) * s; const top = V(Math.cos(a) * lean * hh, hh, Math.sin(a) * lean * hh);
    extra.push(stemMesh([V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), top.clone().multiplyScalar(0.5).add(V(0, 0.02, 0)), top], 0.012 * s, 0.006 * s, M.stem, 6, 5));
    const leaf = leafGeo({ len: 0.5 * s, wid: 0.2 * s, shape: 'paddle', fold: 0.3, bend: 0.5 + r() * 0.5, segs: 6 });
    L.add(leaf, top, V(Math.cos(a) * (0.4 + lean), 0.9, Math.sin(a) * (0.4 + lean)), V(-Math.cos(a), 0.4, -Math.sin(a)), 1, shadeCol('#3f7a48', r, 0.08), shadeCol('#5f9a56', r, 0.08)); }
  return finish(g, L, extra);
}

/* ---- a coconut palm: a leaning, ringed trunk and a crown of feathered fronds ---- */
let LEAFLETS = null;
export function palm(seed = 20, h = 5, leanDir = 0) {
  const r = rng(seed), g = new THREE.Group(), L = new Leaves(M.frond), extra = [], k = h / 5;
  if (!LEAFLETS) LEAFLETS = [0.35, 0.6, 0.85, 1.1, 1.4].map(b => leafGeo({ len: 1, wid: 0.12, shape: 'blade', fold: 0.55, bend: b, segs: 3 }));
  const lean = (0.5 + r() * 0.7) * k, lx = Math.cos(leanDir), lz = Math.sin(leanDir);
  const pts = [V(0, -0.35, 0), V(lx * lean * 0.07, h * 0.2, lz * lean * 0.07), V(lx * lean * 0.3, h * 0.5, lz * lean * 0.3), V(lx * lean * 0.68, h * 0.8, lz * lean * 0.68), V(lx * lean, h, lz * lean)];
  const trunk = stemMesh(pts, 0.2 * k, 0.105 * k, M.palmTrunk, 30, 12); extra.push(trunk);
  { const u = trunk.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.0, u.getY(i) * 2); } // rings run around, the map's U runs up
  const C = pts[4].clone(), up = V(lx * 0.22, 1, lz * 0.22).normalize();
  extra.push(sph(0.2 * k, M.palmTrunk, C.x, C.y - 0.04 * k, C.z, 1, 1.25, 1, 12));
  for (let i = 0; i < 4; i++) { const a = r() * PI * 2; extra.push(sph((0.085 + r() * 0.02) * k, M.coconut, C.x + Math.cos(a) * 0.17 * k, C.y - (0.2 + r() * 0.08) * k, C.z + Math.sin(a) * 0.17 * k, 1, 1.12, 1, 10)); }
  const N = 15, T = V(), S = V(), Nn = V(), P = V(), D = V(), UP = V(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), a = i * 2.39996 + r() * 0.5, el0 = 1.25 - 1.55 * Math.pow(t, 0.85) + (r() - 0.5) * 0.2, Lf = (2.0 + r() * 0.5) * k * (0.72 + 0.34 * Math.sin(PI * Math.min(1, t * 1.25))), droop = 0.75 + t * 0.75 + r() * 0.3;
    const ca = Math.cos(a), sa = Math.sin(a), spine = [], n = 22, ds = Lf / n; P.copy(C).addScaledVector(up, 0.06 * k); spine.push(P.clone());
    const older = 0.45 + 0.55 * t, base = shadeCol(t > 0.8 ? '#5f7a37' : '#3d7a38', r, 0.07), tip = shadeCol(t > 0.8 ? '#a3a853' : '#7fb04c', r, 0.08);
    for (let j = 1; j <= n; j++) {
      const s = j / n, el = el0 - droop * Math.pow(s, 1.6); T.set(ca * Math.cos(el), Math.sin(el), sa * Math.cos(el)); P.addScaledVector(T, ds); spine.push(P.clone());
      if (s < 0.1) continue;
      S.crossVectors(T, UP).normalize(); Nn.crossVectors(S, T).normalize();
      const prof = Math.pow(Math.sin(PI * Math.pow(s, 0.62)), 0.55) * (1 - 0.25 * s), ll = (0.62 + r() * 0.12) * k * prof * (0.85 + 0.2 * older);
      for (const sd of [-1, 1]) { D.copy(S).multiplyScalar(sd * 0.9).addScaledVector(T, 0.42 + 0.3 * s).addScaledVector(Nn, 0.22 - 0.25 * older + (r() - 0.5) * 0.12); L.add(LEAFLETS[Math.min(4, (r() * 2.4 + older * 2.6) | 0)], P, D, Nn, Math.max(0.08, ll), base, tip); }
    }
    extra.push(stemMesh(spine.filter((_, q) => q % 3 === 0 || q === n), 0.032 * k, 0.007 * k, M.rachis, 10, 5));
  }
  const fol = finish(g, L, extra); fol.userData.h = h; return fol;
}

/* ---- the Christmas tree ---- */
export function christmasTree(seed = 14, h = 1.62) {
  const r = rng(seed), g = new THREE.Group(), L = new Leaves(M.leafMatte), extra = [];
  const skirt = lathe([[0.001, 0.02], [0.2, 0.016], [0.5, 0.004], [0.52, 0]], M.paint, 28); tint(skirt.geometry, '#a5352c'); extra.push(skirt);
  extra.push(cyl(0.028, 0.04, h * 0.9, M.bark, 0, 0, 0, 7));
  const tiers = 11; g.userData.bulbs = []; g.userData.tips = [];
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1), y = 0.26 + t * (h - 0.42), rad = lerp(0.52, 0.1, Math.pow(t, 0.9)), n = Math.round(lerp(15, 6, t));
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2 + k * 0.7 + (r() - 0.5) * 0.25, ll = rad * (0.85 + r() * 0.3);
      const leaf = leafGeo({ len: ll, wid: ll * 0.42, shape: 'lance', fold: 0.5, bend: -0.25 - r() * 0.2, segs: 4 });
      const d = V(Math.cos(a), -0.42 + r() * 0.12, Math.sin(a));
      L.add(leaf, V(Math.cos(a) * 0.02, y, Math.sin(a) * 0.02), d, V(0, 1, 0), 1, shadeCol('#1f4a33', r, 0.07), shadeCol('#3f7250', r, 0.09), '#2f5d40');
      g.userData.tips.push(V(Math.cos(a) * ll * 0.86, y - ll * 0.3, Math.sin(a) * ll * 0.86));
    }
  }
  { const leaf = leafGeo({ len: 0.16, wid: 0.07, shape: 'lance', fold: 0.5, bend: 0, segs: 3 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; L.add(leaf, V(0, h - 0.2, 0), V(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35), V(Math.cos(a), 0, Math.sin(a)), 1, '#2a5a3c', '#4a8058'); } }
  // ornaments and the star
  const orn = ['#c8392e', '#e2b648', '#f1ece0', '#3e78b0', '#c8392e', '#e2b648'], tips = g.userData.tips;
  for (let i = 0; i < tips.length; i += 3) { const p = tips[i], o = sph(0.026 + r() * 0.01, M.gloss, p.x, p.y - 0.035, p.z, 1, 1, 1, 10); tint(o.geometry, orn[(i / 3 | 0) % orn.length]); extra.push(o); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), M.gold); star.scale.set(1, 1.5, 0.45); star.position.y = h + 0.02; extra.push(star);
  g.userData.bulbPts = tips.filter((_, i) => i % 3 === 1).map(p => p.clone().add(V(0, -0.012, 0)));
  // presents
  for (const [x, z, w, hh, c, rb] of [[-0.36, 0.2, 0.24, 0.16, '#c8483d', '#f1e6c8'], [0.02, 0.4, 0.2, 0.12, '#ebe2cc', '#b8483a'], [0.33, 0.12, 0.19, 0.2, '#3f6d8c', '#e2b648'], [-0.2, 0.42, 0.14, 0.1, '#5a8a5c', '#f1e6c8']]) {
    const pb = box(w, hh, w * 0.82, M.paint, x, 0, z, { r: 0.008 }); tint(pb.geometry, c); pb.rotation.y = r() * 0.8; extra.push(pb);
    const r1 = box(w + 0.004, hh + 0.004, 0.028, M.paint, x, 0, z); tint(r1.geometry, rb); r1.rotation.y = pb.rotation.y; extra.push(r1);
    const r2 = box(0.028, hh + 0.004, w * 0.82 + 0.004, M.paint, x, 0, z); tint(r2.geometry, rb); r2.rotation.y = pb.rotation.y; extra.push(r2);
  }
  return finish(g, L, extra);
}
