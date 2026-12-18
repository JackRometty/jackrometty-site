// Jack, seated at the desk: a small smooth figure built from capsules, with joints to animate.
// Local frame: he faces +Z, the floor is y = 0, his hips sit over the origin.
import * as THREE from 'three';
import { M } from './materials.js';

const PI = Math.PI;
const cap = (r, len, mat, seg = 14) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const ball = (r, mat, sx = 1, sy = 1, sz = 1, seg = 20) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)), mat); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const pivot = (x, y, z) => at(new THREE.Group(), x, y, z);

export function buildJack({ seat = 0.49 } = {}) {
  const g = new THREE.Group(), hip = seat + 0.075;
  // legs: shorts over the thighs, bare shins, socks. They stay put while the torso moves.
  g.add(at(ball(0.16, M.shorts, 1.08, 0.66, 0.9), 0, hip, 0.0));
  for (const s of [-1, 1]) {
    const th = cap(0.074, 0.25, M.shorts); th.rotation.x = PI / 2; g.add(at(th, s * 0.092, hip - 0.005, 0.17));
    g.add(at(ball(0.062, M.skin), s * 0.097, hip - 0.012, 0.365));
    const sh = cap(0.05, 0.3, M.skin); sh.rotation.x = 0.1; g.add(at(sh, s * 0.1, hip - 0.215, 0.385));
    const ft = cap(0.043, 0.11, M.sock, 12); ft.rotation.x = PI / 2; ft.scale.set(1.05, 1, 0.82); g.add(at(ft, s * 0.102, 0.04, 0.45));
    g.add(at(cap(0.047, 0.05, M.sock, 12), s * 0.1, 0.105, 0.403));
  }
  // torso: leans and turns from the hips, and carries the arms and head
  const torso = pivot(0, hip, 0.0); g.add(torso);
  const body = cap(0.136, 0.225, M.tee, 20); body.scale.set(1.24, 1, 0.84); torso.add(at(body, 0, 0.235, 0));
  { const yoke = cap(0.074, 0.21, M.tee, 16); yoke.rotation.z = PI / 2; yoke.scale.set(1, 1, 0.95); torso.add(at(yoke, 0, 0.418, 0)); } // the shoulder line, so the arms grow out of the shirt
  torso.add(at(cap(0.046, 0.03, M.skin, 12), 0, 0.495, 0.004));
  const head = pivot(0, 0.532, 0.006); head.scale.setScalar(1.1); torso.add(head);
  head.add(at(ball(0.118, M.skin, 0.96, 1.04, 1.0, 28), 0, 0.105, 0));
  { // hair: a cap tipped back off the forehead, a little volume up top, and a soft fringe
    const hg = new THREE.SphereGeometry(0.127, 28, 18, 0, PI * 2, 0, 1.92), hair = new THREE.Mesh(hg, M.hair); hair.castShadow = hair.receiveShadow = true;
    hair.scale.set(0.98, 1.06, 1.03); hair.rotation.x = -0.52; head.add(at(hair, 0, 0.108, -0.004));
    const fr = ball(0.06, M.hair, 1.5, 0.5, 0.9, 16); fr.rotation.x = 0.5; head.add(at(fr, 0.012, 0.2, 0.062));
  }
  for (const s of [-1, 1]) { head.add(at(ball(0.023, M.skin, 0.6, 1, 0.8, 10), s * 0.113, 0.098, 0.0)); head.add(at(ball(0.0125, M.eye, 1, 1.25, 0.6, 10), s * 0.043, 0.112, 0.108)); }
  head.add(at(ball(0.016, M.skin, 0.9, 0.9, 1, 10), 0, 0.088, 0.117));
  // arms: shoulder -> elbow -> hand. Index 0 is his left (+x), 1 is his right (-x).
  const ua = [], el = [], hand = [];
  for (const s of [1, -1]) {
    const sh = pivot(s * 0.178, 0.418, 0.0); torso.add(sh);
    sh.add(ball(0.064, M.tee, 1, 1, 1, 16));
    sh.add(at(cap(0.057, 0.09, M.tee), 0, -0.075, 0));
    sh.add(at(cap(0.045, 0.1, M.skin), 0, -0.185, 0));
    const e = pivot(0, -0.255, 0); sh.add(e);
    e.add(ball(0.046, M.skin, 1, 1, 1, 12));
    e.add(at(cap(0.04, 0.15, M.skin), 0, -0.115, 0));
    const h = at(ball(0.047, M.skin, 0.82, 1.05, 1.0, 14), 0, -0.255, 0.004); e.add(h);
    ua.push(sh); el.push(e); hand.push(h);
  }
  return { g, torso, head, ua, el, hand };
}
