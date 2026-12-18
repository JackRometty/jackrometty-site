// Soft shadows that sharpen where things touch the ground (PCSS), patched into three's sun shadow lookup.
// light.shadow.radius carries the penumbra scale: penumbra (uv) = (receiver depth - blocker depth) * radius.
import { ShaderChunk } from 'three';

const FUNCS = /* glsl */`
#ifndef PCSS_FUNCS
#define PCSS_FUNCS
#define PCSS_BLOCKERS 10
#define PCSS_TAPS 18
float pcssNoise( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
vec2 pcssDisk( int i, int n, float phi ) { float r = sqrt( ( float( i ) + 0.5 ) / float( n ) ); float th = float( i ) * 2.39996323 + phi; return vec2( cos( th ), sin( th ) ) * r; }
float pcssShadow( sampler2D shadowMap, vec2 mapSize, float scale, vec3 coord ) {
	vec2 texel = 1.0 / mapSize;
	float phi = pcssNoise( gl_FragCoord.xy ) * 6.2831853;
	float search = max( scale * 0.045, 2.0 * texel.x );
	float sum = 0.0, cnt = 0.0;
	for ( int i = 0; i < PCSS_BLOCKERS; i ++ ) {
		float d = unpackRGBAToDepth( texture2D( shadowMap, coord.xy + pcssDisk( i, PCSS_BLOCKERS, phi ) * search ) );
		if ( d < coord.z ) { sum += d; cnt += 1.0; }
	}
	if ( cnt < 0.5 ) return 1.0;
	float pen = clamp( ( coord.z - sum / cnt ) * scale, 1.2 * texel.x, search * 1.6 );
	float lit = 0.0;
	for ( int i = 0; i < PCSS_TAPS; i ++ ) {
		lit += step( coord.z, unpackRGBAToDepth( texture2D( shadowMap, coord.xy + pcssDisk( i, PCSS_TAPS, phi + 1.7 ) * pen ) ) );
	}
	return lit / float( PCSS_TAPS );
}
#endif
`;

export function patchPCSS() {
  let s = ShaderChunk.shadowmap_pars_fragment;
  if (s.includes('PCSS_FUNCS')) return;
  const fn = s.indexOf('float getShadow(');
  const a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )', fn), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a);
  if (fn < 0 || a < 0 || b < 0) { console.warn('studio: shadow patch skipped'); return; }
  s = s.slice(0, a) + '#if defined( SHADOWMAP_TYPE_PCF )\n\n\t\t\tshadow = pcssShadow( shadowMap, shadowMapSize, shadowRadius, shadowCoord.xyz );\n\n\t\t' + s.slice(b);
  s = s.slice(0, fn) + FUNCS + '\n\t' + s.slice(fn);
  ShaderChunk.shadowmap_pars_fragment = s;
}
