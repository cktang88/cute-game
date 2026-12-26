/** Painted stone: three values by the way a face looks, a soft climb from a cool dark foot to a pale top, worn edges that catch light, a few broad strokes. */
import * as THREE from 'three'
import { ATMOS_GLSL } from '../atmos.ts'
import { GROUND_GLSL, groundUniforms } from '../groundcolor.ts'

export interface Palette { top: string; side: string; under: string; warm: string; moss: string }
export const PALETTES = {
  valley: { top: '#ddd4c3', side: '#a09a99', under: '#5c5f80', warm: '#b3a08a', moss: '#5f8030' },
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
/** Where the mason's chisel went: a plane broken into flat scales wider than high. xy tilt of this scale, z its number, w metres to the next scale; sCrack 1 where that border is an open crack. */
float sCrack;
float s2(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 scales(vec2 q){
  vec2 i = floor(q), f = fract(q), a = vec2(9.), b = vec2(9.), ia = i, ib = i; float da = 99., db = 99.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), k = i + g, r = g + .08 + .84 * vec2(s2(k), s2(k + 57.3)) - f; float d = dot(r, r); if (d < da) { db = da; b = a; ib = ia; da = d; a = r; ia = k; } else if (d < db) { db = d; b = r; ib = k; } }
  sCrack = step(.80, s2(ia + ib + 11.)); float e = dot(.5 * (a + b), normalize(b - a + 1e-5)); vec3 ka = vec3(s2(ia + 23.) - .5, s2(ia + 71.) - .5, s2(ia + 5.1)), kb = vec3(s2(ib + 23.) - .5, s2(ib + 71.) - .5, s2(ib + 5.1)); return vec4(mix((ka + kb) * .5, ka, smoothstep(.0, .13, e)), e); // one scale rolls over into the next
}
vec3 sNrm; float sOpen, sRough;
/** p in metres on the stone, N where the face looks, s = wear, height 0..1, face number, openness */
vec3 stonePaint(vec3 p, vec3 N, vec4 s, float tone){
  // strokes run along each plane, every plane its own way; nothing crosses an edge
  float turn = (tone - .5) * 1.7; vec3 q = vec3(p.x * cos(turn) + p.y * sin(turn), p.y * cos(turn) - p.x * sin(turn), p.z + p.y * sin(turn) * .6); q += (sN(p * .5 + 4.) - .5) * .22;
  float mid = sN(q * vec3(1.9, .42, 1.9) + tone * 41.), dry = sN(q * vec3(5.2, .9, 5.2) + tone * 17.), grain = sN(p * 23.);
  vec3 gN = normalize(vPlane); float plane_ = smoothstep(.985, .999, dot(gN, N)); // worn edges carry no scales
  vec3 T = normalize(cross(vec3(.02, 1., .05), gN)), B = normalize(cross(gN, T)); vec2 at = vec2(dot(p, T), dot(p, B)) + (vec2(sN(p * 1.3), sN(p * 1.3 + 40.)) - .5) * .30 + tone * 91.;
  vec4 big = scales(at * vec2(.52, .80)); float gap = big.w / .66, crack = sCrack; vec4 fine = scales(at * vec2(1.7, 2.5) + 7.); float flat_ = (1. - s.x) * plane_, px = length(fwidth(at)), near = smoothstep(.16, .03, px), some = smoothstep(.40, .62, sN(p * .55 + 12.));
  vec2 tilt = big.xy * .62 + fine.xy * .30 * some * near;
  vec3 c = mix(uUnder, uSide, smoothstep(-.42, .0, N.y)); c = mix(c, uTop, smoothstep(.20, .58, N.y));
  c = mix(c, uWarm, smoothstep(.45, .75, sN(p * .16 + 31.)) * .40);
  c *= .76 + .44 * tone; // each plane one clear value of its own
  c *= (1. + (big.z - .5) * .09 * flat_ + (fine.z - .5) * .03 * some * near) * mix(.98, 1.02, smoothstep(.38, .62, mid)) * mix(.985, 1.015, smoothstep(.4, .6, dry)) * (.98 + .04 * grain);
  c *= mix(.94, 1.10, smoothstep(.45, 1., s.y)); c = mix(c * mix(vec3(.66, .66, .82), vec3(.60, .74, .56), smoothstep(.16, .0, s.y) * .7), c, smoothstep(-.02, .46, s.y)); // light above, cool below, green thrown up from the grass at the very foot
  if (uAtmos[0].y > 0.) c *= mix(vec3(.74, .74, .92), vec3(1.10, 1.07, 1.0), smoothstep(-.12, .30, dot(N, uAtmos[0].xyz))); // a painter's shade side: cool and clearly darker
  c = mix(c, uTop * 1.06, s.x * .55 * smoothstep(-.5, .35, N.y) * smoothstep(.25, .65, dry * .6 + mid * .4)); // the worn edge, broken where the brush ran dry
  c = mix(c, uTop, smoothstep(.90, .985, s.y + (big.z - .5) * .10) * .34 * step(-.1, N.y)); // the top of every block is rubbed pale, scale by scale
  // here and there one long crack that jumps from corner to corner, and a soft bloom of lichen
  { float step_ = at.y * .9, k = floor(step_), zig = mix(s2(vec2(k, 3.)), s2(vec2(k + 1., 3.)), step_ - k) - .5, m = at.x + zig * 1.5, cell = floor(m / 6.4), d = abs(m - (cell + .5) * 6.4), on = step(.68, s2(vec2(cell, 8.))) * smoothstep(.44, .54, sN(p * .33 + 60.)) * flat_, ww = max(.035 * smoothstep(.44, .62, sN(p * .33 + 60.)), px * .8);
    c = mix(c, uTop, on * smoothstep(ww * 3.4, ww * 1.2, m - (cell + .5) * 6.4) * step(0., m - (cell + .5) * 6.4) * .12); c *= mix(vec3(1.), vec3(.36, .32, .46), on * smoothstep(ww, ww * .3, d)); }
  { float l = smoothstep(.62, .72, sN(p * .42 + 90.) + (sN(p * 3.1) - .5) * .22) * smoothstep(-.35, .15, N.y); c = mix(c, mix(vec3(.55, .56, .36), uTop, .35) * (.8 + .35 * mid), l * .42 * uMossy); }
  sOpen = mix(.30, 1., s.w); c *= mix(vec3(.42, .38, .52), vec3(1.), s.w);
  float soak = uWet.z > 0. ? smoothstep(uWet.z, uWet.z * .45, distance(p.xz, uWet.xy) + (sN(p * .5) - .5) * 9.) : 0.; c *= mix(vec3(1.), vec3(.42, .47, .58), soak); sRough = mix(.93, .42, soak);
  float mo = smoothstep(.62, .80, N.y + (sN(p * .9) - .5) * .5 + (mid - .5) * .3) * uMossy; mo = max(mo, smoothstep(.45, .6, sN(p * 2.1)) * smoothstep(.45, .55, big.z) * smoothstep(.84, .96, s.y + fine.x * .16) * uMossy * .75 * smoothstep(-.2, .1, N.y)); // moss creeps down from the sod, one scale at a time
  c = mix(c, uMoss * (.62 + .5 * mid), mo);
  sNrm = normalize(N + (T * tilt.x + B * tilt.y) * flat_ + vec3(mid - .5, 0., sN(q * vec3(1.6, .5, 1.6) + 9.) - .5) * .08 * (1. - s.x));
  return c;
}`
export function stoneMaterial(pal: Palette = PALETTES.valley, mossy = 0, wet: readonly number[] = [0, 0, 0]) {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0 }), col = (h: string) => ({ value: new THREE.Color(h) }); m.name = 'stone'
  const u = { uTop: col(pal.top), uSide: col(pal.side), uUnder: col(pal.under), uWarm: col(pal.warm), uMoss: col(pal.moss), uMossy: { value: mossy }, uWet: { value: new THREE.Vector3(...wet) } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace; flat varying vec3 vPlane;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vStone = aStone; vFace = aStone.z; { mat4 sm = modelMatrix;
      #ifdef USE_INSTANCING
      sm = sm * instanceMatrix;
      #endif
      vSP = (sm * vec4(position, 1.)).xyz; vSN = mat3(sm) * normal; vPlane = vSN; }`)
    s.fragmentShader = 'varying vec4 vStone; varying vec3 vSP, vSN; flat varying float vFace; flat varying vec3 vPlane;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + STONE_GLSL)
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
      
      .replace('#include <map_fragment>', (blade ? '' : 'if (vStone.x < .5 && vStone.x < .02 + .46 * smoothstep(.30, .72, sN(vSP * vec3(1.7, .8, 1.7))) * (.45 + .55 * smoothstep(.2, .8, sN(vSP * vec3(19., 2.2, 19.) + sN(vSP * 3.) * 2.)))) discard; // the rim ends in hanging grass, not in a line\n') + 'float tk = vStone.x + (sN(vSP * vec3(7., 2.5, 7.)) - .5) * .5; vec4 lawn = groundAt(vSP.xz); vec3 lit = mix(uLit, max(lawn.rgb, uLit * .55) * 1.25, .55 * lawn.a); diffuseColor.rgb = mix(uDeep, lit, smoothstep(.0, .95, tk)) * (.82 + .30 * sN(vSP * 1.3) ) * (.9 + .2 * vStone.y) * mix(.6, 1., vStone.w);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal = -normal; // blades are lit as the turf they stand in')
  }
  m.customProgramCacheKey = () => m.name; return m
}
