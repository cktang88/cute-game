/** Four ear cuffs. They hold on to the edge of an ear, and need no hole in it. The edge runs up through the middle; the front is +z; they are open behind. */
import * as THREE from 'three'
import { Smith, V, type Stone } from '../smith.ts'
import type { Piece } from '../spec.ts'
import { EYE, F, LOW, UP, at, carve, hangStone, strand } from './parts.ts'
import { foot, kit, most, sheet, trial, type Pin } from './pin.ts'

const R = 0.17, OPEN = 0.62, W = EYE * 0.32
const P = (a: number, y: number, r = R) => V(Math.sin(a) * r, y, Math.cos(a) * r)
interface Cuff extends Pin { /** an open ring at height `y`, with a ball at each end */ ring: (y: number, r: number, twist?: boolean, tilt?: number) => void; /** a stone on the front, at height `y` */ gem: (g: Stone, y: number, r: number, a?: number, tall?: number) => void }
const CUFFS: Record<string, (c: Cuff) => void> = {
  wrap(c) {
    const { s, st, n, z } = c, m = 3, r = z(0.05, 0.066, 0.086, 0.112), gap = z(0.062, 0.082, 0.1, 0.12), y0 = -(m - 1) / 2 * gap; for (let i = 0; i < m; i++) c.ring(y0 + i * gap, z(0.013, 0.0145, 0.0165, 0.019), i % 2 === (m === 3 ? 0 : 1)); for (const a of [-1.9, -0.95, 0, 0.95, 1.9]) s.wire([P(a, y0), P(a, -y0)], 0.0105, { seg: 3, wood: true })
    c.gem(st[0], 0, r); for (let i = 1; i < n; i++) { const k = i % 2 ? 1 : -1, j = (i + 1) >> 1; s.fit(q => c.gem(st[i], 0, r * (0.62 - 0.06 * j), k * (0.36 + r * 2.6 + (j - 1) * 0.55 + q * 0.03)), 10) }
    if (n < 2) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) trial(s, () => s.pearl(P(k * (0.62 + i * 0.27), 0, R + 0.019), 0.018 - i * 0.002), 1)
  },
  vine(c) {
    const { s, st, n, z, d } = c, H = z(0.15, 0.2, 0.26, 0.33), r = z(0.042, 0.054, 0.068, 0.086); c.ring(-H * 0.55, 0.0145); c.ring(H * 0.45, 0.0125); const X = (y: number) => 0.045 * Math.sin(y / H * 3.1), at0 = (y: number) => V(X(y), y, R + 0.004); s.wire(Array.from({ length: 15 }, (_, i) => at0(-H + i / 14 * H * 2)), 0.0145, { seg: 50, taper: 0.2, wood: true })
    const m = Math.max(3, n), ys = Array.from({ length: m }, (_, i) => -H * 0.62 + i / (m - 1) * H * 1.36), q = Math.min(r, H * 1.36 / (m - 1) * (m > 4 ? 0.35 : 0.42)); const sm = m > 4 ? 0.021 : 0.0155;; for (let i = 0; i < m; i++) { const g = i === m >> 1 ? st[0] : c.pick(i < m >> 1 ? i + 1 : i), p = at0(ys[i]), k = (i === m >> 1 ? 1 : 0.76) * q * 0.1 / most(s, g, 0.1); foot(s, g, k, p, sm); s.set(g, p.clone().setZ(p.z + sm + s.base(g, k) - 0.0018), F, k, V(0, 1, 0), { back: true }) }
    for (let i = 0; i <= m; i++) for (const e of [-1, 1]) { const y = -H * 0.62 + (i - 0.5) / (m - 1) * H * 1.36; trial(s, j => { const p = at0(Math.min(H * 0.92, y + j * 0.006)), M = at(p.x, p.y, p.z, e > 0 ? 0.5 : Math.PI - 0.5); if (carve(d) && d !== 'leaf') s.ornament(d, z(0.075, 0.095, 0.12, 0.15), M, 0.0085); else s.enamel(() => s.leaf(z(0.075, 0.095, 0.12, 0.15), M)) }, 6) }
    s.bead(at0(H), 0.0165); s.bead(at0(-H), 0.0165)
  },
  drops(c) {
    const { s, st, n, z, d } = c, r = z(0.05, 0.064, 0.082, 0.106); c.ring(0.035, 0.0145, true); c.ring(-0.035, 0.0145, true); for (const a of [-1.7, -1.1, -0.55, 0, 0.55, 1.1, 1.7]) s.wire([P(a, -0.035), P(a, 0.035)], 0.0095, { seg: 3, wood: true }); c.gem(st[0], 0, r, 0, 0.036)
    // what hangs hangs from the lower ring, longest in the middle
    const m = z(3, 5, 5, 7), low = s.reach(st[0], r, LOW); for (let i = 0; i < m; i++) { const q = i - (m - 1) / 2, a = q * z(0.5, 0.42, 0.42, 0.36), p = P(a, 0, R + (q ? 0.004 : 0.02)), e = V(p.x, q ? -0.047 - EYE : Math.min(-0.047, -low - 0.004) - EYE, p.z); if (!q) s.wire([V(0, -0.035, R), V(0, e.y + EYE, R + 0.004), V(0, e.y + EYE - 0.002, e.z)], 0.0085, { seg: 8, wood: true }); s.eye(e, F, EYE, W); const g = !q ? null : st[Math.abs(q) * 2 - (q > 0 ? 1 : 0)] ?? null
      if (!q && d === 'knot') s.silkDrop(e, 0.034, 0.18, EYE); else if (!q && n > 1) hangStone(s, e, c.pick(1), z(0.041, 0.041, 0.042, 0.043), {}); else if (g && g !== st[1]) hangStone(s, e, g, z(0.0215, 0.0215, 0.0225, 0.0235), { tips: [[LOW, 0.009]] }); else strand(s, e, [['bead', 0.007], ...Array.from({ length: z(3, 4, 5, 6) - Math.min(2, Math.abs(q)) }, () => ['pearl', 0.0125] as ['pearl', number]), ['bead', 0.0085]]) }
  },
  wing(c) {
    const { s, st, n, z } = c, L = z(0.2, 0.27, 0.35, 0.45), r = z(0.045, 0.058, 0.074, 0.095), O = R + 0.006; c.ring(-0.04, 0.0145); c.ring(0.05, 0.0135); const m = z(4, 5, 6, 6), root = V(0.0, -0.05, O)
    // feathers one over another, each a little higher and a little further back
    for (let i = 0; i < m; i++) { const a = 0.5 + i / (m - 1) * 1.15, l = L * (0.66 + 0.34 * Math.sin((i + 0.6) / m * Math.PI * 0.72)), w = L * 0.082, M = new THREE.Matrix4().makeRotationZ(a).setPosition(root.x, root.y, root.z + i * 0.0045); s.enamel(() => { sheet(s, [V(0, -w * 0.5, 0), V(l * 0.4, -w, 0), V(l * 0.82, -w * 0.8, 0), V(l, 0, 0), V(l * 0.8, w * 0.7, 0), V(l * 0.4, w, 0), V(0, w * 0.5, 0)], 0.016, -0.008, { m: M, bevel: 0.007, n: 44 }) }); s.wire([V(0, 0, 0.0085), V(l * 0.55, -w * 0.12, 0.0085), V(l * 0.95, 0, 0.0085)], 0.0042, { m: M, seg: 10, taper: 0.3, wood: true }) }
    s.wire([P(0, -0.04), V(0, -0.045, O + 0.02)], 0.0155, { seg: 3, wood: true }); s.wire([P(0.02, 0.05), V(0.05, 0.05, O + 0.004)], 0.012, { seg: 3, wood: true }); const h = O + m * 0.0045 + 0.01, q = r / most(s, st[0], 0.1) * 0.1; foot(s, st[0], q, V(0, -0.05, O - 0.006), h - O + 0.006); s.set(st[0], V(0, -0.05, h + s.base(st[0], q) - 0.0018), F, q, V(0, 1, 0), { back: true })
    for (let i = 1; i < n; i++) s.fit(j => { const a = -0.1 - i * 0.52 - j * 0.02, g = st[i], w = r * (0.5 - i * 0.03) / most(s, g, 0.1) * 0.1, D = r * 1.86 + j * 0.006, e = V(Math.cos(a) * D, -0.05 + Math.sin(a) * D, O - 0.006); s.wire([V(0, -0.05, O - 0.006), e], 0.0095, { seg: 4, wood: true }); foot(s, g, w, e, 0.021); s.set(g, e.clone().setZ(e.z + 0.021 + s.base(g, w) - 0.0018), F, w, V(Math.cos(a), Math.sin(a), 0), { back: true }) }, 10)
  },
}
export function cuffs(s: Smith, p: Piece, st: Stone[]) {
  CUFFS[p.design!]({ ...kit(s, p, st),
    ring(y, r, twist) { const q = Array.from({ length: 41 }, (_, i) => P((i / 40 * 2 - 1) * (Math.PI - OPEN), y)); twist ? s.twist(q, r) : s.wire(q, r, { seg: 70, wood: true }); for (const e of [-1, 1]) s.bead(P(e * (Math.PI - OPEN), y), r * 1.55) },
    gem(g, y, r, a = 0, tall = 0.016) { const q = r / most(s, g, 0.1) * 0.1, o = P(a, 0, 1); s.wire([P(a, y - tall), P(a, y + tall)], 0.0115, { seg: 2, wood: true }); foot(s, g, q, P(a, y, R - 0.004), 0.0215, o); s.set(g, P(a, y, R + 0.0175 + s.base(g, q) - 0.0018), o, q, V(0, 1, 0), { back: true }) },
  })
}
void UP
