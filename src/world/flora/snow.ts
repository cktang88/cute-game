/** Whitecap's trees: firs that carry the winter. Dark boughs hang under thick cushions of snow, one cushion to a bough; rowans hold up their berries between them. */
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { L } from './paint.ts'
import { add, bow, shoot, taper, type Grown } from './shore.ts'
import { own, type LandTree } from './strand.ts'
const TOP = hex('#f3f6fb'), LOW = hex('#aebbdc')
/** A pillow of snow along a bough: closed and round all about, fat at the lip, swelling and narrowing as it lay down. `keep` marks snow that has frozen on. */
function cushion(b: Builder, P: V[], wide: number, high: number, nx: number, nz: number, seed: number, sway: (y: number) => number, keep = false) {
  const at = (t: number): V => { const f = Math.min(P.length - 1.001, Math.max(0, t) * (P.length - 1)), i = Math.floor(f); return mix3(P[i], P[i + 1], f - i) }
  const pos = (t: number, a: number): V => { const q = Math.min(1, Math.max(0, t)), c = at(q), e = at(Math.min(1, q + 0.06)), g = at(Math.max(0, q - 0.06)), d = norm([e[0] - g[0], 0, e[2] - g[2]]), end = Math.sqrt(Math.max(0, 1 - Math.abs(2 * q - 1) ** 3.2)), lob = 1 + 0.17 * Math.sin(q * 12 + seed * 1.7) + 0.07 * Math.sin(q * 23 + a * 2 + seed), w = wide * end * lob * (0.6 + 0.42 * Math.sin(Math.min(1, q * 1.1) * 2.7)), h = high * end * (0.8 + 0.3 * lob - 0.12 * Math.cos(a * 3 + seed)), C = Math.cos(a), Y = Math.sin(a), x = Math.sign(C) * Math.abs(C) ** 0.8 * w, y = (Y > 0 ? Y ** 0.8 * h : Y * h * 0.3) - (Math.abs(x) / wide) ** 2 * wide * 0.34
    return [c[0] - d[2] * x, c[1] + y, c[2] + d[0] * x] }
  const rows: number[][] = [], n = nx
  for (let j = 0; j <= nz; j++) { const t = 0.5 - 0.5 * Math.cos(j / nz * Math.PI), row: number[] = []
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + 0.3, T = Math.min(0.97, Math.max(0.03, t)), u0 = pos(T - 0.03, a), u1 = pos(T + 0.03, a), v0 = pos(T, a - 0.25), v1 = pos(T, a + 0.25), A: V = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]], B: V = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]], N = norm([A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]), out = pos(T, a), c = at(T), sg = N[0] * (out[0] - c[0]) + N[1] * (out[1] - c[1]) + N[2] * (out[2] - c[2]) < 0 ? -1 : 1, m = norm([N[0] * sg, N[1] * sg + 0.12, N[2] * sg]), k = Math.min(1, Math.max(0, m[1] * 0.6 + 0.5))
      row.push(b.v(pos(t, a), { n: m, c: mix3(LOW, TOP, k), ao: 0.55 + 0.45 * k, mode: keep ? MODE.snow + 0.1 : MODE.snow, layer: L.solid, sway: sway(out[1]) })) }
    rows.push(row) }
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; b.quad(rows[j][i], rows[j + 1][i], rows[j + 1][k], rows[j][k]) }
}
const needle = { layer: L.twigPine, kind: 13 }
/** One loaded fir. `lean` bends the top, as the weight does to old ones; `full` is how far the skirts reach. */
export function fir(H: number, tiers: number, R: number, lean: number, seed: number, gaps = 0.07): Grown { const r = rng(seed), A = new Builder(), B = new Builder(), S = new Builder(), small = H < 4, T = H * 0.021 + 0.03, bark = { layer: L.barkPine, mode: MODE.bark, c: hex('#4b4450') }, sw = (y: number) => (Math.max(0, y) / H) ** 1.8 * (small ? 0.05 : 0.22)
  const axis = (y: number): V => { const t = Math.max(0, y / H); return [lean * t ** 3 + Math.sin(t * 4 + seed) * 0.012 * H * t, y, Math.cos(t * 5 + seed) * 0.01 * H * t] }, stem = [0, 0.15, 0.35, 0.6, 0.85, 0.98].map(t => axis(t * H)); stem[0] = [0, -0.4, 0]
  for (const [b, n] of [[A, 9], [B, 5], [S, 3]] as [Builder, number][]) b.tube(stem, taper(stem, T, 0.015), n, bark, { sway: p => sw(p[1]), uvScale: 0.32 })
  for (let k = 0; k < tiers; k++) { const u = k / (tiers - 1), y0 = H * (0.17 + 0.76 * u ** 0.92), n = Math.max(3, Math.round((small ? 5 : 7.4) - 3.6 * u)), a0 = k * 1.13 + seed
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5 * (r() - 0.5)) / n * 6.283, len = R * ((1 - u) ** 0.82 * 0.97 + 0.1) * (0.8 + 0.36 * r()), y = y0 + (r() - 0.5) * H * 0.035, f = axis(y), o: V = [Math.cos(a), 0, Math.sin(a)], sag = len * (0.62 - 0.22 * u) * (0.85 + 0.3 * r())
      const P = bow(f, add(add(f, o, len * 0.55), [0, -1, 0], sag * 0.12), add(add(f, o, len), [0, -1, 0], sag), 5), wide = len * (0.235 + 0.07 * r()) + 0.04 * H / 9, high = (small ? 0.09 : 0.2) * (0.75 + 0.5 * r()) + len * 0.06
      A.tube(P, taper(P, T * 0.34 * (1.15 - u), 0.01), 4, bark, { sway: p => sw(p[1]) })
      // The needles: a dark fringe that hangs out from under the snow on both sides and at the tip.
      if (r() < gaps * 0.6 && u > 0.1) continue
      const m = Math.max(3, Math.round(len * (small ? 6 : 4.4))), l = 0.26 * wide + (small ? 0.12 : 0.21)
      for (let j = 0; j <= m; j++) { const t = 0.16 + 0.84 * j / m, q = Math.min(4.999, t * 5), p = mix3(P[Math.floor(q)], P[Math.floor(q) + 1], q % 1), fade = 0.65 + 0.35 * Math.sin(t * 3)
        for (const e of [-1, 1]) { const D = norm([-o[2] * e * 0.95 + o[0] * (0.35 + 0.5 * t), -0.42 - 0.25 * r(), o[0] * e * 0.95 + o[2] * (0.35 + 0.5 * t)]), root = add(add(p, [0, -1, 0], wide * 0.36), [-o[2] * e, 0, o[0] * e], wide * 0.66 * fade), at = { ...needle, to: norm([D[0], 0.15, D[2]]), open: 0.3 + 0.3 * u + 0.12 * r(), sway: sw(p[1]) + 0.01 }
          shoot(A, root, D, j * 1.7 + e, l * 1.5, l * 1.05, at); shoot(A, add(root, [0, -1, 0], 0.05), norm([D[0] * 0.6, -0.9, D[2] * 0.6]), j * 2.3, l * 1.1, l, { ...at, open: at.open - 0.12 }); if ((j + (e > 0 ? 1 : 0)) % 2 === 0) shoot(B, root, D, j * 1.7 + e, l * 2.3, l * 1.7, at) } }
      const tip = norm([o[0], -0.55, o[2]]), at = { ...needle, to: norm([o[0], 0.3, o[2]]), open: 0.5 + 0.3 * u, sway: sw(P[5][1]) + 0.015 }; for (const e of [0.4, 1.9]) shoot(A, P[4], tip, e + i, l * 1.7, l * 1.3, at); shoot(B, P[4], tip, 0.4 + i, l * 2, l * 1.7, at); if (i % 2 === 0) shoot(S, P[1], norm([o[0], P[5][1] - P[1][1], o[2]]), 1.57, len, wide * 2.4, at)
      // Snow lies from near the trunk almost to the tip; the odd bough has already let go.
      if (r() > gaps) { const Q = P.slice(0, 6).map(p => add(p, [0, 1, 0], 0.02)), keep = r() < 0.25 + 0.6 * u, fat = high * (small ? 1.15 : 1.35), slim = wide * 0.74
        cushion(A, Q, slim, fat, small ? 7 : 9, small ? 5 : 8, seed + k * 3 + i, sw, keep); cushion(B, Q, slim * 1.08, fat, 4, 3, seed + k * 3 + i, sw, keep); if (i % 2) cushion(S, Q, slim, fat, 3, 2, 0, sw, keep) } } }
  // The hood on the top shoot.
  const c = axis(H * 0.88), e = axis(H * 0.975), nod: V = [e[0] + H * 0.022 * Math.sin(seed), e[1] - H * 0.004, e[2] + H * 0.022 * Math.cos(seed)]; for (const [b, n, m] of [[A, 7, 6], [B, 4, 3]] as [Builder, number, number][]) { cushion(b, [c, mix3(c, e, 0.5), e, nod], H * 0.02, H * 0.018, n, m, seed, sw, true); shoot(b, mix3(c, e, 0.6), [0, 1, 0], 0.4, H * 0.085, H * 0.04, { ...needle, to: [0, 1, 0], open: 0.8, sway: sw(H) }) }
  // Snow banked about the foot, deep enough to meet a slope on its low side.
  const R0 = small ? R * 0.5 : R * 0.38, ring = small ? 7 : 11; for (const [b, n] of [[A, ring], [B, 6]] as [Builder, number][]) { const rows = [[0.12, 0.2], [0.45, 0.17], [0.78, 0.02], [1.05, -0.3], [1.2, -0.75]].map(([f, y], q) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, w = R0 * f * (1 + 0.16 * Math.sin(a * 2 + seed)), h = Math.min(1, R0); return b.v([Math.cos(a) * w, y * h, Math.sin(a) * w], { n: norm([Math.cos(a) * q * 0.3, 1, Math.sin(a) * q * 0.3]), c: TOP, ao: 0.75 + 0.06 * q, mode: MODE.snow + 0.1, layer: L.solid }) })); for (let q = 0; q < 4; q++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; b.quad(rows[q][i], rows[q][k], rows[q + 1][k], rows[q + 1][i]) } }
  return { lods: [A.build(), B.build()], shadow: S.build() } }
