/** Painted stone: three values by the way a face looks, a soft climb from a cool dark foot to a pale top, worn edges that catch light, a few broad strokes. */
import * as THREE from 'three'
import { ATMOS_GLSL } from '../atmos.ts'
import { GROUND_GLSL, groundUniforms } from '../groundcolor.ts'
import { cutGlsl } from '../../through/way.ts'
import { TILE_GLSL, grain, grit } from './grain.ts'

export interface Palette { top: string; side: string; under: string; warm: string; moss: string }
export const PALETTES = {
  valley: { top: '#e0d6c2', side: '#9c9a9d', under: '#646985', warm: '#b59c80', moss: '#5f8030' },
  boulder: { top: '#c3baa9', side: '#8b8b8c', under: '#666a7c', warm: '#a08d72', moss: '#5f8030' },
  mountain: { top: '#d8cfbe', side: '#96959b', under: '#666c88', warm: '#b09a82', moss: '#7f9a42' },
  chalk: { top: '#f4efe2', side: '#d5d0c8', under: '#9fa3b8', warm: '#dcc9a6', moss: '#8aa84a' },
  amber: { top: '#e8b182', side: '#c0704a', under: '#7a4152', warm: '#d98a4e', moss: '#a9a24a' },
  heath: { top: '#9c98a0', side: '#6c6876', under: '#45425a', warm: '#83707a', moss: '#7d8a45' },
  elder: { top: '#b3b79a', side: '#7d8574', under: '#4b5866', warm: '#8f8260', moss: '#4f8a34' },
  whitecap: { top: '#d5dde6', side: '#94a1b4', under: '#5d6688', warm: '#a59da6', moss: '#e9f1f8' },
} satisfies Record<string, Palette>

