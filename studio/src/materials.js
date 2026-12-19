// The material library. One place, so the whole model shares a palette.
import * as THREE from 'three';
import * as T from './textures.js';
import { gradeHook, gradeKey } from './grade.js';

export const M = {};
const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0 }, o));

// leaves let sunlight through: when the sun is behind a leaf it glows yellow-green
function leafy(mat, glow = 0.6) {
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
	#if NUM_DIR_LIGHTS > 0
	{
		float back = max( dot( - normal, directionalLights[ 0 ].direction ), 0.0 );
		float sh = 1.0;
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			sh = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
		#endif
		reflectedLight.directDiffuse += directionalLights[ 0 ].color * back * sh * material.diffuseColor * vec3( 1.0, 1.05, 0.42 ) * ${glow.toFixed(2)} * RECIPROCAL_PI;
	}
	#endif`);
    gradeHook(sh);
  };
  mat.customProgramCacheKey = () => 'leafy' + glow + gradeKey();
  return mat;
}

export function buildMaterials() {
  const floor = T.floorTex(), fab = T.fabricTex(), wick = T.wickerTex(), rug = T.rugTex(), sid = T.sidingTex();
  const oak = T.oakTex(), murphy = T.murphyTex(), acacia = T.acaciaTex(), bamboo = T.bambooTex(), butcher = T.butcherTex(), dark = T.darkWoodTex();
  const linen = T.linenTex(), plaster = T.plasterBump(), concrete = T.concreteTex(), terra = T.terracottaTex(), soil = T.soilTex(), bark = T.barkTex();
  const steelR = T.steelRough(), quartz = T.quartzTex(), leaf = T.leafTex(), tile = T.tileBump();
  Object.assign(M, {
    floor: std({ map: floor.map, bumpMap: floor.bump, bumpScale: 0.6, roughness: 0.58 }),
    wall: std({ color: '#ece6da', roughness: 0.94, bumpMap: plaster, bumpScale: 0.25 }),
    wallOut: std({ color: '#f6f3ec', map: sid.map, bumpMap: sid.bump, bumpScale: 2.2, roughness: 0.86 }),
    cap: std({ color: '#534c46', roughness: 0.9 }),
    graphite: std({ color: '#3f4144', roughness: 0.55, metalness: 0.3 }),
    trim: std({ color: '#f7f5f0', roughness: 0.55 }),
    sage: std({ color: '#c3cfbd', roughness: 0.92, bumpMap: plaster, bumpScale: 0.5 }),
    blueWall: std({ color: '#5d83a4', roughness: 0.88 }),
    plinth: std({ color: '#d4cbbb', roughness: 0.95, bumpMap: plaster, bumpScale: 0.4 }),
    concrete: std({ map: concrete, roughness: 0.93 }),
    oak: std({ map: oak, roughness: 0.62 }),
    murphy: std({ map: murphy, roughness: 0.55 }),
    acacia: std({ map: acacia, roughness: 0.6 }),
    bamboo: std({ map: bamboo, roughness: 0.55 }),
    butcher: std({ map: butcher, roughness: 0.5 }),
    darkWood: std({ map: dark, roughness: 0.6 }),
    white: std({ color: '#f3f1ec', roughness: 0.45 }),
    shaker: std({ color: '#f5f4f0', roughness: 0.42 }),
    fabric: std({ map: fab.map, bumpMap: fab.bump, bumpScale: 0.9, color: '#a3a39d', roughness: 1 }),
    fabric2: std({ map: fab.map, bumpMap: fab.bump, bumpScale: 0.9, color: '#b0b0aa', roughness: 1 }),
    linen: std({ map: linen, color: '#fbfaf6', roughness: 1 }),
    duvet: std({ map: linen, color: '#c8cbc8', roughness: 1 }),
    throw: std({ map: T.throwTex(), roughness: 1 }),
    wicker: std({ map: wick.map, bumpMap: wick.bump, bumpScale: 1.6, roughness: 0.9 }),
    rug: std({ map: rug.map, bumpMap: rug.bump, bumpScale: 1.4, roughness: 1 }),
    runner: std({ map: T.runnerTex(), roughness: 1 }),
    snuffle: std({ color: '#3f78c4', roughness: 1 }),
    mat: std({ map: T.stripeTex('#4c5159', '#70767f'), roughness: 1 }),
    cot: std({ color: '#3f4349', roughness: 0.95 }),
    dogBed: std({ map: T.dogBedTex(), roughness: 1 }),
    black: std({ color: '#1b1b1d', roughness: 0.5, metalness: 0.5 }),
    dark: std({ color: '#2a2928', roughness: 0.6 }),
    rubber: std({ color: '#18181a', roughness: 0.9 }),
    steel: std({ color: '#c6c9cc', roughness: 0.38, metalness: 1, roughnessMap: steelR }),
    chrome: std({ color: '#dfe2e5', roughness: 0.16, metalness: 1 }),
    counter: std({ map: quartz, color: '#e4e0d8', roughness: 0.22 }),
    porcelain: std({ color: '#fbfbf8', roughness: 0.14 }),
    tile: std({ color: '#f1f0ec', roughness: 0.25, bumpMap: tile, bumpScale: 1.2 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe4ee', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2.2 }),
    mirror: std({ color: '#e8eef2', roughness: 0.05, metalness: 1 }),
    gold: std({ color: '#c9a04c', roughness: 0.35, metalness: 0.9 }),
    screen: std({ color: '#0b0c0f', roughness: 0.14, metalness: 0.2 }),
    terracotta: std({ map: terra, roughness: 0.9 }),
    blackPot: std({ color: '#1f2022', roughness: 0.7 }),
    ceramic: std({ color: '#f4f2ec', roughness: 0.25 }),
    greyPot: std({ color: '#a7aaa8', roughness: 0.7 }),
    soil: std({ map: soil, roughness: 1 }),
    bark: std({ map: bark, roughness: 0.95 }),
    stem: std({ color: '#6f8a4c', roughness: 0.8 }),
    palmTrunk: (pt => std({ map: pt.map, bumpMap: pt.bump, bumpScale: 1.4, roughness: 0.92 }))(T.palmTrunkTex()),
    frond: leafy(std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), 0.5),
    rachis: std({ color: '#93a455', roughness: 0.7 }),
    coconut: std({ color: '#6f7a3c', roughness: 0.55 }),
    skin: std({ color: '#dba77f', roughness: 0.62 }),
    hair: std({ color: '#7b583a', roughness: 0.78 }),
    tee: std({ color: '#4d7193', roughness: 0.86 }),
    shorts: std({ color: '#454b54', roughness: 0.85 }),
    sock: std({ color: '#ebe7df', roughness: 0.9 }),
    eye: std({ color: '#231c18', roughness: 0.4 }),
    leaf: leafy(std({ map: leaf, vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 })),
    leafMatte: leafy(std({ map: leaf, vertexColors: true, side: THREE.DoubleSide, roughness: 0.72 }), 0.45),
    paint: std({ vertexColors: true, roughness: 0.72 }),      // any flat-colored prop: color lives on the vertices
    gloss: std({ vertexColors: true, roughness: 0.28 }),
    lemon: std({ color: '#f1cf3a', roughness: 0.55 }),
    ball: std({ color: '#cfdc45', roughness: 0.85 }),
    bulb: new THREE.MeshStandardMaterial({ color: '#fff1d6', roughness: 0.2, emissive: '#ffc27a', emissiveIntensity: 0 }),
    string: new THREE.MeshStandardMaterial({ color: '#fff4d8', roughness: 0.3, emissive: '#ffcf86', emissiveIntensity: 0 }),
    shadeLamp: new THREE.MeshStandardMaterial({ color: '#f6ecd8', roughness: 0.8, emissive: '#ffcf8f', emissiveIntensity: 0, side: THREE.DoubleSide }),
  });
  return M;
}
// a box or other geometry painted one flat color through vertex colors (pairs with M.paint / M.gloss)
const _c = new THREE.Color();
export function tint(geo, color) {
  _c.set(color); const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
