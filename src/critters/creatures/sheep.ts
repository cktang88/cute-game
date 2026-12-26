/**
 * Thistle sheep, of Harrow Heath. Their wool is thistledown, a seed clock on four short legs, and they weigh about as much: every
 * step is half a flight, and each gust carries them off a little way with their eyes shut.
 *
 *   const f = createSheep(ctx, { x, z, r: 14, count: 8, fold: { x, z, r: 6 } })
 *   They make way for whoever walks at them, so a flock can be driven; or take one up over your head. It is so light that you
 *   come down slowly from every jump, and it does instead of the umbrella.
 *   event 'sheep-home' { flock, home, of }, for each one that has come into the fold. There no gust lifts them any more.
 */
import { press } from '../tread.ts'
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { heightAt, rng, waterAt } from '../../world/layout.ts'
import { at, ball, tube } from '../body.ts'
import type { Player } from '../player.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt } from './crabs.ts'
import { downShapes, faceTint, FACES, fleece, habit } from './downs.ts'
import { eyeBall, skin as damp } from './frogs.ts'

export interface Sheep {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; size: number; seed: number; t: number; air: boolean; home: boolean
  gx: number; gz: number; wait: number; graze: number; /** 0 up .. 1 in the grass */ dip: number; face: number; look: number; nod: number; blink: number; bliss: number; squash: number; squashV: number; stride: number; roll: number; pitch: number; flap: number; startle: number
  /** the downland breed: lying down 0..1 and whether it wants to; walking pace asked for and gone; what its habit counts */ lie: number; rest: boolean; pace: number; speed: number; steps: number; mind: number; told: number; tilt: number; lean: number
}
export interface SheepOptions { x: number; z: number; r: number; count: number; /** where they belong */ fold?: { x: number; z: number; r: number }; /** 0 still air .. 1 as windy as the heath can be; default 0.6 */ windy?: () => number; /** nobody may be picked up (yet) */ fixed?: () => boolean
  /** what each is called, for the prompt */ name?: (i: number) => string; /** a place each to begin at and drift back to */ at?: readonly (readonly [number, number])[]; /** who is in the fold from the start; no event is sent for them */ home?: readonly boolean[]
  /** 'thistle' (default) floats; 'down' is the woolly kind that walks, each with a face and a habit, see downs.ts */ breed?: 'thistle' | 'down' }

const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const FACE = C('#dba987'), PALE = C('#f8e8d2'), BLUSH = C('#f08c86'), DARK = C('#2a1418'), LEG = C('#7a5148'), HOOF = C('#3a2530'), LEAF = C('#7d9560'), LEAFD = C('#4b6644'), PURPLE = C('#8f4bb8'), PINK = C('#e58ad6')
const BODY = V(0, 0.335, -0.02), RAD = V(0.25, 0.232, 0.285), NECK = V(0, 0.395, 0.168)
/** The wool stands in fifteen big tufts, so that its outline is never a circle. */
const TUFTS = Array.from({ length: 15 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 15, w = Math.sqrt(1 - y * y), t = i * 2.39996 + 0.4; return V(Math.cos(t) * w, y, Math.sin(t) * w) }), tuft = (n: THREE.Vector3) => { let d = -1; for (const t of TUFTS) d = Math.max(d, t.dot(n)); return ss(0.72, 0.985, d) }

