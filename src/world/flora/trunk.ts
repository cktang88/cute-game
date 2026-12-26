/** Trunks with real relief: buttress roots, twisting ridges, knots, a hollow now and then, and moss as raised cushions. */
import { noise, rng } from '../layout.ts'
import { MODE, mix3, norm, type Builder, type V } from './geo.ts'
/** Roots leave the foot as tall ridges and taper away into the ground. They are open below and reach deep, so on a slope the downhill ones still meet the soil.
 *  `heads` are the buttresses they carry on; `edge` hears where grass and soil should lap over them. */
export function rootsInto(b: Builder, heads: { a: number; s: number }[], T: number, o: { layer: number; col: V; moss: number; seed: number; rows: number; /** how far they run, 1 = as in the valley's wood */ run?: number; edge?: (p: V, out: V) => void }) {
  const r = rng(o.seed * 53 + 11), across = o.rows > 5 ? [[-1.7, -1], [-1.25, 0.05], [-0.8, 0.6], [-0.32, 0.93], [0.1, 1], [0.5, 0.86], [0.9, 0.5], [1.3, 0], [1.7, -1]] : [[-1.6, -1], [-0.95, 0.35], [0, 1], [0.95, 0.35], [1.6, -1]]
  const one = (x0: number, z0: number, a0: number, L: number, w0: number, h0: number, bend: number, split: boolean, lift = 1) => { const H = o.rows, W = across.length, P: V[] = [], F: number[] = []; let x = x0, z = z0, a = a0
    for (let j = 0; j <= H; j++) { const u = j / H, k = 1 - u, end = j === H, w = end ? w0 * 0.05 : w0 * (0.12 + 0.88 * k ** 0.85), top = end ? -T * 1.2 : h0 * (0.45 * k ** 2.2 + 0.6 * k) * (1 + 0.16 * Math.sin(u * 11 + a0 * 5)) + T * (0.26 * lift - 0.5 * u ** 4), drop = Math.max(top + T * 0.12, w * 1.1)
      for (const [t, f] of across) { const g = f < 0 ? top - drop - T * 1.1 : top - (1 - f) * drop, bump = 1 + 0.2 * (noise(x * 5 / T * 0.3 + t * 2, z * 5 / T * 0.3 + o.seed) - 0.5); P.push([x - Math.sin(a) * t * w * bump, g, z + Math.cos(a) * t * w * bump]); F.push(f) }
      if (o.edge && j > 1 && !end && top > -T * 0.1) for (const q of [-1, 1]) if (r() < 0.8) { const m = q * w * 1.5; o.edge([x - Math.sin(a) * m, 0, z + Math.cos(a) * m], [-Math.sin(a) * q, 0, Math.cos(a) * q]) }
      if (split && j === Math.round(H * 0.42)) { const v = a + (bend > 0 ? -0.6 : 0.6); one(x - Math.cos(v) * w * 0.5, z - Math.sin(v) * w * 0.5, v, L * 0.5, w * 0.72, Math.max(0.05 * T, top * 0.86 - T * 0.2), -bend, false, 0.7) }
      a += bend * (0.5 + Math.sin(u * 5 + a0)) / H; x += Math.cos(a) * L / H; z += Math.sin(a) * L / H }
    const base = b.count, g = (j: number, k: number) => P[Math.min(H, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, k))]
    for (let j = 0; j <= H; j++) for (let k = 0; k < W; k++) { const i = j * W + k, p = P[i], u = g(j, k - 1), v = g(j, k + 1), d = g(j - 1, k), t = g(j + 1, k), s: V = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], q: V = [t[0] - d[0], t[1] - d[1], t[2] - d[2]], n = norm([s[1] * q[2] - s[2] * q[1], s[2] * q[0] - s[0] * q[2], s[0] * q[1] - s[1] * q[0]]), f = Math.max(0, F[i]), cav = 0.5 + 0.55 * f, m = sm(0.45, 0.8, noise(p[0] * 3 / T * 0.4 + 5, p[2] * 3 / T * 0.4 + o.seed) * 0.8 + o.moss * 0.5 * f)
      b.v(p, { n: n[1] < -0.2 ? [-n[0], -n[1], -n[2]] : n, c: [o.col[0] * cav, o.col[1] * cav, o.col[2] * cav], ao: 1 - m, uv: [k / (W - 1), j / H * L * 0.32 / 1], layer: o.layer, mode: MODE.bark }) }
    for (let j = 0; j < H; j++) for (let k = 0; k < W - 1; k++) { const q = base + j * W + k; b.quad(q, q + 1, q + W + 1, q + W) } }
  heads.forEach((q, k) => one(Math.cos(q.a) * T * 0.75, Math.sin(q.a) * T * 0.75, q.a, T * (4 + 3.2 * r()) * (0.6 + 0.5 * q.s) * (o.run ?? 1), T * (0.3 + 0.12 * q.s), T * (0.75 + 0.5 * q.s), (r() - 0.5) * 1.6, o.rows > 5 && k % 2 === 0))
}
/** The buttresses of a trunk, shared by its foot and its roots. */
export const heads = (n: number, at: number, seed: number) => { const r = rng(seed * 71 + 5); return Array.from({ length: n }, (_, k) => ({ a: at + k / n * 6.283 + (r() - 0.5) * 0.4, s: 0.65 + 0.6 * r(), w: 0.17 + 0.1 * r() })) }
export interface TrunkOpt { layer: number; col: V; moss: number; roots: number; rootAt: number; radius: number; ridge: number; twist: number; hollow: boolean; seed: number; sides: number; step: number; sway: (y: number) => number; /** close the top over a fork */ dome?: boolean; /** deep folds between the buttresses, high up the stem */ flute?: number; /** weathering of the ridges */ grey?: V; /** told where moss grows, so it can be given pile */ tuft?: (p: V, n: V) => void }
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const turn = (a: number) => a - Math.round(a / 6.28319) * 6.28319
/** Skins the path (rising, evenly parameterised by height) and returns nothing; the top ring is plain so a limb can take over. */
export function trunk(b: Builder, path: V[], rad: number[], o: TrunkOpt) {
  const r = rng(o.seed * 71 + 5), top = path[path.length - 1][1], y0 = path[0][1], T = o.radius, N = o.sides, ys: number[] = []; for (let y = y0 - T * 1.4; y < top - o.step * 0.4;) { ys.push(y); y += o.step * (1 + 0.55 * Math.max(0, y) / (T * 2.4 + 0.6)) } ys.push(top)
  const roots = heads(o.roots, o.rootAt, o.seed), knots = Array.from({ length: 3 }, () => ({ a: r() * 6.283, y: T * 2 + r() * Math.max(0.5, top * 0.75 - T * 2), s: T * (0.24 + 0.16 * r()) })), hol = { a: r() * 6.283, y: T * 1.9 + r() * T, s: T * 0.62 }, side = r() * 6.283
  const end = path[path.length - 1], eR = rad[rad.length - 1]; if (o.dome) ys.push(top + eR * 0.28, top + eR * 0.5, top + eR * 0.62)
  const at = (y: number): [V, number] => { let i = 0; while (i < path.length - 2 && path[i + 1][1] < y) i++; const p = path[i], q = path[i + 1], t = Math.min(1, Math.max(0, (y - p[1]) / (q[1] - p[1] || 1))); return [mix3(p, q, t), rad[i] + (rad[i + 1] - rad[i]) * t] }
  const P: V[] = [], C: V[] = [], M: number[] = []
  for (const y of ys) { const over = Math.max(0, y - top) / (eR * 0.63); let [c, R] = at(y); if (over > 0) { c = end; R = eR * Math.sqrt(Math.max(0.0001, 1 - over * over)) } const up = Math.max(0, y), low = Math.exp(-up / (T * 1.15)), fade = o.dome ? 1 - 0.5 * sm(top - T, top, y) : 1 - sm(top - T * 1.6, top, y)
    for (let k = 0; k <= N; k++) { const a = (k % N) / N * 6.28319, tw = a + y * o.twist, ca = Math.cos(tw), sa = Math.sin(tw)
      let g = 1 + 0.1 * low, but = 0; for (const q of roots) { const d = turn(a - q.a - 0.18 * Math.sin(y * 2 + q.a)) / (q.w * (1 + up * 0.35 / T)); but = Math.max(but, Math.exp(-d * d) * q.s) } g += but * (1.25 * low + 0.16 * Math.exp(-up / (T * 4))); const fold = (o.flute ?? 0) * Math.exp(-up / (T * 7)); let rib = 0; if (fold) for (const q of roots) { const d = turn(a - q.a - 0.18 * Math.sin(y * 0.5 + q.a)) / 0.3; rib = Math.max(rib, Math.exp(-d * d)) } g += fold * (rib - 0.6)
      const f = 1.7 + T * 1.6, rn = noise(ca * f + 9.1 + o.seed, sa * f + y * 0.42), ridge = 1 - Math.abs(rn * 2 - 1) * 1.7, lump = noise(ca * 1.1 + o.seed * 3, sa * 1.1 + y * 0.8) - 0.5
      let h = (ridge - 0.35) * o.ridge + lump * 0.22, cav = (0.86 + 0.3 * sm(-0.2, 0.75, ridge)) * (fold ? 1 - Math.min(0.62, fold * 2.6) * (1 - sm(0.05, 0.6, rib)) : 1)
      for (const q of knots) { const d = Math.hypot(turn(a - q.a) * R, y - q.y) / q.s; if (d < 2) { h += 0.3 * Math.exp(-d * d * 2.2) - 0.17 * Math.exp(-d * d * 14); cav *= 1 - 0.4 * Math.exp(-d * d * 12) } }
      if (o.hollow) { const d = Math.hypot(turn(a - hol.a) * R * 1.35, (y - hol.y) * 0.72) / hol.s, inn = 1 - sm(0.5, 0.88, d); h += 0.16 * Math.exp(-(((d - 1) / 0.25) ** 2)) - 0.62 * inn; cav *= 1 - 0.9 * inn }
      const face = 0.5 + 0.5 * Math.cos(a - side), n2 = noise(ca * 1.7 + 4 + o.seed, sa * 1.7 + y * 0.9) * 0.65 + noise(ca * 4 + 7, sa * 4 + y * 2.3 + o.seed) * 0.35, want = o.moss * (0.42 * Math.exp(-up / (T * 2.6 + 0.5)) + 0.42 * face * Math.exp(-up / (T * 9)) + 0.24 * but * low - 0.34 * (1 - but) * low)
      let m = sm(0.5, 0.66, n2 + want - 0.12); if (cav < 0.35) m = 0; h += m * (0.1 + 0.1 * noise(ca * 6 + 3, sa * 6 + y * 4)) * Math.min(1, 0.45 / T + 0.35)
      const rr = R * (g + h * fade * (y < 0.1 ? 0.7 : 1)); P.push([c[0] + Math.cos(a) * rr, y, c[2] + Math.sin(a) * rr]); { const w = o.grey ? sm(0.92, 1.16, cav) * (0.35 + 0.55 * sm(0.35, 0.65, n2)) : 0, q = o.grey ?? o.col; C.push([0, 1, 2].map(i => (o.col[i] + (q[i] - o.col[i]) * w) * cav) as unknown as V) }; M.push(cav < 0.35 ? 0 : sm(0.34, 0.76, n2 + want - 0.12)) } }
  const W = N + 1, H = ys.length, base = b.count, us = Math.max(1, Math.round(T * 4.2)), g = (j: number, k: number) => P[Math.min(H - 1, Math.max(0, j)) * W + ((k % N) + N) % N]
  for (let j = 0; j < H; j++) for (let k = 0; k <= N; k++) { const u = g(j, k - 1), v = g(j, k + 1), d = g(j - 1, k), t = g(j + 1, k), x = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], y = [t[0] - d[0], t[1] - d[1], t[2] - d[2]], i = j * W + k
    b.v(P[i], { n: norm([y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]), c: C[i], ao: 1 - M[i], uv: [k / N * us, ys[j] * 0.32], sway: o.sway(ys[j]), layer: o.layer, mode: MODE.bark }) }
  if (o.tuft) for (let j = 1; j < H - 1; j++) for (let k = 0; k < N; k++) { const i = j * W + k; if (M[i] > 0.4 && ys[j] > 0) { const q = P[i], z = (base + i) * 3; o.tuft([q[0] + (r() - 0.5) * 0.08, q[1] + (r() - 0.5) * 0.1, q[2] + (r() - 0.5) * 0.08], [b.n[z], b.n[z + 1], b.n[z + 2]]) } }
  for (let j = 0; j < H - 1; j++) for (let k = 0; k < N; k++) { const q = base + j * W + k; b.quad(q, q + 1, q + W + 1, q + W) }
}