/** Rowan in winter: a low bush of many grey stems, forked and leafless, bowed by fat bunches of red berries, each under its own cap of snow. */
export function rowan(): Grown { const r = rng(9331), A = new Builder(), B = new Builder(), S = new Builder(), bark = { layer: L.barkBeech, mode: MODE.bark, c: hex('#75646c') }, sw = (y: number) => (Math.max(0, y) / 2) ** 1.6 * 0.12
  for (let k = 0; k < 9; k++) { const a = k * 2.39996, u = Math.sqrt((k + 0.4) / 9), h = (1.75 - 0.75 * u) * (0.8 + 0.4 * r()), far = 0.95 * u + 0.12, P = bow([Math.cos(a) * 0.16 * u, -0.35, Math.sin(a) * 0.16 * u], [Math.cos(a) * far * 0.3, h * 0.7, Math.sin(a) * far * 0.3], [Math.cos(a) * far, h, Math.sin(a) * far], 5), w = 0.032 + 0.012 * r()
    A.tube(P, taper(P, w, 0.012), 5, bark, { sway: p => sw(p[1]), uvScale: 0.32 }); B.tube([P[0], P[3], P[5]], [w, w * 0.7, 0.014], 3, bark, { sway: p => sw(p[1]) }); S.tube([P[0], P[5]], [w, 0.02], 3, bark, {})
    for (let i = 0; i < 6; i++) { const t = i ? 0.42 + 0.1 * i : 1, q = Math.min(4.999, t * 5), p = mix3(P[Math.floor(q)], P[Math.floor(q) + 1], q % 1), g = i ? a + (i % 2 ? 1 : -1) * (0.5 + 0.5 * r()) : a, l = (0.5 - 0.2 * t) * (0.8 + 0.5 * r()), bunch = i % 2 === 0, tip: V = [p[0] + Math.cos(g) * l, p[1] + l * (bunch ? 0.18 : 0.75), p[2] + Math.sin(g) * l], T = bow(p, [p[0] + Math.cos(g) * l * 0.55, p[1] + l * 0.55, p[2] + Math.sin(g) * l * 0.55], tip, 3)
      A.tube(T, taper(T, 0.014, 0.006), 4, bark, { sway: v => sw(v[1]) }); B.tube([T[0], T[3]], [0.015, 0.008], 3, bark, { sway: v => sw(v[1]) }); if (!bunch) continue
      const R = 0.14 + 0.045 * r(), c = add(tip, [0, -1, 0], R * 0.6), berry = (b: Builder, n: number, rad: number) => { for (let j = 0; j < n; j++) { const v0 = 1 - 2 * (j + 0.5) / n, v = Math.sqrt(1 - v0 * v0), z = j * 2.39996, s: V = [c[0] + Math.cos(z) * v * R * 0.9, c[1] + v0 * R * 0.72, c[2] + Math.sin(z) * v * R * 0.9], col = mix3(hex('#b81a1c'), hex('#ee4a28'), r()); b.tube([-1, -0.72, 0, 0.72, 1].map(q => add(s, [0, 1, 0], rad * q)), [0.004, rad * 0.7, rad, rad * 0.7, 0.004], 6, { c: col, mode: MODE.plain, layer: L.solid }, { sway: q => sw(q[1]) }) } }
      berry(A, 15, 0.052); berry(B, 4, 0.1); const cap = [add(c, [1, 0.5, 0], R), add(c, [0, 0.75, 0], R), add(c, [-1, 0.5, 0], R)]; cushion(A, cap, R * 0.95, R * 0.6, 6, 4, i + k, sw, k % 3 === 0); cushion(B, cap, R, R * 0.6, 4, 2, i + k, sw, k % 3 === 0) } }
  return { lods: [A.build(), B.build()], shadow: S.build() } }
export const SNOW_TREES: Record<string, LandTree> = { fir0: own('pine', [1, 1, 1], 10.5, () => fir(10.5, 11, 2.6, 0.3, 11), 13), fir1: own('pine', [1, 1, 1], 7.4, () => fir(7.4, 8, 2.5, 1.0, 23, 0.12), 13), fir2: own('pine', [1, 1, 1], 11.5, () => fir(11.5, 12, 1.75, -0.7, 41, 0.22), 13), firling: own('pine', [1, 1, 1], 2.4, () => fir(2.4, 5, 0.85, 0.16, 37), 13), rowan: own('oak', [1, 1, 1], 2.1, rowan, 13) }