let shapes: ReturnType<typeof make> | null = null, downs: ReturnType<typeof downShapes> | null = null
type Geo = THREE.BufferGeometry
/** One plume: a card that the shader turns into a star of fine rays, and the hair it stands on. */
function plumes(low: boolean, cap = false) {
  const P: number[] = [], N: number[] = [], U: number[] = [], D: number[] = [], I: number[] = [], R = rng(4711), n = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), p = V(0, 0, 0), RUFF = V(0.128, 0.122, 0.118); let at0: THREE.Vector3 | null = null
  const card = (k: number, reach: number, r: number) => { const s = R() * 6.283, o = P.length / 3; a.set(-n.z, 0.2, n.x).cross(n).normalize(); b.copy(n).cross(a).normalize(); const A = a.clone().multiplyScalar(Math.cos(s)).addScaledVector(b, Math.sin(s)), B = n.clone().cross(A); c.copy(at0 ? RUFF : RAD).multiply(n).multiplyScalar(reach).add(at0 ?? BODY)
    // cupped: the rim stands further out than the middle
    P.push(...p.copy(c).addScaledVector(n, -r * 0.22).toArray()); N.push(n.x, n.y, n.z); U.push(0, 0); D.push(k, s)
    for (let j = 0; j < 6; j++) { const t = j / 6 * 6.2832, x = Math.cos(t) * 1.155, y = Math.sin(t) * 1.155; p.copy(c).addScaledVector(A, x * r).addScaledVector(B, y * r).addScaledVector(n, r * 0.2); P.push(p.x, p.y, p.z); const m = n.clone().multiplyScalar(1).addScaledVector(A, x * 0.35).addScaledVector(B, y * 0.35).normalize(); N.push(m.x, m.y, m.z); U.push(x, y); D.push(k, s); I.push(o, o + 1 + j, o + 1 + (j + 1) % 6) }
    if (k > 0.5 && !at0) { const w = 0.0016, q = P.length / 3; for (const [e, l] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.copy(RAD).multiply(n).multiplyScalar(lerp(0.75, reach, l)).add(BODY).addScaledVector(A, e * w).addScaledVector(n, -l * r * 0.2); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(5, l); D.push(k, s) } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } }
  const layer = (m: number, k: number, reach: number, r: number) => { for (let i = 0; i < m; i++) { const y = 1 - 2 * (i + 0.5) / m, w = Math.sqrt(1 - y * y), t = i * 2.39996 + R() * 0.5; n.set(Math.cos(t) * w, y + (R() - 0.5) * 0.08, Math.sin(t) * w).normalize(); if (n.z > 0.72 && n.y > -0.1 && n.y < 0.62 && Math.abs(n.x) < 0.42 || n.y < -0.88) continue; card(k, reach * (0.85 + 0.24 * tuft(n) + 0.05 * (R() - 0.5)), r * (0.85 + 0.3 * R())) } }
  if (!cap) { layer(low ? 110 : 230, 0, 0.9, low ? 0.066 : 0.056); layer(low ? 170 : 340, 0.6, 1, low ? 0.056 : 0.05); layer(low ? 120 : 230, 1, 1.12, 0.046)
  }
  // the cap on its head, and the ruff the head looks out of
  const round = (centre: THREE.Vector3, m: number, r: number, reach: number, keep: (n: THREE.Vector3) => boolean) => { at0 = centre; for (let i = 0; i < m; i++) { const y = 1 - 2 * (i + 0.5) / m, w = Math.sqrt(1 - y * y), t = i * 2.39996 + R() * 0.6; n.set(Math.cos(t) * w, y, Math.sin(t) * w); if (!keep(n)) continue; card(R() < 0.5 ? 1 : 0.7, reach * (0.95 + 0.12 * R()), r * (0.85 + 0.35 * R())) } at0 = null }
  if (cap) round(V(0, 0.035, 0.062), low ? 130 : 230, low ? 0.036 : 0.031, 1.03, n => n.z < 0.42 - 0.5 * Math.max(0, -n.y) + 0.22 * ss(0.5, 0.95, n.y) && !(n.y < 0.62 && n.z > 0.02 && Math.abs(n.x) > 0.55) && n.y > -0.75)
  else round(V(0, 0.4, 0.13), low ? 70 : 130, low ? 0.052 : 0.044, 1.28, n => n.z > -0.1 && n.z < 0.5)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2)); g.setIndex(I); return g
}
/** An ear: a leaf, cupped to the front. */
export function leaf(s: number, back: number): Geo { const P: number[] = [], I: number[] = [], A = 8, B = 5; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A, v = j / B * 2 - 1, w = 0.036 * Math.sin(Math.PI * Math.min(1, 0.14 + u * 0.86) ** 0.85) ** 0.75, x = 0.095 + 0.128 * u; P.push(s * x, 0.066 - 0.012 * u - 0.05 * u * u + v * w * (1 - 0.25 * u), 0.05 + 0.02 * u + 0.018 * v * v * (1 - u * 0.4) - back * 0.0035) }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const o = i * (B + 1) + j, q = o + B + 1; if (s * (back ? -1 : 1) > 0) I.push(o, q, o + 1, o + 1, q, q + 1); else I.push(o, o + 1, q, o + 1, q + 1, q) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g }
/** A seed that has come loose: a plume, its hair and a brown grain. */
export function looseSeed() {
  const P: number[] = [0, 0, 0], N = [0, 1, 0], U = [0, 0], D = [1, 0.4], I: number[] = []; for (let j = 0; j < 6; j++) { const t = j / 6 * 6.2832, x = Math.cos(t) * 1.155, y = Math.sin(t) * 1.155; P.push(x * 0.034, 0.014, y * 0.034); N.push(0, 1, 0); U.push(x, y); D.push(1, 0.4); I.push(0, 1 + j, 1 + (j + 1) % 6) }
  for (const w of [0.0011, 0.0036]) { const q = P.length / 3; for (const [e, l] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(e * w, w > 0.002 ? -0.036 - 0.012 * l : -0.036 * l, 0); N.push(0, 0.3, 1); U.push(w > 0.002 ? 7 : 5, l); D.push(1, 0) } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2)); g.setIndex(I); return g
}
/** Thistle florets: narrow blades out of one point, purple below and pink at the tips. */
function florets(n: number, h: number, wide: number) {
  const P: number[] = [], I: number[] = [], R = rng(99), up = V(0, 0, 0), s = V(0, 0, 0); for (let i = 0; i < n; i++) { const t = i * 2.4, k = Math.sqrt((i + 0.5) / n), a = k * wide; up.set(Math.sin(t) * Math.sin(a), Math.cos(a), Math.cos(t) * Math.sin(a)); s.set(Math.cos(t + R()), 0, -Math.sin(t + R())); const l = h * (0.85 + 0.3 * R()) * (1 - 0.18 * k), w = 0.0042, o = P.length / 3, x0 = Math.sin(t) * k * 0.026, z0 = Math.cos(t) * k * 0.026
    for (const [e, u, f] of [[-1, 0, 0.7], [1, 0, 0.7], [-1, 0.6, 1], [1, 0.6, 1], [0, 1, 0]]) P.push(x0 + up.x * l * u + s.x * w * e * f + up.x * u * u * 0.012, up.y * l * u, z0 + up.z * l * u + s.z * w * e * f + up.z * u * u * 0.012); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const N: number[] = []; for (let i = 0; i < P.length; i += 3) { up.set(P[i], P[i + 1] * 0.5 + 0.01, P[i + 2]).normalize(); N.push(up.x, up.y, up.z) } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g
}
function make(low: boolean) {
  const q = low ? 2 : 1.1, T = new THREE.Color()
  const lumps: Part[] = [{ bone: 0, a: [BODY.x, BODY.y, BODY.z], r: [RAD.x * 0.76, RAD.y * 0.76, RAD.z * 0.76] }]; for (const t of TUFTS) lumps.push({ bone: 0, a: [BODY.x + t.x * RAD.x * 0.72, BODY.y + t.y * RAD.y * 0.72, BODY.z + t.z * RAD.z * 0.72], r: [0.07, 0.07, 0.07], k: 0.02 })
  const core = sculpt(lumps, 0.03 * q, (x, y, z) => T.set('#fff6ea').lerp(C('#c3b2cc'), 0.5 * ss(1, 0.72, Math.hypot((x - BODY.x) / RAD.x, (y - BODY.y) / RAD.y, (z - BODY.z) / RAD.z)) + 0.25 * ss(0.34, 0.15, y)), [], 0.9)
  const skull: Part[] = [{ bone: 0, a: [0, 0.035, 0.07], r: [0.117, 0.108, 0.108] }, { bone: 0, a: [0, -0.006, 0.108], r: [0.099, 0.066, 0.085], k: 0.05 }, { bone: 0, a: [0, -0.019, 0.163], r: [0.058, 0.046, 0.056], k: 0.045 }]
  const face = new Field(skull), on = (x: number, y: number, out = 0.001) => { const h = face.ray([x * 1.3, y, 0.5], [-x * 0.3 / 0.34, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  const K = low ? 8 : 14, half = (s: number) => tube(Array.from({ length: K + 1 }, (_, i) => { const t = i / K; return on(s * t * 0.034, -0.0385 - 0.0085 * Math.sin(t * Math.PI) + 0.009 * t * t) }), t => 0.0016 + 0.0008 * Math.sin(t * Math.PI), K, 5)
  const nose = on(0, -0.008, -0.003), cup = ball(0.036, 1, 0.92, 1, low ? 12 : 22); cup.translate(0, 0.157, 0.05); const fl = florets(low ? 60 : 120, 0.072, 1.15); fl.translate(0, 0.176, 0.05)
  const tail = ball(0.026, 1, 1, 1, 12); tail.translate(0, 0.38, -0.325); const tf = florets(low ? 24 : 44, 0.05, 1.1); tf.rotateX(-1.5); tf.translate(0, 0.385, -0.338)
  const leafy = (y0: number) => (x: number, y: number, z: number) => T.copy(LEAF).lerp(LEAFD, 0.7 * ss(0.2, 0.9, Math.abs(Math.sin(Math.atan2(x, z - 0.05) * 6 + Math.floor((y - y0) * 90) * 1.57)))), bloom = (x: number, y: number, z: number) => T.copy(PURPLE).lerp(PINK, ss(0.02, 0.075, Math.hypot(x, y - 0.165, z - 0.05)))
  const head = sculpt(skull, 0.0105 * q, (x, y, z) => { const ax = Math.abs(x); T.copy(FACE).lerp(PALE, Math.max(0.95 * ss(0.075, 0.03, Math.hypot(x * 0.9, (y + 0.018) * 1.1)) * ss(0.1, 0.15, z), 0.75 * ss(0.02, 0.008, ax) * ss(0.02, 0.05, y) * ss(0.12, 0.14, z))); T.lerp(BLUSH, 0.6 * ss(0.034, 0.008, Math.hypot(ax - 0.092, (y + 0.018) * 1.2)) * ss(0.06, 0.1, z)); return T },
    [[half(1), DARK, 0.6], [half(-1), DARK, 0.6], [at(ball(0.0122, 1.3, 0.8, 0.6, 14), nose.x, nose.y, nose.z), C('#c77f7c'), 0.35], ...[1, -1].flatMap(s => [[leaf(s, 0), (x: number) => T.copy(C('#eda193')).lerp(FACE, ss(0.17, 0.22, Math.abs(x))), 0.75], [leaf(s, 1), FACE, 0.75]] as [THREE.BufferGeometry, THREE.Color, number][]), [cup, leafy(0.15), 0.7], [fl, bloom, 0.8]], 0.75)
  const bud = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.006, 0.006, 0.006] }], 0.03, () => LEAF, [[tail, leafy(0.38), 0.7], [tf, (x, y, z) => T.copy(PURPLE).lerp(PINK, ss(-0.35, -0.385, z)), 0.8]])
  const leg = sculpt([{ bone: 0, a: [0, 0.03, 0], b: [0, -0.1, 0], r: [0.031, 0.02] }, { bone: 0, a: [0, -0.125, 0.006], r: [0.027, 0.026, 0.031], k: 0.012 }], 0.0105 * q, (x, y) => T.copy(FACE).lerp(LEG, ss(0, -0.08, y)).lerp(HOOF, ss(-0.106, -0.112, y)), [], 0.7)
  const e = on(0.066, 0.027, -0.0265); return { core, head, bud, leg, wool: plumes(low), cap: plumes(low, true), seed: looseSeed(), eye: eyeBall(low), eyeAt: e }
}
const HASH = 'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }'
/** Down: stars of rays with light coming through them. Too small to be drawn ray by ray, they thin out instead of flickering. */
const down = (time: { value: number }) => { const m = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.85, side: THREE.DoubleSide }); m.defines = { ...m.defines, USE_UV: '' }; m.onBeforeCompile = s => { s.uniforms.uTime = time
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aD; attribute float aPuff; varying vec2 vU, vD; varying float vLow; uniform float uTime;').replace('#include <begin_vertex>', `vec3 transformed = position; vU = uv; vD = aD; vLow = normal.y; { vec3 d = normalize(position - vec3(0., .335, -.02)); float w = aD.x; transformed += d * w * (aPuff * .035 + .006 * sin(uTime * 2.7 + dot(position, vec3(19., 13., 23.)) + float(gl_InstanceID)) + .004 * sin(uTime * 6.1 + aD.y * 5.)); }`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU, vD; varying float vLow; ' + HASH)
    .replace('#include <color_fragment>', `
      float stem = step(3., vU.x), r = length(vU) * (1. - stem), n = 18., a = fract((atan(vU.y, vU.x) + vD.y) / 6.28318 * n), id = floor((atan(vU.y, vU.x) + vD.y) / 6.28318 * n), space = r * 3.14159 / n, ray = abs(a - .5) * 2. * space, px = max(length(fwidth(vU)), 1e-4);
      float barb = .5 + .5 * sin(r * 46. + abs(a - .5) * 9.), w = mix(.05, .021, r) * (.75 + .5 * barb), thin = clamp((w - ray) / px + .5, 0., 1.), mean = clamp(1.5 * w / max(space, .02), 0., 1.), cov = mix(thin, mean, smoothstep(.35, 1.1, px / max(space, .02))); cov *= 1. - smoothstep(.93, .99, r + .09 * sin(id * 7.3)); cov = max(cov, 1. - smoothstep(.07, .13, r)); cov = mix(cov, 1., stem);
      if (cov < mix(.45, .24 + .3 * ign(gl_FragCoord.xy), smoothstep(.02, .1, px))) discard;
      float shade = mix(.84, 1.02, vD.x) * mix(.88, 1.06, smoothstep(0., .9, r)); diffuseColor.rgb = mix(vec3(.93, .87, .95), vec3(1., .98, .94), smoothstep(.72, 1., shade)) * shade; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .5, .38), step(6., vU.x)); diffuseColor.rgb *= mix(.82, 1., smoothstep(-.8, .2, vLow));`)
    .replace('#include <emissivemap_fragment>', `
      #if NUM_DIR_LIGHTS > 0
        float back = pow(saturate(dot(-normalize(vViewPosition), directionalLights[0].direction)), 3.); totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * vec3(1., .86, .62) * back * .22 * vD.x;
      #endif
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .86) * .14;`) }; m.customProgramCacheKey = () => 'sheepdown3'; return m }
/** Short velvet for the face and the legs. */
const velvet = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough, aPuff; varying float vRough; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = aRough; vO = position; transformed.y += max(0., abs(position.x) - .115) * aPuff * step(.7, aRough) * step(aRough, .78);')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRough; varying vec3 vO; float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }')
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fuzz = step(.65, vRough), fine = 1. - smoothstep(.0012, .005, length(fwidth(vO))), nap = n3(vO * vec3(260., 170., 260.)), soft = n3(vO * 34.); diffuseColor.rgb *= mix(1., (.84 + .3 * soft) * (1. + (nap - .5) * .5 * fine), fuzz);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRough;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.1, .95, .85) * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 1.9) * .42 * fuzz + diffuseColor.rgb * vec3(1., .72, .5) * .07 * fuzz;') }; m.customProgramCacheKey = () => 'sheepvelvet2'; return m }

