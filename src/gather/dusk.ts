/** The garden after dark: the melon that only flowers at night, the primrose that opens at dusk, and the moths that keep them company. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { at, C, GOLDEN, hash1, mix, n3, ring, Sculpt, ss, TAU, type RGB, type Surf } from './geo.ts'
import { plantMat } from './materials.ts'
import { burst, note, sound } from './fx.ts'

export const isDark = (h: number) => h >= 20 || h < 5.5
/** Did any of the last `dh` hours before `now` (in hours since the first day) fall at night? */
export const nightWithin = (now: number, dh: number) => { for (let t = 0; t <= dh; t += 0.5) if (isDark((now - t) % 24)) return true; return false }

// ---------------------------------------------------------------- models
const leafy: Surf = [0.12, 0.7, 0, 0], petal: Surf = [0.1, 0.9, 0.22, 0]
/** As big as your head, pale as the moon and marked like it. */
export const moonMelon = (s: Sculpt) => {
  // craters, a few large and many small, each a dark floor inside a pale rim; and the wide blue seas between them
  const seas = (x: number, y: number, z: number) => ss(0.47, 0.6, n3(x * 1.9 + 3, y * 1.9, z * 1.9 + 8))
  const pits = Array.from({ length: 17 }, (_, i) => { const y = 0.86 - (i + 0.5) / 17 * 1.7, q = Math.sqrt(1 - y * y), a = i * GOLDEN + 0.4; return [Math.sin(a) * q, y, Math.cos(a) * q, [0.3, 0.17, 0.22, 0.13][i % 4] * (0.85 + hash1(i) * 0.35)] })
  /** Below 0: how deep in a crater. Above 0: how much on a rim. */
  const pit = (x: number, y: number, z: number) => { let o = 0; for (const [a, b, c, r] of pits) { const d = Math.hypot(x - a, y - b, z - c) / r; if (d < 0.8) o = Math.min(o, -ss(0.85, 0.55, d)); else if (d < 1.35 && o >= 0) o = Math.max(o, ss(1.35, 1.02, d) * ss(0.8, 0.95, d)) } return o }
  const dir = (a: number, t: number): [number, number, number] => { const b = (t - 0.5) * Math.PI; return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)] }
  s.lathe([[0, -0.36], [0.17, -0.35], [0.34, -0.24], [0.42, -0.04], [0.4, 0.14], [0.28, 0.3], [0.12, 0.36], [0, 0.34]], (u, v) => { const q = dir(u * TAU, v), k = pit(...q); return mix(mix(mix(mix(C('#cfcbe6'), C('#7f8ecb'), seas(...q) * 0.6), C('#4a589f'), Math.max(0, -k) * 0.42), C('#fbf7ff'), Math.max(0, k) * 0.5), C('#a9c48a'), ss(0.88, 1, v) * 0.8) },
    { nu: s.d > 0.6 || s.d < 0.3 ? 100 : 190, nv: s.d > 0.6 || s.d < 0.3 ? 50 : 96, s: (u, v) => [0.35, 0.1, 0.03 + 0.09 * Math.max(0, 0.4 + pit(...dir(u * TAU, v))), 0], bump: (a, t) => { const k = pit(...dir(a, t)); return 1 + 0.012 * Math.cos(a * 9) * Math.sin(t * Math.PI) + (k < 0 ? k * 0.035 : k * 0.022) } })
  s.tube([[0, 0.33, 0], [0.01, 0.42, 0.01], [0.07, 0.49, 0.02], [0.15, 0.47, 0.03]], (t, a) => (0.034 - t * 0.012 + ss(0.2, 0, t) * 0.03) * (1 + 0.14 * Math.cos(a * 5)), (_u, v) => mix(C('#7f9a5a'), C('#c9d0a0'), v), { nu: 12, nv: 12, s: [0.1, 0.1, 0, 0] })
  const curl: [number, number, number][] = []; for (let i = 0; i < 22; i++) { const t = i / 21; curl.push([-0.03 - t * 0.26 + Math.sin(t * 17) * 0.04, 0.4 + Math.cos(t * 17) * 0.04 - t * t * 0.05, 0.05 + t * 0.14]) } s.tube(curl, t => 0.01 * (1.2 - t), C('#8fb56a'), { nu: 5, nv: 48, s: leafy })
  for (const [a, k] of [[-0.8, 1], [2.1, 0.75]]) for (const q of [-1, 0, 1]) s.leaf({ m: at(0, 0.36, 0, 1.2, a, 0).multiply(at(0, 0, 0.003, 0, 0, q * -0.75)), len: 0.36 * k * (q ? 0.82 : 1), w: 0.15 * k, bend: 0.85, fold: 0.18, belly: 0.75, tip: 0.6, c: C('#3f7462'), c2: C('#a5cfa4'), serr: 0.09, ruffle: 0.012, veins: 5, nu: 9, nv: 14, s: leafy })
}
/** One white trumpet on the vine: furled like an umbrella by day, wide as a saucer at night. */
export function moonFlower(s: Sculpt, m: THREE.Matrix4, k: number, open: boolean) {
  const white = C('#fbfaff'), throat = C('#d9e7b4'), star = C('#d3d6f5')
  if (!open) { s.surface({ nu: 22, nv: 14, close: true, m, s: [0.08, 0.7, 0, 0], p: (u, v) => { const a = u * TAU, r = k * (0.1 + 0.3 * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.94)) * 0.33 * (1 + 0.16 * Math.cos(a * 5 + v * 7)); return [Math.sin(a) * r, v * k * 1.25, Math.cos(a) * r] }, c: (u, v) => mix(mix(C('#a9c98a'), white, ss(0.15, 0.55, v)), star, 0.5 + 0.5 * Math.cos(u * TAU * 5 + v * 7)) }); return }
  s.surface({ nu: 50, nv: 18, close: true, m, s: petal, p: (u, v) => { const a = u * TAU, f = ss(0.45, 1, v), lobe = 1 + 0.07 * Math.cos(a * 5) * f; const r = k * (0.07 + 0.08 * v + 0.75 * Math.pow(f, 1.25)) * lobe; return [Math.sin(a) * r, k * (v < 0.6 ? v * 1.25 : 0.75 + 0.2 * Math.sin((v - 0.6) / 0.4 * 2.2)) + 0.03 * k * Math.sin(a * 10) * f * f, Math.cos(a) * r] }, c: (u, v) => mix(mix(throat, white, ss(0.4, 0.66, v)), star, ss(0.86, 1, Math.cos(u * TAU * 5)) * ss(0.45, 0.7, v) * 0.8) })
  for (let i = 0; i < 5; i++) s.tube([[0, 0.5 * k, 0], [0, 0.72 * k, 0.015 * k], [0, 0.88 * k, 0.05 * k]], t => k * (0.012 + ss(0.75, 0.92, t) * 0.03), (_u, v) => mix(C('#eef0cf'), C('#f0cf66'), ss(0.7, 0.85, v)), { nu: 5, nv: 7, s: [0.1, 0.4, 0.15, 0], m: m.clone().multiply(ring(i * 1.257, 0.01 * k, 0, 0.1)) })
}
/** Evening primrose: lemon saucers up a red stalk, buds above them waiting for tomorrow. */
export const primrose = (s: Sculpt) => {
  const c = C('#ffe24e'), c2 = C('#fff7b4'), stem = C('#a86a4a'), near = s.d > 0.35, far = s.d < 0.15
  const flower = (m: THREE.Matrix4, k: number) => s.with(m, () => {
    for (let i = 0; i < 4; i++) s.leaf({ m: ring(i * TAU / 4 + 0.2, 0.008, 0, 1.0 + (i % 2) * 0.1), len: 0.115 * k, w: 0.066 * k, bend: 0.45, notch: 0.12, belly: 1.5, tip: 0.5, cup: 0.35, c, c2, veins: 4, vein: 0.35, nu: far ? 2 : 10, nv: near ? 12 : 9, s: petal })
    if (!near) { if (!far) s.ball(0.016 * k, C('#f6d560'), { nu: 5, nv: 4, s: petal, m: at(0, 0.03 * k, 0) }); return }
    for (let i = 0; i < 8; i++) s.tube([[0, 0.01, 0], [0, 0.035 * k, 0], [0, 0.06 * k, 0.006]], t => 0.0035 + ss(0.7, 0.9, t) * 0.007, C('#f6d560'), { nu: 4, nv: 5, s: petal, m: ring(i * 0.785, 0.008, 0, 0.55) })
    s.tube([[0, 0.03 * k, 0], [0, 0.08 * k, 0]], 0.005, C('#e9efae'), { nu: 5, nv: 3, s: petal }); s.lathe([[0.007, -0.09], [0.009, -0.04], [0.016, 0], [0, 0.008]], (_u, v) => mix(stem, C('#a9c46a'), v), { nu: 8, nv: 6, s: leafy })
  })
  const spire = (x: number, z: number, h: number, k: number, sd: number) => {
    const top: [number, number, number] = [x, h, z]; s.tube([[x * 0.2, -0.5, z * 0.2], [x * 0.7, h * 0.3 - 0.2, z * 0.7], top], t => 0.017 * k * (1.2 - t * 0.6), (_u, v) => mix(C('#7a4a3a'), C('#8fa85a'), v), { nu: 7, nv: 10, s: leafy })
    for (let i = 0; i < 7; i++) { const a = i * GOLDEN + sd, y = h - 0.05 - i * 0.062 * k, t = (y + 0.5) / (h + 0.5); flower(at(x * t, y, z * t).multiply(ring(a, 0.02, 0, 0.7 + i * 0.09)).multiply(at(0, 0.09, 0)), k * (0.82 + i * 0.05)) }
    for (let i = 0; i < (far ? 0 : near ? 7 : 4); i++) { const a = i * GOLDEN + sd + 1; s.tube([[0, 0, 0], [0, 0.04, 0.004], [0, 0.08, 0]], t => 0.003 + 0.008 * k * Math.sin(Math.min(1, t * 1.05) * Math.PI), (_u, v) => mix(C('#b5664a'), C('#e9d76a'), ss(0.3, 0.9, v)), { nu: 7, nv: 7, s: leafy, m: at(x, h - 0.02, z).multiply(ring(a, 0.01, i * 0.008, 0.25 + (i / 7) * 0.75)) }) }
    for (let i = 0; i < 9; i++) { const y = -0.42 + i * 0.07 * (h + 0.6); if (y > h - 0.32) break; const t = (y + 0.5) / (h + 0.5); s.leaf({ m: at(x * t, y, z * t).multiply(ring(i * GOLDEN + sd, 0.012, 0, 1.0)), len: 0.2 * k * (1.1 - t * 0.4), w: 0.028 * k, bend: 0.7, fold: 0.3, c: C('#3f7040'), c2: C('#9fc46a'), veins: 3, nv: 9, s: leafy }) }
  }
  spire(-0.03, 0.02, 0.55, 1.05, 0); spire(0.17, 0.08, 0.32, 0.9, 2); spire(-0.17, -0.07, 0.24, 0.9, 4); spire(0.05, -0.17, 0.12, 0.8, 5)
  for (let i = 0; i < 9; i++) s.leaf({ m: ring(i * GOLDEN, 0.02, -0.49, 1.15 + hash1(i) * 0.25), len: 0.3, w: 0.045, bend: 0.5, fold: 0.3, c: C('#3f7040'), c2: C('#b06a4e'), veins: 5, nv: 10, s: leafy })
}

