/** Five longevity locks. Each is one stiff part in the front of a chain, with small bells under it. */
import * as THREE from 'three'
import { Smith, V, WOOD, circle, type Stone } from '../smith.ts'
import type { Piece } from '../spec.ts'
import { DOWN, EYE, F, LOW, UP, X, at, carve, lathe } from './parts.ts'
import { IN, W, drape, laid, type Line, type Part } from './neck.ts'
import { kit, most, sheet, trial, type Pin } from './pin.ts'

const P2 = Math.PI * 2
/** What a lock is like: draws itself with the chain at height 0, and says where the bells go. */
interface Shape { /** half as wide as the bar it hangs by */ half: number; bells: THREE.Vector3[]; }
const LOCKS: Record<string, (c: Pin) => Shape> = {
  cloud(c) {
    const { s, st, n, z, d } = c, k = z(0.74, 0.92, 1.12, 1.4), y = -0.215 * k, cs = [[-0.19, 0.075, 0.125], [0.19, 0.075, 0.125], [0, 0.13, 0.13], [-0.1, -0.02, 0.15], [0.1, -0.02, 0.15], [0, -0.13, 0.115]].map(q => q.map(v => v * k)), h = 0.05; const n0 = s.made.length; s.enamel(() => s.plate(cs, 0, 0, h, 0.0135, at(0, y, 0), true, 0.87)); s.made[n0].sawn = true; if (s.made[n0 + 2]) s.made[n0 + 2].sawn = true
    const r = 0.1 * k / most(s, st[0], 0.1) * 0.12; c.put(st[0], 0, y + 0.01 * k, h * 0.97, r); for (const e of [-1, 1]) { const g = n > 1 ? st[e > 0 || n < 3 ? 1 : 2] : null; if (g) c.put(g, e * 0.205 * k, y + 0.075 * k, h * 0.9, 0.062 * k / most(s, g, 0.1) * 0.1); else s.wire(Array.from({ length: 18 }, (_, i) => { const t = i / 17, a = 1.2 + t * 8.5, w = 0.058 * k * (1 - t * 0.82); return V(e * (0.2 * k + Math.cos(a) * w), y + 0.075 * k + Math.sin(a) * w, h * 0.96) }), 0.0062, { taper: 0.4, wood: true }) }
    for (let i = 3; i < n; i++) s.fit(j => c.put(st[i], (i === 3 ? 0 : i === 4 ? 1 : -1) * 0.12 * k * (i > 3 ? 1 + j * 0.03 : 1), y - (i === 3 ? 0.165 + j * 0.004 : 0.1) * k, h * 0.88, 0.034 * k / most(s, st[i], 0.1) * 0.1), 6); if (carve(d)) for (const e of [-1, 1]) trial(s, i => s.ornament(d, (0.135 - i * 0.005) * k, at(e * 0.125 * k, y - 0.075 * k, h * 0.95, e > 0 ? -0.35 : Math.PI + 0.35), 0.0095), 10)
    return { half: 0.245 * k, bells: [-1, 0, 1].map(e => V(e * 0.115 * k, y - (e ? 0.166 : 0.248) * k, 0)) }
  },
  gourd(c) {
    const { s, st, n, z } = c, k = z(0.72, 0.9, 1.1, 1.36), y1 = -0.13 * k, y2 = -0.345 * k, h = 0.056, n0 = s.made.length; s.enamel(() => s.plate([[0, y1, 0.098 * k], [0, y2, 0.155 * k], [0, (y1 + y2) / 2 + 0.03 * k, 0.062 * k]], 0, (y1 + y2) / 2, h, 0.0125, new THREE.Matrix4(), true, 0.88)); s.made[n0].sawn = true; if (s.made[n0 + 2]) s.made[n0 + 2].sawn = true
    c.put(st[0], 0, y2, h * 0.98, 0.092 * k / most(s, st[0], 0.1) * 0.1); const g = c.pick(1); c.put(g, 0, y1, h * 0.9, 0.055 * k / most(s, g, 0.1) * 0.1)
    // a vine from the stalk down both sides, with leaves and curls
    s.wire([V(0, y1 + 0.09 * k, 0), V(0.01 * k, -0.02 * k, 0), V(0, 0, 0)], 0.015, { seg: 6, wood: true }); for (const e of [-1, 1]) { s.wire([V(0, -0.02 * k, 0), V(e * 0.09 * k, -0.035 * k, 0.004), V(e * 0.165 * k, -0.1 * k, 0), V(e * 0.15 * k, -0.19 * k, 0), V(e * 0.105 * k, y2 + 0.11 * k, 0.012)], 0.0095, { seg: 30, wood: true }); for (const [x, yy, a, l] of [[0.165, -0.1, 0.35, 0.12], [0.155, -0.18, -0.5, 0.1]]) s.enamel(() => s.leaf(l * k, at(e * x * k, yy * k, 0, e > 0 ? a : Math.PI - a))); s.wire(Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = Math.PI * (0.9 + t * 2.6), w = 0.034 * k * (1 - t * 0.75); return V(e * (0.123 * k + Math.cos(a) * w), -0.09 * k + Math.sin(a) * w, 0.002) }), 0.0062, { taper: 0.3, wood: true })
      for (let i = 0; i < 3; i++) { const g = st[2 + i * 2 + (e > 0 ? 0 : 1)]; if (g) s.fit(j => { const a = LOW + e * (0.62 + i * 0.5 + j * 0.03); c.put(g, Math.cos(a) * 0.122 * k, y2 + Math.sin(a) * 0.122 * k, h * 0.88, 0.021 * k / most(s, g, 0.1) * 0.1) }, 5) } } void n
    return { half: 0.13 * k, bells: [-1, 0, 1].map(e => V(e * 0.1 * k, y2 - (e ? 0.12 : 0.156) * k, 0)) }
  },
  chest(c) {
    // the shape of an old padlock: a long body, two ends, and a bow over it
    const { s, st, n, z, d } = c, A = z(0.17, 0.21, 0.26, 0.32), B = A * 0.42, y = -A * 0.98, T = B * 0.62; const box = (a: number, b: number, h = 0) => circle(40, t => { const p = (q: number) => Math.sign(q) * Math.abs(q) ** 0.3; return V(p(Math.cos(t)) * a, y + p(Math.sin(t)) * b, h) }), h = sheet(s, box(A, B), T, -T / 2, { bevel: 0.02, n: 90 }); s.made[s.made.length - 1].sawn = true
    s.twist(box(A * 0.86, B * 0.8, h), 0.0085, { closed: true }); s.wire([V(-A * 0.8, y + B * 0.9, 0), V(-A * 0.8, y + B * 1.4, 0), V(-A * 0.62, -0.014, 0), V(0, 0, 0), V(A * 0.62, -0.014, 0), V(A * 0.8, y + B * 1.4, 0), V(A * 0.8, y + B * 0.9, 0)], 0.0175, { seg: 60, wood: true }); s.wire([V(-A * 1.02, 0, 0), V(A * 1.02, 0, 0)], 0.0125, { seg: 4, wood: true }); for (const e of [-1, 1]) { for (const q of [0.8, 1.02]) s.wire([V(e * A * q, y - B * 0.9, 0), V(e * A * q, y + B * 0.9, 0)], 0.0135, { seg: 3, wood: true }); s.put(new THREE.TorusGeometry(0.0185, 0.0075, 8, 20).rotateX(UP).translate(e * A * 0.8, y + B * 1.02, 0), WOOD[0]) }
    const m = n < 2 ? 1 : n < 4 ? 3 : n < 6 ? 5 : 7, r = m > 1 ? Math.min(B * 0.6, A * 0.8 / m * 1.05) : B * 0.66; for (let i = 0; i < m; i++) { const q = i - (m - 1) / 2, g = q ? c.pick(Math.abs(q) * 2 - (q > 0 ? 1 : 0)) : st[0]; c.put(g, q * r * 1.72, y, h, r * (q ? 0.74 : 0.94) / most(s, g, 0.1) * 0.1) }
    if (m < 5) for (const e of [-1, 1]) { const x = A * (m > 1 ? 0.66 : 0.52); if (carve(d)) trial(s, i => s.ornament(d, A * (0.3 - i * 0.015), at(e * (x - A * 0.16), y, h, e > 0 ? 0 : Math.PI), 0.0095), 10); else for (const f of [-1, 1]) s.wire(Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = t * 8.4, w = B * 0.24 * (1 - t * 0.8); return V(e * (x - Math.cos(a) * w), y + f * (B * 0.27 - Math.sin(a) * w), h + 0.001) }), 0.0058, { taper: 0.3, wood: true }) }
    return { half: A * 1.02, bells: [-1, 0, 1].map(e => V(e * A * 0.6, y - B, 0)) }
  },
  fish(c) {
    const { s, st, n, z } = c, A = z(0.19, 0.235, 0.29, 0.36), y = -A * 0.72, Y = (x: number) => A * 0.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x / A + 1) / 1.72)) ** 0.82) ** 0.75, bend = (x: number) => A * 0.18 * Math.cos((x / A) * 1.3), top = Array.from({ length: 9 }, (_, i) => { const x = -A * 0.985 + i / 8 * A * 1.6; return V(x, y + bend(x) + Math.max(Y(x), A * 0.05), 0) }), low = [...top].reverse().map(p => V(p.x, y + bend(p.x) - Math.max(Y(p.x), A * 0.05), 0))
    const tail = [V(A * 0.7, y + A * 0.12, 0), V(A * 1.02, y + A * 0.4, 0), V(A * 1.12, y + A * 0.3, 0), V(A * 0.92, y + A * 0.06, 0), V(A * 1.06, y - A * 0.24, 0), V(A * 0.94, y - A * 0.32, 0), V(A * 0.7, y - A * 0.02, 0)], h = sheet(s, [...top, ...tail, ...low], 0.05, -0.025, { n: 120, bevel: 0.018 }); s.made[s.made.length - 1].sawn = true
    const Q = (x: number, v: number, e = 0) => V(x * A, y + bend(x * A) + Y(x * A) * v, h + e); s.wire([Q(-0.52, 0.84), Q(-0.4, 0.45), Q(-0.38, 0), Q(-0.42, -0.45), Q(-0.55, -0.84)], 0.0085, { seg: 20, wood: true }); s.wire(circle(16, t => Q(-0.68, 0.22).add(V(Math.cos(t) * A * 0.055, Math.sin(t) * A * 0.055, 0))), 0.0062, { closed: true, wood: true }); s.bead(Q(-0.68, 0.22), A * 0.032); s.wire([V(-A * 1.0, y + bend(-A) - 0.004, h - 0.012), Q(-0.9, -0.2)], 0.0062, { seg: 4, wood: true })
    // a big stone on the flank, scales where there is none, and fins of wire
    const r = A * 0.24 / most(s, st[0], 0.1) * 0.1; c.put(st[0], -A * 0.05, y + bend(0), h, r); let used = 1; for (const [x, v] of [[0.38, 0], [0.62, 0]] as const) if (used < n) { const g = st[used++]; s.fit(j => { const p = Q(x + j * 0.01, v); c.put(g, p.x, p.y, h, A * (x > 0.5 ? 0.065 : 0.1) / most(s, g, 0.1) * 0.1) }, 6) }
    for (let i = 0; i < 6; i++) for (let j = -1; j <= 1; j++) { const x = -0.28 + i * 0.17 + (j ? 0.08 : 0), v = j * 0.56, p = Q(x, v), k0 = s.made.length; if (x > 0.66 || Y(x * A) < A * 0.12) continue; s.wire([p.clone().add(V(-A * 0.05, A * 0.06, 0)), p.clone().add(V(A * 0.03, 0, 0)), p.clone().add(V(-A * 0.05, -A * 0.06, 0))], 0.0055, { seg: 10, wood: true }); if (s.clash(k0, 0.05)) s.made.length = k0 }
    for (const [x0, f] of [[-0.2, 1], [0.05, 1], [0.3, 1], [-0.1, -1], [0.25, -1]]) { const p = Q(x0, f * 0.94); s.wire([p.clone().setZ(0), V(p.x + A * 0.09, p.y + f * A * 0.13, 0), V(p.x + A * 0.2, p.y + f * A * 0.09, 0), Q(x0 + 0.26, f * 0.92).setZ(0)], 0.0095, { seg: 16, wood: true }) } for (const f of [-1, 0, 1]) s.wire([V(A * 0.76, y + A * 0.05, h), V(A * 0.98, y + A * (0.05 + f * 0.2), h - 0.002)], 0.0055, { seg: 4, wood: true })
    for (let i = used; i < n; i++) { const a = [[-0.52, -0.38], [0.18, 0.62], [0.18, -0.62], [-0.4, 0.6]][i - used]; if (a) trial(s, j => { const p = Q(a[0] + j * 0.012, a[1]); c.put(st[i], p.x, p.y, h, A * 0.05 / most(s, st[i], 0.1) * 0.1) }, 8) }
    // held at the back and at the tail
    s.wire([V(-A * 0.62, 0, 0), V(A * 0.62, 0, 0)], 0.0125, { seg: 4, wood: true }); for (const x of [-0.44, 0.44]) s.wire([V(x * A, 0, 0), V(x * A, y + bend(x * A) + Y(x * A) - 0.01, 0)], 0.0125, { seg: 4, wood: true })
    return { half: A * 0.62, bells: [-0.32, 0, 0.32].map(x => { const p = Q(x, -1); return V(p.x, p.y + 0.002, 0) }) }
  },
  peach(c) {
    const leaf: (() => void)[] = [], { s, st, n, z, d } = c, k = z(0.74, 0.92, 1.12, 1.4), y = -0.235 * k, h = 0.05, n0 = s.made.length, S = 0.165 * k; s.enamel(() => { s.plate([[-0.062 * k, y - 0.012 * k, 0.128 * k], [0.062 * k, y - 0.012 * k, 0.128 * k], [0, y + 0.075 * k, 0.1 * k], [0, y + 0.13 * k, 0.062 * k], [0, y + 0.17 * k, 0.03 * k]], 0, y, h, 0.0125, new THREE.Matrix4(), true, 0.88) }); s.made[n0].sawn = true; if (s.made[n0 + 2]) s.made[n0 + 2].sawn = true
    s.wire([V(0, y + 0.19 * k, 0), V(0, 0, 0)], 0.0145, { seg: 3, wood: true }); c.put(st[0], 0, y + 0.0 * k, h * 0.98, 0.092 * k / most(s, st[0], 0.1) * 0.1); s.wire([V(0.012 * k, y + 0.16 * k, h * 0.8), V(-0.014 * k, y + 0.125 * k, h * 0.97), V(-0.02 * k, y + 0.1 * k, h)], 0.0062, { seg: 10, taper: 0.4, wood: true })
    // two branches with leaves, joined under the fruit, and small stones for blossom
    for (const e of [-1, 1]) { s.wire([V(0, 0, 0), V(e * 0.1 * k, -0.012 * k, 0), V(e * 0.2 * k, -0.075 * k, 0), V(e * 0.235 * k, y, 0), V(e * 0.16 * k, y - 0.13 * k, 0), V(0, y - 0.135 * k, 0)], 0.0115, { seg: 50, wood: true }); for (const [x, yy, a, l] of [[0.205, 0.145, 0.7, 0.13], [0.236, 0.02, -0.25, 0.13], [0.2, -0.085, -0.9, 0.12]]) leaf.push(() => trial(s, j => { const M = at(e * (x + j * 0.003) * k, y + (yy - j * 0.008) * k, 0, e > 0 ? a : Math.PI - a); if (carve(d) && d !== 'leaf') s.ornament(d, l * k * 0.9, M, 0.0095); else s.enamel(() => s.leaf(l * k, M)) }, 4))
      for (let i = 0; i < 3; i++) { const g = st[1 + i * 2 + (e > 0 ? 0 : 1)] ?? (n === 2 && !i ? st[1] : null), [x, yy] = [[0.186, 0.165], [0.2, -0.08], [0.09, -0.137]][i]; if (g) s.fit(j => c.put(g, e * (x + j * 0.007) * k, y + yy * k, 0.01, (i > 1 ? 0.026 : 0.036) * k / most(s, g, 0.1) * 0.1)) } } leaf.forEach(f => f()); void S
    return { half: 0.13 * k, bells: [-1, 0, 1].map(e => V(e * 0.11 * k, y - (e ? 0.146 : 0.141) * k, 0)) }
  },
}
/** A small bell with its clapper, hung from `e`. */
export function bell(s: Smith, e: THREE.Vector3, k: number) {
  s.hang(V(e.x, e.y - IN, e.z), () => { const E = s.jump(e, DOWN, X, EYE, W, EYE * 1.1, W, EYE, W), y = E.y - EYE + 0.001; s.eye(E, F, EYE, W); lathe(s, [[0, 0], [0.4, -0.05], [0.72, -0.45], [0.8, -1.1], [1.15, -1.75], [1.05, -1.82], [0.66, -1.1], [0.3, -0.3], [0, -0.25]].reverse(), k, V(E.x, y, E.z), 24); s.wire(circle(24, t => V(E.x + Math.cos(t) * k * 1.1, y - k * 1.78, E.z + Math.sin(t) * k * 1.1)), k * 0.09, { closed: true, wood: true }); s.wire([V(E.x, y - k * 0.2, E.z), V(E.x, y - k * 1.95, E.z)], 0.0036, { seg: 3, wood: true }); s.bead(V(E.x, y - k * 2.05, E.z), k * 0.34) })
}
export function locks(s: Smith, p: Piece, st: Stone[], body?: Line) {
  const c = kit(s, p, st), l = body ?? drape(0.4, 0.66), q = s.made.length; let shape = { half: 0.2, bells: [] as THREE.Vector3[] }; const u = s.units.length
  // draw it once to learn how wide it is, then lay the chain to fit
  shape = LOCKS[p.design!](c); s.made.length = q; s.units.length = u
  const h = shape.half, part: Part = { len: 2 * (h + EYE + IN), make: low => {
    const k0 = s.made.length; LOCKS[p.design!](c); const k1 = s.made.length; for (const e of [-1, 1]) { s.eye(V(e * (h + EYE), 0, 0), F, EYE, W); s.bead(V(e * h, 0, 0), 0.0145) } s.wire([V(-h, 0, 0), V(-h * 0.5, -0.004, 0), V(h * 0.5, -0.004, 0), V(h, 0, 0)], 0.0105, { seg: 12, wood: true })
    return Number.isFinite(low) ? shape.bells.map((b, i) => { const floor = (w: number) => { let y = 0; const q = V(0, 0, 0); for (const m of s.made.slice(k0, k1)) { const a = m.g.attributes.position; for (let j = 0; j < a.count; j++) { q.fromBufferAttribute(a, j); if (Math.abs(q.x - b.x) < w && Math.abs(q.z) < 0.03) y = Math.min(y, q.y) } } return y }, hi = floor(0.012), y = Math.min(floor(0.045), hi) - 0.004; s.wire([V(b.x, hi + 0.008, 0), V(b.x, y, 0)], 0.0095, { seg: 2, wood: true }); const e = V(b.x, y - EYE + 0.001, b.z); s.eye(e, F, EYE, W); return { p: e, f: () => i === 1 && p.detail === 'knot' ? s.silkDrop(V(0, 0, 0), 0.042, 0.2, EYE) : bell(s, V(0, 0, 0), c.z(0.019, 0.023, 0.028, 0.034)) } }) : []
  } }
  laid(s, l, p.chain ?? 'cable')(part); void P2
}
