// Light: a warm low sun with soft shadows, sky light from a small generated sky, and the lamps at night.
// The sun's path is art-directed (it always rakes in from the kitchen side and sets over the ocean); the time is real.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './rng.js';
import { PI, DEG } from './config.js';

// keyed by "p": the sun's height in degrees. Below zero is twilight, -12 is full night.
//  p, sun color, sun, sky top, sky horizon, ground bounce, sky light, lamps, exposure
const KF = [
  [-12, '#a9bfff', 0.0, '#0e1630', '#1f2a4c', '#161a26', 0.5, 1.0, 1.25],
  [-6, '#ff9a70', 0.0, '#313b68', '#a88a90', '#453d44', 0.62, 1.0, 1.12],
  [-2, '#ff8a52', 0.0, '#4c5e98', '#dba692', '#66585c', 0.78, 0.9, 1.06],
  [0, '#ff8a52', 1.5, '#5a6ea8', '#f2ac8c', '#7a6452', 0.8, 0.75, 1.04],
  [5, '#ffa666', 3.4, '#7790c4', '#ffcfa4', '#9a8468', 0.72, 0.35, 1.0],
  [12, '#ffc38a', 4.2, '#93abd2', '#ffe6c8', '#b39f86', 0.62, 0.0, 1.0],
  [25, '#ffdfba', 4.4, '#a6bbd8', '#f6efe4', '#c2b098', 0.54, 0.0, 1.0],
  [46, '#fff0dc', 4.5, '#adc2dc', '#f3f0ea', '#cabaa2', 0.52, 0.0, 1.0],
];
const cA = new THREE.Color(), cB = new THREE.Color(), cG = new THREE.Color();
const mixCol = (out, a, b, f) => out.copy(cA.set(a)).lerp(cB.set(b), f);

const SKY_VS = 'varying vec3 vDir; void main(){ vDir = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
const SKY_FS = /* glsl */`
varying vec3 vDir; uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunAmt;
void main(){
	vec3 d = normalize( vDir );
	float h = d.y;
	vec3 c = mix( hor, top, pow( clamp( h, 0.0, 1.0 ), 0.55 ) );
	c = mix( c, gnd, smoothstep( 0.02, -0.25, h ) );
	float s = max( dot( d, sunDir ), 0.0 );
	c += sunCol * sunAmt * ( pow( s, 400.0 ) * 26.0 + pow( s, 24.0 ) * 0.9 + pow( s, 4.0 ) * 0.18 ) * smoothstep( -0.12, 0.05, h );
	gl_FragColor = vec4( c, 1.0 );
}`;

