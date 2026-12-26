/** The tall and the silver plants of the salt marsh: cordgrass in stands along the creeks, sea purslane as a grey rim above them. */
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { blade as leaf } from './hero.ts'
import { L } from './paint.ts'
import { close, lods, ribbon, stem, type Plant } from './plants.ts'
const thin = (t: number) => Math.min(1, 0.6 + t * 2) * (1 - t ** 2.6 * 0.95)
/** Cordgrass: stiff upright blades standing apart, breast high to a badger, with narrow straw spikes pressed to the stalk. */
export function cordgrass(): Plant { const r = rng(7811), H = new Builder(), A = new Builder(), B = new Builder(), N = 84, R = 0.36
  for (let k = 0; k < N; k++) { const u = Math.sqrt(k / N), a = k * 2.39996 + r() * 0.7, d = u * R, len = (0.62 + 0.42 * r()) * (1.1 - 0.3 * u), old = r() < 0.18, c1 = old ? mix3(hex('#c9ab62'), hex('#b08a4c'), r()) : mix3(hex('#8ea04a'), hex('#b3b05c'), r()), o = { layer: L.solid, mode: MODE.leaf, c0: mix3(hex('#5f7038'), hex('#8a7c48'), r()), c1 }, p: V = [Math.cos(a) * d, -0.04, Math.sin(a) * d], face = a + (r() - 0.5) * 1.6, rise = 1.5 - 0.32 * u - 0.15 * r(), sag = 0.1 + 0.42 * r() ** 2
    ribbon(H, p, face, len, 0.013, rise, sag, 4, o, thin, 0.4); if (k % 2 === 0) ribbon(A, p, face, len, 0.027, rise, sag, 2, o, thin, 0.3); if (k % 9 === 0) ribbon(B, p, face, len * 1.05, 0.095, rise, sag, 1, o, thin, 0) }
  for (let k = 0; k < 9; k++) { const a = k * 2.39996 + 1, d = R * 0.8 * Math.sqrt((k + 0.5) / 9), h = 0.92 + 0.26 * r(), f: V = [Math.cos(a) * d, 0, Math.sin(a) * d], t: V = [f[0] * 1.35, h, f[2] * 1.35], c = mix3(hex('#c8a968'), hex('#a98a4e'), r()), sw = h * 0.6; for (const b of [H, A]) stem(b, f, t, 0.005, hex('#a8a05c'))
    for (const [b, n, w] of [[H, 5, 0.011], [A, 3, 0.015]] as [Builder, number, number][]) b.tube([[t[0] * 0.99, h - 0.24, t[2] * 0.99], [t[0], h - 0.12, t[2]], [t[0] * 1.02, h + 0.02, t[2] * 1.02]], [w * 0.6, w, 0.002], n, { c, mode: MODE.leaf, layer: L.solid, sway: sw })
    if (k % 2 === 0) { const q = [[-1, 0], [1, 0], [0, 1]].map(([x, y]) => B.v([t[0] + Math.cos(a) * x * 0.03, h - 0.3 + 0.34 * y, t[2] + Math.sin(a) * x * 0.03], { n: [0, 1, 0], c, mode: MODE.leaf, layer: L.solid, sway: sw })); B.tri(q[0], q[1], q[2]) } }
  return close(H, 5, { lods: lods(A, B, 14, 110), radius: 0.8, bend: 0.9 }) }
/** Sea purslane: a low spreading bush of mealy, silver, spoon-shaped leaves in pairs. */
export function purslane(): Plant { const r = rng(7812), H = new Builder(), A = new Builder(), B = new Builder(), RX = 0.55, HY = 0.36, n = 46, lo = hex('#6f8374'), hi = hex('#a5b59b'), pale = hex('#bccab0')
  for (let k = 0; k < n; k++) { const y = 1 - (k + 0.5) / n, m = Math.sqrt(1 - y * y), a = k * 2.39996 + r() * 0.4, lump = 0.86 + 0.24 * Math.sin(a * 3 + y * 4), D = norm([Math.cos(a) * m, y + 0.35, Math.sin(a) * m]), p: V = [Math.cos(a) * m * RX * lump, Math.max(0.03, y * HY * lump), Math.sin(a) * m * RX * lump], ao = 0.6 + 0.35 * y, tone = mix3(lo, hi, 0.25 + 0.55 * y + 0.25 * r()), U = norm([-Math.sin(a), 0.1, Math.cos(a)]), W = norm([D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]])
    stem(H, [p[0] * 0.35, 0, p[2] * 0.35], [p[0] + D[0] * 0.1, p[1] + D[1] * 0.1, p[2] + D[2] * 0.1], 0.004, hex('#8d7f62'))
    for (let j = 0; j < 9; j++) { const g = j * 1.5708 + (j >> 2) * 0.785 + k, up = (j >> 1) * 0.026, O = norm([(U[0] * Math.cos(g) + W[0] * Math.sin(g)) + D[0] * (0.35 + j * 0.06), (U[1] * Math.cos(g) + W[1] * Math.sin(g)) + D[1] * (0.35 + j * 0.06), (U[2] * Math.cos(g) + W[2] * Math.sin(g)) + D[2] * (0.35 + j * 0.06)]), q: V = [p[0] + D[0] * up, p[1] + D[1] * up, p[2] + D[2] * up], c1 = mix3(tone, pale, 0.15 + j * 0.06), o = { c0: mix3(tone, lo, 0.4), c1, mode: MODE.leaf, sway: 0.03, ao0: ao }
      leaf(H, q, O, D, { ...o, len: 0.085 - j * 0.004, wid: 0.032, e0: 0.4, e1: 0, seg: 3, across: 1, prof: t => 0.25 + 0.75 * Math.sin(Math.min(1, t * 0.95 + 0.03) ** 1.5 * 2.9) }); if (j % 2 === 0) leaf(A, q, O, D, { ...o, len: 0.12, wid: 0.055, e0: 0.4, e1: 0, seg: 1, across: 1, prof: t => t > 0.5 ? 0.5 : 0.9 }) }
    for (let j = 0; j < 2; j++) { const g = r() * 6.28, O = norm([U[0] * Math.cos(g) + W[0] * Math.sin(g) + D[0] * 0.5, U[1] * Math.cos(g) + W[1] * Math.sin(g) + D[1] * 0.5, U[2] * Math.cos(g) + W[2] * Math.sin(g) + D[2] * 0.5]); leaf(B, [p[0] - O[0] * 0.08, Math.max(0, p[1] - O[1] * 0.06), p[2] - O[2] * 0.08], O, D, { len: 0.21, wid: 0.1, e0: 0.2, e1: -0.2, seg: 1, across: 1, c0: mix3(tone, hi, 0.3), c1: mix3(tone, hi, 0.6), mode: MODE.leaf, sway: 0.02, ao0: ao, prof: t => t > 0.5 ? 0.4 : 0.85 }) } }
  // a dark inside, so that the ground does not show through
  for (const b of [H, A, B]) b.tube([[0, -0.05, 0], [0, HY * 0.35, 0], [0, HY * 0.78, 0]], [RX * 0.72, RX * 0.7, RX * 0.2], b === B ? 6 : 9, { c: mix3(lo, hi, 0.25), mode: MODE.leaf, layer: L.solid, ao: 0.7 })
  return close(H, 4, { lods: lods(A, B, 11, 90), radius: 0.7, bend: 0.25 }) }
export const marshPlants = (): Record<string, Plant> => ({ cordgrass: cordgrass(), purslane: purslane() })
