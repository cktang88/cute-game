/**
 * SNOW AS A STUFF, for the ground (terrain.ts) and for things made of it.
 *
 *   snowStuff(o?)      a material that looks like the snow one stands on: colour, grain, blue shade, glitter. For balls, snowmen, heaps.
 *                      Grain and flakes sit on the thing, not in the world: they roll with a ball. Scale by the object's own matrix is followed.
 *                      o.packed 0..1: how hard it has been pressed (less grain, bluer, fewer flakes); o.lumps metres: how far the hand-sized dents go.
 *                      Same settings share one material.
 */
import * as THREE from 'three'
import { ATMOS_GLSL } from './atmos.ts'

export const GLINT_GLSL = /* glsl */`/** Glitter: single flakes that lie fixed in the world. Each has a tilt of its own and lights up slowly as one passes, so it neither swims nor flickers; far off, fewer and larger ones stand for many. */
float glint(vec2 p, vec3 H, float dist){ float o = log2(max(dist * .0034, .011)), o0 = floor(o), f = o - o0, s = 0.; for (int k = 0; k < 2; k++){ float c = exp2(o0 + float(k)); vec2 q = p / c, i = floor(q); i = mod(i, 4096.); float r = aHash(i + .5); if (r < mix(.50, .62, smoothstep(5., 14., dist))) continue; float r1 = aHash(i + 17.3), r2 = aHash(i + 53.9);
  vec2 d = fract(q) - vec2(.3 + .4 * r1, .3 + .4 * r2); vec3 n = normalize(vec3((r1 - .5) * 1.5, 1., (r2 - .5) * 1.5)); s += smoothstep(.27, .08, length(d)) * smoothstep(.945, .995, dot(n, H)) * (r - .42) * 1.8 * (k == 0 ? 1. - f : f); } return s; }
`
/** Snow is not white. Light enters it and comes out again further on: lit faces are cream (apricot under a low sun), what turns away goes blue-violet by itself, hollows keep some blue light, and white is left to the glitter. */
export const snowLight = (at: string) => /* glsl */`
if (tSnow > .01){ vec3 snL = uAtmos[0].xyz, snV = normalize(cameraPosition - vW); float snD = distance(cameraPosition, vW), snN = dot(tNrm, snL), snA = max(dot(diffuseColor.rgb, vec3(.333)), .01), snS = dot(reflectedLight.directDiffuse, vec3(.333)) / snA, day = 1. - uAtmos[4].w;
  float snF = smoothstep(snL.y - .34, snL.y + .20, snN); vec3 snK = mix(vec3(.62, .76, 1.06), mix(vec3(1.03, 1.02, 1.16), vec3(1.03, .985, .90), smoothstep(.25, .65, snL.y)), smoothstep(.10, .62, snF)) * mix(.50, 1.16, snF); // measured against level ground: what leans to the sun is cream, what leans away blue, at any height of the sun
  reflectedLight.directDiffuse *= mix(vec3(1.), mix(vec3(1.), snK, day), tSnow);
  vec3 snI = reflectedLight.indirectDiffuse; float snG = dot(snI, vec3(.2126, .7152, .0722)); snI = mix(snI, snG * mix(vec3(.76, .92, 1.42), vec3(.76, .93, 1.52), day), .82 * (1. - .55 * min(uAtmos[24].z, 1.))) * (.72 + .45 * max(dot(tNrm, vec3(0., 1., 0.)), 0.)); snI += snI * vec3(-.10, .05, .35) * tTrod; snI *= mix(vec3(1.), vec3(.90, .96, .88), min(uAtmos[24].z, 1.)); // under the aurora the violet steps back, so that its green can be seen on the snow
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, snI, tSnow);
  float snQ = glint(${at}, normalize(snV + snL), snD) * (1. - .8 * tTrod) * smoothstep(60., 25., snD); reflectedLight.directSpecular += snQ * tSnow * vec3(1., .97, .92) * (.25 + 2.2 * snS) * mix(2.4, 3.4, day);
}`
const made = new Map<string, THREE.MeshStandardMaterial>()
export function snowStuff(o: { packed?: number; lumps?: number } = {}) {
  const packed = o.packed ?? 0.4, lumps = o.lumps ?? 0.012, key = `snow stuff ${packed.toFixed(2)} ${lumps.toFixed(4)}`, had = made.get(key); if (had) return had
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 }); m.name = 'snow stuff'; made.set(key, m)
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vSo, vW, vSn;\n' + s.vertexShader.replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
{ mat4 sm = modelMatrix;
  #ifdef USE_INSTANCING
  sm = modelMatrix * instanceMatrix;
  #endif
  #ifdef USE_BATCHING
  sm = modelMatrix * batchingMatrix;
  #endif
  vec3 sc = vec3(length(sm[0].xyz), length(sm[1].xyz), length(sm[2].xyz)); vSo = position * sc; vSn = normal / sc; vW = (sm * vec4(transformed, 1.)).xyz; }`)
    s.fragmentShader = 'varying vec3 vSo, vW, vSn;\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + GLINT_GLSL + /* glsl */`
