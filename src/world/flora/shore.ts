/** Shore pine, tamarisk and dune rose, limb by limb: every shoot stands apart from the next, so the sky shows through them; the tamarisk is a handful of solid clumps (clump.ts). */
import * as THREE from 'three'
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { frame } from './hero.ts'
import { clumped, grownOf } from './clump.ts'
import { L } from './paint.ts'
import { plumes, roses } from './strand.ts'
import { heads, rootsInto, trunk } from './trunk.ts'
export interface Grown { lods: THREE.BufferGeometry[]; shadow: THREE.BufferGeometry }
export const add = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
/** One painted shoot: it starts at p and runs along d. `open` says how much sky it sees, `to` where its light comes from. */
export function shoot(b: Builder, p: V, d: V, roll: number, len: number, wid: number, o: { layer: number; kind: number; to: V; open: number; sway: number }) {
  const [u, w] = frame(d), s: V = [u[0] * Math.cos(roll) + w[0] * Math.sin(roll), u[1] * Math.cos(roll) + w[1] * Math.sin(roll), u[2] * Math.cos(roll) + w[2] * Math.sin(roll)], q = Math.floor(Math.abs(roll) * 97) % 4, cx = (q & 1) * 0.5, cy = (q >> 1) * 0.5
  const id = ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([x, y]) => b.v(p, { n: o.to, c: [o.to[0] * 0.7, 0.25 + o.to[1] * 0.55, o.to[2] * 0.7], ao: o.open, uv: [cx + (x * 0.5 + 0.5) * 0.5, cy + y * 0.5], corner: [s[0] * x * wid * 0.5 + d[0] * len * (y - 0.06), s[1] * x * wid * 0.5 + d[1] * len * (y - 0.06), s[2] * x * wid * 0.5 + d[2] * len * (y - 0.06)], sway: o.sway, flutter: y ? 0.025 : 0.004, layer: o.layer, mode: MODE.spray + o.kind / 16 })); b.quad(id[0], id[1], id[2], id[3]) }
