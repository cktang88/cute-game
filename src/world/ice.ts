/**
 * LAKE ICE on the Frozen Tarn (a real lake, frozen over) and on the small one at Snow Cross (level ground, which only looks deep): dark and deep, with sheets of cracks that go down into it, stacked white bubbles, snow blown over its edges and a soft
 * picture of the sky in it. Skates draw on it, and what they draw stays (in the save too) until it snows.
 *
 *   onIce(x, z)                               true where one stands on it
 *   skate(x, z, x2, z2, press = 1)            a blade went from x2, z2 to x, z. press 0..1: a glide is a hair, a hard edge or a stop a white scrape
 *   scratched()                               metres drawn since the last snow
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { pass, rt } from './gpu.ts'
import { WIDE } from './lands.ts'
import { heightAt } from './layout.ts'
import { falling } from './prints.ts'
import { POOLS, TARN, tarnAt } from './wide/plan.ts'

const T = POOLS.find(p => p.id === 'tarn')!, W = 104, H = 80, CAP = 256, KEEP = 2400
/** Two sheets, one above the other in the map of scratches: the middle, and the height one stands at. */
const SHEETS = [{ x: T.x, z: T.z, top: T.level + 0.02 }, { x: TARN.x, z: TARN.z, top: TARN.y + 0.03 }]
export const iceUniforms = { uIce: { value: null as THREE.Texture | null }, /** the player, and whether they are on it */ uWho: { value: new THREE.Vector4() } }
/** -1: no ice here. */
const sheetAt = (x: number, z: number) => !WIDE ? -1 : Math.abs(x - T.x) < W / 2 && Math.abs(z - T.z) < H / 2 && heightAt(x, z) < T.level ? 0 : tarnAt(x, z) > 0 ? 1 : -1
export const onIce = (x: number, z: number) => sheetAt(x, z) >= 0

