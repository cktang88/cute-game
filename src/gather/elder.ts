/** What is worth stooping for in Elderwood, by district. Among the trunks: truffles somebody has already begun to dig up, resin that ran down and set, wild grapes over a dead stump. In the gorge: fern crooks, and malachite in the rock (seams.ts). In the fallen city: glazed tiles. Under the crowns: cones as long as you are, and a nest that came down after its owners had left it. It is dark in there, so each is pale, golden or glazed. Shapes and places only; shore.ts keeps, draws and hands out. */
import * as THREE from 'three'
import type { ItemDef } from '../core/types.ts'
import { heightAt, rng, waterAt } from '../world/layout.ts'
import { curve } from '../world/maths.ts'
import { land } from '../world/lands.ts'
import { clearGround, isClear } from '../world/flora/api.ts'
import { roadDist } from '../world/wide/ground.ts'
import { ROADS, SITES } from '../world/wide/plan.ts'
import { elderAt } from '../world/wide/districts.ts'
import { landHere, soil, soilAt } from '../world/wide/soil.ts'
import { at, C, hash1, mix, n3, palmLeaf, Sculpt, ss, TAU, type P3, type RGB } from './geo.ts'
import { gemMat, plantMat, plantWindMat } from './materials.ts'

export type Elder = 'truffle' | 'resin' | 'grapes' | 'crook' | 'tile' | 'cone' | 'nest' | 'shelf' | 'hoard' | 'foxfire'
export type District = 'trunks' | 'gorge' | 'city' | 'crowns'
export const ELDER_DEFS: [string, ItemDef['category'], string, number, number, string, string][] = [
  ['truffle', 'mushroom', 'Black truffle', 48, 2, '#3a2c26', 'Looks like a mistake. Smells like a secret. For bread, and for anybody with a pot.'],
  ['fern-crook', 'crop', 'Fern crooks', 11, 0, '#9cc84a', 'It was about to become a fern, and has not decided. Good in soup.'],
  ['malachite', 'gem', 'Malachite', 56, 2, '#1f9a6a', 'A green stone that has been drawing maps of itself. For the bench.'],
  ['city-tile', 'material', 'Glazed tile', 24, 1, '#2f8fb0', 'One of four thousand and six. The other pieces miss it. For a shelf, or for somebody who keeps records.'],
  ['cedar-cone', 'nut', 'Great cone', 13, 0, '#a8693a', 'There is a whole tree in there, folded very small. Squirrels write to each other about these.'],
  ['shelf-mushroom', 'mushroom', 'Shelf mushroom', 14, 0, '#f0922e', 'It grew where a shelf was needed. Tastes of chicken, says everybody who is not a chicken.'],
  ['foxfire', 'material', 'Foxfire', 26, 1, '#5fd6e0', 'A piece of old wood that has not noticed it is night. Bright enough to read a short word by.'],
  ['blue-eggshell', 'material', 'Blue eggshell', 18, 1, '#8fcfe0', 'Nobody is in. They left by the top. For a shelf, or a letter that has a long way to go.'],
]
/** This much on top of `v`: what is left standing once it has been picked, or nothing at all. */
export const BARE = 10, STAYS = new Set<Elder>(['truffle', 'resin', 'grapes', 'tile', 'nest', 'shelf', 'hoard', 'foxfire'])
export const ELDER: Record<Elder, { district: District; item: string; n: number; say: string; size: number; again: number; clear: number; reach: number }> = {
  truffle: { district: 'trunks', item: 'truffle', n: 1, say: 'Dig out the truffle', size: 1.3, again: 3, clear: 0.9, reach: 3.4 },
  resin: { district: 'trunks', item: 'amber', n: 1, say: 'Break off the amber', size: 1.35, again: 3, clear: 0.9, reach: 3.4 },
  grapes: { district: 'city', item: 'grape', n: 2, say: 'Pick wild grapes', size: 1.45, again: 2, clear: 0.9, reach: 3.4 },
  crook: { district: 'gorge', item: 'fern-crook', n: 2, say: 'Pick fern crooks', size: 1.5, again: 2, clear: 0.9, reach: 3.4 },
  tile: { district: 'city', item: 'city-tile', n: 1, say: 'Lift out the loose tile', size: 1.2, again: 3, clear: 1, reach: 3.4 },
  cone: { district: 'trunks', item: 'cedar-cone', n: 1, say: 'Pick up a cone', size: 1.2, again: 1, clear: 1, reach: 3.4 },
  shelf: { district: 'trunks', item: 'shelf-mushroom', n: 2, say: 'Pick shelf mushrooms', size: 1.35, again: 2, clear: 1, reach: 3.4 },
  hoard: { district: 'trunks', item: 'hazelnut', n: 3, say: 'Look into the stump', size: 1.4, again: 6, clear: 1.1, reach: 3.4 },
  foxfire: { district: 'trunks', item: 'foxfire', n: 1, say: 'Break off some foxfire', size: 1.4, again: 3, clear: 1, reach: 3.4 },
  nest: { district: 'crowns', item: 'blue-eggshell', n: 1, say: 'Take the eggshell', size: 1.25, again: 2, clear: 0.9, reach: 3.4 },
}
const EARTH = (p: P3, k: number): RGB => mix(mix(C('#432c1f'), C('#7d573b'), n3(p[0] * 6 + k, p[1] * 6, p[2] * 6)), C('#a5835f'), ss(0.62, 0.8, n3(p[0] * 17, 3 + k, p[2] * 17)) * 0.7)
/** Warty outside. */
const wart = (s: Sculpt, m: THREE.Matrix4, r: number, k: number, half = false) => s.ball(r, (_u, _v, p) => mix(C('#17110f'), C('#5d463a'), ss(0.35, 0.8, n3(p[0] / r * 4 + k, p[1] / r * 4, p[2] / r * 4))), { nu: 40, nv: 26, m, s: [0.45, 0.1, 0, 0], f: (x, y, z) => Math.min((0.88 + 0.16 * n3(x * 2 + k, y * 2, z * 2)) * (1 + 0.07 * Math.abs(Math.sin(x * 13 + k) * Math.sin(y * 13) * Math.sin(z * 13 + 1)) * 3), half && z > 0 ? 0.03 / z : 9) })
/** The cut face, dark with pale veins that wander. */
const marbled = (s: Sculpt, m: THREE.Matrix4, r: number, k: number) => s.surface({ nu: s.seg(46, 10), nv: s.seg(22, 5), close: true, m, s: [0.6, 0.2, 0.2, 0], p: (u, t) => { const a = u * TAU, q = r * t * 0.93 * (0.94 + 0.08 * Math.sin(a * 3 + k)); return [Math.sin(a) * q, Math.cos(a) * q, 0.034 * r + 0.01 * r * Math.sin(t * 9 + a)] }, c: (_u, t, p) => { const x = p[0] / r, y = p[1] / r, v = Math.abs(n3(x * 3.2 + k, y * 3.2, 1) - 0.5) + 0.4 * Math.abs(n3(x * 7 + k, y * 7, 5) - 0.5); return mix(mix(C('#f7ead2'), C('#4c3428'), ss(0.05, 0.17, v)), C('#1b1412'), ss(0.92, 1, t)) } })
function truffles(s: Sculpt, v: number) {
  // a scrape in the ground, thrown out to one side by somebody with a good nose, and two of them showing
  s.surface({ nu: s.seg(44, 10), nv: s.seg(16, 5), close: true, s: [0.05, 0, 0, 0], p: (u, t) => { const a = u * TAU, r = 0.62 * t * (1 + 0.12 * Math.sin(a * 3 + v)), rim = Math.exp(-(((t - 0.7) / 0.16) ** 2)), side = 0.5 + 0.5 * Math.cos(a), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, 0.015 + rim * (0.015 + 0.07 * side) * (0.4 + 1.2 * n3(x * 9, v, z * 9)) - 0.07 * ss(0.84, 1, t) + 0.035 * n3(x * 22, v, z * 22), z] }, c: (_u, _t, p) => EARTH(p, v) })
  for (let i = 0; i < 26; i++) { const k = hash1(i + v * 7), a = (hash1(i + 70 + v) - 0.5) * 3.4, r = 0.4 + hash1(i + 30) * 0.42; s.ball(0.025 + k * 0.035, (_u, _v, p) => EARTH(p, i), { nu: 9, nv: 6, m: at(Math.sin(a) * r, 0.03, Math.cos(a) * r), s: [0.05, 0, 0, 0], f: (x, y, z) => 0.8 + 0.4 * n3(x * 2 + i, y * 2, z * 2) }) }
  if (v < BARE) wart(s, at(-0.18, 0.15, -0.06, 0, v, 0), 0.2, v); else return; wart(s, at(0.02, 0.1, -0.26, 0, v + 2, 0), 0.12, v + 9); for (const [m, r, k] of [[at(0.17, 0.12, 0.04, -1.2, 0.3, 0), 0.22, v + 4], [at(-0.06, 0.09, 0.27, -1.0, -0.2, 0), 0.14, v + 6]] as const) { wart(s, m, r, k, true); marbled(s, m, r, k) }
}
/** Drops that ran, met and set. Clear gold with a darker heart. */
const drop = (s: Sculpt, x: number, y: number, z: number, r: number, l: number, k: number) => s.ball(r, (_u, h, p) => mix(mix(C('#7a2c04'), C('#f09a1c'), h * 0.6 + 0.25), C('#fff0b0'), ss(0.62, 0.9, n3(p[0] / r * 2 + k, p[1] / r * 2, p[2] / r * 2)) * 0.6), { nu: 26, nv: 20, m: at(x, y, z, 0, k, 0, [1, l, 1]), s: [1, 0.75, 0.25, 0], f: (a, b, c) => (b < 0 ? 1 : 1 - 0.42 * b) * (0.94 + 0.12 * n3(a * 2 + k, b * 2, c * 2)) })
function slab(s: Sculpt, v: number) {
  // a slab of red bark as it came off the trunk, leaning on its own splinters, and the gold that pushed it off
  const w = 0.36, h = 0.72, m = at(0, -0.05, -0.05, -0.32, 0, (v - 1) * 0.1); s.with(m, () => {
    const face = (u: number, t: number, q: number): P3 => { const a = (u * 2 - 1) * 1.15, r = w * (1 - 0.25 * t * t) * (1 + 0.06 * Math.sin(t * 9 + v)); const top = h * t * (1 - 0.09 * (0.5 + 0.5 * Math.sin(u * 13 + v * 2)) * ss(0.6, 1, t)); return [Math.sin(a) * r, top, (Math.cos(a) - 0.6) * r + q * 0.05 + (q > 0 ? 0.03 * Math.abs(Math.sin(u * 22 + 2.4 * n3(u * 4, t * 3, v))) : 0)] }
    for (const q of [1, -1]) s.surface({ nu: s.seg(48, 9), nv: s.seg(22, 5), s: [0.03, 0, 0, 0], p: (u, t) => face(q > 0 ? u : 1 - u, t, q), c: (u, t) => q < 0 ? mix(C('#a87248'), C('#6d4229'), n3(u * 5, t * 30, v)) : mix(mix(C('#5a3c2a'), C('#a87650'), Math.abs(Math.sin(u * 22 + 2.4 * n3(u * 4, t * 3, v)))), C('#5f8a35'), ss(0.52, 0.75, n3(u * 5 + v, t * 6, 2)) * 0.8) })
  })
}
/** The gold on it, in the material of gems. */
function gold(s: Sculpt, v: number) {
  const m = at(0, -0.05, -0.05, -0.32, 0, (v - 1) * 0.1); s.with(m, () => {
    for (let i = 0; i < (v < BARE ? 7 : 2); i++) { const k = hash1(i + v * 5), x = (k - 0.5) * 0.4, y = 0.16 + 0.42 * hash1(i + 20 + v), r = 0.055 + 0.055 * hash1(i + 9); drop(s, x, y, 0.17 - x * x * 0.9, r, 1.5 + k, i + v); if (i % 2) s.tube([[x, y, 0.17 - x * x * 0.9], [x * 1.02, y + 0.12, 0.155 - x * x], [x, y + 0.24, 0.12 - x * x]], t => r * 0.42 * (1 - t * 0.8), C('#e88f1c'), { nu: 8, nv: 6, s: [1, 0.75, 0.2, 0] }) }
  }); if (v < BARE) drop(s, 0.12, 0.06, 0.3, 0.12, 0.72, v + 3); drop(s, -0.12, 0.04, 0.36, 0.075, 0.7, v + 8)
}
function bunch(s: Sculpt, m: THREE.Matrix4, k: number, n = 26) { s.with(m, () => { for (let i = 0; i < n; i++) { const y = i / n, a = i * 2.4 + k, r = 0.1 * Math.sqrt(1 - y) * (0.5 + 0.5 * ss(0, 0.2, y)) + 0.01, q = hash1(i + k * 9); s.ball(0.036 + 0.006 * q, (_u, h) => mix(mix(C('#4a2360'), C('#9a4aa0'), q), C('#d5c4ec'), ss(0.45, 1, h) * 0.55), { nu: 11, nv: 8, m: at(Math.sin(a) * r, -0.03 - y * 0.27, Math.cos(a) * r), s: [0.55, 0.5, 0.16, 0] }) } s.tube([[0, 0.07, 0], [0, -0.1, 0]], 0.007, C('#7a8a3c'), { nu: 5, nv: 2 }) }) }
function grapes(s: Sculpt, v: number) {
  // a drum of one of the Makers' columns; the vine has had it for years
  s.lathe([[0.27, -0.05], [0.26, 0.07], [0.215, 0.1], [0.205, 0.36], [0.2, 0.6], [0.17, 0.64], [0, 0.62]], (u, t, p) => mix(mix(C('#a89f8c'), C('#ece4d0'), n3(p[0] * 9, p[1] * 7 + t, p[2] * 9) * (0.55 + 0.45 * Math.abs(Math.sin(u * TAU * 7)))), C('#6d9a3c'), ss(0.45, 0.75, n3(p[0] * 6 + v, p[1] * 5, p[2] * 6)) * 0.7), { nu: 84, nv: 16, s: [0.15, 0, 0, 0], bump: a => 1 - 0.07 * (1 - Math.abs(Math.sin(a * 7))) ** 2 + 0.03 * Math.sin(a * 2 + v) })
  const P = (t: number, o: number): P3 => { const a = t * TAU * 1.35 + o; return [Math.sin(a) * (0.23 - t * 0.02), 0.05 + t * 0.62, Math.cos(a) * (0.23 - t * 0.02)] }; for (const o of [0, 2.6]) s.tube(Array.from({ length: 9 }, (_, i) => P(i / 8, o + v)), t => 0.026 * (1 - t * 0.6), (u, t) => mix(C('#5d3f2b'), C('#8f6a48'), Math.abs(Math.sin(u * 14 + t * 20))), { nu: 7, nv: 30 })
  for (let i = 0; i < 13; i++) { const k = hash1(i + v * 11), a = i * 2.4 + v, y = 0.2 + 0.52 * ((i + 0.5) / 13), autumn = hash1(i + 50) > 0.72; palmLeaf(s, at(Math.sin(a) * 0.24, y, Math.cos(a) * 0.24, 1.15 + k * 0.6, a, (k - 0.5) * 0.7), 0.15 + k * 0.05, { seed: i, c: C(autumn ? '#a8452a' : '#3f7a34'), mid: C(autumn ? '#d8843a' : '#7fb548'), tip: C(autumn ? '#f0b04c' : '#bcd968') }) }
  if (v < BARE) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5 + v, k = hash1(i + v); bunch(s, at(Math.sin(a) * 0.29, 0.47 + k * 0.14, Math.cos(a) * 0.29, 0, a, 0, 1.12), i + v, s.d > 0.3 ? 26 : 12) }
}
/** One fern that has not unrolled: a stem in brown scales and a tight spiral of small leaves. */
function crook(s: Sculpt, m: THREE.Matrix4, h: number, k: number) {
  const pts: P3[] = [[0, 0, 0], [0.01, h * 0.3, -0.02], [0, h * 0.62, -0.02]], R = 0.115 + 0.03 * hash1(k), turns = 1.9; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * turns, r = R * (1 - 0.86 * t); pts.push([0.012 * Math.sin(t * 6), h * 0.8 + Math.sin(a) * r, R - Math.cos(a) * r - 0.02]) }
  s.with(m, () => { s.tube(pts, t => 0.032 * (1.12 - t * 0.72), (_u, t) => mix(mix(C('#7fae38'), C('#d7f07c'), ss(0.35, 1, t)), C('#a9723f'), 0.55 * ss(0.4, 0.05, t)), { nu: 9, nv: s.d > 0.3 ? 70 : 30, s: [0.35, 0.8, 0.22, 0] })
    // the leaves, folded in along both sides
    if (s.d > 0.2) for (let i = 5; i < pts.length - 2; i++) for (const q of [-1, 1]) { const p = pts[i], n = pts[i + 1], l = 0.05 * (1.15 - i / pts.length); s.leaf({ m: at(p[0] + q * 0.024, p[1], p[2], Math.atan2(n[2] - p[2], n[1] - p[1]) + 0.25, 0, -q * 0.7), len: l, w: l * 0.42, bend: 1.4, c: C('#6fa232'), c2: C('#c8ea6e'), veins: 0, nu: 2, nv: 4, s: [0.3, 0.8, 0.26, 0] }) }
    if (s.d > 0.3) for (let i = 0; i < 16; i++) { const y = hash1(i + k) * h * 0.55, a = i * 2.4; s.leaf({ m: at(Math.sin(a) * 0.03, y, Math.cos(a) * 0.03 - 0.015, 0.5, a, 0), len: 0.045, w: 0.012, bend: 0.4, c: C('#8a5a30'), c2: C('#c9955a'), veins: 0, nu: 2, nv: 3 }) } })
}
function crooks(s: Sculpt, v: number) { const n = 6 + v; for (let i = 0; i < n; i++) { const k = hash1(i + v * 13), a = i * 2.4 + v, r = 0.05 + 0.2 * Math.sqrt(i / n); crook(s, at(Math.sin(a) * r, -0.02, Math.cos(a) * r, 0.1 + k * 0.16, a, 0), 0.34 + k * 0.34, i + v * 3) }
  s.ball(0.2, (_u, _h, p) => mix(C('#4b2f1e'), C('#9a6a3e'), n3(p[0] * 30, p[1] * 30, p[2] * 30)), { nu: 22, nv: 12, m: at(0, 0, 0, 0, 0, 0, [1.2, 0.55, 1.2]), s: [0.1, 0, 0, 0], f: (x, y, z) => 0.8 + 0.4 * n3(x * 7, y * 7, z * 7) }) }
