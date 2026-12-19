// The look of the picture: exposure, the film curve and color.
// On the full pipeline this happens once per pixel in the last pass (see stage.js). On the light pipeline there is no last pass,
// so every material finishes its own pixels with the same math, patched in here.
import * as THREE from 'three';

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export const WHITE = white;

// one set of values shared by the last pass and by every material
export const GU = {
  tAO: { value: white }, uAO: { value: 1 }, uAOTint: { value: new THREE.Color(0.2, 0.17, 0.2) },
  uExposure: { value: 1 }, uSat: { value: 1.14 }, uContrast: { value: 1.06 }, uLift: { value: new THREE.Vector3(0, 0, 0) },
};

export const FILM = /* glsl */`
vec3 stFit( vec3 v ) { vec3 a = v * ( v + 0.0245786 ) - 0.000090537; vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081; return a / b; }
vec3 stAces( vec3 c ) {
	const mat3 A = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
	const mat3 B = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
	return clamp( B * stFit( A * ( c * uExposure / 0.6 ) ), 0.0, 1.0 );
}
vec3 stGrade( vec3 c ) {
	c = stAces( c );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, uSat );
	return clamp( ( c - 0.5 ) * uContrast + 0.5 + uLift, 0.0, 1.0 );
}
float stIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
`;
export const TO_SRGB = 'vec3 stSRGB( vec3 c ) { return mix( c * 12.92, 1.055 * pow( c, vec3( 0.41666 ) ) - 0.055, step( 0.0031308, c ) ); }\n';
const PARS = 'uniform float uExposure; uniform float uSat; uniform float uContrast; uniform vec3 uLift;\n' + FILM + TO_SRGB;
// the renderer's own output conversion is switched off (see stage.js), so the screen encoding happens here
const GRADE = '\tgl_FragColor.rgb = stSRGB( stGrade( gl_FragColor.rgb ) );\n';
const DITHER = '\tgl_FragColor.rgb = clamp( gl_FragColor.rgb + ( stIgn( gl_FragCoord.xy ) - 0.5 ) / 255.0, 0.0, 1.0 );\n';

// true on the light pipeline, where materials draw straight to the screen
let direct = false;
export function setDirect(v) { direct = !!v; }
export const gradeKey = () => (direct ? 'g' : 'p');
const graded = m => direct && !(m.isShaderMaterial || m.isMeshDepthMaterial || m.isMeshDistanceMaterial);

export function gradeHook(sh) {
  if (!direct) return;
  Object.assign(sh.uniforms, { uExposure: GU.uExposure, uSat: GU.uSat, uContrast: GU.uContrast, uLift: GU.uLift });
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\n' + PARS)
    .replace('#include <tonemapping_fragment>', GRADE)
    .replace('#include <dithering_fragment>', DITHER);
}
let patched = false;
export function patchGrade() {
  if (patched) return; patched = true;
  THREE.Material.prototype.onBeforeCompile = function (sh) { if (graded(this)) gradeHook(sh); };
  THREE.Material.prototype.customProgramCacheKey = function () { return graded(this) ? 'g' : 'p'; };
}

// Lamps only reach a few meters. Skip a lamp's lighting math for surfaces it cannot reach: the result is identical, the work is not.
export function patchLights() {
  const C = THREE.ShaderChunk; if (C.lights_fragment_begin.includes('STUDIO_LAMP_REACH')) return;
  const loop = C.lights_fragment_begin, a = loop.indexOf('getPointLightInfo( pointLight, geometryPosition, directLight );'), b = loop.indexOf('RE_Direct( directLight', a);
  if (a < 0 || b < 0) { console.warn('studio: lamp patch skipped'); return; }
  C.lights_fragment_begin = loop.slice(0, b) + '/* STUDIO_LAMP_REACH */ if ( directLight.visible ) ' + loop.slice(b);
}
