/** What goes in a cup, in the hand: coffee cherries, tea and honey. */
import { at, C, mix, n3, Sculpt, ss, TAU, type P3, type Surf } from './geo.ts'
/** Two cherries and their leaves on a bit of twig. */
export const cherryItem = (s: Sculpt) => {
  s.tube([[-0.3, 0.52, 0], [0, 0.6, 0.02], [0.3, 0.56, 0]], 0.028, C('#8a7a4a'), { nu: 7, nv: 10, s: [0.1, 0, 0, 0] })
  for (const [x, y, z, r, c] of [[-0.13, 0.3, 0.08, 0.2, 0], [0.16, 0.27, 0.04, 0.21, 1], [0.02, 0.38, -0.16, 0.17, 2]] as const) { s.tube([[x * 0.3, 0.6, z * 0.3], [x * 0.8, 0.54, z * 0.8], [x, y + r * 0.9, z]], 0.018, C('#8fae55'), { nu: 5, nv: 6, s: [0.3, 0.3, 0, 0] }); s.ball(r, (_u, v, p) => mix(mix(C('#8e1220'), C('#e0392e'), v * 0.7 + n3(p[0] * 8, p[1] * 8, p[2] * 8) * 0.3), C('#f0a03c'), c === 2 ? 0.35 : 0), { nu: 28, nv: 20, s: [0.95, 0.35, 0, 0], m: at(x, y, z, 0.1, c, 0.1, [0.92, 1.05, 0.92]), f: (_x, w, _z) => 1 - 0.1 * ss(0.9, 1, -w) }); s.lathe([[0.05, 0], [0.035, 0.018], [0, 0.006]], C('#5a2a18'), { nu: 10, nv: 4, s: [0.1, 0, 0, 0], m: at(x, y - r * 1.02, z, Math.PI, 0, 0) }) }
  for (const q of [-1, 1]) s.leaf({ m: at(q * 0.12, 0.58, 0, 0.9, q * 1.35, 0), len: 0.55, w: 0.14, bend: 0.8, fold: 0.2, ruffle: 0.02, rf: 11, belly: 0.95, tip: 0.35, c: C('#1f5530'), c2: C('#4f9a48'), vein: 0.4, veins: 7, nu: 10, nv: 20, s: [0.8, 0.45, 0, 0] })
}
/** Two leaves and a bud, which is all anybody ever asks of a tea bush. */
export const teaItem = (s: Sculpt) => {
  const L: Surf = [0.55, 0.85, 0, 0]; s.tube([[0.03, 0, 0], [-0.01, 0.25, 0.01], [0, 0.46, 0]], t => 0.024 * (1 - t * 0.4), (_u, v) => mix(C('#7c9c3e'), C('#b9d65f'), v), { nu: 7, nv: 10, s: L })
  for (const [q, y, len, tl] of [[1, 0.24, 0.62, 0.85], [-1, 0.36, 0.52, 0.65]] as const) s.leaf({ m: at(0, y, 0, tl, q * 1.45 + 0.2, 0), len, w: len * 0.21, bend: 0.65, fold: 0.3, belly: 0.9, tip: 0.35, serr: 0.09, ruffle: 0.012, rf: 13, c: C('#5a9a35'), c2: C('#c0de66'), vein: 0.45, veins: 8, nu: 10, nv: 26, s: L })
  s.leaf({ m: at(0, 0.45, 0, 0.12, 0.4, 0), len: 0.42, w: 0.055, bend: 0.15, fold: 1.4, tip: 0.2, c: C('#a9cf55'), c2: C('#edf5bd'), vein: 0.2, veins: 0, nu: 6, nv: 14, s: L }); s.leaf({ m: at(0, 0.45, 0, 0.1, 3.3, 0), len: 0.36, w: 0.05, bend: 0.12, fold: 1.4, tip: 0.2, c: C('#a9cf55'), c2: C('#e3f0a5'), veins: 0, nu: 6, nv: 12, s: L })
}
/** A squat jar with a cloth cap, a string, and the light caught in it. */
export const honeyItem = (s: Sculpt, j: Sculpt) => {
  j.lathe([[0, 0.02], [0.29, 0.02], [0.34, 0.07], [0.35, 0.38], [0.29, 0.5], [0.26, 0.52], [0, 0.52]], (_u, v) => mix(C('#c9700c'), C('#ffbf3a'), v), { nu: 40, nv: 26, s: [1, 0.6, 0.45, 0], bump: (a, t) => 1 + 0.018 * Math.cos(a * 8) * ss(0.12, 0.25, t) * ss(0.8, 0.65, t) })
  s.lathe([[0.41, 0.49], [0.37, 0.5], [0.285, 0.56], [0.285, 0.6], [0.3, 0.66], [0.2, 0.695], [0, 0.7]], (u, v, p) => { const g = (Math.floor(p[0] * 13 + 40) + Math.floor(p[2] * 13 + 40)) % 2; return mix(g ? C('#f6ecd8') : C('#d9694f'), C('#ffffff'), v * 0.12 + u * 0) }, { nu: 64, nv: 22, s: [0.05, 0.2, 0, 0], bump: (a, t) => 1 + 0.07 * Math.sin(a * 13) * ss(0.32, 0, t) })
  for (let k = 0; k < 2; k++) s.tube(Array.from({ length: 17 }, (_, i): P3 => [Math.sin(i / 16 * TAU) * 0.297, 0.565 + k * 0.022, Math.cos(i / 16 * TAU) * 0.297]), 0.014, C('#b98f4c'), { nu: 5, nv: 30, s: [0.1, 0, 0, 0] })
  s.leaf({ m: at(0, 0.33, 0.352, 0.02, 0, Math.PI), len: 0.2, w: 0.13, bend: 0, tip: 1, belly: 1.2, c: C('#f7efd9'), c2: C('#e8d9b4'), veins: 0, vein: 0, nu: 4, nv: 4, s: [0.05, 0, 0, 0] })
}
