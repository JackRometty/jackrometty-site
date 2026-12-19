// The building: floor, cut-away walls, kitchen, bath and balcony.
// Far walls stay tall and catch the light. Near walls are cut low so you can see in.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M, tint } from './materials.js';
import { box, cyl, sph, lathe, tube, plane, shade, bake, worldUV, boxGeo } from './geo.js';
import { W, D, H, T, TI, X0, X1, Z0, Z1, HX, ZE, GY, BAL, KIT, CLOSET, UTIL, SL, DOOR, BD, CUT, PI } from './config.js';

// collects wall faces by material so the whole shell is a handful of meshes
class Shell {
  constructor() { this.b = new Map(); }
  face(mat, geo) { if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(geo); }
  // faces: { px, nx, py, ny, pz, nz } -> material, or undefined to skip that face
  box(x0, x1, y0, y1, z0, z1, f) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    if (dx <= 0 || dy <= 0 || dz <= 0) return;
    const add = (mat, w, h, rot, x, y, z, grain) => { if (!mat) return; const g = new THREE.PlaneGeometry(w, h); rot(g); g.translate(x, y, z); worldUV(g, grain, [0, 0]); this.face(mat, g); };
    add(f.px, dz, dy, g => g.rotateY(PI / 2), x1, cy, cz, 'z'); add(f.nx, dz, dy, g => g.rotateY(-PI / 2), x0, cy, cz, 'z');
    add(f.pz, dx, dy, g => g, cx, cy, z1, 'x'); add(f.nz, dx, dy, g => g.rotateY(PI), cx, cy, z0, 'x');
    add(f.py, dx, dz, g => g.rotateX(-PI / 2), cx, y1, cz, 'x'); add(f.ny, dx, dz, g => g.rotateX(PI / 2), cx, y0, cz, 'x');
  }
  build(parent) { for (const [mat, gs] of this.b) { const m = new THREE.Mesh(mergeGeometries(gs, false), mat); m.castShadow = m.receiveShadow = true; parent.add(m); gs.forEach(g => g.dispose()); } }
}