/** A bent limb from a to c, pulled toward m on its way. */
export const bow = (a: V, m: V, c: V, n: number): V[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(k => u * u * a[k] + 2 * u * t * m[k] + t * t * c[k]) as unknown as V })
export const taper = (P: V[], a: number, z: number) => P.map((_, i) => a + (z - a) * i / (P.length - 1))
/** Shore pine: the trunk leans with the wind (+x) and snakes; limbs come off it bare and end in flat shelves of needle tufts with air between them. */
export function shorePine(): Grown { const r = rng(9041), A = new Builder(), B = new Builder(), S = new Builder(), H = 7.6, T = 0.3, bark = { layer: L.barkPine, mode: MODE.bark, c: hex('#6b7a7a') }, sw = (y: number) => (Math.max(0, y) / H) ** 1.7 * 0.55
  const stem: V[] = [], N = 15; for (let i = 0; i <= N; i++) { const t = i / N; stem.push([0.35 * Math.sin(t * 5.2) + t * t * 2.3, -0.35 + t * 7.1, 0.3 * Math.sin(t * 6.5 + 1) + t * 0.2]) } const thick = stem.map((_, i) => T * (1.05 - 0.86 * (i / N) ** 1.15)), at = (t: number): V => { const f = t * N, i = Math.min(N - 1, Math.floor(f)); return mix3(stem[i], stem[i + 1], f - i) }
  trunk(A, stem, thick, { layer: L.barkPine, col: bark.c, moss: 0, roots: 5, rootAt: 1, radius: T, ridge: 0.17, twist: 0.5, hollow: false, seed: 61, sides: 22, step: 0.17, sway: sw }); B.tube(stem.filter((_, i) => i % 2 === 0 || i === N), thick.filter((_, i) => i % 2 === 0 || i === N), 6, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); S.tube([stem[0], stem[5], stem[10], stem[N]], [T, T * 0.8, T * 0.5, 0.05], 4, bark, { sway: p => sw(p[1]) })
  for (const b of [A, B]) rootsInto(b, heads(5, 1, 61), T, { layer: L.barkPine, col: bark.c, moss: 0, seed: 61, rows: b === A ? 8 : 4, run: 0.55 })
  const shelves: { p: V; R: number; from: V; w: number }[] = [], limbs = 12
  for (let k = 0; k < limbs; k++) { const t = 0.42 + 0.56 * k / (limbs - 1), a = k * 2.39996 + 0.6, lee = 0.5 + 0.5 * Math.cos(a), len = (0.7 + 1.9 * lee) * (1.25 - 0.62 * t) * (0.8 + 0.4 * r()), f = at(t * 0.97), out: V = [Math.cos(a) + 0.35, 0, Math.sin(a)]; shelves.push({ from: f, p: [f[0] + out[0] * len, f[1] + 0.35 + 0.35 * r() - (1 - t) * 0.3, f[2] + out[2] * len], R: (0.66 + 0.52 * r()) * (1.2 - 0.3 * t), w: T * (0.42 - 0.2 * t) }) }
  shelves.push({ from: at(0.9), p: add(at(1), [0.25, 0.3, 0], 1), R: 0.95, w: 0.06 })
  // Stubs and a dead limb below the living shelves.
  for (const [t, a, l] of [[0.24, 2.6, 0.55], [0.33, 0.4, 0.9], [0.38, 4.4, 0.4]]) { const f = at(t), P: V[] = [f, add(f, [Math.cos(a), 0.1, Math.sin(a)], l * 0.6), add(f, [Math.cos(a) * 1.1, -0.1, Math.sin(a + 0.3)], l)]; for (const b of [A, B]) b.tube(P, [0.055, 0.035, 0.008], b === A ? 5 : 3, bark, { sway: p => sw(p[1]) }) }
  shelves.forEach((q, k) => { const m: V = [(q.from[0] + q.p[0]) / 2, Math.min(q.from[1], q.p[1]) - 0.12, (q.from[2] + q.p[2]) / 2], P = bow(q.from, m, q.p, 5); A.tube(P, taper(P, q.w, 0.022), 6, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); B.tube([P[0], P[3], P[5]], [q.w, q.w * 0.6, 0.025], 3, bark, { sway: p => sw(p[1]), uvScale: 0.32 })
    const n = Math.round(17 * q.R + 7); for (let i = 0; i < n; i++) { const u = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + k, dome = 1 - u * u, tip: V = [q.p[0] + Math.cos(a) * u * q.R * 1.15, q.p[1] + dome * q.R * 0.62 + (r() - 0.5) * 0.16, q.p[2] + Math.sin(a) * u * q.R], j = add(mix3(P[3], P[5], r()), [0, 0, 0], 0)
      if (i % 2 === 0) { const g = bow(j, [(j[0] + tip[0]) / 2, Math.min(j[1], tip[1]) - 0.03, (j[2] + tip[2]) / 2], tip, 2); A.tube(g, [0.017, 0.012, 0.007], 3, bark, { sway: p => sw(p[1]) }) }
      // Tufts turn up to the light at the end of a shoot; the lowest look out sideways and see little sky.
      const d = norm([Math.cos(a) * u * 0.95 + 0.25, 0.42 + dome * 0.75, Math.sin(a) * u * 0.95]), to = norm([Math.cos(a) * u * 0.7, 0.55 + dome * 0.6, Math.sin(a) * u * 0.7]), open = 0.55 + 0.42 * dome + 0.12 * r(), l = 0.6 + 0.24 * r(), o = { layer: L.twigPine, kind: 10, to, open, sway: sw(tip[1]) }
      for (let j2 = 0; j2 < 7; j2++) { const y = j2 * 2.4 + i * 1.7 + 0.01, w2 = 0.15 + 0.95 * ((j2 * 0.618 + i * 0.37) % 1); shoot(A, add(tip, d, -0.16), norm([d[0] + Math.cos(y) * w2, d[1] - 0.12 * (j2 & 1), d[2] + Math.sin(y) * w2]), y + 0.8, l * (0.72 + 0.3 * r()), l * 0.52, { ...o, open: open - 0.1 * (j2 & 1) }) }
      if (i % 2 === 0) { shoot(A, add(tip, [0, -0.1, 0], 1), norm([Math.cos(a), -0.1, Math.sin(a)]), a, l * 0.85, l * 0.8, { ...o, open: 0.24, to: norm([Math.cos(a), 0.1, Math.sin(a)]) }); }
      for (const y of [0.4, 1.6, 2.9, 4.2, 5.3]) shoot(B, add(tip, d, -0.14), norm([d[0] + Math.cos(y + i) * 0.75, d[1], d[2] + Math.sin(y + i) * 0.75]), y + i, l * 1.15, l * 0.72, o)
      if (i % 5 === 0) shoot(S, add(tip, d, -0.2), norm([d[0], 0.25, d[2]]), 1.57 + i, 0.95, 1, o)
      // Candles: this year's shoots, pale and upright.
      if (i % 5 === 1 && dome > 0.3) A.tube([tip, add(tip, [0.02, 1, 0], 0.17 + 0.1 * r())], [0.013, 0.006], 4, { c: hex('#cfae7c'), mode: MODE.petal, layer: L.solid, sway: sw(tip[1]) }) }
    // Cones sit in pairs where the shelf joins its limb.
    if (k % 2) for (const m2 of [-1, 1]) { const c = add(P[4], [0.05, 0.05, m2 * 0.07], 1), e = norm([0.3, -0.5, m2]); A.tube([c, add(c, e, 0.05), add(c, e, 0.11), add(c, e, 0.16)], [0.02, 0.048, 0.04, 0.008], 6, { c: hex('#8a6747'), mode: MODE.bark, layer: L.barkPine, sway: sw(c[1]) }) } })
  return { lods: [A.build(), B.build()], shadow: S.build() } }
