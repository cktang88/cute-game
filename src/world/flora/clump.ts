/** Shrubs as a few solid clumps: each one a closed leafy body, bright on top and dark beneath, with small leaves only where its edge meets the air. */
import type * as THREE from 'three'
import { rng } from '../layout.ts'
import { Crown, hullInto, spray, type Look, type Mass, type Skin } from './crown.ts'
import { Builder, MODE, type V } from './geo.ts'
export interface Clumps { seed: number; /** the bodies, in metres */ big: Mass[]; look: Look; /** length of a leaf spray */ leaf: number; /** length of the odd long shoot */ long?: number; /** metres between sprays */ gap: number; /** where the stems leave the ground */ foot: V; stem: number; wood: { layer: number; c: V }; sway: (y: number) => number; /** wall triangles near, far and for the shadow */ wall: [number, number, number]; /** share of the sprays kept far off, and how much larger they are */ far: [number, number]; /** small bodies at the ground that carry the shrub out into the grass, and dead leaves beneath */ skirt?: number }
export interface Clumped { near: Builder; far: Builder; shadow: Builder; /** points on the sunny tops, for flowers and fruit */ tops: Skin[] }
export function clumped(q: Clumps): Clumped {
  const r = rng(q.seed), A = new Builder(), B = new Builder(), S = new Builder(), small: Mass[] = []
  const skirt = q.skirt ?? 0; if (skirt) { const own = q.big.slice(), low = own.filter(m => m.p[1] - m.r * m.q < 0.45); for (let k = 0; k < skirt; k++) { const m = low[k % low.length], a = Math.atan2(m.p[2], m.p[0]) + (r() - 0.5) * 2.4, R = 0.26 + 0.2 * r(), d = m.r * (0.78 + 0.35 * r()); q = { ...q, big: [...q.big, { p: [m.p[0] + Math.cos(a) * d, R * 0.35, m.p[2] + Math.sin(a) * d], r: R, q: 0.8 }] } } }
  // Lesser bumps ride on each body, so its outline is round but never a ball.
  for (const m of q.big) for (let k = 0; k < 6; k++) { const a = k * 2.39996 + r() * 1.5, u = -0.35 + 1.25 * r(), w = Math.sqrt(1 - u * u), R = m.r * (0.3 + 0.22 * r()); small.push({ p: [m.p[0] + Math.cos(a) * w * m.r * 0.8, m.p[1] + u * m.r * m.q * 0.8, m.p[2] + Math.sin(a) * w * m.r * 0.8], r: R, q: 0.85 }) }
  const R = Math.max(...q.big.map(m => m.r)), C = new Crown([...q.big, ...small], q.big, R * 0.12, R * 0.07, q.seed), y0 = C.lo[1], y1 = C.hi[1]
  // Light belongs to the clump first and to the whole shrub second: that is what separates one body from its neighbour.
  const open = C.open.bind(C); C.open = (p, n) => { const o = open(p, n); let best = 9, h = 0; for (const m of q.big) { const d = Math.hypot(p[0] - m.p[0], (p[1] - m.p[1]) / m.q, p[2] - m.p[2]) / m.r; if (d < best) { best = d; h = (p[1] - m.p[1]) / (m.r * m.q) } }
    const top = Math.min(1, Math.max(0, h * 0.62 + 0.5)), t = top * top * (3 - 2 * top), low = Math.min(1, Math.max(0, (p[1] - y0) / (y1 - y0) * 1.5)); return [o[0], o[1] * 0.6 + (t - 0.32) * 1.15, o[2], Math.min(1, 0.2 + (0.3 + 0.7 * o[3]) * (0.34 + 0.66 * t) * (0.72 + 0.28 * low))] }
  const pts = C.skin(q.gap, r)
  hullInto(A, C, Math.sqrt(2.3 * pts.length * q.gap * q.gap * 1.25 / q.wall[0]), q.leaf * 0.42, q.look, q.sway, 10); hullInto(B, C, Math.sqrt(2.3 * pts.length * q.gap * q.gap * 1.25 / q.wall[1]), q.leaf * 0.1, q.look, q.sway, 6); hullInto(S, C, Math.sqrt(2.3 * pts.length * q.gap * q.gap * 1.25 / q.wall[2]), 0.05, q.look, q.sway, 4)
  // The core lies in the shade of the leaves before it, so it is never read as a surface.
  for (const [b, f] of [[A, 0.6], [B, 0.72]] as [Builder, number][]) for (let i = 3; i < b.d.length; i += 4) if (b.d[i] >= MODE.hull && b.d[i] < MODE.hull + 1) for (let k = 0; k < 4; k++) b.c[i - 3 + k] *= f
  for (const p of pts) { spray(A, p, q.leaf, q.look, q.sway(p.p[1])); if (p.n[1] > -0.4) { const k = q.leaf * 0.34, a = p.roll * 40, s: Skin = { ...p, p: [p.p[0] - p.n[0] * k + Math.cos(a) * q.gap * 0.5, p.p[1] - p.n[1] * k, p.p[2] - p.n[2] * k + Math.sin(a) * q.gap * 0.5], o: [p.o[0], p.o[1] - 0.18, p.o[2], p.o[3] * 0.72], roll: (p.roll * 7.7) % 1 }; spray(A, s, q.leaf * 1.12, q.look, q.sway(p.p[1])) }
    // Now and then a shoot of this year stands clear of the body.
    if (q.long && p.n[1] > 0.1 && p.rank > 0.93) for (const b of [A, B]) spray(b, { ...p, size: 1, o: [p.o[0], p.o[1] + 0.1, p.o[2], Math.min(1, p.o[3] + 0.1)] }, q.long, { ...q.look, stand: 1.5, aspect: 0.5 }, q.sway(p.p[1]) + 0.03)
    if (p.rank < q.far[0]) spray(B, p, q.leaf * q.far[1], q.look, q.sway(p.p[1])) }
  // Stems: one to each body, seen only where the skirts lift.
  q.big.forEach((m, k) => { if (m.r < 0.47 && m.p[1] < 0.3) return; const a = k * 2.4, f: V = [q.foot[0] + Math.cos(a) * q.stem * 2.5 + m.p[0] * 0.16, q.foot[1] - 0.25, q.foot[2] + Math.sin(a) * q.stem * 2.5 + m.p[2] * 0.16], P: V[] = [0, 0.35, 0.7, 1].map(t => [f[0] + (m.p[0] - f[0]) * t ** 1.4, f[1] + (m.p[1] - f[1]) * t, f[2] + (m.p[2] - f[2]) * t ** 1.4]), w = q.stem * (0.7 + 0.5 * r()), o = { layer: q.wood.layer, mode: MODE.bark, c: q.wood.c }, sw = { sway: (p: V) => q.sway(p[1]), uvScale: 0.32 }
    A.tube(P, [w, w * 0.8, w * 0.6, w * 0.3], 6, o, sw); B.tube([P[0], P[2], P[3]], [w, w * 0.6, w * 0.3], 3, o, sw) })
  if (skirt) for (let k = 0; k < 46; k++) { const m = q.big[k % q.big.length], a = k * 2.4, d = m.r * Math.sqrt(r()), p: V = [m.p[0] * 0.8 + Math.cos(a) * d, 0.05 + 0.03 * r(), m.p[2] * 0.8 + Math.sin(a) * d]; spray(A, { ...pts[0], p, n: [0, 1, 0], o: [0, 0.25, 0, 0.55], roll: r(), size: 1 }, 0.24, { ...q.look, kind: 6, stand: 0.12, hang: 0 }, 0) }
  return { near: A, far: B, shadow: S, tops: pts.filter(p => p.n[1] > 0.35 && p.o[3] > 0.45) }
}
export const grownOf = (c: Clumped): { lods: THREE.BufferGeometry[]; shadow: THREE.BufferGeometry } => ({ lods: [c.near.build(), c.far.build()], shadow: c.shadow.build() })
