/** Lake, lower river and the upper river. Refracts the scene, mirrors it, foams at the edges, answers the player's feet. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { HALF, RIVER_W, UPPER_RIVER_W, UPPER_WATER, WATER_LEVEL, WORLD_SIZE, clamp, heightAt, lakeDistAt, riverCurve, riverDistAt, smooth, upperRiverCurve, upperRiverDistAt } from './layout.ts'
import { ATMOS_GLSL, atmosUniform } from './atmos.ts'
import { GI_GLSL, giUniforms } from './gi.ts'
import { SKY_GLSL, skyUniforms } from './sky.ts'
import { detailUniform } from './terrain.ts'
import { valleyCurves } from './backdrop.ts'
import { heightTexture } from './fields.ts'
import { day } from './daylight.ts'
import { WIDE, WIDE_SIZE } from './lands.ts'
import { wideHeights } from './wide/look.ts'
import { uTide, wideWaterMeshes } from './wide/sea.ts'
import { join, Many } from '../core/many.ts'
import { ICE_GLSL, iceUniforms, smallSheet } from './ice.ts'

/** Filled in by the pipeline each frame. */
export const frame = {
  uScene: { value: null as THREE.Texture | null }, uDepth: { value: null as THREE.Texture | null }, uMirror: { value: null as THREE.Texture | null }, uMirrorMat: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 }, uCopyOn: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) }, uNF: { value: new THREE.Vector2(0.1, 1000) },
  /** Called by the first water surface drawn: copies what is under it. */ copy: null as null | (() => void),
}
const RN = 10, ripples = Array.from({ length: RN }, () => new THREE.Vector4(0, 0, -99, 0))
const { copy: _copy, ...frameU } = frame
export const waterUniforms: Record<string, THREE.IUniform> = { ...frameU, ...giUniforms, ...skyUniforms, uAtmos: atmosUniform, uDetail: detailUniform, uHeight: { value: null as THREE.Texture | null }, uTime: { value: 0 }, uSunE: { value: new THREE.Color() }, uRip: { value: ripples }, uFallsAt: { value: new THREE.Vector3(130.2, 0, -117.4) } }

const vert = /* glsl */`attribute vec4 aFlow; varying vec3 vP; varying vec4 vFlow; varying vec4 vMir; varying float vZ; uniform mat4 uMirrorMat;
#ifdef WIDE
uniform float uTide, uTime; attribute float aTide;
#endif
void main(){ vec4 w = modelMatrix * vec4(position, 1.);
#ifdef WIDE
w.y += uTide * aTide + .055 * sin(uTime * .62 + w.x * .045) * step(w.z, 768.) * aFlow.w;
#endif
 vP = w.xyz; vFlow = aFlow; vMir = uMirrorMat * w; vec4 v = viewMatrix * w; vZ = -v.z; gl_Position = projectionMatrix * v; }`