vec3 tNrm; float tSnow = 1., tTrod = ${(packed * 0.45).toFixed(3)}; vec2 sAt;
float sH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(sH(i), sH(i + vec3(1,0,0)), f.x), mix(sH(i + vec3(0,1,0)), sH(i + vec3(1,1,0)), f.x), f.y), mix(mix(sH(i + vec3(0,0,1)), sH(i + vec3(1,0,1)), f.x), mix(sH(i + vec3(0,1,1)), sH(i + vec3(1,1,1)), f.x), f.y), f.z); }
/** Metres it stands out: dents of the hand, crumbs, grain. */
float snowSkin3(vec3 p, float near){ return ${lumps.toFixed(4)} * (sN(p * 7.) + .35 * sN(p * 17.)) + near * ${(0.0055 - 0.003 * packed).toFixed(4)} * sN(p * 46.) + near * ${(0.0028 - 0.0012 * packed).toFixed(4)} * sN(p * 120.); }
`)
      .replace('#include <map_fragment>', /* glsl */`{ float sD = distance(cameraPosition, vW); vec3 a = abs(vSn); sAt = a.y >= a.x && a.y >= a.z ? vSo.xz : a.x > a.z ? vSo.zy + 50. : vSo.xy + 90.; float c = sN(vSo * 9.) * .6 + sN(vSo * 31.) * .4;
  diffuseColor.rgb = mix(vec3(.52, .60, .73), vec3(.66, .71, .78), smoothstep(.25, .75, c)) * mix(1., .90 + .20 * sN(vSo * 58.), smoothstep(12., 4., sD)) * mix(vec3(1.), vec3(.90, .94, 1.), tTrod); }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
{ float sD = distance(cameraPosition, vW), near = smoothstep(11., 3., sD); if (sD < 45.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), px = dFdx(vSo), py = dFdy(vSo); float h0 = snowSkin3(vSo, near), hx = snowSkin3(vSo + px, near) - h0, hy = snowSkin3(vSo + py, near) - h0; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (hx * r1 + hy * r2); float l = length(gr), lim = abs(dt) * .7; if (l > lim) gr *= lim / l; normal = normalize(abs(dt) * normal - gr * smoothstep(45., 25., sD)); }
  tNrm = normalize((vec4(normal, 0.) * viewMatrix).xyz); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + snowLight('sAt') + /* glsl */`
{ float back = max(-dot(tNrm, uAtmos[0].xyz), 0.), rim = 1. - abs(dot(normalize(vViewPosition), normal)), low = smoothstep(.55, .12, uAtmos[0].y); // light goes some way into it: what the sun is behind stays pale, warm at the thin edge
  reflectedLight.indirectDiffuse *= 1.12 + low * (.75 + vec3(.55, .28, .05) * rim * (.4 + back)); }`)
  }
  m.customProgramCacheKey = () => key; return m
}
