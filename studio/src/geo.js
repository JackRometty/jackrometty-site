// Geometry helpers. Everything is in meters; meshes are placed with y at their base.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let uvSeed = 1;
const uvRand = () => { uvSeed = (uvSeed * 16807) % 2147483647; return (uvSeed / 2147483647) * 3; };

// UVs in meters, so every texture tiles at real scale. `grain` is the axis the texture's U runs along.
export function worldUV(geo, grain = 'x', off) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  const ou = off ? off[0] : uvRand(), ov = off ? off[1] : uvRand();
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v;
    if (ny >= nx && ny >= nz) { if (grain === 'z') { u = z; v = x; } else { u = x; v = z; } }
    else if (nx >= nz) { if (grain === 'y') { u = y; v = z; } else { u = z; v = y; } }
    else { if (grain === 'y') { u = y; v = x; } else { u = x; v = y; } }
    uv[i * 2] = u + ou; uv[i * 2 + 1] = v + ov;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// o: { r: bevel radius, seg: bevel segments, grain: 'x'|'y'|'z', uv: [u,v] offset, fit: true keeps 0..1 UVs }
export function boxGeo(w, h, d, o = {}) {
  const r = o.r ? Math.min(o.r, w / 2.02, h / 2.02, d / 2.02) : 0;
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 2, r) : new THREE.BoxGeometry(w, h, d);
  if (!o.fit) worldUV(geo, o.grain || (w >= h && w >= d ? 'x' : (h >= d ? 'y' : 'z')), o.uv);
  return geo;
}
export function box(w, h, d, m, x = 0, y = 0, z = 0, o) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d, typeof o === 'number' ? { r: o } : o), m);
  mesh.position.set(x, y + h / 2, z); return mesh;
}
export function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20, o = {}) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open);
  const uv = geo.attributes.uv, c = 2 * Math.PI * Math.max(rt, rb), ou = uvRand(), ov = uvRand();
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * h + ou, u * c + ov); }
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y + h / 2, z); return mesh;
}
export function sph(r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 18) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), m);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); return mesh;
}
// a lathe from [radius, height] pairs; UVs scaled to meters
export function lathe(profile, m, seg = 24, x = 0, y = 0, z = 0) {
  const pts = profile.map(([r, yy]) => new THREE.Vector2(Math.max(r, 0.0001), yy));
  const geo = new THREE.LatheGeometry(pts, seg);
  let len = 0, rmax = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]); for (const p of pts) rmax = Math.max(rmax, p.x);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * rmax, uv.getY(i) * len);
  geo.computeVertexNormals();
  { // make sure the surface faces outward along the way the profile is drawn
    const P = geo.attributes.position, N = geo.attributes.normal; let dot = 0;
    for (let i = 0; i < Math.min(P.count, pts.length); i++) { const dy = (pts[Math.min(i + 1, pts.length - 1)].y - pts[Math.max(i - 1, 0)].y), dx = (pts[Math.min(i + 1, pts.length - 1)].x - pts[Math.max(i - 1, 0)].x); const ex = dy, ey = -dx; dot += N.getX(i) * 0 + (N.getZ(i) * 0); const rx = P.getX(i), rz = P.getZ(i), rl = Math.hypot(rx, rz) || 1; dot += (N.getX(i) * rx / rl + N.getZ(i) * rz / rl) * ex + N.getY(i) * ey; }
    if (dot < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } geo.index.needsUpdate = true; geo.computeVertexNormals(); }
  }
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); return mesh;
}
// a tube through points [[x,y,z],...]
export function tube(points, radius, m, seg = 24, rseg = 8, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.5);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, rseg, closed), m);
}
export function plane(w, d, m, x = 0, y = 0, z = 0) { // flat on the floor
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); return mesh;
}
export function shade(g, cast = true, recv = true) { g.traverse(o => { if (o.isMesh) { o.castShadow = cast && !o.userData.noCast; o.receiveShadow = recv; } }); return g; }

// Merge every static mesh under `root` into one mesh per material. Keeps draw calls low.
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4();
export function bake(root) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const buckets = new Map(), gone = [];
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.userData.noBake || Array.isArray(o.material)) return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.noBake) return;
    if (!o.visible) return;
    let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(_m.multiplyMatrices(_inv, o.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (o.material.vertexColors && !g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    if (!o.material.vertexColors && g.attributes.color) g.deleteAttribute('color');
    const key = o.material.uuid + (o.castShadow ? 'c' : '-') + (o.receiveShadow ? 'r' : '-') + (o.renderOrder || 0);
    if (!buckets.has(key)) buckets.set(key, { m: o.material, cast: o.castShadow, recv: o.receiveShadow, ro: o.renderOrder, gs: [] });
    buckets.get(key).gs.push(g); gone.push(o);
  });
  for (const o of gone) { o.parent.remove(o); o.geometry.dispose(); }
  for (const b of buckets.values()) {
    const g = mergeGeometries(b.gs, false); b.gs.forEach(x => x.dispose());
    const mesh = new THREE.Mesh(g, b.m); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.renderOrder = b.ro || 0; root.add(mesh);
  }
  return root;
}
export const V3 = THREE.Vector3;
