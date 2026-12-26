/**
 * Skis, a board, skates and the chairlift, on very short legs. Whoever moves the player (Carry.sport, core/types.ts) says how things stand
 * from moment to moment; the pose, the gear on the feet and the poles are made here, softened, so that nothing ever snaps.
 *   lean     edges: -1 a hard right turn .. 1 a hard left one. The skis go over with the body, the head stays level
 *   pace     0 .. 1: wind in the fur, the ears and the scarf; from .6 on they fold up small
 *   plough   tips together, heels out          air   legs drawn up          grab   the board only: the back paw takes its edge
 *   tumble   0 .. 1 once through: head over heels, sitting in the snow looking surprised, up again and shaken off (about 2.6 s)
 *   don      0 .. 1 putting it on: it lies there, one foot steps in, then the other, then the poles; backwards to take it off
 *   stride   skates: 0 .. 1 pushing off left and right          glide   on one leg          spin   drawn in close          wobble   arms going like a windmill
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Sport } from '../core/types.ts'

const cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a: number, b: number, t: number) => a + (b - a) * t
interface Foot { x: number; y: number; z: number; toe: number; yaw: number; roll: number }
interface Hand { x: number; y: number; z: number }
const N = 34, IX = { y: 0, sx: 1, sz: 2, pitch: 3, roll: 4, twist: 5, headY: 6, headP: 7, bRoll: 8, bYaw: 9, up: 10, tailP: 11, tailY: 12, ear: 13, squint: 14, wind: 15, footL: 16, footR: 22, handL: 28, handR: 31 } as const

/** One body's way of standing, eased from one moment to the next. Angles in radians, lengths in the body's own measure (feet at 0, hips at .27). */
export function snowBody() {
  const want = new Float32Array(N), now = new Float32Array(N); let fresh = true, phase = 0, t = 0, shook = false, done = false, over = 0; const lies = new Float32Array(12), seat = [1, 1]; let shown = 1, hold = 1
  const foot = (i: 0 | 1, x: number, y: number, z: number, toe = 0, yaw = 0, roll = 0) => { const o = i ? IX.footR : IX.footL; want[o] = x; want[o + 1] = y; want[o + 2] = z; want[o + 3] = toe; want[o + 4] = yaw; want[o + 5] = roll }
  const hand = (i: 0 | 1, x: number, y: number, z: number, k = 1) => { const o = i ? IX.handR : IX.handL; want[o] = mix(want[o], x, k); want[o + 1] = mix(want[o + 1], y, k); want[o + 2] = mix(want[o + 2], z, k) }
  const nudge = (i: 0 | 1, k: number, x: number, y: number, z: number, toe = 0, yaw = 0, roll = 0) => { const o = i ? IX.footR : IX.footL, v = [x, y, z, toe, yaw, roll]; for (let j = 0; j < 6; j++) want[o + j] = mix(want[o + j], v[j], k) }
  return {
    now, /** head over heels, radians */ get over() { return over }, get shake() { const s = shook; shook = false; return s },
    foot(i: 0 | 1, o: Foot) { const k = i ? IX.footR : IX.footL; o.x = now[k]; o.y = now[k + 1]; o.z = now[k + 2]; o.toe = now[k + 3]; o.yaw = now[k + 4]; o.roll = now[k + 5]; return o },
    hand(i: 0 | 1, o: Hand) { const k = i ? IX.handR : IX.handL; o.x = now[k]; o.y = now[k + 1]; o.z = now[k + 2]; return o },
    /** Where the gear of this foot lies while nobody is in it; returns 0 lying .. 1 on the foot. */ lie(i: 0 | 1, o: Foot) { const k = i * 6; o.x = lies[k]; o.y = lies[k + 1]; o.z = lies[k + 2]; o.toe = lies[k + 3]; o.yaw = lies[k + 4]; o.roll = lies[k + 5]; return seat[i] }, /** 0 .. 1 the gear is there at all; the poles are in the paws */ get shown() { return shown }, get poles() { return hold },
    reset() { fresh = true; over = 0 },
    step(s: Sport, dt: number, stand: number) {
      t += dt; const W = want, lean = cl(s.lean ?? 0, -1, 1), pace = cl(s.pace ?? 0), air = cl(s.air ?? 0), plough = cl(s.plough ?? 0) * (1 - air), /* knees bent as soon as it runs */ low = ss(0.1, 0.35, pace) * (1 - air), tuck = ss(0.6, 1, pace) * (1 - plough) * (1 - air) * (1 - Math.abs(lean) * 0.6), tq = s.tumble === undefined ? -1 : cl(s.tumble); W.fill(0)
      const chat = pace * (1 - air) * 0.005 * Math.sin(t * 31) // the snow under them is not quite smooth
      W[IX.wind] = Math.max(pace, air * 0.4); W[IX.ear] = pace * 0.75 + air * 0.2
      if (s.kind === 'ski') {
        W[IX.y] = 0.24 - 0.012 * plough - 0.034 * low - 0.012 * tuck - 0.016 * Math.abs(lean) + chat; W[IX.sz] = -0.028 - 0.022 * low; W[IX.pitch] = 0.26 + 0.17 * low + 0.17 * tuck + 0.05 * Math.abs(lean); W[IX.bRoll] = -lean * 0.62; W[IX.roll] = lean * 0.16; W[IX.twist] = -lean * 0.22; W[IX.headY] = lean * 0.3
        for (const i of [0, 1] as const) { const d = i ? -1 : 1, x = 0.108 + 0.022 * low; foot(i, d * x, stand - d * x * Math.tan(W[IX.bRoll]) * 0.9, 0.0 + 0.035 * lean * d, 0, 0, 0); if (plough) nudge(i, plough, d * 0.215, stand + 0.004, -0.04, 0, -d * 0.36, d * 0.14)
          hand(i, d * mix(0.32, 0.37, plough), 0.37, 0.18); hand(i, d * 0.12, 0.4, 0.3, tuck); hand(i, d * 0.38, 0.385 - 0.08 * lean * d, 0.14, Math.abs(lean)) }
        W[IX.tailY] = lean * 0.85; W[IX.tailP] = -0.15 - 0.3 * tuck
        if (air) { W[IX.y] = mix(W[IX.y], 0.27, air); W[IX.pitch] = mix(W[IX.pitch], 0.3, air); for (const i of [0, 1] as const) { const d = i ? -1 : 1; nudge(i, air, d * 0.09, stand + 0.085, 0.015, -0.12, 0, 0); hand(i, d * 0.36, 0.52, 0.04, air) } W[IX.tailP] += 0.35 * air }
      } else if (s.kind === 'board') {
        const grab = cl(s.grab ?? 0) * air; W[IX.y] = 0.228 - 0.014 * Math.abs(lean) - 0.026 * low - 0.01 * tuck + chat; W[IX.bYaw] = -1.22; W[IX.bRoll] = -lean * 0.58; W[IX.pitch] = 0.2 + 0.12 * low + 0.24 * lean + 0.06 * tuck; W[IX.sz] = -0.03; W[IX.twist] = 0.34; W[IX.headY] = 0.72
        for (const i of [0, 1] as const) { const d = i ? -1 : 1; foot(i, d * 0.165, stand, 0, 0, d * 0.2); hand(i, d * 0.39, 0.41 + 0.04 * d * lean, 0.07) }
        W[IX.tailP] = 0.1; W[IX.tailY] = 0.3 + lean * 0.7
        if (air) { W[IX.y] = mix(W[IX.y], 0.25, air); for (const i of [0, 1] as const) { const d = i ? -1 : 1; nudge(i, air, d * 0.165, stand + 0.09, 0.01, 0, d * 0.2); hand(i, d * 0.36, 0.52, 0.06, air) } }
        if (grab) { W[IX.y] = mix(W[IX.y], 0.215, grab); W[IX.pitch] = mix(W[IX.pitch], 0.52, grab); W[IX.twist] = mix(W[IX.twist], 0.15, grab); hand(1, -0.055, stand + 0.1, 0.165, grab); hand(0, 0.36, 0.6, -0.02, grab) }
      } else if (s.kind === 'skate') {
        const push = cl(s.stride ?? 0), one = cl(s.glide ?? 0), spin = cl(s.spin ?? 0), wob = cl(s.wobble ?? 0); phase = (phase + dt * mix(0.55, 0.82, pace) * (push > 0.02 ? 1 : 0)) % 1; const a0 = Math.sin(phase * 6.28318), a = Math.sign(a0) * Math.abs(a0) ** 0.7 * push * (1 - one)
        W[IX.y] = 0.243 - 0.016 * push; W[IX.pitch] = 0.17 + 0.1 * pace; W[IX.sx] = 0.05 * a; W[IX.sz] = -0.02; W[IX.bRoll] = -lean * 0.3 - a * 0.13; W[IX.roll] = lean * 0.16 + a * 0.07; W[IX.twist] = -a * 0.24; W[IX.headY] = lean * 0.3; W[IX.tailY] = -a * 0.5 - lean * 0.3; W[IX.tailP] = -0.1
        for (const i of [0, 1] as const) { const d = i ? -1 : 1, u = Math.max(0, -d * a); foot(i, d * (0.075 + 0.14 * u), stand - (1 - u) * d * 0.075 * Math.tan(W[IX.bRoll]) * 0.8 + 0.06 * u, -0.17 * u, 0.4 * u, d * 0.55 * u); hand(i, d * 0.31, 0.385 + 0.03 * u, 0.09 - 0.15 * d * a) }
        if (one) { W[IX.y] = mix(W[IX.y], 0.262, one); W[IX.pitch] = mix(W[IX.pitch], 0.5, one); W[IX.sx] = 0.06 * one; W[IX.bRoll] -= 0.05 * one; nudge(0, one, 0.045, stand, 0.0); nudge(1, one, -0.09, stand + 0.17, -0.22, 1.15, -0.25); hand(0, 0.4, 0.47, 0.1, one); hand(1, -0.4, 0.47, 0.04, one); W[IX.headP] = -0.1 * one; W[IX.tailP] += 0.3 * one }
        if (spin) { W[IX.y] = mix(W[IX.y], 0.275, spin); W[IX.pitch] *= 1 - spin; W[IX.bRoll] *= 1 - spin; W[IX.headP] = -0.12 * spin; W[IX.squint] = 0.8 * spin; for (const i of [0, 1] as const) { const d = i ? -1 : 1; nudge(i, spin, d * 0.062, stand, 0.0, 0, 0); hand(i, i ? 0.035 : -0.02, i ? 0.375 : 0.45, i ? 0.25 : 0.225, spin) } /* one paw over the other, under the chin */ W[IX.tailY] = 0.9 * spin }
        if (wob) { W[IX.pitch] += wob * 0.2 * Math.sin(t * 6.1); W[IX.bRoll] += wob * 0.13 * Math.sin(t * 4.7); W[IX.y] -= 0.02 * wob; W[IX.tailP] += 0.5 * wob * Math.sin(t * 7); for (const i of [0, 1] as const) { const d = i ? -1 : 1, q = t * 10.5 + (i ? 1.4 : 0); hand(i, d * 0.36, 0.46 + 0.14 * Math.sin(q), 0.05 + 0.13 * Math.cos(q), wob); const o = i ? IX.footR : IX.footL; W[o] += d * 0.03 * wob; W[o + 2] += d * 0.07 * wob * Math.sin(t * 7.3); W[o + 4] -= d * 0.25 * wob } }
      } else { // up on the lift: feet that do not reach anything, swinging by turns
        W[IX.y] = 0.15; W[IX.sz] = -0.03; W[IX.pitch] = -0.03; const kick = s.gear === 'board' ? 0.35 : 1
        for (const i of [0, 1] as const) { const d = i ? -1 : 1, q = Math.sin(t * 1.9 + (i ? 2.6 : 0)) * kick; if (s.gear === 'board') foot(i, d * 0.15, -0.06, 0.17 + 0.02 * q, 0.1, d * 0.1); else foot(i, d * 0.1, -0.055 + 0.018 * q, 0.17 + 0.05 * q, 0.16 - 0.24 * q, d * 0.05); hand(i, d * 0.235, 0.235, 0.115) } // paws on the seat, either side
        W[IX.headY] = 0.4 * Math.sin(t * 0.37); W[IX.headP] = 0.06 + 0.1 * Math.sin(t * 0.23 + 1)
      }
      if (tq >= 0) { // over they go; then a moment in which nobody says anything
        over = ss(0, 0.36, tq) * 6.28318; const ball = ss(0, 0.06, tq) * (1 - ss(0.26, 0.38, tq)), sat = ss(0.24, 0.36, tq) * (1 - ss(0.72, 0.84, tq)), wide = s.kind === 'board' ? 0.165 : 0.13
        W[IX.up] = 0.3 * Math.sin(cl(tq / 0.36) * Math.PI) + 0.02 * sat; W[IX.squint] = Math.max(ball, ss(0.74, 0.8, tq) * (1 - ss(0.94, 1, tq)) * 0.9); const all = Math.max(ball, sat); for (const j of [IX.bRoll, IX.roll, IX.sx]) W[j] *= 1 - all; W[IX.bYaw] *= 1 - all * (s.kind === 'board' ? 0.35 : 1); W[IX.twist] *= 1 - all; W[IX.headY] *= 1 - all
        W[IX.y] = mix(mix(W[IX.y], 0.22, ball), 0.115, sat); W[IX.pitch] = mix(mix(W[IX.pitch], 0.75, ball), -0.16, sat); W[IX.headP] = -0.05 * sat; W[IX.ear] = mix(W[IX.ear], -0.25, sat); W[IX.wind] *= 1 - all; W[IX.tailP] = mix(W[IX.tailP], 0.3, sat)
        for (const i of [0, 1] as const) { const d = i ? -1 : 1; nudge(i, ball, d * wide * 0.8, stand + 0.06, 0.1); nudge(i, sat, d * wide, stand + 0.045, 0.21, s.kind === 'skate' ? -0.9 : -0.62, s.kind === 'board' ? d * 0.05 : d * 0.32); hand(i, d * 0.12, 0.3, 0.24, ball); hand(i, d * 0.27, 0.13, -0.06, sat) }
        if (tq > 0.76 && tq - dt * 0.5 <= 0.78 && W[IX.up] < 0.05) { if (!done) { shook = true; done = true } } else if (tq < 0.7) done = false
      } else { over = 0; done = false }
      if (s.don === undefined || s.kind === 'lift') { seat[0] = seat[1] = shown = hold = 1 } else { // one foot, then the other, looking at what they do
        const on = cl(s.don), busy = 1 - ss(0.86, 1, on); shown = ss(0, 0.07, on); hold = ss(0.86, 0.96, on); for (let i = 0; i < 12; i++) lies[i] = W[IX.footL + i]
        for (const j of [IX.bRoll, IX.roll, IX.sx, IX.pitch, IX.wind]) W[j] *= 1 - busy; W[IX.y] = mix(W[IX.y], 0.262, busy); W[IX.headP] = mix(W[IX.headP], 0.3 * ss(0, 0.1, on), busy); W[IX.pitch] += 0.12 * busy; W[IX.twist] *= 1 - busy; W[IX.headY] *= 1 - busy
        for (const i of [0, 1] as const) { const d = i ? -1 : 1, a = i ? 0.48 : 0.1, u = cl((on - a) / 0.36), k = i * 6, up = Math.sin(Math.min(1, u * 1.15) * Math.PI), away = 1 - ss(0.12, 0.72, u); seat[i] = ss(0.8, 0.94, u); nudge(i, 1, lies[k] + d * 0.03 * away, stand + 0.1 * Math.max(0, up) - 0.02 * (1 - seat[i]), lies[k + 2] - 0.13 * away, -0.35 * Math.max(0, up), lies[k + 4]); W[IX.sx] -= d * 0.045 * Math.max(0, up); W[IX.bRoll] += d * 0.09 * Math.max(0, up); W[IX.headY] += d * 0.3 * Math.max(0, up)
          hand(i, d * 0.35, 0.42 + 0.05 * up, 0.08, busy) }
        W[IX.up] += 0.045 * Math.max(0, Math.sin(cl((on - 0.86) / 0.14) * Math.PI)); W[IX.squint] = Math.max(W[IX.squint], 0.7 * ss(0.86, 0.9, on) * (1 - ss(0.96, 1, on)))
      }
      const quick = s.kind === 'skate' ? 13 : 9; if (fresh) { now.set(want); fresh = false } else for (let i = 0; i < N; i++) { let d = want[i] - now[i]; if (i === IX.bYaw) d = Math.atan2(Math.sin(d), Math.cos(d)); now[i] += d * (1 - Math.exp(-dt * (tq >= 0 ? 16 : i === IX.bRoll ? quick * 0.8 : quick))) }
    },
  }
}
export { IX }