export const STONE_GLSL = /* glsl */`
float sH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }
/* where the mountains stand in snow; near.ts says the same (snowLand) */ float snowLand(vec2 q){ return smoothstep(262., 300., length(q)) * smoothstep(.72, .56, abs(q.x + 15.) / max(1., -q.y)) * step(q.y, 0.); }
uniform vec3 uTop, uSide, uUnder, uWarm, uMoss; uniform float uMossy; uniform vec3 uWet; uniform float uUnit;
${TILE_GLSL}
vec3 sNrm; float sOpen, sRough;
/** p in metres on the stone, N where the face looks, s = wear, height 0..1, face number, openness */
vec3 stonePaint(vec3 p, vec3 N, vec4 s, float tone){
  float own = step(1., s.z), water = s.z - 1.; tone = mix(tone, .5, own); // loose stones with a shape of their own bring along where water stands (rock/loose.ts)
  float dist = length(cameraPosition - p) / uUnit, arm = uUnit > 1. ? 1. - smoothstep(16., 46., dist * uUnit) : 0.; vec3 P = p; /* real metres: near by a mountain is painted in these, not in its own fifths */ p /= uUnit; float near = smoothstep(46., 14., dist), close = smoothstep(16., 5., dist), wob = sN(p * .16) * 2.6 + sN(p * .55 + 9.) * .5;
  float white = snowLand(P.xz + (sN(P * .12) - .5) * 26.); vec3 green = mix(uMoss, vec3(.86, .91, .98) / (.55 + .65 * .5), white); // in the land of snow nothing green lies on a ledge
  // weathered relief: broad dents, then a grain that lies along the beds
  float Y = p.y + wob + p.x * .10 - p.z * .06, e = .16; vec3 a = p * vec3(.62, 1.05, .62) + wob * .3;
  N = normalize(mix(N, normalize(cross(dFdx(vSP), dFdy(vSP))), uUnit > 1. ? max(.30 * smoothstep(6., 22., dist), .10 * arm) : .26 * (1. - own))); // mountains keep their planes
  float h0 = sN(a); vec3 g0 = vec3(sN(a + vec3(e, 0., 0.)), sN(a + vec3(0., e, 0.)), sN(a + vec3(0., 0., e))) - h0;
  if (arm > 0.) { vec3 b = P * vec3(.62, 1.05, .62); float r0 = sN(b); vec3 r = vec3(sN(b + vec3(e, 0., 0.)), sN(b + vec3(0., e, 0.)), sN(b + vec3(0., 0., e))) - r0; h0 = mix(h0, r0, arm); g0 = mix(g0, r, arm); }
  float d1; vec4 t1 = sWorn(p, N, Y, s.x * smoothstep(.35, .6, sN(p * .8 + 3.)), sN(p * vec3(.22, .22, .22) + 50.), sN(p * vec3(.42, .6, .42) + 20.), close, dist, d1);
  if (uUnit > 1. && dist * uUnit < 50.) { vec3 q = p * uUnit; float dd, go = 1. - smoothstep(18., 50., dist * uUnit), n1 = sN(q * .22 + 50.); vec4 t = sWorn(q, N, q.y + sN(q * .16) * 2.6 + q.x * .10 - q.z * .06, 0., n1, sN(q * vec3(.42, .6, .42) + 20.), 1. - smoothstep(5., 16., dist * uUnit), dist * uUnit, dd); t1 = mix(t1, t + t1 * vec4(.3, .3, .3, .5), go); d1 = mix(d1, dd, go); } // at arm's length a mountain is stone like any other
  float h1 = clamp(.5 + t1.w * 1.6, 0., 1.), stand = (h0 - .5) * .40 + (h1 - .5) * .55;
  sNrm = normalize(N - g0 * .30 - t1.xyz);
  vec3 c = mix(uUnder, uSide, smoothstep(-.50, .0, sNrm.y)); c = mix(c, uTop, smoothstep(.12, .62, sNrm.y));
  c = mix(c, uWarm, smoothstep(.42, .75, sN(p * .16 + 31.)) * .45); c *= .88 + .20 * tone;
  float bed = sN(vec3(p.x * .12, (p.y + wob + p.x * .10 - p.z * .06) * 1.35, p.z * .12)); c *= mix(.90, 1.08, smoothstep(.30, .70, bed)); // beds, a shade apart
  { float a = sN(p * vec3(1.1, 1.9, 1.1) + 60.) * .55 + sN(p * vec3(4.1, 6., 4.1)) * .28 + sN(p * 13.) * .17; c *= mix(1., .90 + .20 * smoothstep(.38, .49, a) , .35 + .35 * near) * mix(1., .93 + .14 * smoothstep(.52, .55, a), near);
    if (arm > 0.) { float r = sN(P * vec3(1.1, 1.9, 1.1) + 60.) * .55 + sN(P * vec3(4.1, 6., 4.1)) * .28 + sN(P * 13.) * .17; c *= mix(1., (.88 + .22 * smoothstep(.38, .49, r)) * (.93 + .14 * smoothstep(.52, .55, r)), arm); } } // patches with an edge to them, where a skin came away
  c *= (1. + stand * .34); c *= 1. - .42 * d1; // what stands out is rubbed light, what lies back keeps its dirt
  c *= mix(.95, 1.08, smoothstep(.45, 1., s.y)); c = mix(c * mix(vec3(.68, .68, .84), vec3(.50, .68, .42), smoothstep(.20, .0, s.y + (h0 - .5) * .16) * .85), c, smoothstep(-.02, .46, s.y)); // light above, cool below, green thrown up from the grass at the very foot
  if (uAtmos[0].y > 0.) c *= mix(vec3(.70, .74, .98), vec3(1.13, 1.07, .96), smoothstep(-.25, .45, dot(sNrm, uAtmos[0].xyz))); // a painter's shade side
  c = mix(c, uTop * 1.04, s.x * .55 * smoothstep(-.5, .4, N.y) * smoothstep(.30, .60, h1 * .6 + h0 * .4)); // rubbed shoulders
  { vec3 q = arm > .5 ? P : p; float l = abs(arm * 2. - 1.) * smoothstep(.56, .64, sN(q * .42 + 90.) * .7 + sN(q * 2.7 + 11.) * .3 + (h1 - .5) * .22) * smoothstep(-.35, .15, N.y); c = mix(c, mix(vec3(.55, .56, .36), uTop, .35) * (.8 + .35 * h1), l * .50 * uMossy * (1. - white)); } // a soft bloom of lichen
  if (uUnit > 1.) { // mountains: beds that run through the whole range, meadow where a ledge can hold it, a little snow high up on what lies flat
    float run = sN(vec3(p.x * .035, (p.y + p.x * .05 - p.z * .03 + sN(p * .05) * 1.6) * .85, p.z * .035)); c *= mix(.84, 1.10, smoothstep(.36, .60, run));
    float rag = (sN(p * 1.6) - .5) * .5 + (sN(p * 5.) - .5) * .25; if (arm > 0.) rag = mix(rag, (sN(P * .8) - .5) * .45 + (sN(P * 4.) - .5) * .30 + (sN(P * 17.) - .5) * .22, arm); float lie = sNrm.y + rag, high = p.y * uUnit + rag * 30.;
    c = mix(c, uMoss * mix(vec3(.62 + .5 * sN(p * 3.)), (.42 + .34 * sN(P * 2.3) + .52 * sN(P * vec3(21., 9., 21.))) * mix(vec3(1.), vec3(1.12, .98, .72), sN(P * .35 + 5.)), arm), smoothstep(.52, .68, lie) * smoothstep(118., 88., high) * (1. - white)); c = mix(c, vec3(.86, .91, .98), smoothstep(.50, .62, lie) * max(white, smoothstep(96., 112., high))); }
  if (arm > 0. && uAtmos[0].y > 0.) { float lit = smoothstep(-.15, .45, dot(sNrm, uAtmos[0].xyz)); c *= mix(1., mix(mix(1.45, .85, uAtmos[4].w), mix(.64, .85, uAtmos[4].w), lit), arm); } // close by the sunny side must not burn out nor the other be a hole
  sOpen = mix(.34, 1., s.w); c *= mix(vec3(.56, .52, .66), vec3(1.), s.w);
  float soak = uWet.z > 0. ? smoothstep(uWet.z, uWet.z * .45, distance(p.xz, uWet.xy) + (sN(p * .5) - .5) * 9.) : 0.; c *= mix(vec3(1.), vec3(.42, .47, .58), soak); sRough = mix(1., .46, soak);
  float mo = smoothstep(.50, .74, sNrm.y + ((arm > .5 ? sN(P * 2.1) : sN(p * .9)) - .5) * .55 + (h1 - .5) * .35) * uMossy; mo = max(mo, smoothstep(.50, .66, sN(p * 1.3 + 7.)) * smoothstep(.80, 1.02, s.y + (h0 - .5) * .3) * smoothstep(-.3, .2, N.y) * uMossy * .8); if (own > .5) mo = smoothstep(.50, .74, water * .85 + (sN(p * 1.1) - .5) * .75 + (h1 - .5) * .45) * smoothstep(.15, .45, sNrm.y) * min(1., uMossy * 1.1); c = mix(c, green * (.55 + .65 * mix(h1, .5, white)), mo);
  return c;
}`
export function stoneMaterial(pal: Palette = PALETTES.valley, mossy = 0, wet: readonly number[] = [0, 0, 0], /** real metres to one metre of the stone's pattern: more for mountains */ unit = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), col = (h: string) => ({ value: new THREE.Color(h) }); m.name = 'stone'
  const u = { uTop: col(pal.top), uSide: col(pal.side), uUnder: col(pal.under), uWarm: col(pal.warm), uMoss: col(pal.moss), uMossy: { value: mossy }, uWet: { value: new THREE.Vector3(...wet) }, uUnit: { value: unit } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uGrain: grain, uGrit: grit })
    s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vStone = aStone; vFace = aStone.z; { mat4 sm = modelMatrix;
      #ifdef USE_INSTANCING
      sm = sm * instanceMatrix;
      #endif
      vSP = (sm * vec4(position, 1.)).xyz; vSN = mat3(sm) * normal; }`)
    s.fragmentShader = 'varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + STONE_GLSL + (unit > 1 ? cutGlsl : ''))
      .replace('#include <map_fragment>', (unit > 1 ? 'if (cutStone(vSP)) discard;\n' : '') + 'diffuseColor.rgb = stonePaint(vSP, normalize(vSN), vStone, vFace);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(sNrm, 0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= sOpen; reflectedLight.directDiffuse *= mix(1., sOpen, .5);' + (unit > 1 ? `
      { float nigh = 1. - smoothstep(16., 46., length(cameraPosition - vSP)), dark = 1. - smoothstep(.0, .10, dot(reflectedLight.directDiffuse, vec3(.3, .6, .1))); reflectedLight.indirectDiffuse *= 1. + 1.25 * nigh * dark * smoothstep(.1, .7, sOpen) * (1. - uAtmos[4].w) * vec3(1.06, 1., .88); } // in deep shade the wall across gives light back: one sees the stone one hangs on` : ''))
  }
  m.customProgramCacheKey = () => unit > 1 ? 'mountain stone' : 'stone'; return m
}