const frag = /* glsl */`precision highp sampler2DArray;
varying vec3 vP; varying vec4 vFlow; varying vec4 vMir; varying float vZ;
uniform sampler2D uScene, uDepth, uMirror, uHeight; uniform sampler2DArray uDetail; uniform float uMirrorOn, uCopyOn, uTime; uniform vec2 uRes, uNF; uniform vec3 uSunE, uFallsAt; uniform vec4 uRip[${RN}];
${ATMOS_GLSL}
${SKY_GLSL}
${GI_GLSL}
float lin(float z){ return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
vec4 W(vec2 uv){ return texture(uDetail, vec3(uv, 5.)); }
#ifdef WIDE
${ICE_GLSL}
#endif
vec4 flowing(vec2 p, vec2 v, float s, float per){ float a = fract(uTime / per), b = fract(a + .5), k = abs(a * 2. - 1.); return mix(W((p - v * a * per) * s), W((p - v * b * per) * s + .37), k); }
void main(){
  #ifdef WIDE
  vec2 p = vP.xz; float bed = max(abs(p.x), abs(p.y)) < ${WIDE_SIZE / 2 - 1}. ? textureLod(uHeight, p / ${WIDE_SIZE}. + .5, 0.).r : -9., dep = vP.y - bed;
  #else
  vec2 p = vP.xz; float bed = LEVEL > 1. ? LEVEL - .5 - vFlow.w : (abs(p.x) < 255. && abs(p.y) < 255. ? textureLod(uHeight, p / ${WORLD_SIZE}. + .5, 0.).r : -1.2), dep = LEVEL - bed;
  #endif

  float dist = length(cameraPosition - vP); vec3 V = (cameraPosition - vP) / dist; vec2 fl = vFlow.xy; float sp = length(fl);
  // surface: slow swell, wavelets, and a fine chop that fades out before it can shimmer
  vec2 wind = vec2(.32, .14);
  vec4 a = flowing(p, fl * 1.1 + wind * .7, .043, 7.), b = flowing(p.yx * vec2(1., -1.), (fl.yx * vec2(1., -1.)) * 1.3 + wind.yx, .13, 5.), c = flowing(p, fl * 1.6 + wind * 1.4, .37, 3.);
  float calm = mix(1., .55, smoothstep(0., .6, uMoonKey)), chop = calm * (.55 + sp * .5);
  vec2 g = ((a.xy - .5) * .55 + vec2(b.y - .5, .5 - b.x) * -.50 + (c.xy - .5) * .45 * exp(-dist * .022)) * chop;
  #ifdef WIDE
  // the open sea: swell, and lines of surf that follow the bottom in, steepen, break and run out as lace
  float foamShade = 1., sea = vFlow.w, surf = 0., crest = 0.; if (sea > .01){
    vec2 q = p + (W(p * .006).xy - .5) * 26.; g += (vec2(.25, 1.) * cos(dot(q, vec2(.045, .19)) + uTime * .8) * .055 + vec2(-.5, .9) * cos(dot(q, vec2(-.13, .24)) + uTime * 1.05) * .045 + vec2(.8, .5) * cos(dot(q, vec2(.33, .21)) + uTime * 1.5) * .03) * sea * exp(-dist * .004) * smoothstep(.2, 2., dep);
    if (dep < 2.4 && dep > -.2 && max(abs(p.x), abs(p.y)) < ${WIDE_SIZE / 2 - 12}.){
      vec2 bg = vec2(textureLod(uHeight, (p + vec2(8., 0.)) / ${WIDE_SIZE}. + .5, 0.).r - textureLod(uHeight, (p - vec2(8., 0.)) / ${WIDE_SIZE}. + .5, 0.).r, textureLod(uHeight, (p + vec2(0., 8.)) / ${WIDE_SIZE}. + .5, 0.).r - textureLod(uHeight, (p - vec2(0., 8.)) / ${WIDE_SIZE}. + .5, 0.).r) / 16.; float steep = length(bg); vec2 up = bg / max(steep, .004);
      float ph = dep * 1.75 + uTime * .105 + (W(p * .0065 + .2).z - .5) * 1.1 + (W(p * .031).z - .5) * .22 + ((W(p * .115 + uTime * .006).z - .5) * .20 + (W(p * .37 - uTime * .011).z - .5) * .13 + (W(p * 1.25 + uTime * .02).z - .5) * .07 * exp(-dist * .05)) /* the front is frayed: fingers, not a cut edge */, id = floor(ph), x = ph - id; float str = smoothstep(.30, .62, W(vec2(dot(p, vec2(up.y, -up.x)) * .006 + id * .37, id * .21)).z) * smoothstep(.006, .026, steep), size = smoothstep(.05, .35, dep) * smoothstep(2.2, 1., dep);
      crest = exp(-x * x * 90.) + exp(-(1. - x) * (1. - x) * 160.); g -= up * (exp(-(1. - x) * (1. - x) * 34.) * .50 - exp(-x * x * 26.) * .20) * str * size * smoothstep(.12, 1.1, dep) * sea; // a wave stands up in deep water; where it runs out it is flat
      float broke = smoothstep(1.25, .75, dep + (W(p * .02 + id * .3).z - .5) * .9); vec4 l1 = W(p * .16 + up * uTime * .05), l2 = W(p * .42 - up * uTime * .04); float lace2 = l1.w * .75 + l2.w * .5;
      float fz = l1.w * .55 + l2.w * .35 + W(p * 1.1 + up * uTime * .06).w * .28, thin = 1. - exp(-x * 4.2); // bubbles: close at the front, holes opening behind it, threads at the end
      surf = (smoothstep(mix(-.10, .62, thin), mix(.42, 1.02, thin), fz) * exp(-x * 2.1) * 1.05 + smoothstep(.93, 1., x) * smoothstep(.55, .95, fz) * .7) * str * broke * smoothstep(-.02, .10, dep); foamShade = mix(.70, 1.04, smoothstep(.25, .95, fz));
      float run = dep + (l1.z - .5) * .10; surf += smoothstep(.10, .02, run) * (.35 + .65 * lace2) * .8; surf *= sea; crest *= str * size; } }
  #endif
  // where something stands in the water (a post, a hull, paws): how near its skin is, in metres, 9 where there is nothing
  float skin = 9.; if (uCopyOn > .5 && dist < 45. && dep > .05){ vec2 u0 = gl_FragCoord.xy / uRes; float zz = lin(textureLod(uDepth, u0, 0.).r) - vZ, own = max(zz, 0.) * V.y; if (own < dep - max(.06, dep * .3)) skin = own * 1.6; // its wet part right behind the surface
    vec2 st = .075 / vZ * vec2(uRes.y / uRes.x, 1.); for (int i = 0; i < 2; i++){ vec2 o = vec2(float(i) * 2. - 1., 0.); float d1 = abs(lin(textureLod(uDepth, clamp(u0 + o * st, .001, .999), 0.).r) - vZ); if (d1 < .13 && zz > d1 + .10) skin = min(skin, .04 + d1 * .5); } } // or beside it
  float fall = length((p - uFallsAt.xz) * vec2(1., 1.)); if (LEVEL < 1. && fall < 30.){ float k = exp(-fall * .13); g += (p - uFallsAt.xz) / max(fall, .5) * sin(fall * 2.4 - uTime * 5.5) * k * .35 + (c.xy - .5) * k * 1.6; }
  float rf = 0.; for (int i = 0; i < ${RN}; i++){ vec4 r = uRip[i]; float age = uTime - r.z; if (age < 3.2 && r.w > 0.){ vec2 q = p - r.xy; float d = length(q), R = .25 + age * 1.15, e = exp(-pow((d - R) * 4.5, 2.)) * r.w * exp(-age * 1.25); g += q / max(d, .05) * sin((d - R) * 15.) * e * .55; rf += e * smoothstep(.9, 0., age); } }
  vec3 N = normalize(vec3(g.x, 1., g.y)), Nf = normalize(vec3(g.x * .6, 1., g.y * .6));
  // light at the surface
  float cl = cloudShade(vP), vis = giSunFar(vP + vec3(0., .4, 0.)) * cl; vec3 sky = giIrradiance(vP + vec3(0., .6, 0.), vec3(0., 1., 0.)) * .3183, sunE = uSunE * vis * .3183;
  #ifdef WIDE
  if (iceHere(vP, dep)) { if (dep < -.02) discard; gl_FragColor = vec4(applyAir(iceColour(vP, V, dist, dep, sky, sunE, uSunE * vis), cameraPosition, vP), 1.); return; }
  #endif
  // what lies beneath
  vec2 uv = gl_FragCoord.xy / uRes; float len = max(dep, .0) / max(V.y, .22); vec3 under; float touch = 9.;
  vec3 K = vec3(.62, .135, .105) * (LEVEL > 1. ? 1.1 : .78);
  if (uCopyOn > .5){
    float z0 = lin(textureLod(uDepth, uv, 0.).r) - vZ; touch = z0 * V.y; vec2 off = Nf.xz * vec2(1., -1.) * clamp(z0 * .5, 0., 1.) * min(.055, .5 / max(vZ, 1.) + .008);
    vec2 u2 = clamp(uv + off, .002, .998); float z1 = lin(textureLod(uDepth, u2, 0.).r) - vZ; if (z1 < .03){ u2 = uv; z1 = z0; } len = max(z1, 0.) * dist / vZ; under = textureLod(uScene, u2, 0.).rgb;
  } else under = mix(vec3(.30, .26, .18), vec3(.12, .15, .09), smoothstep(.5, 3., dep)) * (sunE * .8 + sky);
  vec3 T = exp(-K * len); vec3 body = mix(vec3(.030, .215, .185), vec3(.008, .075, .120), smoothstep(.8, 4.2, dep)); body = mix(body, body.ggg * vec3(.72, .95, 1.), LEVEL < 1. ? .6 * exp(-fall * .05) : 0.); float sss = pow(max(dot(-V, uKeyDir), 0.), 3.);
  body = body * (sky * .95 + sunE * (.42 + .4 * sss) * max(uKeyDir.y + .25, .3)) + vec3(.0, .012, .012) * sunE * dep * .08;
  #ifdef WIDE
  { float mk = max(-vFlow.z, 0.) * smoothstep(5.5, .6, dep); vec3 milk = vec3(.20, .47, .43) * (sky * .95 + sunE * max(uKeyDir.y + .2, .2) * .7); T *= mix(1., exp(-dep * 1.3), mk); body = mix(body, milk, mk * .75); body = mix(body, vec3(.05, .30, .27) * (sky + sunE * .7), clamp(crest, 0., 1.) * .5 * sea); }
  #endif
  if (LEVEL > 1. && LEVEL < 20.) body = mix(body, vec3(.02, .16, .19) * (sky * 1.5 + sunE * .4), .6);
  vec3 col = under * T + body * (1. - T);
  // what it mirrors
  vec3 R = reflect(-V, Nf); R.y = abs(R.y) + .01; vec3 mir;
  #ifdef WIDE
  mir = mix(skyAll(normalize(R)), sky * vec3(.55, .8, .5), smoothstep(.45, .1, R.y) * .6 * max(vFlow.z, 0.));
  #else
  if (uMirrorOn > .5 && LEVEL < 1.){ vec2 m = vMir.xy / vMir.w + Nf.xz * vec2(.05, .16) * smoothstep(.0, 25., dist + 6.); mir = textureLod(uMirror, clamp(m, .002, .998), 0.).rgb; } else mir = mix(skyAll(normalize(R)), sky * vec3(.55, .8, .5), smoothstep(.45, .1, R.y) * .6);
  #endif
  if (LEVEL > 1. && LEVEL < 20.) mir = mix(sky * mix(vec3(.10, .12, .10), vec3(.34, .33, .27), smoothstep(.1, .5, R.y + g.x * .5)), mir, smoothstep(.60, .85, R.y)); // the gorge's basin mirrors its walls
  float nv = max(dot(N, V), 0.), F = .022 + .978 * pow(1. - nv, 5.); F = mix(F, 1., .06) * smoothstep(0., .1, dep + .05); F = min(F * 1.12, .92);
  if (LEVEL < 1.) mir = mix(mir, vec3(dot(mir, vec3(.2126, .7152, .0722))) * vec3(.88, 1.02, 1.08), .55 * (1. - uAtmos[4].w)); // the far bank's flowers must not marble the lake pink
  col = mix(col, mir, F);
  // glitter: sharp facets catching the key light
  vec3 Ns = normalize(vec3(g.x * 1.5 + (c.x - .5) * .5, 1., g.y * 1.5 + (c.y - .5) * .5)), Hh = normalize(V + uKeyDir); float nh = max(dot(Ns, Hh), 0.), gl = pow(nh, 900.) * 9. + pow(nh, 120.) * .5; 
  #ifdef WIDE
  gl *= mix(.22, 1., smoothstep(.05, .9, dep)); // over the shallows one wants to see what lies there
  #endif
  col += uSunE * vis * gl * mix(.5, 1., F) * mix(1., .55, uMoonKey);
  // foam: a lace line that breathes on the shore, streaks in the current, churn under the falls
  vec4 f1 = flowing(p, fl * 1.2 + vec2(.05, .02), .21, 6.), f2 = flowing(p, fl * 1.2 - vec2(.04, .03), .47, 4.); float lace = f1.w * .6 + f2.w * .55, ns = f1.z;
  float sd = min(dep, touch * 1.3 + .22 * smoothstep(.8, 1.5, dep)), br = .05 * sin(uTime * .8 + p.x * .3 + p.y * .23); float shy = smoothstep(.40, .62, W(p * .021 + .3).z + (ns - .5) * .35); if (LEVEL < 1.) shy = max(shy, smoothstep(16., 8., fall)); // the lace comes and goes along the shore
  float edge = smoothstep(.30 + br, .03, sd + (ns - .5) * .62 + .05) * mix(.16, 1., shy); float band = smoothstep(.05, .0, abs(sd - .48 - br * 2. - (ns - .5) * .7)) * .55 * shy;
  if (LEVEL > 1. && LEVEL < 20.) { edge *= .35; band *= .3; }
  float fo = edge * (.45 + .75 * lace) + band * lace; fo += smoothstep(.62, 1.25, lace + ns * .5) * smoothstep(.5, 2.2, sp) * .55 * smoothstep(1.6, .3, dep + (ns - .5)); fo += rf * .22;
  if (LEVEL < 1.) { vec2 fq = p - uFallsAt.xz; float fx = max(abs(dot(fq, vec2(.944, .33))) - 5.5, 0.), fz = dot(fq, vec2(-.33, .944)); fo += exp(-length(vec2(fx, fz)) * .34) * (.75 + 1.1 * lace); } if (LEVEL < 1.) fo += exp(-fall * .20) * (.45 + 1.2 * lace) + exp(-fall * .13) * smoothstep(.50, .70, W((p - uFallsAt.xz) * .045 / (1. + fall * .02) - normalize(p - uFallsAt.xz + 1e-3) * uTime * .035).z + (ns - .5) * .5) * .7; else { fo += vFlow.z * (LEVEL < 20. ? .55 + 1.3 * lace : smoothstep(.25, .95, lace) * .6); float lp = dot(p - vec2(133.2, -125.4), vec2(-.33, .944)); if (abs(dot(p - vec2(133.2, -125.4), vec2(.944, .33))) < 8. && lp > -4.6 + (ns - .5) * 1.6) discard; } // the falls' own sheet takes over before the brink
  #ifdef WIDE
  if (p.y > 256. && vP.y < .2) fo *= .10; // the marsh is still: no surf at its edges
  fo = mix(fo * smoothstep(1.6, .4, dep), surf, sea);
  #endif
  if (skin < 1.) { float sk = skin + (c.z - .5) * .07 + .012 * sin(uTime * 1.6 + p.x * 5. + p.y * 4.); col *= 1. - .34 * smoothstep(.20, .04, sk); fo = max(fo, smoothstep(.085, .035, sk) * (.30 + .55 * lace)); } // a soft dark rim with a broken thread of foam in it
  fo = clamp(fo, 0., 1.) * smoothstep(-.02, .03, dep); col = mix(col, vec3(.80, .86, .88) * (sky * .95 + sunE * max(uKeyDir.y * .8 + .12, .16)) 
  #ifdef WIDE
    * vec3(foamShade * .90, foamShade * .93, mix(foamShade, 1., .35) * .96)
  #endif
    , fo * .9);
  float al = uCopyOn > .5 ? 1. : max(clamp(1. - exp(-dep * 1.6), 0., 1.), fo);
  #ifdef WIDE
  al *= smoothstep(-.005, .085, min(dep, uCopyOn > .5 ? touch * max(V.y, .12) : 9.) + (ns - .5) * .06 * smoothstep(0., .03, touch)); // on level sand the sheet runs out to nothing: its own triangles are never the edge
  #endif
  gl_FragColor = vec4(applyAir(col, cameraPosition, vP), al);
}`
/** The outer lands' water: its height is the mesh's own, its bed comes from the wide map. */
const wideMaterial = () => new THREE.ShaderMaterial({ name: 'water wide', vertexShader: '#define WIDE\n' + vert, fragmentShader: '#define WIDE\n#define LEVEL 0.0\n' + frag, uniforms: { ...waterUniforms, ...iceUniforms, uHeight: { value: wideHeights() }, uTide }, transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false })
export const material = (level: number) => { const m = new THREE.ShaderMaterial({ name: 'water' + level, vertexShader: vert, fragmentShader: `#define LEVEL ${level.toFixed(1)}\n` + frag, uniforms: waterUniforms, transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false }); return m }

