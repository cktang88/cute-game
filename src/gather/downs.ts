/** What lies on the Saltings' downs: rings of field mushrooms, flints that split under a tap, lark feathers standing in the turf, wild strawberries on the banks that face the sun. Something every 35 m along the roads, and some for those who leave them. Shapes and places only; shore.ts keeps them, draws them and hands them out. */
import * as THREE from 'three'
import type { ItemDef } from '../core/types.ts'
import { heightAt, rng } from '../world/layout.ts'
import { curve } from '../world/maths.ts'
import { land } from '../world/lands.ts'
import { clearGround, isClear } from '../world/flora/api.ts'
import { roadDist } from '../world/wide/ground.ts'
import { giantAt } from '../world/wide/giant.ts'
import { ROADS, shoreZ, WALLS } from '../world/wide/plan.ts'
import { landHere, soil, soilAt } from '../world/wide/soil.ts'
import { at, C, hash1, mix, n3, ring, Sculpt, ss, TAU, type P3, type RGB } from './geo.ts'
import { plantMat, plantWindMat } from './materials.ts'

export type Downs = 'ring' | 'flint' | 'feather' | 'berry'
export const DOWNS_DEFS: [string, ItemDef['category'], string, number, number, string, string][] = [
  ['field-mushroom', 'mushroom', 'Field mushroom', 6, 0, '#f3e6d2', 'It was here first, in a circle, and it is not finished. Good to eat, good on the stall.'],
  ['flint', 'material', 'Flint', 5, 0, '#4a5058', 'Only flint inside. Very good flint. For a shelf, or the stall.'],
  ['shepherds-crown', 'material', 'Shepherd\'s crown', 38, 2, '#c9b28e', 'A sea urchin that turned to stone and was found by sheep. On a windowsill it is said to keep the milk sweet. The stall pays well for it.'],
  ['lark-feather', 'material', 'Lark feather', 12, 1, '#b98f62', 'It fell a long way, singing. For a shelf, or the stall.'],
]
const RIND = C('#d3ccbd'), DARK = C('#23282e')
function cap(s: Sculpt, m: THREE.Matrix4, r: number, k: number, open: number) {
  s.with(m, () => {
    s.tube([[0, -0.03, 0], [0.01, r * 0.55, 0], [0, r * 1.05, 0]], t => r * (0.3 - 0.06 * Math.sin(t * 3)), (_u, v) => mix(C('#d9c9ae'), C('#fbf4e6'), v), { nu: 10, nv: 5, s: [0.15, 0.3, 0, 0] })
    s.lathe([[r * 0.24, r * 0.8], [r * 0.34, r * 0.82], [r * 0.42, r * 0.79]], () => C('#f6ecd9'), { nu: 14, nv: 3, s: [0.15, 0.3, 0, 0] })
    // the cap, silky white with a few brown fibres, over gills of dusty pink
    s.lathe([[0, r * (1.62 - 0.14 * open)], [r * 0.5, r * (1.55 - 0.12 * open)], [r * 0.88, r * 1.27], [r, r * (0.98 + 0.08 * open)], [r * 0.95, r * (0.9 + 0.08 * open)]], (u, v, p) => mix(mix(C('#fffaf0'), C('#d8bd97'), ss(0.52, 0.8, n3(u * 26 + k, v * 5, k)) * 0.55 * (1 - v * 0.6)), C('#c9a57c'), ss(0.35, 0, v) * 0.35 + 0 * p[0]), { nu: 26, nv: 12, s: [0.3, 0.35, 0.01, 0], bump: a => 1 + 0.03 * Math.sin(a * 3 + k) })
    s.lathe([[r * 0.95, r * (0.9 + 0.08 * open)], [r * 0.6, r * (1.02 + 0.02 * open)], [r * 0.2, r * 1.08]], (u, v) => mix(C('#c98d84'), C('#7a4a44'), 0.5 + 0.5 * Math.sin(u * TAU * 34)), { nu: s.d > 0.4 ? 68 : 16, nv: 3, s: [0.1, 0.2, 0, 0] })
  })
}
/** A lump of flint with its chalk rind, or one half of it: the glassy dark inside, and what was waiting there. */
function nodule(s: Sculpt, v: number, half: 0 | 1 | -1 = 0, inside = 0) {
  const knob = (x: number, y: number, z: number) => 0.66 + 0.62 * n3(x * 2 + v * 3, y * 2, z * 2) + 0.13 * n3(x * 5.5, y * 5.5, z * 5.5 + v), hue = (_u: number, _v: number, p: P3): RGB => mix(RIND, mix(C('#5a6068'), C('#a28c6e'), n3(p[0] * 5, 7, p[2] * 5)), ss(0.5, 0.62, n3(p[0] * 7 + v, p[1] * 7, p[2] * 7)) * 0.9)
  if (!half) { s.ball(0.34, hue, { nu: 34, nv: 22, m: at(0, 0.17, 0, 0, v * 2, 0.1, [1.25, 0.82, 0.95]), s: [0.4, 0, 0, 0], f: knob }); if (v) s.ball(0.15, hue, { nu: 20, nv: 14, m: at(0.36, 0.08, 0.16, 0, v, 0), s: [0.4, 0, 0, 0], f: knob }); return }
  s.with(at(half * 0.26, 0.15, half * 0.05, -0.5, half * 0.35, half * -0.1), () => { // opened towards you, like a book
    s.ball(0.32, hue, { nu: 30, nv: 20, m: at(0, 0, 0, 0, 0, 0, [0.8, 0.85, 1]), s: [0.4, 0, 0, 0], f: (x, y, z) => Math.min(knob(x, y, z), z > 0 ? 0.08 / z : 9) })
    s.surface({ nu: s.seg(34, 8), nv: s.seg(12, 4), close: true, s: (_u, t) => [0.9 - 0.4 * ss(0.85, 1, t), 0, 0.02, 0], p: (u, t) => { const a = u * TAU, r = 0.32 * t * 0.985 * knob(Math.sin(a), Math.cos(a), 0); return [Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.85, 0.034 + 0.012 * Math.sin(t * Math.PI) + 0.018 * Math.sin(t * 16 + a) * t] }, c: (_u, t, p) => mix(mix(DARK, C('#6d7a86'), 0.5 + 0.5 * Math.sin(Math.hypot(p[0] + 0.2, p[1]) * 55)), RIND, ss(0.86, 0.95, t)) })
    if (inside === 1) for (let i = 0; i < 17; i++) { const k = hash1(i + v), a = i * 2.4, r = 0.16 * Math.sqrt(i / 17), w = 0.02 + k * 0.016, l = 0.09 + k * 0.1; s.with(at(Math.sin(a) * r, Math.cos(a) * r, 0.03, Math.PI / 2 - Math.cos(a) * r * 3.4, 0, -Math.sin(a) * r * 3.4), () => s.lathe([[w * 0.9, 0], [w, l * 0.62], [w * 0.92, l * 0.66], [0, l]], (_u, t, p) => mix(C('#6f86a8'), C('#ffffff'), ss(0, l * 0.9, p[1]) * 0.9 + 0 * t), { nu: 6, nv: 6, s: [1, 0.7, 0.04, 0] })) }
  })
}
/** As the plough or the rain turns them up: several together, sunk by a third, lichen on the rind, one already broken so that the black shows. */
function bed(s: Sculpt, v: number) {
  s.with(at(0, -0.09, -0.12, 0, 0, 0, 0.8), () => nodule(s, v)); s.with(at(-0.5, -0.05, 0.22, 0.2, v + 1, 0, 0.6), () => nodule(s, 0)); s.with(at(0.46, -0.04, -0.3, 0, v + 4, 0.2, 0.46), () => nodule(s, 0))
  s.with(at(-0.12, -0.02, 0.36, -0.35, 0.1, 0, 1.05), () => nodule(s, v + 5, 1)); s.with(at(0.42, -0.03, 0.3, -0.5, -0.5, 0, 0.7), () => nodule(s, v + 7, -1)); for (let i = 0; i < 7; i++) { const k = hash1(i + v * 9), a = i * 2.4 + v, r = 0.55 + k * 0.4; s.ball(0.035 + k * 0.04, (_u, _v, p) => mix(RIND, DARK, ss(0.4, 0.6, n3(p[0] * 20 + i, p[1] * 20, p[2] * 20))), { nu: 8, nv: 6, m: at(Math.sin(a) * r, 0.01, Math.cos(a) * r, 0, k * 6, 0, [1.3, 0.6, 1]), s: [0.4, 0, 0, 0], f: (x, y, z) => 0.8 + 0.4 * n3(x * 2 + i, y * 2, z * 2) }) }
}
/** The urchin in stone: a dome with five double rows of dots. */
const crown = (s: Sculpt) => s.ball(0.46, (_u, h, p) => {
  const a = Math.atan2(p[0], p[2]) / TAU * 5, q = Math.abs(a - Math.round(a)), y = h * 13, dot = ss(0.42, 0.2, Math.hypot((q - 0.16) * 5.5, y - Math.round(y))) * ss(0.12, 0.3, h) * ss(1, 0.9, h)
  return mix(mix(C('#b99c74'), C('#fff3d8'), n3(p[0] * 7, p[1] * 7, p[2] * 7)), C('#3c2c20'), Math.max(dot * 0.95, ss(0.035, 0.01, q) * 0.7, ss(0.955, 0.98, h) * 0.8))
}, { nu: 130, nv: 60, m: at(0, 0.26, 0, 0.35, 0.3, 0, [1, 0.7, 1]), s: [0.35, 0.1, 0, 0], f: (x, y, z) => (y < -0.3 ? 0.82 : 1) + 0.03 * Math.cos(Math.atan2(x, z) * 5) })
function plume(s: Sculpt, L: number) {
  const bend = (t: number) => 0.14 * L * t * t
  s.tube([[0, 0, 0], [bend(0.5), L * 0.5, 0], [bend(1), L, 0]], t => 0.014 * L * (1.1 - t), () => C('#fff3de'), { nu: 6, nv: 8, s: [0.5, 0.4, 0, 0] })
  for (const q of [-1, 1]) s.surface({ nu: s.seg(10, 3), nv: s.seg(46, 8), s: [0.3, 0.6, 0.01, 0], p: (u, v) => { const t = 0.2 + 0.8 * v, w = L * (q > 0 ? 0.21 : 0.17) * Math.sin(Math.min(1, v * 1.12 + 0.05) * Math.PI * 0.93) ** 0.7 * (1 - 0.05 * Math.sin(v * 70)); return [bend(t) + q * w * u, L * (t + 0.1 * u), 0.03 * L * u * u] }, c: (u, v) => mix(mix(C('#8a5a34'), C('#ffe9c6'), ss(0.05, 0.35, 0.5 + 0.5 * Math.sin(v * 24 + u * 2))), C('#fff1d8'), Math.max(ss(0.6, 0.9, u) * 0.95, ss(0.12, 0, v))) })
}
function berries(s: Sculpt, v: number) {
  for (let i = 0; i < 15; i++) { const k = hash1(i + v * 9), a = i * 2.4, q = 0.42 * Math.sqrt((i + 0.4) / 15), h = 0.09 + k * 0.07, x = Math.sin(a) * q, z = Math.cos(a) * q; s.tube([[x * 0.7, 0, z * 0.7], [x, h, z]], 0.006, C('#6d8f3c'), { nu: 5, nv: 3 }); for (const e of [-1, 0, 1]) s.leaf({ m: at(x, h, z, 1.15, a + e * 1.25, 0), len: 0.15, w: 0.085, bend: 0.35, fold: 0.25, belly: 0.6, c: C('#2f7034'), c2: mix(C('#63a83e'), C('#c25b36'), k > 0.8 ? 0.6 : 0), s: [0.35, 0.5, 0, 0] }) }
  for (let i = 0; i < 9; i++) { const k = hash1(i + v * 5 + 40), a = i * 2.4 + 1, q = 0.12 + 0.34 * Math.sqrt((i + 0.5) / 9), h = 0.2 + k * 0.07, x = Math.sin(a) * q, z = Math.cos(a) * q; s.tube([[x * 0.5, 0, z * 0.5], [x * 0.85, h + 0.05, z * 0.85], [x, h, z]], 0.006, C('#9ab85a'), { nu: 5, nv: 5 })
    if (i % 4 === 3) { for (let j = 0; j < 5; j++) s.leaf({ m: at(x, h + 0.02, z, 1.1, j / 5 * TAU, 0), len: 0.05, w: 0.045, bend: -0.2, belly: 0.7, tip: 0.8, c: C('#ffffff'), c2: C('#ffffff'), veins: 0, nu: 3, nv: 4 }); s.ball(0.016, () => C('#f2c53a'), { nu: 8, nv: 6, m: at(x, h + 0.025, z) }); continue }
    s.ball(0.052 + k * 0.014, (u, t) => mix(mix(C('#b8141c'), C('#ff4a34'), t), C('#ffe3a0'), 0.8 * ss(0.78, 0.97, Math.sin(u * TAU * 7 + Math.round(t * 7) * 1.57) * Math.cos(t * 44))), { nu: 30, nv: 22, m: at(x, h - 0.055, z, 0, a, 0, [0.92, 1.35, 0.92]), s: [0.7, 0.5, 0.04, 0], f: (_x, y) => (y < 0.35 ? 1 - (0.35 - y) * 0.42 : 1) }); for (let j = 0; j < 5; j++) s.leaf({ m: at(x, h + 0.012, z, 1.35, j / 5 * TAU, 0), len: 0.04, w: 0.02, bend: -0.5, c: C('#4f8a35'), veins: 0, nu: 2, nv: 3 }) }
}
/** `id` is an item, or clump, nodule, split0..2 (empty, crystals, a crown), plume, bank. Answers whether it knows it, and which material. */
export function sculptDowns(s: Sculpt, id: string, v: number): THREE.Material | null {
  if (id === 'field-mushroom') { cap(s, at(-0.06, 0, 0, 0.1, 0, 0.1), 0.36, 1, 0.8); cap(s, at(0.4, 0, 0.18, 0.1, 0, -0.2), 0.2, 4, 0) }
  else if (id === 'clump') { const n = 3 + v % 2; for (let i = 0; i < n; i++) { const k = hash1(i + v * 7), t = (i / (n - 1) - 0.5) * 1.1; cap(s, at(t, 0, 0.16 * Math.sin(i * 2.6 + v), (k - 0.5) * 0.3, 0, (hash1(i + 3) - 0.5) * 0.3), 0.115 + k * 0.085, i + v * 5, k) } }
  else if (id === 'flint') s.with(at(0, 0.12, 0, 0, 0.3, 0, 1.4), () => nodule(s, 1, 1)); else if (id === 'nodule') bed(s, v)
  else if (id.startsWith('split')) for (const h of [-1, 1] as const) nodule(s, v, h, +id[5] === 1 ? 1 : 0)
  else if (id === 'shepherds-crown') crown(s); else if (id === 'lark-feather') s.with(at(0, 0.05, 0, 0, 0, -0.35), () => plume(s, 0.95))
  else if (id === 'plume') { /* leaning low in the turf, quills together: upright they look like something floating */ s.with(at(0, -0.12, 0, 0.68, 0, 0.16), () => plume(s, 1.15)); s.with(at(0.1, -0.09, 0.03, 0.95, 0, -0.5), () => plume(s, 0.7)); return plantWindMat }
  else if (id === 'bank') berries(s, v); else return null
  return plantMat
}
/** Hidden in a flint: 0 nothing but flint, 1 crystals, 2 a shepherd's crown. */
export const inFlint = (x: number, z: number, day: number) => { const k = hash1(Math.round(x * 13 + z * 7) + day * 31); return k < 0.36 ? 1 : k < 0.6 ? 2 : 0 }

