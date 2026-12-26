/** The stone kit: a dozen pieces, each one to four solids that belong together. Everything in a piece leans one way, as beds do. */
import * as THREE from 'three'
import { clamp, rng, smooth } from '../maths.ts'
import { type Cut, type Mesh, type V3, carve, hull, mesh, unit } from './solid.ts'

type R = () => number
export interface Stone { /** the solids, in metres, foot at y = 0 */ solids: Cut[][]; bevel: number; chip: number; seed: number; size: V3 }
const d3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const reach = (cuts: Cut[], n: V3) => { let m = -1e9; for (const p of hull(cuts, 1e-3).at) m = Math.max(m, d3(p, n)); return m }
/** Take `deep` metres off the side that looks towards n. */
const trim = (cuts: Cut[], n: V3, deep: number, w = 1): Cut[] => { const u = unit(n); return [...cuts, { n: u, d: reach(cuts, u) - deep, w }] }
const j = (r: R, a: number) => (r() - .5) * 2 * a

/** A quarried-looking block: six leaning sides, two or three corners gone, one or two broad flakes off the faces. */
export function block(r: R, [w, h, d]: V3, o: { lean?: number; corners?: number; flakes?: number; taper?: number; under?: number } = {}): Cut[] {
  const L = o.lean ?? .07, T = o.taper ?? .06, mid: V3 = [0, h / 2, 0], side = (n: V3, k: number): Cut => { const u = unit(n); return { n: u, d: k + d3(u, mid) } }
  let c: Cut[] = [side([1, T + j(r, L), j(r, .12)], w / 2), side([-1, T + j(r, L), j(r, .12)], w / 2), side([j(r, .12), T + j(r, L), 1], d / 2), side([j(r, .12), T + j(r, L), -1], d / 2), side([.10 + j(r, L), 1, .06 + j(r, L)], h / 2), side([0, -1, 0], h / 2)]
  const s = Math.min(w, d), at = r() * 6.28
  for (let i = 0; i < (o.corners ?? 3); i++) { const a = Math.PI / 4 + Math.PI / 2 * Math.floor((at / 1.57 + i) % 4) + j(r, .3); c = trim(c, [Math.cos(a), .1 + j(r, .16), Math.sin(a)], s * (.10 + .16 * r())) }
  for (let i = 0; i < (o.flakes ?? 2); i++) { const a = Math.PI / 2 * Math.floor(r() * 4) + j(r, .34); c = trim(c, [Math.cos(a), r() < .65 ? .30 + .30 * r() : -.30 - .2 * r(), Math.sin(a)], s * (.11 + .12 * r())) }
  // facets: a big side is never one flat board, it breaks into planes ten to thirty degrees apart
  for (const [x, z, wide] of [[1, 0, d], [-1, 0, d], [0, 1, w], [0, -1, w]]) { const many = Math.max(wide, h) > 2.2 ? 3 : 1; let up = r() < .5 ? 1 : -1, sd = r() < .5 ? 1 : -1
    for (let i = 0; i < many; i++) { const a = .20 + .32 * r(); c = trim(c, [x + z * sd * a, up * (.10 + .34 * r()), z + x * sd * a], s * (.05 + .10 * r()), .8); if (i % 2) up = -up; sd = -sd } }
  { const a = r() * 6.28; c = trim(c, [Math.cos(a) * .8, 1, Math.sin(a) * .8], Math.min(h, s) * (.14 + .12 * r()), 1.2) }
  if (o.under) c = trim(c, [j(r, .3), -.9, 1], s * o.under)
  return c
}
/** A field stone: planes round an egg, the top the widest. */
export function egg(r: R, [w, h, d]: V3, planes = 9): Cut[] {
  const mid: V3 = [0, h * .42, 0], sup = (u: V3) => Math.hypot(u[0] * w / 2, u[1] * h * .58, u[2] * d / 2), put = (n: V3, k: number): Cut => { const u = unit(n); return { n: u, d: sup(u) * k + d3(u, mid) } }
  const c: Cut[] = [put([j(r, .22), 1, j(r, .22)], .80 + .06 * r()), put([0, -1, 0], .7)], ring = Math.round(planes * .6), a0 = r() * 6.28
  for (let i = 0; i < ring; i++) { const a = a0 + (i + j(r, .24)) / ring * 6.283; c.push(put([Math.cos(a), .06 + j(r, .22), Math.sin(a)], .80 + .12 * r())) }
  for (let i = 0; i < planes - ring; i++) { const a = a0 + (i + .5 + j(r, .25)) / (planes - ring) * 6.283; c.push(put([Math.cos(a), .85 + j(r, .25), Math.sin(a)], .82 + .08 * r())) }
  return c
}
/** A plate still clinging to one side of a stone: proud of it by `out`, ending in a step above and a cleft beside. `way`: 1 or -1 along the side. */
export function plate(r: R, c: Cut[], n: V3, way: number, out: number, wide: number, tall: number): Cut[] {
  const u = unit(n), side: V3 = [u[2] * way, 0, -u[0] * way], lo = -reach(c, [-side[0], 0, -side[2]]), hi = reach(c, side), y0 = -reach(c, [0, -1, 0]), y1 = reach(c, [0, 1, 0])
  const b = c.map(q => d3(q.n, u) > .45 ? { ...q, d: q.d + out * (.7 + .6 * r()) } : d3(q.n, side) > .5 ? { ...q, d: q.d + out * .3 } : q)
  const inner = unit([-side[0] + u[0] * .25, .12 + j(r, .3), -side[2] + u[2] * .25]), k = hi - (hi - lo) * wide, over = unit([side[0] * -.25 + u[0] * .3, 1, side[2] * -.25 + u[2] * .3]), t = y0 + (y1 - y0) * tall, m = (k + hi) / 2, f = reach(c, u) * .8
  return [...b, { n: inner, d: d3(inner, [side[0] * k + u[0] * f, y0 + (y1 - y0) * tall * .5, side[2] * k + u[2] * f]) }, { n: over, d: d3(over, [side[0] * m + u[0] * f, t, side[2] * m + u[2] * f]) }]
}
/** Break a solid in two along a plane; the second half has slipped a little, so the outline steps. */
export function cleave(r: R, c: Cut[], n: V3, at: number, gap: number, slip: number): [Cut[], Cut[]] {
  const u = unit(n), lo = -reach(c, [-u[0], -u[1], -u[2]]), hi = reach(c, u), k = lo + (hi - lo) * at
  let b = c.map(q => q.n[1] < -.95 || Math.abs(d3(q.n, u)) > .8 ? q : { ...q, d: q.d - slip * (.35 + r()) })
  b = [...b, { n: [-u[0], -u[1], -u[2]], d: -(k + gap / 2), w: .8 }]; return [[...c, { n: u, d: k - gap / 2, w: .8 }], b]
}

