/**
 * Bell frogs, of the Drowned Wood. Each has one note and keeps it: the big dark ones low, the small pale ones high. They sit on
 * lily pads and sing one after the other, from the first pad to the last. A frog cannot change its note, but it does not mind
 * being carried to another pad, so whoever wants a tune moves the frogs.
 *
 *   const f = createFrogs(ctx, { seats: [{ x, z }, ...], notes: [4, 0, 7], tune: [0, 4, 7] })     half tones over a low G, one frog and one seat for each
 *   f.sing()            they go through it once now, whoever is listening
 *   f.frogs[i].seat     where each of them sits
 *   event 'frogs-in-tune' { frogs }, when they have sung it through and it was right
 * Without `tune` it is from low to high, which can also be seen: from big to small. They fall silent when somebody runs by.
 */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { heightAt, waterAt } from '../../world/layout.ts'
import { at, ball, tube } from '../body.ts'
import type { Player } from '../player.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt, type Paint } from './crabs.ts'

export interface Seat { x: number; z: number; /** the way they look; without it, at whoever comes */ yaw?: number; /** height, when it is not a pad on the water */ y?: number }
export interface Frog {
  /** half tones over a low G */ note: number; size: number; /** 0 low .. 1 high */ rank: number; seat: number; x: number; y: number; z: number; yaw: number
  /** 0 empty .. 1 full throat */ sac: number; /** seconds of singing left */ song: number; blink: number; shy: number; hop: number; fx: number; fy: number; fz: number; held: number; squash: number; squashV: number; look: number; up: number; seed: number; t: number; kick: number
}
export interface FrogOptions { seats: Seat[]; notes: number[]; /** the note wanted on each seat */ tune?: number[]; /** Who sits where at first: a frog for each seat. Left out: as `notes` has them. */ start?: number[]; /** 0 silent .. 1 they sing by themselves when somebody is near; by the clock if left out */ awake?: () => number; /** no lily pads, the seats are somebody else's */ bare?: boolean; /** nobody may be moved (yet) */ fixed?: () => boolean }

const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const BEAT = 0.62, DARK = C('#1c0f12')
/** Skins from the lowest note to the highest: the deep water, river jade, new leaves, butter, the lining of a shell. */
const SKINS: [string, string][] = [['#2f6f78', '#1d4756'], ['#4a9a76', '#2a6a5a'], ['#8cbc58', '#588a3e'], ['#ecc765', '#c08c3c'], ['#f2a78c', '#cc7466']]
const skinAt = (k: number, i: 0 | 1) => { const f = cl(k, 0, 1) * (SKINS.length - 1), a = Math.min(SKINS.length - 2, Math.floor(f)); return C(SKINS[a][i]).lerp(C(SKINS[a + 1][i]), f - a) }

