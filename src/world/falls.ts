/** Veil Falls: overlapping sheets that accelerate as they drop, fraying into spray, over mossy boulders, with mist and a real 42 degree rainbow. */
import { pastHills } from './wide/hills.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GORGE, UPPER_WATER, fbm, heightAt, noise, pathDist, rng, smooth } from './layout.ts'
import { ATMOS_GLSL } from './atmos.ts'
import { GI_GLSL } from './gi.ts'
import { waterUniforms } from './water.ts'
import { fusable } from '../core/fuse.ts'
import { shadowProxy, shadowRule } from './sun.ts'
import { terrainMaterial } from './terrain.ts'
import { NOISE_GLSL } from './gpu.ts'
import { settle, tendRock } from './rock/cliff.ts'
import { createCliffs } from './cliffs.ts'
import { createThread } from './thread.ts'

const LIP = new THREE.Vector2(133.2, -125.4), OUT = new THREE.Vector2(-0.33, 0.944), SIDE = new THREE.Vector2(0.944, 0.33), G = 9.8
export const FALLS_BASE = new THREE.Vector3(130.4, 0, -117.6)

const HEAD = /* glsl */`precision highp sampler2DArray; uniform sampler2DArray uDetail; uniform float uTime; uniform vec3 uSunE, uKeyDir;
${ATMOS_GLSL}
${GI_GLSL}
`
export const sheetVert = /* glsl */`attribute vec4 aFall; varying vec3 vP, vN; varying vec4 vF; varying vec2 vUv; uniform float uTime;
void main(){ vUv = uv; vF = aFall; vec3 p = position; float w = aFall.x; p += normal * (sin(p.y * .55 + uTime * 3.1 + uv.x * 9.) * .10 + sin(p.y * 1.3 + uTime * 5.3 + uv.x * 23.) * .05) * smoothstep(0., .6, w); vP = p; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
// aFall: x = seconds since the lip, y = metres dropped / total, z = seed
export const sheetFrag = /* glsl */`${HEAD} varying vec3 vP, vN; varying vec4 vF; varying vec2 vUv; uniform float uOpen, uWide; uniform sampler2D uDepth; uniform vec2 uRes, uNF; uniform float uCopyOn;
vec4 D(vec2 u){ return texture(uDetail, vec3(u, 5.)); }
void main(){
  float s = vF.z, x = (vUv.x - .5) * uWide, t = vF.x - uTime, dr = vF.y; float wob = (D(vec2(x * .03 + s, t * .11)).z - .5) * (.6 + 1.6 * dr);
  // in fall-time the pattern moves at constant speed, so on screen it stretches as the water speeds up
  float a = D(vec2((x + wob) * .19 + s, t * .34)).z, b = D(vec2((x + wob) * .43 + s * 3., t * .72)).z, c = D(vec2((x + wob * .5) * .95 + s * 5., t * 1.5)).z, web = D(vec2((x + wob) * .33 + s, t * .33 + .2)).w;
  float body = a * .5 + b * .35 + c * .25; float edge = 1. - pow(abs(vUv.x - .5) * 2., 3.) ; float fray = mix(.50, .62, dr) + uOpen;
  float den = smoothstep(fray - .20, fray + .20, body * (.72 + .42 * edge) + (1. - smoothstep(0., .22, vF.x)) * .5 + vF.w * .22); den *= smoothstep(.05, .62, edge + (b - .5) * 1.1 + (a - .5) * .8); den *= smoothstep(.02, .42, edge + (c - .5) * .3) * smoothstep(0., .1, edge);
  if (uCopyOn > .5){ float zz = textureLod(uDepth, gl_FragCoord.xy / uRes, 0.).r, me = gl_FragCoord.z; // low keeps no copy of depth, so there it meets rock with a plain edge
    zz = uNF.x * uNF.y / (uNF.y - zz * (uNF.y - uNF.x)); me = uNF.x * uNF.y / (uNF.y - me * (uNF.y - uNF.x)); float gap = zz - me;
    #ifdef THREAD
    den *= smoothstep(0., .16, gap + (b - .5) * .12);
    #else
    den *= mix(smoothstep(.05, 1.5, gap + (b - .5) * 1.6), smoothstep(0., .22, gap + (b - .5) * .2), smoothstep(.55, .97, edge));
    #endif
  } // thins to spray where it slides over rock
  #ifdef THREAD
  float lat = (vUv.x - .5) * 9.4;
  #else
  float lat = dot(vP.xz - vec2(133.2, -125.4), vec2(.944, .33));
  #endif
  float rope = D(vec2(lat * .085 + dr * .03 + .31, dr * .16 + uTime * .004)).z; den *= mix(1., smoothstep(.36, .50, rope + (b - .5) * .25 + vF.w * .10), smoothstep(.02, .18, dr) * .92); // parts into ropes with wet rock between
  // four uneven strands: the lip and its ledges part the water in the same places for every sheet, so the wet rock shows through
  { float w1 = (D(vec2(dr * .23, .13)).z - .5) * 1.6, w2 = (D(vec2(dr * .19 + .4, .57)).z - .5) * 1.8, rag = (b - .5) * .55 + (c - .5) * .3, op = smoothstep(.03, .16, dr), foot = 1. - .75 * smoothstep(.80, .97, dr);
    float g1 = abs(lat + 2.35 + w1) - (.42 + .40 * smoothstep(.2, .5, dr)) * op * foot, g2 = abs(lat - .55 - w2) - (.20 + .34 * smoothstep(.42, .62, dr)) * op * foot, g3 = abs(lat - 2.75 + w1 * .7) - (.34 + .26 * smoothstep(.55, .3, dr)) * op * foot;
    #ifdef THREAD
    g1 += .30 * op; g2 += .12 * op; g3 += .34 * op; // a thin fall hangs closer together
    #endif
    float gap = min(g1, min(g2, g3)); den *= mix(1., smoothstep(-.05, .38, gap + rag), op); }
  if (uWide < 4.) den *= 1. - smoothstep(.16, .52, dr + (b - .5) * .35 + (c - .5) * .25); // the side threads break into drops part way down
  // air gathers in falling clots: each has a bright, sharp leading edge and trails away above it
  float ct = D(vec2((x + wob * 1.6) * .11 + s * 2., t * .62)).z * .7 + b * .3, cu = D(vec2((x + wob * 1.6) * .11 + s * 2., t * .62 + .05)).z * .7 + b * .3, clot = smoothstep(.47, .66, ct), lead = clamp((ct - cu) * 7., 0., 1.) * smoothstep(.1, .4, dr); float strand = smoothstep(.45, .78, b * .6 + c * .5) * .7 + clot * .5, white = clamp(smoothstep(.0, .55, vF.x) * (.35 + .75 * strand + .3 * web) + dr * .35 + vF.w * (.3 + clot), 0., 1.);
  vec3 V = normalize(cameraPosition - vP); float vis = giSunFar(vP) * cloudShade(vP), back = pow(max(dot(-V, uKeyDir), 0.), 4.);
  #ifdef THREAD
  vec3 sky = giIrradiance(vP, vec3(.83, .5, .24)) * .3183; sky = mix(sky, dot(sky, vec3(.2126, .7152, .0722)) * vec3(.94, 1., 1.08), .75); // white water shows little of what the leaves throw at it
  #else
  vec3 sky = giIrradiance(vP, vec3(0., .5, .87)) * .3183;
  #endif
  vec3 sun = uSunE * vis * .3183; vec3 lit = sky * .92 + sun * (.09 + .15 * max(dot(vN, uKeyDir), 0.) + 1.2 * back);
  white = clamp(white * (.62 + .55 * clot) + lead * .4, 0., 1.);
  vec3 col = mix(vec3(.06, .30, .36), vec3(.90, .95, .97), white) * lit; col *= .46 + .62 * (b + c - .5) + .40 * clot + .40 * lead + .22 * vF.w;
  float al = den * mix(.62, .96, white) * (1. - smoothstep(.90, 1., dr) * .5);
  #ifdef THREAD
  al *= 1. - smoothstep(.90, 1.02, dr + (c - .5) * .16) * .8;
  #endif
  if (al < .01) discard; gl_FragColor = vec4(applyAir(col, cameraPosition, vP), al); }`
const mistVert = /* glsl */`attribute vec4 aM; varying vec2 vQ; varying float vA, vS, vZ; varying vec3 vP; uniform float uTime;
void main(){ float life = fract(uTime * aM.w * .05 + aM.z), r = mix(2.2, 7.5, life) * (.7 + .6 * aM.x); vec3 c = vec3(${FALLS_BASE.x.toFixed(1)}, .4, ${FALLS_BASE.z.toFixed(1)}) + vec3((aM.x - .5) * 11. - life * 2.5, life * (3.5 + 7. * aM.y), (aM.y - .4) * 5. + life * 7.);
  vA = smoothstep(0., .18, life) * pow(1. - life, 1.4); vS = aM.z * 17.; vec3 v = (viewMatrix * vec4(c, 1.)).xyz; v.xy += position.xy * r; v.z += r * .4; vZ = -v.z; vQ = position.xy; vP = c + vec3(0., position.y * r, 0.); gl_Position = projectionMatrix * vec4(v, 1.); }`
const mistFrag = /* glsl */`${HEAD} varying vec2 vQ; varying float vA, vS, vZ; varying vec3 vP; uniform sampler2D uDepth; uniform vec2 uRes, uNF;
void main(){ float d = length(vQ); if (d > 1.) discard; float zz = textureLod(uDepth, gl_FragCoord.xy / uRes, 0.).r; zz = uNF.x * uNF.y / (uNF.y - zz * (uNF.y - uNF.x)); float soft = smoothstep(0., 3.5, zz - vZ) * smoothstep(1., 9., vZ); float n = texture(uDetail, vec3(vQ * .16 + vS + vec2(0., -uTime * .015), 5.)).z, m = texture(uDetail, vec3(vQ * .31 - vS, 5.)).z; float a = pow(max(1. - d * d, 0.), 2.) * smoothstep(.12, .95, n * .65 + m * .45 + .05) * vA * soft * .24; if (a < .004) discard;
  vec3 V = normalize(cameraPosition - vP); float vis = giSunFar(vP) * cloudShade(vP), f = pow(max(dot(-V, uKeyDir), 0.), 5.); vec3 c = giIrradiance(vP, vec3(0., 1., 0.)) * .33 + uSunE * vis * .3183 * (.38 + 2.0 * f); c *= vec3(.90, .98, 1.05); gl_FragColor = vec4(applyAir(c, cameraPosition, vP), a); }`
// where the water lands it bursts: quick, dense puffs thrown up and outward that tear apart as they fall back. aAt: foot, half width across; aM: random
const burstVert = /* glsl */`attribute vec4 aAt, aM; attribute vec2 aSide; varying vec2 vQ; varying float vL, vS, vZ; varying vec3 vP; uniform float uTime;
void main(){ float k = uTime * (.55 + .4 * aM.w) + aM.z * 7., life = fract(k), id = floor(k), h = fract(sin(id * 12.9 + aM.x * 78.2) * 43758.5), t = life * 1.5, big = 1.; float ac = (fract(aM.x + h) * 2. - 1.) * aAt.w; vec3 across = vec3(aSide.x, 0., aSide.y), away = vec3(-aSide.y, 0., aSide.x);
  vec3 c = aAt.xyz + across * (ac + ac * .25 * t) + away * ((.4 + 2.6 * aM.y) * t) * big + vec3(0., ((2.6 + 4.4 * h * aM.y) * t - 2.6 * t * t) * big + .1, 0.); float r = mix(.5, 1.9, sqrt(life)) * (.7 + .7 * aM.y) * mix(.6, 1., big);
  vL = life; vS = h * 9. + aM.z; vec3 v = (viewMatrix * vec4(c, 1.)).xyz; v.xy += position.xy * r; v.z += r * .3; vZ = -v.z; vQ = position.xy; vP = c + vec3(0., position.y * r, 0.); gl_Position = projectionMatrix * vec4(v, 1.); }`
const burstFrag = /* glsl */`${HEAD} varying vec2 vQ; varying float vL, vS, vZ; varying vec3 vP; uniform sampler2D uDepth; uniform vec2 uRes, uNF; uniform float uCopyOn;
void main(){ float d = length(vQ); if (d > 1.) discard; float zz = textureLod(uDepth, gl_FragCoord.xy / uRes, 0.).r; zz = uNF.x * uNF.y / (uNF.y - zz * (uNF.y - uNF.x)); float n = texture(uDetail, vec3(vQ * .13 + vS, 5.)).z * .6 + texture(uDetail, vec3(vQ * .37 - vS, 5.)).z * .4;
  float a = smoothstep(.0, .55, (1. - d * d) * .75 + (n - .5) * 1.5 - .12 - vL * .55) * smoothstep(0., .06, vL) * (1. - vL) * (uCopyOn > .5 ? smoothstep(0., .9, zz - vZ) : 1.) * smoothstep(1., 5., vZ) * .8; if (a < .01) discard;
  vec3 V = normalize(cameraPosition - vP); float f = pow(max(dot(-V, uKeyDir), 0.), 5.), top = .62 + .38 * smoothstep(-.8, .7, vQ.y + (n - .5)); vec3 c = giIrradiance(vP, vec3(0., 1., 0.)) * .34 * top + uSunE * giSunFar(vP) * cloudShade(vP) * .3183 * (.42 * top + 1.6 * f); c *= vec3(.88, .98, 1.07); gl_FragColor = vec4(applyAir(c, cameraPosition, vP), a); }`
const sprayVert = /* glsl */`attribute vec4 aM; varying float vA; varying vec3 vP; uniform float uTime, uPxH; void main(){ float t = fract(uTime * (.45 + .3 * aM.w) + aM.z) * 1.5; vec3 v = vec3((aM.x - .5) * 7., 3. + 6. * aM.w * aM.w, 1. + 5. * aM.y); vec3 p = vec3(${FALLS_BASE.x.toFixed(1)} + (aM.x - .5) * 12., .2, ${FALLS_BASE.z.toFixed(1)} + (aM.w - .5) * 2.) + v * t + vec3(0., -4.9 * t * t, 0.); vP = p; vA = step(0., p.y) * (1. - t / 1.6); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp((.05 + .11 * aM.y * aM.y) * uPxH * projectionMatrix[1][1] / -q.z, 1., 26.); }`
const sprayFrag = /* glsl */`${HEAD} varying float vA; varying vec3 vP; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vA <= 0.) discard; vec3 c = (giIrradiance(vP, vec3(0., 1., 0.)) + uSunE * giSunFar(vP)) * .44; gl_FragColor = vec4(applyAir(c, cameraPosition, vP), (1. - d * d) * vA * .85); }`
// The bow sits where it really would: on the cone 42 degrees from the shadow of your own head, wherever there is spray in sunlight.
const bowFrag = /* glsl */`${HEAD} varying vec3 vP; uniform sampler2D uDepth; uniform vec2 uRes, uNF; ${NOISE_GLSL}
void main(){ vec3 V = normalize(vP - cameraPosition), c = vec3(${FALLS_BASE.x.toFixed(1)}, 6., ${(FALLS_BASE.z + 4).toFixed(1)}); float tc = max(dot(c - cameraPosition, V), 0.); vec3 q = cameraPosition + V * tc - c; q.y *= .75; float m = exp(-dot(q, q) * .011);
  float zz = textureLod(uDepth, gl_FragCoord.xy / uRes, 0.).r; zz = uNF.x * uNF.y / (uNF.y - zz * (uNF.y - uNF.x)); m *= smoothstep(tc * .86, tc * 1.02, zz);
  float a = degrees(acos(clamp(dot(V, -uKeyDir), -1., 1.))); float h = (a - 40.2) / 2.4, h2 = (53.6 - a) / 3.4; vec3 s = vec3(0.); s += vec3(exp(-pow((h - .92) * 3.6, 2.)) + .25 * exp(-pow((h - .05) * 5., 2.)), exp(-pow((h - .55) * 3.6, 2.)), exp(-pow((h - .20) * 3.6, 2.))); s += .10 * vec3(exp(-pow((h2 - .92) * 3.6, 2.)), exp(-pow((h2 - .55) * 3.6, 2.)), exp(-pow((h2 - .2) * 3.6, 2.)));
  s += .05 * smoothstep(41., 34., a); float w = smoothstep(.25, .8, vn(q.xy * .16 + uTime * .05, 512.) * .7 + vn(q.xy * .5 - uTime * .12, 512.) * .3); s = mix(s, vec3(dot(s, vec3(.33))), .30); gl_FragColor = vec4(s * uSunE * giSunFar(c) * m * w * .046, 1.); } // a trace of colour that comes and goes with the mist`
