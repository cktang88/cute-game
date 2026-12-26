/**
 * Lantern crabs, of the Saltings. By day they sit dug into the sand with only their eyes out. At dusk they come up, and whatever
 * small light one of them finds it picks up and carries in its big claw. Those who carry one stand in a row, dimmest first.
 *
 *   const c = createCrabs(ctx, { x, z, r: 9, count: 7, row: { x0, z0, x1, z1 } })     in a setup; lamps have to be known before the first frame
 *   c.light(x, z, 3, 'jar')      a light on the ground, brightness 1 to 6: the nearest crab with empty claws comes for it
 *   c.order()                    who stands in the row, dimmest first, or null while they are still finding their places
 *   event 'crabs-lined' { crabs, order }, each time a row has settled in a new order
 * Shy of anybody running; come nearer to anybody who stands still, and follow a light in your paw.
 */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { heightAt, rng, waterAt } from '../../world/layout.ts'
import { lamp, type Lamp } from '../../explore/kit.ts'
import { at, ball, tube } from '../body.ts'
import { Field, type Part } from '../sdf.ts'

export type LightKind = 'candle' | 'jar' | 'glass'
export interface SmallLight { kind: LightKind; /** 1 to 6 */ bright: number; x: number; y: number; z: number; /** whoever has it */ crab: Crab | null; mine: boolean; glow: number; off: number; lamp: Lamp | null; use: Interactable }
interface Leg { side: number; k: number; foot: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number }
export interface Crab {
  x: number; z: number; y: number; yaw: number; size: number; tint: number; light: SmallLight | null; legs: Leg[]; vx: number; vz: number
  /** 0 dug in .. 1 up */ out: number; /** 0 .. 1 ducked down in fright */ duck: number; scare: number; wait: number; gx: number; gz: number; face: number; eye: number; blink: number; look: number; /** seconds since it took the light */ hold: number; claw: THREE.Vector3; crx: number; lookUp: number; lift: number; bob: number; at: number; want: SmallLight | null; seed: number; t: number; tilt: number
}
export interface CrabOptions { x: number; z: number; r: number; count: number; /** where they line up: the dimmest at x0, z0 */ row?: { x0: number; z0: number; x1: number; z1: number }; /** 0 asleep .. 1 about; by the clock if left out */ awake?: () => number; /** at home in the water up to this depth */ wade?: number; /** 0 .. 1: a claw held before every light, theirs and the player's */ dim?: () => number }