// ---------------------------------------------------------------- what they stand on
const col = (g: THREE.BufferGeometry, c: string) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b } const q = g.index ? g.toNonIndexed() : g; const b = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < b.length; i += 3) { b[i] = k.r; b[i + 1] = k.g; b[i + 2] = k.b } q.setAttribute('color', new THREE.BufferAttribute(b, 3)); q.deleteAttribute('uv'); return q }
/** A plank along z with rounded ends that turn up: `half` its width at a place, `rise` how high there. From `a` to `b`. */
function plank(a: number, b: number, half: (t: number) => number, rise: (t: number) => number, thick: number, top: (t: number) => string, base: string) {
  const n = 40, m = 6, P: number[] = [], K: number[] = [], I: number[] = [], c = new THREE.Color(), ring = [[-1, 0.25], [-0.86, 1], [0, 1.12], [0.86, 1], [1, 0.25], [0.86, 0], [-0.86, 0]]; void m
  for (let i = 0; i <= n; i++) { const t = i / n, z = mix(a, b, t); ring.forEach(([u, v], j) => { P.push(u * half(t), rise(t) + v * thick, z); c.set(j < 5 && j > 0 && j < 4 ? top(t) : j === 0 || j === 4 ? '#3a3f4c' : base); K.push(c.r, c.g, c.b) }) }
  const r = ring.length; for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const p = i * r + j, q = i * r + (j + 1) % r; I.push(p, p + r, q, q, p + r, q + r) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed()
}
const blob = (x: number, y: number, z: number, a: number, b: number, c: number, n = 14) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)); g.scale(a, b, c); g.translate(x, y, z); g.computeVertexNormals(); return g }
const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 8) => { const g = new THREE.CylinderGeometry(r1, r0, h, n); g.translate(x, y + h / 2, z); return g }
let mat: THREE.MeshStandardMaterial | null = null
const shine = () => mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide })
const kept = new Map<string, THREE.BufferGeometry>(), keep = (k: string, f: () => THREE.BufferGeometry[]) => { let g = kept.get(k); if (!g) { g = mergeGeometries(f())!; kept.set(k, g) } return g }
/** A boot round a foot whose half measures are `f`, sole at 0: padded, with a woolly rim. */
const boot = (f: readonly number[], c: string) => [col(blob(0, f[1] * 1.02, 0.035, f[0] * 1.17, f[1] * 1.14, f[2] * 1.13, 20), c), col(blob(0, f[1] * 1.6, -0.004, f[0] * 1.02, f[1] * 0.86, f[0] * 1.08, 18), c), col((() => { const g = new THREE.TorusGeometry(f[0] * 0.9, 0.0165, 9, 22); g.rotateX(Math.PI / 2); g.translate(0, f[1] * 2.15, -0.004); return g })(), '#f4ead8')]
export interface Gear { group: THREE.Group; /** what is under or on each foot; for a board one thing for both */ feet: THREE.Mesh[]; poles: THREE.Mesh[]; board: THREE.Mesh | null; kind: string }
/** `f`: half measures of this animal's foot. */
export function gearFor(kind: 'ski' | 'board' | 'skate', f: readonly number[], a = '#d2553f', b = '#f3e6cb'): Gear {
  const group = new THREE.Group(), m = shine(), key = f.map(v => v.toFixed(3)).join() + a + b, mesh = (g: THREE.BufferGeometry) => { const q = new THREE.Mesh(g, m); q.castShadow = true; q.receiveShadow = true; group.add(q); return q }; group.name = 'gear:' + kind
  const tip = (t: number) => 0.075 * ss(0.8, 1, t) ** 1.4 + 0.012 * ss(0.05, 0, t)
  const feet = [0, 1].map(() => mesh(keep('foot' + kind + key, () => kind === 'ski' ? [plank(-0.36, 0.52, t => 0.056 * Math.sqrt(Math.max(0.02, 1 - Math.abs(t * 2 - 1) ** 9)) * (1 - 0.1 * Math.sin(t * Math.PI)), t => -0.022 + tip(t), 0.017, t => t > 0.86 || t < 0.07 ? b : t > 0.79 && t < 0.83 ? b : a, '#f7f3ea'), ...boot(f, '#5a6b80'), col(blob(0, 0.004, f[2] + 0.055, 0.034, 0.016, 0.02, 10), '#3b4250'), col(blob(0, 0.006, -f[2] * 0.8, 0.034, 0.024, 0.02, 10), '#3b4250')]
    : kind === 'skate' ? [...boot(f, b), col((() => { const g = new THREE.BoxGeometry(0.011, 0.022, f[2] * 2.5, 1, 1, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / (f[2] * 1.25); if (p.getY(i) < 0) p.setY(i, p.getY(i) + 0.02 * Math.max(0, z - 0.62) * 2.2) } g.translate(0, -0.034, 0.035); g.computeVertexNormals(); return g })(), '#ccd6de'), col(rod(0.008, 0.01, 0.03, 0, -0.03, 0.035 + f[2] * 0.7), '#ccd6de'), col(rod(0.008, 0.01, 0.03, 0, -0.03, 0.035 - f[2] * 0.7), '#ccd6de'), ...[0, 1, 2].map(i => col(blob(0, f[1] * (1.98 - i * 0.26), 0.05 + i * 0.026, 0.026, 0.0055, 0.0075, 8), a))]
      : [...boot(f, '#5a6b80'), col((() => { const g = new THREE.TorusGeometry(f[0] * 1.2, 0.012, 8, 20, Math.PI); g.scale(1, (f[1] * 2.2) / (f[0] * 1.2), 1.6); g.translate(0, 0, 0.05); return g })(), '#3b4250')])))
  const board = kind === 'board' ? mesh(keep('deck' + key, () => { const g = plank(-0.5, 0.5, t => 0.118 * Math.sqrt(Math.max(0.02, 1 - Math.abs(t * 2 - 1) ** 5)) * (1 - 0.09 * Math.sin(t * Math.PI)), t => -0.024 + 0.05 * ss(0.8, 1, t) + 0.05 * ss(0.2, 0, t), 0.02, t => t > 0.88 || t < 0.12 ? b : t > 0.81 && t < 0.845 || t > 0.155 && t < 0.19 ? b : a, '#f7f3ea'); return [g] })) : null; if (board) board.rotation.y = Math.PI / 2
  const poles = kind === 'ski' ? [0, 1].map(() => mesh(keep('pole' + a, () => [col(rod(0.0075, 0.0085, 0.44, 0, -0.42, 0), '#c9ced4'), col(rod(0.0135, 0.0135, 0.075, 0, -0.035, 0, 10), '#3b4250'), col(blob(0, 0.045, 0, 0.017, 0.011, 0.017, 10), a), col((() => { const g = new THREE.TorusGeometry(0.03, 0.0055, 6, 18); g.rotateX(Math.PI / 2); g.translate(0, -0.375, 0); return g })(), a)]))) : []
  return { group, feet, poles, board, kind }
}
