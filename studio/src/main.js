// Jack's studio, live. Boot, the camera, the clock and weather, the intro and the frame loop.
import * as THREE from 'three';
import { createStage, LAYER } from './stage.js';
import { createLight } from './light.js';
import { buildMaterials, M } from './materials.js';
import { buildArch } from './arch.js';
import { buildRoom } from './room.js';
import { buildOutside } from './outside.js';
import { createLife } from './life.js';
import { createScreens } from './screens.js';
import { clamp, lerp, smooth } from './rng.js';
import { PI, DEG, X0, X1, Z0, Z1, ZE, T, GY, BAL, PAPER } from './config.js';

const V3 = THREE.Vector3;
const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const bounce = u => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375; return n * (u -= 2.625 / d) * u + 0.984375; };
const back = u => { const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

function laNow() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', month: 'numeric', day: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const g = k => +p.find(x => x.type === k).value; const h = g('hour'), m = g('minute');
  return { h, m, f: h + m / 60, month: g('month'), day: g('day') };
}

// give the page a turn (input, scrolling, painting) before carrying on. A message is not slowed down the way timers are.
const idle = () => new Promise(r => { try { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); } catch (e) { setTimeout(r, 0); } });
async function boot() {
  const TEST = window.__studioSeed; let ticks = 0; // test hook: makes runs repeatable
  const hero = document.getElementById('studio'), canvas = document.getElementById('studio-c');
  if (!hero || !canvas) return;
  const q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)');
  let stage;
  // let the page paint its text first, then build the scene in slices so the page never freezes
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  const P0 = performance.now(); let PL = P0; const lap = n => { const t = performance.now(); try { performance.measure('studio:' + n, { start: PL, end: t }); } catch (e) { /* older browsers */ } PL = t; };
  try { stage = createStage(canvas, hero); } catch (e) { console.warn('studio', e); hero.classList.add('nogl'); return; }
  const { scene, cam } = stage;
  const light = createLight(stage); // first, so the sky's shaders build in the background while the room is put together
  lap('stage'); await idle(); PL = performance.now(); buildMaterials(); lap('materials'); await idle(); PL = performance.now();
  const now0 = laNow(), xmas = q.has('xmas') ? q.get('xmas') !== '0' : (now0.month === 12 || (now0.month === 1 && now0.day <= 6));
  const A = buildArch(scene);
  lap('arch'); await idle(); PL = performance.now(); const room = buildRoom(scene, { xmas }); lap('room'); await idle(); PL = performance.now();
  const outside = buildOutside(scene, { onPalms: ps => { if (!started) return; for (const p of ps) { p.userData.grow = 0; p.scale.setScalar(0.001); } } });
  lap('outside'); await idle(); PL = performance.now();
  TEST && TEST(-3);
  const life = createLife({ scene, cam, room, hero, canvas, reduced: still.matches });
  TEST && TEST(-1);
  const screens = createScreens(room); lap('life');
  // Lamps live at the top of the scene, not inside the furniture that drops in. A light that appears or disappears forces every
  // shader to be rebuilt, which made the load heavy at night; this way the set of lights never changes during the intro.
  const lampList = [];
  for (const l of [room.lamps.floor, room.lamps.desk, room.lamps.shelf, room.lamps.balcony, room.lamps.tree, room.lamps.kitchen, screens.glow]) {
    if (!l || !l.isLight) continue; let host = null; for (let p = l.parent; p; p = p.parent) { const it = room.items.find(i => i.g === p); if (it) { host = it.g; break; } }
    scene.updateMatrixWorld(true); scene.attach(l); l.userData.host = host; l.userData.base = 0; lampList.push(l);
  }

  // which pass draws what (see stage.js): lights reach every pass, two-sided things get their own depth pass, see-through things stay out of it
  const layerize = root => root.traverse(o => {
    if (o.isLight) { o.layers.enableAll(); return; }
    const m = o.material; if (!m || Array.isArray(m) || o.layers.mask !== 1 || !(o.isMesh || o.isLine || o.isPoints)) return;
    if (m.transparent && !m.depthWrite) o.layers.set(LAYER.NODEPTH); else if (m.wireframe) o.layers.set(LAYER.WIRE); else if (m.side === THREE.DoubleSide && !m.transparent) o.layers.set(LAYER.DOUBLE);
  });
  layerize(scene); stage.adopt(scene);

  /* ---------- camera: a fixed three-quarter view that fits the model into its part of the hero ---------- */
  const FIT = [];
  { const B0 = BAL.z0 - 0.18; for (const [x, y, z] of [[X0 - T, 2.62, B0], [X0 - T, 2.62, ZE + T], [X0 - T, GY, ZE + T], [X0 - T, GY, B0], [X1 + T, 1.2, B0], [X1 + T, GY, B0], [X1 + T, GY, ZE + T], [X1 + T, 0.5, ZE + T], [X1 - 0.1, 2.35, -4.0], [X1 - 0.56, 1.8, Z1 - 0.58], [X0 - T, GY, ZE + 1.0], [X1 + 0.9, GY, 0]]) FIT.push(new V3(x, y, z)); }
  const view = { az: 0.5, el: 0.57, fov: 20, d: 30, t: new V3(0, 0.5, 0), cx: 0, cy: 0, hw: 10, hh: 6, amp: 0.2 };
  const base = { az: 0.5, el: 0.57 };
  function band() { // where the model sits, in NDC
    const a = stage.size.w / stage.size.h;
    if (a < 0.9) return { x0: -0.98, x1: 0.98, y0: -0.7, y1: 0.7, fov: 24, amp: 0.07, az: 0.32, port: true };
    if (a < 1.25) return { x0: -0.2, x1: 0.98, y0: -0.92, y1: 0.6, fov: 21, amp: 0.14 };
    return { x0: -0.1, x1: 1.02, y0: -1.04, y1: 0.86, fov: 20, amp: 0.15 };
  }
  const tmp = new V3(), tmp2 = new V3(), camR = new V3(), camU = new V3();
  function pose(az, el, d, t) { const c = Math.cos(el); cam.position.set(t.x + Math.sin(az) * c * d, t.y + Math.sin(el) * d, t.z + Math.cos(az) * c * d); cam.lookAt(t); cam.updateMatrixWorld(); }
  function fit() {
    const b = band(), w = stage.size.w, h = stage.size.h; view.fov = b.fov; view.amp = b.amp; base.az = b.az ?? 0.5;
    cam.clearViewOffset(); cam.fov = b.fov; cam.aspect = w / h; cam.near = 4; cam.far = 160; cam.updateProjectionMatrix();
    const bw = (b.x1 - b.x0) / 2, bh = (b.y1 - b.y0) / 2; view.cx = (b.x0 + b.x1) / 2; view.cy = (b.y0 + b.y1) / 2;
    const t = view.t.set(0, 0.6, 0.2); let d = 34;
    for (let pass = 0; pass < 10; pass++) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const az of [base.az - b.amp, base.az, base.az + b.amp]) { pose(az, base.el, d, t); for (const p of FIT) { tmp.copy(p).project(cam); x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); } }
      pose(base.az, base.el, d, t);
      const k = Math.max((x1 - x0) / 2 / bw, (y1 - y0) / 2 / bh); d *= lerp(1, k, 0.9);
      const hh = d * Math.tan(b.fov * DEG / 2), hw = hh * w / h; camR.setFromMatrixColumn(cam.matrixWorld, 0); camU.setFromMatrixColumn(cam.matrixWorld, 1);
      t.addScaledVector(camR, (x0 + x1) / 2 * hw * 0.8).addScaledVector(camU, (y0 + y1) / 2 * hh * 0.8);
    }
    view.d = d; view.hh = d * Math.tan(b.fov * DEG / 2); view.hw = view.hh * w / h; view.bw = bw; view.bh = bh;
    // the island of ground: sized to the same part of the hero, so it never runs under the page's text
    const hwB = view.hw * bw, hhB = view.hh * bh / Math.sin(base.el);
    if (b.port) outside.U.uIsle.value.set(hwB * 5, hwB * 5, hhB * 5, hhB * 5); else outside.U.uIsle.value.set(hwB * 0.96, hwB * 5, hhB * 5, hhB * 5);
    isle.copy(outside.U.uIsle.value);
    outside.U.uCenter.value.set(t.x, t.z);
  }
  const isle = new THREE.Vector4();
  const CLOSE = { t: new V3(-1.35, 0.75, -2.45), k: 0.34, az: 0.86, el: 0.46 };
  const dbg = { cam: null };
  function camTick(time) {
    if (dbg.cam) { const c = dbg.cam; cam.clearViewOffset(); pose(c.az ?? base.az, c.el ?? base.el, c.d, tmp2.set(c.t[0], c.t[1], c.t[2])); outside.U.uRight.value.set(Math.cos(c.az ?? base.az), -Math.sin(c.az ?? base.az)); return; }
    const e = INTRO.cam, sway = still.matches ? 0 : Math.sin(time * 2 * PI / 46) * view.amp;
    const az = lerp(CLOSE.az, base.az, e) + sway * e, el = lerp(CLOSE.el, base.el, e), d = view.d * lerp(CLOSE.k, 1, e);
    tmp2.copy(CLOSE.t).lerp(view.t, e);
    pose(az, el, d, tmp2);
    const w = stage.size.w, h = stage.size.h; cam.setViewOffset(w, h, -view.cx * w / 2, view.cy * h / 2, w, h);
    outside.U.uRight.value.set(Math.cos(az), -Math.sin(az));
  }

  /* ---------- the real time and weather in Pacific Beach ---------- */
  const WX = { rise: 6.8, set: 16.8, t: null, code: null, cloud: 0, vis: 20000 };
  const WORD = c => c == null ? '' : c === 0 ? 'clear' : c <= 2 ? 'partly cloudy' : c === 3 ? 'overcast' : c <= 48 ? 'foggy' : c <= 57 ? 'drizzly' : c <= 67 ? 'rainy' : c <= 77 ? 'snowy?!' : c <= 82 ? 'showers' : 'stormy';
  const CLOUD = 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 11.1 3.5 3.5 0 0 0 7 18z', LOW = '<path d="M9 20h8.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.3 14.2 3 3 0 0 0 9 20z"/>', UP = `<path transform="translate(0 -4)" d="${CLOUD}"/>`;
  const ICON = { // small line icons for the live tag, drawn in the text colour
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    partly: '<path d="M8 1.8v1.6M1.8 8h1.6M3.6 3.6l1.1 1.1M12.4 3.6l-1.1 1.1M5.3 9.6a3 3 0 0 1 5.5-2.8"/>' + LOW,
    pnight: '<path d="M8.2 2.2a4.6 4.6 0 0 0 5.9 5.9 4.6 4.6 0 0 1-2 1.6M8.2 2.2a4.6 4.6 0 0 0-3 5.6"/>' + LOW,
    cloud: `<path d="${CLOUD}"/>`,
    fog: '<path d="M4 8h16M4 13h16M7 18h10"/>',
    rain: UP + '<path d="M8 18v3M12 18v3M16 18v3"/>',
    storm: UP + '<path d="M13 15.5l-3 3.5h4l-2 3"/>',
  };
  const liveEl = document.getElementById('studio-live');
  let forced = null, rain = null;
  const NIGHT = new THREE.Color('#1b2130'), DUSK = new THREE.Color('#f3dfcd'), PAP = new THREE.Color(PAPER), bg = new THREE.Color();
  function setRain(on, heavy) {
    if (on && !rain) { TEST && TEST(-2); const n = heavy ? 1300 : 650, pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 26, y = Math.random() * 14 - 0.3, z = (Math.random() - 0.5) * 26 - 3; pos.set([x, y, z, x + 0.02, y - 0.35, z], i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c9d6e2', transparent: true, opacity: 0.5 })); rain.frustumCulled = false; scene.add(rain); }
    if (!on && rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
  }
  function rainTick(dt) { if (!rain) return; const a = rain.geometry.attributes.position, p = a.array; for (let i = 0; i < p.length; i += 6) { let y = p[i + 1] - dt * 9; if (y < -0.3) y += 14; p[i + 1] = y; p[i + 4] = y - 0.35; } a.needsUpdate = true; }
  function applyLive() {
    const n = laNow(), hours = forced != null ? forced : n.f;
    const c = WX.code, fog = c === 45 || c === 48 || WX.vis < 3000, wet = c != null && ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95), gray = forced != null && !q.has('wx') ? 0 : (wet || fog ? 1 : clamp((WX.cloud - 55) / 40, 0, 1));
    light.set(hours, { rise: WX.rise, set: WX.set, gray, fog });
    setRain(wet && !q.has('dry'), c >= 63);
    if (liveEl) { const hh = n.h % 12 || 12, ap = n.h < 12 ? 'AM' : 'PM'; if (!liveEl.firstChild) { liveEl.append(document.createElement('span'), Object.assign(document.createElement('span'), { className: 'sc-wx' })); } liveEl.firstChild.textContent = `${hh}:${String(n.m).padStart(2, '0')} ${ap}${WX.t != null ? ` · ${Math.round(WX.t)}°F` : ''}`;
      const dark = hours < WX.rise || hours > WX.set, k = WX.t == null || c == null ? '' : c >= 95 ? 'storm' : wet ? 'rain' : fog ? 'fog' : c === 3 ? 'cloud' : c >= 1 ? (dark ? 'pnight' : 'partly') : (dark ? 'moon' : 'sun'), ic = liveEl.lastChild;
      if (ic.dataset.k !== k) { ic.dataset.k = k; ic.innerHTML = k ? `<svg viewBox="0 0 24 24" role="img" aria-label="${WORD(c)}">${ICON[k]}</svg>` : ''; } }
  }
  light.onChange(S => {
    const k = S.lamps, L = room.lamps;
    const on = k > 0.02, set = (l, v) => { if (!l) return; l.userData.base = v; l.intensity = v; l.visible = v > 0.01; };
    set(L.floor, 6 * k); set(L.desk, 2.2 * k); set(L.shelf, 2.0 * k); set(L.balcony, 2.6 * k); set(L.tree, 4.2 * k); set(L.kitchen, 2.4 * k); screens.setLamps(on);
    M.bulb.emissiveIntensity = 0.15 + 3.2 * k; M.shadeLamp.emissiveIntensity = 0.05 + 1.5 * k; M.string.emissiveIntensity = 0.1 + 3.4 * k; if (L.treeBulbs) L.treeBulbs.emissiveIntensity = 0.9 + 3 * k;
    screens.setNight(S.night);
    bg.copy(PAP).lerp(DUSK, S.dusk * 0.5).lerp(NIGHT, smooth(0.42, 0.58, S.night));
    hero.style.setProperty('--sky', '#' + bg.getHexString()); hero.classList.toggle('night', S.night > 0.5);
    outside.U.uInk.value.set(S.night > 0.5 ? '#cfd6e4' : '#1C1B19'); outside.U.uLines.value = S.night > 0.5 ? 0.07 : 0.11; outside.U.uWaterDark.value = S.night * 0.55;
    stage.U.uAOTint.value.set(S.night > 0.5 ? '#05070c' : '#33241f');
  });
  async function getWeather() {
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=32.80&longitude=-117.25&current=temperature_2m,weather_code,cloud_cover,visibility&daily=sunrise,sunset&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&forecast_days=1');
      const d = await r.json(); WX.t = d.current.temperature_2m; WX.code = d.current.weather_code; WX.cloud = d.current.cloud_cover; WX.vis = d.current.visibility ?? 20000;
      const hm = s => { const m = String(s).match(/T(\d+):(\d+)/); return m ? +m[1] + m[2] / 60 : null; }; WX.rise = hm(d.daily.sunrise[0]) ?? 6.8; WX.set = hm(d.daily.sunset[0]) ?? 16.8;
    } catch (_) { /* offline: keep the clock, skip the weather */ }
    applyLive();
  }
  if (q.has('t')) forced = +q.get('t');
  if (q.has('wx')) { WX.code = +q.get('wx'); WX.cloud = 90; }

  /* ---------- the load-in: start close on the desk, pull back while the room drops into place ---------- */
  const INTRO = { on: !still.matches && !q.has('nointro'), t: 0, cam: 1, done: true, go: false, dog: false };
  const drops = room.items.filter(i => i.order > 0).sort((a, b) => a.order - b.order || a.z - b.z);
  function introSetup() {
    if (!INTRO.on) { note.show(); return; }
    INTRO.done = false; INTRO.cam = 0; INTRO.t = 0; hero.classList.add('intro'); // keeps the headline clear while the camera is still close
    drops.forEach((it, i) => { it.at = 0.55 + it.order * 0.2 + (i % 3) * 0.05; it.g.visible = false; });
    for (const p of room.plants) { const f = p.userData.foliage; if (f) f.scale.setScalar(0.001); }
    life.dog.g.visible = false; life.hold(true);
    for (const p of outside.palms) p.scale.setScalar(0.001);
    outside.U.uIsle.value.copy(isle).multiplyScalar(0.3);
  }
  // anything that finishes loading after the room is already up grows in instead of popping
  function lateGrow(dt) { for (const p of outside.palms) { const g = p.userData.grow; if (g == null || g >= 1) continue; const n = p.userData.grow = Math.min(1, g + dt / 1.1); p.scale.setScalar(Math.max(0.001, back(n))); } }
  function introTick(dt) {
    if (INTRO.done) return;
    if (!INTRO.go) { if (seen < 0.3 && !manual) return; INTRO.go = true; } // hold the opening shot until enough of the scene is on screen
    const t = (INTRO.t += dt);
    INTRO.cam = ease(clamp((t - 0.35) / 3.4, 0, 1));
    if (t > 1.9) hero.classList.remove('intro');
    for (const l of lampList) if (l.userData.host && l !== screens.glow) l.intensity = l.userData.host.visible ? l.userData.base : 0; // a lamp switches on when its furniture lands
    for (const it of drops) { const u = clamp((t - it.at) / 0.62, 0, 1); if (u <= 0) continue; it.g.visible = true; const flat = it.id === 'rug' || it.id === 'runner'; it.g.position.y = it.y + (1 - bounce(u)) * (flat ? 0.5 : 1.7); const s = flat ? lerp(0.6, 1, back(u)) : 1; it.g.scale.set(s, 1, s); }
    for (const p of room.plants) { const f = p.userData.foliage; if (!f) continue; let par = p, at = 2.3; while (par) { const it = drops.find(d => d.g === par); if (it) { at = it.at + 0.5; break; } par = par.parent; } const u = clamp((t - at) / 0.8, 0, 1); f.scale.setScalar(Math.max(0.001, back(u))); }
    for (const p of outside.palms) { if (p.userData.grow != null) continue; const u = clamp((t - 2.5 - (p.position.x + 10) * 0.03) / 1.1, 0, 1); p.scale.setScalar(Math.max(0.001, back(u))); }
    outside.U.uIsle.value.copy(isle).multiplyScalar(lerp(0.3, 1, ease(clamp((t - 0.6) / 3.2, 0, 1))));
    if (!INTRO.dog && t > 3.3 && dogOK) { INTRO.dog = true; dogEnter(); }
    if (t > 5.2 && INTRO.dog) { INTRO.done = true; INTRO.cam = 1; for (const it of drops) { it.g.visible = true; it.g.position.y = it.y; it.g.scale.set(1, 1, 1); } for (const p of room.plants) p.userData.foliage && p.userData.foliage.scale.setScalar(1); for (const p of outside.palms) if (p.userData.grow == null) p.scale.setScalar(1); outside.U.uIsle.value.copy(isle); for (const l of lampList) if (l !== screens.glow) l.intensity = l.userData.base; note.show(); }
    else if (t > 6.5 && !INTRO.dog) INTRO.dog = true; // his model is still on its way: finish without him, he runs in when it lands
  }
  function dogEnter() { const d = life.dog; d.x = room.spots.door.x; d.z = room.spots.door.z; d.y = 0; d.r = d.tr = PI; d.g.visible = true; life.B.lie = false; life.hold(false); life.visitDad(); }

  /* ---------- the little card over the scene: where this is and what you can do. It folds down to a small live tag ---------- */
  const card = document.getElementById('studio-card'), doEl = document.getElementById('studio-do');
  if (doEl) doEl.textContent = (matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click') + ' anywhere to throw his ball.';
  const note = {
    t: 0, open: false, shown: false, threw: false,
    fold(min) { if (!card) return; const w0 = card.offsetWidth; card.style.transition = 'none'; card.style.width = ''; card.classList.toggle('min', min); const w1 = card.offsetWidth; card.style.width = w0 + 'px'; void card.offsetWidth; card.style.transition = ''; card.style.width = w1 + 'px'; note.open = !min; },
    show() { if (!card || note.shown) return; note.shown = true; card.hidden = false; void card.offsetWidth; card.classList.add('in'); note.open = true; note.t = 11; },
    tick(dt) { if (note.open && (note.t -= dt) <= 0) note.fold(true); },
    thrown() { if (note.threw) return; note.threw = true; if (card) card.classList.add('thrown'); if (note.open) note.t = Math.min(note.t, 1.4); },
  };
  if (card) card.addEventListener('click', e => { e.stopPropagation(); if (!note.shown) return; if (note.open) note.fold(true); else { note.fold(false); note.t = 8; } });
  const ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!down || !INTRO.done) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null; if (moved > 9 || dt > 600) return;
    const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const what = life.tap(ndc, [A.floor, A.balFloor]); if (what === 'floor') note.thrown();
  });

  /* ---------- the loop: only while the hero is on screen ---------- */
  let visible = true, seen = 1, lost = false, running = false, stepping = false, stall = 0, manual = !!window.__studioManual, started = false, ready = false, last = 0, time = 0, slow = 0.016, frames = 0, liveT = 0, shown = false;
  // Shadows and contact shading only change when something moves, so they are not redrawn on every frame:
  //   load-in (everything flying): both, every frame.
  //   Apollo, the ball or Jack on the move: shadows every frame; contact shading 30 times a second (it is soft, and one frame late cannot be seen).
  //   calm (typing, palms, the slow camera drift): each 30 times a second, taking turns so no frame carries both.
  const pace = { hold: 1, sh: 0, ao: 0, aoMove: 0.028, o: { shadows: true, ao: true } };
  function plan(dt) {
    const o = pace.o, wet = !!rain; let big = !INTRO.done, moving = big || life.busy();
    if (!moving) for (const p of outside.palms) { const g = p.userData.grow; if (g != null && g < 1) { moving = big = true; break; } }
    if (moving) pace.hold = 0.3; else if (pace.hold > 0) pace.hold -= dt;
    pace.sh += dt; pace.ao += dt;
    if (pace.hold > 0) { o.shadows = true; o.ao = big || wet || pace.ao >= pace.aoMove; pace.sh = 0; if (o.ao) pace.ao = 0; return o; }
    const dueA = wet || pace.ao >= 0.028, dueS = pace.sh >= 0.028; // rain streaks are part of the contact shading, so it follows them
    o.ao = dueA && (wet || !dueS || pace.ao >= pace.sh); o.shadows = dueS && (wet || !o.ao);
    if (o.ao) pace.ao = 0; if (o.shadows) pace.sh = 0;
    return o;
  }
  function update(dt, draw = true, paced = false) {
    time += dt; TEST && TEST(++ticks);
    introTick(dt); camTick(time);
    life.tick(dt, time); outside.tick(time); screens.tick(dt, time); rainTick(dt);
    note.tick(dt); lateGrow(dt);
    if (INTRO.done && dogOK && !life.dog.g.visible) dogEnter();
    if (!draw) return;
    stage.render(dt, paced ? plan(dt) : undefined);
    if (!shown) { shown = true; hero.classList.add('live'); }
  }
  let per = 16.7, tick0 = 0, odd = false;
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame);
    // screens that refresh faster than about 100 times a second: while the room is calm, draw on every second refresh
    const gap = now - tick0; tick0 = now; if (gap > 3 && gap < 50) per += (gap - per) * 0.08;
    if (per < 10.5 && pace.hold <= 0 && (odd = !odd)) return;
    const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, Math.max(0.001, raw));
    update(dt, true, true);
    // If frames keep arriving slowly, the device may not be keeping up: step the quality down once or twice. But frames also arrive slowly
    // when the browser itself holds them back (low power mode, a covered window), and stepping down then would cost quality for nothing.
    // So before stepping down, time one whole frame directly, and only act if the frame itself is the slow part.
    // A single very long gap is a pause (another tab, a sleeping laptop) and is ignored; several in a row get the same timed check.
    if (!stepping) {
      let check = false;
      if (raw < 0.5) { stall = 0; if (++frames > 6) { slow = slow * 0.9 + raw * 0.1; check = frames > 26 && slow > 0.036; } }
      else if (++stall >= 3 && frames >= 0) check = true;
      if (check) {
        slow = 0.016; frames = 0; stall = 0;
        let ms = stage.cost(); if (ms <= 250) ms = Math.min(ms, stage.cost());
        if (ms > 26) { stepping = true; stage.lowerSoon().then(ok => { stepping = false; slow = 0.016; frames = 0; last = performance.now(); if (ok) console.info('studio: lighter quality,', stage.tierName); }, () => { stepping = false; }); }
        else frames = -240;
      }
    }
    if ((liveT += dt) > 30) { liveT = 0; applyLive(); }
  }
  function setRun() { const want = ready && visible && !lost && !document.hidden && !manual; if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!want) running = false; }
  if ('IntersectionObserver' in window) { seen = 0; new IntersectionObserver(es => { const e = es[es.length - 1]; visible = e.isIntersecting; seen = e.intersectionRatio; setRun(); }, { threshold: [0, 0.02, 0.3, 0.31, 0.6] }).observe(canvas); }
  document.addEventListener('visibilitychange', setRun);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; setRun(); hero.classList.remove('live'); hero.classList.add('nogl'); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; hero.classList.remove('nogl'); hero.classList.add('live'); setRun(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { stage.resize(); fit(); if (!INTRO.done) outside.U.uIsle.value.copy(isle).multiplyScalar(0.3); }, 120); });

  // compile every shader off the main thread, draw one hidden frame, then start. Apollo joins when his model lands.
  async function start() {
    if (started) return; started = true;
    lap('compile'); stage.resize(); fit(); applyLive(); camTick(0);
    try {
      await stage.warm(idle); lap('parts');
      stage.render(0);
      // if this device can't draw the full pipeline the frame comes out empty: check the middle of the room and fall back to the plain renderer
      if (stage.tier.post) { const gl = stage.R.getContext(), px = new Uint8Array(4), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; let hit = 0; for (const [ox, oy] of [[0, 0], [0.12, 0.1], [-0.12, -0.1]]) { gl.readPixels(Math.round((view.cx + ox + 1) / 2 * W), Math.round((view.cy + oy + 1) / 2 * H), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px[3] > 20) hit++; } if (!hit) { console.info('studio: plain renderer'); stage.setTier('low'); stage.render(0); } }
    } catch (e) { console.warn('studio', e); }
    lap('warm'); introSetup(); camTick(0); ready = true; setRun(); try { performance.measure('studio:total', { start: P0, end: performance.now() }); } catch (e) { /* fine */ }
  }
  let dogOK = false;
  fit(); applyLive(); lap('setup');
  stage.compile().then(start, start);
  life.ready.then(() => { TEST && TEST(-4); layerize(life.dog.g); stage.adopt(life.dog.g); return stage.compile(life.dog.g); }).then(() => { dogOK = true; }, () => { dogOK = true; });
  getWeather(); setInterval(getWeather, 15 * 60 * 1000);
  window.__studio = {
    stage, light, view, base, room, life, outside, screens, M, THREE, scene, cam, INTRO, fit, dbg,
    setTime(h) { forced = h; applyLive(); }, ok: () => dogOK && ready, manual() { manual = true; running = false; }, step(dt = 1 / 60, n = 1, paced = false) { for (let i = 0; i < n; i++) update(dt, true, paced); }, pace, sim(dt = 1 / 30, n = 1) { for (let i = 0; i < n; i++) update(dt, false); }, skipIntro() { if (!INTRO.done) { INTRO.t = 20; INTRO.dog = true; life.dog.g.visible = true; life.hold(false); introTick(0); } },
  };
}
const go = () => boot().catch(e => { console.warn('studio', e); const h = document.getElementById('studio'); if (h && !h.classList.contains('live')) h.classList.add('nogl'); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
