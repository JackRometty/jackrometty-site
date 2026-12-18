// Where everything goes. Jack's real layout: along the long wall from the door to the balcony it's
// coat hooks, floor lamp, shoe shelf, Murphy bed, TV shelf, tall shelf, then bare wall and the desk by the slider.
import * as THREE from 'three';
import { M, tint } from './materials.js';
import * as F from './furniture.js';
import * as PR from './props.js';
import * as PL from './plants.js';
import { box, cyl, sph, lathe, tube, shade, bake } from './geo.js';
import { X0, X1, Z0, Z1, HX, ZE, BAL, KIT, SL, T, PI, DEG, DOOR } from './config.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildRoom(scene, { xmas = false } = {}) {
  const root = new THREE.Group(); scene.add(root);
  const items = [], blockers = [], plants = [], lamps = {};
  // put a piece on the floor. rot in degrees; pieces are built facing +z.
  function put(id, o, x, z, rot = 0, { block = true, y = 0, order = 0 } = {}) {
    const g = o.g || o; g.position.set(x, y, z); g.rotation.y = rot * DEG; root.add(g);
    const it = { id, g, x, z, y, r: rot * DEG, w: o.w || 0, d: o.d || 0, order, o };
    items.push(it);
    if (block && o.w) { const s = Math.abs(Math.sin(it.r)), c = Math.abs(Math.cos(it.r)), hw = c * o.w / 2 + s * o.d / 2, hd = s * o.w / 2 + c * o.d / 2; blockers.push({ id, x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd }); }
    return it;
  }
  // a plant: on the floor (parent = root) or on a piece of furniture (parent = that piece, local coords)
  function plant(p, x, y, z, rot = 0, parent = root) { p.position.set(x, y, z); p.rotation.y = rot; p.userData.noBake = true; parent.add(p); plants.push(p); return p; }

  /* ---------- the long left wall ---------- */
  const wx = X0 + 0.195; // center of a cube shelf standing against it
  put('hooks', F.coatHooks(), X0 + 0.001, 5.32, 90, { block: false, order: 9 });
  // coastal prints: a wide sunset over the shoe shelf, and a small cluster on the bare wall by the desk
  put('art1', PR.wallArt('sunset', 0.92, 0.66), X0 + 0.001, 3.6, 90, { block: false, y: 1.2, order: 10 });
  put('art2', PR.wallArt('palms', 0.5, 0.7, M.black), X0 + 0.001, -2.62, 90, { block: false, y: 1.2, order: 11 });
  put('art3', PR.wallArt('waves', 0.56, 0.4), X0 + 0.001, -1.92, 90, { block: false, y: 1.52, order: 11 });
  put('art4', PR.wallArt('boards', 0.56, 0.42), X0 + 0.001, -1.92, 90, { block: false, y: 1.02, order: 12 });
  put('entry', F.entryThings(), X0 + 0.24, 5.5, 90, { block: false, order: 9 });
  const lamp = put('lamp', F.floorLamp(), X0 + 0.22, 4.62, 90, { order: 6 }); lamps.floor = lamp.o.light;
  const shoe = put('shoe', F.cubeShelf(4, 2, { fill: 'hhhh hBhx', seed: 5 }), wx, 3.6, 90, { order: 5 });
  { // on the shoe shelf: a trailing plant, a bowl for keys, the mail
    const g = shoe.g, top = shoe.o.h;
    plant(PL.pothos(21, { trails: 4, trailLen: 0.42, bush: 12, R: 0.085, Hh: 0.13 }), -0.5, top, 0.02, 0.4, g);
    const bowl = lathe([[0.03, 0], [0.085, 0.03], [0.09, 0.045], [0.08, 0.04], [0.03, 0.012], [0.001, 0.012]], M.gloss, 18, 0.1, top, 0.03); tint(bowl.geometry, '#e9e2d2'); bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
    const mail = box(0.23, 0.02, 0.16, M.paint, 0.46, top, 0.0, { r: 0.003, seg: 1 }); tint(mail.geometry, '#f1ede2'); mail.rotation.y = 0.3; mail.castShadow = mail.receiveShadow = true; g.add(mail);
  }
  put('murphy', F.murphy(), X0 + 0.225, 1.989, 90, { order: 2 });
  const con = put('console', F.cubeShelf(4, 2, { fill: 'BBBB bksb', seed: 7 }), wx, 0.3685, 90, { order: 3 });
  const tv = F.tv(); tv.g.position.set(0, con.o.h, -0.02); con.g.add(tv.g);
  const tall = put('tall', F.cubeShelf(2, 4, { fill: 'BB xb bs vb', seed: 9 }), wx, -0.7725, 90, { order: 4 });
  { // on the tall shelf: a small lamp and a pothos that hangs down the side
    const g = tall.g, top = tall.o.h, lg = new THREE.Group(); lg.position.set(0.16, top, 0.0);
    lg.add(cyl(0.05, 0.06, 0.14, M.ceramic, 0, 0, 0, 16)); lg.add(cyl(0.006, 0.006, 0.08, M.gold, 0, 0.14, 0, 6)); shade(lg); bake(lg);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.15, 22, 1, true), M.shadeLamp); sh.position.y = 0.27; sh.castShadow = false; lg.add(sh);
    const li = new THREE.PointLight('#ffcc96', 0, 4.5, 1.8); li.position.set(0, 0.3, 0.04); lg.add(li); lamps.shelf = li; g.add(lg);
    plant(PL.pothos(23, { trails: 6, trailLen: 0.7, bush: 14, R: 0.09, Hh: 0.13 }), -0.17, top, 0.03, 2.2, g);
  }

  /* ---------- the desk by the slider ---------- */
  const desk = put('desk', F.desk(), -1.66, -3.096, 0, { order: 0 });
  { const li = new THREE.PointLight('#ffd0a0', 0, 3.2, 1.8); li.position.copy(desk.g.userData.lamp).add(V(0, -0.06, 0.05)); desk.g.add(li); lamps.desk = li; }
  const chair = put('chair', F.chair(), -1.66, -2.43, 180, { order: 0 });
  const st1 = put('stand1', F.plantStand(), -0.83, -3.2, 0, { order: 7 }), st2 = put('stand2', F.plantStand(), -0.47, -3.2, 0, { order: 7 });
  plant(PL.pothos(25, { trails: 5, trailLen: 0.5, bush: 14, R: 0.1, Hh: 0.14, potKind: 'terracotta' }), 0, 0.675, 0, 1.0, st1.g);
  plant(PL.arching(26, { n: 16, len: 0.3, wid: 0.07, R: 0.1, Hh: 0.15, potKind: 'ceramic' }), 0, 0.675, 0, 0.3, st2.g);
  plant(PL.snakePlant(27, 0.3, 'grey'), 0, 0.215, 0, 0.5, st1.g);
  plant(PL.seedling(28, 2, 'terracotta', 0.075), 0, 0.215, 0, 0, st2.g);

  /* ---------- the middle of the room ---------- */
  put('rug', F.rug(), -1.0, -0.33, 0, { block: false, order: 1 });
  const sofa = put('sofa', F.sofa(), 0.285, -0.283, -90, { order: 2 });
  put('runner', F.runner(), 1.467, -0.55, 0, { block: false, order: 1 });
  const cot = put('cot', F.cot(), -1.42, 1.989, 90, { order: 5 });
  put('bowls', F.bowls(), -0.513, Z1 - 0.19, 180, { order: 6 });
  put('snuffle', F.snuffle(), 0.55, 2.3, 20, { block: false, order: 8 });
  put('toys', F.toys(), -0.75, 0.72, 0, { block: false, order: 8 });

  /* ---------- seasonal: the Christmas tree in the back corner ---------- */
  let tree = null;
  if (xmas) {
    const t = PL.christmasTree(14, 1.62); tree = put('tree', { g: t, w: 0.8, d: 0.8 }, X1 - 0.56, Z1 - 0.58, 0, { order: 9 }); plants.push(t);
    const bm = new THREE.MeshStandardMaterial({ color: '#ffe9c0', emissive: '#ffc670', emissiveIntensity: 0.6, roughness: 0.4 });
    const bg = new THREE.Group(); for (const p of t.userData.bulbPts) { const b = sph(0.013, bm, p.x, p.y, p.z, 1, 1, 1, 6); bg.add(b); } bake(bg); bg.children.forEach(c => { c.castShadow = false; }); t.userData.foliage.add(bg);
    const li = new THREE.PointLight('#ffc27a', 0, 4.5, 1.7); li.position.set(-0.25, 0.9, -0.25); t.add(li); lamps.tree = li; lamps.treeBulbs = bm;
  } else {
    const b = PL.pot('ceramic', 0.2, 0.36), bp = PL.birdOfParadise(13, 1); bp.position.y = b.userData.top - 0.02; b.add(bp); b.userData.foliage = bp.userData.foliage; shade(b);
    tree = put('bop', { g: b, w: 0.5, d: 0.5 }, X1 - 0.5, Z1 - 0.5, 0, { order: 9 }); plants.push(b);
  }

  /* ---------- the balcony ---------- */
  const bz = BAL.z0, capZ = bz - 0.075;
  const bar = put('bartable', PR.barTable(), -1.42, bz + 0.26, 0, { order: 10 });
  plant(PL.topiary(5, 0.13, 0.26), -0.32, bar.o.h, 0.0, 0, bar.g);
  plant(PL.pothos(31, { trails: 3, trailLen: 0.35, bush: 12, R: 0.09, Hh: 0.13 }), 0.16, bar.o.h, 0.03, 1, bar.g);
  { const tb = PR.tackleBoxes(); tb.g.position.set(0.12, 0.318, 0); bar.g.add(tb.g); }
  put('stool', PR.barStool(), -1.42, bz + 0.62, 0, { order: 10 });
  const mir = PR.archMirror(0.6, 1.45); put('mirror', mir, X0 + 0.004, -3.98, 90, { block: false, y: 0.42, order: 10 });
  plant(PL.ficusAudrey(4, 1.5), X0 + 0.36, 0, bz + 0.3, 0.5); blockers.push({ id: 'ficus', x0: X0, x1: X0 + 0.6, z0: bz, z1: bz + 0.6 });
  plant(PL.snakePlant(6, 0.52, 'terracotta'), -0.52, 0, bz + 0.2, 0.3);
  plant(PL.arching(33, { n: 20, len: 0.34, wid: 0.06, col: '#3d7a3c', col2: '#74a84c', potKind: 'grey', R: 0.13, Hh: 0.2 }), -0.08, 0, bz + 0.2, 1);
  plant(PL.seedling(34, 1, 'terracotta', 0.085), 0.3, 0, bz + 0.16, 0);
  { const wc = PR.wateringCan(); put('can', wc, 0.66, bz + 0.2, 35, { block: false, order: 10 }); }
  put('mat', PR.doorMat(), 1.05, Z0 - T - 0.3, 0, { block: false, order: 10 });
  const ls = put('lemonstool', PR.slatStool(0.5, 0.3), X1 - 0.42, bz + 0.34, 0, { order: 10 });
  plant(PL.lemonTree(3), 0, 0.3, 0, 0.4, ls.g);
  plant(PL.vinePole(8, 1.3), X1 - 0.3, 0, Z0 - T - 0.24, 0.2); blockers.push({ id: 'vine', x0: X1 - 0.5, x1: X1, z0: Z0 - T - 0.45, z1: Z0 - T });
  put('fishing', PR.fishingCorner(), X1 - 0.2, -3.98, 180, { block: false, order: 10 }); blockers.push({ id: 'fishing', x0: X1 - 0.4, x1: X1, z0: -4.3, z1: -3.7 });
  put('charcoal', PR.charcoalBag(), X1 - 0.86, bz + 0.12, 10, { block: false, order: 10 });
  const shelf = put('capshelf', PR.capShelf(1.3), 0.7, capZ, 0, { block: false, y: 1.1, order: 10 });
  [[-0.5, 0, 0.06], [-0.2, 1, 0.058], [0.12, 2, 0.062], [0.46, 0, 0.055]].forEach(([x, k, R], i) => plant(PL.seedling(40 + i, k, 'terracotta', R), x, shelf.o.h, 0, i, shelf.g));
  { const sc = PL.saucer(0.1); sc.position.set(-0.32, 1.1, capZ); sc.castShadow = sc.receiveShadow = true; root.add(sc); }
  plant(PL.seedling(45, 1, 'terracotta', 0.085), -1.0, 1.1, capZ, 0); // a little succulent on the cap
  const sl = PR.stringLights([V(X0 + 0.04, 1.02, bz + 0.05), V(X0 + 1.25, 1.0, bz + 0.05), V(0, 1.0, bz + 0.05), V(1.22, 1.0, bz + 0.05), V(X1 - 0.04, 1.02, bz + 0.05)], 0.13, 0.2); root.add(sl.g);
  { const li = new THREE.PointLight('#ffd3a0', 0, 5, 1.6); li.position.set(0, 1.2, bz + 0.45); root.add(li); lamps.balcony = li; }

  { const li = new THREE.PointLight('#ffd6a8', 0, 4.5, 1.7); li.position.set(X1 - 0.55, 1.5, 0.3); root.add(li); lamps.kitchen = li; }
  /* ---------- fixed blockers: kitchen, bath walls, closets ---------- */
  blockers.push({ id: 'kitchen', x0: KIT.x0 - 0.02, x1: X1, z0: Z0, z1: KIT.z1 + 0.02 }, { id: 'fridge', x0: X1 - 0.78, x1: X1, z0: Z0, z1: Z0 + 0.82 });

  return {
    root, items, blockers, plants, lamps, tv, desk: desk.o, sofa, cot, chair, tree,
    spots: {
      chair: V(chair.x, 0, chair.z), cot: V(cot.x, 0.258, cot.z), bowls: V(-0.513, 0, Z1 - 0.62), door: V((DOOR[0] + DOOR[1]) / 2, 0, ZE - 0.55),
      slider: V(1.05, 0, Z0 + 0.5), balcony: V(0.9, 0, bz + 0.62), rug: V(-1.0, 0, -0.3), pet: V(chair.x + 0.62, 0, chair.z + 0.12), snuffle: V(0.4, 0, 2.05), toy: V(-0.75, 0, 0.72),
      sniff: [V(1.3, 0, 1.2), V(-1.5, 0, 4.5), V(0.4, 0, 2.9), V(-0.6, 0, -2.2), V(1.25, 0, -2.4), V(-1.6, 0, 5.4), V(0.2, 0, bz + 0.7), V(-0.9, 0, bz + 0.75), V(1.4, 0, 2.6), V(-1.2, 0, 2.9)],
    },
  };
}