export function buildArch(scene) {
  const arch = new THREE.Group(); scene.add(arch);
  const S = new Shell(), w = M.wall, o = M.wallOut, c = M.cap, tr = M.trim;
  const B0 = BAL.z0 - 0.15; // outer face of the parapet

  /* floors */
  const floor = plane(W, ZE - Z0, M.floor, 0, 0, (Z0 + ZE) / 2); worldUV(floor.geometry, 'z', [0.31, 0.17]); floor.receiveShadow = true; arch.add(floor);
  const balFloor = plane(W, BAL.z1 - T - BAL.z0, M.concrete, 0, -0.02, (BAL.z0 + BAL.z1 - T) / 2); worldUV(balFloor.geometry, 'x', [0, 0]); balFloor.receiveShadow = true; arch.add(balFloor);
  // the plinth the unit sits on
  S.box(X0 - T, X1 + T, GY, -0.021, B0, ZE + T, { px: M.plinth, nx: M.plinth, pz: M.plinth, nz: M.plinth });
  S.box(X0 - T, X1 + T, -0.021, 0, Z0 - T, ZE + T, { px: M.plinth, nx: M.plinth, pz: M.plinth });

  /* outer walls */
  // left wall, tall: inside is plaster, outside is siding. It runs on as the balcony's white end wall
  S.box(X0 - T, X0, 0, CUT.left, Z0 - T, ZE + T, { px: w, nx: o, py: c, pz: o, nz: o });
  S.box(X0 - T, X0, -0.02, CUT.left, B0, Z0 - T, { px: o, nx: o, py: c, nz: o });
  // front wall with the slider opening
  S.box(X0, SL[0], 0, CUT.front, Z0 - T, Z0, { pz: w, nz: o, py: c, px: tr });
  S.box(SL[1], X1, 0, CUT.front, Z0 - T, Z0, { pz: w, nz: o, py: c, nx: tr });
  // right wall: counter height along the kitchen, then low
  const kz = KIT.z1 + 0.06;
  S.box(X1, X1 + T, 0, CUT.rightKit, Z0 - T, kz, { nx: w, px: o, py: c, pz: o });
  S.box(X1, X1 + T, 0, CUT.right, kz, ZE + T, { nx: w, px: o, py: c, pz: o });
  // the balcony's blue end wall, board and batten
  S.box(X1, X1 + T, -0.02, CUT.rightKit, B0, Z0 - T, { nx: M.blueWall, px: M.blueWall, py: c, nz: M.blueWall });
  for (let i = 0; i < 4; i++) { const z = BAL.z0 + 0.1 + i * 0.34; arch.add(box(0.02, CUT.rightKit + 0.02, 0.045, M.blueWall, X1 - 0.01, -0.02, z)); arch.add(box(0.02, CUT.rightKit + 0.02, 0.045, M.blueWall, X1 + T + 0.01, -0.02, z)); }
  // end wall with the entry door
  S.box(X0, DOOR[0], 0, CUT.back, ZE, ZE + T, { nz: w, pz: o, py: c, px: tr });
  S.box(DOOR[1], X1, 0, CUT.back, ZE, ZE + T, { nz: w, pz: o, py: c, nx: tr });

  /* inner walls, all cut low */
  const hb = CUT.back;
  S.box(HX, X1, 0, hb, Z1, Z1 + TI, { nz: w, pz: w, py: c, nx: w });                       // back of the main room
  S.box(HX, HX + TI, 0, hb, Z1 + TI, BD[0], { nx: w, px: w, py: c, pz: tr });               // hallway wall, up to the bath door
  S.box(HX, HX + TI, 0, hb, BD[1], CLOSET.z0, { nx: w, px: w, py: c, nz: tr });
  S.box(HX + TI, CLOSET.x1 + TI, 0, hb, CLOSET.z0 - TI, CLOSET.z0, { nz: w, pz: w, py: c, px: w }); // closet
  S.box(CLOSET.x1, CLOSET.x1 + TI, 0, hb, CLOSET.z0, ZE, { nx: w, px: w, py: c });
  for (const i of [0, 1]) { const l = (ZE - CLOSET.z0) / 2; arch.add(box(0.028, hb - 0.02, l + 0.03, M.white, HX + 0.03 + i * 0.035, 0.01, CLOSET.z0 + l / 2 + i * l * 0.82)); }
  { const u = UTIL, t = 0.08;                                                              // utility closet: thin walls, a few boxes inside
    S.box(u.x0, u.x0 + t, 0, hb, Z1 + TI, u.z1, { nx: w, px: w, py: c, pz: w }); S.box(u.x1 - t, u.x1, 0, hb, Z1 + TI, u.z1, { nx: w, px: w, py: c, pz: w });
    S.box(u.x0 + t, u.x1 - t, 0, hb, u.z1 - t, u.z1, { nz: w, pz: w, py: c }); }

  /* balcony parapet, sage green with a wide cap */
  const sg = M.sage;
  S.box(X0, X1, -0.02, 1.05, B0, BAL.z0, { pz: sg, nz: sg });
  S.box(X0 - T - 0.03, X1 + T + 0.03, 1.05, 1.1, B0 - 0.03, BAL.z0 + 0.03, { px: sg, nx: sg, py: sg, ny: sg, pz: sg, nz: sg });
  S.box(X0 - T, X1 + T, GY, -0.021, B0 - 0.001, B0, { nz: sg });
  S.build(arch);

  /* trim: baseboards, the slider, thresholds */
  const tg = new THREE.Group(); arch.add(tg);
  const base = (x0, z0, x1, z1) => tg.add(box(Math.max(Math.abs(x1 - x0), 0.012), 0.085, Math.max(Math.abs(z1 - z0), 0.012), tr, (x0 + x1) / 2, 0, (z0 + z1) / 2));
  base(X0, Z0, X0 + 0.012, ZE); base(X0, Z0, SL[0] - 0.05, Z0 + 0.012); base(X1 - 0.012, kz, X1, Z1); base(HX, Z1 - 0.012, X1, Z1);
  base(HX - 0.012, Z1, HX, BD[0]); base(HX - 0.012, BD[1], HX, CLOSET.z0); base(X0, ZE - 0.012, DOOR[0], ZE); base(DOOR[1], ZE - 0.012, HX, ZE);
  // sliding door: the left panel is fixed, the right one is slid open behind it
  const sz = Z0 - T / 2, mid = (SL[0] + SL[1]) / 2, fh = CUT.front - 0.012, panes = [];
  const frame = (x, z, wd) => { tg.add(box(0.04, fh, 0.03, tr, x - wd / 2 + 0.02, 0.012, z)); tg.add(box(0.04, fh, 0.03, tr, x + wd / 2 - 0.02, 0.012, z)); tg.add(box(wd, 0.05, 0.03, tr, x, 0.012, z));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(wd - 0.08, fh - 0.05), M.glass); gl.position.set(x, 0.062 + (fh - 0.05) / 2, z); gl.userData.noCast = true; gl.userData.noBake = true; tg.add(gl); panes.push(gl); };
  frame((SL[0] + mid) / 2, sz + 0.02, mid - SL[0] + 0.03); frame((SL[0] + mid) / 2 + 0.07, sz - 0.02, mid - SL[0] + 0.03);
  tg.add(box(SL[1] - SL[0], 0.012, T, M.steel, mid, 0, sz)); tg.add(box(0.035, fh, T, tr, SL[0] + 0.0175, 0.012, sz)); tg.add(box(0.035, fh, T, tr, SL[1] - 0.0175, 0.012, sz));
  tg.add(box(DOOR[1] - DOOR[0], 0.012, T, M.acacia, (DOOR[0] + DOOR[1]) / 2, 0, ZE + T / 2));
  // entry step and mat outside the door
  tg.add(box(1.5, 0.15, 0.7, M.concrete, (DOOR[0] + DOOR[1]) / 2, GY, ZE + T + 0.35)); tg.add(box(1.2, 0.3, 0.38, M.concrete, (DOOR[0] + DOOR[1]) / 2, GY, ZE + T + 0.19));
  { const m = new THREE.Mesh(boxGeo(0.7, 0.012, 0.42, { fit: true }), M.mat); m.position.set((DOOR[0] + DOOR[1]) / 2, 0.006, ZE - 0.3); tg.add(m); }
  { const P = (m, c2) => { tint(m.geometry, c2); return m; }, ux = (UTIL.x0 + UTIL.x1) / 2, uz = Z1 + 0.5;
    tg.add(P(box(0.36, 0.3, 0.3, M.paint, ux - 0.12, 0, uz + 0.1, { r: 0.006 }), '#b89468')); const b2 = P(box(0.3, 0.22, 0.26, M.paint, ux - 0.1, 0.3, uz + 0.08, { r: 0.006 }), '#c4a276'); b2.rotation.y = 0.3; tg.add(b2);
    tg.add(P(cyl(0.11, 0.1, 0.26, M.paint, ux + 0.2, 0, uz - 0.12, 14), '#d9d4c8')); const br = P(cyl(0.012, 0.012, 1.15, M.paint, ux + 0.24, 0, uz + 0.2, 6), '#8a6a4a'); br.rotation.z = -0.12; tg.add(br); }
  shade(tg); bake(tg);

  buildKitchen(arch); buildBath(arch);
  return { arch, floor, balFloor, panes };
}