const cl = THREE.MathUtils.clamp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const CORAL = C('#e07a58'), DEEP = C('#a8432f'), CREAM = C('#fbe9cd'), BLUSH = C('#ff9d92'), DARK = C('#1c0f12')
export type Paint = (x: number, y: number, z: number, n: number[]) => THREE.Color
const T = C('#fff')
/** A sculpted piece, painted by place. */
export function sculpt(parts: Part[], cell: number, paint: Paint, extra: [THREE.BufferGeometry, THREE.Color | ((x: number, y: number, z: number) => THREE.Color), number][] = [], rough = 0.42) {
  const f = new Field(parts), m = f.mesh(cell), P = [...m.position], N: number[] = [], K: number[] = [], R: number[] = [], I: number[] = [...m.index], n = [0, 0, 0]
  for (let i = 0; i < P.length; i += 3) { f.grad(P[i], P[i + 1], P[i + 2], n); N.push(n[0], n[1], n[2]); const c = paint(P[i], P[i + 1], P[i + 2], n); K.push(c.r, c.g, c.b); R.push(rough) }
  for (const [g, c, r] of extra) { const o = P.length / 3, p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); const k = typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c; K.push(k.r, k.g, k.b); R.push(r) } const x = g.index!; for (let i = 0; i < x.count; i++) I.push(x.getX(i) + o); g.dispose() }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aRough', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); return g
}
const speck = (x: number, y: number, z: number, d: number, seed: number) => { // freckles: the nearest of scattered points
  const X = x * d, Y = y * d, Z = z * d, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); let best = 9
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const h = (q: number) => { const s = Math.sin((a + i) * 127.1 + (b + j) * 311.7 + (c + k) * 74.7 + q + seed) * 43758.5; return s - Math.floor(s) }, r = 0.55 + 0.9 * h(9); best = Math.min(best, Math.hypot(a + i + h(1) - X, b + j + h(2) - Y, c + k + h(3) - Z) / r) }
  return best
}
let shapes: ReturnType<typeof make> | null = null
function make(low: boolean) {
  const q = low ? 2.5 : 1.55, shell: Paint = (x, y, z, n) => { // coral above, cream below, freckles on the back, a blush under the eyes
    const under = ss(0.015, -0.035, y - 0.02 * n[1]); T.copy(CORAL).lerp(DEEP, 0.5 * ss(0.03, 0.12, y) * ss(0.06, -0.12, z)); T.lerp(CREAM, 0.92 * ss(0.36, 0.26, speck(x, y, z, 15, 3)) * ss(0.045, 0.08, y) * ss(0.16, 0.1, z)); T.lerp(DEEP, 0.55 * ss(0.012, 0.004, Math.abs(y - 0.043 - 0.02 * Math.abs(x) / 0.2)) * ss(0.12, 0.17, Math.hypot(x, z * 1.3))); T.lerp(CREAM, under)
    return T.lerp(BLUSH, 0.95 * ss(0.05, 0.012, Math.hypot(Math.abs(x) - 0.092, (y - 0.04) * 1.3)) * ss(0.04, 0.08, z)).multiplyScalar(0.94 + 0.1 * n[1]) }
  const trunk: Part[] = [
    { bone: 0, a: [0, 0.035, 0], r: [0.205, 0.105, 0.145] }, { bone: 0, a: [0, 0.0, 0.03], r: [0.15, 0.078, 0.115], k: 0.06 }, { bone: 0, a: [0, 0.07, -0.045], r: [0.15, 0.085, 0.1], k: 0.06 },
    ...[1, -1].flatMap(s => [{ bone: 0, a: [s * 0.175, 0.055, 0.045], b: [s * 0.232, 0.085, 0.066], r: [0.028, 0.007], k: 0.026 }, { bone: 0, a: [s * 0.12, 0.05, 0.05], b: [s * 0.19, 0.05, -0.01], r: [0.045, 0.04], k: 0.02 }, { bone: 0, a: [s * 0.195, 0.045, -0.005], b: [s * 0.226, 0.055, -0.002], r: [0.024, 0.008], k: 0.025 }, { bone: 0, a: [s * 0.055, 0.105, 0.085], r: [0.034, 0.028, 0.034], k: 0.03 }] as Part[]),
  ], face = new Field(trunk), on = (x: number, y: number, out = 0.0012) => { const h = face.ray([x, y, 0.4], [0, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  // a small smile, high up between the claws, where it is seen from above
  const body = sculpt(trunk, 0.0125 * q, shell), smile = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.01, 0.01, 0.01] }], 0.03, () => DARK, [[tube([-0.04, -0.03, -0.018, 0, 0.018, 0.03, 0.04].map(x => on(x, 0.03 + 11 * x * x)), t => 0.0042 * (0.5 + Math.sin(t * Math.PI) * 0.6), low ? 10 : 18, 6), DARK, 0.28]]), oh = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.01, 0.01, 0.01] }], 0.03, () => DARK, [[(() => { const c = on(0, 0.033, 0), g = ball(0.0125, 1, 0.85, 0.35, 12); g.translate(c.x, c.y, c.z); return g })(), DARK, 0.28]])
  const stalk = sculpt([{ bone: 0, a: [0, -0.01, 0], b: [0, 0.06, 0.002], r: [0.021, 0.0165] }, { bone: 0, a: [0, 0.098, 0], r: [0.043, 0.05, 0.041], k: 0.02 }], 0.0085 * q, (x, y, z) => T.copy(CORAL).lerp(CREAM, ss(0.05, 0.085, y) * 0.85).lerp(CORAL, 0.8 * ss(0.115, 0.14, y - z * 0.3)))
  const eyes = new THREE.BufferGeometry(); { const s = low ? 12 : 18, e = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.01, 0.01, 0.01] }], 0.02, () => DARK, [[at(ball(0.0385, 1, 1.18, 0.72, s), 0, 0.1, 0.0195), (x, y, z) => { const w = ss(0.106, 0.062, y) * ss(0.02, 0.04, z); return T.copy(DARK).lerp(C('#8a3f1c'), w * 0.75) }, 0.06], [at(ball(0.0118, 1, 1.1, 0.4, 10), -0.011, 0.119, 0.0455, -0.35, -0.25), C('#ffffff'), 0.2], [at(ball(0.0052, 1, 1, 0.4, 8), 0.014, 0.084, 0.0445, 0.2, 0.3), C('#ffe2c0'), 0.2]]); eyes.copy(e) }
  const claw = (k: number, big: boolean): [THREE.BufferGeometry, THREE.BufferGeometry] => { // palm with the lower finger; thumb. The big one is hollowed like a dish
    const c: Paint = (x, y, z) => T.copy(CORAL).lerp(CREAM, ss(0.03, 0.1, y / k) * 0.92).lerp(CREAM, 0.8 * ss(0.28, 0.16, speck(x / k, y / k, z / k, 24, 8)))
    return [sculpt([{ bone: 0, a: [0, 0, 0], r: [0.03 * k, 0.03 * k, 0.03 * k] }, { bone: 0, a: [0, 0.055 * k, 0], r: [0.05 * k, 0.058 * k, 0.036 * k], k: 0.03 }, { bone: 0, a: [-0.03 * k, 0.09 * k, 0], b: [-0.046 * k, 0.128 * k, 0.004 * k], r: [0.027 * k, 0.019 * k], k: 0.025 }, { bone: 0, a: [-0.046 * k, 0.128 * k, 0.004 * k], b: [-0.024 * k, 0.168 * k, 0.004 * k], r: [0.019 * k, 0.006 * k], k: 0.012 }, ...[0.112, 0.132].map(y => ({ bone: 0, a: [-0.024 * k, y * k, 0.003], r: [0.0075 * k, 0.0065 * k, 0.0075 * k], k: 0.005 }) as Part), ...(big ? [{ bone: 0, a: [0.012 * k, 0.128 * k, 0], r: [0.026 * k, 0.03 * k, 0.05 * k], cut: true, k: 0.012 } as Part] : [])], 0.009 * q * Math.max(1, k * 0.8), c),
      sculpt([{ bone: 0, a: [0, 0, 0], r: [0.02 * k, 0.02 * k, 0.02 * k] }, { bone: 0, a: [0.006 * k, 0.012 * k, 0], b: [0.016 * k, 0.05 * k, 0.003 * k], r: [0.021 * k, 0.015 * k], k: 0.02 }, { bone: 0, a: [0.016 * k, 0.05 * k, 0.003 * k], b: [-0.004 * k, 0.086 * k, 0.003 * k], r: [0.015 * k, 0.005 * k], k: 0.01 }], 0.007 * q, c)] }
  const big = claw(1.35, true), small = claw(0.85, false)
  const upper = sculpt([{ bone: 0, a: [0, 0, 0], b: [0, 0.5, 0], r: [0.1, 0.12] }, { bone: 0, a: [0, 0.75, 0.0], b: [0, 1, 0], r: [0.13, 0.085], k: 0.12 }], 0.075 * q, (x, y) => T.copy(DEEP).lerp(CORAL, ss(0, 0.45, y)).lerp(CREAM, 0.75 * ss(0.12, 0.03, Math.abs(y - 0.93))))
  const lower = sculpt([{ bone: 0, a: [0, 0, 0], b: [0, 0.45, 0.03], r: [0.085, 0.088] }, { bone: 0, a: [0, 0.45, 0.03], b: [0, 1, 0], r: [0.085, 0.02], k: 0.05 }], 0.062 * q, (x, y) => T.copy(CREAM).lerp(CORAL, ss(0.12, 0.3, y) * ss(0.75, 0.5, y)).lerp(DEEP, ss(0.8, 0.95, y)))
  return { body, smile, oh, stalk, eyes, big, small, upper, lower }
}
/** The lights themselves: a stub of candle, a jar of glow-worms, a lump of sea glass that kept the sun. */
function lightShapes() {
  const wax = C('#f6e3bd'), glow = C('#ffd98a'), one = (list: [THREE.BufferGeometry, THREE.Color, number][]) => sculpt([{ bone: 0, a: [0, -9, 0], r: [0.002, 0.002, 0.002] }], 0.004, () => wax, list)
  const lathe = (p: number[][], s = 18) => { const g = new THREE.LatheGeometry(p.map(v => new THREE.Vector2(v[0], v[1])), s); g.computeVertexNormals(); return g }
  const flame = lathe([[0, 0], [0.008, 0.006], [0.0105, 0.015], [0.007, 0.03], [0.0025, 0.043], [0, 0.048]], 12); flame.translate(0, 0.062, 0)
  const rock = ball(0.034, 1.1, 0.9, 0.85, 14), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 90 + 1) * Math.cos(y * 80) + 0.1 * Math.sin(z * 110 + x * 40); p.setXYZ(i, x * k, y * k + 0.034, z * k) } rock.computeVertexNormals()
  return {
    candle: one([[lathe([[0, 0], [0.03, 0], [0.031, 0.006], [0.027, 0.012], [0.0265, 0.04], [0.029, 0.046], [0.027, 0.052], [0.018, 0.05], [0, 0.047]]), wax, 0.5], [tube([V(0, 0.046, 0), V(0.001, 0.056, 0), V(0.003, 0.065, 0)], 0.0017, 5, 5), DARK, 0.9], [tube([V(0.026, 0.044, 0.006), V(0.029, 0.03, 0.007), V(0.029, 0.016, 0.007)], t => 0.004 + 0.003 * t, 6, 6), wax, 0.5], [flame, glow, -1]]),
    jar: one([[lathe([[0, 0], [0.03, 0], [0.036, 0.006], [0.037, 0.04], [0.033, 0.052], [0.024, 0.058], [0.024, 0.064]]), C('#d9c79a'), -0.16], ...([[0.008, 0.018, 0.027], [-0.014, 0.034, 0.024], [0.016, 0.043, -0.02], [-0.02, 0.014, -0.02], [0.027, 0.03, 0.01], [-0.03, 0.026, 0.004]] as const).map(v => [at(ball(0.0085, 1.35, 1, 0.8, 8), v[0], v[1], v[2]), glow, -1] as [THREE.BufferGeometry, THREE.Color, number]), [lathe([[0.027, 0.06], [0.028, 0.062], [0.028, 0.072], [0.025, 0.076], [0, 0.077]]), C('#b98d55'), 0.7], [tube([V(0.0, 0.063, 0.0255), V(0.018, 0.063, 0.018), V(0.0255, 0.063, 0), V(0.018, 0.063, -0.018), V(0, 0.063, -0.0255), V(-0.018, 0.063, -0.018), V(-0.0255, 0.063, 0), V(-0.018, 0.063, 0.018)], 0.0032, 24, 5, true), C('#c9a878'), 0.9]]),
    glass: one([[rock, C('#ffcf86'), -0.75]]),
  }
}
let glowShapes: ReturnType<typeof lightShapes> | null = null
const skin = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough; varying float vRough; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = aRough; vO = position + vec3(instanceMatrix[3].x * 0.) + float(gl_InstanceID) * .37;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying float vRough; varying vec3 vO; float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat shellK = step(.3, vRough), wear = n3(vO * 38.), grain = n3(vO * 210.), fine = 1. - smoothstep(.0015, .006, length(fwidth(vO))); diffuseColor.rgb *= mix(1., (.74 + .4 * wear) * (1. + (grain - .5) * .34 * fine), shellK);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(abs(vRough), .4 + .4 * wear, shellK);')
    .replace('#include <normal_fragment_maps>', 'if (shellK > .5 && fine > .01) { vec3 q = vO * 210.; vec3 gd = vec3(n3(q + vec3(.4,0,0)), n3(q + vec3(0,.4,0)), n3(q + vec3(0,0,.4))) - grain; normal = normalize(normal - gd * .55 * fine); }')
    .replace('#include <emissivemap_fragment>', 'if (vRough > .15 && vRough < .25) totalEmissiveRadiance += diffuseColor.rgb * .45; totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .5, .35) * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.) * .1 * shellK;') }; m.customProgramCacheKey = () => 'crab4'; return m }