/** An eye with a lid of its own, for skin('eye'): aK closes it, all the way it is an arched smile. */
export const eyeBall = (low: boolean) => sculpt([{ bone: 0, a: [0, 9, 0], r: [0.006, 0.006, 0.006] }], 0.03, () => DARK, [[ball(0.0435, 1, 1.05, 0.95, low ? 18 : 30), DARK, 0.5]])
/** Painted as masks: red how much of the skin's colour, green how much of the darker one on the back, blue the blush. Real colours have a roughness below 0.1 or over 0.9. */
let shapes: ReturnType<typeof make> | null = null
function make(low: boolean) {
  const q = low ? 1.75 : 1, W = new THREE.Color(), spots: [number, number, number, number][] = [[0.05, 0.25, -0.06, 0.03], [-0.055, 0.235, -0.085, 0.034], [0.012, 0.2, -0.135, 0.028], [0.1, 0.17, -0.1, 0.024], [-0.1, 0.165, -0.115, 0.02], [-0.018, 0.29, -0.012, 0.02], [0.15, 0.13, -0.045, 0.022], [-0.155, 0.12, -0.05, 0.026], [0.055, 0.14, -0.155, 0.018], [-0.05, 0.13, -0.165, 0.02]]
  const paint: Paint = (x, y, z, n) => {
    const belly = ss(0.02, 0.075, z - 0.25 * (y - 0.1) + 0.03 * n[2]) * ss(0.215, 0.185, y + 0.25 * Math.abs(x)) * ss(0.155, 0.1, Math.abs(x)); let d = 0
    for (const s of spots) d = Math.max(d, ss(s[3] * 1.15, s[3] * 0.8, Math.hypot(x - s[0], y - s[1], z - s[2])))
    const stripe = ss(0.02, 0.008, Math.abs(y - 0.2 + 0.4 * (z + 0.02)) ) * ss(0.02, -0.03, z) * ss(0.09, 0.13, Math.abs(x)); d = Math.max(d, 0.7 * stripe, 0.35 * ss(0.05, -0.12, z) * ss(0.12, 0.28, y))
    const blush = ss(0.042, 0.012, Math.hypot(Math.abs(x) - 0.125, (y - 0.193) * 1.35)) * ss(0.02, 0.06, z); return W.setRGB(1 - belly, d * (1 - belly), blush) }
  const toes = (x: number, z: number, yaw: number, r: number, n: number): Part[] => Array.from({ length: n }, (_, i) => { const a = yaw + (i - (n - 1) / 2) * 0.52, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; return [{ bone: 0, a: [x, 0.014, z], b: [X, 0.008, Z], r: [0.0115, 0.0066], k: 0.006 }, { bone: 0, a: [X, 0.0105, Z], r: [0.0125, 0.0105, 0.0125], k: 0.004 }] as Part[] }).flat()
  const trunk: Part[] = [
    { bone: 0, a: [0, 0.118, -0.03], r: [0.152, 0.112, 0.148] }, { bone: 0, a: [0, 0.205, 0.03], r: [0.158, 0.088, 0.122], k: 0.075 }, { bone: 0, a: [0, 0.165, 0.075], r: [0.115, 0.07, 0.085], k: 0.05 },
    ...[1, -1].flatMap(s => [{ bone: 0, a: [s * 0.087, 0.27, 0.05], r: [0.0555, 0.05, 0.0535], k: 0.03 }, { bone: 0, a: [s * 0.093, 0.243, 0.079], r: [0.043, 0.024, 0.03], rot: [0, s * 0.36, 0], k: 0.014 }, { bone: 0, a: [s * 0.142, 0.078, -0.052], r: [0.06, 0.074, 0.098], rot: [0.35, s * 0.3, 0], k: 0.02 }, { bone: 0, a: [s * 0.17, 0.03, 0.0], b: [s * 0.176, 0.018, 0.055], r: [0.028, 0.02], k: 0.02 }, { bone: 0, a: [s * 0.104, 0.12, 0.085], b: [s * 0.106, 0.03, 0.136], r: [0.033, 0.0145], k: 0.022 }] as Part[]),
  ], feet: Part[] = [1, -1].flatMap(s => [{ bone: 0, a: [s * 0.106, 0.038, 0.132], b: [s * 0.106, 0.016, 0.141], r: [0.0145, 0.0135], k: 0.001 }, ...toes(s * 0.106, 0.141, s * 0.3, 0.042, 4), { bone: 0, a: [s * 0.174, 0.022, 0.03], b: [s * 0.178, 0.014, 0.06], r: [0.02, 0.014], k: 0.002 }, ...toes(s * 0.178, 0.058, s * 0.4, 0.058, 4)] as Part[])
  const face = new Field(trunk), on = (x: number, y: number, out = 0.0012) => { const h = face.ray([x * 1.6, y, 0.5], [-x * 0.6 / 0.4, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  const K = low ? 18 : 34, line = (from: number, to: number, f: (t: number) => number) => Array.from({ length: K + 1 }, (_, i) => { const t = i / K; return on(lerp(from, to, t), f(t * 2 - 1)) })
  // one very wide mouth, level, with the corners just turned up into the cheeks
  const smile = tube(line(-0.107, 0.107, u => 0.179 + 0.013 * u * u + 0.014 * u ** 6), t => 0.0015 + 0.0014 * Math.sin(t * Math.PI) ** 0.4, K, low ? 5 : 7), nos = [1, -1].map(s => { const p = on(s * 0.017, 0.222); return at(ball(0.0042, 1.25, 0.8, 0.5, 8), p.x, p.y, p.z) })
  const body = sculpt(trunk, 0.0125 * q, paint, [[smile, DARK, 0.05], ...nos.map(g => [g, DARK, 0.05] as [THREE.BufferGeometry, THREE.Color, number])], 0.5)
  const toe = sculpt(feet, 0.0068 * (low ? 1.75 : 1), paint, [], 0.5)
  
  // a lily pad: a disc with a notch, its rim turned up, veins in the paint
  const R = low ? 3 : 5, A = low ? 28 : 56, P: number[] = [], N: number[] = [], Kc: number[] = [], I: number[] = []
  const cut = 0.2, dish = (r: number, a: number) => 0.012 + 0.03 * ss(0.8, 1, r) * (1 + 0.35 * Math.sin(a * 5 + 1)) - 0.008 * ss(0.6, 0, r) + 0.004 * Math.sin(a * 9) * r
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const r = Math.sqrt(i / R), a = cut + (Math.PI * 2 - cut * 2) * j / A, e = r * (1 + 0.025 * Math.sin(a * 7)), v = Math.abs(Math.sin(a * 6.5)); P.push(Math.sin(a) * e, dish(r, a), Math.cos(a) * e); N.push(-Math.sin(a) * 0.5 * ss(0.75, 1, r), 1, -Math.cos(a) * 0.5 * ss(0.75, 1, r)); W.set('#5f9a4a').lerp(C('#a9c96a'), 0.75 * ss(0.12, 0.03, v * (0.3 + r))).lerp(C('#8a5a4a'), 0.55 * ss(0.9, 1, r)); Kc.push(W.r, W.g, W.b); if (i < R && j < A) { const o = i * (A + 1) + j; I.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2) } }
  const pad = new THREE.BufferGeometry(); pad.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pad.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); pad.setAttribute('color', new THREE.Float32BufferAttribute(Kc, 3)); pad.setIndex(I)
  return { body, toe, eye: eyeBall(low), pad }
}
/** Damp skin, a throat with light in it, and eyes that close: which of them, by `part`. */
export const skin = (part: 'body' | 'eye') => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough; attribute vec3 aSkin, aBack; attribute float aK, aHeld; varying float vRough, vK, vSac; varying vec3 vO, vS, vB;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 bp = position; vSac = 0.; ${part === 'body' ? `
      { /* the throat fills: the skin itself swells into a ball under the mouth */ vec3 c = vec3(0., .108, .115); vec2 q = (bp.xy - vec2(0., .106)) / vec2(.1, bp.y > .106 ? .07 : .085); float w = smoothstep(1., .45, length(q)) * smoothstep(.03, .06, bp.z) * aK;
        vec3 d = normalize(vec3(q.x * .95, q.y * .9, max(.08, 1.15 - dot(q, q))));  bp = mix(bp, c + d * vec3(.098, .078, .125), w); objectNormal = normalize(mix(objectNormal, d, w)); vSac = w; }
      { /* carried: what is low hangs down */ float w = smoothstep(.1, .01, bp.y) * aHeld, z0 = bp.z > .1 ? .125 : .01; bp.y -= w * (.055 + max(0., bp.z - z0) * .9); bp.z = mix(bp.z, z0, w * .72); bp.x *= 1. - .16 * w; }` : ''}`).replace('#include <begin_vertex>', 'vec3 transformed = bp;\nvRough = aRough; vO = position; vS = aSkin; vB = aBack; vK = aK;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vRough, vK, vSac; varying vec3 vO, vS, vB; float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', part === 'body' ? `
        float inkK = step(.1, vRough), fine = 1. - smoothstep(.0015, .006, length(fwidth(vO))), bump = n3(vO * 120.), big = n3(vO * 26. + vS * 40.), mot = n3(vO * 55. + vS.zxy * 30.);
        vec3 cream = mix(vec3(.98, .87, .62), vS, .07) * (.93 + .1 * mot), coat = mix(vS * (.7 + .4 * big + .24 * mot), vB, vColor.g * .85); cream = mix(cream, mix(vec3(1., .74, .42), vS, .16) * (.9 + .16 * smoothstep(.45, .7, n3(vO * vec3(60., 18., 60.)))), vSac * .8); coat = mix(coat, vS * 1.25 + .05, smoothstep(.72, .82, n3(vO * 62. + 7.)) * .3 * vColor.r);
        diffuseColor.rgb = mix(vColor.rgb, mix(mix(cream, coat, vColor.r), vec3(1., .47, .4), vColor.b * .55), inkK);` : `
        float gone = smoothstep(.8, .95, vK), lid = mix(.0475, -.02, vK) - .1 * vO.x * vO.x / .0435, shut = smoothstep(-.0008, .0008, vO.y - lid), arc = .017 - .72 * vO.x * vO.x / .0435, lash = max(smoothstep(.0045, .0015, abs(vO.y - lid)) * smoothstep(.02, .2, vK) * (1. - gone), smoothstep(.0034, .0018, abs(vO.y - arc) * inversesqrt(1. + 1100. * vO.x * vO.x)) * smoothstep(.031, .028, abs(vO.x)) * gone) * step(0., vO.z);
        float socket = smoothstep(.008, .0, vO.z + .35 * vO.y); vec2 e = vO.xy / .0435; float warm = smoothstep(.3, -.75, e.y) * smoothstep(1.05, .5, length(e));
        vec3 ball3 = mix(vec3(.014, .008, .01), vec3(.66, .31, .08), warm * .95); float spark = smoothstep(.3, .22, length((e - vec2(-.24, .36)) * vec2(1., .9))), spark2 = smoothstep(.14, .09, length(e - vec2(.32, -.3)));
        float isSkin = max(max(shut, socket), gone); diffuseColor.rgb = mix(ball3, vS * 1.02, isSkin); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .015, .02), lash * (1. - socket * (1. - gone)) * .92);`)
      .replace('#include <roughnessmap_fragment>', part === 'body' ? 'float roughnessFactor = inkK > .5 ? mix(.62, .2, smoothstep(.42, .66, big * .6 + mot * .4) * (.35 + .65 * vColor.r)) - .12 * vSac : .5;' : 'float roughnessFactor = mix(.06, .42, isSkin);')
      .replace('#include <normal_fragment_maps>', part === 'body' ? 'if (inkK > .5 && fine > .01) { vec3 q = vO * 120.; vec3 gd = vec3(n3(q + vec3(.4,0,0)), n3(q + vec3(0,.4,0)), n3(q + vec3(0,0,.4))) - bump; normal = normalize(normal - gd * .5 * fine * (.35 + .65 * vColor.r)); }' : '')
      .replace('#include <emissivemap_fragment>', part === 'body' ? 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1., .75) * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6) * .3 * inkK + mix(vec3(1., .66, .28), vS, .15) * vSac * vSac * (.12 + .4 * pow(saturate(dot(normal, normalize(vViewPosition))), 1.6));' : 'totalEmissiveRadiance += vec3(.95) * (spark + spark2 * .5) * (1. - isSkin);') }
  m.customProgramCacheKey = () => 'frog5' + part; return m
}
/** A low G, as the audio's bell has it. */
const pitchOf = (note: number) => 2 ** (note / 12)

export function createFrogs(ctx: Ctx, o: FrogOptions) {
  const low = ctx.quality === 'low', S = shapes ??= make(low), n = o.notes.length, group = new THREE.Group(), W = ctx.spaces.world, P = ctx.player as Player; group.name = 'bell-frogs'
  const sorted = [...o.notes].sort((a, b) => a - b), tune = o.tune ?? sorted, mid = o.seats.reduce((a, s) => [a[0] + s.x / o.seats.length, a[1] + s.z / o.seats.length], [0, 0]), wide = Math.max(...o.seats.map(s => Math.hypot(s.x - mid[0], s.z - mid[1])))
  const mats = { body: skin('body'), eye: skin('eye') }
  const inst = (g0: THREE.BufferGeometry, m: THREE.Material, k: number, cast = true) => {
    const g = g0.clone(), a = new Float32Array(k * n * 3), b = new Float32Array(k * n * 3), K = new Float32Array(k * n); for (let i = 0; i < k * n; i++) { const r = n < 2 ? 0.4 : sorted.indexOf(o.notes[Math.floor(i / k)]) / (n - 1), c = skinAt(r, 0), d = skinAt(r, 1); a.set([c.r, c.g, c.b], i * 3); b.set([d.r, d.g, d.b], i * 3); K[i] = 0 }
    g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aBack', new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 1)); g.setAttribute('aHeld', new THREE.InstancedBufferAttribute(new Float32Array(k * n), 1)); const i = new THREE.InstancedMesh(g, m, k * n); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(i); return i }
  const M = { body: inst(S.body, mats.body, 1), toe: inst(S.toe, mats.body, 1), eye: inst(S.eye, mats.eye, 2, false) }, kOf = (m: THREE.InstancedMesh) => m.geometry.attributes.aK as THREE.InstancedBufferAttribute
  const padMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }), pads = o.bare ? null : new THREE.InstancedMesh(S.pad, padMat, o.seats.length); if (pads) { pads.receiveShadow = true; pads.castShadow = true; pads.frustumCulled = false; group.add(pads) }
  // where it touches: dark under the belly and under every hand and foot
  const sg = new THREE.PlaneGeometry(0.62, 0.62); sg.rotateX(-Math.PI / 2); const shade = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vQ; varying float vA; void main(){ vQ = position.xz; vA = length(instanceMatrix[1].xyz); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position.x, 0., position.z, 1.); }',
    fragmentShader: 'varying vec2 vQ; varying float vA; float b(vec2 c, vec2 r){ return smoothstep(1., .1, length((vQ - c) / r)); } void main(){ vec2 q = vec2(abs(vQ.x), vQ.y); float a = .72 * b(vec2(0., -.02), vec2(.2, .2)); a = max(a, .8 * smoothstep(1., .25, length((q - vec2(.11, .152)) / vec2(.062, .056)))); a = max(a, .8 * smoothstep(1., .25, length((q - vec2(.19, .065)) / vec2(.07, .085)))); gl_FragColor = vec4(.015, .03, .035, a * min(1., vA)); if (a < .01) discard; }' }), n); shade.frustumCulled = false; shade.renderOrder = 2; group.add(shade)
  const seats = o.seats.map((s, i) => ({ ...s, i, wet: s.y === undefined && waterAt(s.x, s.z) > heightAt(s.x, s.z), base: s.y ?? Math.max(waterAt(s.x, s.z), heightAt(s.x, s.z)), dip: 0, dipV: 0, turn: (i * 2.4) % 6.28, use: null as unknown as Interactable }))
  const size = (r: number) => lerp(1.32, 0.78, r)
  const frogs: Frog[] = o.notes.map((note, i) => { const rank = n < 2 ? 0.4 : sorted.indexOf(note) / (n - 1), k = o.start ? o.start.indexOf(i) : i, s = seats[k]; return { note, rank, size: size(rank), seat: k, x: s.x, y: s.base, z: s.z, yaw: s.yaw ?? i, sac: 0, song: 0, blink: 1 + i * 0.7, shy: 0, hop: 1, fx: s.x, fy: s.base, fz: s.z, held: 0, squash: 0, squashV: 0, look: 0, up: 0, seed: i * 3.7 + 1, t: i * 1.3, kick: 0 } })
  let mine: Frog | null = null, turn = -1, wait = 2, beat = 0, right = false, told = false
  const on = (seat: number) => frogs.find(f => f.seat === seat && f !== mine) ?? null, HL = V(0, 0, 0), HR = V(0, 0, 0), A = V(0, 0, 0), s3 = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), root = new THREE.Matrix4(), m = new THREE.Matrix4(), hand = V(0, 0, 0)
  const land = (f: Frog, seat: number) => { f.seat = seat; f.fx = f.x; f.fy = f.y; f.fz = f.z; f.hop = 0; f.squashV = 1.6 }
  const take = (f: Frog) => { f.seat = -1; f.song = 0; mine = f; f.kick = 1; turn = -1; wait = 3; ctx.audio.play('pluck', { at: hand.set(f.x, f.y, f.z), volume: 0.6 }); P.rig.arms = [HL, HR] }
  /** One of them gives its note. */
  const note = (f: Frog, vol = 1, len = BEAT) => { f.song = Math.max(f.song, len); const p = hand.set(f.x, f.y + 0.2, f.z); ctx.audio.play('bell', { at: p, pitch: pitchOf(f.note + 12), volume: 0.34 * vol }); ctx.audio.play('talk', { at: p, pitch: 0.42 * pitchOf(f.note * 0.5), volume: 0.22 * vol }) }
  const sing = () => { if (turn < 0 && !mine) { turn = 0; beat = 0.25; right = true; ctx.audio.quiet(seats.length * BEAT + 4) } }
  for (const s of seats) ctx.interactables.add(s.use = { space: 'world', position: V(s.x, s.base, s.z), radius: 1.55, priority: 2, prompt: () => o.fixed?.() ? null : mine ? on(s.i) ? 'Swap the frogs' : 'Put the frog down here' : on(s.i) ? on(s.i)!.hop < 1 ? null : 'Pick up the frog' : null,
    interact() { const there = on(s.i); if (mine) { const f = mine; mine = null; P.rig.arms = null; void P.act('place', V(s.x, s.base, s.z)); land(f, s.i); if (there) take(there); else wait = 1.7 } else if (there) { void P.act('pick', V(there.x, there.y + 0.12, there.z)); take(there) } } })
  function update(dt: number) {
    if (ctx.space.id !== 'world') { group.visible = false; if (mine) home(); return } dt = Math.min(dt, 0.1); const cam = ctx.cam.camera.position; group.visible = Math.hypot(cam.x - mid[0], cam.z - mid[1]) < 80 + wide || mine !== null; if (!group.visible) return
    const pd = Math.hypot(P.position.x - mid[0], P.position.z - mid[1]), pv = Math.hypot(P.velocity.x, P.velocity.z), h = ctx.clock.hour, awake = o.awake ? o.awake() : 0.35 + 0.65 * Math.max(ss(17, 18.5, h), 1 - ss(6, 7.5, h))
    if (mine && pd > wide + 14) home()
    // ---- the song
    if (turn >= 0) { if ((beat -= dt) <= 0) { if (turn >= seats.length) { turn = -1; wait = awake > 0.6 ? 6 : 14; if (right) { for (const f of frogs) note(f, 0.55, 1.7); if (!told) { told = true; ctx.events.emit('frogs-in-tune', { frogs: api }) } } } else { const f = on(turn); if (f && f.shy <= 0) note(f); if (!f || f.note !== tune[turn] || f.shy > 0) right = false; turn++; beat = BEAT } } }
    else if (!mine && pd < wide + 9 && awake > 0.05 && frogs.every(f => f.hop >= 1 && f.shy <= 0) && (wait -= dt) <= 0) sing()
    for (const s of seats) { const f = on(s.i), load = f && f.hop >= 1 && s.wet ? 0.02 * f.size : 0; s.dipV += ((load - s.dip) * 90 - s.dipV * 7) * dt; s.dip += s.dipV * dt; if (pads) { const r = 0.27 * 1.16, b = s.wet ? 0.006 * Math.sin(ctx.time * 1.1 + s.i * 2) : 0; E.set(0.02 * Math.sin(ctx.time * 0.9 + s.i), s.turn, 0.02 * Math.cos(ctx.time * 0.8 + s.i * 3) + s.dipV * 0.25); m.compose(A.set(s.x, s.base - s.dip + b, s.z), Q.setFromEuler(E), s3.set(r, r, r)); pads.setMatrixAt(s.i, m) } }
    if (pads) pads.instanceMatrix.needsUpdate = true
    frogs.forEach((f, i) => pose(f, i, dt, pv)); for (const x of Object.values(M)) { x.instanceMatrix.needsUpdate = true; kOf(x).needsUpdate = x.geometry.attributes.aHeld.needsUpdate = true } shade.instanceMatrix.needsUpdate = true
  }
  /** Left behind or carried off: it is back on an empty seat. */
  function home() { if (!mine) return; const f = mine, s = seats.find(s => !on(s.i))!; mine = null; P.rig.arms = null; land(f, s.i); f.hop = 1; f.x = s.x; f.y = s.base; f.z = s.z; wait = 3 }
  function pose(f: Frog, i: number, dt: number, pv: number) {
    f.t += dt; const px = P.position.x - f.x, pz = P.position.z - f.z, d = Math.hypot(px, pz), ease = (k: number) => 1 - Math.exp(-dt * k); let hop = 0, pitch = 0
    if (f !== mine && d < 2.6 && pv > 4.6) { f.shy = 1.6; f.song = 0 } else f.shy = Math.max(0, f.shy - dt); if (f !== mine) f.held += (0 - f.held) * ease(12)
    if (f === mine) { // in both arms, against the chest, and it looks ahead
      const L = P.look.size, r = P.object; f.held += (1 - f.held) * ease(7); const y = 0.36 - 0.135 * f.size + 0.008 * Math.sin(f.t * 5) * Math.min(1, pv), z = 0.2 + 0.075 * f.size; HL.set(0.07 * f.size, y + 0.075 * f.size, z + 0.115 * f.size); HR.set(-0.07 * f.size, y + 0.055 * f.size, z + 0.115 * f.size); A.set(0, y, z).multiplyScalar(L); r.updateWorldMatrix(true, false); r.localToWorld(A); A.y = Math.max(A.y, waterAt(P.position.x, P.position.z) - 0.02); const k = f.held > 0.985 ? 1 : ease(14); f.x += (A.x - f.x) * k; f.y += (A.y - f.y) * k; f.z += (A.z - f.z) * k; f.yaw += Math.atan2(Math.sin(P.yaw - f.yaw), Math.cos(P.yaw - f.yaw)) * ease(12); f.kick = Math.max(0, f.kick - dt * 0.8)
    } else { const s = seats[f.seat], y = s.base - s.dip + (o.bare ? 0 : 0.0125 + (s.wet ? 0.006 * Math.sin(ctx.time * 1.1 + s.i * 2) : 0))
      if (f.hop < 1) { const was = f.hop; f.hop = Math.min(1, f.hop + dt / 0.46); const u = f.hop; f.x = lerp(f.fx, s.x, u); f.z = lerp(f.fz, s.z, u); f.y = lerp(f.fy, y, u) + 0.34 * 4 * u * (1 - u) * Math.min(1, 0.4 + Math.hypot(f.fx - s.x, f.fz - s.z)); hop = Math.sin(u * Math.PI); pitch = -0.5 * Math.cos(u * Math.PI) * hop; if (f.hop >= 1 && was < 1) { f.squashV = -3.4; s.dipV += 0.35 * f.size; ctx.audio.play(s.wet ? 'plop' : 'land', { at: hand.set(f.x, f.y, f.z), pitch: 1.5 - f.size * 0.4, volume: 0.45 }); note(f, 0.7); wait = Math.max(wait, 1.5) } }
      else { f.x = s.x; f.z = s.z; f.y = y } const want = s.yaw ?? (d < 7 ? Math.atan2(px, pz) : Math.atan2(mid[0] - s.x, mid[1] - s.z) + 0.6 * Math.sin(f.seed)), e = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)); if (Math.abs(e) > (s.yaw === undefined && f.hop >= 1 ? 0.5 : 0.02) || f.look) { f.look = Math.abs(e) > 0.06 ? 1 : 0; f.yaw += cl(e * 5, -3.2, 3.2) * dt } }
    // ---- throat and body: a breath in, the note, and the throat goes down again
    f.song = Math.max(0, f.song - dt); const full = f.song > 0.16 ? 1 : 0; f.sac += (full - f.sac) * ease(full ? 15 : 7); f.up += (full - f.up) * ease(9)
    f.squashV += (-f.squash * 210 - f.squashV * 13) * dt; f.squash = cl(f.squash + f.squashV * dt, -0.22, 0.2); const breath = Math.sin(f.t * 2.4 + f.seed), duck = ss(0, 0.4, f.shy), sy = 1 + f.squash + 0.012 * breath - 0.13 * duck + 0.1 * hop + 0.035 * f.up, sx = 1 / Math.sqrt(sy), s = f.size, trem = f.sac * 0.02 * Math.sin(f.t * 60)
    root.compose(A.set(f.x, f.y, f.z), Q.setFromEuler(E.set(pitch - 0.16 * f.up + (f === mine ? -0.12 + 0.09 * f.kick * Math.sin(f.t * 14) : 0), f.yaw, f === mine ? 0.05 * Math.sin(f.t * 5) * Math.min(1, pv) : 0.05 * f.up * Math.sin(f.t * 5), 'YXZ')), s3.set(s * sx, s * sy, s * sx)); for (const x of [M.body, M.toe]) { x.setMatrixAt(i, root); kOf(x).setX(i, f.sac * 0.96 + 0.04 + 0.05 * (1 - f.sac) * Math.sin(f.t * 13) * (0.5 + 0.5 * Math.sin(f.t * 0.9 + f.seed)) + trem); (x.geometry.attributes.aHeld as THREE.InstancedBufferAttribute).setX(i, f.held) }
    { const w = f === mine ? 1e-4 : 1 - 0.95 * hop; m.compose(A.set(f.x, f.y + 0.003, f.z), Q.setFromAxisAngle(s3.set(0, 1, 0), f.yaw), s3.set(s, w, s)); shade.setMatrixAt(i, m) }
    // ---- eyes: shut while it sings, sunk a little in a blink and in fright
    f.blink -= dt; if (f.blink < -0.17) f.blink = 2 + ((f.seed * 13 + f.t) % 3.5); const bl = f.blink < 0 ? Math.sin(-f.blink / 0.17 * Math.PI) : 0, shut = Math.max(bl, ss(0.15, 0.75, f.up), 0.45 * duck)
    for (const e of [0, 1]) { const g = e ? -1 : 1; m.compose(A.set(g * 0.0885, 0.283 - 0.008 * shut - 0.016 * duck, 0.0655), Q.setFromEuler(E.set(-0.1, g * 0.36, 0, 'YXZ')), s3.setScalar(1.12)).premultiply(root); M.eye.setMatrixAt(i * 2 + e, m); kOf(M.eye).setX(i * 2 + e, shut) }
  }
  const api = { group, frogs, seats, update, sing, /** the right order was sung at least once */ get tuned() { return told }, get held() { return mine }, get singing() { return turn >= 0 },
    dispose() { home(); group.removeFromParent(); for (const s of seats) ctx.interactables.delete(s.use); for (const x of Object.values(M)) { x.geometry.dispose(); x.dispose() } for (const x of Object.values(mats)) x.dispose(); padMat.dispose(); sg.dispose(); shade.dispose(); (shade.material as THREE.Material).dispose(); pads?.dispose() } }
  W.scene.add(group); return api
}
export type Frogs = ReturnType<typeof createFrogs>