const parts: { update(ctx: Ctx): void }[] = []
export function createFalls(ctx: Ctx) {
  const scene = ctx.spaces.world.scene, low = ctx.quality === 'low', U = waterUniforms, grp = new THREE.Group(), eye = new THREE.Vector3(); let look = 0; grp.name = 'Veil Falls'; scene.add(grp)
  const sheet = (off: number, wide: number, v0: number, seed: number, open: number, lead: number, ledge: boolean) => {
    const nu = 14, nv = 54, P: number[] = [], UV: number[] = [], F: number[] = [], I: number[] = []
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, sx = off + (u - 0.5) * wide, lipJ = (fbm(sx * 0.35 + seed, 3, 2) - 0.5) * 1.6, v = v0 * (0.85 + 0.4 * noise(sx * 0.5 + seed, 1)); let px = 0, py = UPPER_WATER, t = 0, base = 0; const calm = 1 - 0.75 * smooth(2.8, 4.8, Math.abs(sx)) // the outline falls straight; only the middle leaps
      for (let j = 0; j <= nv; j++) {
        const run = 5.4, k = j / nv, d = j < 8 ? -run * (1 - j / 8) : 0; let y: number, o: number
        if (j < 8) { o = d; y = UPPER_WATER + 0.05 - 0.10 * Math.pow(j / 8, 2); t = 0 } else { t = Math.pow((k - 8 / nv) / (1 - 8 / nv), 0.8) * Math.sqrt(2 * 30.2 / G); o = v * t; y = UPPER_WATER - 0.05 - 0.5 * G * t * t }
        const y1 = 17 + 3 * noise(sx * 0.45 + 3, 5), y2 = 8 + 2.4 * noise(sx * 0.4 + 9, 7), burst = Math.exp(-(((y - y1 + 0.9) / 1.3) ** 2)) + Math.exp(-(((y - y2 + 1.1) / 1.6) ** 2)); o += lipJ + lead + calm * (1.1 * smooth(y1 + 1.1, y1 - 0.3, y) + 1.5 * smooth(y2 + 1.2, y2 - 0.4, y)); let x = LIP.x + SIDE.x * sx + OUT.x * o, z = LIP.y + SIDE.y * sx + OUT.y * o; const g = heightAt(x, z) + 0.25 + lead * 0.4 + (wide < 4 ? 0.3 : 0)
        if (ledge && j >= 8 && y < g && g < 29) { base = g - y; y = g } else if (j >= 8) base *= 0.8
        const spread = 0.86 + 0.14 * smooth(y1 + 1, y1 - 2, y) + 0.18 * smooth(y2 + 1, y2 - 2, y); x += SIDE.x * sx * (spread - 1) * calm; z += SIDE.y * sx * (spread - 1) * calm; y = Math.max(y, -0.4); px = o; py = y; void px; void py
        P.push(x, y, z); UV.push(u, k); F.push(t, (UPPER_WATER - y) / 30, seed, burst); if (i && j) { const q = nv + 1, a = i * q + j; I.push(a - q - 1, a - q, a - 1, a - 1, a - q, a) }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeVertexNormals(); { const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getZ(i); if (s < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)) } g.computeBoundingSphere()
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'falls', vertexShader: sheetVert, fragmentShader: sheetFrag, uniforms: { ...U, uOpen: { value: open }, uWide: { value: wide } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = -90 + lead * 10; grp.add(m)
  }
  sheet(0, 9.5, 1.9, 1.3, -0.16, -0.35, true); sheet(-0.6, 8.2, 2.35, 4.7, 0.0, 0.05, true); if (!low) sheet(0.9, 7.4, 2.9, 8.1, 0.13, 0.4, false)
  sheet(-5.6, 2.4, 1.3, 11.9, -0.1, 0.1, true); sheet(5.8, 3.0, 1.5, 15.2, -0.08, 0.1, true)
  // mist and spray
  const quad = new THREE.PlaneGeometry(2, 2), R = rng(44), rnd = (n: number) => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R(); return a }, nm = low ? 16 : 56, ig = new THREE.InstancedBufferGeometry(); ig.index = quad.index; ig.attributes.position = quad.attributes.position; const mr = rnd(nm); for (let i = 0; i < nm; i++) mr[i * 4 + 3] = 1 + Math.floor(mr[i * 4 + 3] * 3) * 0.5; ig.setAttribute('aM', new THREE.InstancedBufferAttribute(mr, 4)); ig.instanceCount = nm; ig.boundingSphere = new THREE.Sphere(FALLS_BASE.clone().setY(6), 26)
  const mist = new THREE.Mesh(ig, new THREE.ShaderMaterial({ name: 'mist', vertexShader: mistVert, fragmentShader: mistFrag, uniforms: U, transparent: true, depthWrite: false, toneMapped: false })); mist.renderOrder = 20; grp.add(mist)
  { const list: [number, number, number, number, number, number, number][] = [[FALLS_BASE.x, .15, FALLS_BASE.z, 6.8, SIDE.x, SIDE.y, low ? 18 : 64]]
    for (const [x, y, z, w, ax, az, n] of list) { const b = new THREE.InstancedBufferGeometry(); b.index = quad.index; b.attributes.position = quad.attributes.position; const A = new Float32Array(n * 4), S = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A.set([x, y, z, w], i * 4); S.set([ax, az], i * 2) } b.setAttribute('aAt', new THREE.InstancedBufferAttribute(A, 4)); b.setAttribute('aSide', new THREE.InstancedBufferAttribute(S, 2)); b.setAttribute('aM', new THREE.InstancedBufferAttribute(rnd(n), 4)); b.instanceCount = n; b.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 2, z), 9)
      const m = new THREE.Mesh(b, new THREE.ShaderMaterial({ name: 'burst', vertexShader: burstVert, fragmentShader: burstFrag, uniforms: U, transparent: true, depthWrite: false, toneMapped: false })); m.name = 'burst'; m.renderOrder = 18; m.userData.noReflect = true; grp.add(m) } }
  const ns = low ? 200 : 1500, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ns * 3), 3)); sg.setAttribute('aM', new THREE.BufferAttribute(rnd(ns), 4)); sg.boundingSphere = new THREE.Sphere(FALLS_BASE.clone(), 14); const uPxH = { value: 700 }
  const spray = new THREE.Points(sg, new THREE.ShaderMaterial({ name: 'spray', vertexShader: sprayVert, fragmentShader: sprayFrag, uniforms: { ...U, uPxH }, transparent: true, depthWrite: false, toneMapped: false })); spray.renderOrder = 19; spray.userData.noReflect = true; grp.add(spray)
  const bow = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ name: 'rainbow', vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: bowFrag, uniforms: U, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, toneMapped: false })); bow.position.copy(FALLS_BASE).setY(6); bow.renderOrder = 21; bow.userData.noReflect = true; grp.add(bow)
  // boulders at the lip, in the pool and along its banks
  const bm = fusable(terrainMaterial(ctx, false, true)), spots: number[][] = [[127.1, -128.9, 2.1, 0.3], [139.6, -123.6, 2.3, 0.4], [133.9, -127.4, 0.9, -0.35], [122.2, -120.2, 2.6, 0.1], [138.2, -116.2, 2.9, 0.1], [119.2, -114.2, 2.0, 0], [136.6, -110.6, 1.7, 0], [133.8, -106.9, 1.1, -0.1], [118.2, -107.8, 1.4, 0], [127.6, -108.6, 0.9, -0.55], [123.9, -103.2, 1.1, -0.4], [128.6, -99.4, 1.3, 0], [115.2, -98.6, 1.5, 0], [130.4, -112.8, 0.8, -0.5]]
  // buttresses and mossy shelves break the wall into planes; the water threads between them
  const face = (s: number, y: number): [number, number] => { let o = -6; while (o < 16 && heightAt(LIP.x + SIDE.x * s + OUT.x * o, LIP.y + SIDE.y * s + OUT.y * o) > y) o += 0.4; return [LIP.x + SIDE.x * s + OUT.x * o, LIP.y + SIDE.y * s + OUT.y * o] }
  const crags: number[][] = [[-0.8, 21.5, 1.3, .7], [5.6, 8.0, 2.3, .6], [4.9, 18.5, 1.6, .7], [-5.8, 6.4, 2.2, .6]]
  for (const [s, y, size, tall] of crags) { const [x, z] = face(s, y), h = heightAt(x + OUT.x * 6, z + OUT.y * 6); if (h < y + 1 && heightAt(x - OUT.x * 6, z - OUT.y * 6) > y - 1) spots.push([x - OUT.x * size * 0.45, z - OUT.y * size * 0.45, size, y, tall]) }
  for (const [s, o, y, size] of [[-5.6, -2.2, 29.5, 1.7], [1.3, -3.2, 29.2, .8], [5.9, -2.4, 29.6, 1.9], [-1.9, -4.6, 29.4, 0.9]]) spots.push([LIP.x + SIDE.x * s + OUT.x * o, LIP.y + SIDE.y * s + OUT.y * o, size, y, 0.85])
  // fallen blocks along the foot of the wall
  { const Q = rng(909); for (let i = 0; i < (low ? 12 : 30); i++) { const s = (i % 2 ? 1 : -1) * (8.5 + 28 * Q()), size = .45 + 1.1 * Q() * Q() + .25 * Q(), [x, z] = face(s, heightAt(LIP.x + SIDE.x * s + OUT.x * 14, LIP.y + SIDE.y * s + OUT.y * 14) + 2.2), o = 2.2 + 2.6 * Q(), X = x + OUT.x * o, Z = z + OUT.y * o; if (pathDist(X, Z) > 3) spots.push([X, Z, size, -.1 * size]) } }
  // three that came down whole
  for (const [s, size, off] of [[-25, 2.1, 4.6], [21, 2.5, 5.2], [34, 1.7, 4]]) { const [x, z] = face(s, heightAt(LIP.x + SIDE.x * s + OUT.x * 14, LIP.y + SIDE.y * s + OUT.y * 14) + 2.2), X = x + OUT.x * off, Z = z + OUT.y * off; if (pathDist(X, Z) > size + 2.5) spots.push([X, Z, size, .1 * size]) }
  createCliffs(ctx, grp, LIP, OUT, SIDE); createThread(ctx)
  const rocks = (spots: number[][], tallN: number, looseN: number, solid: boolean) => {
  const R = rng(441), merged: { p: number[]; n: number[]; i: number[] } = { p: [], n: [], i: [] }, v = new THREE.Vector3()
  spots.forEach(([x, z, s, dy, tall], k) => {
    const g = new THREE.IcosahedronGeometry(1, tall ? tallN : looseN), p = g.attributes.position, key = new Map<string, number>(), base = merged.p.length / 3, id: number[] = []; const cuts = Array.from({ length: tall ? 15 : 9 }, () => { const a = R() * 6.28, y = R() * 1.5 - 0.5; return new THREE.Vector4(Math.cos(a), y, Math.sin(a), (tall ? 0.52 : 0.62) + 0.27 * R()) }); for (const c of cuts) { const l = Math.hypot(c.x, c.y, c.z); c.x /= l; c.y /= l; c.z /= l }
    const sx = 1 + 0.35 * R(), sz = 0.8 + 0.3 * R(), sy = tall ?? 0.72 + 0.25 * R(), a = R() * 6.28, y0 = tall ? 0 : Math.max(heightAt(x, z), dy < 0 && heightAt(x, z) < 0 ? -0.9 : -9)
    const tp: number[] = [], ti: number[] = []
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; let q = key.get(h); if (q === undefined) { q = tp.length / 3; key.set(h, q); let r = 1; for (const c of cuts) { const d = v.x * c.x + v.y * c.y + v.z * c.z; if (d > 0.05) { const lim = c.w / d; if (lim < r) r = r + (lim - r) * smooth(0, tall ? 0.03 : 0.12, r - lim + (tall ? 0.02 : 0.04)) } } r *= 0.93 + 0.16 * fbm(v.x * 2.4 + k * 7 + v.y, v.z * 2.4 + v.y * 1.7, 4) + 0.05 * noise(v.x * 9 + v.y * 5, v.z * 9 - v.y * 6 + k); if (tall) { const wy = dy + v.y * s * sy; r *= 1 - 0.13 * smooth(0.42, 0.62, noise(wy * 0.62 + k, 3.3)) - 0.05 * smooth(0.4, 0.6, noise(wy * 2.1, k + 0.5)) } const X = v.x * r * s * sx, Z = v.z * r * s * sz; tp.push(x + X * Math.cos(a) - Z * Math.sin(a), y0 + dy + s * 0.32 + v.y * r * s * sy, z + X * Math.sin(a) + Z * Math.cos(a)) } id.push(q) }
    for (let i = 0; i < id.length; i++) ti.push(id[i]); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); t.setIndex(ti); t.computeVertexNormals(); merged.p.push(...tp); merged.n.push(...(t.attributes.normal.array as any)); for (const i of ti) merged.i.push(i + base)
    if (solid && s > 1 && (!tall || dy < 6)) ctx.spaces.world.colliders.add({ kind: 'circle', x, z, r: s * 0.85, y0: y0 - 1, y1: y0 + dy + s * 1.05 })
  })
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(merged.p, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(merged.n, 3)); bg.setIndex(merged.i); return bg }
  // Silver Thread's gorge: capstones that lean out over each step, buttresses at the mouth and up the walls, a few fallen blocks round the basin
  const gorge: number[][] = [], G2 = rng(77), put = (r: number, t: number, size: number, y: number, tall?: number) => { const [x, z] = GORGE.at(r, GORGE.mid(r) + t); gorge.push(tall ? [x, z, size, y, tall] : [x, z, size, y]) }
  for (const [r, y, w] of [[212.4, 32.4, 5.6], [220.6, 54.0, 2.8], [226.2, 69.0, 2.4]]) for (const s of [-1, 1]) { put(r, s * w, 1.9 + 0.5 * G2(), y, 0.75); put(r + 1.6, s * (w + 2.4), 2.4 + 0.7 * G2(), y + 1.2, 1.1) }
  for (const s of [-1, 1]) for (const [r, t, size, tall] of [[186.5, 10.5, 2.7, 1.5]]) { const [x, z] = GORGE.at(r, GORGE.mid(r) + s * (t - size * 0.8)); put(r, s * t, size, heightAt(x, z) + size * tall * 0.45, tall) }
  for (const [r, t, size] of [[196.5, 5.6, 1.1], [195, -5.2, 0.9], [199, 7.0, 1.4], [205.8, -5.4, 1.3], [193, 3.4, 0.6], [207, 4.6, 1.0]]) put(r, t, size, 0)
  // Keep the east bank above the lip covered. Append these after the other
  // rocks so their seeded shapes stay in place.
  const bank = [[7.8, -3.45, 2.4, .65], [10.5, -3.6, 2.6, .55], [13, -4.25, 2.2, .38]].map(([s, o, size, lift]) =>
    [LIP.x + SIDE.x * s + OUT.x * o, LIP.y + SIDE.y * s + OUT.y * o, size, lift])
  settle(ctx, grp, 'falls boulders', spots.filter(q => !q[4] || q[3] > 28).map(([x, z, s, dy, tall]) => tall ? [x, z, s, s * .1] : [x, z, s, dy]).concat([[105.6, -129.3, 2.1, .7, 1], [103.8, -129.4, 1.4, .2, 1], [107.6, -128.6, 1.2, .1, 1], [99.2, -130.4, 1.5, .1, 1], [96.9, -131.6, .95, .05, 1], [101.2, -128.7, .7, 0, 1], [97.9, -129.3, .5, 0, 1], [95.2, -132.6, .6, 0, 1], [99.9, -128.4, .36, 0, 1], [94.2, -131.4, .32, 0, 1]], bank), 441, { mossy: .8, wet: [130.8, -117.6, 14] })
  for (const [list, name] of [[gorge, 'gorge rocks']] as const) {
    const bmesh = new THREE.Mesh(low ? rocks(list, 3, 2, true) : rocks(list, 6, 4, true), bm); bmesh.receiveShadow = true; bmesh.name = name; grp.add(bmesh)
    const cast = shadowProxy(new THREE.Mesh(rocks(list, 2, 1, false), new THREE.MeshBasicMaterial())); cast.name = name + ':shadow'; if (low) shadowRule(cast, { within: 45 }); grp.add(cast)
  }
  parts.push({ update(c) { uPxH.value = c.renderer.domElement.height; const d = c.player.position.distanceTo(FALLS_BASE); if ((look -= 1) < 0) { look = 20; grp.visible = d < 300 || !pastHills(eye.setFromMatrixPosition(c.cam.camera.matrixWorld), FALLS_BASE.x, FALLS_BASE.y + 34, FALLS_BASE.z, 44) } bow.visible = d < 260 && !low; spray.visible = d < 120 } })
}
export function updateFalls(ctx: Ctx) { tendRock(ctx); for (const p of parts) p.update(ctx) }