/** Parts with a roughness below nothing shine by themselves, as strongly as the light is bright. */
const shine = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough, aGlow; varying float vRough, vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = aRough; vGlow = aGlow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough, vGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.12, abs(vRough));').replace('#include <emissivemap_fragment>', 'if (vRough < 0.) totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .82, .56) * -vRough * vGlow; else totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .6, .3) * .16 * vGlow;') }; m.customProgramCacheKey = () => 'crablight1'; return m }

const pool: Lamp[] = []
/** Room among the world's lamps for lights that are put down later. */
export const crabLamps = (n = 10) => { while (pool.length < n) { const l: Lamp = lamp(0, -50, 0, '#ffb45c', 0, 0.55); l.moves = true; l.on = 0; pool.push(l) } }
const free = new Set<Lamp>()
/** One of those lamps, for as long as something shines; null when all are in use. */
export const takeLamp = () => { const l = pool.find(p => !free.has(p)) ?? null; if (l) free.add(l); return l }
export const giveLamp = (l: Lamp) => { l.on = 0; free.delete(l) }

export function createCrabs(ctx: Ctx, o: CrabOptions) {
  const low = ctx.quality === 'low', S = shapes ??= make(low), G = glowShapes ??= lightShapes(), R = rng(Math.round(o.x * 13 + o.z * 7) + 77), n = o.count, group = new THREE.Group(); group.name = 'lantern-crabs'
  const mat = skin(), glow = shine(), lit = new Set<SmallLight>(), wade = o.wade ?? 0.12, MAX = 12
  const inst = (g: THREE.BufferGeometry, c: number, m: THREE.Material = mat, cast = true) => { const i = new THREE.InstancedMesh(g, m, c); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(i); return i }
  const M = { body: inst(S.body, n), smile: inst(S.smile, n, mat, false), oh: inst(S.oh, n, mat, false), arm: inst(S.upper, n * 2), fore: inst(S.upper, n * 2), stalk: inst(S.stalk, n * 2), eyes: inst(S.eyes, n * 2, mat, false), big: inst(S.big[0], n), bigT: inst(S.big[1], n), small: inst(S.small[0], n), smallT: inst(S.small[1], n), upper: inst(S.upper, n * 8), lower: inst(S.lower, n * 8) }
  const L = Object.fromEntries((['candle', 'jar', 'glass'] as const).map(k => { const g = G[k].clone(); g.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1)); return [k, inst(g, MAX, glow)] })) as Record<LightKind, THREE.InstancedMesh>
  // a soft halo, as every light in the valley has one
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3)); hg.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(MAX), 1))
  const halo = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 1 } }, vertexShader: 'attribute float aGlow; varying float vG; uniform float uH; void main(){ vG = aGlow; vec4 p = modelViewMatrix * vec4(position, 1.); p.z += .06; gl_Position = projectionMatrix * p; gl_PointSize = uH * (.2 + .16 * sqrt(aGlow)) * projectionMatrix[1][1] / gl_Position.w; }', fragmentShader: 'varying float vG; void main(){ float r = length(gl_PointCoord - .5) * 2., a = pow(max(0., 1. - r), 2.6); if (a * vG < .003) discard; gl_FragColor = vec4(vec3(1., .66, .3) * a * vG * .3, 1.); }' })); halo.frustumCulled = false; halo.renderOrder = 5; group.add(halo)
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const shade = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; void main(){ float r = length(vQ); gl_FragColor = vec4(.05, .03, .06, .62 * pow(max(0., 1. - r), 1.4)); }' }), n * 9); shade.frustumCulled = false; shade.renderOrder = 1; group.add(shade)
  const under = (k: number, x: number, z: number, w: number, d: number, yaw: number, on: number) => { const y = heightAt(x, z), sx = heightAt(x + 0.2, z) - y, sz = heightAt(x, z + 0.2) - y; D.set(-sx / 0.2, 1, -sz / 0.2).normalize(); Q.setFromUnitVectors(UP, D).multiply(Q2.setFromAxisAngle(UP, yaw)); m.compose(A.set(x, y + 0.012, z), Q, s3.set(w * on + 1e-4, 1, d * on + 1e-4)); shade.setMatrixAt(k, m) }
  const ground = (x: number, z: number) => ctx.spaces.world.groundAt(x, z, heightAt(x, z) + 0.6) /* what lies under a roof is ground */, depth = (x: number, z: number) => waterAt(x, z) - heightAt(x, z)
  const okAt = (x: number, z: number) => depth(x, z) < wade && Math.abs(heightAt(x + 0.4, z) - heightAt(x - 0.4, z)) + Math.abs(heightAt(x, z + 0.4) - heightAt(x, z - 0.4)) < 0.7 && !blocked(x, z)
  const solid = [...ctx.spaces.world.colliders].filter(c => Math.hypot(c.x - o.x, c.z - o.z) < o.r + 14); const blocked = (x: number, z: number) => { for (const c of solid) { if (c.y1 !== undefined && c.y1 < heightAt(x, z) + 0.08) continue; if (c.kind === 'circle') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.24) return true } else { const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), X = x - c.x, Z = z - c.z; if (Math.abs(X * q - Z * w) < c.hx + 0.24 && Math.abs(X * w + Z * q) < c.hz + 0.24) return true } } return false }
  const spot = (r = o.r): [number, number] => { for (let i = 0; i < 60; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (okAt(x, z) && crabs.every(c => Math.hypot(c.x - x, c.z - z) > 0.7)) return [x, z] } return [o.x, o.z] }
  const crabs: Crab[] = []
  for (let i = 0; i < n; i++) { const [x, z] = spot(), y = ground(x, z), c: Crab = { x, z, y, yaw: R() * 6.283, size: 0.82 + 0.42 * R(), tint: R(), light: null, legs: [], vx: 0, vz: 0, out: 0, duck: 0, scare: 0, wait: R() * 4, gx: x, gz: z, face: 0, eye: 0, blink: R() * 4, look: 0, hold: 9, claw: V(0.235, -0.01, 0.13), crx: 0.95, lookUp: 0, lift: 0, bob: 0, at: -1, want: null, seed: R() * 50, t: 0, tilt: 0 }
    for (const side of [1, -1]) for (let k = 0; k < 4; k++) c.legs.push({ side, k, foot: V(x, y, z), from: V(x, y, z), to: V(x, y, z), t: 1 }); crabs.push(c)
    const k = new THREE.Color().setHSL(0.02 + 0.05 * c.tint, 0.25, 0.82 + 0.14 * R()).lerp(C('#ffffff'), 0.45); for (const [m, w] of [[M.body, 1], [M.stalk, 2], [M.big, 1], [M.bigT, 1], [M.small, 1], [M.smallT, 1], [M.upper, 8], [M.lower, 8], [M.arm, 2], [M.fore, 2]] as const) for (let j = 0; j < w; j++) m.setColorAt(i * w + j, k) }
  // ---- somebody carries a light: the player too
  let mine: SmallLight | null = null, still = 0, slow = 0, sent = '', settled = 0, patter = 0
  const P = ctx.player, hand = () => { const e = P.yaw; return [P.position.x + Math.sin(e - 0.55) * 0.36, P.position.y + P.look.size * 0.52, P.position.z + Math.cos(e - 0.55) * 0.36] as const }, near = () => Math.hypot(P.position.x - o.x, P.position.z - o.z) < o.r + 12
  const drop: Interactable = { space: 'world', position: V(0, 0, 0), radius: 1.2, turn: false, priority: 2, prompt: () => mine && near() ? 'Put the light down' : null, interact() { if (!mine) return; const l = mine, x = P.position.x + Math.sin(P.yaw) * 0.55, z = P.position.z + Math.cos(P.yaw) * 0.55; void P.act('place', V(x, ground(x, z), z)); l.mine = false; mine = null; l.x = x; l.z = z; l.y = ground(x, z); l.off = 1.6 } }
  const light = (x: number, z: number, bright: number, kind: LightKind = 'candle') => {
    const l: SmallLight = { kind, bright, x, y: ground(x, z), z, crab: null, mine: false, glow: 0, off: 0, lamp: pool.find(p => !free.has(p)) ?? null, use: { space: 'world', position: V(x, 0, z), radius: 1.5, prompt: () => l.mine || mine ? null : l.crab ? (l.crab.duck > 0.3 ? null : 'Ask for the light') : 'Pick up the light',
      interact() { if (mine) return; const c = l.crab; void P.act(c ? 'pick' : 'pluck', V(l.x, l.y, l.z)); if (c) { c.light = null; c.at = -1; c.wait = 2.5; c.bob = 1 } l.crab = null; for (const q of crabs) if (q.want === l) q.want = null; l.mine = true; mine = l } } }
    if (l.lamp) free.add(l.lamp); lit.add(l); ctx.interactables.add(l.use); return l
  }
  ctx.interactables.add(drop)
  const ranks = () => crabs.filter(c => c.light && c.out > 0.5).sort((a, b) => a.light!.bright - b.light!.bright || a.seed - b.seed)
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), A = V(0, 0, 0), B = V(0, 0, 0), D = V(0, 0, 0), K = V(0, 0, 0), UP = V(0, 1, 0), Z1 = V(0, 0, 1), root = new THREE.Matrix4(), m = new THREE.Matrix4(), one = V(1, 1, 1), s3 = V(0, 0, 0), clawM = new THREE.Matrix4()
  const put = (i: THREE.InstancedMesh, k: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, s = 1, base = root) => { m.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s3.setScalar(s)).premultiply(base); i.setMatrixAt(k, m) }
  /** A leg piece from a to b in the world, its outer side turned up. */
  const bone = (i: THREE.InstancedMesh, k: number, a: THREE.Vector3, b: THREE.Vector3, thick: number, out: THREE.Vector3) => { D.subVectors(b, a); const l = D.length() || 1e-4; D.divideScalar(l); Q.setFromUnitVectors(UP, D); K.copy(Z1).applyQuaternion(Q); K.addScaledVector(D, -K.dot(D)); void out; m.compose(a, Q, s3.set(thick, l, thick)); i.setMatrixAt(k, m) }
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0), inv = new THREE.Matrix4(), aimAt = V(0, 0, 0); const hip = V(0, 0, 0), knee = V(0, 0, 0), foot = V(0, 0, 0), side3 = V(0, 0, 0)
  function update(dt: number) {
    if (ctx.space.id !== 'world') { group.visible = false; return } const cam = ctx.cam.camera.position, far = Math.hypot(cam.x - o.x, cam.z - o.z); group.visible = far < 90 + o.r; if (!group.visible) return
    dt = Math.min(dt, 0.1); const h = ctx.clock.hour, wake0 = o.awake ? o.awake() : Math.max(ss(18.2, 19.4, h), 1 - ss(5.4, 6.4, h)), pv = Math.hypot(P.velocity.x, P.velocity.z); still = pv < 0.3 ? still + dt : 0; slow = pv < 3 ? slow + dt : 0
    ;(halo.material as THREE.ShaderMaterial).uniforms.uH.value = ctx.renderer.domElement.height
    if (mine) { const [x, y, z] = hand(); mine.x = x; mine.y = y; mine.z = z; drop.position.copy(P.position); if (!near()) { /* it belongs to the beach: they look after it */ mine.mine = false; mine.x = o.x; mine.z = o.z; mine.y = ground(o.x, o.z); mine = null } }
    const row = o.row, rank = row ? ranks() : []
    // each light on the ground calls the nearest pair of empty claws
    for (const l of lit) { l.off = Math.max(0, l.off - dt); if (l.crab || l.mine || l.off || crabs.some(c => c.want === l)) continue; let best: Crab | null = null, d = o.r * 2 + 4; for (const c of crabs) if (!c.light && !c.want && c.out > 0.7 && c.scare <= 0) { const e = Math.hypot(c.x - l.x, c.z - l.z); if (e < d) { d = e; best = c } } if (best) { best.want = l; best.wait = 0.35; best.bob = 1 } }
    let there = rank.length
    crabs.forEach((c, i) => {
      c.t += dt; const px = P.position.x - c.x, pz = P.position.z - c.z, pd = Math.hypot(px, pz), lure = mine !== null && pd < 9
      // up out of the sand one after another; a light brought to them by day gets them up too
      const up = cl((Math.max(wake0, mine && pd < 5 ? 1 : 0, c.light ? wake0 : 0) - 0.1 - 0.6 * ((c.seed * 7.3) % 1)) * 9, 0, 1); c.out += cl(up - c.out, -dt * 0.45, dt * 0.6)
      if (pd < 3.2 && pv > 4.6 && c.out > 0.3 || pd < 0.75 && pv > 1) c.scare = 1.3 + R() * 0.9; else c.scare -= dt
      c.duck += ((c.scare > 0 ? 1 : 0) - c.duck) * (1 - Math.exp(-dt * (c.scare > 0 ? 22 : 3.2))); c.bob = Math.max(0, c.bob - dt * 1.4)
      // ---- where to
      let gx = c.gx, gz = c.gz, pace = 0.75, face = NaN; c.at = c.light && row ? rank.indexOf(c) : -1; c.wait -= dt
      if (c.want && (c.want.crab || c.want.mine)) c.want = null
      if (c.want) { const l = c.want, dx = l.x - c.x, dz = l.z - c.z, d = Math.hypot(dx, dz) || 1; gx = l.x - dx / d * 0.3 * c.size; gz = l.z - dz / d * 0.3 * c.size; pace = 1.25; if (c.wait > 0) { gx = c.x; gz = c.z } if (d < 0.42 * c.size + 0.05) { face = Math.atan2(dx, dz); c.lift += dt; if (c.lift > 0.85) { l.crab = c; c.light = l; c.want = null; ctx.audio.play('crab-take', { at: A.set(l.x, l.y, l.z) }); c.bob = 0; c.lift = 0; c.hold = 0; c.wait = 0.9 } } else c.lift = 0 }
      else if (c.at >= 0 && row) { const k = rank.length < 2 ? 0.5 : c.at / (rank.length - 1), w = Math.hypot(row.x1 - row.x0, row.z1 - row.z0), span = Math.min(1, (rank.length - 1) * 0.95 / w), u = 0.5 + (k - 0.5) * span; gx = row.x0 + (row.x1 - row.x0) * u; gz = row.z0 + (row.z1 - row.z0) * u; pace = 1; const d = Math.hypot(gx - c.x, gz - c.z); if (d > 0.14) there--; if (d < 0.3) face = Math.atan2(row.z1 - row.z0, -(row.x1 - row.x0)) + (Math.sin(Math.atan2(row.z1 - row.z0, -(row.x1 - row.x0))) * px + Math.cos(Math.atan2(row.z1 - row.z0, -(row.x1 - row.x0))) * pz < 0 ? Math.PI : 0) }
      else if (lure && !c.light && pd > 1.5) { const a = Math.atan2(-px, -pz) + (i % 2 ? 0.35 : -0.35) * (1 + (i >> 1) * 0.5), d = 1.35 + (i % 3) * 0.4; gx = P.position.x + Math.sin(a) * d; gz = P.position.z + Math.cos(a) * d; pace = 1.7; face = Math.atan2(px, pz) }
      else if (still > 2.5 && pd < 6 && pd > 1.5 + (i % 3) * 0.5 && !c.light && i % 2 === 0) { gx = P.position.x - px / pd * (1.3 + (i % 3) * 0.5); gz = P.position.z - pz / pd * (1.3 + (i % 3) * 0.5); pace = 0.5; face = Math.atan2(px, pz) }
      else if (c.wait < 0) { c.wait = 3 + R() * 7; if (R() < 0.7) { [c.gx, c.gz] = spot(Math.min(o.r, 7)) } }
      if (c.scare > 0 || c.out < 0.9 || c.light && c.hold < 0.8) { gx = c.x; gz = c.z }
      let dx = gx - c.x, dz = gz - c.z; const d = Math.hypot(dx, dz), v = d > 0.05 ? Math.min(pace * c.size, d * 3.5) : 0; let wx = d > 1e-4 ? dx / d * v : 0, wz = d > 1e-4 ? dz / d * v : 0
      for (const q of crabs) if (q !== c) { const ex = c.x - q.x, ez = c.z - q.z, e = Math.hypot(ex, ez) || 1, w = (c.at >= 0 ? (q.at >= 0 ? 0.3 : 0.2) : 0.42) */* who stands in the row stays; the others make way */ (c.size + q.size); if (e < w) { wx += ex / e * (w - e) * 4; wz += ez / e * (w - e) * 4 } }
      if (pd < 0.55) { wx -= px / (pd || 1) * (0.55 - pd) * 7; wz -= pz / (pd || 1) * (0.55 - pd) * 7 }
      if (!okAt(c.x + wx * 0.3, c.z + wz * 0.3) && okAt(c.x, c.z)) { const s = c.seed % 1 > 0.5 ? 1 : -1, a = wx; wx = -wz * s; wz = a * s; if (!okAt(c.x + wx * 0.3, c.z + wz * 0.3)) { wx = wz = 0; if (c.at < 0 && !c.want) c.wait = Math.min(c.wait, 0.2) } }
      const a1 = 1 - Math.exp(-dt * 8); c.vx += (wx - c.vx) * a1; c.vz += (wz - c.vz) * a1; c.x += c.vx * dt; c.z += c.vz * dt; const sp = Math.hypot(c.vx, c.vz); c.y += (ground(c.x, c.z) - c.y) * (1 - Math.exp(-dt * 14))
      // sideways, as crabs go: whichever side is the smaller turn
      if (sp > 0.12) { const go = Math.atan2(c.vx, c.vz), a = Math.atan2(Math.sin(go + Math.PI / 2 - c.yaw), Math.cos(go + Math.PI / 2 - c.yaw)), b = Math.atan2(Math.sin(go - Math.PI / 2 - c.yaw), Math.cos(go - Math.PI / 2 - c.yaw)); c.face = c.yaw + (Math.abs(a) < Math.abs(b) ? a : b) } else if (!Number.isNaN(face)) c.face = face; else if (pd < 5) c.face = Math.atan2(px, pz)
      { const e = Math.atan2(Math.sin(c.face - c.yaw), Math.cos(c.face - c.yaw)); c.yaw += cl(e * 4, -3, 3) * dt }
      pose(c, i, dt, sp, pd < 7 ? Math.atan2(px, pz) : NaN, pd)
    })
    if ((patter -= dt) < 0) { let near = 8, who: Crab | null = null; for (const c of crabs) { const d = Math.hypot(P.position.x - c.x, P.position.z - c.z); if (d < near && c.out > 0.8 && Math.hypot(c.vx, c.vz) > 0.35) { near = d; who = c } } if (who) { patter = 0.5; ctx.audio.play('crab', { at: A.set(who.x, who.y, who.z) }) } }
    for (const x of Object.values(M)) x.instanceMatrix.needsUpdate = true; shade.instanceMatrix.needsUpdate = true
    // ---- lights
    const count: Record<LightKind, number> = { candle: 0, jar: 0, glass: 0 }; let k = 0; const hp = hg.attributes.position as THREE.BufferAttribute, ha = hg.attributes.aGlow as THREE.BufferAttribute
    for (const l of lit) { if (k >= MAX) break
      l.glow += ((l.crab && l.crab.out < 0.5 ? 0.15 : 1) - l.glow) * (1 - Math.exp(-dt * 2)); const g = (o.dim?.() ?? 1) * l.glow * (0.22 + 0.24 * l.bright) * (1 + (l.kind === 'candle' ? 0.07 : 0.03) * Math.sin(ctx.time * (l.kind === 'candle' ? 11 : 2.3) + l.bright * 9)), j = count[l.kind]++, I = L[l.kind], s = 1.15 + 0.11 * l.bright
      const c = l.crab; m.compose(A.set(l.x, l.y, l.z), Q.setFromAxisAngle(UP, c ? c.yaw : l.bright * 2), s3.setScalar(s * (c ? c.size : 1))); I.setMatrixAt(j, m); (I.geometry.attributes.aGlow as THREE.InstancedBufferAttribute).setX(j, 0.5 + g * 1.3)
      const y = l.y + (l.kind === 'candle' ? 0.08 : 0.036) * s; hp.setXYZ(k, l.x, y, l.z); ha.setX(k, g); k++; l.use.position.set(l.x, l.y, l.z); if (l.lamp) { l.lamp.x = l.x; l.lamp.y = y + 0.22; l.lamp.z = l.z; l.lamp.on = g * 0.5 } }
    hg.setDrawRange(0, k); hp.needsUpdate = ha.needsUpdate = true; for (const q of ['candle', 'jar', 'glass'] as const) { L[q].count = count[q]; L[q].instanceMatrix.needsUpdate = true; L[q].geometry.attributes.aGlow.needsUpdate = true }
    settled = rank.length > 1 && there === rank.length ? settled + dt : 0; const now = rank.map(c => crabs.indexOf(c)).join(); if (settled > 0.6 && now !== sent) { sent = now; ctx.events.emit('crabs-lined', { crabs: api, order: rank.map(c => c.light!) }) } if (!rank.length) sent = ''
  }
  function pose(c: Crab, i: number, dt: number, sp: number, toYou: number, pd: number) {
    const s = c.size, breath = Math.sin(c.t * 2.1 + c.seed), hopY = Math.sin(cl(c.bob * 1.6, 0, 1) * Math.PI) * 0.05, stand = 0.135 * s * (1 - 0.62 * c.duck) + 0.004 * breath, y = c.y - (1 - c.out) * 0.2 * s + stand * c.out + hopY + sp * 0.006 * Math.sin(c.t * 22)
    const lx = Math.cos(c.yaw), lz = -Math.sin(c.yaw), side = c.vx * lx + c.vz * lz; c.tilt += (cl(side * 0.16, -0.2, 0.2) - c.tilt) * (1 - Math.exp(-dt * 9)); const slope = Math.atan2(heightAt(c.x + lx * 0.2, c.z + lz * 0.2) - heightAt(c.x - lx * 0.2, c.z - lz * 0.2), 0.4)
    c.hold += dt; const reach = c.want && c.lift > 0 ? ss(0, 0.45, c.lift) : c.light && c.hold < 0.25 ? 1 - ss(0, 0.25, c.hold) : 0, dip = c.light ? Math.sin(cl(c.hold / 0.5, 0, 1) * Math.PI) : 0
    root.compose(A.set(c.x, y - 0.03 * dip * s, c.z), Q.setFromEuler(E.set(-0.1 + 0.2 * reach + 0.1 * c.duck, c.yaw, slope - c.tilt - 0.07 * c.look - 0.05 * dip, 'YXZ')), s3.set(s, s * (1 + 0.02 * breath), s)); M.body.setMatrixAt(i, root); { const f = c.duck > 0.3; M.smile.setMatrixAt(i, f ? NONE : root); M.oh.setMatrixAt(i, f ? root : NONE); under(i * 9, c.x, c.z, 0.62 * s, 0.46 * s, c.yaw, c.out) }
    // ---- eyes: follow you, one quicker than the other; sink in fright and in sleep; blink by dipping
    c.blink -= dt; if (c.blink < -0.16) c.blink = 1.8 + (c.seed * 13 + c.t) % 4; const bl = c.blink < 0 ? Math.sin(-c.blink / 0.16 * Math.PI) : 0, aim = Number.isNaN(toYou) || c.want ? 0.5 * Math.sin(c.t * 0.6 + c.seed) : cl(Math.atan2(Math.sin(toYou - c.yaw), Math.cos(toYou - c.yaw)), -1.1, 1.1), high = Number.isNaN(toYou) || c.want ? (c.want ? 0.45 : 0) : -cl(0.75 / Math.max(0.6, pd), 0, 0.7)
    const prey = c.want ?? (c.light && c.hold < 1.2 ? c.light : null); inv.copy(root).invert(); if (prey) aimAt.set(prey.x, prey.y + 0.05, prey.z).applyMatrix4(inv); for (const e of [0, 1]) { const q = e ? -1 : 1; c.eye += ((aim - c.eye) * (1 - Math.exp(-dt * 4))); c.lookUp += (high - c.lookUp) * (1 - Math.exp(-dt * 3)); const near1 = prey ? cl(aimAt.length() < 0.7 ? 1 : 0, 0, 1) : 0, ex = near1 ? cl(Math.atan2(aimAt.x - q * 0.056, aimAt.z - 0.08), -0.9, 0.9) : c.eye * 0.9, ux = near1 ? cl(-(aimAt.y - 0.2) / Math.max(0.15, Math.hypot(aimAt.x, aimAt.z)), -0.3, 0.7) : c.lookUp * 0.75, down = Math.max(c.duck * (e ? 0.72 : 0.95), bl * 0.55), sway = 0.05 * Math.sin(c.t * 1.7 + e * 1.4 + c.seed) + cl(-side * 0.18, -0.22, 0.22)
      m.compose(A.set(q * 0.056, 0.112 - 0.07 * down + (1 - c.out) * 0.03, 0.083), Q.setFromEuler(E.set(ux + 0.06, ex, -q * (0.1 - 0.26 * c.duck) + sway, 'YXZ')), s3.set(1.12, 1.12 * (1 - 0.3 * down), 1.12)).premultiply(root); M.stalk.setMatrixAt(i * 2 + e, m); M.eyes.setMatrixAt(i * 2 + e, m) }
    // ---- claws: the big one holds the light over the eyes, the small one tucked under the chin, or waved
    const hold = c.light ? 1 : 0; c.look += (hold - c.look) * (1 - Math.exp(-dt * 5)); const k = c.look, wave = !c.light && pd < 3.5 && c.duck < 0.2 && c.out > 0.9 ? Math.max(0, Math.sin(c.t * 0.9 + c.seed)) ** 6 : 0
    // where the big claw wants to be: at rest beside the smile, out at the light, or up with it; hugged close in fright
    if (reach > 0 && (c.want || c.light)) { const l = c.want ?? c.light!; if (c.want) { aimAt.set(l.x, l.y + 0.03, l.z).applyMatrix4(inv); c.claw.lerp(D.set(aimAt.x + 0.01, aimAt.y, aimAt.z - 0.14), 1 - Math.exp(-dt * 11)); c.crx += (1.5 - c.crx) * (1 - Math.exp(-dt * 11)) } }
    else { D.set(lerp(0.242, 0.235, k) - 0.05 * c.duck * k, lerp(-0.005, 0.075, k) - 0.03 * c.duck, lerp(0.115, 0.085, k) + 0.03 * c.duck * k); c.claw.lerp(D, 1 - Math.exp(-dt * (c.light && c.hold < 1 ? 5 : 9))); c.crx += (lerp(0.75, 0.1, k) - c.crx) * (1 - Math.exp(-dt * (c.light && c.hold < 1 ? 5 : 9))) }
    const grip = Math.max(k, reach), bx = c.claw.x, by = c.claw.y, bz = c.claw.z; put(M.big, i, bx, by, bz, c.crx, lerp(-0.35, 0, grip), lerp(0.3, -0.08, grip) - c.tilt * k - slope * k, 1); M.big.getMatrixAt(i, clawM)
    // an arm to each claw: out from the shoulder, and an elbow
    const arm = (n0: number, sd: number, x: number, y: number, z: number) => { hip.set(sd * 0.135, 0.005, 0.085).applyMatrix4(root); foot.set(x, y, z).applyMatrix4(root); knee.addVectors(hip, foot).multiplyScalar(0.5); D.set(sd * 0.055 + (x - sd * 0.135) * 0.2, -0.012, 0.012).transformDirection(root); knee.addScaledVector(D, 0.045 * s); bone(M.arm, n0, hip, knee, s * 0.27, side3); bone(M.fore, n0, knee, foot, s * 0.25, side3) }
    arm(i * 2, 1, bx, by, bz)
    put(M.bigT, i, 0.044 * 1.35, 0.082 * 1.35, 0, 0, 0, lerp(0.08, -0.26, k) - (c.want ? 0.75 * ss(0, 0.3, c.lift) * (1 - ss(0.5, 0.8, c.lift)) : 0), 1, clawM); if (c.light) { A.set(0.012 * 1.35, 0.099 * 1.35, 0).applyMatrix4(clawM); c.light.x = A.x; c.light.y = A.y; c.light.z = A.z }
    const wx = -0.225 - 0.02 * wave, wy = lerp(-0.005, 0.09, wave) - 0.02 * c.duck; arm(i * 2 + 1, -1, wx, wy, 0.115); put(M.small, i, wx, wy, 0.115, 0.75 - 0.7 * wave, 0.35 - 0.3 * wave, -0.3 + wave * (0.4 + 0.35 * Math.sin(c.t * 11)), 1); M.small.getMatrixAt(i, clawM); put(M.smallT, i, -0.044 * 0.85, 0.082 * 0.85, 0, 0, Math.PI, 0.05 - 0.3 * wave * Math.max(0, Math.sin(c.t * 11)), 1, clawM)
    // ---- legs: every foot stays where it was put until the body has moved on, and they go by turns
    let busy0 = 0, busy1 = 0; for (const l of c.legs) if (l.t < 1) { if ((l.k + (l.side > 0 ? 0 : 1)) % 2) busy1++; else busy0++ }
    c.legs.forEach((l, j) => {
      const fan = 0.62 - l.k * 0.43, len = (0.365 - 0.02 * Math.abs(l.k - 1.5)) * s, odd = (l.k + (l.side > 0 ? 0 : 1)) % 2, X = l.side * (Math.cos(fan) * len + 0.03 * s), Z = Math.sin(fan) * len - 0.01 * s
      foot.set(c.x + X * lx + Z * Math.sin(c.yaw) + c.vx * 0.09, 0, c.z + X * lz + Z * Math.cos(c.yaw) + c.vz * 0.09); const away = Math.hypot(foot.x - l.foot.x, foot.z - l.foot.z)
      if (away > 1.2) { l.foot.copy(foot); l.foot.y = heightAt(foot.x, foot.z); l.t = 1 }
      if (l.t >= 1 && away > (sp > 0.1 ? 0.085 : 0.05) * s && (away > 0.17 * s || !(odd ? busy0 : busy1))) { l.t = 0; l.from.copy(l.foot); if (odd) busy1++; else busy0++ }
      if (l.t < 1) { l.t = Math.min(1, l.t + dt / cl(0.13 / (0.5 + sp), 0.07, 0.17)); l.to.copy(foot); l.to.y = heightAt(foot.x, foot.z); l.foot.lerpVectors(l.from, l.to, l.t); l.foot.y += Math.sin(l.t * Math.PI) * 0.055 * s }
      hip.set(l.side * 0.135, -0.005, 0.055 - l.k * 0.045).applyMatrix4(root); foot.copy(l.foot); if (c.out < 1) foot.y -= (1 - c.out) * 0.2 * s
      // two bones, the knee up and out
      const a = 0.215 * s, b = 0.27 * s; D.subVectors(foot, hip); let d = D.length(); if (d > (a + b) * 0.985) { D.multiplyScalar((a + b) * 0.985 / d); d = (a + b) * 0.985; foot.copy(hip).add(D) } const ca = cl((a * a + d * d - b * b) / (2 * a * d), -1, 1); D.divideScalar(d); side3.set(0, 1, 0).addScaledVector(D, -D.y).normalize()
      knee.copy(hip).addScaledVector(D, a * ca).addScaledVector(side3, a * Math.sqrt(Math.max(0, 1 - ca * ca))); const t = s * 0.215; under(i * 9 + 1 + j, l.foot.x, l.foot.z, 0.13 * s, 0.13 * s, 0, c.out * (1 - 0.7 * Math.sin(l.t * Math.PI))); bone(M.upper, i * 8 + j, hip, knee, t, side3); bone(M.lower, i * 8 + j, knee, foot, t, side3)
    })
  }
  const lerp = THREE.MathUtils.lerp
  const api = { group, crabs, lights: lit, light, update, order: () => { const r = ranks(); return settled > 0.6 ? r.map(c => c.light!) : null }, get held() { return mine },
    dispose() { group.removeFromParent(); ctx.interactables.delete(drop); for (const l of lit) { ctx.interactables.delete(l.use); if (l.lamp) { l.lamp.on = 0; free.delete(l.lamp) } } for (const x of [...Object.values(M), ...Object.values(L), shade]) x.dispose(); pg.dispose(); (shade.material as THREE.Material).dispose(); hg.dispose(); mat.dispose(); glow.dispose(); (halo.material as THREE.Material).dispose() } }
  void one; void Q2; ctx.spaces.world.scene.add(group); return api
}
export type Crabs = ReturnType<typeof createCrabs>