// strokes: x, z, x2, z2 in cm from the middle of their sheet, press in 1/100, and 200 more on the second sheet
const log = new Int16Array(KEEP * 5); let n = 0, drawn = 0, metres = 0, again = false, clear = true, snowed = 0
export const scratched = () => metres
export function skate(x: number, z: number, x2: number, z2: number, press = 1) {
  const s = sheetAt(x, z); if (s < 0 || sheetAt(x2, z2) !== s) return; const C = SHEETS[s], l = Math.hypot(x - x2, z - z2); if (l < 0.01 || l > 6) return
  if (n === KEEP) { log.copyWithin(0, 400 * 5); n -= 400; drawn = Math.max(0, drawn - 400) } // the oldest leave the memory, though not yet the ice
  const i = n++ * 5; log[i] = (x - C.x) * 100; log[i + 1] = (z - C.z) * 100; log[i + 2] = (x2 - C.x) * 100; log[i + 3] = (z2 - C.z) * 100; log[i + 4] = Math.min(1, press) * 100 + s * 200; metres += l
}
const vert = /* glsl */`in vec4 iA; in float iP; out vec2 vQ; flat out vec2 vL;
void main(){ vec2 a = iA.xy, b = iA.zw, d = b - a; float l = length(d); d /= l; vec2 c = position.xy * 2. - 1.; float w = .22; vQ = vec2(c.x * w, c.y * (l * .5 + w)); float s = step(150., iP); vL = vec2(l * .5, (iP - s * 200.) / 100.); vec2 q = ((a + b) * .5 + d * vQ.y + vec2(d.y, -d.x) * vQ.x) / vec2(${W / 2}., ${H / 2}.); gl_Position = vec4(q.x, q.y * .5 - .5 + s, 0., 1.); }`
const frag = /* glsl */`precision highp float; in vec2 vQ; flat in vec2 vL; out vec4 o;
void main(){ float d = length(vec2(vQ.x, max(abs(vQ.y) - vL.x, 0.))); o = vec4(max(1. - d / .22, 0.), vL.y * smoothstep(.22, .10, d), 0., 1.); /* not the mark but how far off it is: between two points of the map that stays a straight line, so no steps close up */ }`
let map: THREE.WebGLRenderTarget | null = null, mesh: THREE.Mesh | null = null
const A = new Float32Array(CAP * 4), P = new Float32Array(CAP), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), was = new THREE.Color()
export function setupIce(ctx: Ctx) {
  if (!WIDE) return
  const w = ctx.quality === 'low' ? 1456 : 2080; map = rt(w, Math.round(w * H / W) * 2, { type: THREE.UnsignedByteType, format: THREE.RGFormat }); iceUniforms.uIce.value = map.texture
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 1).setUsage(THREE.DynamicDrawUsage))
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); mesh.frustumCulled = false
  ctx.spaces.world.platforms.add((x, z) => { const s = sheetAt(x, z); return s < 0 ? -Infinity : SHEETS[s].top })
  ctx.save.slice('ice', { save: () => ({ m: Math.round(metres), s: Array.from(log.subarray(0, n * 5)) }), load: (d: { m?: number; s?: number[] }) => { const s = d.s ?? []; n = Math.min(KEEP, Math.floor(s.length / 5)); log.set(s.slice(0, n * 5)); metres = d.m ?? 0; again = true } })
}
export function updateIce(ctx: Ctx, dt: number) {
  if (!map || !mesh) return
  const q = ctx.player.position, on = sheetAt(q.x, q.z); iceUniforms.uWho.value.set(q.x, q.y, q.z, on >= 0 ? Math.max(0, 1 - (q.y - SHEETS[on].top) * 0.7) : 0)
  // half a minute of snowfall covers it all
  if (n && falling.now > 0) { if ((snowed += dt) > 30) { n = 0; metres = 0; again = true; snowed = 0 } } else snowed = 0
  if (again) { drawn = 0; clear = true; again = false }
  if (!clear && drawn >= n) return
  const r = ctx.renderer, t = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate
  if (clear) { r.getClearColor(was); const a = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(map); r.clear(true, false, false); r.setClearColor(was, a); clear = false }
  const k = Math.min(CAP, n - drawn); if (k > 0) {
    for (let i = 0; i < k; i++) { const j = (drawn + i) * 5; for (let c = 0; c < 4; c++) A[i * 4 + c] = log[j + c] / 100; P[i] = log[j + 4] } drawn += k
    const g = mesh.geometry as THREE.InstancedBufferGeometry; g.instanceCount = k; g.attributes.iA.needsUpdate = true; g.attributes.iP.needsUpdate = true
    r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(map); r.render(mesh, cam); r.autoClear = ac; r.shadowMap.autoUpdate = sh }
  r.setRenderTarget(t)
}
/** The small tarn's own sheet; the big one is part of the wide water. It wears the same material. */
export function smallSheet(mat: THREE.Material) {
  const R = 35, N = 96, K = 6, P: number[] = [0, 0, 0], I: number[] = []; for (let k = 1; k <= K; k++) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = R * k / K; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); const b = 1 + (k - 1) * N, j = (i + 1) % N; if (k === 1) I.push(0, 1 + j, 1 + i); else I.push(b - N + i, b - N + j, b + i, b + i, b - N + j, b + j) }
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aTide', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(I)
  const m = new THREE.Mesh(g, mat); m.name = 'small tarn ice'; m.position.set(TARN.x, SHEETS[1].top, TARN.z); m.renderOrder = -100; m.userData.noReflect = true; m.updateMatrix(); m.matrixAutoUpdate = false; return m
}
/** For water.ts: `iceHere` and `iceColour`. Reads the water's noise W and the sky. */
export const ICE_GLSL = /* glsl */`
uniform sampler2D uIce; uniform vec4 uWho;
vec3 icAt = vec3(${T.x.toFixed(1)}, ${T.z.toFixed(1)}, 0.);
/** dep comes back as the depth to show: the small tarn has none of its own. */
bool iceHere(vec3 p, inout float dep){ if (abs(p.y - ${T.level.toFixed(1)}) < .5 && abs(p.x - ${T.x.toFixed(1)}) < ${W / 2 + 40}. && abs(p.z - (${T.z.toFixed(1)})) < ${H / 2 + 40}.) { vec2 r = (p.xz - vec2(${T.x.toFixed(1)}, ${T.z.toFixed(1)})) / vec2(${T.rx.toFixed(1)}, ${T.rz.toFixed(1)}); if (dot(r, r) > 1.28) dep = -1.; return true; } // the sheet is cut square and reaches out over the rim: it ends inside the bank
  vec2 d = p.xz - vec2(${TARN.x.toFixed(1)}, ${TARN.z.toFixed(1)}); if (abs(p.y - ${TARN.y.toFixed(1)}) > .3 || dot(d, d) > 1300.) return false; float a = atan(d.y, d.x), e = ${TARN.r.toFixed(1)} + 2.6 * sin(a * 2. + .7) + 1.5 * sin(a * 3. + 2.) + .8 * sin(a * 5.) - length(d); dep = e < 0. ? -1. : e * .24; icAt = vec3(${TARN.x.toFixed(1)}, ${TARN.z.toFixed(1)}, 1.); return true; }
/** The hero's outline from the side the eye is on, x across and y up: about 1 inside, softer the higher up, as things far from the ice are. */
float icWho(vec2 q){ float b = .035 + .10 * q.y; vec2 a = vec2(abs(q.x), q.y); float d = length((q - vec2(0., .33)) / vec2(.235, .33)) * .27 - .27; d = min(d, length((q - vec2(0., .80)) / vec2(.335, .285)) * .30 - .30); d = min(d, length((a - vec2(.205, 1.06)) / vec2(.095, .13)) * .11 - .11); d = min(d, length((q - vec2(-.30, .30)) / vec2(.15, .27)) * .19 - .19); return smoothstep(b, -b, d); }
float tFine(vec2 p){ return W(p * 3.7).z * .5 + W(p * 9.1).z * .5; }
vec2 icH(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/** Distance to the nearest crack: the seams between plates of ice. */
float icSeam(vec2 p){ vec2 i = floor(p), f = fract(p), mr = vec2(0.), mg = vec2(0.); float md = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), r = g + icH(i + g) - f; float d = dot(r, r); if (d < md){ md = d; mr = r; mg = g; } }
  md = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 g = mg + vec2(x, y), r = g + icH(i + g) - f; if (dot(mr - r, mr - r) > .0001) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); } return md; }
/** How high the blown snow lies here, below 0 for bare ice: in from the shore, and in long tongues with a torn edge. */
float icSnow(vec2 p, float dep){ vec4 a = W(p * .37 + .2); float fray = (a.z - .5) * .24 + (W(p * 1.55).z - .5) * .13 + (W(p * 5.3).z - .5) * .05; return max((.40 - dep - (W(p * .09).z - .5) * .9) * 1.1, (W(vec2(dot(p, vec2(.86, .51)) * .012, dot(p, vec2(-.51, .86)) * .055) + .3).z - .755) * 1.9) + fray; }
vec3 iceColour(vec3 P, vec3 V, float dist, float dep, vec3 sky, vec3 sunE, vec3 sunRaw){
  vec2 p = P.xz, slide = -V.xz / max(V.y, .18) * .62; float day = 1. - uAtmos[4].w, near = smoothstep(46., 12., dist), px = dist * .0016 / max(V.y, .15);
  vec3 light = sky + sunE * max(uKeyDir.y, .15); vec4 n0 = W(p * .043), n1 = W(p * .37 + .2);
  // old ice is green where it is thin over the shelf, black where the lake falls away
  vec3 col = mix(vec3(.055, .200, .215), vec3(.008, .040, .068), smoothstep(.15, 2.0, dep + (n0.z - .5) * 1.2));
  // cracks: thin at the top, and one looks along their walls down into the ice
  vec2 wq = p + (n0.xy - .5) * 2.6 + (n1.xy - .5) * .18; float web = 0.; int S = near > .01 ? 5 : 1;
  for (int k = 0; k < S; k++){ float t = float(k) * .085; vec2 q = wq + slide * t + vec2(.35, .2) * t; float w = .008 + px + t * .10, big = icSeam(q * .17), fine = k < 3 ? icSeam(q * .52 + 7.) : 9.; web += (smoothstep(w * .17 * 2.2, 0., big) * (k == 0 ? .75 : .30) + smoothstep(w * .52 * 1.5, 0., fine) * .26 * smoothstep(.40, .62, W(p * .021 + .4).z)) * exp(-t * 5.); }
  // bubbles froze on their way up: plates of them, one over the other
  float bub = 0.; if (dist < 24.) for (int k = 0; k < 6; k++){ float t = .03 + float(k / 2) * .14, big = float(k & 1), sc = mix(3.1, 1.15, big); vec2 q = (p + slide * t + (n1.xy - .5) * .10) * sc + big * 13., i = floor(q), h = icH(i + 31.), h2 = icH(i + 77. + float(k)); float some = smoothstep(.54, .68, W(i * .031 / sc * 2. + .1).z + (h.x - .5) * .42), R = (.035 + .30 * h.y * h.y * h.y) * (.55 + .6 * h2.x), wob = (W(q * .21 + h).z - .5) * .16, d = length(q - i - .5 - (h - .5) * (.9 - 2. * R) - (h2 - .5) * .10) + wob;
    bub += some * (smoothstep(R, R * .80, d) * mix(.10, .30, h2.y) + smoothstep(R * .16 + px * sc, 0., abs(d - R * .86)) * .55 + smoothstep(R * .34, 0., length(q - i - .5 - (h - .5) * (.9 - 2. * R) - (h2 - .5) * .10 - normalize(uKeyDir.xz + 1e-4) * R * .45)) * .35) * step(.22, h2.y) * exp(-t * 3.2); }
  col += vec3(.58, .78, .84) * (min(web, 1.3) * .62 + bub * smoothstep(24., 7., dist) * .75);
  vec2 mq = (p - icAt.xy) / vec2(${W}., ${H}.) + .5; float mark = 0.; if (max(abs(mq.x - .5), abs(mq.y - .5)) < .499 && dist < 70.) { vec2 mt = textureLod(uIce, mq * vec2(1., .5) + vec2(0., icAt.z * .5), 0.).rg; float md = (1. - mt.r) * .22 + (n1.w - .5) * .006, mw = .026 + .010 * mt.g, ma = max(px * .8, .010), mk = W(p * 2.3).z; mark = (smoothstep(mw + ma, mw - ma, md) * min(1., mw / ma) * mix(.40, .80, mt.g) * smoothstep(.15, .60, mk + .15 * mt.g) + smoothstep(.10, .03, md) * .22 * smoothstep(.45, .75, mk) * mt.g) * step(.02, mt.r); } mark *= .75 + .5 * n1.z;
  // snow the wind has left: in from the shore, and in long tongues
  vec2 toSun = normalize(uKeyDir.xz + 1e-4); float lie = icSnow(p, dep), soft = .035 + px * 1.5, drift = smoothstep(0., soft, lie), rise = icSnow(p + toSun * .13, dep), thrown = smoothstep(-.02, .06, rise) * (1. - drift) * smoothstep(60., 25., dist);
  col = mix(col, vec3(.86, .93, 1.), min(mark * .72, .8)); col *= light * (1. - .55 * thrown); // the snow's edge stands a finger high and throws its shade on the ice
  // the sky in it, soft as on a breathed-on glass
  vec3 N = normalize(vec3((n0.x - .5) * .05 + (n1.x - .5) * .045, 1., (n0.y - .5) * .05 + (n1.y - .5) * .045)), R = reflect(-V, N); R.y = abs(R.y) + .012; R = normalize(R);
  float F = (.045 + .80 * pow(1. - max(dot(N, V), 0.), 4.)) * (1. - .6 * min(mark, 1.)) * (1. - drift); vec3 mir = (skyBase(R) + skyBase(normalize(R + vec3(0., .12, 0.)))) * .5; { vec4 k = (skyClouds(R) + skyClouds(normalize(R + vec3(.07, .05, .03))) + skyClouds(normalize(R + vec3(-.05, .09, -.06)))) * .23; k.rgb = mix(k.rgb, vec3(dot(k.rgb, vec3(.333))) * vec3(.90, 1., 1.14), .65); mir = mir * (1. - k.a) + k.rgb; }
  if (uAur.x > .005) mir += (auroraAt(R, 12, 2.6) * .8 + auroraSoft(R)) * 1.7;
  mir = mix(mir, light * vec3(.10, .13, .20), smoothstep(.34, .05, R.y) * .6); // the fells stand round it
  // whoever stands on it stands in it too, upside down and blurred
  vec2 to = uWho.xz - P.xz; float tt = dot(to, R.xz) / max(dot(R.xz, R.xz), 1e-4), yy = R.y * tt, off = dot(to, vec2(R.z, -R.x)) / max(length(R.xz), 1e-3), me = tt > 0. && yy < 1.6 && abs(off) < .9 ? icWho(vec2(off, yy)) * uWho.w : 0.; mir = mix(mir, light * mix(vec3(.30, .11, .05), vec3(.62, .22, .07), smoothstep(.4, .7, yy)), me); F = max(F, me * .42 * (1. - drift));
  col = mix(col, mir, min(F, .82)); col *= 1. - .55 * uWho.w * exp(-dot(to, to) * 9.);
  float nh = max(dot(normalize(N + vec3(n1.x - .5, 0., n1.y - .5) * .05), normalize(V + uKeyDir)), 0.); col += sunRaw * (pow(nh, 260.) * .9 + pow(nh, 30.) * .035) * (1. - drift) * mix(1., .6, uMoonKey);
  vec3 lg = mix(light, vec3(dot(light, vec3(.2126, .7152, .0722))) * vec3(.95, 1., 1.12), .55 * (1. - day)); float lit = clamp(.5 + (lie - rise) * 2.6, 0., 1.), grain = tFine(p); return mix(col, mix(vec3(.46, .57, .80), vec3(.86, .89, .94), lit) * lg * (.93 + .14 * grain), drift * .97);
}
`