/** How narrow a solid is at a height, seen from the side it is narrowest on; 0 above its top. */
function girth(c: Cut[], y: number) {
  const l = hull([...c, { n: [0, 1, 0], d: y }], .004).at.filter(p => Math.abs(p[1] - y) < .01); if (l.length < 3) return { wide: 0, x: 0, z: 0 }
  let wide = 1e9; for (let k = 0; k < 8; k++) { const a = Math.cos(k * .3927), b = Math.sin(k * .3927); let lo = 1e9, hi = -1e9; for (const p of l) { const q = p[0] * a + p[2] * b; lo = Math.min(lo, q); hi = Math.max(hi, q) } wide = Math.min(wide, hi - lo) }
  return { wide, x: l.reduce((s, p) => s + p[0], 0) / l.length, z: l.reduce((s, p) => s + p[2], 0) / l.length }
}
/** Rock does not end in a tooth: whatever is narrower at the top than `share` of its middle has broken off there, on a slant. */
export function blunt(r: R, c: Cut[], share = .4): Cut[] {
  const ys = hull(c, .004).at.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), H = hi - lo, need = girth(c, lo + H * .5).wide * share, a = r() * 6.28, s = .12 + .22 * r()
  if (girth(c, hi - H * .015).wide >= need) return c
  for (let k = .04; k < .5; k += .04) { const y = hi - H * k, g = girth(c, y); if (g.wide < need) continue; const u = unit([Math.cos(a) * s, 1, Math.sin(a) * s]); return [...c, { n: u, d: u[0] * g.x + u[1] * y + u[2] * g.z, w: 1.2 }] }
  return c
}
/** One great crack through a stone, and an edge gone beside it: the far part stands back a little and ends lower. `yaw`: the way its face looks. */
export function crack(r: R, c: Cut[], yaw: number, /** what stands behind and would fill the crack: it breaks along the same plane */ behind: Cut[][] = []): { parts: Cut[][]; behind: Cut[][] } {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), at = hull(c, .004).at, size = Math.min(reach(c, [fz, 0, -fx]) + reach(c, [-fz, 0, fx]), Math.max(...at.map(p => p[1])) - Math.min(...at.map(p => p[1]))), way = r() < .5 ? 1 : -1
  const n = unit([fz * way + fx * .18, .16 * (r() < .5 ? 1 : -1), -fx * way + fz * .18]), gap = size * .05, lo = -reach(c, [-n[0], -n[1], -n[2]]), k = lo + (reach(c, n) + -lo) * (.42 + .2 * r()), split = (q: Cut[]): [Cut[], Cut[]] => [[...q, { n, d: k - gap / 2, w: .8 }], [...q, { n: [-n[0], -n[1], -n[2]], d: -(k + gap / 2), w: .8 }]]
  const [a, b] = split(c), far = (n: V3, by: number): Cut => { const u = unit(n); return { n: u, d: reach(b, u) - size * by, w: 1.2 } }
  return { behind: behind.flatMap(q => reach(q, n) > k + size * .1 && reach(q, [-n[0], -n[1], -n[2]]) > -k + size * .1 ? split(q) : [q]), parts: [trim(a, [fx * .8 - fz * way * .5, .75, fz * .8 + fx * way * .5], size * (.13 + .08 * r()), 1.2), [...b, far([fx, .08, fz], .13 + .06 * r()), far([fx * .3 + fz * way * .3, 1, fz * .3 - fx * way * .3], .10 + .10 * r())]] }
}
export type Kind = 'big' | 'tall' | 'wedge' | 'slab' | 'lean' | 'over' | 'cap' | 'corner' | 'foot' | 'boulder0' | 'boulder1' | 'boulder2' | 'rubble0' | 'rubble1'
const MAKE: Record<Kind, (r: R) => { solids: Cut[][]; size: V3; bevel: number; chip?: number }> = {
  big: r => { const s: V3 = [3.4, 3, 2.8], [a, b] = cleave(r, block(r, s, { flakes: 3 }), [1, .30, .22], .64, .03, .14); return { solids: [a, b], size: s, bevel: .15 } },
  tall: r => { const s: V3 = [2.3, 4.4, 2.2], [a, b] = cleave(r, block(r, s, { flakes: 3, taper: .05 }), [.42, 1, .2], .62, .015, .07); return { solids: [a, b], size: s, bevel: .14 } },
  wedge: r => { const s: V3 = [3, 2.8, 2.4]; return { solids: [trim(trim(block(r, s, { corners: 2, flakes: 1 }), [.8, 1, .2], 1.1, 1.2), [-1, -.8, .2], .5)], size: s, bevel: .15 } },
  slab: r => { const s: V3 = [3.8, 1, 2.8], [a, b] = cleave(r, block(r, s, { flakes: 1, corners: 4 }), [1, .1, -.5], .7, .04, .08); return { solids: [a, b], size: s, bevel: .11 } },
  lean: r => { const s: V3 = [1.5, 4.6, 2.8], c = block(r, s, { flakes: 2, corners: 3 }), [a, b] = cleave(r, c, [1, .05, .05], .58, .03, .22); return { solids: [a, b], size: s, bevel: .12 } },
  over: r => { const s: V3 = [3.6, 2.2, 3]; return { solids: [block(r, s, { under: .34, flakes: 2 })], size: s, bevel: .11 } },
  cap: r => { const s: V3 = [3.2, 1.3, 2.8]; return { solids: [block(r, s, { corners: 4, flakes: 2, taper: .16 })], size: s, bevel: .11 } },
  corner: r => { const s: V3 = [2.6, 3.4, 2.6]; return { solids: [trim(block(r, s, { corners: 2, flakes: 2 }), [1, .1, 1], .8)], size: s, bevel: .15 } },
  foot: r => { const s: V3 = [2.2, 3.2, 2]; return { solids: [trim(block(r, s, { corners: 3, flakes: 1, taper: .12 }), [1, 1.4, 0], .7)], size: s, bevel: .15 } },
  boulder0: r => { const s: V3 = [2.4, 1.7, 2]; return { solids: [trim(egg(r, s, 10), [.7, -.35, .7], .14)], size: s, bevel: .12 } },
  boulder1: r => { const s: V3 = [2, 2, 1.8]; return { solids: [egg(r, s, 11)], size: s, bevel: .12 } },
  boulder2: r => { const s: V3 = [2.8, 1.2, 2]; return { solids: [egg(r, s, 9)], size: s, bevel: .12 } },
  rubble0: r => { const s: V3 = [1, .7, .85]; return { solids: [egg(r, s, 7)], size: s, bevel: .085 } },
  rubble1: r => { const s: V3 = [.9, .6, .7]; return { solids: [block(r, s, { corners: 2, flakes: 1 })], size: s, bevel: .075 } },
}
export const KINDS = Object.keys(MAKE) as Kind[]
export function stone(kind: Kind, seed: number): Stone { const r = rng(seed * 131 + KINDS.indexOf(kind) * 17 + 3), m = MAKE[kind](r); return { ...m, chip: m.chip ?? .6, seed } }

const away = (cuts: Cut[], p: V3) => { let m = -1e9; for (const c of cuts) m = Math.max(m, d3(c.n, p) - c.d); return m }
/** Shape a stone at one level of detail: 0 near, 1 middle, 2 far. */
export function shape(s: Stone, level: number, into: Mesh = mesh()): Mesh {
  s.solids.forEach((c, i) => carve(into, c, { bevel: s.bevel, chip: s.chip, seed: s.seed * 7 + i, level, y0: 0, y1: s.size[1], open: s.solids.length > 1 ? p => { let o = 1; s.solids.forEach((k, q) => { if (q !== i) o = Math.min(o, smooth(-.02, s.bevel * 1.7, away(k, p))) }); return clamp(o, 0, 1) } : undefined }))
  return into
}
export function geometry(m: Mesh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.N, 3)); g.setAttribute('aStone', new THREE.Float32BufferAttribute(m.S, 4)); g.setIndex(m.I); g.computeBoundingSphere(); return g }
