// Renderer and the picture pipeline. The canvas is transparent, so the page is the backdrop.
// Full pipeline: a depth-only pass feeds the contact shading (ambient occlusion), the scene renders to an HDR target,
// then one last pass does exposure, the film curve and color. Light pipeline: the scene draws straight to the screen.
// Work that would not change the picture is skipped: the shadow map and the contact shading are only redrawn when asked.
import * as THREE from 'three';
import { N8AOPass } from 'n8ao';
import { patchPCSS } from './pcss.js';
import { setAniso } from './textures.js';
import { GU, WHITE, FILM, TO_SRGB, patchGrade, patchLights, setDirect } from './grade.js';

// Layers say which pass draws an object. MAIN: everything solid. NODEPTH: drawn, but left out of the depth pass (see-through things).
// PRE: only in the depth pass (the ground's stand-in). DOUBLE: solid and two-sided (leaves).
export const LAYER = { MAIN: 0, NODEPTH: 1, PRE: 2, DOUBLE: 4, WIRE: 5 };
const MASK = { main: 1 | 2 | 16 | 32, front: 1 | 4, double: 16, wire: 32 };

const TIERS = {
  high: { post: true, aoQ: 'Medium', half: true, shadow: 4096, pcss: true, dpr: 2, msaa: 4 },
  mid: { post: true, aoQ: 'Performance', half: true, shadow: 2048, pcss: true, dpr: 1.5, msaa: 4 },
  phone: { post: true, aoQ: 'Performance', half: true, shadow: 2048, pcss: true, dpr: 2, msaa: 4 },
  low: { post: false, shadow: 2048, pcss: false, dpr: 2, msaa: 0 },
  min: { post: false, shadow: 1024, pcss: false, dpr: 1.25, msaa: 0 },
};
const NEXT = { high: 'mid', mid: 'low', phone: 'low', low: 'min' };

const FINAL_FS = /* glsl */`
precision highp float;
uniform sampler2D tBeauty; uniform sampler2D tAO;
uniform float uAO; uniform vec3 uAOTint; uniform float uExposure; uniform float uSat; uniform float uContrast; uniform vec3 uLift;
varying vec2 vUv;
${FILM}${TO_SRGB}
void main() {
	vec4 b = texture2D( tBeauty, vUv );
	float a = b.a;
	vec3 c = a > 0.0005 ? b.rgb / a : vec3( 0.0 );
	float ao = mix( 1.0, texture2D( tAO, vUv ).r, uAO );
	c *= mix( uAOTint, vec3( 1.0 ), ao );
	a = 1.0 - ( 1.0 - a ) * mix( 1.0, ao, 0.85 );
	c = stSRGB( stGrade( c ) );
	c += ( stIgn( gl_FragCoord.xy ) - 0.5 ) / 255.0;
	gl_FragColor = vec4( clamp( c, 0.0, 1.0 ) * a, a );
}`;