export function createLight(stage) {
  const { scene, R } = stage;
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  const SH = 12.5, NEAR = 1, FAR = 61, DIST = 30;        // shadow box: 25 m wide, 60 m deep
  Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: NEAR, far: FAR });
  sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.022;
  const CENTER = new THREE.Vector3(0.3, 0, -1.2);
  sun.target.position.copy(CENTER); scene.add(sun, sun.target); sun.layers.enableAll(); stage.setSun(sun);
  let sunAngle = 0.95 * DEG; // apparent size of the sun: bigger means softer shadows
  function shadowSetup() {
    const t = stage.tier; sun.shadow.mapSize.set(t.shadow, t.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } stage.dirty.shadow = true;
    sun.shadow.radius = t.pcss ? (FAR - NEAR) * 2 * Math.tan(sunAngle) / (2 * SH) : 1;
  }
  shadowSetup();

  const hemi = new THREE.HemisphereLight('#cfe0f5', '#b49a78', 0.5); hemi.layers.enableAll(); scene.add(hemi);

  // the sky only exists as light and reflections
  const skyScene = new THREE.Scene();
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 1 } };
  skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS })));
  const pmrem = new THREE.PMREMGenerator(R);
  // The sky is baked into one texture that is redrawn in place. A new texture each time would make every material re-check its
  // shader on the next frame (a hitch every time the clock moved), so the generator is handed the same target again.
  let envRT = null;
  const alloc = pmrem._allocateTargets && pmrem._allocateTargets.bind(pmrem);
  if (alloc) pmrem._allocateTargets = () => envRT || (envRT = alloc());
  // Start building the sky's three small shaders in the background straight away, so the first bake does not stop to wait for them.
  // The plain box is the stand-in for one the generator makes and throws away on every bake; keeping ours keeps its shader alive.
  const warm = [];
  try {
    if (alloc && pmrem._setSize && pmrem._compileMaterial) { pmrem._setSize(256); envRT = alloc(); pmrem._compileMaterial(pmrem._blurMaterial); }
    const flat = new THREE.OrthographicCamera(), box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false }));
    R.compile(skyScene, flat); R.compile(box, flat); warm.push(box);
  } catch (e) { /* the first bake builds them itself */ }
  const baked = { top: new THREE.Color(-1, 0, 0), hor: new THREE.Color(), gnd: new THREE.Color(), col: new THREE.Color(), dir: new THREE.Vector3(), amt: -1 };
  const near = (a, b) => Math.abs(a.r - b.r) < 0.003 && Math.abs(a.g - b.g) < 0.003 && Math.abs(a.b - b.b) < 0.003;
  function bakeSky() {
    // skip the bake while the sky has not visibly changed since the last one (the clock ticks every 30 s; the sky moves far slower)
    const u = skyU;
    if (envRT && near(baked.top, u.top.value) && near(baked.hor, u.hor.value) && near(baked.gnd, u.gnd.value) && near(baked.col, u.sunCol.value) && Math.abs(baked.amt - u.sunAmt.value) < 0.004 && baked.dir.dot(u.sunDir.value) > 0.99997) return;
    baked.top.copy(u.top.value); baked.hor.copy(u.hor.value); baked.gnd.copy(u.gnd.value); baked.col.copy(u.sunCol.value); baked.dir.copy(u.sunDir.value); baked.amt = u.sunAmt.value;
    const rt = pmrem.fromScene(skyScene, 0.03, 0.1, 100);
    if (rt !== envRT) { if (envRT) envRT.dispose(); envRT = rt; }
    scene.environment = rt.texture;
  }

  const S = { p: 30, az: 1.6, lamps: 0, key: new THREE.Color(), dir: new THREE.Vector3(), night: 0, dusk: 0, gray: 0, top: new THREE.Color(), hor: new THREE.Color() };
  const listeners = [];
  // hours: local clock time. wx: { rise, set, gray (0..1), fog (bool) }
  function set(hours, wx = {}) {
    const rise = wx.rise ?? 6.8, sset = wx.set ?? 16.8;
    let p, az;
    if (hours >= rise && hours <= sset) { const u = (hours - rise) / (sset - rise); p = 46 * Math.pow(Math.sin(PI * u), 0.8); az = 2.0 + 0.6 * u; }
    else { const m = hours > sset ? (hours - sset) * 60 : (hours < rise ? (rise - hours) * 60 : 999); p = -Math.min(12, m / 4); az = hours > sset || hours < 3 ? 2.6 : 2.0; }
    apply(p, az, wx.gray || 0, !!wx.fog);
  }
  function apply(p, az, gray = 0, fog = false) {
    let i = 0; while (i < KF.length - 2 && p > KF[i + 1][0]) i++;
    const a = KF[i], b = KF[i + 1], f = clamp((p - a[0]) / (b[0] - a[0]), 0, 1), L = k => lerp(a[k], b[k], f);
    const night = smooth(-5, -12, p);
    S.p = p; S.az = az; S.night = night; S.dusk = smooth(14, 0, p) * (1 - night); S.gray = gray;
    // key light: the sun, or the moon once it is dark
    const moon = night;
    mixCol(S.key, a[1], b[1], f);
    let inten = L(2);
    const el = (moon > 0.5 ? 50 : Math.max(p, 15)) * DEG, th = moon > 0.5 ? 2.25 : az;
    if (moon > 0.5) { S.key.set('#a9c0ff'); inten = 0.95 * smooth(0.5, 1, moon); }
    if (gray > 0) { inten *= lerp(1, fog ? 0.22 : 0.42, gray); S.key.lerp(cA.set('#f2f3f5'), gray * 0.7); }
    S.dir.set(Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)).normalize();
    sun.color.copy(S.key); sun.intensity = inten;
    sun.position.copy(CENTER).addScaledVector(S.dir, DIST); sun.target.position.copy(CENTER); sun.target.updateMatrixWorld();
    sun.visible = inten > 0.02; sun.castShadow = sun.visible; stage.dirty.shadow = true;
    mixCol(S.top, a[3], b[3], f); mixCol(S.hor, a[4], b[4], f);
    const gnd = mixCol(cG, a[5], b[5], f);
    if (gray > 0) { const g = cA.set(fog ? '#c5c8cc' : '#aeb4bb'); S.top.lerp(g, gray * 0.7); S.hor.lerp(cB.set('#d5d7d8'), gray * 0.7); }
    skyU.top.value.copy(S.top); skyU.hor.value.copy(S.hor); skyU.gnd.value.copy(gnd);
    skyU.sunDir.value.copy(S.dir); skyU.sunCol.value.copy(S.key); skyU.sunAmt.value = clamp(inten / 3.5, 0, 1.2) * (1 - gray * 0.8);
    bakeSky();
    const amb = L(6) * lerp(1, 1.25, gray);
    scene.environmentIntensity = amb;
    hemi.color.copy(S.top).lerp(S.hor, 0.5); hemi.groundColor.copy(gnd); hemi.intensity = 0.42 * amb;
    S.lamps = Math.max(L(7), gray * 0.35);
    stage.setExposure(L(8));
    for (const fn of listeners) fn(S);
  }
  stage.onTier = () => shadowSetup();
  return { sun, hemi, S, set, apply, onChange: fn => listeners.push(fn), setSunSize(deg) { sunAngle = deg * DEG; shadowSetup(); } };
}
