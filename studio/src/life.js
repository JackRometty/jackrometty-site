// Who lives here: Jack at the desk, Apollo doing dog things, and the ball you can throw for him.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildJack } from './jack.js';
import { mergeVertices, deinterleaveGeometry } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from './materials.js';
import { lerp, smooth } from './rng.js';
import { LAYER } from './stage.js';
import { X0, X1, Z0, Z1, HX, ZE, BAL, SL, T, PI, ASSET, RED } from './config.js';

const V3 = THREE.Vector3, rnd = Math.random, pick = a => a[rnd() * a.length | 0];
// the models are flat-shaded low poly; welding the vertices and recomputing normals gives them soft, rounded shading
function soften(o) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); try { let g = o.geometry.clone(); deinterleaveGeometry(g); g.deleteAttribute('normal'); if (g.attributes.uv) g.deleteAttribute('uv'); for (const k of Object.keys(g.attributes)) if (!['position', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); o.geometry = g; } catch (e) { /* keep the original */ } }
const wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

export function createLife({ scene, cam, room, hero, canvas, reduced }) {
  const S = room.spots, bub = document.getElementById('studio-bub');
  const FX = new THREE.Group(); scene.add(FX);

  /* ---------- where Apollo can walk ---------- */
  const mid = (SL[0] + SL[1]) / 2;
  function blockedAt(x, z, r = 0.17, ign = null) {
    const inRoom = x > X0 + r && x < X1 - r && z > Z0 + r && z < Z1 - r;
    const inHall = x > X0 + r && x < HX - r && z > Z1 - r - 0.02 && z < ZE - r;
    const inBal = x > X0 + r && x < X1 - r && z > BAL.z0 + r && z < Z0 - T - r;
    const inDoor = x > mid + r * 0.7 && x < SL[1] - r * 0.7 && z > Z0 - T - r - 0.03 && z < Z0 + r + 0.03;
    if (!(inRoom || inHall || inBal || inDoor)) return true;
    for (const b of room.blockers) { if (b.id === ign) continue; if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; }
    return false;
  }
  const GS = 0.1, GX0 = X0, GZ0 = BAL.z0, NX = Math.ceil((X1 - X0) / GS), NZ = Math.ceil((ZE - BAL.z0) / GS), grids = new Map();
  const cxOf = i => GX0 + (i + 0.5) * GS, czOf = j => GZ0 + (j + 0.5) * GS;
  function gridFor(ign) { const k = ign || '-'; if (grids.has(k)) return grids.get(k); const blk = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) blk[j * NX + i] = blockedAt(cxOf(i), czOf(j), 0.17, ign) ? 1 : 0; grids.set(k, blk); return blk; }
  function astar(sx, sz, tx, tz, ign) {
    const blk = gridFor(ign);
    const cell = (x, z) => { const i = Math.max(0, Math.min(NX - 1, Math.floor((x - GX0) / GS))), j = Math.max(0, Math.min(NZ - 1, Math.floor((z - GZ0) / GS))); return j * NX + i; };
    const near = k => { if (!blk[k]) return k; const i0 = k % NX, j0 = k / NX | 0; let best = -1, bd = 1e9; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i; if (blk[q]) continue; const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; best = q; } } return best; };
    const s0 = near(cell(sx, sz)), t0 = near(cell(tx, tz)); if (s0 < 0 || t0 < 0) return null;
    const g = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ), open = [s0]; g[s0] = 0;
    const h = k => { const dx = Math.abs(k % NX - t0 % NX), dz = Math.abs((k / NX | 0) - (t0 / NX | 0)); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    while (open.length) {
      let bi = 0; for (let n = 1; n < open.length; n++) if (g[open[n]] + h(open[n]) < g[open[bi]] + h(open[bi])) bi = n;
      const k = open[bi]; open.splice(bi, 1); if (k === t0) break; if (done[k]) continue; done[k] = 1;
      const i = k % NX, j = k / NX | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue; const q = nj * NX + ni; if (blk[q] || done[q]) continue;
        if (di && dj && (blk[j * NX + ni] || blk[nj * NX + i])) continue; const c = g[k] + (di && dj ? 1.414 : 1); if (c < g[q]) { g[q] = c; from[q] = k; open.push(q); }
      }
    }
    if (from[t0] < 0 && t0 !== s0) return null;
    const pts = []; for (let k = t0; k >= 0 && k !== s0; k = from[k]) pts.unshift([cxOf(k % NX), czOf(k / NX | 0)]);
    const los = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.05); for (let m = 1; m < n; m++) { const f = m / n; if (blk[cell(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)]) return false; } return true; };
    const out = []; let a = [sx, sz], k = 0; while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (los(a, pts[m])) { far = m; break; } out.push(pts[far]); a = pts[far]; k = far + 1; }
    if (out.length && !blk[cell(tx, tz)]) out[out.length - 1] = [tx, tz];
    return out;
  }

  /* ---------- little effects: speech bubble, hearts, the tap ring ---------- */
  let bubT = 0;
  function say(t, d = 2.2) { if (!bub) return; bub.textContent = t; bub.hidden = false; bubT = d; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
  const heartShape = new THREE.Shape(); heartShape.moveTo(0, -0.6); heartShape.bezierCurveTo(-1.3, 0.3, -0.6, 1.3, 0, 0.55); heartShape.bezierCurveTo(0.6, 1.3, 1.3, 0.3, 0, -0.6);
  const heartG = new THREE.ShapeGeometry(heartShape), heartM = new THREE.MeshBasicMaterial({ color: '#e2524a', side: THREE.DoubleSide, toneMapped: false }), parts = [];
  function hearts(x, y, z) { for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(heartG, heartM); m.position.set(x + (rnd() - 0.5) * 0.3, y + 0.55 + rnd() * 0.2, z + (rnd() - 0.5) * 0.3); m.scale.setScalar(0.05); m.layers.set(LAYER.DOUBLE); FX.add(m); parts.push({ m, vx: (rnd() - 0.5) * 0.2, vy: 0.42 + rnd() * 0.25, vz: (rnd() - 0.5) * 0.2, life: 1.8 + i * 0.12, t: i * 0.12 }); } }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 40), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); ring.rotation.x = -PI / 2; ring.visible = false; ring.layers.set(LAYER.NODEPTH); FX.add(ring); let ringT = 0;
  function ping(x, y, z) { ring.position.set(x, y + 0.014, z); ringT = 0.7; ring.visible = true; }
  const TQ = [], later = (t, f) => TQ.push({ t, f });

  /* ---------- Apollo ---------- */
  const dog = { g: new THREE.Group(), x: S.cot.x, z: S.cot.z, y: S.cot.y, r: -0.2, hop: 0, rig: null, ready: false };
  dog.g.position.set(dog.x, dog.y, dog.z); scene.add(dog.g);
  const B = { mode: 'rest', t: 3.5, q: [], goal: 'cot', run: false, lie: true, ign: null, ang: 0, zc: null, rad: 0.7, stuck: 0, line: null, sp: 0, busy: false };
  const cotBox = room.blockers.find(b => b.id === 'cot');
  const onCot = () => cotBox && dog.x > cotBox.x0 + 0.08 && dog.x < cotBox.x1 - 0.08 && dog.z > cotBox.z0 + 0.08 && dog.z < cotBox.z1 - 0.08;
  function goTo(x, z, goal, run, ign) { B.ign = ign || (goal === 'cot' ? 'cot' : null); const p = astar(dog.x, dog.z, x, z, B.ign); B.q = p && p.length ? p : [[x, z]]; B.goal = goal; B.mode = 'walk'; B.run = run ?? rnd() < 0.25; B.stuck = 0; }
  const ZOOM = { x: 0.2, z: 2.25, r: 0.72 };
  function pickPlan() {
    const r = rnd();
    if (r < 0.26) return goTo(S.cot.x, S.cot.z, 'cot');
    if (r < 0.38) return goTo(S.bowls.x, S.bowls.z, 'bowls');
    if (r < 0.47) return goTo(S.snuffle.x, S.snuffle.z, 'sniff');
    if (r < 0.55 && !reduced) { B.zc = ZOOM; B.rad = ZOOM.r; return goTo(ZOOM.x, ZOOM.z + ZOOM.r, 'zoom', true); }
    if (r < 0.64) { B.line = pick(['Beach?', 'The beach is RIGHT there.', 'Seagull!', 'Ocean.']); return goTo(S.balcony.x, S.balcony.z, 'look'); }
    if (r < 0.71) return goTo(S.pet.x, S.pet.z, 'pet', false, 'chair');
    if (r < 0.77) return goTo(-1.25, 0.37, 'tv');
    if (r < 0.83) return goTo(S.door.x, S.door.z, 'door');
    const p = pick(S.sniff); if (!blockedAt(p.x, p.z, 0.2)) return goTo(p.x, p.z, 'wander');
    B.mode = 'rest'; B.t = 1.5;
  }
  let petT = 0;
  function arrive() {
    const g = B.goal;
    if (g === 'ball') {
      if (ball.st === 'fly' || ball.st === 'bounce') { B.mode = 'rest'; B.lie = false; B.t = 99; later(0.3, () => { B.goal = 'ball'; arrive(); }); return; }
      ball.st = 'carry'; B.mode = 'rest'; B.lie = false; B.t = 99; later(0.35, () => goTo(S.pet.x, S.pet.z, 'bring', true, 'chair')); return;
    }
    if (g === 'bring') { face(S.chair); ball.st = 'held'; B.mode = 'rest'; B.lie = false; B.t = 3.6; B.goal = 'pet'; petT = 3.6; hearts(dog.x, dog.y, dog.z); say(pick(['Again!', 'Got it.', 'Again? Again.', 'Mine. Okay, yours.']), 2.2); later(3.6, () => { if (ball.st === 'held') { ball.st = 'none'; ball.m.visible = false; } }); return; }
    if (g === 'pet') { face(S.chair); B.mode = 'rest'; B.lie = false; B.t = 3.6; petT = 3.6; say(pick(['Hi Dad!', 'Dad!', 'Pets please.', 'I missed you.']), 2.4); hearts(dog.x, dog.y, dog.z); return; }
    if (g === 'zoom') { B.mode = 'zoom'; B.t = 4.2; B.ang = 0; return; }
    if (g === 'cot') { B.mode = 'rest'; B.lie = true; B.t = 7 + rnd() * 8; if (rnd() < 0.35) say(pick(['Nap time.', 'Warm spot.', 'Five minutes.'])); return; }
    if (g === 'bowls') { dog.tr = PI * 0; faceP(S.bowls.x, Z1); B.mode = 'eat'; B.t = 2.7; return; }
    if (g === 'sniff') { B.mode = 'eat'; B.t = 3; return; }
    if (g === 'tv') { faceP(X0, 0.37); B.mode = 'rest'; B.lie = false; B.t = 5; say(pick(['Is this the one with the dogs?', 'Good show.', 'Squirrel on TV?']), 2.6); return; }
    if (g === 'look') { faceP(dog.x, BAL.z0 - 5); B.mode = 'rest'; B.lie = false; B.t = 5; say(B.line || 'Beach.', 2.6); return; }
    if (g === 'door') { faceP(S.door.x, ZE + 1); B.mode = 'rest'; B.lie = false; B.t = 3.5; if (rnd() < 0.6) say(pick(['Walk?', 'Mail?', 'Somebody there?']), 2.2); return; }
    if (g === 'spot') { B.mode = 'rest'; B.lie = rnd() < 0.4; B.t = 3.5; return; }
    B.mode = 'rest'; B.lie = rnd() < 0.5; B.t = 1.5 + rnd() * 3.5;
  }
  const faceP = (x, z) => { dog.tr = Math.atan2(x - dog.x, z - dog.z); };
  const face = p => faceP(p.x, p.z);
  dog.tr = dog.r;
  function dogTick(dt, t) {
    let moving = 0;
    if (B.mode === 'rest' || B.mode === 'eat') { B.t -= dt; if (B.t <= 0 && !B.hold) pickPlan(); }
    else if (B.mode === 'walk') {
      const [tx, tz] = B.q[0], dx = tx - dog.x, dz = tz - dog.z, d = Math.hypot(dx, dz);
      if (d < 0.08) { B.q.shift(); if (!B.q.length) arrive(); }
      else {
        const sp = B.run ? 2.1 : 0.9, st = Math.min(d, sp * dt), nx = dog.x + dx / d * st, nz = dog.z + dz / d * st, ign = B.ign;
        if (blockedAt(nx, nz, 0.15, ign) && !blockedAt(dog.x, dog.z, 0.15, ign)) {
          if (!blockedAt(nx, dog.z, 0.15, ign)) { dog.x = nx; moving = sp; } else if (!blockedAt(dog.x, nz, 0.15, ign)) { dog.z = nz; moving = sp; }
          else { B.stuck += dt; if (B.stuck > 0.35) { const p = astar(dog.x, dog.z, B.q[B.q.length - 1][0], B.q[B.q.length - 1][1], ign); if (p && p.length && B.stuck < 1.5) B.q = p; else arrive(); } }
        } else { dog.x = nx; dog.z = nz; moving = sp; B.stuck = 0; }
        dog.tr = Math.atan2(dx, dz);
      }
    } else if (B.mode === 'zoom') {
      const sp = 2.5; B.ang += dt * sp / B.rad; dog.x = B.zc.x + Math.sin(B.ang) * B.rad; dog.z = B.zc.z + Math.cos(B.ang) * B.rad; dog.tr = B.ang + PI / 2; moving = sp; B.t -= dt;
      if (B.t <= 0) { B.mode = 'rest'; B.lie = true; B.t = 4; B.goal = 'flop'; say(pick(['Zoomies.', 'Phew.', 'Okay. Done.']), 2); }
    }
    dog.r += wrap(dog.tr - dog.r) * Math.min(1, dt * (moving ? 12 : 7));
    if (dog.hop > 0) dog.hop = Math.max(0, dog.hop - dt * 2.6);
    const base = onCot() ? S.cot.y : 0; dog.y += (base - dog.y) * Math.min(1, dt * 10);
    dog.g.position.set(dog.x, dog.y + (dog.hop > 0 ? Math.sin(dog.hop * PI) * 0.2 : 0), dog.z); dog.g.rotation.y = dog.r;
    B.moving = moving;
    rigDog(dt, t);
  }
  function dogPlay(n, f = 0.3) { const r = dog.rig; if (r.cur === n) return; const a = r.A[n]; if (!a) return; a.reset().fadeIn(f).play(); if (r.cur) r.A[r.cur].fadeOut(f); r.cur = n; r.fade = f; }
  const keep = b => { b.userData.p0 = b.position.clone(); b.userData.q0 = b.quaternion.clone(); return b; };
  const reset = bs => { for (const b of bs) { b.position.copy(b.userData.p0); b.quaternion.copy(b.userData.q0); } };
  function rigDog(dt, t) {
    const r = dog.rig; if (!r) return;
    const v = Math.hypot(dog.x - r.lx, dog.z - r.lz) / Math.max(dt, 1e-3); r.lx = dog.x; r.lz = dog.z; r.sp += (v - r.sp) * Math.min(1, dt * 10);
    const lying = B.mode === 'rest' && B.lie && r.sp < 0.15;
    const n = r.sp > 1.3 ? 'Gallop' : r.sp > 0.12 ? 'Walk' : B.mode === 'eat' ? 'Eating' : lying ? (B.t > 4 ? 'Idle_2_HeadLow' : 'Idle') : petT > 0 ? 'Idle_2' : 'Idle';
    dogPlay(n); r.A.Walk.timeScale = Math.min(1.6, Math.max(0.7, r.sp / 0.8)); r.A.Gallop.timeScale = Math.min(1.25, Math.max(0.8, r.sp / 2.1));
    reset(r.all); r.mx.update(dt); if (r.fade > 0) r.fade -= dt;
    r.lying = lying ? 1 : 0; r.lie += (r.lying - r.lie) * Math.min(1, dt * 4); const l = r.lie;
    if (l > 0.001) { r.body.position.y -= 0.85 * l; for (const b of r.fore) b.rotation.x += 1.2 * l; for (const b of r.foreU) b.rotation.x -= 0.6 * l; for (const b of r.hind) b.rotation.x -= 1.5 * l; for (const b of r.hindU) b.rotation.x += 1.5 * l; }
    // a happy tail
    const wag = petT > 0 || B.goal === 'ball' || B.goal === 'bring' ? 1 : lying ? 0.06 : 0.3;
    for (let i = 0; i < r.tail.length; i++) r.tail[i].rotation.z += Math.sin(t * (wag > 0.5 ? 17 : 6) - i * 0.5) * 0.32 * wag;
  }
  function setupDog(gl) {
    const m = gl.scene; m.scale.setScalar(0.19);
    const cols = { Main: '#211c19', Main_Light: '#a9683a', Black: '#0d0c0b', Eyes_Black: '#050505', Eyes_White: '#e9e4da', Eyes_Pupil: '#050505' };
    m.traverse(o => { if (!o.isMesh) return; soften(o); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; const n = o.material.name; o.material = new THREE.MeshStandardMaterial({ color: cols[n] || o.material.color, roughness: n === 'Main' ? 0.62 : 0.8 }); o.material.name = n; });
    dog.g.add(m);
    const mx = new THREE.AnimationMixer(m), A = {}; for (const c of gl.animations) A[c.name] = mx.clipAction(c);
    const Bn = n => keep(m.getObjectByName(n));
    const r = { m, mx, A, cur: null, lie: 1, lying: 1, fade: 0, sp: 0, lx: dog.x, lz: dog.z, body: Bn('Body'), fore: ['BackShoulderL', 'BackShoulderR'].map(Bn), foreU: ['BackUpperLegL', 'BackUpperLegR'].map(Bn), hind: ['FrontShoulderL', 'FrontShoulderR'].map(Bn), hindU: ['FrontUpperLegL', 'FrontUpperLegR'].map(Bn), head: m.getObjectByName('Head'), tail: ['Tail1', 'Tail2', 'Tail3'].map(n => m.getObjectByName(n)).filter(Boolean).map(keep) };
    r.all = [r.body, ...r.fore, ...r.foreU, ...r.hind, ...r.hindU, ...r.tail];
    dog.rig = r; dogPlay('Idle', 0);
  }

  /* ---------- Jack, working ---------- */
  const JT = { z: 0.05, ua: -0.74, el: -1.08, tor: 0.09 };
  const jack = { g: new THREE.Group(), rig: buildJack() };
  jack.g.position.set(S.chair.x, 0, S.chair.z); jack.g.rotation.y = PI; jack.rig.g.position.z = JT.z; jack.g.add(jack.rig.g); scene.add(jack.g);
  let think = 0, thinkT = 8 + rnd() * 10;
  function rigJack(dt, t) {
    const r = jack.rig, k = reduced ? 0 : 1;
    thinkT -= dt; if (thinkT < 0) { think = 3.2; thinkT = 14 + rnd() * 16; } if (think > 0) think -= dt;
    const th = think > 0 ? smooth(0, 0.5, Math.min(think, 3.2 - think)) * k : 0; // leans back, hand to chin, for a moment
    const pe = petT > 0 ? smooth(0, 0.4, Math.min(petT, 3.6 - petT)) : 0, ty = (1 - pe) * (1 - th);
    r.torso.rotation.x = JT.tor * ty + 0.2 * pe - 0.1 * th + Math.sin(t * 1.3) * 0.006 * k;
    r.torso.rotation.y = -0.6 * pe; r.torso.rotation.z = 0.16 * pe;
    r.head.rotation.x = (0.1 + Math.sin(t * 0.4) * 0.04 * k) * ty + 0.34 * pe - 0.2 * th;
    r.head.rotation.y = Math.sin(t * 0.23) * 0.1 * k * ty - 0.5 * pe + 0.22 * th; r.head.rotation.z = 0.1 * th;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, tap = Math.sin(t * (i ? 11 : 13) + i) * 0.05 * k * ty;
      let ux = JT.ua, uz = s * 0.05, ex = JT.el + tap, ez = -s * 0.1;
      if (i === 1) { // his right arm thinks and pets
        ux = lerp(ux, -0.62, th); uz = lerp(uz, 0.22, th); ex = lerp(ex, -2.25, th); ez = lerp(ez, 0.35, th);
        ux = lerp(ux, -0.1, pe); uz = lerp(uz, -0.95, pe); ex = lerp(ex, -0.3 + Math.sin(t * 6) * 0.22, pe); ez = lerp(ez, 0, pe);
      } else { ux = lerp(ux, -0.5, th * 0.6); ex = lerp(ex, -0.95, th * 0.6); }
      r.ua[i].rotation.set(ux, 0, uz); r.el[i].rotation.set(ex, 0, ez);
    }
  }
  const tv3 = new V3(), fw = new V3();
  function handPos(o) { return jack.rig.hand[1].getWorldPosition(o); }

  /* ---------- the ball ---------- */
  const ball = { m: new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), M.ball), st: 'none', t: 0, p0: new V3(), p1: new V3(), dur: 1, wait: 0, tries: 0, y0: 0 };
  ball.m.castShadow = true; ball.m.visible = false; scene.add(ball.m);
  function freeSpot(x, z) { if (!blockedAt(x, z, 0.24)) return [x, z]; for (let rr = 0.15; rr < 1.8; rr += 0.15) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a / 12 * PI * 2) * rr, pz = z + Math.sin(a / 12 * PI * 2) * rr; if (!blockedAt(px, pz, 0.24)) return [px, pz]; } return null; }
  function toss(x, z) {
    if (ball.st !== 'none' && ball.st !== 'held') return false;
    const f = freeSpot(x, z); if (!f) return false; [x, z] = f;
    const gy = z < Z0 - T ? -0.02 : 0;
    handPos(ball.p0); ball.p1.set(x, gy + 0.045, z); ball.y0 = gy + 0.045; ball.t = 0; ball.dur = 0.45 + ball.p0.distanceTo(ball.p1) * 0.1; ball.st = 'fly'; ball.tries = 0; ball.m.visible = true;
    ping(x, gy, z); B.hold = false;
    later(0.25, () => goTo(x, z, 'ball', true)); return true;
  }
  function ballTick(dt) {
    if (ringT > 0) { ringT -= dt; const f = 1 - ringT / 0.7; ring.scale.setScalar(1 + f * 2.2); ring.material.opacity = 0.85 * (1 - f); if (ringT <= 0) ring.visible = false; }
    for (let i = TQ.length - 1; i >= 0; i--) { if ((TQ[i].t -= dt) <= 0) { const f = TQ[i].f; TQ.splice(i, 1); f(); } }
    const b = ball;
    if (b.st === 'fly') { b.t += dt / b.dur; const f = Math.min(1, b.t), h = Math.max(0.5, b.p0.distanceTo(b.p1) * 0.25); b.m.position.lerpVectors(b.p0, b.p1, f); b.m.position.y += Math.sin(f * PI) * h; b.m.rotation.x += dt * 9; if (f >= 1) { b.st = 'bounce'; b.t = 0; } }
    else if (b.st === 'bounce') { b.t += dt * 2.6; const f = Math.min(1, b.t); b.m.position.y = b.y0 + Math.abs(Math.sin(f * PI * 2)) * 0.16 * (1 - f); if (f >= 1) b.st = 'ground'; }
    else if (b.st === 'carry') { const r = dog.rig; if (r) { r.head.getWorldPosition(tv3); fw.set(Math.sin(dog.r), 0, Math.cos(dog.r)); b.m.position.copy(tv3).addScaledVector(fw, 0.07); b.m.position.y -= 0.07; } }
    else if (b.st === 'held') handPos(b.m.position);
    if (b.st === 'ground' && B.mode !== 'walk') { b.wait += dt; if (b.wait > 0.8) { b.wait = 0; if (Math.hypot(dog.x - b.m.position.x, dog.z - b.m.position.z) < 0.45) { B.goal = 'ball'; arrive(); } else if (++b.tries < 4) goTo(b.m.position.x, b.m.position.z, 'ball', true); else { b.st = 'none'; b.m.visible = false; } } }
    else if (b.st === 'carry' && B.mode !== 'walk') { b.wait += dt; if (b.wait > 1.2) { b.wait = 0; goTo(S.pet.x, S.pet.z, 'bring', true, 'chair'); } }
    else b.wait = 0;
  }

  /* ---------- taps ---------- */
  const ray = new THREE.Raycaster(); ray.layers.enable(LAYER.DOUBLE);
  // what: 'dog' | 'jack' | 'floor' (with a point)
  function tap(ndc, floors) {
    ray.setFromCamera(ndc, cam);
    const hd = dog.rig ? ray.intersectObject(dog.g, true)[0] : null, hj = ray.intersectObject(jack.g, true)[0];
    const best = [hd && ['dog', hd], hj && ['jack', hj]].filter(Boolean).sort((a, b) => a[1].distance - b[1].distance)[0];
    if (best && best[0] === 'dog') { dog.hop = 1; say(pick(['Boop.', 'Hi!', 'Ball?', 'Woof.'])); return 'dog'; }
    if (best && best[0] === 'jack') { if (ball.st === 'none' || ball.st === 'held') { B.hold = false; goTo(S.pet.x, S.pet.z, 'pet', true, 'chair'); } return 'jack'; }
    if (ball.st !== 'none' && ball.st !== 'held') return null;
    const hf = ray.intersectObjects(floors, false)[0]; let x, z;
    if (hf) { x = hf.point.x; z = hf.point.z; } else { x = -0.6 + rnd() * 1.2; z = 1.2 + rnd() * 1.4; }
    if (ball.st === 'held') ball.st = 'none';
    return toss(x, z) ? 'floor' : null;
  }

  const ready = new GLTFLoader().loadAsync(ASSET + 'apollo.json').then(a => { setupDog(a); dog.ready = true; }).catch(e => console.warn('studio models', e));

  const scr = new V3();
  function tick(dt, t) {
    if (petT > 0) petT -= dt;
    dogTick(dt, t); rigJack(dt, t); ballTick(dt);
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if (p.t > 0) { p.t -= dt; p.m.visible = false; continue; } p.m.visible = true; p.life -= dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.m.quaternion.copy(cam.quaternion); p.m.scale.setScalar((0.06 + 0.015 * Math.sin(p.life * 8)) * Math.min(1, p.life * 2.5)); if (p.life <= 0) { FX.remove(p.m); parts.splice(i, 1); } }
    if (bub && !bub.hidden) {
      bubT -= dt; if (bubT <= 0) bub.hidden = true;
      else { scr.set(dog.x, dog.y + 0.78, dog.z).project(cam); const w = canvas.clientWidth, h = canvas.clientHeight; bub.style.left = (canvas.offsetLeft + (scr.x * 0.5 + 0.5) * w).toFixed(1) + 'px'; bub.style.top = (canvas.offsetTop + (-scr.y * 0.5 + 0.5) * h).toFixed(1) + 'px'; }
    }
  }
  // True while something is moving enough that its shadow has to follow it frame by frame: Apollo walking, turning, lying down or
  // changing pose, the ball in play, hearts, Jack leaning back or petting. Typing, breathing and a slow tail do not count.
  function busy() {
    const r = dog.rig;
    return B.mode === 'walk' || B.mode === 'zoom' || B.mode === 'eat' || dog.hop > 0 || petT > 0 || think > 2.6 || (think > 0 && think < 0.6) || parts.length > 0
      || ball.st === 'fly' || ball.st === 'bounce' || ball.st === 'carry' || Math.abs(wrap(dog.tr - dog.r)) > 0.01
      || (!!r && (r.sp > 0.02 || r.fade > 0 || Math.abs(r.lying - r.lie) > 0.01)) || Math.abs(dog.g.position.y - dog.y) > 1e-4;
  }
  return { dog, jack, ball, B, JT, tick, busy, tap, toss, say, hearts, blockedAt, astar, ready, later, hold(v) { B.hold = v; }, goTo, visitDad() { goTo(S.pet.x, S.pet.z, 'pet', true, 'chair'); } };
}