export function createStage(canvas, hero) {
  patchPCSS(); patchGrade(); patchLights();
  const q = new URLSearchParams(location.search);
  const coarse = matchMedia('(pointer:coarse)').matches, small = Math.min(screen.width, screen.height) < 700;
  let tierName = q.get('q') || ((coarse || small) ? 'phone' : 'high');
  if (!TIERS[tierName]) tierName = 'high';
  // On the full pipeline the screen only ever receives one finished full-screen picture, so its buffer needs no antialiasing or
  // depth of its own: that saves the browser a resolve every frame. The light pipeline draws the scene straight in and needs both.
  const canvasAA = q.has('caa') ? q.get('caa') !== '0' : !TIERS[tierName].post;
  const R = new THREE.WebGLRenderer({ canvas, antialias: canvasAA, depth: canvasAA, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', stencil: false });
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.LinearSRGBColorSpace; // screen encoding and the film curve are ours: the last pass, or grade.js on the light pipeline
  R.toneMapping = THREE.NoToneMapping;
  R.shadowMap.enabled = true;
  R.shadowMap.autoUpdate = false;      // render() below decides when the shadow map is redrawn
  setAniso(R.capabilities.getMaxAnisotropy());
  const gl = R.getContext();
  const floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  if (!floatOK && TIERS[tierName].post) tierName = 'low';
  let tier = TIERS[tierName];

  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false; // one update per frame in render(), not one per pass
  const cam = new THREE.PerspectiveCamera(22, 1, 1, 200);
  cam.layers.mask = MASK.main;

  let beauty = null, pre = null, aoRT = null, n8 = null;
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  fsGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const finalMat = new THREE.ShaderMaterial({
    uniforms: { tBeauty: { value: null }, tAO: GU.tAO, uAO: GU.uAO, uAOTint: GU.uAOTint, uExposure: GU.uExposure, uSat: GU.uSat, uContrast: GU.uContrast, uLift: GU.uLift },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
  });
  const fsMesh = new THREE.Mesh(fsGeo, finalMat); fsMesh.frustumCulled = false;
  // light pipeline on a screen buffer without antialiasing (a device that started on the full pipeline and stepped down):
  // the scene is drawn into our own antialiased buffer and copied across
  const copyMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: finalMat.vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D( t, vUv ); }', depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const copyMesh = new THREE.Mesh(fsGeo, copyMat); copyMesh.frustumCulled = false;
  let ldr = null;
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // the depth-only pass: one-sided things, then two-sided things (leaves)
  const depthFront = new THREE.MeshDepthMaterial({ colorWrite: false }), depthDouble = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide }), depthWire = new THREE.MeshDepthMaterial({ colorWrite: false, wireframe: true });
  // The shadow map is drawn with these (three.js would otherwise use private ones of its own, identical in output), so that their
  // shaders can be built in the background with all the others instead of holding up the first frame.
  const shadowMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), shadowSkin = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  // the depth picture is taken a fraction of a pixel off-centre, where the old multisampled depth buffer used to be read, so the contact shading lands exactly where it did
  const jit = (q.get('jit') || '-0.125,-0.375').split(',').map(Number);

  const size = { w: 1, h: 1, dpr: 1, pw: 1, ph: 1 };
  const dirty = { ao: true, shadow: true };
  function build() {
    for (const t of [beauty, pre, aoRT, ldr]) if (t) { t.dispose(); if (t.depthTexture) t.depthTexture.dispose(); }
    beauty = pre = aoRT = ldr = null;
    if (n8) { try { n8.dispose && n8.dispose(); } catch (e) { /* older builds */ } n8 = null; }
    setDirect(!tier.post);
    R.shadowMap.type = tier.pcss ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    if (tier.post) {
      beauty = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples: tier.msaa, colorSpace: THREE.LinearSRGBColorSpace });
      // the depth picture for contact shading is its own small pass, so the HDR target's multisampled depth never has to be resolved
      pre = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      pre.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); pre.depthTexture.format = THREE.DepthFormat;
      aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
      n8 = new N8AOPass(scene, cam, 4, 4);
      n8.beautyRenderTarget.dispose(); n8.beautyRenderTarget = pre;
      const c = n8.configuration;
      n8.autoDetectTransparency = false; c.autoRenderBeauty = false; c.gammaCorrection = false; c.renderMode = 1; c.transparencyAware = false;
      c.aoRadius = 0.6; c.distanceFalloff = 1.0; c.intensity = 3.4; c.halfRes = tier.half; c.color = new THREE.Color(0, 0, 0);
      n8.setQualityMode(tier.aoQ);
      // the pass settles this during its first frame and rebuilds a shader for it; settle it now, so that shader is built ahead with the rest
      const mips = Boolean(c.depthMips) && R.extensions.has('EXT_color_buffer_float');
      if (mips && n8.depthMipsSupported !== true && n8.configureAOPass) { n8.depthMipsSupported = true; n8.configureAOPass(c.depthBufferType, cam.isOrthographicCamera); }
      // these shaders do not depend on what is in the scene, so start building them in the background right now
      try { for (const m of passMeshes()) R.compile(m, fsCam); } catch (e) { /* compile() below does it */ }
    }
    else if (!canvasAA) ldr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, samples: 4, colorSpace: THREE.LinearSRGBColorSpace });
    GU.tAO.value = WHITE; dirty.ao = dirty.shadow = true;
    resize();
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, tier.dpr);
    size.w = w; size.h = h; size.dpr = dpr;
    R.setPixelRatio(dpr); R.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const pw = size.pw = Math.round(w * dpr), ph = size.ph = Math.round(h * dpr);
    if (beauty) { beauty.setSize(pw, ph); n8.setSize(pw, ph); aoRT.setSize(pw, ph); }
    if (ldr) ldr.setSize(pw, ph);
    dirty.ao = true;
  }
  function depthPass() {
    const oc = R.autoClear, e = cam.projectionMatrix.elements, e8 = e[8], e9 = e[9];
    e[8] += 2 * jit[0] / size.pw; e[9] += 2 * jit[1] / size.ph;
    R.setRenderTarget(pre); R.clear(); R.autoClear = false;
    scene.overrideMaterial = depthFront; cam.layers.mask = MASK.front; R.render(scene, cam);
    scene.overrideMaterial = depthDouble; cam.layers.mask = MASK.double; R.render(scene, cam);
    scene.overrideMaterial = depthWire; cam.layers.mask = MASK.wire; R.render(scene, cam);
    scene.overrideMaterial = null; cam.layers.mask = MASK.main; R.autoClear = oc; e[8] = e8; e[9] = e9;
  }

  /* ---------- skinned models: pose once per frame, however many passes draw them ---------- */
  let frameId = 0;
  const skeletons = new Set();
  function adopt(root) {
    root.traverse(o => {
      if (o.isMesh && o.castShadow && !o.customDepthMaterial) o.customDepthMaterial = o.isSkinnedMesh ? shadowSkin : shadowMat;
      if (o.isSkinnedMesh && o.skeleton && !skeletons.has(o.skeleton)) { const sk = o.skeleton, up = sk.update.bind(sk); let at = -1; sk.update = () => { if (at === frameId) return; at = frameId; up(); }; skeletons.add(sk); }
    });
  }

  // o.shadows / o.ao: false lets a frame reuse the last shadow map / contact shading (when nothing has moved enough to tell)
  let sunLight = null;
  const stats = { shadow: 0, ao: 0, frames: 0 };
  function render(dt, o) {
    frameId++; stats.frames++;
    scene.updateMatrixWorld();
    cam.layers.mask = MASK.main;
    const s = sunLight, wantShadow = !!(s && s.visible && s.castShadow && (dirty.shadow || !o || o.shadows !== false));
    R.shadowMap.needsUpdate = false;
    if (tier.post) {
      if (GU.uAO.value > 0.01) {
        if (dirty.ao || !o || o.ao !== false) { depthPass(); n8.render(R, aoRT, null, dt, false); dirty.ao = false; stats.ao++; }
        GU.tAO.value = aoRT.texture;
      } else { GU.tAO.value = WHITE; dirty.ao = true; }
    }
    // three.js redraws the shadow map inside the next scene render when this flag is up
    if (wantShadow) { R.shadowMap.needsUpdate = true; dirty.shadow = false; stats.shadow++; }
    if (!tier.post) {
      if (!ldr) { R.setRenderTarget(null); R.render(scene, cam); return; }
      R.setRenderTarget(ldr); R.clear(); R.render(scene, cam);
      copyMat.uniforms.t.value = ldr.texture; R.setRenderTarget(null); R.clear(); R.render(copyMesh, fsCam); return;
    }
    R.setRenderTarget(beauty); R.clear(); R.render(scene, cam);
    finalMat.uniforms.tBeauty.value = beauty.texture;
    R.setRenderTarget(null); R.clear(); R.render(fsMesh, fsCam);
  }

  // The very first frame has to hand every shader to the graphics card and upload every model and texture. Done in one go that stops the
  // page for a long moment, so it is drawn in parts, each on its own turn of the event loop: first the depth pass and contact shading,
  // then the scene a few materials at a time. Nothing is on screen yet. The caller draws the real first frame afterwards.
  async function warm(pause, parts = 10) {
    const meshes = [], groups = new Map();
    scene.traverse(o => { if ((o.isMesh || o.isLine || o.isPoints) && o.visible && o.material && !Array.isArray(o.material)) { meshes.push(o); if (!groups.has(o.material)) groups.set(o.material, groups.size % parts); } });
    try {
      frameId++; scene.updateMatrixWorld(); cam.layers.mask = MASK.main;
      if (tier.post && GU.uAO.value > 0.01) { depthPass(); await pause(); n8.render(R, aoRT, null, 0, false); await pause(); }
      for (let i = 0; i < parts; i++) {
        for (const o of meshes) o.visible = groups.get(o.material) === i;
        cam.layers.mask = MASK.main; R.shadowMap.needsUpdate = !!(sunLight && sunLight.visible && sunLight.castShadow);
        R.setRenderTarget(tier.post ? beauty : ldr); R.clear(); R.render(scene, cam);
        await pause();
      }
    } catch (e) { console.warn('studio: warm-up', e); } finally { for (const o of meshes) o.visible = true; R.setRenderTarget(null); R.shadowMap.needsUpdate = false; dirty.ao = dirty.shadow = true; }
  }
  // How long one whole frame really takes on this device, start to finish, with every pass (milliseconds). Waits for the graphics card.
  const px1 = new Uint8Array(4);
  function cost() {
    try {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); // let anything still queued finish first
      const t = performance.now(); dirty.ao = dirty.shadow = true; render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
      return performance.now() - t;
    } catch (e) { return 0; }
  }

  function setTier(name) {
    if (!TIERS[name] || name === tierName) return false;
    tierName = name; tier = TIERS[name]; build();
    scene.traverse(ob => { if (ob.material) for (const m of [].concat(ob.material)) m.needsUpdate = true; });
    stage.onTier && stage.onTier(tier, tierName);
    return true;
  }
  // Build every shader program without blocking the page: the browser compiles them in the background, all at once, and we wait for the lot.
  // That covers the materials, and also the roles the same objects play in the other passes (shadow map, depth pass), the contact
  // shading and the last pass. Anything left out here would be built during the first frame instead, with the page frozen meanwhile.
  // Programs depend on where they draw (the HDR target or the screen), so set that up the way a real frame would.
  const N8Q = ['depthDownsampleQuad', 'effectShaderQuad', 'poissonBlurQuad', 'effectCompositerQuad'];
  function passMeshes() { // the full-screen passes: the last pass and the contact shading's own steps
    const out = [fsMesh];
    for (const q of [...N8Q.map(k => n8[k]), n8.depthMipsSupported && n8.depthMipAtlas && n8.depthMipAtlas.quad]) if (q && q._mesh) out.push(q._mesh);
    return out;
  }
  const allReady = () => R.info.programs.every(p => !p.isReady || p.isReady());
  async function compile(obj) {
    if (!R.compileAsync) return;
    const root = obj || scene, jobs = [], seen = new Set();
    const as = (o, m) => { const t = Object.create(o); t.material = m; t.children = []; return t; }; // the same object, seen with another material
    try {
      cam.layers.mask = MASK.main; R.setRenderTarget(tier.post ? beauty : ldr);
      jobs.push(R.compileAsync(root, cam, obj ? scene : null));
      root.traverse(o => {
        if (!o.isMesh) return;
        const L = o.layers.mask, want = [];
        if (o.castShadow && o.customDepthMaterial) { const m = o.customDepthMaterial; if (!seen.has(m.uuid + (o.isSkinnedMesh ? 's' : ''))) m.side = o.material.side === THREE.DoubleSide ? THREE.DoubleSide : o.material.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide; want.push(m); } // the side the shadow pass will draw it with
        if (tier.post) { if (L & MASK.front) want.push(depthFront); else if (L & MASK.double) want.push(depthDouble); else if (L & MASK.wire) want.push(depthWire); }
        for (const m of want) {
          const k = m.uuid + (o.isSkinnedMesh ? 's' : ''); if (seen.has(k)) continue;
          seen.add(k); jobs.push(R.compileAsync(as(o, m), cam, scene));
          // the shadow pass would otherwise pick its shader again from whichever object it happens to draw first; keep the one just built
          if (m === shadowMat || m === shadowSkin) { const mp = R.properties.get(m); if (mp && mp.currentProgram) mp.__version = m.version; }
        }
      });
      if (!obj) {
        R.setRenderTarget(null);
        if (tier.post) for (const m of passMeshes()) jobs.push(R.compileAsync(m, fsCam));
        else if (ldr) jobs.push(R.compileAsync(copyMesh, fsCam));
      }
    } catch (e) { console.warn('studio: shader warm-up', e); } finally { R.setRenderTarget(null); }
    const all = Promise.all(jobs).then(async () => { while (!allReady()) await new Promise(r => setTimeout(r, 8)); });
    await Promise.race([all, new Promise(r => setTimeout(r, 8000))]);
  }
  // Stepping down from the full pipeline to the light one needs a different shader for every material. Building those at the moment of
  // the switch froze the page for a second or more, on exactly the devices that are already struggling. So: build them in the background
  // first, the way the light pipeline will ask for them, keep drawing as before meanwhile, and switch once they are all ready.
  let lowering = null;
  const SPARE = 1 << 7; // a layer nothing else uses, to single out a few objects for one draw
  function lowerSoon() {
    const next = NEXT[tierName];
    if (!next) return Promise.resolve(false);
    if (lowering) return lowering;
    if (TIERS[next].post === tier.post || !R.compileAsync) return Promise.resolve(setTier(next));
    const from = tierName, cur = tier, to = TIERS[next];
    const as = t => { setDirect(!t.post); R.shadowMap.type = t.pcss ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; };
    const mats = () => { const out = new Set(); scene.traverse(ob => { if (ob.material) for (const m of [].concat(ob.material)) out.add(m); }); return out; };
    const progOf = new Map(); // material → the shader it will use on the light pipeline
    try {
      as(to); cam.layers.mask = MASK.main; R.setRenderTarget(null);
      R.compile(scene, cam); R.compile(copyMesh, fsCam);
      for (const m of mats()) { const mp = R.properties.get(m); if (mp && mp.currentProgram) progOf.set(m, mp.currentProgram.id); }
    } catch (e) { console.warn('studio: shader warm-up', e); } finally {
      // back to how things were: every material picks its current shader again (already built, so that costs nothing)
      as(cur); R.setRenderTarget(null); for (const m of mats()) m.needsUpdate = true;
    }
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const live = () => tierName === from && !gl.isContextLost(); // false once something else has changed the quality meanwhile
    const run = async () => {
      const t0 = performance.now();
      while (live() && !allReady() && performance.now() - t0 < 6000) await sleep(24);
      // The graphics driver only finishes a shader when something is first drawn with it, and that is the slowest part. So draw with the new
      // shaders now, one shader at a time between frames, into a tiny hidden target of the same kind the light pipeline draws into.
      // The picture on screen is not touched and keeps moving.
      if (live() && !canvasAA) {
        const tiny = new THREE.WebGLRenderTarget(8, 8, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, samples: 4, colorSpace: THREE.LinearSRGBColorSpace });
        try {
          for (const id of new Set(progOf.values())) {
            if (!live() || performance.now() - t0 > 12000) break;
            const picked = [], used = new Set();
            scene.traverse(o => { const m = o.material; if ((o.isMesh || o.isLine || o.isPoints) && o.visible && m && !Array.isArray(m) && progOf.get(m) === id) { picked.push(o); used.add(m); } });
            if (!picked.length) continue;
            try {
              as(to); for (const m of used) m.needsUpdate = true; for (const o of picked) o.layers.mask |= SPARE;
              cam.layers.mask = SPARE; R.shadowMap.needsUpdate = false; R.setRenderTarget(tiny); R.render(scene, cam);
            } finally {
              for (const o of picked) o.layers.mask &= ~SPARE; cam.layers.mask = MASK.main;
              as(cur); for (const m of used) m.needsUpdate = true; R.setRenderTarget(null);
            }
            stats.pre = (stats.pre || 0) + 1;
            // wait for the graphics card to get through that before the next one, without holding the page up
            const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
            for (let i = 0; i < 100; i++) { await sleep(10); const r = gl.clientWaitSync(f, 0, 0); if (r !== gl.TIMEOUT_EXPIRED) break; }
            gl.deleteSync(f);
          }
        } catch (e) { console.warn('studio: warm-up', e); } finally { tiny.dispose(); }
      }
      lowering = null;
      return live() ? setTier(next) : false;
    };
    lowering = run().catch(e => { console.warn('studio: step down', e); lowering = null; return tierName === from ? setTier(next) : false; });
    return lowering;
  }
  const stage = {
    R, scene, cam, size, resize, render, compile, warm, cost, adopt, U: GU, dirty, stats,
    get tier() { return tier; }, get tierName() { return tierName; }, setTier,
    lower() { return NEXT[tierName] ? setTier(NEXT[tierName]) : false; }, lowerSoon,
    setExposure(e) { GU.uExposure.value = e; },
    setSun(l) { sunLight = l; },
    get n8() { return n8; }, onTier: null,
  };
  build();
  return stage;
}