/** Tamarisk: a soft, feathery heap of thin red wands, green to the ground, the longest standing out of it as plumes and nodding at the tip. */
export function tamarisk(v = 0): Grown {
  // [x, y, z, r, height share]: a tall heart, shoulders of unlike size, skirts that reach the ground on one side
  const forms: [number, number, number, number, number][][] = [
    [[0.1, 2.2, 0, 1.2, 1.05], [-1.2, 1.35, 0.3, 1.02, 0.98], [1.25, 1.5, -0.35, 0.98, 1], [0.3, 0.95, 1.1, 0.95, 0.9], [-0.3, 0.9, -1.15, 0.92, 0.9], [2.1, 0.55, 0.4, 0.74, 0.9], [-2.1, 0.5, -0.3, 0.7, 0.9], [0.1, 0.8, 0, 1.2, 0.9]],
    // leggy: heads on bare stems, air between them, leaning one way
    [[-0.5, 2.6, 0.1, 0.82, 0.8], [0.75, 3.05, -0.2, 0.72, 0.85], [1.6, 2.1, 0.35, 0.74, 0.75], [-1.35, 1.65, 0.35, 0.66, 0.75], [0.35, 1.75, 0.85, 0.6, 0.8], [2.15, 1.15, -0.35, 0.5, 0.8], [-0.2, 0.75, -0.75, 0.62, 0.9]],
    // creeping: low, wide, lopsided
    [[0, 0.95, 0, 0.88, 0.85], [1.1, 0.65, 0.4, 0.74, 0.8], [2, 0.42, 0.15, 0.52, 0.8], [-0.85, 0.55, 0.5, 0.6, 0.85], [-0.35, 0.5, -0.85, 0.64, 0.8], [0.9, 0.4, -0.8, 0.46, 0.85]]]
  const sw = (y: number) => (Math.max(0, y) / 4) ** 1.6 * 0.35, c = clumped({ seed: 9051 + v * 7, big: forms[v].map(([x, y, z, R, q]) => ({ p: [x, y - 0.14, z], r: R, q })), look: { layer: [L.twigSloe, L.twigPlum, L.twigPear][v], wall: L.wall, kind: 9, stand: 0.7, hang: 0.2, aspect: 0.95 }, leaf: [0.32, 0.36, 0.3][v], long: 0.46, skirt: [7, 4, 8][v], gap: 0.16, foot: [0, 0, 0], stem: 0.06, wood: { layer: L.barkOak, c: hex('#7b574b') }, sway: sw, wall: [700, 280, 90], far: [0.55, 1.22] })
  // Blossom gathers on a few sunny crowns and leaves the rest green.
  const buds = c.tops.filter(p => p.n[1] > 0.5 && Math.sin(p.p[0] * 2.1 + v * 2) + Math.sin(p.p[2] * 2.6 + v) > 0.35 && p.roll < 0.5), r = rng(5); plumes(c.near, buds, true, r, 0.42); plumes(c.far, buds.filter((_, i) => i % 3 === 0), false, rng(6), 0.6); return grownOf(c) }