const GLAZE = ['#1f7f9f', '#2aa39a', '#f0e6cc', '#1d4f8c', '#d9a23c'].map(C)
/** A square tile with a gold leaf in a ring on it. */
function tile(s: Sculpt, m: THREE.Matrix4, w: number, ground: RGB) { s.with(m, () => { const pr = (x: number, z: number) => { const r = Math.hypot(x, z) * 2, a = Math.atan2(x, z); const ringed = ss(0.05, 0.02, Math.abs(r - 0.78)), leaf = ss(0.02, -0.03, Math.abs(x * 2) - 0.24 * Math.sin(Math.min(1, Math.max(0, z + 0.32) / 0.62) * Math.PI)), rib = ss(0.02, 0.008, Math.abs(x)) * (Math.abs(z) < 0.3 ? 1 : 0), dot = r > 1.02 ? ss(0.1, 0.06, Math.abs(a / TAU * 4 % 1 - (a > 0 ? 0.5 : -0.5)) + Math.abs(r - 1.2)) : 0; return { g: Math.max(ringed, leaf - rib, dot) } }
  const top = 0.13 * w; s.surface({ nu: s.seg(64, 6), nv: s.seg(64, 6), s: [1, 0.15, 0.1, 0.05], p: (u, v) => { const x = u - 0.5, z = 0.5 - v, e = Math.max(Math.abs(x), Math.abs(z)); return [x * w, top - 0.05 * w * ss(0.44, 0.5, e) + 0.008 * w * pr(x, z).g, z * w] }, c: (u, v) => { const x = u - 0.5, z = 0.5 - v; return mix(mix(ground, mix(ground, C('#ffffff'), 0.35), n3(x * 5 + w, z * 5, 1)), C('#f4c65a'), pr(x, z).g) } })
  for (let i = 0; i < 4; i++) s.surface({ nu: 1, nv: 1, m: at(0, 0, 0, 0, i * Math.PI / 2, 0), s: [0.1, 0, 0, 0], p: (u, v) => [(u - 0.5) * w, v * top * 0.64, w * 0.5], c: C('#c98d64') }) }) }
