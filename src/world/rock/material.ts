/** Painted stone: three values by the way a face looks, a soft climb from a cool dark foot to a pale top, worn edges that catch light, a few broad strokes. */
import * as THREE from 'three'

export interface Palette { top: string; side: string; under: string; warm: string; moss: string }
export const PALETTES = {
  valley: { top: '#f0dfc4', side: '#a48f8e', under: '#63587c', warm: '#c2906c', moss: '#6f9a34' },
  chalk: { top: '#f4efe2', side: '#d5d0c8', under: '#9fa3b8', warm: '#dcc9a6', moss: '#8aa84a' },
  amber: { top: '#e8b182', side: '#c0704a', under: '#7a4152', warm: '#d98a4e', moss: '#a9a24a' },
  heath: { top: '#9c98a0', side: '#6c6876', under: '#45425a', warm: '#83707a', moss: '#7d8a45' },
  elder: { top: '#b3b79a', side: '#7d8574', under: '#4b5866', warm: '#8f8260', moss: '#4f8a34' },
  whitecap: { top: '#d5dde6', side: '#94a1b4', under: '#5d6688', warm: '#a59da6', moss: '#e9f1f8' },
} satisfies Record<string, Palette>

export const STONE_GLSL = /* glsl */`
float sH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }
uniform vec3 uTop, uSide, uUnder, uWarm, uMoss; uniform float uMossy;
vec3 sNrm; float sOpen;
/** p in metres on the stone, N where the face looks, s = wear, height 0..1, face number, openness */
vec3 stonePaint(vec3 p, vec3 N, vec4 s){
  // brush strokes: long and slanting, one or two to a face, with one firm edge
  vec3 q = vec3(p.x + p.y * .55, p.y - p.x * .30 - p.z * .25, p.z + p.y * .4); q += (sN(p * .9 + 4.) - .5) * .9;
  float broad = sN(q * vec3(.55, 1.15, .55)), mid = sN(q * vec3(1.5, 4.2, 1.5) + 40.), grain = sN(p * 21.);
  float up = N.y + (mid - .5) * .16;
  vec3 c = mix(uUnder, uSide, smoothstep(-.55, .12, up)); c = mix(c, uTop, smoothstep(.22, .80, up));
  c = mix(c, uWarm, smoothstep(.45, .75, sN(p * .16 + 31.)) * .42);
  c *= .92 + .16 * s.z; // each face a shade of its own
  c *= mix(.86, 1.06, smoothstep(.40, .60, broad)); c *= .975 + .05 * grain;
  // pale paint dragged over the top edge and left ragged where the brush ran dry, falling with the stone
  vec3 f = vec3(p.x + p.y * .16, p.y, p.z + p.y * .10); float dry = sN(f * vec3(1.7, .75, 1.7) + 7.) * .70 + sN(f * vec3(7., 1.6, 7.) + 3.) * .30;
  float spill = smoothstep(.0, .10, s.y - 1.16 + dry * .62 + broad * .30); c = mix(c, mix(uTop, uSide, .22), spill * .72 * smoothstep(-.45, -.05, N.y));
  c = mix(c, c * vec3(.80, .77, .90), smoothstep(.56, .64, dry) * (1. - spill) * .55 * smoothstep(.7, .3, N.y)); // and a few dry darker strokes below
  c = mix(c * vec3(.62, .60, .80), c, smoothstep(-.05, .60, s.y + (broad - .5) * .2)); // cool, darker foot
  // one or two long cracks: straight runs with a few kinks, open in the middle and closed at the ends
  { vec3 k = p * .62; float z1 = abs(fract(k.y * .9 + .2 * sN(k * 2.)) - .5) * .5, l1 = k.x * .8 + k.z * .75 + z1 + sN(k * .7 + 3.) * 1.3, d1 = abs(fract(l1 * .42) - .5) / .42, run = smoothstep(.50, .66, sN(k * .8 + 17.)) * (1. - s.x);
    float w = .014 + .030 * run; c *= mix(vec3(1.), vec3(.40, .36, .50), smoothstep(w, w * .35, d1) * run); c *= 1. + .16 * smoothstep(w * 3.6, w * 1.4, d1) * smoothstep(w * .9, w * 1.3, d1) * run; }
  c = mix(c, uTop * 1.12, s.x * s.x * .62 * smoothstep(-.5, .35, N.y) * (.45 + .9 * smoothstep(.3, .7, mid))); // the worn edge
  sOpen = mix(.30, 1., s.w); c *= mix(vec3(.42, .38, .52), vec3(1.), s.w);
  float mo = smoothstep(.62, .80, N.y + (broad - .5) * .55 + (mid - .5) * .25) * uMossy; c = mix(c, uMoss * (.72 + .5 * mid), mo);
  sNrm = normalize(N + vec3(broad - .5, (mid - .5) * .6, sN(q * 1.1 + 9.) - .5) * .20 * (1. - s.x));
  return c;
}`
export function stoneMaterial(pal: Palette = PALETTES.valley, mossy = 0) {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0 }), col = (h: string) => ({ value: new THREE.Color(h) }); m.name = 'stone'
  const u = { uTop: col(pal.top), uSide: col(pal.side), uUnder: col(pal.under), uWarm: col(pal.warm), uMoss: col(pal.moss), uMossy: { value: mossy } }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = 'attribute vec4 aStone; varying vec4 vStone; varying vec3 vSP, vSN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vStone = aStone; { mat4 sm = modelMatrix;
      #ifdef USE_INSTANCING
      sm = sm * instanceMatrix;
      #endif
      vSP = (sm * vec4(position, 1.)).xyz; vSN = mat3(sm) * normal; }`)
    s.fragmentShader = 'varying vec4 vStone; varying vec3 vSP, vSN;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + STONE_GLSL)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = stonePaint(vSP, normalize(vSN), vStone);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(sNrm, 0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= sOpen; reflectedLight.directDiffuse *= mix(1., sOpen, .5);')
  }
  m.customProgramCacheKey = () => 'stone'; return m
}
