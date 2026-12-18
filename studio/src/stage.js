// Renderer and the picture pipeline: the scene renders to an HDR target, gets ambient occlusion,
// then one final pass does exposure, tone mapping and color. The canvas is transparent, so the page is the backdrop.
import * as THREE from 'three';
import { N8AOPass } from 'n8ao';
import { patchPCSS } from './pcss.js';
import { setAniso } from './textures.js';

const TIERS = {
  high: { post: true, ao: true, aoQ: 'Medium', half: true, shadow: 4096, pcss: true, dpr: 2, msaa: 4 },
  mid: { post: true, ao: true, aoQ: 'Performance', half: true, shadow: 2048, pcss: true, dpr: 1.5, msaa: 4 },
  phone: { post: true, ao: true, aoQ: 'Performance', half: true, shadow: 2048, pcss: true, dpr: 2, msaa: 4 },
  low: { post: false, ao: false, shadow: 2048, pcss: false, dpr: 2, msaa: 0 },
  min: { post: false, ao: false, shadow: 1024, pcss: false, dpr: 1.25, msaa: 0 },
};
const NEXT = { high: 'mid', mid: 'low', phone: 'low', low: 'min' };

const FINAL_FS = /* glsl */`
precision highp float;
uniform sampler2D tBeauty; uniform sampler2D tAO;
uniform float uAO; uniform vec3 uAOTint; uniform float uExposure; uniform float uSat; uniform float uContrast; uniform vec3 uLift;
varying vec2 vUv;
vec3 fit( vec3 v ) { vec3 a = v * ( v + 0.0245786 ) - 0.000090537; vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081; return a / b; }
vec3 aces( vec3 c ) {
	const mat3 A = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
	const mat3 B = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
	return clamp( B * fit( A * ( c * uExposure / 0.6 ) ), 0.0, 1.0 );
}
vec3 toSRGB( vec3 c ) { return mix( c * 12.92, 1.055 * pow( c, vec3( 0.41666 ) ) - 0.055, step( 0.0031308, c ) ); }
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
void main() {
	vec4 b = texture2D( tBeauty, vUv );
	float a = b.a;
	vec3 c = a > 0.0005 ? b.rgb / a : vec3( 0.0 );
	float ao = mix( 1.0, texture2D( tAO, vUv ).r, uAO );
	vec3 occ = mix( uAOTint, vec3( 1.0 ), ao );
	c *= occ;
	a = 1.0 - ( 1.0 - a ) * mix( 1.0, ao, 0.85 );
	c = aces( c );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, uSat );
	c = ( c - 0.5 ) * uContrast + 0.5 + uLift;
	c = toSRGB( clamp( c, 0.0, 1.0 ) );
	c += ( ign( gl_FragCoord.xy ) - 0.5 ) / 255.0;
	gl_FragColor = vec4( clamp( c, 0.0, 1.0 ) * a, a );
}`;