function mosaic(s: Sculpt, v: number) {
  // a corner of some floor, heaved up by a root and set down crooked; one tile has come loose
  s.with(at(0, 0.02, 0, 0.14, v * 0.4, 0.1), () => { s.surface({ nu: s.seg(30, 8), nv: s.seg(12, 4), close: true, s: [0.1, 0, 0, 0], p: (u, t) => { const a = u * TAU, r = 0.58 * t * (1 + 0.16 * Math.sin(a * 4 + v) + 0.07 * Math.sin(a * 9)); return [Math.sin(a) * r, 0.045 - 0.13 * ss(0.84, 1, t), Math.cos(a) * r] }, c: (_u, _t, p) => mix(mix(C('#a79a84'), C('#e2d8c2'), n3(p[0] * 8, v, p[2] * 8)), C('#66923a'), ss(0.55, 0.75, n3(p[0] * 5 + v, 1, p[2] * 5)) * 0.8) })
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = i * 0.185, z = j * 0.185, k = hash1(i * 7 + j * 3 + v * 19 + 40); if (Math.hypot(x, z) > 0.46 || k < 0.14 || !i && !j) continue; tile(s, at(x, 0.045, z, (k - 0.5) * 0.05, 0, (k - 0.5) * 0.06), 0.172, GLAZE[(i + j * 2 + 20 + v) % 5]) } })
  if (v < BARE) tile(s, at(0.03, 0.17, 0.05, -0.8, 0.35 + v, 0.12), 0.36, GLAZE[v % 2])
}
function cone(s: Sculpt, m: THREE.Matrix4, L: number, k: number) { s.with(m, () => { const w = (t: number) => L * 0.27 * Math.sin(Math.min(1, t * 0.86 + 0.13) * Math.PI) ** 0.75; s.lathe([[0, 0], [w(0.2) * 0.6, L * 0.2], [w(0.5) * 0.65, L * 0.5], [w(0.8) * 0.6, L * 0.8], [0, L * 0.97]], C('#4d2b1a'), { nu: 14, nv: 10, s: [0.1, 0, 0, 0] })
  const N = s.d > 0.3 ? 64 : 30; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = i * 2.39996 + k, big = N < 40 ? 1.45 : 1, r = w(t) * 0.55; s.leaf({ m: at(Math.sin(a) * r, L * t * 0.93, Math.cos(a) * r, 1.05 - t * 0.75, a, 0), len: w(t) * 0.85 * big + 0.02, w: w(t) * 0.42 * big + 0.012, bend: -0.55, belly: 1.25, tip: 0.7, c: C('#6b3a20'), c2: mix(C('#d79a5c'), C('#f0c98e'), hash1(i)), veins: 0, nu: 4, nv: 5, cup: 0.35, s: [0.3, 0.1, 0, 0] }) } }) }