function sheet(level: number, step: number, inside: (x: number, z: number) => boolean, flow: (x: number, z: number, o: number[]) => void, strips: { c: readonly (readonly [number, number])[]; w: number; v: number }[]) {
  const P: number[] = [], F: number[] = [], I: number[] = [], id = new Map<number, number>(), o = [0, 0, 0, 0]
  const v = (i: number, j: number) => { const k = j * 1000 + i; let n = id.get(k); if (n === undefined) { const x = i * step - HALF, z = j * step - HALF; n = P.length / 3; id.set(k, n); P.push(x, level, z); flow(x, z, o); F.push(...o) } return n }
  const N = WORLD_SIZE / step
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * step - HALF, z = j * step - HALF; if (!inside(x + step / 2, z + step / 2)) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d) }
  for (const s of strips) for (let i = 0; i < s.c.length; i++) { const a = s.c[Math.max(0, i - 1)], b = s.c[Math.min(s.c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, n = P.length / 3; for (const e of [-1, 1]) { P.push(s.c[i][0] - tz * s.w * e, level, s.c[i][1] + tx * s.w * e); F.push(tx * s.v, tz * s.v, 0, 1) } if (i) I.push(n - 2, n - 1, n, n - 1, n + 1, n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g
}
const tangent = (c: readonly (readonly [number, number])[], x: number, z: number, o: number[]) => { let m = 1e9, k = 0; for (let i = 0; i < c.length; i++) { const d = (c[i][0] - x) ** 2 + (c[i][1] - z) ** 2; if (d < m) { m = d; k = i } } const a = c[Math.max(0, k - 1)], b = c[Math.min(c.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o[0] = (b[0] - a[0]) / l; o[1] = (b[1] - a[1]) / l }
export const waterMeshes: THREE.Mesh[] = []
export function createWater(ctx: Ctx) {
  waterUniforms.uHeight.value = heightTexture(); waterUniforms.uTime = ctx.uniforms.uTime
  const low = (x: number, z: number, s: number, lv: number) => { for (let j = -s; j <= s; j++) for (let i = -s; i <= s; i++) if (heightAt(x + i, z + j) < lv + 0.12) return true; return false }
  const lake = sheet(WATER_LEVEL, 4, (x, z) => low(x, z, 2, 0), (x, z, o) => { const rd = riverDistAt(x, z); o[0] = o[1] = o[2] = o[3] = 0; if (rd < 16) { tangent(riverCurve, x, z, o); const s = 1.25 * smooth(16, 4, rd) * smooth(-14, 6, lakeDistAt(x, z)); o[0] *= s; o[1] *= s } }, WIDE ? [] : [{ c: valleyCurves.south.filter(p => p[1] > 252 && p[1] < 700), w: RIVER_W + 5, v: 1.25 }])
  const upper = sheet(UPPER_WATER, 2, (x, z) => {
    if (x <= 118 || upperRiverDistAt(x, z) >= UPPER_RIVER_W + 6) return false
    // At Veil Falls the channel bends east. A straight cut across both wings of the
    // cliff used to leave a staircase of missing water right across the river bed.
    const side = (x - 133.2) * 0.944 + (z + 125.4) * 0.33, out = (z + 125.4) * 0.944 - (x - 133.2) * 0.33
    const lip = side < -6.5 ? -12 : side > 6.5 ? -3 : -1.6
    return out < lip && low(x, z, 1, UPPER_WATER) && heightAt(x, z) > 22
  }, (x, z, o) => { tangent(upperRiverCurve, x, z, o); const s = 1.3 + 1.2 * smooth(160, 132, x); o[0] *= s; o[1] *= s; o[2] = smooth(142, 129, x) * 0.6; o[3] = clamp(29.5 - heightAt(x, z), -0.5, 3) }, [{ c: valleyCurves.east.filter(p => p[0] > 254), w: UPPER_RIVER_W + 4, v: 1.3 }])
  for (const [g, l] of [[lake, 0], [upper, 30]] as const) {
    const m = new THREE.Mesh(g, material(l)); m.renderOrder = -100; m.name = 'water'; m.userData.noReflect = true; m.matrixAutoUpdate = false
    m.onBeforeRender = () => frame.copy?.(); ctx.spaces.world.scene.add(m); waterMeshes.push(m)
  }
}
/** Sea, streams and pools of the outer lands: a loading step of its own. */
export function createWideWater(ctx: Ctx) {
  const mat = wideMaterial(); const tiles = wideWaterMeshes(ctx, () => mat), { g, from } = join(tiles.map(m => m.geometry)), all = new Many(g, mat, tiles.map((m, i) => ({ sph: m.geometry.boundingSphere!, lv: [[from[i], m.geometry.index!.count]] })), () => 0, () => ctx.cam.camera), list = all.onBeforeRender
  // sea and streams share one material, so all their tiles are one call; each is still left out when it is not in view
  for (const m of tiles) m.removeFromParent(); all.name = 'water wide'; all.renderOrder = -100; all.userData.noReflect = true; all.matrixAutoUpdate = false; ctx.spaces.world.scene.add(all)
  all.onBeforeRender = (r, s, cam) => { frame.copy?.(); list(r, s, cam) }; waterMeshes.push(all); ctx.spaces.world.scene.add(smallSheet(mat))
}
let rk = 0; const lastP = new THREE.Vector2(1e9, 0)
/** Drop a ring on the water. Used by feet, fish, thrown things. */
export function ripple(x: number, z: number, strength = 1) { ripples[rk = (rk + 1) % RN].set(x, z, waterUniforms.uTime.value, strength) }
export function updateWater(ctx: Ctx, _dt: number) {
  waterUniforms.uSunE.value.copy(day.key).multiplyScalar(day.keyI)
  const p = ctx.player.position, w = ctx.space.waterAt(p.x, p.z)
  if (w > -1e9 && p.y < w + 0.15) { const d = Math.hypot(p.x - lastP.x, p.z - lastP.y); if (d > 0.55) { ripple(p.x, p.z, clamp(0.35 + ctx.player.velocity.length() * 0.14, 0.3, 1)); lastP.set(p.x, p.z) } else if (ctx.time % 1.4 < _dt) ripple(p.x, p.z, 0.3) }
}
