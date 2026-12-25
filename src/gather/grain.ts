/** Wheat, oats and what becomes of them: the standing crop, the sheaf, the flour sack and the loaf. */
import * as THREE from 'three'
import { at, C, GOLDEN, hash1, mix, mul, n3, ring, Sculpt, ss, TAU, type P3, type RGB, type Surf } from './geo.ts'
const straw: Surf = [0.3, 0.45, 0, 0], gilt: Surf = [1, 0.2, 0.3, 0], cloth: Surf = [0.05, 0.1, 0, 0], crust: Surf = [0.12, 0.06, 0, 0], floury: Surf = [0, 0.1, 0, 0]
const RIPE: [RGB, RGB] = [C('#b5802f'), C('#eecf8a')], RAW: [RGB, RGB] = [C('#6d9a3f'), C('#c5d67c')], OAT: [RGB, RGB] = [C('#c9ab6a'), C('#f4e6bd')]
/** An ear of wheat standing on the origin: pointed husks overlapping up two sides, and a beard as long as the ear. */
function ear(s: Sculpt, L: number, c: [RGB, RGB], k: number, sf: Surf) {
  const w = L * 0.1, turn = k * 1.9, dark = mul(c[0], 0.72), pale = mix(c[1], C('#fff6dc'), 0.35)
  if (s.d < 0.5) { s.ball(1, (_u, v) => mix(mix(dark, c[1], 0.55 + 0.45 * Math.sin(v * 46)), pale, v * 0.3), { nu: 7, nv: 9, s: sf, m: at(0, L * 0.5, 0, 0, turn, 0, [w * 1.05, L * 0.55, w * 0.72]) }); if (s.d >= 0.12) for (let i = 0; i < 4; i++) s.leaf({ m: ring(i * 1.57 + turn, w * 0.4, L * (0.4 + i * 0.12), 0.2), len: L * 0.75, w: L * 0.012, bend: 0.1, tip: 0.2, c: c[1], c2: pale, veins: 0, vein: 0, nu: 2, nv: 3, s: sf }); return }
  const N = 8; s.with(at(0, 0, 0, 0, turn, 0), () => {
    s.tube([[0, 0, 0], [0, L * 0.5, 0], [0, L * 0.98, 0]], w * 0.42, dark, { nu: 4, nv: 3, s: sf })
    for (let i = 0; i < N; i++) for (const q of [0, 1, 2, 3]) { const t = (i + (q & 1) * 0.5) / N, a = q * Math.PI / 2, fat = Math.sin(Math.PI * (0.16 + t * 0.74)) * (q & 1 ? 0.8 : 1), h = hash1(i * 5 + q + k); if (i === N - 1 && q & 1) continue
      s.leaf({ m: ring(a + (h - 0.5) * 0.25, w * 0.42 * fat, L * t * 0.84, 0.34 + (1 - t) * 0.1), len: L * 0.245 * (0.85 + fat * 0.2), w: w * 0.62 * fat, bend: -0.55, cup: 0.95, fold: 0, belly: 0.72, tip: 0.7, nu: 4, nv: 4, s: sf, col: (u, v) => mix(mix(dark, c[1], ss(0.05, 0.5, v)), pale, ss(0.55, 0.95, v) * 0.8 + ss(0.75, 1, Math.abs(u)) * 0.25) })
      if ((i + q) % 3 === 0) s.leaf({ m: ring(a, w * 0.5, L * (t * 0.84 + 0.16), 0.2 + (1 - t) * 0.1), len: L * (0.72 + h * 0.35), w: L * 0.009, bend: 0.18, tip: 0.2, c: c[1], c2: pale, veins: 0, vein: 0, nu: 2, nv: 3, s: sf }) }
  })
}
/** Oats hang their grains out to dry, each on its own thread. */
function panicle(s: Sculpt, L: number, c: [RGB, RGB], k: number, sf: Surf) {
  const n = s.d < 0.12 ? 5 : 13
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * GOLDEN + k, r = L * 0.34 * (1.05 - t), y = L * (0.1 + t * 0.9), x = Math.sin(a) * r, z = Math.cos(a) * r; if (s.d >= 0.12) s.tube([[0, y - L * 0.1, 0], [x * 0.7, y + L * 0.05, z * 0.7], [x, y - L * 0.02, z]], L * 0.008, c[0], { nu: 3, nv: 4, s: sf })
    s.ball(L * 0.075 * (s.d < 0.12 ? 1.6 : 1), (_u, v) => mix(c[1], mul(c[0], 0.9), v), { nu: 6, nv: 6, s: sf, m: at(x, y - L * 0.13, z, 0.15 * Math.cos(a), 0, -0.15 * Math.sin(a), [0.55, 1.5, 0.55]) }) }
}
/** A plant in the bed at stages 1 to 4, about as tall as you are when it is ripe. */
export function grainStage(s: Sculpt, kind: string, stage: number, variant: number, perfect: boolean) {
  const oat = kind === 'oats', H = [0, 0.2, 0.42, 0.62, 0.7][stage], n = s.d < 0.12 ? 7 : oat ? [0, 9, 10, 10, 11][stage] : [0, 10, 14, 17, 18][stage], c = stage < 4 ? RAW : oat ? OAT : RIPE, sf = perfect ? gilt : straw, g0 = stage < 4 ? C('#4c8436') : C('#a8883c'), g1 = stage < 4 ? C('#9cc957') : C('#e3c878')
  for (let i = 0; i < n; i++) { const h = hash1(i * 3 + variant * 17), a = i * GOLDEN + variant, r = 0.04 + 0.27 * Math.sqrt(i / n), y = H * (0.82 + h * 0.3), lean = 0.04 + r * 0.4 + (stage === 4 ? 0.06 : 0), nod = stage === 4 && !oat ? 0.25 + hash1(i * 7 + variant) ** 1.5 * 1.35 : lean * 1.6, late = stage === 4 && h > 0.86, x = Math.sin(a), z = Math.cos(a), top: P3 = [x * (r + y * lean), y, z * (r + y * lean)]
    if (stage > 1) s.tube([[x * r, -0.02, z * r], [x * (r + y * lean * 0.35), y * 0.55, z * (r + y * lean * 0.35)], top], oat ? 0.0085 : 0.006, (_u, t) => late ? mix(C('#6f8f3e'), g1, t) : mix(g0, g1, t), { nu: 4, nv: 5, s: straw })
    if (s.d >= 0.12 || i < 4) for (let q = 0; q < (stage === 1 ? 3 : 2); q++) s.leaf({ m: ring(a + q * 2.3 + h, stage === 1 ? r * 0.6 : r + y * lean * 0.2, stage === 1 ? 0 : y * (0.12 + q * 0.3), 0.3 + h * 0.4), len: (stage === 1 ? 0.24 : 0.27) * (0.8 + h * 0.4), w: 0.014, bend: 1.1 + h * 0.6, tip: 0.2, c: g0, c2: g1, veins: 0, vein: 0.2, nu: 2, nv: 6, s: straw })
    if (stage > 2) s.with(at(...top, Math.cos(a) * nod, 0, -Math.sin(a) * nod), () => oat ? panicle(s, 0.27, c, i, sf) : ear(s, (stage === 4 ? 0.2 : 0.16) * (0.85 + h * 0.3), late ? [C('#8f8a3c'), C('#dccf86')] : c, i + variant * 5, sf)) }
}
/** In the hand: a small sheaf with a straw band round its waist. */
export const sheaf = (oat: boolean) => (s: Sculpt) => {
  const c = oat ? OAT : RIPE, n = 21, far = s.d < 0.12
  for (let i = 0; i < n; i++) { if (far && i % 2) continue; const h = hash1(i * 5 + 2), a = i * GOLDEN, q = Math.sqrt((i + 0.5) / n), x = Math.sin(a), z = Math.cos(a), H = 0.62 + h * 0.16 - q * 0.1, r = q * 0.21; s.tube([[x * q * 0.14, 0, z * q * 0.14], [x * q * 0.055, 0.26, z * q * 0.055], [x * r, H, z * r]], 0.0095, (_u, t) => mix(C('#a88438'), C('#ecd58a'), t), { nu: 5, nv: 8, s: straw }); s.with(at(x * r, H, z * r, z * q * 0.42, 0, -x * q * 0.42), () => oat ? panicle(s, 0.3, c, i, straw) : ear(s, 0.25, c, i, straw)) }
  for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 13 }, (_, i): P3 => { const a = i / 12 * TAU; return [Math.sin(a) * 0.07, 0.235 + k * 0.021 + Math.sin(a * 2 + k) * 0.006, Math.cos(a) * 0.07] }), 0.013, (_u, t) => mix(C('#b98f3c'), C('#f0d88c'), n3(t * 30, k, 1)), { nu: 6, nv: 26, s: straw })
  for (const q of [-1, 1]) s.leaf({ m: at(q * 0.015, 0.25, 0.08, 0.5, 0, q * 0.8), len: 0.15, w: 0.016, bend: 0.6, tip: 0.3, c: C('#b98f3c'), c2: C('#f0d88c'), veins: 0, nu: 2, nv: 5, s: straw })
}
/** A tied sack, a dusting on its shoulders and a stamped ear on the front. The fine one is whiter, with a blue string. */
export const sack = (fine: boolean) => (s: Sculpt) => {
  const ink = fine ? C('#4c79b0') : C('#8d4a2c'), seed = (x: number, y: number, r: number, l: number) => { const c = Math.cos(r), d = Math.sin(r), a = x * c + y * d, b = -x * d + y * c - l / 2; return (a / (l * 0.24)) ** 2 + (b / (l / 2)) ** 2 < 1 }
  const stamp = (p: P3) => { if (p[2] < 0) return false; const x = p[0], y = p[1] - 0.1; if (Math.abs(x) < 0.009 && y > 0 && y < 0.2) return true; if (seed(x, y - 0.245, 0, 0.085)) return true; for (let i = 0; i < 3; i++) if (seed(Math.abs(x) - 0.012, y - 0.08 - i * 0.052, -0.62, 0.08)) return true; return false }
  const A = fine ? C('#e6dcc6') : C('#c9ab7c'), B = fine ? C('#fffaf0') : C('#ead6ae')
  s.lathe([[0, 0], [0.2, 0], [0.27, 0.05], [0.29, 0.18], [0.27, 0.36], [0.2, 0.49], [0.09, 0.56], [0.075, 0.6], [0.12, 0.66], [0.17, 0.72], [0.15, 0.725], [0.06, 0.67], [0, 0.66]], (u, v, p) => { const weave = 0.5 + 0.5 * Math.sin(u * TAU * 46) * Math.sin(p[1] * 150), dust = ss(0.42, 0.7, n3(p[0] * 6, p[1] * 5, p[2] * 6) * 0.6 + p[1] * 0.6); return mix(mix(mix(mix(A, B, n3(p[0] * 5, p[1] * 5, p[2] * 5) * 0.7 + weave * 0.25), C('#8a6a44'), ss(0.12, 0, v) * 0.4), C('#fffdf6'), dust * 0.75), ink, s.d > 0.12 && stamp(p) ? 0.85 : 0) }, { nu: 96, nv: 84, s: cloth, bump: (a, t) => 1 + 0.035 * Math.sin(a * 3 + 1) * ss(0.05, 0.3, t) + ss(0.5, 0.62, t) * 0.11 * Math.sin(a * 9 + Math.sin(a * 2)) + 0.02 * Math.sin(a * 5 + t * 9) })
  for (let k = 0; k < 2; k++) s.tube(Array.from({ length: 15 }, (_, i): P3 => { const a = i / 14 * TAU; return [Math.sin(a) * 0.092, 0.575 + k * 0.024, Math.cos(a) * 0.092] }), 0.014, fine ? C('#5b86b8') : C('#a5623f'), { nu: 6, nv: 26, s: cloth })
  for (const q of [-1, 1]) s.tube([[0, 0.585, 0.095], [q * 0.05, 0.62, 0.14], [q * 0.085, 0.56, 0.16], [q * 0.02, 0.575, 0.11]], 0.011, fine ? C('#5b86b8') : C('#a5623f'), { nu: 5, nv: 12, s: cloth })
  for (let i = 0; i < 16; i++) { const a = i * GOLDEN, r = 0.27 + hash1(i) * 0.12; s.ball(0.018 + hash1(i + 4) * 0.02, C('#fffaf0'), { nu: 7, nv: 5, s: floury, m: at(Math.sin(a) * r, 0.004, Math.cos(a) * r, 0, 0, 0, [1.3, 0.4, 1.3]) }) }
}
/** A round loaf, scored before it went in. The proud one opened further, with a wheat ear cut into it. */
export const loaf = (fine: boolean) => (s: Sculpt) => {
  const cut = (x: number, z: number) => { // how deep into a score this point is, 0 to 1
    if (fine) { const mid = 1 - ss(0.012, 0.045, Math.abs(x)); let k = Math.abs(z) < 0.32 ? mid : 0; const q = (z + 0.34 + Math.abs(x) * 0.95) / 0.13, f = Math.abs(q - Math.round(q)) * 0.13; if (Math.abs(x) > 0.05 && Math.abs(x) < 0.27 - Math.abs(z) * 0.3 && Math.abs(z) < 0.36) k = Math.max(k, 1 - ss(0.008, 0.032, f)); return k }
    const d = Math.min(Math.abs(x - 0.13 - z * 0.12), Math.abs(x + 0.13 - z * 0.12), Math.abs(x - z * 0.12) + 0.004); return (1 - ss(0.014, 0.05, d)) * ss(0.37, 0.27, Math.abs(z)) }
  const R = 0.46, HT = fine ? 0.4 : 0.35
  s.surface({ nu: 90, nv: 56, close: true, s: (_u, v) => v < 0.12 ? cloth : crust, p: (u, v) => { const a = u * TAU, t = Math.min(1.5707, v * 1.9308 - 0.36), q = Math.cos(Math.max(0, t)) ** 0.72, r = t < 0 ? R * (1 + t * 0.32) * (t < -0.33 ? 0 : 1) : R * q, x = Math.sin(a) * r * 1.02, z = Math.cos(a) * r * 0.97, y = t < 0 ? 0.075 + t * 0.2 : 0.075 + HT * Math.sin(Math.min(1.5708, t)) ** 0.92, k = y > 0.2 ? cut(x, z) : 0; return [x, y - k * 0.028 + (n3(x * 9, y * 9, z * 9) - 0.5) * 0.022, z] },
    c: (_u, v, p) => { const k = p[1] > 0.19 ? cut(p[0], p[2]) : 0, blister = ss(0.62, 0.78, n3(p[0] * 26, p[1] * 26, p[2] * 26)), bake = n3(p[0] * 5 + 2, p[1] * 5, p[2] * 5) * 0.5 + ss(0.1, 0.42, p[1]) * 0.5; let c = mix(mix(C('#b8732e'), C('#6e3413'), bake), C('#43200e'), blister * 0.45); const rings = 0.5 + 0.5 * Math.sin(Math.hypot(p[0], p[2]) * 78 + n3(p[0] * 8, 1, p[2] * 8) * 3); c = mix(c, C('#fbf1dc'), ss(0.25, 0.4, p[1]) * ss(0.45, 0.95, rings * 0.6 + n3(p[0] * 14, p[1] * 14, p[2] * 14) * 0.55) * 0.62 * (1 - k)); c = mix(c, mix(C('#f7e2b0'), C('#e2a855'), n3(p[0] * 30, 4, p[2] * 30)), k * 0.95); return mix(c, C('#7a4420'), ss(0.1, 0, v) * 0.8) } })
  if (s.d > 0.3) for (let i = 0; i < 9; i++) { const a = i * GOLDEN + 1, r = 0.5 + hash1(i) * 0.1; s.ball(0.012 + hash1(i + 9) * 0.012, mix(C('#c98338'), C('#f3dfb4'), hash1(i + 2)), { nu: 5, nv: 4, s: crust, m: at(Math.sin(a) * r, 0.008, Math.cos(a) * r, i, i, 0) }) }
}