function cones(s: Sculpt, v: number) { cone(s, at(-0.3, 0.13, 0, Math.PI / 2 - 0.12, 0.5 + v * 0.3, 0), 0.78, v); cone(s, at(0.3, -0.05, 0.18, 0.18, v, -0.24), 0.56, v + 3); if (v) cone(s, at(0.1, 0.1, -0.36, Math.PI / 2 - 0.1, 2.2, 0), 0.46, v + 6)
  for (let i = 0; i < 9; i++) { const k = hash1(i + v), a = i * 2.4, r = 0.3 + k * 0.34; s.leaf({ m: at(Math.sin(a) * r, 0.02, Math.cos(a) * r, 1.45, a * 2, 0), len: 0.1, w: 0.035, bend: 0.3, c: C('#a8693a'), c2: C('#e8bd84'), veins: 0, nu: 2, nv: 3 }) } }
/** One shelf: a half round, wavy at the lip, orange with a sulphur edge, pale below. */
const bracket = (s: Sculpt, m: THREE.Matrix4, r: number, k: number) => { for (const q of [1, -1]) s.surface({ nu: s.seg(40, 9), nv: s.seg(12, 4), m, s: [0.35, 0.5, 0.18, 0], p: (U, t) => { const u = q > 0 ? U : 1 - U, a = (u - 0.5) * 3.3, w = ss(0.2, 1, t), R = r * t * (1 + (0.09 * Math.sin(a * 5 + k) + 0.05 * Math.sin(a * 11 + k * 2)) * w), th = r * 0.17 * Math.sqrt(Math.max(0, 1 - t * t)); return [Math.sin(a) * R * 1.15, r * (0.12 * t * t + 0.09 * Math.sin(a * 5 + k + 1) * w) + q * th, Math.cos(a) * R] }, c: (u, t) => { const z = 0.5 + 0.5 * Math.sin(t * 17 + n3(u * 6, t * 2, k) * 3); return q > 0 ? mix(mix(mix(C('#d9601c'), C('#f59a34'), z * 0.6 + 0.2), C('#ffb95a'), ss(0.3, 0.75, t) * 0.5), C('#ffe67a'), ss(0.74, 0.95, t)) : mix(C('#ffe9a0'), C('#f3c25e'), z * 0.5) } }) }
function shelves(s: Sculpt, v: number) {
  // a dead stem snapped off at breast height, and them going up it like stairs
  const w = v % BARE, lean = (y: number): P3 => [0.09 * y * Math.sin(w * 2), y, -0.12 * y], R = (y: number) => 0.19 - 0.06 * y + 0.1 * Math.exp(-y * 9); s.surface({ nu: s.seg(44, 10), nv: s.seg(24, 6), close: true, s: [0.12, 0, 0, 0], p: (u, t) => { const a = u * TAU, y = -0.06 + t * (0.98 + 0.13 * Math.sin(a + w) + 0.07 * Math.sin(a * 5 + w) + 0.05 * Math.sin(a * 9)), c = lean(y), r = R(y) * (1 + 0.06 * Math.sin(a * 7 + 3 * n3(1, y * 4, w))) * (t > 0.99 ? 0.8 : 1); return [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r] }, c: (u, t, p) => mix(mix(mix(C('#3b241a'), C('#96603f'), Math.abs(Math.sin(u * 44 + 3 * n3(t * 5, u * 4, w)))), C('#6d9a3c'), ss(0.45, 0.65, n3(p[0] * 5, p[1] * 3 + w, p[2] * 5)) * ss(0.2, -0.5, p[2] * 5) * 0.9), C('#d8aa72'), ss(0.95, 1, t)) })
  s.ball(0.12, C('#7a4c2c'), { nu: 14, nv: 8, m: at(...lean(0.82), 0, 0, 0, [1, 0.5, 1]), s: [0.1, 0, 0, 0] })
  for (let i = 0; i < 7; i++) { const k = hash1(i + w * 13), y = 0.14 + i * 0.105, a = (i % 2 ? 0.75 : -0.6) + (k - 0.5) * 0.7, c = lean(y), r = R(y) * 0.72, big = v >= BARE ? 0.05 : (0.3 - i * 0.022) * (0.85 + 0.3 * k); if (v < BARE || i % 2) bracket(s, at(c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r, -0.1, a, (k - 0.5) * 0.24), big, i + w) }
}
/** Rotten wood with small blue caps crowding out of every crack. They have their own light (halo.ts, at night). */
function foxfire(s: Sculpt, v: number, bit = false) {
  const w = v % BARE, L = bit ? 0.34 : 0.62, r0 = bit ? 0.13 : 0.2, mid = (t: number): P3 => [(t * 2 - 1) * L, 0.12 + 0.05 * Math.sin(t * 5 + w), 0.06 * Math.sin(t * 7 + w)]
  s.tube(Array.from({ length: 9 }, (_, i) => mid(i / 8)), t => r0 * (1 - 0.25 * t) * (1 + 0.08 * Math.sin(t * 19 + w)) * Math.min(1, (1.012 - t) * 45, (t + 0.012) * 45), (u, t) => mix(mix(C('#2a2430'), C('#7a6a66'), Math.abs(Math.sin(u * 26 + 4 * n3(t * 8, u * 4, w)))), C('#2f9fae'), ss(0.55, 0.8, n3(t * 9, u * 5, w + 3)) * 0.8), { nu: 26, nv: 34, s: [0.15, 0, 0, 0] })
  const n = v >= BARE ? 4 : bit ? 11 : 26; for (let i = 0; i < n; i++) { const k = hash1(i + w * 11), t = 0.08 + 0.84 * hash1(i + 60 + w), a = (hash1(i + 90) - 0.42) * 2.3, c = mid(t), R = r0 * 0.88, h = 0.06 + 0.12 * k, q = (v >= BARE ? 0.025 : 0.05 + 0.045 * hash1(i + 31)) * (bit ? 0.8 : 1), dir: P3 = [0.25 * (k - 0.5), 0.75 + 0.25 * Math.cos(a), Math.sin(a) * 0.7], b: P3 = [c[0], c[1] + Math.cos(a) * R, c[2] + Math.sin(a) * R], e: P3 = [b[0] + dir[0] * h, b[1] + dir[1] * h, b[2] + dir[2] * h]
    s.tube([b, [b[0] + dir[0] * h * 0.4, b[1] + dir[1] * h * 0.6, b[2] + dir[2] * h * 0.75], e], 0.009, C('#c9f4f2'), { nu: 6, nv: 4, s: [0.3, 0.8, 0.5, 0] })
    s.lathe([[0, -q * 0.02], [q * 0.6, -q * 0.1], [q * 1.12, -q * 0.3], [q * 1.16, -q * 0.22], [q * 0.86, q * 0.1], [q * 0.36, q * 0.3], [q * 0.1, q * 0.44], [0, q * 0.46]], (_u, h2) => h2 < 0.3 ? C('#d2fbf4') : mix(mix(C('#1f8fc0'), C('#58dce6'), k), C('#dcfffb'), ss(0.7, 1, h2)), { nu: 16, nv: 14, m: at(e[0], e[1], e[2], Math.sin(a) * 0.5, 0, -(k - 0.5) * 0.5), s: [0.5, 0.8, 0.75, 0] }) }
}
/** A hollow stump, moss on its shoulders, filled to the brim by somebody who then forgot where it was. */
function hoard(s: Sculpt, v: number) {
  const w = v % BARE, edge = (a: number) => 0.52 + 0.1 * Math.sin(a + w) + 0.05 * Math.sin(a * 4 + w) + 0.03 * Math.sin(a * 9) - 0.2 * ss(0.75, 1, Math.cos(a)), R = (y: number, a: number) => (0.36 + 0.17 * Math.exp(-y * 7) * (1 + 0.35 * Math.sin(a * 5 + w))) * (1 + 0.035 * Math.sin(a * 13 + 2 * n3(1, y * 4, w)))
  for (const q of [1, -1]) s.surface({ nu: s.seg(60, 12), nv: s.seg(18, 5), close: true, s: [0.08, 0, 0, 0], p: (U, t) => { const a = (q > 0 ? U : 1 - U) * TAU, y = -0.06 + t * (edge(a) + 0.06), r = R(y, a) - (q > 0 ? 0 : 0.07) - 0.03 * ss(0.92, 1, t) * q; return [Math.sin(a) * r, y, Math.cos(a) * r] }, c: (u, t, p) => q < 0 ? mix(C('#3a2618'), C('#b98a58'), t * t) : mix(mix(C('#5a3c2a'), C('#a87650'), Math.abs(Math.sin(u * 60 + 3 * n3(t * 4, u * 5, w)))), C('#6d9a3c'), ss(0.4, 0.62, n3(p[0] * 5 + w, p[1] * 4, p[2] * 5)) * ss(0.2, 0.9, t) * 0.95) })
  const n = v < BARE ? 34 : 4, y0 = v < BARE ? 0.26 : 0.03; s.ball(0.3, (_u, _h, p) => mix(C('#4a3020'), C('#8a5c38'), n3(p[0] * 14, p[1] * 14, p[2] * 14)), { nu: 20, nv: 10, m: at(0, y0 - 0.04, 0, 0, 0, 0, [1, v < BARE ? 0.4 : 0.15, 1]), s: [0.05, 0, 0, 0] })
  for (let i = 0; i < n; i++) { const k = hash1(i + w * 7), a = i * 2.4 + w, r = 0.27 * Math.sqrt((i + 0.4) / n), y = y0 + (v < BARE ? 0.13 * (1 - (r / 0.27) ** 2) : 0.02) + 0.02; s.ball(0.052 + 0.012 * k, (_u, h) => mix(mix(C('#8a4a1e'), C('#d99a52'), k), C('#f0dcb0'), ss(0.18, 0.08, h)), { nu: 14, nv: 10, m: at(Math.sin(a) * r, y, Math.cos(a) * r, k * 2, k * 6, 0, [1, 1.15, 1]), s: [0.75, 0.1, 0.05, 0] }) }
  if (v >= BARE) return; cone(s, at(-0.12, y0 + 0.1, 0.06, 0.8, 1 + w, 0.5), 0.3, w); shell(s, at(0.14, y0 + 0.1, 0.05, 0.5, w, 0.3), 0.075, w, 0.6); shell(s, at(0.02, y0 + 0.13, -0.13, -0.4, w + 2, 0.4), 0.07, w + 3, 0.55)
}
/** An eggshell with a broken edge; the inside is whiter than the outside. */
const shell = (s: Sculpt, m: THREE.Matrix4, r: number, k: number, cut: number) => { for (const q of [1, -1]) s.surface({ nu: s.seg(40, 9), nv: s.seg(18, 5), close: true, m, s: [0.6, 0.6, 0.22, 0.03], p: (U, t) => { const u = q > 0 ? U : 1 - U, a = u * TAU, e = cut * (1 + 0.16 * Math.sin(a + k) + 0.2 * (n3(Math.sin(a) * 2.6 + k * 3, Math.cos(a) * 2.6, 2) - 0.5) + 0.12 * (n3(Math.sin(a) * 7 + k, Math.cos(a) * 7, 9) - 0.5)), b = t * e * Math.PI, R = r * (q > 0 ? 1 : 0.95); return [Math.sin(b) * Math.sin(a) * R * 0.8, R - Math.cos(b) * R * (b > 1.57 ? 1.25 : 1) + (q > 0 ? 0 : 0.03 * r), Math.sin(b) * Math.cos(a) * R * 0.8] }, c: (_u, _t, p) => q < 0 ? C('#fbf8ee') : mix(mix(C('#6fc0d8'), C('#b8e8ee'), n3(p[0] / r * 2 + k, p[1] / r * 2, p[2] / r * 2)), C('#5a4636'), ss(0.72, 0.8, n3(p[0] / r * 9 + k, p[1] / r * 9, p[2] / r * 9)) * 0.75) }) }
function nest(s: Sculpt, v: number) {
  s.surface({ nu: s.seg(30, 9), nv: s.seg(14, 5), close: true, s: [0.1, 0, 0, 0], p: (u, t) => { const a = u * TAU, r = 0.44 * t; return [Math.sin(a) * r, 0.05 + 0.2 * Math.exp(-(((t - 0.74) / 0.2) ** 2)) - 0.16 * ss(0.85, 1, t), Math.cos(a) * r] }, c: (_u, t, p) => mix(C('#6b5236'), C('#c9ab74'), ss(0.6, 0.1, t) * 0.8 + 0.2 * n3(p[0] * 20, 1, p[2] * 20)) })
  const N = s.d > 0.3 ? 110 : s.d > 0.15 ? 44 : 20; for (let i = 0; i < N; i++) { const k = hash1(i + v * 3), a = i * 2.4, b = a + 0.7 + k * 0.7, h = 0.05 + 0.23 * hash1(i + 200), r = 0.33 + 0.1 * Math.sin((h - 0.02) * 11), q = 0.004 + 0.007 * hash1(i + 90), big = N < 60 ? 1.8 : 1, e = 0.03 * (hash1(i + 400) - 0.3); s.tube([[Math.sin(a) * r, h, Math.cos(a) * r], [Math.sin((a + b) / 2) * (r + 0.035), h + 0.025, Math.cos((a + b) / 2) * (r + 0.035)], [Math.sin(b) * (r + e), h + 0.03 * k, Math.cos(b) * (r + e)]], t => q * big * (1.2 - t * 0.5), mix(C(k > 0.6 ? '#8f8272' : '#6a4a30'), C('#d8bf90'), hash1(i + 9) * 0.6), { nu: 5, nv: 4, s: [0.15, 0, 0, 0] }) }
  for (let i = 0; i < 16; i++) { const k = hash1(i + v + 600), a = i * 2.4, h = 0.08 + 0.18 * hash1(i + 620); s.tube([[Math.sin(a) * 0.3, h, Math.cos(a) * 0.3], [Math.sin(a + 0.25) * 0.42, h + 0.04, Math.cos(a + 0.25) * 0.42], [Math.sin(a + 0.4 + k * 0.3) * (0.5 + k * 0.12), h + (k - 0.35) * 0.16, Math.cos(a + 0.4 + k * 0.3) * (0.5 + k * 0.12)]], t => 0.011 * (1.2 - t * 0.7), mix(C('#6a4a30'), C('#b9a98c'), k), { nu: 5, nv: 4, s: [0.15, 0, 0, 0] }) }
  if (v >= BARE) return; shell(s, at(-0.08, 0.1, 0.02, 0.25, v, 0.35), 0.18, v, 0.6); shell(s, at(0.14, 0.1, -0.06, -0.5, v + 2, -0.4), 0.16, v + 3, 0.5); shell(s, at(0.42, 0.0, 0.3, 0.6, v, 0.5), 0.16, v + 6, 0.55)
}
/** `id` is an item, or one of the kinds as it lies in the wood. Answers whether it knows it, and which material. */
export function sculptElder(s: Sculpt, id: string, v: number): THREE.Material | null {
  switch (id) {
    case 'truffle': wart(s, at(-0.2, 0.3, -0.12, 0, 1, 0), 0.32, 2); s.with(at(0.24, 0.3, 0.14, -0.2, 0.35, 0), () => { wart(s, at(), 0.3, 6, true); marbled(s, at(), 0.3, 3) }); return plantMat
    case 'fern-crook': for (let i = 0; i < 3; i++) crook(s, at((i - 1) * 0.16, 0, (i % 2) * 0.08, 0, 0.9 + i * 0.4, (1 - i) * 0.16), 0.5 + (i % 2) * 0.16, i * 3); return plantMat
    case 'malachite': for (const [x, y, z, r, k] of [[-0.14, 0.3, 0, 0.38, 2], [0.3, 0.22, 0.12, 0.27, 6], [0.06, 0.15, -0.32, 0.2, 9]]) s.ball(r, (_u, _h, p) => { const e = Math.hypot(p[0] / r - 0.5, p[1] / r - 0.6, p[2] / r - 0.7) * 11 + n3(p[0] * 5, p[1] * 5, p[2] * 5) * 2.4; return mix(mix(C('#04563c'), C('#2fc488'), 0.5 + 0.5 * Math.sin(e)), C('#b8f5d2'), ss(0.93, 1, Math.sin(e * 2.1 + 1)) * 0.6) }, { nu: 48, nv: 34, m: at(x, y, z, k, k * 2, 0, [1.08, 0.86, 0.96]), s: [1, 0.2, 0.15, 0], f: (a, b, c) => 0.86 + 0.13 * Math.abs(Math.sin(a * 2.6 + k)) + 0.13 * Math.abs(Math.sin(b * 3 + c * 2 + k)) }); return gemMat
    case 'city-tile': tile(s, at(0, 0.45, 0, 1.15, 0.3, 0), 0.9, GLAZE[0]); return plantMat
    case 'cedar-cone': cone(s, at(0, 0, 0, 0.12, 0, 0.22), 1, 1); return plantMat
    case 'blue-eggshell': shell(s, at(0, 0, 0, 0.35, 0.4, 0.3), 0.42, 1, 0.62); return plantMat
    case 'at-truffle': truffles(s, v); return plantMat
    case 'at-resin': slab(s, v); return plantMat
    case 'gold-resin': gold(s, v); return gemMat
    case 'at-grapes': grapes(s, v); return plantMat
    case 'at-crook': crooks(s, v); return plantWindMat
    case 'at-tile': mosaic(s, v); return plantMat
    case 'at-cone': cones(s, v); return plantMat
    case 'at-foxfire': foxfire(s, v); return plantMat
    case 'foxfire': s.with(at(0, 0.05, 0, 0, 0.5, 0.25), () => foxfire(s, 1, true)); return plantMat
    case 'at-hoard': hoard(s, v); return plantMat
    case 'at-shelf': shelves(s, v); return plantMat
    case 'shelf-mushroom': for (const [y, r, k] of [[0.12, 0.5, 1], [0.34, 0.4, 5], [0.52, 0.27, 8]]) bracket(s, at(0, y, -0.3, -0.12, (k - 4) * 0.06, 0), r, k); return plantMat
    case 'at-nest': nest(s, v); return plantMat
  }
  return null
}
/** The district that has most of a point. */
export const districtAt = (x: number, z: number) => { const e = elderAt(x, z); let b: District = 'trunks'; for (const k of ['gorge', 'city', 'crowns'] as const) if (e[k] > e[b]) b = k; return b }
/** What lies along the roads. Each district keeps to its own, so that one knows by the finds where one is. */
const TURN: Record<District, Elder[]> = { trunks: ['cone', 'shelf', 'cone', 'shelf', 'resin', 'shelf', 'cone', 'shelf'], gorge: ['crook'], city: ['tile', 'grapes'], crowns: ['nest', 'nest', 'cone'] }
/** The dark hill in the east, where no road goes: it has something nobody else has. */
const HILL: Elder[] = ['foxfire', 'cone', 'foxfire', 'hoard', 'foxfire', 'shelf', 'foxfire', 'truffle'], onHill = (x: number, z: number) => x > -345 && z < -78 && z > -330
/** What only those find who leave them. */
const DEEP: Record<District, Elder[]> = { trunks: ['truffle', 'cone', 'resin', 'shelf', 'cone', 'shelf', 'cone', 'truffle', 'shelf', 'cone', 'hoard', 'shelf', 'resin', 'cone', 'shelf'], gorge: ['truffle', 'crook', 'shelf', 'crook', 'resin', 'crook', 'cone', 'crook', 'hoard'], city: ['tile', 'grapes'], crowns: ['nest', 'resin', 'nest', 'hoard'] }
export interface LyingElder { kind: Elder; x: number; z: number; v: number; /** its good side looks at the road */ yaw: number; /** away from the roads */ deep: boolean }
/** Along every road of Elderwood on alternate sides, at most 30 m apart, then some for those who leave them. */
export function sowElder(): LyingElder[] {
  const r = rng(8231), g = soil(), w = {} as ReturnType<typeof landHere>, out: LyingElder[] = [], L = land('elderwood'), n = { trunks: 0, gorge: 0, city: 0, crowns: 0 }, m = { ...n }; let hill = 0, side = 1
  const homes = SITES.filter(q => q.id.startsWith('elder')), good = (x: number, z: number, steep = 0.34, ride = false) => { if (homes.some(q => Math.hypot(q.x - x, q.z - z) < 9.5) || Math.max(Math.abs(x), Math.abs(z)) < 258 || !ride && isClear(x, z) || waterAt(x, z) > heightAt(x, z) - 0.2) return false; soilAt(x, z, g); landHere(x, z, w); return w.elderwood > 0.55 && g.slope < steep && g.site < 0.5 && g.mud < 0.2 && g.sand + g.shingle < 0.15 }
  const far = (x: number, z: number, d: number) => out.every(o => Math.hypot(o.x - x, o.z - z) > d), put = (x: number, z: number, yaw?: number) => { const d = districtAt(x, z), deep = yaw === undefined, l = (deep ? DEEP : TURN)[d], c = deep ? m : n, kind = deep && d === 'trunks' && onHill(x, z) ? HILL[hill++ % HILL.length] : l[c[d]++ % l.length]; out.push({ kind, x, z, v: Math.floor(r() * 3), yaw: yaw ?? r() * TAU, deep }); clearGround(x, z, ELDER[kind].clear) }
  for (const road of ROADS) { if (!/elder/.test(road.id)) continue; const c = curve(road.pts); let run = 16
    for (let i = 1; i < c.length; i++) { const dx = c[i][0] - c[i - 1][0], dz = c[i][1] - c[i - 1][1], l = Math.hypot(dx, dz) || 1; run += l; if (run < 22) continue
      for (let t = 0; t < 26; t++) { const q = t % 2 ? -side : side, d = 3.4 + r() * 1.7, x = c[i][0] - dz / l * d * q, z = c[i][1] + dx / l * d * q; if (!good(x, z, t < 14 ? 0.34 : 0.6 /* where the banks are steep */, t > 19 /* or the wood is cut back for a view */) || roadDist(x, z) < 3 || !far(x, z, 13)) continue; put(x, z, Math.atan2(c[i][0] - x, c[i][1] - z) + (r() - 0.5) * 0.9); side = -q; run = 0; break } } }
  for (let i = 0, k = 0; i < 26000 && k < 230; i++) { const x = L.x + (r() - 0.5) * 400, z = L.z + (r() - 0.5) * 760 /* between the outermost roads */; if (!good(x, z) || roadDist(x, z) < 11 || !far(x, z, 15)) continue; put(x, z); k++ }
  // and nobody walks far without: the holes that chance has left
  for (let gx = L.x - 230; gx < L.x + 300; gx += 11) for (let gz = L.z - 390; gz < L.z + 390; gz += 11) { if (!far(gx, gz, 21)) continue; for (let t = 0; t < 8; t++) { const x = gx + (r() - 0.5) * 14, z = gz + (r() - 0.5) * 14; if (good(x, z, 0.5) && roadDist(x, z) > 9 && far(x, z, 15)) { put(x, z); break } } }
  return out
}