// ---------------------------------------------------------------- moths
const MOTHS = 12
interface Moth { p: THREE.Vector3; v: THREE.Vector3; goal: Bloom | null; next: number; ph: number; k: number; yaw: number; sit: number }
export interface Bloom { x: number; y: number; z: number; /** a moth has fed here */ fed?: () => void }
type Source = (x: number, z: number, r: number, add: (x: number, y: number, z: number, fed?: () => void) => void) => void
const sources: Source[] = [], pool: Bloom[] = [], moths: Moth[] = []; let blooms = 0, look = 0, still = 0, shown = 0, wings: THREE.InstancedMesh[] = [], body: THREE.InstancedMesh, ctx: Ctx
/** Who has something open tonight. Called every second or two, only after dark. */
export const nightFlowers = (f: Source) => { sources.push(f) }
function wing(side: 1 | -1) {
  const s = new Sculpt(0.6), dust = (u: number, v: number, a: RGB, b: RGB) => mix(mix(a, b, v), C('#4f4384'), ss(0.72, 0.8, v) * ss(0.92, 0.86, v) * 0.8 + ss(0.14, 0.08, Math.hypot(u * 0.7, v - 0.5)) * 0.9)
  for (const [t, len, w, z] of [[1.25, 1, 0.34, 0.12], [1.9, 0.68, 0.32, -0.1]]) s.leaf({ m: at(0, 0, z, 0, 0, 0).multiply(at(0, 0, 0, Math.PI / 2, side * t, 0)), len, w, bend: 0.12, belly: 1.45, tip: 0.6, veins: 5, vein: 0.3, ruffle: 0.01, nu: 8, nv: 10, s: [0, 0.6, 0.12, 0], col: (u, v) => dust(u, v, C('#8f7fc4'), C('#f3e6d4')) })
  return s.geometry()
}
function moth() {
  const s = new Sculpt(0.6), fur: Surf = [0, 0.2, 0.22, 0] // a ball of fluff, a round head, a face; no feelers
  s.tube([[0, 0, 0.3], [0, 0.02, 0.16], [0, 0, -0.06], [0, -0.02, -0.32]], t => 0.05 + 0.13 * Math.sin(Math.min(1, t * 0.9 + 0.08) * Math.PI), (_u, v) => mix(mix(C('#fff6ea'), C('#c9b6e0'), ss(0.3, 0.6, v)), C('#efe4ff'), 0.25), { nu: 12, nv: 16, s: fur })
  s.ball(0.135, C('#fff6ea'), { nu: 14, nv: 10, m: at(0, 0.055, 0.27), s: fur }); for (const q of [-1, 1]) { s.ball(0.034, C('#2a2238'), { nu: 10, nv: 8, m: at(q * 0.06, 0.07, 0.378), s: [0.9, 0, 0, 0] }); s.ball(0.024, C('#f2b0b4'), { nu: 8, nv: 6, m: at(q * 0.098, 0.028, 0.352), s: fur }); s.ball(0.045, C('#efe4ff'), { nu: 8, nv: 6, m: at(q * 0.075, 0.185, 0.25), s: fur }) }
  return s.geometry()
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3()
const seek = (m: Moth, near: boolean) => { m.goal = null; if (!blooms) return; let best = 1e9; for (let i = 0; i < 3; i++) { const b = pool[Math.floor(Math.random() * blooms)], d = Math.hypot(b.x - m.p.x, b.z - m.p.z); if (!near || d < best) { best = d; m.goal = b } } }
export const duskSystem: System = {
  name: 'dusk',
  setup(c) {
    ctx = c; const mk = (g: THREE.BufferGeometry) => { const m = new THREE.InstancedMesh(g, plantMat, MOTHS); m.frustumCulled = false; m.visible = false; m.userData.noReflect = true; c.spaces.world.scene.add(m); return m }
    wings = [mk(wing(1)), mk(wing(-1))]; body = mk(moth()); body.name = 'gather:moths'
    for (let i = 0; i < MOTHS; i++) moths.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), goal: null, next: 0, ph: i * 1.7, k: 0.1 + hash1(i) * 0.035, yaw: 0, sit: 0 })
  },
  update(c, dt) {
    const on = c.space.id === 'world' && isDark(c.clock.hour), pl = c.player.position; if (!on && shown <= 0) { body.visible = wings[0].visible = wings[1].visible = false; return }
    if ((look -= dt) < 0) { look = 1.4; blooms = 0; if (on) for (const f of sources) f(pl.x, pl.z, 24, (x, y, z, fed) => { const b = pool[blooms] ??= { x, y, z }; b.x = x; b.y = y; b.z = z; b.fed = fed; blooms++ }) }
    still = Math.hypot(c.player.velocity.x, c.player.velocity.z) < 0.2 && c.player.state !== 'action' ? still + dt : 0
    const want = on ? Math.min(MOTHS, Math.ceil(blooms * 1.2)) : 0; if (want > 0 && shown <= 0) for (const m of moths) { seek(m, false); const b = m.goal; if (b) m.p.set(b.x + Math.random() * 6 - 3, b.y + 1.5 + Math.random() * 1.5, b.z + Math.random() * 6 - 3); m.next = c.time + Math.random() * 3 }
    shown += Math.sign(want - shown) * Math.min(Math.abs(want - shown), dt * 3); let n = 0
    for (let i = 0; i < MOTHS; i++) {
      const m = moths[i], k = Math.min(1, Math.max(0, shown - i)); if (k <= 0) continue; m.ph += dt
      const guest = i === 0 && still > 5 && blooms > 0; if (Math.hypot(m.p.x - pl.x, m.p.z - pl.z) > 30) { seek(m, false); if (m.goal) m.p.set(m.goal.x, m.goal.y + 2, m.goal.z) }
      if (c.time > m.next) { if (m.goal?.fed && Math.hypot(m.p.x - m.goal.x, m.p.z - m.goal.z) < 0.6) m.goal.fed(); seek(m, true); m.next = c.time + 2.5 + Math.random() * 4 }
      if (guest) V.set(pl.x, pl.y + 1.13, pl.z); else if (m.goal) V.set(m.goal.x + Math.sin(m.ph * 1.1) * 0.16, m.goal.y + 0.2 + Math.sin(m.ph * 2.3) * 0.07, m.goal.z + Math.cos(m.ph * 0.9) * 0.16); else V.set(m.p.x, m.p.y + 1, m.p.z)
      const shy = !guest && Math.hypot(m.p.x - pl.x, m.p.z - pl.z) < 1 && still < 1 ? 1.4 : 0; V.y += shy; const d = V.distanceTo(m.p); m.sit = guest && d < 0.09 ? Math.min(1, m.sit + dt * 2) : 0
      // quick to set off, slow to arrive, never a straight line
      V.sub(m.p).multiplyScalar(Math.min(1, 1.5 / Math.max(d, 0.4)) * 3); if (d > 0.5) { V.x += Math.sin(m.ph * 5.3) * 1.3; V.y += Math.sin(m.ph * 7.1) * 0.9 + 0.35; V.z += Math.cos(m.ph * 4.7) * 1.3 } m.v.lerp(V, 1 - Math.exp(-4 * dt)); if (m.sit > 0) m.v.multiplyScalar(Math.exp(-10 * dt)); m.p.addScaledVector(m.v, dt)
      const sp = Math.hypot(m.v.x, m.v.z); if (sp > 0.15) { let a = Math.atan2(m.v.x, m.v.z) - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); m.yaw += a * Math.min(1, dt * 6) }
      const flap = m.sit > 0 ? 0.5 + 0.35 * Math.sin(m.ph * 1.6) : 0.25 + Math.sin(m.ph * 34) * 0.85, z = m.k * k
      M.compose(m.p, Q.setFromEuler(E.set(m.sit > 0 ? -0.1 : -0.35, m.yaw, 0, 'YXZ')), S.setScalar(z)); body.setMatrixAt(n, M)
      wings[0].setMatrixAt(n, M2.multiplyMatrices(M, Q2(flap))); wings[1].setMatrixAt(n, M2.multiplyMatrices(M, Q2(-flap))); n++
      if (Math.random() < dt * 0.7) burst('spark', m.p, { n: 1, speed: 0.1, up: -0.1, size: 0.05, life: 1.1, gravity: 0.25, colors: ['#e6dcff'] })
    }
    for (const m of [body, wings[0], wings[1]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true }
  },
}
const R = new THREE.Matrix4(), Q2 = (a: number) => R.makeRotationZ(a)
/** The bed wakes up: one soft note for each flower that opens. */
export const opening = (p: THREE.Vector3, i: number) => { sound('grow', p, 0.7 * note(i), 0.35); burst('spark', p, { n: 6, speed: 0.4, up: 0.7, size: 0.09, life: 1.1, colors: ['#ffffff', '#cdd6ff'] }) }
