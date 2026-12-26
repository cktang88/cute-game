/** Whitecap's trees: firs that carry the winter. Dark boughs hang under thick cushions of snow, one cushion to a bough; rowans hold up their berries between them. */
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { L } from './paint.ts'
import { add, bow, shoot, taper, type Grown } from './shore.ts'
import { own, type LandTree } from './strand.ts'
const TOP = hex('#f3f6fb'), MID = hex('#c9d6ee'), LOW = hex('#aebbdc')
/** A cushion of snow along a bough: round above, thick at the edge, blue beneath. */
function cushion(b: Builder, P: V[], wide: number, high: number, nx: number, nz: number, seed: number, sway: (y: number) => number) {
  const at = (t: number): V => { const f = Math.min(P.length - 1.001, Math.max(0, t) * (P.length - 1)), i = Math.floor(f); return mix3(P[i], P[i + 1], f - i) }, rows: number[][] = [], n = nx + 2
  for (let j = 0; j <= nz; j++) { const t = j / nz, c = at(t), e = at(Math.min(1, t + 0.05)), g = at(Math.max(0, t - 0.05)), d = norm([e[0] - g[0], 0, e[2] - g[2]]), s: V = [-d[2], 0, d[0]], end = Math.sqrt(Math.max(0.004, 1 - (2 * t - 1) ** 4)), w = wide * end * (0.62 + 0.5 * Math.sin(Math.min(1, t * 1.15) * 2.6)) * (1 + 0.16 * Math.sin(t * 11 + seed)), h = high * end * (0.85 + 0.25 * Math.sin(t * 8 + seed * 2)), row: number[] = []
    for (let i = 0; i <= nx; i++) { const x = (i / nx * 2 - 1) * (1 + (i % nx ? 0 : 0.2 * Math.sin(j * 2.7 + i + seed * 1.3))), k = Math.sqrt(Math.max(0.05, 1 - x * x * 0.86)), y = h * k - Math.abs(x) ** 2.4 * h * 0.85, p: V = [c[0] + s[0] * x * w, c[1] + y, c[2] + s[2] * x * w], m = norm([s[0] * x * 0.95 + d[0] * (t - 0.45) * 1.2, 0.35 + k, s[2] * x * 0.95 + d[2] * (t - 0.45) * 1.2])
      row.push(b.v(p, { n: m, c: mix3(MID, TOP, Math.min(1, k * 1.25 - 0.2)), ao: 0.7 + 0.3 * k, mode: MODE.snow, layer: L.solid, sway: sway(p[1]) })) }
    for (const x of [0.72, -0.72]) row.push(b.v([c[0] + s[0] * x * w, c[1] - h * 0.42, c[2] + s[2] * x * w], { n: norm([s[0] * x * 0.5, -0.8, s[2] * x * 0.5]), c: LOW, ao: 0.5, mode: MODE.snow, layer: L.solid, sway: sway(c[1]) })); rows.push(row) }
  for (let j = 0; j < nz; j++) for (let i = 0; i <= n; i++) { const k = (i + 1) % (n + 1); b.quad(rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k]) }
}
const needle = { layer: L.twigPine, kind: 13 }
/** One loaded fir. `lean` bends the top, as the weight does to old ones; `full` is how far the skirts reach. */
export function fir(H: number, tiers: number, R: number, lean: number, seed: number): Grown { const r = rng(seed), A = new Builder(), B = new Builder(), S = new Builder(), small = H < 4, T = H * 0.021 + 0.03, bark = { layer: L.barkPine, mode: MODE.bark, c: hex('#4b4450') }, sw = (y: number) => (Math.max(0, y) / H) ** 1.8 * (small ? 0.05 : 0.22)
  const axis = (y: number): V => { const t = Math.max(0, y / H); return [lean * t ** 3 + Math.sin(t * 4 + seed) * 0.012 * H * t, y, Math.cos(t * 5 + seed) * 0.01 * H * t] }, stem = [0, 0.15, 0.35, 0.6, 0.85, 0.98].map(t => axis(t * H)); stem[0] = [0, -0.4, 0]
  for (const [b, n] of [[A, 9], [B, 5], [S, 3]] as [Builder, number][]) b.tube(stem, taper(stem, T, 0.015), n, bark, { sway: p => sw(p[1]), uvScale: 0.32 })
  for (let k = 0; k < tiers; k++) { const u = k / (tiers - 1), y0 = H * (0.17 + 0.76 * u ** 0.92), n = Math.max(3, Math.round((small ? 5 : 7.4) - 3.6 * u)), a0 = k * 1.13 + seed
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5 * (r() - 0.5)) / n * 6.283, len = R * ((1 - u) ** 0.82 * 0.97 + 0.1) * (0.8 + 0.36 * r()), y = y0 + (r() - 0.5) * H * 0.035, f = axis(y), o: V = [Math.cos(a), 0, Math.sin(a)], sag = len * (0.62 - 0.22 * u) * (0.85 + 0.3 * r())
      const P = bow(f, add(add(f, o, len * 0.55), [0, -1, 0], sag * 0.12), add(add(f, o, len), [0, -1, 0], sag), 5), wide = len * (0.235 + 0.07 * r()) + 0.04 * H / 9, high = (small ? 0.09 : 0.2) * (0.75 + 0.5 * r()) + len * 0.06
      A.tube(P, taper(P, T * 0.34 * (1.15 - u), 0.01), 4, bark, { sway: p => sw(p[1]) })
      // The needles: a dark fringe that hangs out from under the snow on both sides and at the tip.
      const m = Math.max(3, Math.round(len * (small ? 6 : 4.4))), l = 0.26 * wide + (small ? 0.12 : 0.21)
      for (let j = 0; j <= m; j++) { const t = 0.16 + 0.84 * j / m, q = Math.min(4.999, t * 5), p = mix3(P[Math.floor(q)], P[Math.floor(q) + 1], q % 1), fade = 0.65 + 0.35 * Math.sin(t * 3)
        for (const e of [-1, 1]) { const D = norm([-o[2] * e * 0.95 + o[0] * (0.35 + 0.5 * t), -0.42 - 0.25 * r(), o[0] * e * 0.95 + o[2] * (0.35 + 0.5 * t)]), root = add(p, [-o[2] * e, 0, o[0] * e], wide * 0.72 * fade), at = { ...needle, to: norm([D[0], 0.15, D[2]]), open: 0.3 + 0.3 * u + 0.12 * r(), sway: sw(p[1]) + 0.01 }
          shoot(A, root, D, j * 1.7 + e, l * 1.5, l * 1.05, at); shoot(A, add(root, [0, -1, 0], 0.05), norm([D[0] * 0.6, -0.9, D[2] * 0.6]), j * 2.3, l * 1.1, l, { ...at, open: at.open - 0.12 }); if ((j + (e > 0 ? 1 : 0)) % 3 === 0) shoot(B, root, D, j * 1.7 + e, l * 2.5, l * 2.5, at) } }
      const tip = norm([o[0], -0.55, o[2]]), at = { ...needle, to: norm([o[0], 0.3, o[2]]), open: 0.5 + 0.3 * u, sway: sw(P[5][1]) + 0.015 }; for (const e of [0.4, 1.9]) shoot(A, P[4], tip, e + i, l * 1.7, l * 1.3, at); shoot(B, P[4], tip, 0.4 + i, l * 2, l * 1.7, at); if (i % 2 === 0) shoot(S, P[1], norm([o[0], P[5][1] - P[1][1], o[2]]), 1.57, len, wide * 2.4, at)
      // Snow lies from near the trunk almost to the tip; the odd bough has already let go.
      if (r() < 0.93) { const Q = P.slice(u > 0.85 ? 0 : 1, u < 0.2 ? 5 : 6).map(p => add(p, [0, 1, 0], 0.03)); cushion(A, Q, wide, high, small ? 4 : 6, small ? 4 : 7, seed + k * 3 + i, sw); cushion(B, Q, wide * 1.05, high * 1.05, 2, 3, seed + k * 3 + i, sw); if (i % 2) cushion(S, Q, wide, high, 2, 1, 0, sw) } } }
  // The hood on the top shoot.
  const c = axis(H * 0.9), e = axis(H * 1.02); for (const [b, n] of [[A, 9], [B, 5]] as [Builder, number][]) b.tube([c, mix3(c, e, 0.35), mix3(c, e, 0.75), e], [H * 0.018, H * 0.024, H * 0.015, 0.004], n, { c: TOP, mode: MODE.snow, layer: L.solid }, { sway: p => sw(p[1]) })
  return { lods: [A.build(), B.build()], shadow: S.build() } }