export function createSheep(ctx: Ctx, o: SheepOptions) {
  const low = ctx.quality === 'low', walks = o.breed === 'down', S = walks ? downs ??= downShapes(low) : shapes ??= make(low), n = o.count, R = rng(Math.round(o.x * 7 + o.z * 3) + 31), group = new THREE.Group(), W = ctx.spaces.world, P = ctx.player as Player, SEEDS = 48; group.name = 'thistle-sheep'
  const mats = { down: down(ctx.uniforms.uTime), velvet: velvet(), eye: damp('eye'), wool: walks ? fleece() : velvet() }
  const inst = (g0: THREE.BufferGeometry, m: THREE.Material, c: number, cast = true) => { const g = g0.clone(); g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(c), 1)); const i = new THREE.InstancedMesh(g, m, c); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(i); return i }
  const M = { core: inst(S.core, mats.wool, n), wool: inst(S.wool, mats.down, n, false), cap: inst(S.cap, walks ? mats.wool : mats.down, n, walks), head: inst(S.head, mats.velvet, n), bud: inst(S.bud, mats.wool, n, false), leg: inst(S.leg, mats.velvet, n * 4), eye: inst(S.eye, mats.eye, n * 2, false), seed: inst(S.seed, mats.down, SEEDS, false) }
  { const g = M.eye.geometry, a = new Float32Array(n * 6); for (let i = 0; i < n * 2; i++) { const k = walks ? faceTint(i >> 1) : FACE; a.set([k.r, k.g, k.b], i * 3) } g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aBack', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 1)); g.setAttribute('aHeld', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 1)) }
  const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); const shade = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 vQ; varying float vA; void main(){ vQ = uv * 2. - 1.; vA = length(instanceMatrix[1].xyz); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; varying float vA; void main(){ gl_FragColor = vec4(.05, .04, .08, .5 * vA * pow(max(0., 1. - length(vQ)), 1.3)); }' }), n); shade.frustumCulled = false; group.add(shade)
  const ground = (x: number, z: number) => Math.max(W.groundAt(x, z), waterAt(x, z) - 0.05)
  const reach = Math.max(o.r, ...(o.at ?? []).map(([x, z]) => Math.hypot(x - o.x, z - o.z)), o.fold ? Math.hypot(o.fold.x - o.x, o.fold.z - o.z) + o.fold.r : 0), near = [...W.colliders].filter(c => Math.hypot(c.x - o.x, c.z - o.z) < reach + 24), solid = (x: number, z: number) => { for (const c of near) { if (c.y1 !== undefined && c.y1 < heightAt(x, z) + 0.25) continue; if (c.kind === 'circle') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.26) return true } else { const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), X = x - c.x, Z = z - c.z; if (Math.abs(X * q - Z * w) < c.hx + 0.26 && Math.abs(X * w + Z * q) < c.hz + 0.26) return true } } return false }
  const own = (o.at ?? []).map(([x, z]) => ({ x, z, r: 4 })), flock: Sheep[] = [], centre = (s: Sheep) => s.home && o.fold ? o.fold : own[flock.indexOf(s)] ?? o, spot = (c: { x: number; z: number; r: number }): [number, number] => { for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * c.r * 0.8, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (!solid(x, z) && waterAt(x, z) < heightAt(x, z) && flock.every(s => Math.hypot(s.x - x, s.z - z) > 0.8)) return [x, z] } return [c.x, c.z] }
  for (let i = 0; i < n; i++) { const home = !!(o.fold && o.home?.[i]), [x, z] = home ? spot(o.fold!) : o.at?.[i] ?? spot(o); flock.push({ x, y: ground(x, z), z, vx: 0, vy: 0, vz: 0, yaw: R() * 6.283, size: 0.86 + 0.3 * R(), seed: R() * 50, t: R() * 9, air: false, home, gx: x, gz: z, wait: R() * 5, graze: 0, dip: 0, face: NaN, look: 0, nod: 0, blink: 1 + R() * 3, bliss: 0, squash: 0, squashV: 0, stride: 0, roll: 0, pitch: 0, flap: 0, startle: 0, lie: 0, rest: false, pace: 0.7, speed: 0, steps: 0, mind: 0, told: 0, tilt: 0, lean: 0 }); if (walks) flock[i].size = FACES[i % 7].size }
  if (walks) for (let i = 0; i < n; i++) { const f = FACES[i % 7], w = C(f.wool), k = C(f.face); for (const x of [M.core, M.cap, M.bud]) x.setColorAt(i, w); M.head.setColorAt(i, k); for (let l = 0; l < 4; l++) M.leg.setColorAt(i * 4 + l, w) }
  // ---- seeds that come loose
  const loose = Array.from({ length: SEEDS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, s: 0 })); let next = 0
  const shed = (s: Sheep, k: number) => { if (walks) return; while (k-- > 0) { const q = loose[next++ % SEEDS], a = R() * 6.283, h = R() * 2 - 0.6; q.x = s.x + Math.cos(a) * 0.27 * s.size; q.z = s.z + Math.sin(a) * 0.27 * s.size; q.y = s.y + (0.33 + 0.2 * h) * s.size; q.vx = Math.cos(a) * 0.7; q.vz = Math.sin(a) * 0.7; q.vy = 0.5 + 0.5 * R(); q.t = 4 + 3 * R(); q.s = 0.8 + 0.5 * R() } }
  // ---- one of them over your head
  let mine: Sheep | null = null; const /* arms out, for balance */ HL = V(0.36, 0.5, 0.08), HR = V(-0.36, 0.5, 0.08), A = V(0, 0, 0), s3 = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), root = new THREE.Matrix4(), hd = new THREE.Matrix4(), m = new THREE.Matrix4(), spotV = V(0, 0, 0)
  const letGo = () => { if (!mine) return; mine = null; P.rig.arms = null; P.rig.lifted = false; P.light = 0 }
  const pickUp: Interactable = { space: 'world', position: V(0, -99, 0), radius: 1.5, priority: 1, prompt: () => o.fixed?.() || mine || !hot ? null : `Pick up ${o.name?.(flock.indexOf(hot)) ?? 'the sheep'}`, interact() { const s = hot; if (!s || mine) return; void P.act('pick', V(s.x, s.y + 0.3, s.z)); mine = s; s.air = false; s.startle = 0; P.rig.arms = [HL, HR]; if (!walks) { P.rig.lifted = true; P.light = 1 } s.rest = false; shed(s, 5); ctx.audio.play('rustle', { at: spotV.set(s.x, s.y, s.z), pitch: 1.5, volume: 0.5 }) } }
  const setDown: Interactable = { space: 'world', position: V(0, -99, 0), radius: 1.3, turn: false, priority: 3, prompt: () => mine && P.state !== 'glide' && P.state !== 'jump' ? `Set ${o.name?.(flock.indexOf(mine)) ?? 'the sheep'} down` : null, interact() { const s = mine; if (!s) return; letGo(); void P.act('place', V(P.position.x + Math.sin(P.yaw) * 0.7, P.position.y, P.position.z + Math.cos(P.yaw) * 0.7)); s.vx = Math.sin(P.yaw) * 1.3; s.vz = Math.cos(P.yaw) * 1.3; s.vy = 0.35; s.air = true; s.startle = 1.2; s.wait = 2 } }
  let hot: Sheep | null = null; ctx.interactables.add(pickUp); ctx.interactables.add(setDown)
  /** 0 .. 1: a gust that travels over the heath with the wind */
  const gust = (x: number, z: number) => { const w = ctx.uniforms.uWind.value, l = w.length() || 1, t = ctx.time; return ss(0.62, 0.95, 0.5 + 0.5 * Math.sin((x * w.x + z * w.y) / l * 0.11 - t * 0.5 + 1.4 * Math.sin(t * 0.13))) * (o.windy?.() ?? 0.6) }
  const land = (s: Sheep) => { const hard = -s.vy; s.air = false; for (const [q, e] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) press('hoof', s.x + (Math.cos(s.yaw) * 0.09 * q + Math.sin(s.yaw) * 0.13 * e) * s.size, s.z + (Math.cos(s.yaw) * 0.13 * e - Math.sin(s.yaw) * 0.09 * q) * s.size, s.yaw, 0.09 * s.size, 0.8); s.vy = 0; s.squashV = -2.2 - hard * 1.6; if (hard > 0.4 && R() < 0.6) shed(s, 1 + Math.floor(R() * 2)); s.wait = Math.min(Math.max(s.wait, 0.4), 2.5) }
  function update(dt: number) {
    if (ctx.space.id !== 'world') { group.visible = false; if (mine) { const s = mine; letGo(); s.x = s.gx; s.z = s.gz; s.y = ground(s.x, s.z) } return }
    const cam = ctx.cam.camera.position; group.visible = mine !== null || flock.some(s => Math.hypot(cam.x - s.x, cam.z - s.z) < 90); if (!group.visible) { hot = null; return } dt = Math.min(dt, 0.05)
    const wind = ctx.uniforms.uWind.value, wl = wind.length() || 1, wx = wind.x / wl, wz = wind.y / wl, pv = Math.hypot(P.velocity.x, P.velocity.z); hot = null; let best = 1.5
    if (rung && (rung.t -= dt) <= 0) { rung = null; for (const s of flock) s.told = 0 }
    flock.forEach((s, i) => { s.t += dt; const px = P.position.x - s.x, pz = P.position.z - s.z, pd = Math.hypot(px, pz) || 1e-3, level = Math.abs(P.position.y - s.y) < 1.4
      if (s === mine) held(s, dt); else { if (walks) stroll(s, i, dt, px, pz, pd, pv, level); else roam(s, dt, px, pz, pd, pv, level, wx, wz); if (level && pd < best && s.y - ground(s.x, s.z) < 0.5) { best = pd; hot = s } }
      pose(s, i, dt, pd, px, pz) })
    pickUp.position.set(hot ? (hot as Sheep).x : 0, hot ? (hot as Sheep).y + 0.3 : -99, hot ? (hot as Sheep).z : 0); setDown.position.copy(P.position)
    loose.forEach((q, i) => { if (q.t > 0) { q.t -= dt; const g = 0.5 + gust(q.x, q.z); q.vx += (wx * g - q.vx) * dt * 1.2; q.vz += (wz * g - q.vz) * dt * 1.2; q.vy += (0.1 * Math.sin(ctx.time * 1.7 + i) - 0.03 - q.vy) * dt * 1.4; q.x += q.vx * dt; q.y = Math.max(q.y + q.vy * dt, heightAt(q.x, q.z) + 0.05); q.z += q.vz * dt } const k = q.t > 0 ? q.s * ss(0, 0.8, q.t) : 0; m.compose(A.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0.35 * Math.sin(ctx.time * 1.3 + i), i, 0.35 * Math.cos(ctx.time * 1.1 + i * 2))), s3.setScalar(k + 1e-5)); M.seed.setMatrixAt(i, m) })
    for (const x of Object.values(M)) { x.instanceMatrix.needsUpdate = true; x.geometry.attributes.aPuff.needsUpdate = true } M.eye.geometry.attributes.aK.needsUpdate = true; shade.instanceMatrix.needsUpdate = true
  }
  function held(s: Sheep, dt: number) { const L = P.look.size, ob = P.object, fly = P.state === 'glide' || P.state === 'jump'; A.set(0, 0.76 + (fly ? 0.05 : 0.012 * Math.sin(s.t * 2.2)), 0.115).multiplyScalar(L); { const w = 0.035 * Math.sin(s.t * 2.4) + (fly ? 0.05 : 0), v = 0.035 * Math.sin(s.t * 1.7 + 1); HL.y = 0.5 + w + v; HR.y = 0.5 + w - v } ob.updateWorldMatrix(true, false); ob.localToWorld(A); const k = 1 - Math.exp(-dt * (Math.hypot(A.x - s.x, A.y - s.y, A.z - s.z) > 0.25 ? 16 : 40)); s.x += (A.x - s.x) * k; s.y += (A.y - s.y) * k; s.z += (A.z - s.z) * k; s.vx = P.velocity.x; s.vz = P.velocity.z; s.vy = P.velocity.y; s.yaw += Math.atan2(Math.sin(P.yaw - s.yaw), Math.cos(P.yaw - s.yaw)) * (1 - Math.exp(-dt * 12)); s.air = true; s.dip += -s.dip * dt * 5; s.gx = P.position.x; s.gz = P.position.z; if (s.home && o.fold && Math.hypot(s.x - o.fold.x, s.z - o.fold.z) > o.fold.r) s.home = false }
  // ---- the breed that walks
  let rung: { x: number; z: number; t: number } | null = null, brolly = false
  function stroll(s: Sheep, i: number, dt: number, px: number, pz: number, pd: number, pv: number, level: boolean) {
    const c = centre(s), floor = ground(s.x, s.z); s.wait -= dt; s.pace = 0.65; const bell = rung && !s.home && Math.hypot(rung.x - s.x, rung.z - s.z) < 45 ? rung : null
    if (s.air) { s.vy -= 9 * dt; s.y += s.vy * dt; if (s.y <= floor) { s.y = floor; land(s) } s.x += s.vx * dt; s.z += s.vz * dt; s.gx = s.x; s.gz = s.z; return }
    const first = !!bell && flock.every(q => q === s || q === mine || q.home || q.rest || Math.hypot(q.x - bell.x, q.z - bell.z) > Math.hypot(s.x - bell.x, s.z - bell.z)) && pd > 2.5
    const busy = !s.home && habit(i, s, { dt, px: level ? px : 99, pz: level ? pz : 99, pd: level ? pd : 140, pv, bell, brolly, first, R }); if (s.home) s.rest = false
    if (!busy) {
      if (level && pd < 1.5 && pv > 0.9 && (P.velocity.x * -px + P.velocity.z * -pz) / (pv * pd) > 0.2) { s.gx = s.x - px / pd * 1.6; s.gz = s.z - pz / pd * 1.6; s.graze = 0; s.wait = 1.5; s.pace = pv > 4.6 ? 1.9 : 1.2; s.startle = 1.2 } // they make way
      s.startle = Math.max(0, s.startle - dt); if (s.startle > 0) s.pace = 1.5
      if (s.wait < 0) { if (s.graze || R() < 0.3) { [s.gx, s.gz] = spot({ x: s.x + (c.x - s.x) * 0.4, z: s.z + (c.z - s.z) * 0.4, r: s.home ? c.r * 0.6 : 3 }); s.graze = 0; s.wait = 3 + R() * 4 } else { s.gx = s.x; s.gz = s.z; s.graze = 1; s.wait = 5 + R() * 9 } }
    }
    const dx = s.gx - s.x, dz = s.gz - s.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw))), v = d > 0.25 && s.lie < 0.2 ? Math.min(s.pace, d * 1.5) * Math.max(0, Math.cos(Math.min(off, 1.57))) : 0
    if (d > 0.25 && v >= 0 && !(s.rest || s.lie > 0.2)) s.face = want; s.speed += (v - s.speed) * (1 - Math.exp(-dt * 5)); s.vx = Math.sin(s.yaw) * s.speed; s.vz = Math.cos(s.yaw) * s.speed; let nx = s.x + s.vx * dt, nz = s.z + s.vz * dt
    for (const q of flock) if (q !== s && q !== mine) { const ex = nx - q.x, ez = nz - q.z, e = Math.hypot(ex, ez) || 1, w = 0.32 * (s.size + q.size); if (e < w) { nx += ex / e * (w - e) * Math.min(1, dt * 7); nz += ez / e * (w - e) * Math.min(1, dt * 7) } }
    if (level && pd < 0.55) { nx -= px / pd * (0.55 - pd) * 6 * dt; nz -= pz / pd * (0.55 - pd) * 6 * dt }
    const bad = (x: number, z: number) => solid(x, z) || waterAt(x, z) > heightAt(x, z) + 0.05; if (bad(nx, nz) && !bad(s.x, s.z)) { if (!bad(nx, s.z)) nz = s.z; else if (!bad(s.x, nz)) nx = s.x; else { nx = s.x; nz = s.z } } s.x = nx; s.z = nz
    s.stride += Math.hypot(s.vx, s.vz) * dt * 13 / s.size; s.y += (ground(s.x, s.z) - s.y) * (1 - Math.exp(-dt * 16)); s.lie += ((s.rest ? 1 : 0) - s.lie) * (1 - Math.exp(-dt * 2.4))
    if (o.fold && !s.home && Math.hypot(s.x - o.fold.x, s.z - o.fold.z) < o.fold.r * 0.85) { s.home = true; s.gx = s.x; s.gz = s.z; ctx.events.emit('sheep-home', { flock: api, home: flock.filter(q => q.home).length, of: n }) }
  }
  function roam(s: Sheep, dt: number, px: number, pz: number, pd: number, pv: number, level: boolean, wx: number, wz: number) {
    const c = centre(s), g = s.home ? 0 : gust(s.x, s.z), floor = ground(s.x, s.z), cx = c.x - s.x, cz = c.z - s.z, cd = Math.hypot(cx, cz) || 1, out = ss(c.r * 0.7, c.r, cd); let tx = 0, tz = 0; s.wait -= dt; s.startle = Math.max(0, s.startle - dt)
    // somebody comes: they make way, lightly; from a runner they take a long leap
    if (level && pd < 1.55 && pv > 0.9 && (P.velocity.x * -px + P.velocity.z * -pz) / (pv * pd) > 0.2) { if (!s.air) { const run = pv > 4.6; s.air = true; s.vy = run ? 1.75 : 0.8; const v = run ? 2.6 : 1.15 + pv * 0.22; s.vx = -px / pd * v; s.vz = -pz / pd * v; s.startle = run ? 1.4 : 0.8; s.graze = 0; s.wait = 1; if (run) { shed(s, 4); ctx.audio.play('rustle', { at: spotV.set(s.x, s.y, s.z), pitch: 1.7, volume: 0.35 }) } } }
    if (s.air) {
      // down has more wind in it than weight
      const lift = g > 0.12 && s.startle <= 0 ? ss(1.5 + 0.8 * Math.sin(s.seed), 0.3, s.y - floor) : 0; s.vy += ((lift ? 1.05 * g * lift - 0.12 : -0.62) - s.vy) * (1 - Math.exp(-dt * (s.vy > 0 && !lift ? 1.9 : 1.5)))
      const drag = 1 - Math.exp(-dt * (s.startle > 0 ? 0.7 : 1.1)); tx = wx * g * 1.9 * (1 - out) + cx / cd * 1.1 * out; tz = wz * g * 1.9 * (1 - out) + cz / cd * 1.1 * out; s.vx += (tx - s.vx) * drag; s.vz += (tz - s.vz) * drag; s.y += s.vy * dt; if (s.y <= floor && s.vy < 0) { s.y = floor; land(s) } if (Math.hypot(s.vx, s.vz) > 0.35) s.face = Math.atan2(s.vx, s.vz)
    } else {
      s.y += (floor - s.y) * (1 - Math.exp(-dt * 16)); if (g > 0.2 + 0.25 * ((s.seed * 3.1) % 1)) { s.air = true; s.vy = 0.45; s.graze = 0 }
      const dx = s.gx - s.x, dz = s.gz - s.z, d = Math.hypot(dx, dz); if (s.wait < 0) { if (R() < 0.5) { [s.gx, s.gz] = spot({ x: s.x + cx * 0.3, z: s.z + cz * 0.3, r: 4 }); s.graze = 0; s.wait = 4 + R() * 4 } else { s.gx = s.x; s.gz = s.z; s.graze = 1; s.wait = 3 + R() * 5 } }
      // each step a small hop that takes its time
      if (d > 0.35 && !s.graze) { s.face = Math.atan2(dx, dz); const e = Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)); if (Math.abs(e) < 0.5 && s.squash > -0.02 && Math.abs(s.squashV) < 0.5) { s.air = true; s.vy = 0.62 + 0.2 * R(); const v = Math.min(0.85, d * 0.8); s.vx = dx / d * v; s.vz = dz / d * v } } else { s.vx *= Math.exp(-dt * 7); s.vz *= Math.exp(-dt * 7); if (pd < 4 && !s.graze) s.face = Math.atan2(px, pz) }
    }
    for (const q of flock) if (q !== s && q !== mine) { const ex = s.x - q.x, ez = s.z - q.z, ey = s.y - q.y, e = Math.hypot(ex, ez, ey) || 1, w = 0.27 * (s.size + q.size); if (e < w) { const k = (w - e) * 9 * dt; s.vx += ex / e * k * 3; s.vz += ez / e * k * 3; if (s.air) s.vy += ey / e * k * 2; s.x += ex / e * k * 0.5; s.z += ez / e * k * 0.5 } }
    if (level && pd < 0.52) { s.x -= px / pd * (0.52 - pd) * 6 * dt; s.z -= pz / pd * (0.52 - pd) * 6 * dt }
    const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; if (solid(nx, nz) && !solid(s.x, s.z)) { s.vx *= -0.4; s.vz *= -0.4; s.gx = s.x; s.gz = s.z } else { s.x = nx; s.z = nz }
    if (o.fold && !s.home && Math.hypot(s.x - o.fold.x, s.z - o.fold.z) < o.fold.r * 0.85) { s.home = true; s.gx = s.x; s.gz = s.z; ctx.events.emit('sheep-home', { flock: api, home: flock.filter(q => q.home).length, of: n }) }
  }
  function pose(s: Sheep, i: number, dt: number, pd: number, px: number, pz: number) {
    const ease = (k: number) => 1 - Math.exp(-dt * k), sp = Math.hypot(s.vx, s.vz), mineNow = s === mine; if (!Number.isNaN(s.face) && !mineNow) { const e = Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw)); s.yaw += cl(e * 3.5, -2.6, 2.6) * dt }
    s.squashV += (-s.squash * 170 - s.squashV * 9) * dt; s.squash = cl(s.squash + s.squashV * dt, -0.24, 0.2); const breath = Math.sin(s.t * 1.8 + s.seed), up = s.air ? cl(s.vy * 0.06, -0.03, 0.08) : 0, sy = 1 + s.squash + up + 0.012 * breath, sx = 1 / Math.sqrt(sy), high = s.y - ground(s.x, s.z), aloft = s.air && high > 0.35 && !mineNow
    s.roll += ((s.air ? 0.13 * Math.sin(s.t * 1.5 + s.seed) * (aloft ? 1 : 0.3) : 0) - s.roll) * ease(3); s.pitch += ((s.air ? cl(-s.vy * 0.16, -0.22, 0.16) + (mineNow ? -0.05 : 0) : 0) - s.pitch) * ease(5); s.bliss += ((aloft && s.startle <= 0 ? 1 : 0) - s.bliss) * ease(4); s.dip += ((s.graze && !s.air ? 1 : 0) - s.dip) * ease(2.6); s.flap += ((s.air ? cl(-s.vy * 1.1, -0.7, 0.9) : 0.08 * breath - 0.25 * s.dip) - s.flap) * ease(8); if (walks) s.flap = FACES[i % 7].ear + 0.12 * Math.sin(s.t * 1.3 + s.seed) * Math.max(0, Math.sin(s.t * 0.4 + s.seed))
    const bob = walks ? Math.abs(Math.sin(s.stride)) * 0.012 * Math.min(1, s.speed) - 0.105 * s.lie * s.size : 0; if (walks) s.roll = 0.03 * Math.sin(s.stride) * Math.min(1, s.speed)
    root.compose(A.set(s.x, s.y + bob, s.z), Q.setFromEuler(E.set(s.pitch, s.yaw, s.roll, 'YXZ')), s3.set(s.size * sx, s.size * sy, s.size * sx)); const puff = cl(0.5 * breath * 0.3 + (aloft ? 0.7 : 0) - s.squash * 3, -0.4, 1.4); for (const x of [M.core, M.wool, M.bud]) { x.setMatrixAt(i, root); (x.geometry.attributes.aPuff as THREE.InstancedBufferAttribute).setX(i, x === M.wool ? puff : 0) }
    // ---- head: looks at whoever is near, goes down to graze and chews
    const toYou = pd < 5.5 && !mineNow && s.dip < 0.4 && !aloft ? cl(Math.atan2(Math.sin(Math.atan2(px, pz) - s.yaw), Math.cos(Math.atan2(px, pz) - s.yaw)), -0.75, 0.75) : 0.18 * Math.sin(s.t * 0.7 + s.seed); s.look += (toYou - s.look) * ease(4); s.nod += ((pd < 2.6 && !mineNow && !aloft ? -0.28 : 0) - s.nod) * ease(4)
    s.lean += ((s.tilt ? 0.3 : 0) - s.lean) * ease(4); const chew = s.dip > 0.8 ? Math.sin(s.t * 9) * 0.035 : 0; hd.compose(A.set(0, NECK.y - 0.17 * s.dip, NECK.z + 0.06 * s.dip), Q.setFromEuler(E.set(s.nod * (1 - s.dip) + 0.75 * s.dip + chew - s.pitch * 0.6 - 0.14 * s.bliss, s.look * (1 - s.dip), s.lean + 0.1 * Math.sin(s.t * 0.9 + s.seed) * (1 - s.dip) - s.roll * 0.6, 'YXZ')), s3.setScalar(1.08)).premultiply(root); M.head.setMatrixAt(i, hd); M.cap.setMatrixAt(i, hd); (M.head.geometry.attributes.aPuff as THREE.InstancedBufferAttribute).setX(i, s.flap)
    s.blink -= dt; if (s.blink < -0.17) s.blink = 2 + ((s.seed * 17 + s.t) % 3); const shut = Math.max(s.blink < 0 ? 0.78 * Math.sin(-s.blink / 0.17 * Math.PI) : 0, s.bliss, walks ? 0 : 0.45 * s.dip, walks ? ss(0.75, 0.95, s.lie) * (i % 7 === 6 || pd > 4 ? 1 : 0) : 0), big = walks ? FACES[i % 7].eye : 1; for (const e of [0, 1]) { const g = e ? -1 : 1, p = S.eyeAt; m.compose(A.set(g * (p.x - 0.001 * shut), p.y, p.z - 0.0045 * shut), Q.setFromEuler(E.set(0, g * 0.34, 0, 'YXZ')), s3.set(0.86 * big, 0.92 * big, 0.86)).premultiply(hd); M.eye.setMatrixAt(i * 2 + e, m); (M.eye.geometry.attributes.aK as THREE.InstancedBufferAttribute).setX(i * 2 + e, shut) }
    // ---- legs: they dangle and paddle in the air
    for (let l = 0; l < 4; l++) { const fx = l < 2 ? 1 : -1, sd = l % 2 ? -1 : 1, a = s.air ? (mineNow && fx > 0 ? 0.1 : fx * -0.28 + 0.34 * Math.sin(s.t * (s.startle > 0 ? 13 : 3.2) + l * 1.9 + s.seed)) : walks ? cl(s.speed * 0.6, 0, 0.5) * Math.sin(s.stride + (fx * sd > 0 ? 0 : Math.PI)) + s.lie * fx * -1.1 : cl(sp * 0.2, 0, 0.3) * Math.sin(s.t * 12 + l * 2); m.compose(A.set(sd * 0.095, 0.16 - (s.air ? 0.012 : 0), fx * 0.105 + 0.01), Q.setFromEuler(E.set(a, 0, sd * (s.air ? 0.16 : 0.03))), s3.set(1, mineNow ? 0.72 : 1.02, 1)).premultiply(root); M.leg.setMatrixAt(i * 4 + l, m) }
    const w = 0.8 * s.size * (1 + high * 0.35), dark = cl(1 - high * 0.55, 0.05, 1), y = heightAt(s.x, s.z), gx = heightAt(s.x + 0.3, s.z) - y, gz = heightAt(s.x, s.z + 0.3) - y; m.compose(A.set(s.x, ground(s.x, s.z) + 0.03, s.z), Q.setFromUnitVectors(spotV.set(0, 1, 0), s3.set(-gx / 0.3, 1, -gz / 0.3).normalize()), s3.set(w, mineNow ? 1e-4 : dark, w)); shade.setMatrixAt(i, m)
  }
  const api = { group, flock, update, get held() { return mine }, /** The bell rings here; they hear it 45 m off and remember for some 14 seconds. (Only the breed that walks.) */ ring(x: number, z: number) { const again = !!rung; rung = { x, z, t: 14 }; for (const s of flock) if (!again || s.told < 2) s.told++ }, /** An open umbrella in the player's hand: they turn away from it. */ get brolly() { return brolly }, set brolly(v: boolean) { brolly = v }, get home() { return flock.filter(s => s.home).length }, gust,
    dispose() { letGo(); group.removeFromParent(); ctx.interactables.delete(pickUp); ctx.interactables.delete(setDown); for (const x of Object.values(M)) { x.geometry.dispose(); x.dispose() } for (const x of Object.values(mats)) x.dispose(); sg.dispose(); shade.dispose(); (shade.material as THREE.Material).dispose() } }
  W.scene.add(group); return api
}
export type Flock = ReturnType<typeof createSheep>