export function createStage(canvas, hero) {
  patchPCSS();
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', stencil: false });
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; // only applies when drawing straight to the screen (the light tiers)
  R.toneMappingExposure = 1;
  R.shadowMap.enabled = true;
  R.shadowMap.autoUpdate = true;
  setAniso(R.capabilities.getMaxAnisotropy());
  const gl = R.getContext();
  const floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(22, 1, 1, 200);

  const coarse = matchMedia('(pointer:coarse)').matches, small = Math.min(screen.width, screen.height) < 700;
  let tierName = (new URLSearchParams(location.search).get('q')) || (!floatOK ? 'low' : (coarse || small) ? 'phone' : 'high');
  if (!TIERS[tierName]) tierName = 'high';
  if (!floatOK && TIERS[tierName].post) tierName = 'low';
  let tier = TIERS[tierName];

  let beauty = null, aoRT = null, n8 = null;
  const fsGeo = new THREE.BufferGeometry();
  fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  fsGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const finalMat = new THREE.ShaderMaterial({
    uniforms: { tBeauty: { value: null }, tAO: { value: null }, uAO: { value: 1 }, uAOTint: { value: new THREE.Color(0.2, 0.17, 0.2) }, uExposure: { value: 1 }, uSat: { value: 1.14 }, uContrast: { value: 1.06 }, uLift: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: FINAL_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
  });
  const fsMesh = new THREE.Mesh(fsGeo, finalMat); fsMesh.frustumCulled = false;
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const size = { w: 1, h: 1, dpr: 1 };
  function build() {
    if (beauty) { beauty.dispose(); beauty = null; } if (aoRT) { aoRT.dispose(); aoRT = null; }
    if (n8) { try { n8.dispose && n8.dispose(); } catch (e) { /* older builds */ } n8 = null; }
    R.shadowMap.type = tier.pcss ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    canvas.style.filter = tier.post ? '' : 'saturate(1.14) contrast(1.06)'; // the light tiers skip the grading pass, so match its look in CSS
    if (tier.post) {
      beauty = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples: tier.msaa, colorSpace: THREE.LinearSRGBColorSpace });
      beauty.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); beauty.depthTexture.format = THREE.DepthFormat;
      aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
      if (tier.ao) {
        n8 = new N8AOPass(scene, cam, 4, 4);
        n8.beautyRenderTarget.dispose(); n8.beautyRenderTarget = beauty;
        const c = n8.configuration;
        n8.autoDetectTransparency = false; c.autoRenderBeauty = false; c.gammaCorrection = false; c.renderMode = 1; c.transparencyAware = false;
        c.aoRadius = 0.6; c.distanceFalloff = 1.0; c.intensity = 3.4; c.halfRes = tier.half; c.color = new THREE.Color(0, 0, 0);
        n8.setQualityMode(tier.aoQ);
      }
    }
    resize();
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), dpr = Math.min(window.devicePixelRatio || 1, tier.dpr);
    size.w = w; size.h = h; size.dpr = dpr;
    R.setPixelRatio(dpr); R.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (beauty) { if (n8) n8.setSize(pw, ph); else beauty.setSize(pw, ph); aoRT.setSize(pw, ph); }
  }
  function render(dt) {
    if (!tier.post) { R.setRenderTarget(null); R.render(scene, cam); return; }
    R.setRenderTarget(beauty); R.clear(); R.render(scene, cam);
    finalMat.uniforms.tBeauty.value = beauty.texture;
    if (n8 && finalMat.uniforms.uAO.value > 0.01) { n8.render(R, aoRT, null, dt, false); finalMat.uniforms.tAO.value = aoRT.texture; }
    else finalMat.uniforms.tAO.value = whiteTex;
    R.setRenderTarget(null); R.clear(); R.render(fsMesh, fsCam);
  }
  const whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); whiteTex.needsUpdate = true;

  function setTier(name) {
    if (!TIERS[name] || name === tierName) return false;
    tierName = name; tier = TIERS[name]; build();
    scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    stage.onTier && stage.onTier(tier, tierName);
    return true;
  }
  // Build every shader program without blocking the page: the browser compiles them in the background and we wait for the lot.
  // Programs depend on where they draw (the HDR target or the screen), so set that up the way a real frame would.
  async function compile(obj) {
    if (!R.compileAsync) return;
    let p, p2;
    try { R.setRenderTarget(tier.post ? beauty : null); p = R.compileAsync(obj || scene, cam, obj ? scene : null); if (!obj && tier.post) { R.setRenderTarget(null); p2 = R.compileAsync(fsMesh, fsCam); } } finally { R.setRenderTarget(null); }
    await Promise.race([Promise.all([p, p2]), new Promise(r => setTimeout(r, 8000))]);
  }
  const stage = {
    R, scene, cam, size, resize, render, finalMat, compile,
    get tier() { return tier; }, get tierName() { return tierName; }, setTier,
    lower() { return NEXT[tierName] ? setTier(NEXT[tierName]) : false; },
    setExposure(e) { finalMat.uniforms.uExposure.value = e; R.toneMappingExposure = e; },
    get n8() { return n8; }, onTier: null,
  };
  build();
  return stage;
}
