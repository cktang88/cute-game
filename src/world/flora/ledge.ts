/** What hangs over the edge of a cliff ledge. Local +x points out over the drop; the root sits on the turf's rim. */
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { blade as leaf } from './hero.ts'
import { L } from './paint.ts'
import { close, lods, ribbon, stem, type Plant } from './plants.ts'

const lance = (t: number) => Math.min(1, 0.6 + t * 1.6) * (1 - t ** 2.4 * 0.96)
/** A thick bolster of grass: short and upright behind, long and combed downward where it spills over. */
export function spill(): Plant { const r = rng(910), H = new Builder(), A = new Builder(), B = new Builder(), lo = hex('#2f6a3c'), hi = hex('#8fb23c')
  for (let k = 0; k < 270; k++) { const u = r() * 2 - 1, z = u * 0.75, end = Math.sqrt(1 - u * u * 0.8), back = r(), x = (0.16 - back * 0.5) * end, over = 1 - back, a = (r() - 0.5) * (0.7 + back * 3.4), clump = 0.5 + 0.5 * Math.sin(z * 9 + 1.3) * Math.cos(z * 4.1), len = (0.17 + over * 0.2 * (0.4 + 1.1 * clump) + r() * 0.08) * (0.7 + 0.3 * end), p: V = [x, 0.02 + 0.13 * end * (1 - (back - 0.45) ** 2 * 3), z], rise = back * 1.25 + 0.15 + r() * 0.3, droop = 0.5 + over * 1.9
    const o = { layer: L.solid, mode: MODE.leaf, c0: mix3(lo, hi, 0.12 + 0.2 * r()), c1: mix3(hi, r() < 0.12 ? hex('#cdbd6a') : hex('#5f9540'), r() * 0.75) }
    ribbon(H, p, a, len, 0.03, rise, droop, 4, o, lance, 0.3); if (k % 3 === 0) ribbon(A, p, a, len * 1.08, 0.066, rise, droop, 2, o, lance, 0.25); if (k % 14 === 0) ribbon(B, p, a, len * 1.2, 0.2, rise, droop, 1, o, () => 0.8, 0) }
  return close(H, 6, { lods: lods(A, B, 26, 130), radius: 0.9, bend: 0.5 }) }

/** Ivy let down over the rim: a few strands of different length, leaves lapping like tiles, small pale ones at the growing tips. */
export function ivy(v: number): Plant { const r = rng(920 + v), H = new Builder(), A = new Builder(), B = new Builder(), wood = hex('#6b5140'), n = v ? 6 : 9
  // five points, the middle one longest
  const lobes = (t: number) => t > 0.98 ? 0.02 : [0.42, 0.98, 0.72, 0.8, 0.5, 0.26, 0.02][Math.min(6, Math.round(t * 6))]
  for (let k = 0; k < n; k++) { const z0 = (k / (n - 1) - 0.5) * (v ? 0.9 : 1.5) + (r() - 0.5) * 0.12, L0 = (v ? 0.9 : 1.3) + r() * (v ? 1.1 : 2.1) * (1 - Math.abs(k / (n - 1) - 0.45)), q = r() * 6, lean = (r() - 0.5) * 0.35
    const P = (t: number): V => { const s = t * (L0 + 0.45); if (s < 0.45) { const c = s / 0.45; return [-0.22 + c * 0.44, 0.06 + 0.07 * Math.sin(c * 3.14), z0] } const d = s - 0.45; return [0.22 + 0.07 * Math.sin(Math.min(1, d * 4) * 1.57) + 0.025 * Math.sin(d * 7 + q), 0.05 - d, z0 + lean * d + 0.05 * Math.sin(d * 5 + q)] }
    for (const [b, m, sd] of [[H, 9, 4], [A, 5, 3]] as [Builder, number, number][]) b.tube(Array.from({ length: m + 1 }, (_, i) => P(i / m)), Array.from({ length: m + 1 }, (_, i) => 0.011 - 0.008 * (i / m)), sd, { c: wood, mode: MODE.plain, layer: L.solid, ao: 0.6 })
    const count = Math.round((L0 + 0.45) / 0.07); for (let i = 0; i < count; i++) { const t = (i + 0.6 * r()) / count, p = P(t), side = i % 2 ? 1 : -1, young = t > 0.82, top = t * (L0 + 0.45) < 0.45, len = (young ? 0.085 : 0.145) * (1 - 0.25 * t) * (0.8 + 0.5 * r()), N: V = norm(top ? [0.35, 1, side * 0.3] : [1, 0.42 + 0.3 * r(), side * (0.15 + 0.35 * r())]), d0: V = [top ? 0.6 : 0.1, -1, side * (0.35 + 0.5 * r())], f = d0[0] * N[0] + d0[1] * N[1] + d0[2] * N[2], O = norm([d0[0] - N[0] * f, d0[1] - N[1] * f, d0[2] - N[2] * f])
      const c: V = [p[0] + 0.03, p[1] + 0.012, p[2] + side * (0.03 + 0.09 * r())], c1 = young ? mix3(hex('#a9c662'), hex('#7fa84a'), r()) : mix3(hex('#4f8244'), hex(r() < 0.12 ? '#8c5a4a' : '#6f9a48'), r()), c0 = mix3(hex('#2b5a38'), c1, 0.35), sway = 0.04 + 0.1 * t, ao0 = 0.5 + 0.35 * r()
      if (i % 2) stem(H, p, c, 0.0022, hex('#8a6a4c')); leaf(H, c, O, N, { len, wid: len * 1.08, e0: 0.12, e1: -0.35, cup: 0.12, seg: 6, across: 2, bare: true, c0, c1, prof: lobes, mode: MODE.leaf, ao0, sway })
      if (i % 2 === 0) leaf(A, c, O, N, { len: len * 1.45, wid: len * 1.6, e0: 0.1, e1: -0.3, seg: 3, across: 1, bare: true, c0, c1, prof: t => [0.5, 1, 0.6, 0.03][Math.round(t * 3)], mode: MODE.leaf, ao0, sway })
      if (i % 5 === 3) leaf(B, c, O, N, { len: len * 2.5, wid: len * 2.3, e0: 0, e1: -0.2, seg: 1, across: 1, bare: true, c0, c1, prof: () => 0.8, mode: MODE.leaf, ao0, sway }) } }
  return close(H, 6, { lods: lods(A, B, v ? 40 : 26, 130), radius: 2.2, bend: 0.25 }) }