/** Turf that lies on stone: sunlit yellow green on top, blue green under the rim. aStone.x climbs from the shade to the light. */
export function turfMaterial(blade = false, light = '#8fb23c', deep = '#2f6a3c') {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: blade ? THREE.DoubleSide : THREE.FrontSide }); m.name = blade ? 'turf blades' : 'turf cushion'; const u = { uLit: { value: new THREE.Color(light) }, uDeep: { value: new THREE.Color(deep) } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, groundUniforms); s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = aStone; vSP = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = 'uniform vec3 uLit, uDeep; varying vec4 vStone; varying vec3 vSP;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_GLSL + cutGlsl + 'float sH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\nfloat sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }')
      
      .replace('#include <map_fragment>', 'if (cutStone(vSP)) discard;\n' + (blade ? '' : 'if (vStone.x < .5 && vStone.x < .02 + .46 * smoothstep(.30, .72, sN(vSP * vec3(1.7, .8, 1.7))) * (.45 + .55 * smoothstep(.2, .8, sN(vSP * vec3(19., 2.2, 19.) + sN(vSP * 3.) * 2.)))) discard; // the rim ends in hanging grass, not in a line\n') + 'float tk = vStone.x + (sN(vSP * vec3(7., 2.5, 7.)) - .5) * .5; vec4 lawn = groundAt(vSP.xz); vec3 lit = mix(uLit, max(lawn.rgb, uLit * .55) * 1.25, .55 * lawn.a); diffuseColor.rgb = mix(uDeep, lit, smoothstep(.0, .95, tk)) * (.82 + .30 * sN(vSP * 1.3) ) * (.9 + .2 * vStone.y) * mix(.6, 1., vStone.w);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal = -normal; // blades are lit as the turf they stand in')
  }
  m.customProgramCacheKey = () => m.name; return m
}