/** Rowan in winter: grey slender stems without a leaf, red berries in bunches, each bunch under its own cap of snow. */
export function rowan(): Grown { const r = rng(9331), A = new Builder(), B = new Builder(), S = new Builder(), bark = { layer: L.barkBeech, mode: MODE.bark, c: hex('#7a6f78') }, sw = (y: number) => (Math.max(0, y) / 4) ** 1.6 * 0.22
  for (let k = 0; k < 3; k++) { const a = k * 2.2 + 0.4, h = 3.9 * (0.72 + 0.32 * r()), far = 0.7 + 0.7 * r(), P = bow([Math.cos(a) * 0.12, -0.3, Math.sin(a) * 0.12], [Math.cos(a) * far * 0.35, h * 0.6, Math.sin(a) * far * 0.35], [Math.cos(a) * far, h, Math.sin(a) * far], 6), w = 0.042 + 0.02 * r()
    A.tube(P, taper(P, w, 0.012), 6, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); B.tube([P[0], P[3], P[6]], [w, w * 0.6, 0.014], 3, bark, { sway: p => sw(p[1]) }); S.tube([P[0], P[6]], [w, 0.02], 3, bark, {})
    for (let i = 0; i < 10; i++) { const t = 0.36 + 0.64 * (i + r() * 0.5) / 10, q = Math.min(5.999, t * 6), p = mix3(P[Math.floor(q)], P[Math.floor(q) + 1], q % 1), g = i * 2.4 + k, l = (1.05 - 0.6 * t) * (0.8 + 0.5 * r()), tip: V = [p[0] + Math.cos(g) * l, p[1] + l * 0.55, p[2] + Math.sin(g) * l], T = bow(p, [p[0] + Math.cos(g) * l * 0.6, p[1] + l * 0.5, p[2] + Math.sin(g) * l * 0.6], tip, 3)
      A.tube(T, taper(T, 0.018, 0.006), 4, bark, { sway: v => sw(v[1]) }); B.tube([T[0], T[3]], [0.018, 0.008], 3, bark, { sway: v => sw(v[1]) }); if (i % 4 === 3) continue
      const c = add(tip, [0, -1, 0], 0.09), R = 0.15 + 0.05 * r(), berry = (b: Builder, n: number, rad: number) => { for (let j = 0; j < n; j++) { const u = 1 - 2 * (j + 0.5) / n, v = Math.sqrt(1 - u * u), z = j * 2.39996, q0 = j % 3 ? 1 : 0.45, s: V = [c[0] + Math.cos(z) * v * R * q0, c[1] + u * R * 0.6 * q0, c[2] + Math.sin(z) * v * R * q0], col = mix3(hex('#c3201c'), hex('#ee5a2c'), r()); b.tube([add(s, [0, 1, 0], -rad), add(s, [0, 1, 0], -rad * 0.5), add(s, [0, 1, 0], rad * 0.5), add(s, [0, 1, 0], rad)], [0.002, rad * 0.9, rad * 0.9, 0.002], 4, { c: col, mode: MODE.plain, layer: L.solid }, { sway: q => sw(q[1]) }) } }
      berry(A, 22, 0.034); berry(B, 4, 0.085); cushion(A, [add(c, [1, 0.35, 0], R * 1.1), add(c, [0, 0.62, 0], R), add(c, [-1, 0.35, 0], R * 1.1)], R * 0.85, R * 0.55, 4, 4, i, sw); cushion(B, [add(c, [1, 0.4, 0], R * 1.1), add(c, [0, 0.62, 0], R), add(c, [-1, 0.4, 0], R * 1.1)], R * 0.85, R * 0.6, 2, 2, i, sw) } }
  return { lods: [A.build(), B.build()], shadow: S.build() } }
export const SNOW_TREES: Record<string, LandTree> = { fir0: own('pine', [1, 1, 1], 10.5, () => fir(10.5, 11, 2.5, 0.3, 11), 13), fir1: own('pine', [1, 1, 1], 7.6, () => fir(7.6, 8, 2.3, 0.75, 23), 13), firling: own('pine', [1, 1, 1], 2.4, () => fir(2.4, 5, 0.78, 0.12, 37), 13), rowan: own('oak', [1, 1, 1], 4.2, rowan, 13) }
