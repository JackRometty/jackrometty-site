// Balcony things and small props: the stuff that makes it Jack's place.
import * as THREE from 'three';
import * as T from './textures.js';
import { M, tint } from './materials.js';
import { box, cyl, sph, lathe, tube, plane, shade, bake, boxGeo } from './geo.js';
import { rng } from './rng.js';
import { PI } from './config.js';

const P = (m, c) => { tint(m.geometry, c); return m; };

// acacia bar table with a lower shelf
export function barTable() {
  const g = new THREE.Group(), w = 1.1, d = 0.46, h = 1.02;
  g.add(box(w, 0.035, d, M.acacia, 0, h - 0.035, 0, { r: 0.006, seg: 1, grain: 'x' }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.045, h - 0.035, 0.045, M.acacia, sx * (w / 2 - 0.045), 0, sz * (d / 2 - 0.04), { grain: 'y' }));
  for (let k = 0; k < 5; k++) g.add(box(w - 0.1, 0.018, 0.062, M.acacia, 0, 0.3, -0.16 + k * 0.08, { grain: 'x' }));
  for (const sz of [-1, 1]) g.add(box(w - 0.09, 0.05, 0.02, M.acacia, 0, h - 0.085, sz * (d / 2 - 0.04), { grain: 'x' }));
  shade(g); bake(g); return { g, w, d, h };
}
export function barStool() {
  const g = new THREE.Group(), h = 0.74;
  g.add(box(0.36, 0.035, 0.36, M.acacia, 0, h - 0.035, 0, { r: 0.012, seg: 2, grain: 'x' }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(0.035, h - 0.035, 0.035, M.acacia, sx * 0.145, 0, sz * 0.145, { grain: 'y' }); g.add(l); }
  for (const s of [-1, 1]) { g.add(box(0.29, 0.02, 0.02, M.acacia, 0, 0.24, s * 0.145)); g.add(box(0.02, 0.02, 0.29, M.acacia, s * 0.145, 0.36, 0)); }
  shade(g); bake(g); return { g, w: 0.36, d: 0.36, h };
}
// slatted bamboo stool the lemon tree sits on
export function slatStool(w = 0.5, h = 0.3) {
  const g = new THREE.Group();
  for (let k = 0; k < 6; k++) g.add(box(w, 0.018, w / 7.5, M.bamboo, 0, h - 0.018, -w / 2 + w / 12 + k * w / 6, { grain: 'x' }));
  for (const sx of [-1, 1]) { g.add(box(0.03, h - 0.018, w - 0.06, M.bamboo, sx * (w / 2 - 0.05), 0, 0, { grain: 'z' })); }
  shade(g); bake(g); return { g, w, d: w, h };
}
// the slatted bamboo shelf that sits on the parapet cap
export function capShelf(len = 1.3) {
  const g = new THREE.Group(), d = 0.26, h = 0.16;
  for (let k = 0; k < 4; k++) g.add(box(len, 0.014, 0.05, M.bamboo, 0, h, -d / 2 + 0.03 + k * 0.066, { grain: 'x' }));
  for (const s of [-1, 0, 1]) { g.add(box(0.03, h, 0.03, M.bamboo, s * (len / 2 - 0.04), 0, -d / 2 + 0.03)); g.add(box(0.03, h, 0.03, M.bamboo, s * (len / 2 - 0.04), 0, d / 2 - 0.03)); g.add(box(0.026, 0.02, d, M.bamboo, s * (len / 2 - 0.04), h - 0.02, 0)); }
  shade(g); bake(g); return { g, w: len, d, h: h + 0.014 };
}
export function wateringCan() {
  const g = new THREE.Group(), c = '#3f8a52';
  g.add(P(lathe([[0.085, 0], [0.095, 0.01], [0.09, 0.2], [0.075, 0.215], [0.07, 0.2]], M.gloss, 20), c));
  const sp = P(tube([[0.08, 0.06, 0], [0.17, 0.13, 0], [0.26, 0.24, 0]], 0.014, M.gloss, 10, 7), c); g.add(sp);
  const rose = P(cyl(0.03, 0.016, 0.03, M.gloss, 0, 0, 0, 12), c); rose.rotation.z = -0.9; rose.position.set(0.27, 0.25, 0); g.add(rose);
  g.add(P(tube([[-0.08, 0.19, 0], [-0.17, 0.2, 0], [-0.19, 0.1, 0], [-0.09, 0.05, 0]], 0.009, M.gloss, 12, 6), c));
  g.add(P(tube([[-0.06, 0.21, 0], [0, 0.29, 0], [0.06, 0.21, 0]], 0.008, M.gloss, 10, 6), c));
  shade(g); bake(g); return { g };
}
export function doorMat() {
  const g = new THREE.Group(), m = new THREE.Mesh(boxGeo(0.76, 0.014, 0.46, { fit: true, r: 0.005 }), M.mat); m.position.y = 0.007; g.add(m);
  for (const s of [-1, 1]) { // the tan slip-ons that live by the door
    const sh = P(box(0.1, 0.055, 0.25, M.paint, 0.5 + s * 0.065, 0, 0.03 + s * 0.02, { r: 0.028, seg: 3 }), '#c9a678'); sh.rotation.y = 0.25 + s * 0.06; g.add(sh);
    const st = P(box(0.1, 0.02, 0.03, M.paint, 0.5 + s * 0.065, 0.05, -0.04 + s * 0.02, { r: 0.008 }), '#b8946a'); st.rotation.y = 0.25 + s * 0.06; g.add(st);
  }
  shade(g); bake(g); return { g };
}
// rods, a landing net and wooden stakes leaning in the corner; a charcoal bag below
export function fishingCorner() {
  const g = new THREE.Group(), r = rng(31);
  for (let i = 0; i < 3; i++) {
    const rod = new THREE.Group(), L = 2.0 + i * 0.12;
    rod.add(cyl(0.004, 0.009, L, M.rubber, 0, 0, 0, 6)); rod.add(P(cyl(0.014, 0.014, 0.3, M.paint, 0, 0.02, 0, 8), '#b08a5a'));
    rod.add(cyl(0.028, 0.028, 0.05, M.steel, 0.03, 0.34, 0, 12).rotateZ(PI / 2));
    for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.002, 4, 10), M.steel); e.position.set(0.014, 0.6 + k * (L - 0.7) / 3.2, 0); e.rotation.y = PI / 2; rod.add(e); }
    rod.position.set(0, 0, i * 0.11 - 0.1); rod.rotation.z = 0.16 + i * 0.015; rod.rotation.x = (i - 1) * 0.05; g.add(rod);
  }
  { const n = new THREE.Group(); n.add(cyl(0.011, 0.011, 1.05, M.steel, 0, 0, 0, 8)); const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.009, 6, 26), M.steel); hoop.position.y = 1.25; n.add(hoop);
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, PI * 2, PI / 2, PI / 2), new THREE.MeshStandardMaterial({ color: '#2a3a36', roughness: 1, wireframe: true })); bag.scale.set(1, 1.5, 0.35); bag.position.y = 1.25; bag.rotation.x = PI / 2; bag.userData.noBake = true; bag.castShadow = false; n.add(bag);
    n.position.set(0.02, 0, 0.27); n.rotation.z = 0.2; n.rotation.x = 0.06; g.add(n); }
  for (let i = 0; i < 3; i++) { const st = box(0.03, 1.5 + r() * 0.3, 0.018, M.bamboo, 0, 0, -0.21 - i * 0.045, { grain: 'y' }); st.rotation.z = 0.13 + i * 0.02; g.add(st); }
  g.traverse(o => { if (o.isMesh && !o.userData.noBake) { o.castShadow = true; o.receiveShadow = true; } }); bake(g); return { g };
}
// arched mirror in a thin gold frame
// a framed print for the wall: built flat against z = 0, centered on x, its bottom edge at y = 0
export function wallArt(kind, w, h, frame = M.oak) {
  const g = new THREE.Group(), fw = 0.022, mat = Math.min(w, h) * 0.085;
  g.add(box(w, h, 0.024, frame, 0, 0, 0.012, { r: 0.003, seg: 1 }));
  g.add(box(w - fw * 2, h - fw * 2, 0.004, M.white, 0, fw, 0.0245));
  const pw = w - fw * 2 - mat * 2, ph = h - fw * 2 - mat * 2, print = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: T.artTex(kind), roughness: 0.6 }));
  print.position.set(0, h / 2, 0.0275); g.add(print);
  shade(g); return { g };
}
export function archMirror(w = 0.62, h = 1.5) {
  const g = new THREE.Group(), r = w / 2;
  const path = (ww, hh) => { const s = new THREE.Shape(), rr = ww / 2; s.moveTo(-rr, 0); s.lineTo(rr, 0); s.lineTo(rr, hh - rr); s.absarc(0, hh - rr, rr, 0, PI, false); s.lineTo(-rr, 0); return s; };
  const outer = path(w, h), inner = path(w - 0.05, h - 0.05); const hole = new THREE.Path(inner.getPoints(24).map(p => new THREE.Vector2(p.x, p.y + 0.025))); outer.holes.push(hole);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: false, curveSegments: 24 }), M.gold); g.add(frame);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(inner, 24), M.mirror); face.position.set(0, 0.025, 0.012); g.add(face);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(path(w, h), 24), M.dark); back.rotation.y = PI; g.add(back);
  shade(g); return { g };
}
export function tackleBoxes() {
  const g = new THREE.Group();
  g.add(P(box(0.34, 0.16, 0.2, M.paint, 0, 0, 0, { r: 0.015 }), '#3d5a45')); g.add(P(box(0.35, 0.03, 0.21, M.paint, 0, 0.16, 0, { r: 0.01 }), '#2f4636')); g.add(P(box(0.12, 0.025, 0.03, M.paint, 0, 0.19, 0, { r: 0.008 }), '#1f1f22'));
  const b2 = P(box(0.26, 0.05, 0.17, M.gloss, 0.02, 0.215, 0.0, { r: 0.008 }), '#d8e2e6'); b2.rotation.y = 0.2; g.add(b2);
  shade(g); bake(g); return { g };
}
// warm string lights: a swagged wire with small bulbs. Returns the bulbs' positions for the glow.
export function stringLights(pts, sag = 0.16, per = 0.22) {
  const g = new THREE.Group(), all = [], bulbs = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b), n = Math.max(6, Math.round(L / 0.08));
    for (let k = 0; k <= n; k++) { const t = k / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * PI) * sag * Math.min(1, L / 1.4); if (k > 0 || i === 0) all.push(p); } }
  g.add(tube(all, 0.0045, M.rubber, all.length * 2, 5));
  let acc = 0; for (let i = 1; i < all.length; i++) { acc += all[i].distanceTo(all[i - 1]); if (acc >= per) { acc = 0; const p = all[i]; g.add(cyl(0.008, 0.008, 0.02, M.rubber, p.x, p.y - 0.022, p.z, 6)); const b = sph(0.021, M.string, p.x, p.y - 0.043, p.z, 1, 1.15, 1, 8); b.userData.noCast = true; g.add(b); bulbs.push(p.clone()); } }
  shade(g); bake(g); return { g, bulbs };
}
// a paddleboard and a surfboard leaning on the wall
export function board(len = 3.1, wid = 0.8, col = '#f4f1e8', stripe = '#3f8fb0') {
  const g = new THREE.Group(), s = new THREE.Shape(), hw = wid / 2, hl = len / 2;
  s.moveTo(0, -hl); s.bezierCurveTo(hw * 1.1, -hl, hw * 1.15, -hl * 0.3, hw, hl * 0.2); s.bezierCurveTo(hw * 0.9, hl * 0.7, hw * 0.35, hl, 0, hl); s.bezierCurveTo(-hw * 0.35, hl, -hw * 0.9, hl * 0.7, -hw, hl * 0.2); s.bezierCurveTo(-hw * 1.15, -hl * 0.3, -hw * 1.1, -hl, 0, -hl);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 3, curveSegments: 18 });
  const m = new THREE.Mesh(geo, M.gloss); tint(geo, col);
  { const c = geo.attributes.color, p = geo.attributes.position, sc = new THREE.Color(stripe); for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = p.getY(i); if (x < 0.035 || (y > hl * 0.52 && y < hl * 0.62)) c.setXYZ(i, sc.r, sc.g, sc.b); } }
  g.add(m); const fin = P(box(0.012, 0.18, 0.16, M.paint, 0, 0, 0), '#1f2023'); fin.rotation.x = PI / 2; fin.position.set(0, -hl + 0.3, -0.09); g.add(fin);
  shade(g); return { g };
}
// beach cruiser by the front step
export function bike(col = '#5fa8a0') {
  const g = new THREE.Group(), R = 0.33;
  for (const x of [-0.52, 0.52]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 8, 28), M.rubber); t.position.set(x, R + 0.022, 0); g.add(t); const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.03, 0.008, 5, 28), M.steel); rim.position.copy(t.position); g.add(rim);
    for (let i = 0; i < 8; i++) { const sp = cyl(0.0025, 0.0025, (R - 0.03) * 2, M.steel, x, 0, 0, 4); sp.position.y = R + 0.022; sp.rotation.z = i / 8 * PI; g.add(sp); } }
  const y = R + 0.022, T = (a, b, rr = 0.016) => g.add(P(tube([a, b], rr, M.gloss, 1, 7), col));
  T([-0.52, y, 0], [-0.2, y + 0.42, 0]); T([-0.2, y + 0.42, 0], [0.34, y + 0.46, 0]); T([0.34, y + 0.46, 0], [0.52, y, 0]); T([-0.2, y + 0.42, 0], [0.0, y - 0.02, 0]); T([0.0, y - 0.02, 0], [-0.52, y, 0], 0.012); T([0.0, y - 0.02, 0], [0.36, y + 0.4, 0]);
  T([-0.2, y + 0.42, 0], [-0.24, y + 0.56, 0], 0.012); T([0.34, y + 0.46, 0], [0.3, y + 0.66, 0], 0.012);
  g.add(P(box(0.24, 0.05, 0.16, M.paint, -0.26, y + 0.56, 0, { r: 0.022, seg: 3 }), '#6a4a34'));
  g.add(tube([[0.3, y + 0.66, -0.28], [0.22, y + 0.7, -0.2], [0.3, y + 0.67, 0], [0.22, y + 0.7, 0.2], [0.3, y + 0.66, 0.28]], 0.011, M.steel, 20, 6));
  g.add(P(box(0.26, 0.2, 0.3, M.paint, 0.5, y + 0.44, 0, { r: 0.02 }), '#b08a5a')); // basket
  shade(g); bake(g); return { g };
}
// beach umbrella with a towel
export function umbrella(col = '#d8553f', col2 = '#f4efe2', seed = 1) {
  const g = new THREE.Group(), r = rng(seed), n = 8, R = 1.15;
  const geo = new THREE.ConeGeometry(R, 0.42, n * 2, 3, true); tint(geo, col);
  { const c = geo.attributes.color, p = geo.attributes.position, c2 = new THREE.Color(col2); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)) + PI; if (Math.floor(a / (PI * 2) * n + 0.001) % 2) c.setXYZ(i, c2.r, c2.g, c2.b); } }
  if (!M.paintD) M.paintD = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
  const top = new THREE.Mesh(geo.toNonIndexed(), M.paintD); top.geometry.computeVertexNormals(); top.position.y = 2.0; g.add(top);
  const pole = cyl(0.018, 0.018, 2.2, M.white, 0, 0, 0, 8); g.add(pole);
  g.rotation.z = (r() - 0.5) * 0.2; g.rotation.x = (r() - 0.5) * 0.2;
  shade(g);
  const out = new THREE.Group(); out.add(g);
  const tw = P(box(0.8, 0.012, 1.7, M.paint, 0.5 + r() * 0.3, 0, 0.3, { r: 0.004 }), r.pick(['#3f8fb0', '#e8b84a', '#e7e2d4', '#d8553f'])); tw.rotation.y = r() * 1.2; tw.receiveShadow = true; out.add(tw);
  return { g: out };
}
export function charcoalBag() {
  const g = new THREE.Group(); const bag = P(box(0.3, 0.44, 0.16, M.paint, 0, 0, 0, { r: 0.05, seg: 3 }), '#26272b'); bag.rotation.x = -0.1; g.add(bag); const lb = P(box(0.2, 0.16, 0.012, M.paint, 0, 0.14, 0.082), '#d9742e'); lb.rotation.x = -0.1; g.add(lb);
  shade(g); bake(g); return { g };
}
