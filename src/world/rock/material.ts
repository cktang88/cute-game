/** Painted stone: three values by the way a face looks, a soft climb from a cool dark foot to a pale top, worn edges that catch light, a few broad strokes. */
import * as THREE from 'three'
import { ATMOS_GLSL } from '../atmos.ts'
import { GROUND_GLSL, groundUniforms } from '../groundcolor.ts'

export interface Palette { top: string; side: string; under: string; warm: string; moss: string }
export const PALETTES = {
  valley: { top: '#e6decd', side: '#a09a99', under: '#5c5f80', warm: '#b3a08a', moss: '#5f8030' },
  chalk: { top: '#f4efe2', side: '#d5d0c8', under: '#9fa3b8', warm: '#dcc9a6', moss: '#8aa84a' },
  amber: { top: '#e8b182', side: '#c0704a', under: '#7a4152', warm: '#d98a4e', moss: '#a9a24a' },
  heath: { top: '#9c98a0', side: '#6c6876', under: '#45425a', warm: '#83707a', moss: '#7d8a45' },
  elder: { top: '#b3b79a', side: '#7d8574', under: '#4b5866', warm: '#8f8260', moss: '#4f8a34' },
  whitecap: { top: '#d5dde6', side: '#94a1b4', under: '#5d6688', warm: '#a59da6', moss: '#e9f1f8' },
} satisfies Record<string, Palette>

export const STONE_GLSL = /* glsl */`
float sH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }
uniform vec3 uTop, uSide, uUnder, uWarm, uMoss; uniform float uMossy; uniform vec3 uWet;
vec3 sNrm; float sOpen, sRough;
/** p in metres on the stone, N where the face looks, s = wear, height 0..1, face number, openness */
vec3 stonePaint(vec3 p, vec3 N, vec4 s, float tone){
  // strokes run along each plane, every plane its own way; nothing crosses an edge
  float turn = (tone - .5) * 1.7; vec3 q = vec3(p.x * cos(turn) + p.y * sin(turn), p.y * cos(turn) - p.x * sin(turn), p.z + p.y * sin(turn) * .6); q += (sN(p * .5 + 4.) - .5) * .22;
  float mid = sN(q * vec3(1.9, .42, 1.9) + tone * 41.), dry = sN(q * vec3(5.2, .9, 5.2) + tone * 17.), grain = sN(p * 23.);
  vec3 c = mix(uUnder, uSide, smoothstep(-.42, .0, N.y)); c = mix(c, uTop, smoothstep(.20, .58, N.y));
  c = mix(c, uWarm, smoothstep(.45, .75, sN(p * .16 + 31.)) * .40);
  c *= .76 + .44 * tone; // each plane one clear value of its own
  c *= mix(.955, 1.035, smoothstep(.38, .62, mid)) * mix(.985, 1.015, smoothstep(.4, .6, dry)) * (.98 + .04 * grain);
  c *= mix(.94, 1.10, smoothstep(.45, 1., s.y)); c = mix(c * mix(vec3(.66, .66, .82), vec3(.60, .74, .56), smoothstep(.16, .0, s.y) * .7), c, smoothstep(-.02, .46, s.y)); // light above, cool below, green thrown up from the grass at the very foot
  if (uAtmos[0].y > 0.) c *= mix(vec3(.60, .63, .82), vec3(1.10, 1.07, 1.0), smoothstep(-.12, .30, dot(N, uAtmos[0].xyz))); // a painter's shade side: cool and clearly darker
  c = mix(c, uTop * 1.06, s.x * .50 * smoothstep(-.5, .35, N.y) * smoothstep(.25, .65, dry * .6 + mid * .4)); // the worn edge, broken where the brush ran dry
  sOpen = mix(.30, 1., s.w); c *= mix(vec3(.42, .38, .52), vec3(1.), s.w);
  float soak = uWet.z > 0. ? smoothstep(uWet.z, uWet.z * .45, distance(p.xz, uWet.xy) + (sN(p * .5) - .5) * 9.) : 0.; c *= mix(vec3(1.), vec3(.50, .56, .66), soak); sRough = mix(.93, .42, soak);
  float mo = smoothstep(.62, .80, N.y + (sN(p * .9) - .5) * .5 + (mid - .5) * .3) * uMossy; c = mix(c, uMoss * (.62 + .5 * mid), mo);
  sNrm = normalize(N + vec3(mid - .5, 0., sN(q * vec3(1.6, .5, 1.6) + 9.) - .5) * .08 * (1. - s.x));
  return c;
}`
export function stoneMaterial(pal: Palette = PALETTES.valley, mossy = 0, wet: readonly number[] = [0, 0, 0]) {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0 }), col = (h: string) => ({ value: new THREE.Color(h) }); m.name = 'stone'
  const u = { uTop: col(pal.top), uSide: col(pal.side), uUnder: col(pal.under), uWarm: col(pal.warm), uMoss: col(pal.moss), uMossy: { value: mossy }, uWet: { value: new THREE.Vector3(...wet) } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vStone = aStone; vFace = aStone.z; { mat4 sm = modelMatrix;
      #ifdef USE_INSTANCING
      sm = sm * instanceMatrix;
      #endif
      vSP = (sm * vec4(position, 1.)).xyz; vSN = mat3(sm) * normal; }`)
    s.fragmentShader = 'varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + STONE_GLSL)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = stonePaint(vSP, normalize(vSN), vStone, vFace);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(sNrm, 0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= sOpen; reflectedLight.directDiffuse *= mix(1., sOpen, .5);')
  }
  m.customProgramCacheKey = () => 'stone'; return m
}

/** Turf that lies on stone: sunlit yellow green on top, blue green under the rim. aStone.x climbs from the shade to the light. */
export function turfMaterial(blade = false, light = '#8fb23c', deep = '#2f6a3c') {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: blade ? THREE.DoubleSide : THREE.FrontSide }); m.name = blade ? 'turf blades' : 'turf cushion'; const u = { uLit: { value: new THREE.Color(light) }, uDeep: { value: new THREE.Color(deep) } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, groundUniforms); s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = aStone; vSP = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = 'uniform vec3 uLit, uDeep; varying vec4 vStone; varying vec3 vSP;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_GLSL + 'float sH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\nfloat sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }')
      
      .replace('#include <map_fragment>', (blade ? '' : 'if (vStone.x < .5 && vStone.x < .06 + .36 * smoothstep(.30, .75, sN(vSP * vec3(15., 1.6, 15.)))) discard; // the rim ends in hanging grass, not in a line\n') + 'float tk = vStone.x + (sN(vSP * vec3(7., 2.5, 7.)) - .5) * .5; vec4 lawn = groundAt(vSP.xz); vec3 lit = mix(uLit, max(lawn.rgb, uLit * .55) * 1.25, .55 * lawn.a); diffuseColor.rgb = mix(uDeep, lit, smoothstep(.0, .95, tk)) * (.82 + .30 * sN(vSP * 1.3) ) * (.9 + .2 * vStone.y) * mix(.6, 1., vStone.w);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal = -normal; // blades are lit as the turf they stand in')
  }
  m.customProgramCacheKey = () => m.name; return m
}