function buildKitchen(arch) {
  const k = new THREE.Group(); arch.add(k);
  const fx = X1 - 0.3, front = X1 - 0.6, run0 = Z0 + 0.82, run1 = KIT.z1, top = 0.9;
  // fridge by the slider
  k.add(box(0.7, 1.74, 0.74, M.graphite, X1 - 0.37, 0.02, Z0 + 0.41, { r: 0.012 }));
  for (const [y, h] of [[0.04, 1.08], [1.14, 0.61]]) k.add(box(0.03, h, 0.72, M.steel, X1 - 0.735, y, Z0 + 0.41, { r: 0.008 }));
  for (const [y, h] of [[0.42, 0.6], [1.22, 0.34]]) k.add(box(0.03, h, 0.025, M.chrome, X1 - 0.775, y, Z0 + 0.72));
  for (const [dx, dz, c, ww, hh, dd, ry] of [[-0.3, 0.26, '#b9342a', 0.3, 0.07, 0.21, 0.2], [-0.5, 0.56, '#e7dcc0', 0.19, 0.25, 0.07, 0.5], [-0.24, 0.56, '#3f6d8c', 0.22, 0.12, 0.16, -0.2]]) { const b = box(ww, hh, dd, M.paint, X1 + dx, 1.762, Z0 + dz, { r: 0.006 }); tint(b.geometry, c); b.rotation.y = ry; k.add(b); }
  // lowers, toe kick and the counter (with a real hole for the sink)
  const segs = [['cab', 0.75], ['dw', 0.6], ['sink', 0.9], ['cab', 0.45], ['range', 0.76], ['cab', run1 - run0 - 3.46]];
  let z = run0; const sinkAt = run0 + 0.75 + 0.6, rangeAt = sinkAt + 0.9 + 0.45;
  k.add(box(0.56, 0.1, run1 - run0, M.dark, fx + 0.02, 0, (run0 + run1) / 2));
  for (const [t, wd] of segs) { const cz = z + wd / 2;
    if (t === 'range') { k.add(box(0.62, 0.8, wd - 0.01, M.black, fx - 0.01, 0.1, cz, { r: 0.008 })); k.add(box(0.03, 0.02, wd - 0.14, M.chrome, front - 0.05, 0.74, cz)); }
    else { k.add(box(0.6, 0.78, wd, t === 'dw' ? M.steel : M.shaker, fx, 0.1, cz)); if (t === 'dw') k.add(box(0.03, 0.02, wd - 0.12, M.chrome, front - 0.03, 0.8, cz)); else { const n = wd > 0.6 ? 2 : 1; for (let i = 0; i < n; i++) k.add(box(0.012, 0.14, 0.012, M.chrome, front - 0.02, 0.6, z + (i + 0.5) * wd / n + (n > 1 ? (i ? -1 : 1) * (wd / n / 2 - 0.05) : wd / 2 - 0.06))); } }
    z += wd; }
  const cw = 0.64, cx = X1 - cw / 2, th = 0.035, sw = 0.72, sd = 0.42, sc = sinkAt + 0.45;
  const ct = (z0, z1, x0 = X1 - cw, x1 = X1) => k.add(box(x1 - x0, th, z1 - z0, M.counter, (x0 + x1) / 2, top, (z0 + z1) / 2, { r: 0.006 }));
  ct(run0, sc - sw / 2); ct(sc + sw / 2, rangeAt); ct(rangeAt + 0.76, run1);
  ct(sc - sw / 2, sc + sw / 2, X1 - cw, X1 - cw + 0.09); ct(sc - sw / 2, sc + sw / 2, X1 - cw + 0.09 + sd, X1);
  // sink basin and faucet
  const bx = X1 - cw + 0.09 + sd / 2;
  k.add(box(sd, 0.012, sw, M.steel, bx, top - 0.2, sc)); for (const s of [-1, 1]) { k.add(box(0.008, 0.2, sw, M.steel, bx + s * sd / 2, top - 0.2, sc)); k.add(box(sd, 0.2, 0.008, M.steel, bx, top - 0.2, sc + s * sw / 2)); }
  k.add(cyl(0.022, 0.022, 0.004, M.dark, bx, top - 0.187, sc, 14));
  { const f = tube([[X1 - 0.07, top + th, sc], [X1 - 0.07, top + 0.36, sc], [X1 - 0.1, top + 0.45, sc], [X1 - 0.2, top + 0.46, sc], [X1 - 0.26, top + 0.39, sc], [X1 - 0.27, top + 0.3, sc]], 0.013, M.chrome, 28, 8); k.add(f); k.add(cyl(0.022, 0.026, 0.05, M.chrome, X1 - 0.07, top + th, sc, 14)); k.add(box(0.012, 0.012, 0.09, M.chrome, X1 - 0.07, top + th + 0.07, sc + 0.05)); }
  { const s = cyl(0.028, 0.032, 0.14, M.gloss, X1 - 0.08, top + th, sc + 0.3, 12); tint(s.geometry, '#e9eef0'); k.add(s); const p = cyl(0.008, 0.012, 0.04, M.dark, X1 - 0.08, top + th + 0.14, sc + 0.3, 8); k.add(p); }
  // range: black glass top with four rings and a back riser
  k.add(box(0.63, 0.03, 0.76, M.screen, X1 - 0.33, top + 0.006, rangeAt + 0.38, { r: 0.006 })); k.add(box(0.07, 0.13, 0.76, M.black, X1 - 0.04, top + 0.03, rangeAt + 0.38, { r: 0.01 }));
  for (const [dx, dz, rr] of [[-0.2, 0.2, 0.1], [-0.2, 0.56, 0.08], [-0.46, 0.2, 0.08], [-0.46, 0.56, 0.1]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(rr - 0.012, rr, 28), M.dark); ring.rotation.x = -PI / 2; ring.position.set(X1 + dx, top + 0.0375, rangeAt + dz); ring.userData.noCast = true; k.add(ring); }
  // things on the counter: coffee maker, kettle, cutting board, fruit, rice cooker, towels
  const y = top + th, P = (m, c) => { tint(m.geometry, c); return m; };
  { const g = new THREE.Group(); g.position.set(X1 - 0.24, y, run0 + 0.22); g.add(P(box(0.2, 0.34, 0.26, M.gloss, 0, 0, 0, { r: 0.02 }), '#f3f1ec')); g.add(P(box(0.21, 0.05, 0.27, M.gloss, -0.0, 0.29, 0, { r: 0.02 }), '#d9d6ce')); g.add(P(cyl(0.062, 0.062, 0.12, M.gloss, -0.13, 0.02, 0.02, 14), '#2a2422')); g.add(P(box(0.14, 0.02, 0.18, M.gloss, -0.13, 0, 0.02, { r: 0.006 }), '#f3f1ec')); k.add(g); }
  { const g = new THREE.Group(); g.position.set(X1 - 0.2, y, run0 + 0.58); g.add(lathe([[0.07, 0], [0.078, 0.01], [0.06, 0.17], [0.056, 0.19], [0.001, 0.2]], M.steel, 20)); g.add(tube([[0.06, 0.16, 0], [0.12, 0.15, 0], [0.12, 0.05, 0], [0.074, 0.03, 0]], 0.009, M.rubber, 10, 6)); g.add(cyl(0.012, 0.012, 0.03, M.rubber, 0, 0.19, 0, 8)); g.rotation.y = 0.6; k.add(g); }
  { const b = box(0.3, 0.02, 0.44, M.acacia, X1 - 0.3, y, rangeAt - 0.26, { r: 0.006, grain: 'z' }); b.rotation.y = 0.12; k.add(b); for (const [dx, dz, c] of [[0, 0, '#f1cf3a'], [0.07, 0.05, '#f1cf3a'], [-0.05, 0.08, '#e8853a']]) k.add(P(sph(0.034, M.paint, X1 - 0.3 + dx, y + 0.052, rangeAt - 0.3 + dz, 1, 0.95, 1.12, 12), c)); }
  { const g = new THREE.Group(); g.position.set(X1 - 0.3, y, run1 - 0.3); g.add(P(lathe([[0.1, 0], [0.12, 0.02], [0.125, 0.16], [0.11, 0.2], [0.03, 0.225], [0.001, 0.228]], M.gloss, 22), '#d7d9dc')); g.add(P(cyl(0.126, 0.126, 0.03, M.gloss, 0, 0.14, 0, 22), '#232326')); g.add(P(cyl(0.022, 0.022, 0.025, M.gloss, 0, 0.225, 0, 10), '#232326')); k.add(g); }
  { const t = cyl(0.055, 0.055, 0.25, M.paint, X1 - 0.12, y + 0.01, run1 - 0.75, 16); tint(t.geometry, '#f6f4ee'); k.add(t); k.add(cyl(0.012, 0.012, 0.3, M.acacia, X1 - 0.12, y, run1 - 0.75, 8)); k.add(cyl(0.07, 0.07, 0.012, M.acacia, X1 - 0.12, y, run1 - 0.75, 18)); }
  { const pan = lathe([[0.001, 0.006], [0.1, 0.006], [0.12, 0.045], [0.125, 0.045], [0.104, 0], [0.001, 0]], M.black, 22, X1 - 0.2, top + 0.038, rangeAt + 0.2); k.add(pan); const h = box(0.16, 0.012, 0.022, M.black, X1 - 0.37, top + 0.07, rangeAt + 0.2); h.rotation.y = 0.5; k.add(h); }
  shade(k); bake(k);
}