export interface Lying { kind: Downs; x: number; z: number; v: number }
/** Kept free for others: the sledge runs, the sheepfold with its way in, the dew pond, the chalk giant and the foot of the walls. */
const RUNS: [number, number][][] = [[[196, 396], [182, 390], [168, 385], [142, 370], [115, 359], [91, 354]], [[106, 498], [92, 474], [67, 465]], [[316, 360], [342, 374], [371, 380], [411, 405]]]
const near = (x: number, z: number, l: readonly (readonly [number, number])[], r: number) => { for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true } return false }
export const keptFree = (x: number, z: number) => Math.hypot(x + 199, z - 462) < 14 /* the samphire bed */ || giantAt(x, z) < 1.5 || Math.hypot(x - 222, z - 420) < 9 || near(x, z, [[222, 420], [236, 420]], 4) || Math.hypot(x - 238, z - 408) < 10 || RUNS.some(l => near(x, z, l, 3.6)) || WALLS.some(l => near(x, z, l, 1.1))
/** Along every road of the Saltings on alternate sides, then out on the grass. The ground is cleared under each, so that no blade hides it. */
export function sowDowns(): Lying[] {
  const r = rng(6117), g = soil(), w = {} as ReturnType<typeof landHere>, out: Lying[] = [], L = land('saltings'); let side = 1, n = 0
  const good = (x: number, z: number) => { if (Math.max(Math.abs(x), Math.abs(z)) < 258 || isClear(x, z) || keptFree(x, z)) return false; soilAt(x, z, g); landHere(x, z, w); return w.saltings > 0.6 && g.above > 0.9 && g.slope < 0.3 && g.site < 0.4 && g.mud < 0.2 }
  const warm = (x: number, z: number) => { const f = heightAt(x, z - 1.5) - heightAt(x, z + 1.5); return f > 0.22 /* it falls to the south */ }
  const put = (kind: Downs, x: number, z: number) => {
    const v = Math.floor(r() * 3); n++; if (kind !== 'ring') { out.push({ kind, x, z, v }); clearGround(x, z, kind === 'berry' ? 0.9 : kind === 'feather' ? 1.15 : 0.75); return }
    const R = 1.7 + r() * 0.7, a0 = r() * TAU, m = 6; for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; if (!good(px, pz) && i) continue; out.push({ kind, x: px, z: pz, v: i % 3 }) } for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; clearGround(x + Math.sin(a) * R, z + Math.cos(a) * R, 0.75) }
  }
  const TURN: Downs[] = ['ring', 'flint', 'berry', 'feather', 'flint'], far = (x: number, z: number, d: number) => out.every(o => Math.hypot(o.x - x, o.z - z) > d)
  const some = (x: number, z: number) => { let k = TURN[n % TURN.length]; if (g.grass < 0.45) k = n % 2 ? 'flint' : 'feather'; else if (k === 'berry' && !warm(x, z)) k = n % 2 ? 'ring' : 'feather'; else if (k !== 'berry' && warm(x, z) && r() < 0.35) k = 'berry'; put(k, x, z) }
  for (const road of ROADS) { if (!/salt/.test(road.id)) continue; const c = curve(road.pts); let run = 20
    for (let i = 1; i < c.length; i++) { const dx = c[i][0] - c[i - 1][0], dz = c[i][1] - c[i - 1][1], l = Math.hypot(dx, dz) || 1; run += l; if (run < 30) continue
      for (let t = 0; t < 8; t++) { const q = t % 2 ? -side : side, d = 4 + r() * 3.5, x = c[i][0] - dz / l * d * q, z = c[i][1] + dx / l * d * q; if (!good(x, z) || roadDist(x, z) < 3.4 || !far(x, z, 16)) continue; some(x, z); side = -q; run = 0; break } } }
  for (let i = 0, k = 0; i < 4000 && k < 60; i++) { const x = L.x + (r() - 0.5) * 760, z = 262 + r() * (shoreZ(x) - 262); if (!good(x, z) || g.grass < 0.6 || g.road < 11 || !far(x, z, 27)) continue; some(x, z); k++ }
  return out
}
