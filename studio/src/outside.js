// Outside: one piece of ground that is sand, shore, ocean, grass, sidewalk and street, painted in a shader.
// It dissolves into the page at its edges, with faint survey contours carrying on past it.
import * as THREE from 'three';
import { M, tint } from './materials.js';
import { box, cyl, sph, shade, bake } from './geo.js';
import * as PL from './plants.js';
import * as PR from './props.js';
import { rng } from './rng.js';
import { X0, X1, Z0, Z1, ZE, GY, BAL, T, PI, ASSET, DOOR } from './config.js';

const GROUND_PARS = /* glsl */`
uniform float uTime; uniform vec3 uInk; uniform vec4 uIsle; uniform vec2 uRight; uniform vec2 uCenter; uniform float uLines; uniform float uWaterDark;
varying vec3 vWp;
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vnoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { float a = 0.5, s = 0.0; for ( int i = 0; i < 4; i ++ ) { s += a * vnoise( p ); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const GROUND_COLOR = /* glsl */`
{
	vec2 p = vWp.xz;
	float n1 = fbm( p * 0.33 ), n2 = fbm( p * 2.1 + 5.0 ), n3 = vnoise( p * 15.0 );
	// sand, with soft wind ripples
	vec3 sand = mix( vec3( 0.80, 0.65, 0.42 ), vec3( 0.91, 0.78, 0.55 ), n1 ) * ( 0.93 + 0.12 * n2 ) * ( 0.975 + 0.05 * n3 );
	sand *= 1.0 + 0.03 * sin( ( p.x * 0.7 + p.y * 0.35 + n1 * 7.0 ) * 8.0 );
	// the shore breathes in and out
	float shore = -9.4 + sin( p.x * 0.19 + 1.0 ) * 0.7 + ( n1 - 0.5 ) * 1.6 - max( 0.0, - p.x - 1.0 ) * 0.22;
	float swash = sin( uTime * 0.5 + p.x * 0.13 ) * 0.5 + sin( uTime * 0.23 + p.x * 0.31 ) * 0.2;
	float dz = p.y - ( shore + swash );
	float wet = smoothstep( 2.4, 0.0, p.y - shore + 0.75 );
	sand = mix( sand, sand * vec3( 0.66, 0.63, 0.6 ), wet * 0.85 );
	float depth = clamp( - dz / 13.0, 0.0, 1.0 );
	vec3 water = mix( vec3( 0.40, 0.80, 0.76 ), vec3( 0.09, 0.47, 0.70 ), pow( depth, 0.5 ) );
	water = mix( water, vec3( 0.05, 0.33, 0.60 ), smoothstep( 0.45, 1.0, depth ) );
	water *= 0.94 + 0.12 * fbm( p * vec2( 0.5, 1.4 ) + vec2( 0.0, uTime * 0.12 ) );
	float ph = ( - dz ) * 0.46 + uTime * 0.42 + ( fbm( p * vec2( 0.22, 0.5 ) ) - 0.5 ) * 3.4;
	float band = pow( max( 0.0, sin( ph ) ), 10.0 ) * smoothstep( 12.5, 0.6, - dz );
	float lace = smoothstep( 0.3, 0.72, fbm( p * 2.6 + vec2( 0.0, uTime * 0.25 ) ) );
	float edgeFoam = smoothstep( 0.55, 0.0, - dz );
	float foam = clamp( band * ( 0.35 + 0.65 * lace ) + edgeFoam * ( 0.5 + 0.5 * lace ), 0.0, 1.0 );
	water = mix( water, vec3( 1.0 ), foam * 0.94 );
	water = mix( water, water * vec3( 0.5, 0.56, 0.7 ), uWaterDark );
	gWater = smoothstep( 0.04, -0.04, dz );
	vec3 col = mix( sand, water, gWater );
	// street side: grass strip, sidewalk, curb, street
	float gz = p.y;
	vec3 grass = mix( vec3( 0.36, 0.52, 0.23 ), vec3( 0.55, 0.67, 0.31 ), n2 ) * ( 0.88 + 0.24 * n3 );
	col = mix( col, grass, smoothstep( 7.0, 7.22, gz + ( n2 - 0.5 ) * 0.4 ) );
	vec3 walk = vec3( 0.80, 0.78, 0.73 ) * ( 0.94 + 0.08 * n2 );
	walk *= 1.0 - 0.22 * smoothstep( 0.02, 0.0, abs( fract( p.x / 1.5 + 0.5 ) - 0.5 ) * 1.5 );
	col = mix( col, walk, smoothstep( 8.38, 8.42, gz ) );
	col = mix( col, vec3( 0.87, 0.86, 0.83 ), smoothstep( 10.0, 10.02, gz ) );
	vec3 road = vec3( 0.40, 0.41, 0.43 ) * ( 0.9 + 0.16 * n2 ) * ( 0.96 + 0.06 * n3 );
	road = mix( road, vec3( 0.93, 0.87, 0.62 ), step( abs( gz - 13.6 ), 0.065 ) * step( fract( p.x / 3.2 ), 0.5 ) );
	road = mix( road, vec3( 0.9, 0.9, 0.88 ), step( abs( gz - 10.75 ), 0.05 ) );
	col = mix( col, road, smoothstep( 10.2, 10.22, gz ) );
	// the island's edge, in screen-aligned axes so it can make room for the page's text
	vec2 c = p - uCenter;
	float u = dot( c, uRight ), v = dot( c, vec2( uRight.y, - uRight.x ) );
	vec2 e = vec2( u < 0.0 ? u / uIsle.x : u / uIsle.y, v > 0.0 ? v / uIsle.z : v / uIsle.w );
	float edge = length( e ) + ( fbm( p * 0.16 + 3.1 ) - 0.5 ) * 0.42 + ( n2 - 0.5 ) * 0.06;
	float mask = smoothstep( 1.0, 0.8, edge );
	// survey contours carry on past the edge and fade
	float hgt = fbm( p * 0.085 + 11.0 ) * 9.0;
	float fw = fwidth( hgt );
	float line = 1.0 - smoothstep( 0.0, 1.6, abs( fract( hgt ) - 0.5 ) / max( fw, 1e-4 ) );
	float lineA = line * uLines * smoothstep( 1.95, 1.0, edge ) * ( 1.0 - mask );
	diffuseColor.rgb = mix( uInk, col, mask );
	diffuseColor.a = max( mask, lineA );
}
`;

export function buildOutside(scene, hooks = {}) {
  const out = new THREE.Group(); scene.add(out);
  const U = { uTime: { value: 0 }, uInk: { value: new THREE.Color('#1C1B19') }, uIsle: { value: new THREE.Vector4(8, 12, 22, 13) }, uRight: { value: new THREE.Vector2(0.878, -0.479) }, uCenter: { value: new THREE.Vector2(0.3, -1.0) }, uLines: { value: 0.11 }, uWaterDark: { value: 0 } };
  const gm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, metalness: 0, transparent: true });
  gm.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvWp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_PARS)
      .replace('void main() {', 'float gWater = 0.0;\nvoid main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + GROUND_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, 0.2, gWater );');
  };
  gm.customProgramCacheKey = () => 'ground1';
  const geo = new THREE.PlaneGeometry(90, 90); geo.rotateX(-PI / 2);
  const ground = new THREE.Mesh(geo, gm); ground.position.set(0, GY, -6); ground.receiveShadow = true; ground.renderOrder = -1; out.add(ground);

  const things = new THREE.Group(); out.add(things);
  const r = rng(202);
  // beach grass and agave soften the base of the building on the sides you can see
  const tufts = new THREE.Group();
  for (const [x, z, s] of [[X1 + 0.5, -2.6, 1.1], [X1 + 0.75, -1.9, 0.8], [X1 + 0.45, 0.6, 1], [X1 + 0.7, 2.9, 1.2], [X1 + 0.5, 3.7, 0.8], [X1 + 0.6, 5.6, 1], [1.3, ZE + 0.55, 1], [0.5, ZE + 0.7, 0.8], [2.2, ZE + 0.5, 1.1], [X1 + 0.9, -4.6, 1], [X1 + 1.5, -5.6, 0.9], [-0.6, BAL.z0 - 0.8, 1], [0.9, BAL.z0 - 1.0, 0.8], [-3.5, ZE + 0.6, 0.9]]) {
    const g = PL.grassTuft(300 + (x * 7 + z * 13 | 0), s); g.position.set(x, GY, z); g.rotation.y = r() * 6; tufts.add(g);
  }
  for (const [x, z, s] of [[X1 + 0.75, -0.7, 0.9], [X1 + 0.7, 1.9, 0.7], [X1 + 0.8, 4.6, 1.0], [1.75, ZE + 0.7, 0.8], [X1 + 0.8, -3.6, 0.75]]) { const a = PL.agave(320 + (z * 10 | 0), s); a.position.set(x, GY, z); a.rotation.y = r() * 6; tufts.add(a); }
  { const b = PL.birdOfParadise(330, 1.15); b.position.set(X1 + 0.85, GY, 6.1); tufts.add(b); const b2 = PL.birdOfParadise(331, 0.9); b2.position.set(-0.2, GY, ZE + 0.75); tufts.add(b2); }
  shade(tufts); bake(tufts); things.add(tufts);

  // a paddleboard and paddle resting on the sand, the beach cruiser by the door
  { const b = PR.board(3.2, 0.82); b.g.rotation.set(-PI / 2, 0, 1.2); b.g.position.set(2.7, GY + 0.1, BAL.z0 - 3.0); things.add(b.g);
    const pd = new THREE.Group(); const sh1 = cyl(0.016, 0.016, 1.9, M.black, 0, 0, 0, 8); pd.add(sh1); const bl = box(0.2, 0.46, 0.012, M.gloss, 0, 1.85, 0, { r: 0.005 }); tint(bl.geometry, '#3f8fb0'); pd.add(bl); shade(pd);
    pd.rotation.set(PI / 2 - 0.02, 0, -1.9); pd.position.set(2.2, GY + 0.03, BAL.z0 - 2.25); things.add(pd); }
  { const bk = PR.bike(); bk.g.position.set(0.55, GY, ZE + T + 0.32); bk.g.rotation.set(0.12, 0.04, 0); things.add(bk.g); }
  // beach umbrellas with towels, and a lifeguard tower up the sand
  for (const [x, z, c, s] of [[-0.9, -6.9, '#d8553f', 1], [3.1, -7.2, '#e8b84a', 2], [6.6, -6.6, '#3f8fb0', 3]]) { const u = PR.umbrella(c, '#f4efe2', s); u.g.position.set(x, GY, z); things.add(u.g); }
  // palms: placed to the sides and behind so they frame the model, and so their shadows fall across the room
  const palms = [];
  const SPOTS = [[5.2, -6.2, 6.4, 1.2, 0], [7.8, -2.2, 5.6, 3.3, 1], [1.2, -6.6, 5.0, 5.1, 2], [-4.4, -6.8, 6.0, 0.4, 0], [-6.9, -3.4, 5.2, 2.1, 1], [9.8, 4.4, 5.0, 4.0, 2], [8.6, 8.6, 4.6, 0.9, 0]];
  SPOTS.forEach(([x, z, h, ry], i) => { const g = PL.palm(31 + i * 7, h * 0.8, ry); g.position.set(x, GY, z); out.add(g); palms.push(g); });
  const ready = Promise.resolve();

  // the palms lean and sway a little in the sea breeze
  return { out, ground, U, palms, ready, tick(t) { U.uTime.value = t; for (let i = 0; i < palms.length; i++) { const p = palms[i]; p.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.014 + Math.sin(t * 1.9 + i) * 0.004; p.rotation.x = Math.sin(t * 0.55 + i * 2.3) * 0.011; } } };
}