/** Dune rose: canes that sucker from a spreading root, no two of a height; flat pink flowers face the light, fat hips hang under them. */
export function duneRose(): Grown { const r = rng(9061), A = new Builder(), B = new Builder(), S = new Builder(), bark = { layer: L.barkBeech, mode: MODE.bark, c: hex('#8a7660') }, sw = (y: number) => Math.max(0, y) * 0.06, buds: { p: V; n: V }[] = []
  for (let k = 0; k < 30; k++) { const u = Math.sqrt((k + 0.5) / 30), a = k * 2.39996 + r() * 0.6, wob = 1 + 0.28 * Math.sin(a * 2 + 1) + 0.15 * Math.sin(a * 5), foot: V = [Math.cos(a) * u * 1.05 * wob, -0.12, Math.sin(a) * u * 0.85 * wob], h = (1.18 - 0.62 * u) * (0.62 + 0.75 * r()), lean = 0.18 + 0.4 * u + 0.2 * r(), P = bow(foot, add(foot, [Math.cos(a) * lean * 0.25, h + 0.12, Math.sin(a) * lean * 0.25], 1), add(foot, [Math.cos(a) * lean, h + 0.12, Math.sin(a) * lean], 1), 4)
    A.tube(P, taper(P, 0.015, 0.006), 4, bark, { sway: p => sw(p[1]) }); if (k % 3 === 0) B.tube([P[0], P[2], P[4]], [0.018, 0.014, 0.006], 3, bark, { sway: p => sw(p[1]) })
    for (let i = 0; i < 9; i++) { const t = 0.16 + 0.84 * i / 8, f = Math.min(3.999, t * 4), p = mix3(P[Math.floor(f)], P[Math.floor(f) + 1], f % 1), y = i * 2.39996 + k, d = norm([Math.cos(y) * 0.95 + Math.cos(a) * 0.3 * u, 0.25 + 0.75 * t * r(), Math.sin(y) * 0.95 + Math.sin(a) * 0.3 * u]), to = norm([p[0] * 0.7, 0.75, p[2] * 0.7]), o = { layer: L.twigRose, kind: 0, to, open: 0.12 + 0.55 * t * t + 0.12 * r(), sway: sw(p[1]) }
      shoot(A, p, d, y * 1.3 + 0.2, 0.32 + 0.1 * r(), 0.34, o); if (i % 2) shoot(A, p, norm([-d[0], d[1] + 0.2, -d[2]]), y + 1, 0.3, 0.32, o); if (i % 3 === 2 || i === 0 && k % 2) shoot(B, p, d, y * 1.3 + 0.2, 0.56, 0.6, o); if (i === 6 && k % 2) shoot(S, p, d, y, 0.6, 0.7, o) }
    if (r() < 0.8) buds.push({ p: add(P[4], [0, 0.03, 0], 1), n: norm([Math.cos(a) * (0.5 + u), 0.95, Math.sin(a) * (0.5 + u)]) }); if (k % 2) buds.push({ p: P[3], n: norm([Math.cos(a + 1), 0.35, Math.sin(a + 1)]) }) }
  roses(A, buds, true, rng(5)); roses(B, buds, false, rng(5)); return { lods: [A.build(), B.build()], shadow: S.build() } }