function buildBath(arch) {
  const b = new THREE.Group(); arch.add(b);
  const tx = X1 - 0.39, tz = ZE - 0.78, P = (m, c) => { tint(m.geometry, c); return m; };
  // tub: a real basin
  b.add(box(0.76, 0.1, 1.52, M.porcelain, tx, 0, tz)); for (const s of [-1, 1]) { b.add(box(0.07, 0.5, 1.52, M.porcelain, tx + s * 0.345, 0, tz, { r: 0.025 })); b.add(box(0.76, 0.5, 0.07, M.porcelain, tx, 0, tz + s * 0.725, { r: 0.025 })); }
  b.add(cyl(0.02, 0.02, 0.004, M.chrome, tx, 0.1, tz - 0.55, 12)); b.add(box(0.05, 0.05, 0.12, M.chrome, tx, 0.5, ZE - 0.07));
  // toilet
  { const g = new THREE.Group(); g.position.set(0.72, 0, ZE - 0.36); g.add(lathe([[0.1, 0], [0.12, 0.02], [0.11, 0.2], [0.17, 0.34], [0.19, 0.38], [0.19, 0.4], [0.14, 0.4], [0.12, 0.33], [0.001, 0.3]], M.porcelain, 22)); g.children[0].scale.set(1, 1, 1.28);
    g.add(box(0.4, 0.34, 0.17, M.porcelain, 0, 0.36, 0.27, { r: 0.03 })); g.add(box(0.42, 0.03, 0.19, M.porcelain, 0, 0.7, 0.27, { r: 0.012 })); g.add(cyl(0.2, 0.2, 0.022, M.porcelain, 0, 0.4, -0.02, 24)); g.children[3].scale.set(0.95, 1, 1.2); g.add(box(0.03, 0.012, 0.03, M.chrome, -0.15, 0.68, 0.18)); b.add(g); }
  // vanity
  { const vx = 0.0, vz = ZE - 0.27; b.add(box(0.7, 0.8, 0.5, M.shaker, vx, 0, vz)); b.add(box(0.74, 0.035, 0.54, M.counter, vx, 0.8, vz, { r: 0.006 })); b.add(lathe([[0.001, 0.006], [0.13, 0.008], [0.16, 0.05], [0.165, 0.05], [0.14, 0], [0.001, 0]], M.porcelain, 22, vx, 0.838, vz - 0.02));
    b.add(tube([[vx, 0.835, vz + 0.17], [vx, 0.98, vz + 0.17], [vx, 1.0, vz + 0.1], [vx, 0.95, vz + 0.06]], 0.011, M.chrome, 14, 6)); b.add(P(cyl(0.025, 0.028, 0.12, M.gloss, vx + 0.26, 0.835, vz + 0.12, 10), '#2f5d50')); for (const i of [0, 1]) b.add(box(0.012, 0.12, 0.012, M.chrome, vx - 0.1 + i * 0.2, 0.55, vz - 0.26)); }
  // bath mat, towel, paper, bin
  { const m = box(0.75, 0.016, 0.5, M.linen, 1.1, 0, ZE - 1.25, { r: 0.007 }); m.material = M.duvet; b.add(m); }
  b.add(P(cyl(0.11, 0.09, 0.24, M.paint, 0.42, 0, ZE - 0.16, 14), '#d9d4c8')); b.add(P(cyl(0.05, 0.05, 0.1, M.paint, 1.08, 0.62, ZE - 0.1, 12), '#f8f6f0'));
  { const t = box(0.34, 0.5, 0.05, M.linen, X1 - 0.83, 0.02, ZE - 1.45, { r: 0.02 }); t.material = M.throw; b.add(t); }
  shade(b); bake(b);
}
