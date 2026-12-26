/** Fifteen rings. The finger goes along z through the origin; the top is +y; `th` is measured round from the top, to the right. */
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { outward, polished, Smith, V, WOOD, circle, type Stone } from '../smith.ts'
import { isRound } from '../gems.ts'
import { SIZES, type Detail, type Gem, type Piece } from '../spec.ts'
import { F, UP, carve, flower, over, wide } from './parts.ts'

const P = Math.PI, R0 = 0.324, step = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q) }
/** Enamel to sit beside each stone. */
const PAINT: Record<Gem, string[]> = { quartz: ['#2f5d50', '#3f7a66', '#234a45'], amber: ['#7c1f2a', '#a32f35', '#5e1622'], amethyst: ['#e2d3ae', '#efe3c4', '#d3bd90'], aquamarine: ['#0f3a66', '#1a5588', '#0c2c55'], emerald: ['#8c2330', '#b0353c', '#6d1a2a'], moonstone: ['#22406e', '#35608f', '#182f58'], sunopal: ['#12605f', '#1f8280', '#0d4a50'], jade: ['#87202a', '#aa3036', '#681822'], pearl: ['#22406e', '#35608f', '#182f58'], seaglass: ['#e2d3ae', '#efe3c4', '#d3bd90'], carnelian: ['#12605f', '#1f8280', '#0d4a50'], malachite: ['#e2d3ae', '#efe3c4', '#d3bd90'] }
interface Ring { s: Smith; p: Piece; st: Stone[]; n: number; d: Detail; z: <T>(...v: [T, T, T, T]) => T; grass: boolean
  /** the outside of the band, round from the top */ top: (th: number) => number
  /** half as wide as the band is there */ half: (th: number) => number
  /** how far a stone may sink into the band */ dip: number
  /** half as wide as `w`, as thick as `h`, both by how far round it is; from `a` to `b` if it is open; nothing higher than `lid` */
  band: (w: (th: number) => number, h: (th: number) => number, o?: { a?: number; b?: number; lid?: number; solid?: boolean }) => void
  /** a stone on its own foot */ put: (g: Stone, th: number, r: number, zz?: number, up?: number) => void
  /** ornaments lying along both shoulders */ shoulders: (edge: number, L: number, w?: number) => void
  /** stones in a row, middle first, touching but for a hair */ row: (list: (i: number) => Stone, m: number, size: (i: number) => number) => number }
const at3 = (th: number, q: number, z = 0) => V(Math.sin(th) * q, Math.cos(th) * q, z), out = (th: number) => V(Math.sin(th), Math.cos(th), 0)
/** From lying down, facing +z, to facing up at height y. */
const rise = (y: number) => new THREE.Matrix4().makeRotationX(-P / 2).setPosition(0, y, 0)
/** An open basket from the band up to a round of radius `r` at height `y`. */
function basket(c: Ring, r: number, y: number, legs: number) {
  const { s } = c, y0 = c.top(0) - 0.012, w = 0.0125; s.wire(circle(40, t => V(Math.cos(t) * r, y, Math.sin(t) * r)), w, { closed: true, wood: true })
  for (let i = 0; i < legs; i++) { const a = (i + 0.5) / legs * P * 2, k = Math.cos(a), q = Math.sin(a), f = Math.min(0.06, r * 0.4); s.wire([V(k * f, y0 - 0.004, q * Math.min(f, 0.03)), V(k * (f + r * 0.2), y0 + (y - y0) * 0.4, q * (f * 0.7 + r * 0.25)), V(k * r, y, q * r)], w * 0.9, { seg: 14, wood: true }) }
  if (y - y0 > 0.09) { const q = (r + 0.06) * 0.56; s.wire(circle(36, t => V(Math.cos(t) * q, y0 + (y - y0) * 0.55, Math.sin(t) * q)), w * 0.75, { closed: true, wood: true }) }
}
const mirror = (st: Stone[], i: number, mid: number) => st[Math.abs(i - mid) % st.length]

const RINGS: Record<string, (c: Ring) => void> = {
  solitaire(c) {
    const { s, st, d, z } = c, r = z(0.12, 0.16, 0.2, 0.24); c.band(th => 0.03 + z(0.03, 0.04, 0.05, 0.06) * step(Math.cos(th) * 1.15), th => z(0.044, 0.048, 0.054, 0.06) + 0.012 * step(Math.cos(th))); c.put(st[0], 0, r)
    // a small arch on each shoulder, with a grain standing in it
    const e = 0.2 + z(0, 0.02, 0.05, 0.09); for (const k of [-1, 1]) s.fit(i => { const a = e + i * 0.04, b = a + 0.42, T = (th: number, h: number) => at3(k * th, c.top(th) - 0.006 + h); s.wire([T(a, 0), T(a + 0.05, 0.05), T(a + 0.17, 0.055), T(b - 0.04, 0.012), T(b, -0.012)], 0.0125, { seg: 24, wood: true }); s.bead(T(a + 0.13, 0.021), 0.0235) }, 10)
    if (carve(d) || d === 'knot') c.shoulders(e + 0.5, 0.26)
  },
  trilogy(c) {
    const { st, z, n } = c, r = z(0.1, 0.132, 0.165, 0.2); c.band(th => 0.034 + z(0.03, 0.04, 0.052, 0.064) * step(Math.cos(th) * 1.3), () => z(0.05, 0.056, 0.064, 0.072)); const e = c.row(i => i ? st[n > 1 ? 1 + (n > 2 && i < 0 ? 1 : 0) : 0] : st[0], 3, i => i ? r * 0.76 : r); c.shoulders(e + 0.1, 0.26)
  },
  half(c) {
    const { s, st, z } = c, m = z(5, 7, 7, 9), span = z(1.5, 1.9, 2.5, 3.0), mid = (m - 1) / 2, w = Math.max(...st.map(g => Math.max(wide(s, g, 0.1), s.reach(g, 0.1, UP) * 0.95))) / 0.1, r = span * 0.44 / m / 2 / w; c.band(th => 0.036 + r * 0.55 * step(1.6 - Math.abs(th) / (span / 2) * 0.9), () => 0.055)
    const e = c.row(i => mirror(st, i + mid, mid), m, () => r); for (const k of [-1, 1]) { const q = [0, 0.09, 0.17]; q.forEach((x, i) => { const k0 = s.made.length; s.bead(at3(k * (e + 0.05 + x), c.top(e)), 0.028 - i * 0.006); if (s.clash(k0)) s.made.length = k0 }) } if (carve(c.d)) c.shoulders(e + 0.3, 0.2)
  },
  full(c) {
    const { s, st, z } = c, m = z(18, 16, 14, 12), w = Math.max(...st.map(g => wide(s, g, 0.1))) / 0.1, r = P * 0.415 / m / w * 0.97; c.band(() => 0.03 + r * 0.6, () => 0.045); c.dip = c.grass ? 0 : 0.014; for (let i = 0; i < m; i++) c.put(st[i % st.length], i / m * P * 2, r)
    const q = R0 + 0.036, Z = 0.03 + r * 0.6; for (const k of [-1, 1]) s.grains(circle(90, t => V(Math.cos(t) * q, Math.sin(t) * q, k * (Z - 0.002))), z(0.0115, 0.0125, 0.014, 0.0155), true)
  },
  signet(c) {
    const { s, st, z } = c, W = z(0.1, 0.135, 0.175, 0.22), Y = R0 + 0.084, Rt = Math.hypot(Y, W * 1.08), a = Math.atan2(W, Y); c.band(th => 0.05 + (W - 0.05) * step(1.9 - Math.abs(th) / a * 0.95), th => 0.05 + (Rt - R0 - 0.05) * step(2.1 - Math.abs(th) / a), { lid: Y, solid: true })
    const g = st[0], m = Math.max(...Array.from({ length: 12 }, (_, i) => s.reach(g, 0.1, i / 12 * P * 2))) / 0.1, r = W * 0.96 / m; s.set(g, V(0, Y + s.base(g, r) - 0.032, 0), V(0, 1, 0), r, F, { back: true })
    s.twist(circle(48, t => V(Math.cos(t) * W * 0.98, Y + 0.004, Math.sin(t) * W * 0.98)), z(0.009, 0.0105, 0.0125, 0.015), { closed: true }); if (z(0, 1, 1, 1)) s.grains(circle(60, t => V(Math.cos(t) * W * 0.8, Y + 0.004, Math.sin(t) * W * 0.8)), 0.0095, true); c.shoulders(a + 0.14, 0.3)
  },
  cluster(c) {
    const { s, st, z, n } = c, r = z(0.085, 0.108, 0.13, 0.152), y = R0 + z(0.1, 0.108, 0.118, 0.13); c.band(th => 0.036 + 0.02 * step(Math.cos(th)), () => 0.055); const k = s.made.length; const R = flower(s, V(0, 0, 0), st[0], r, st.slice(1), r * (n === 6 || n === 7 ? 0.72 : 0.52), { n: n < 4 ? z(6, 8, 8, 10) : n < 6 ? (n - 1) * 2 : n - 1 }); s.turn(k, rise(y)); basket(c, s.hub(st[0], r), y - 0.002, 6); c.shoulders(Math.atan2(R, y) * 0.55 + 0.12, 0.3)
  },
  cocktail(c) {
    const { s, st, z, n } = c, r = z(0.165, 0.21, 0.255, 0.305) * (s.worn ? 0.84 : 1), y = R0 + z(0.088, 0.092, 0.096, 0.1) + (s.worn ? 0.012 : 0), g = st[0]; c.band(th => 0.045 + 0.03 * step(Math.cos(th)), () => 0.06)
    const q = r * 0.86, q2 = r * 1.12, m = z(10, 12, 14, 16), ys = y + over(s, g, r, 0.0125) * 0.5; s.set(g, V(0, y + over(s, g, r, 0.0125), 0), V(0, 1, 0), r, F, { back: true }); const hub = s.hub(g, r); basket(c, hub, y, 6)
    if (s.worn) s.wire(circle(40, t => V(Math.cos(t) * hub * 1.02, y + 0.004, Math.sin(t) * hub * 1.02)), 0.032, { closed: true, wood: true }) // from five steps away: one stout collar
    // a skirt of petals under the stone, each with a grain at its tip
    else { s.wire(circle(48, t => V(Math.cos(t) * q, ys - 0.012, Math.sin(t) * q)), 0.01, { closed: true, wood: true }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * P * 2; s.wire([V(Math.cos(a) * hub, y, Math.sin(a) * hub), V(Math.cos(a) * q, ys - 0.012, Math.sin(a) * q)], 0.009, { seg: 4, wood: true }) }
    for (let i = 0; i < m; i++) { const a0 = i / m * P * 2, a1 = (i + 1) / m * P * 2, am = (a0 + a1) / 2; s.wire([V(Math.cos(a0) * q, ys - 0.012, Math.sin(a0) * q), V(Math.cos(a0 * 0.8 + am * 0.2) * q2 * 0.97, ys - 0.03, Math.sin(a0 * 0.8 + am * 0.2) * q2 * 0.97), V(Math.cos(am) * q2 * 1.07, ys - 0.036, Math.sin(am) * q2 * 1.07), V(Math.cos(a1 * 0.8 + am * 0.2) * q2 * 0.97, ys - 0.03, Math.sin(a1 * 0.8 + am * 0.2) * q2 * 0.97), V(Math.cos(a1) * q, ys - 0.012, Math.sin(a1) * q)], 0.0085, { seg: 16, wood: true }); s.bead(V(Math.cos(am) * q2 * 1.07, ys - 0.036, Math.sin(am) * q2 * 1.07), 0.015) } }
    let e = Math.atan2(q2, y) + 0.14; for (let i = 1; i < n; i += 2) { const r1 = z(0.055, 0.062, 0.07, 0.08) * (i > 2 ? 0.8 : 1); let used = 0; for (const k of [-1, 1]) { const h = st[k < 0 ? i : Math.min(n - 1, i + 1)], w = wide(s, h, r1) / 0.42; s.fit(j => { c.put(h, k * (e + w * 0.4 + j * 0.05), r1); used = Math.max(used, w * 1.4 + j * 0.05) }) } e += used + 0.12 } c.shoulders(e + 0.05, 0.26)
  },
  crossover(c) {
    const { s, st, z, n } = c, A = z(0.055, 0.07, 0.09, 0.115), w = z(0.022, 0.025, 0.029, 0.034), E = 1.4, q = R0 + w; c.band(th => w * 1.04 + 0.016 * step((Math.abs(th) - E) / 0.6), () => w * 2, { a: E - 0.12, b: P * 2 - E + 0.12 }); const arm = (k: number, th: number, up = 0) => Math.abs(th) > E ? at3(th, c.top(th) - w + up) : at3(th, q + up + (k > 0 ? 0.8 * w : 0) * Math.exp(-((th / 0.6) ** 2)), k * A * Math.sin(P * th / E) * (0.8 + 0.2 * Math.cos(th)))
    for (const k of [-1, 1]) { s.wire(Array.from({ length: 25 }, (_, i) => arm(k, (i / 12 - 1) * E)), w, { seg: 90 }) }
    const on = (g: Stone, k: number, th: number, r: number) => { const f = arm(k, th), u = out(th); if (g.cut === 'peace' && s.metal === 'grass') { const c0 = f.clone().addScaledVector(u, w - 0.0125), X = V(Math.cos(th), -Math.sin(th), 0), h = s.hub(g, r); s.wire(circle(24, t => c0.clone().addScaledVector(X, Math.cos(t) * h).add(V(0, 0, Math.sin(t) * h))), 0.0135, { closed: true, wood: true }); s.wire([c0.clone().add(V(0, 0, -h)), c0.clone().add(V(0, 0, h))], 0.0135, { seg: 6, wood: true }) } s.set(g, f.addScaledVector(u, w - (s.metal === 'grass' ? g.cut === 'peace' ? -0.009 : 0.006 : isRound(g.cut) ? g.cut === 'peace' ? 0.009 : 0.006 : 0.0095) + s.seat(g, r)), u, r, F, { foot: true }) }, r = z(0.085, 0.11, 0.14, 0.175); on(st[0], 1, 0, r); let e = 0.32
    for (let i = 1; i < Math.max(n, 3); i += 2) { const r1 = r * (i > 1 ? 0.42 : 0.52), far = s.fit(j => { let m = 0; for (const k of [-1, 1]) { const g = st[n < 2 ? 0 : k < 0 ? i : Math.min(n - 1, i + 1)] ?? st[0], th = e + wide(s, g, r1) / 0.45 + j * 0.045; on(g, 1, k * th, r1); m = Math.max(m, th + wide(s, g, r1) / 0.45) } return m }); e = far + 0.03 }
    if (z(0, 1, 1, 1)) for (const k of [-1, 1]) s.grains(Array.from({ length: 25 }, (_, i) => arm(k, (i / 12 - 1) * (E - 0.15), w * 0.97)), w * 0.36)
    if (carve(c.d)) for (const k of [-1, 1]) s.fit(i => { const th = k * (0.5 + i * 0.06), f = arm(-1, th, w * 0.8), T = arm(-1, th + k * 0.02, w * 0.8).sub(f).normalize(), u = out(th); s.ornament(c.d, 0.2, new THREE.Matrix4().makeBasis(T, new THREE.Vector3().crossVectors(u, T).normalize(), u).setPosition(f), 0.015) })
  },
  open(c) {
    const { s, st, z, n } = c, G = z(0.26, 0.32, 0.4, 0.48), r = z(0.085, 0.112, 0.145, 0.185), flare = (th: number) => step(1.3 - (Math.abs(th) - G) / 0.7); c.band(th => 0.034 + z(0.012, 0.02, 0.03, 0.04) * flare(th), () => z(0.055, 0.06, 0.066, 0.075), { a: G, b: P * 2 - G }); let e = 0
    for (const k of [-1, 1]) if (k > 0 && !st[1]) { const b = z(0.03, 0.034, 0.038, 0.044); s.bead(at3(k * G, R0 + b), b) }
    s.fit(j => { for (const [k, g, q] of [[-1, st[0], r], [1, st[1], r * 0.78]] as const) { const th = k * (G + 0.02 + j * 0.05); if (g) { c.put(g, th, q); e = Math.max(e, Math.abs(th) + wide(s, g, q) / 0.45) } else { const u = c.top(G), f = at3(th, u + q * 0.82); s.bead(at3(th, u + q * 0.08), q * 0.33); s.pearl(f, q * 0.86); s.grains(circle(18, t => at3(th, u + q * 0.16).add(V(Math.cos(t) * Math.cos(th), -Math.cos(t) * Math.sin(th), Math.sin(t)).multiplyScalar(q * 0.55))), 0.0125, true) } } })
    for (let i = 2; i < n; i++) { const k = i % 2 ? 1 : -1, r1 = r * 0.5; s.fit(j => c.put(st[i], k * (e + 0.12 + wide(s, st[i], r1) / 0.45 + j * 0.05), r1)) } if (n > 2) e += 0.4
    c.shoulders(e + 0.1, 0.25)
  },
  stack(c) {
    const { s, st, z, n } = c, w = z(0.024, 0.027, 0.031, 0.036), g = w * 2 + z(0.012, 0.016, 0.02, 0.026), r = z(0.075, 0.1, 0.13, 0.165); c.band(() => w, () => 0.05); c.dip = c.grass || st[0].cut === 'gourd' ? 0 : 0.012; c.put(st[0], 0, r)
    const k0 = R0 + 0.026; s.wire(circle(60, t => V(Math.cos(t) * k0, Math.sin(t) * k0, -g)), 0.02, { closed: true, wood: true }); s.grains(circle(80, t => V(Math.cos(t) * (k0 + 0.022), Math.sin(t) * (k0 + 0.022), -g)), w * 0.72, true); const kt = R0 + w * 1.08; s.twist(circle(80, t => V(Math.cos(t) * kt, Math.sin(t) * kt, g)), w * 0.98, { closed: true })
    for (const th of [P, P - 0.24, P + 0.24]) for (const k of [-1, 1]) s.bead(at3(th, R0 + 0.025, k * g / 2), g * 0.36)
    // smaller stones sit on the outer two, out of the way of the middle one
    for (let i = 1; i < Math.max(n, 3); i++) { const h = st[i] ?? (n > 1 ? st[1] : null), k = i % 2 ? -1 : 1, r1 = r * (i > 2 ? 0.4 : 0.48), up = R0 + (k < 0 ? 0.044 + w * 0.6 : 0.026 + w * 0.7); s.fit(j => { const th = k * (0.3 + (i > 2 ? 0.42 : 0) + r * 1.1 + j * 0.05), f = at3(th, up, k * g), u = out(th); if (h) s.set(h, f.addScaledVector(u, s.seat(h, r1)), u, r1, F, { foot: true }); else { s.bead(f, 0.026); s.pearl(f.addScaledVector(u, 0.038), 0.034) } }) }
    if (carve(c.d)) c.shoulders(0.62 + r * 1.2, 0.2)
  },
  toi(c) {
    const { s, st, z } = c, w = z(0.028, 0.032, 0.036, 0.042), q = R0 + w, r = z(0.095, 0.125, 0.16, 0.205), a = st[0], b = st[1]
    // one bar of metal goes round and passes itself at the top; each end holds up a stone
    const e = s.fit(j => { const D = (wide(s, a, r) + wide(s, b, r * 0.92)) * 0.44 + j * 0.012, zz = z(0.05, 0.06, 0.075, 0.095), th = Math.asin(Math.min(0.9, D / (q + 0.15))), T = P * 2 + th * 2, path = (u: number) => { const k = u * T, side = -zz * (1 - step(k / 1.3)) + zz * step((k - T + 1.3) / 1.3); return at3(-th + k, q, side) }; s.wire(Array.from({ length: 61 }, (_, i) => path(i / 60)), w, { seg: 120 })
      for (const [g, k, R] of [[a, -1, r], [b, 1, r * 0.92]] as const) { const u = out(k * th * 0.8), f = at3(k * th, q, k * zz); s.set(g, f.addScaledVector(u, w - 0.006 + s.seat(g, R)), u, R, F, { foot: true }) } return th + r / 0.5 }, 12)
    for (const k of [-1, 1]) s.grains(circle(14, t => at3(k * (e + 0.12), q + Math.cos(t) * w).add(V(0, 0, Math.sin(t) * w))), 0.0105, true); c.shoulders(e + 0.2, 0.28)
  },
  poesy(c) {
    const { s, st, z, n } = c, w = z(0.062, 0.08, 0.102, 0.13), h = 0.036; c.band(() => w, () => h, { solid: true }); const q = R0 + h, m = z(8, 8, 7, 6) * 2; for (const k of [-1, 1]) s.twist(circle(80, t => V(Math.cos(t) * (q - 0.004), Math.sin(t) * (q - 0.004), k * w * 0.9)), z(0.0115, 0.013, 0.015, 0.018), { closed: true })
    // a vine that goes round once and meets itself
    const A = w * 0.42, vine = (th: number) => at3(th, q + 0.003, A * Math.sin(th * m / 2)); s.wire(Array.from({ length: m * 6 }, (_, i) => vine(i / (m * 6) * P * 2)), z(0.0095, 0.0105, 0.012, 0.014), { closed: true, seg: 200, wood: true })
    const r = w * z(0.62, 0.6, 0.58, 0.56), spots = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * z(0.75, 0.8, 0.85, 0.95)); spots.forEach((x, i) => { const th = spots[i] = Math.round(x / (P * 2 / m)) * P * 2 / m; c.put(st[i], th, r * (i ? 0.8 : 1), 0, z(0.012, 0.013, 0.015, 0.017)); const h = r * (i ? 0.8 : 1) * 0.6; for (const [k, y] of [[1, 0.004], [0.8, 0.016]]) s.fit(j => s.wire(circle(24, t => at3(th, c.top(th) + y - j * 0.003).add(V(Math.cos(t) * Math.cos(th), -Math.cos(t) * Math.sin(th), Math.sin(t)).multiplyScalar(h * k + j * 0.002))), 0.0085, { closed: true, wood: true }), 4) })
    for (let i = 0; i < m; i++) { const th = (i + 0.5) / m * P * 2, k = Math.sin(th * m / 2) > 0 ? -1 : 1; if (spots.some(x => Math.abs(Math.atan2(Math.sin(x - th), Math.cos(x - th))) < 0.34)) continue; const f = at3(th, q + 0.002, -k * A * 0.9), T = V(Math.cos(th), -Math.sin(th), 0), dir = V(0, 0, k).addScaledVector(T, 0.6).normalize(), u = out(th); s.enamel(() => s.leaf(w * 1.2, new THREE.Matrix4().makeBasis(dir, new THREE.Vector3().crossVectors(u, dir), u).setPosition(f.clone().addScaledVector(u, 0.005)))); s.bead(f.clone().add(V(0, 0, k * w * 0.35)).addScaledVector(T, -0.03), w * 0.13) }
  },
  coil(c) {
    const { s, st, z, n, grass: grassy } = c, w = z(0.026, 0.028, 0.03, 0.034), turns = z(1, 2, 2, 3), q = R0 + w, r = z(0.085, 0.112, 0.145, 0.18), T = turns * P * 2 + 0.75, pitch = w * 2.35, L = turns * pitch, Z = (u: number) => -L / 2 + L * u, th = (u: number) => -0.375 + T * u, N = turns * 48
    s.wire(Array.from({ length: N + 1 }, (_, i) => at3(th(i / N), q, Z(i / N))), w, { seg: turns * 90 }); for (const u of [0.06, 0.94]) for (let i = 0; i < 3; i++) { const v = u + (u < 0.5 ? 1 : -1) * i * 0.03 / turns; s.grains(circle(14, t => at3(th(v), q + Math.cos(t) * w).add(V(0, 0, Math.sin(t) * w))), 0.0095, true) }
    // held to itself at the back, where it is not seen
    for (let i = 0; i < turns; i++) s.bead(at3(P, q, Z((i * P * 2 + P + 0.375) / T) + pitch / 2 * (i + 1 < turns ? 1 : 0)), i + 1 < turns ? w * 0.7 : w * 0.9); const end = (u: number, g: Stone | null, R: number) => { const a = th(u), f = at3(a, q, Z(u)), v = out(a); if (g) s.set(g, f.addScaledVector(v, w - 0.006 + s.seat(g, R)), v, R, F, { foot: true }); else if (!grassy) { // a snake, asleep: a broad head, two eyes, and scales a little way down the neck
        const k = Math.sign(u - 0.5), X = V(Math.cos(a), -Math.sin(a), 0).multiplyScalar(k), H = w * 1.5, m = new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(v, X), v).setPosition(f.clone().addScaledVector(v, w * 0.25)); const P0: number[][] = [[-1.5, 0.5], [-0.9, 0.86], [-0.2, 1.12], [0.5, 1], [1.2, 0.72], [1.75, 0.42], [1.95, 0]]
        s.put(new THREE.LatheGeometry(new THREE.SplineCurve(P0.map(q => new THREE.Vector2(Math.max(0, q[1] * H), q[0] * H))).getPoints(26), 22).rotateZ(-P / 2).scale(1, 1, 0.68), WOOD[0], m); for (const e of [-1, 1]) { s.bead(V(0.75 * H, e * 0.62 * H, 0.42 * H), H * 0.2, m); s.wire([V(1.5 * H, e * 0.3 * H, 0.34 * H), V(0.75 * H, e * 0.45 * H, 0.62 * H), V(-0.5 * H, e * 0.3 * H, 0.72 * H)], H * 0.085, { m, seg: 14 }) }
        for (let i = 0; i < 9; i++) { const b = a - k * (0.2 + i * 0.075), g = f.z - k * (0.2 + i * 0.075) / T * L; s.wire(Array.from({ length: 7 }, (_, j) => { const t = (j / 6 - 0.5) * 2.4; return at3(b - k * 0.05 * Math.cos(t), q + Math.cos(t) * w, g + Math.sin(t) * w) }), 0.0065, { seg: 10 }) }
      } else { const S = Math.sign(Z(u)); s.wire(Array.from({ length: 22 }, (_, i) => { const t = i / 21, k = t * P * 2.7, Q = z(0.05, 0.06, 0.07, 0.085) * (1 - t * 0.75); return at3(a + (Math.sin(k) * Q) / q, q + w * 0.2 + t * 0.012, f.z + S * (z(0.05, 0.06, 0.07, 0.085) - Math.cos(k) * Q)) }), w * 0.72, { seg: 60, taper: 0.5 }) } }
    end(0.012, st[0], r); s.fit(j => end(0.988 - j * 0.008, st[1] ?? null, r * 0.72), 16); void n; if (carve(c.d)) s.fit(i => { const a = 0.55 + i * 0.07, v = out(a), f = at3(a, q + w * 0.8, Z((a + 0.375) / T)), X = V(Math.cos(a), -Math.sin(a), 0); s.ornament(c.d, 0.24, new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(v, X), v).setPosition(f), 0.016) })
  },
  dome(c) {
    const { s, st, z, n, p } = c, W = z(0.105, 0.14, 0.18, 0.23), H = z(0.06, 0.08, 0.1, 0.13), k = (th: number) => step(1.22 - Math.abs(th) / 1.25), w = (th: number) => 0.042 + (W - 0.042) * k(th), h = (th: number) => 0.046 + H * k(th); c.band(w, h, { solid: true })
    // the skin of the hill: x is -1..1 across, th along
    const S = (th: number, x: number, up = 0) => { const b = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.5)); return at3(th, R0 + h(th) * (0.5 + 0.5 * Math.pow(b, 0.8)) + up, x * w(th)) }, E = 1.02
    const patch = () => { const N = 48, M = 16, ps: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const v = S((i / N * 2 - 1) * E, (j / M * 2 - 1) * 0.86, 0.005); ps.push(v.x, v.y, v.z) } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); return g }
    if (p.finish !== 'kingfisher') s.paint = PAINT[st[0].g].map(q => new THREE.Color(q)); s.glaze = !c.grass; s.put(patch(), '#7f9a4a'); s.made[s.made.length - 1].sawn = true; s.glaze = false
    const line = (f: (t: number) => [number, number], r: number, seg = 40) => s.wire(Array.from({ length: 17 }, (_, i) => S(...f(i / 16), 0.006)), r, { seg, wood: true }), fine = z(0.0075, 0.0085, 0.0095, 0.011); for (const e of [-1, 1]) { s.twist(Array.from({ length: 25 }, (_, i) => S((i / 24 * 2 - 1) * E, e * 0.87, 0.006)), fine * 1.35); line(t => [e * E, (t * 2 - 1) * 0.87], fine * 1.4, 20) }
    const g = st[0], r = W * z(0.6, 0.56, 0.54, 0.52), y = S(0, 0).y, m = z(3, 4, 4, 5), a00 = Math.max(wide(s, g, r), s.reach(g, r, UP)) * 0.85 / y; s.set(g, V(0, y + 0.004 + s.base(g, r) - Math.min(0.07, s.base(g, r) * (isRound(g.cut) ? 0.22 : 0.5)), 0), V(0, 1, 0), r, F, { back: true })
    // scales, each a cell of its own, with a grain where they meet
    for (let i = 1; i < n; i++) { const e = i % 2 ? 1 : -1, r1 = r * (i > 2 ? 0.34 : 0.44), th = a00 + (E - a00) * (i > 2 ? 0.8 : 0.36); s.fit(j => { const u = th + j * 0.03, q = R0 + h(u); s.set(st[i], at3(e * u, q + 0.01 + s.base(st[i], r1) * (isRound(st[i].cut) ? 0.85 : 0.6)), out(e * u), r1, F, { back: true }) }) }
    for (const e of [-1, 1]) for (let i = 0; i < m; i++) { const t0 = a00 + (E - a00) * i / m, t1 = a00 + (E - a00) * (i + 1) / m, odd = i % 2; for (const q of odd ? [-0.58, 0, 0.58] : [-0.29, 0.29]) { const hw = 0.29, k0 = s.made.length; line(t => { const u = t * P; return [e * (t0 + (t1 - t0) * 1.0 * Math.sin(u)), q - Math.cos(u) * hw] }, fine * 0.8, 22); const f = S(e * (t0 + (t1 - t0) * 0.45), q, 0.008); if (z(0, 1, 1, 1)) s.bead(f, fine * 1.3); if (s.clash(k0, 0.1)) s.made.length = k0 } }
    c.shoulders(1.15, 0.22)
  },
  beads(c) {
    const { s, st, z, n } = c, b0 = z(0.04, 0.049, 0.062, 0.078), m = Math.floor(P * 2 * (R0 + b0) / (b0 * 1.98)) & ~1, Rc = R0 + b0, b = Math.sin(P / m) * Rc * 1.01; s.wire(circle(60, t => V(Math.cos(t) * Rc, Math.sin(t) * Rc, 0)), 0.013, { closed: true, wood: true })
    for (let i = 0; i < m; i++) { const th = i / m * P * 2, f = at3(th, Rc); if (i && i % 2 === 0) s.pearl(f, b); else { s.bead(f, b * (i ? 0.97 : 1)); const T = V(Math.cos(th), -Math.sin(th), 0), u = out(th); if (i) for (const e of [-0.5, 0.5]) s.grains(circle(16, t => f.clone().addScaledVector(T, e * b * 0.8).addScaledVector(u, Math.cos(t) * b * 0.9).add(V(0, 0, Math.sin(t) * b * 0.9))), b * 0.16, true) } }
    const r = z(0.095, 0.125, 0.16, 0.205); let e = 0; const on = (g: Stone, i: number, R: number) => { const th = i / m * P * 2, u = out(th); s.set(g, at3(th, Rc + b - 0.008 + s.seat(g, R)), u, R, F, { foot: true }) }; on(st[0], 0, r); for (let i = 1; i < n; i++) e = s.fit(j => { on(st[i], (i % 2 ? 1 : -1) * (2 + j), r * 0.55); return 2 + j }, 7); if (c.d !== 'plain') { c.top = () => Rc + b * 0.9; c.shoulders(((e || 2) + 1.4) / m * P * 2, 0.22) }
  },
}
export function rings(s: Smith, p: Piece, st: Stone[]) {
  const i = SIZES.indexOf(p.size ?? 'm'), z = (<T,>(...v: T[]) => v[i]) as Ring['z'], grass = p.metal === 'grass', d = p.detail
  const c: Ring = { s, p, st, n: st.length, d, z, grass, top: () => R0 + 0.05, dip: 0, half: () => 0.05,
    band(w, h, o = {}) {
      const a = o.a ?? 0, b = o.b ?? P * 2, whole = b - a > P * 2 - 0.01; if (s.worn && !o.solid) { const w0 = w, h0 = h; w = t => Math.max(w0(t) * 1.35, 0.092); h = t => h0(t) * 1.45 } c.half = w; const // on a paw the band is what one sees round the fur: broad and stout
      lid = o.lid ?? 9
      if (grass && !o.solid) { // plaits of grass side by side, tied
        const W = Math.max(w(P / 2), w(a)), m = Math.max(1, Math.round(W * 2 / 0.05)), r = 0.027, q = R0 + 0.014; for (let k = 0; k < m; k++) s.wire(Array.from({ length: 48 }, (_, j) => at3(a + (b - a) * j / (whole ? 48 : 47), q, (k - (m - 1) / 2) * 0.044)), r, { closed: whole }); c.top = () => q + r * 0.95; if (m > 1) for (let k = 0; k < 7; k++) { const th = a + (b - a) * (k + 0.5) / 7; s.wire(circle(16, t => at3(th, q + Math.sin(t) * (r * 1.02)).add(V(0, 0, Math.cos(t) * ((m - 1) * 0.022 + r * 1.15)))), 0.0075, { closed: true, wood: true }) } return
      }
      c.top = th => { const t = Math.atan2(Math.sin(th), Math.cos(th)), q = R0 + h(t); return Math.min(q, lid / Math.max(0.2, Math.cos(t)) > 0 ? lid / Math.max(0.2, Math.cos(t)) : q) }
      c.dip = Math.max(0, Math.min(...[a, 0.2, 0.6].map(t => h(t))) - 0.014)
      const N = 132, M = 20, ps: number[] = [], ix: number[] = [], pw = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e
      for (let u = 0; u <= N; u++) { const th = a + (b - a) * u / N, t = Math.atan2(Math.sin(th), Math.cos(th)), W = w(t), H = h(t); for (let j = 0; j < M; j++) { const g = j / M * P * 2, v = at3(th, R0 + H * (0.5 + 0.5 * pw(Math.sin(g), o.solid && Math.sin(g) < 0 ? 0.3 : 0.72)), W * pw(Math.cos(g), 0.62)); ps.push(v.x, Math.min(v.y, lid), v.z) } }
      for (let u = 0; u < N; u++) for (let j = 0; j < M; j++) { const q = u * M + j, r = u * M + (j + 1) % M; ix.push(q, r, q + M, r, r + M, q + M) } if (!whole) for (const [u, f] of [[0, 0], [N, 1]]) for (let j = 1; j < M - 1; j++) f ? ix.push(u * M, u * M + j, u * M + j + 1) : ix.push(u * M, u * M + j + 1, u * M + j)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); s.put(polished(toCreasedNormals(outward(g), 0.75)), WOOD[0]); s.made[s.made.length - 1].sawn = true // drilled under each stone, as a real one is
    },
    put(g, th, r, zz = 0, up = 0) { const u = out(th); s.set(g, at3(th, c.top(th) - (c.grass && isRound(g.cut) ? -0.004 : 0.006) + up - (up ? 0 : c.dip) + s.seat(g, r), zz), u, r, F, { foot: true }) },
    shoulders(edge, L) {
      if (d === 'plain') return; for (const k of [-1, 1]) s.fit(i => { const th = edge + i * 0.05, m = s.made.length; s.ornament(d, L, new THREE.Matrix4(), L * 0.07); s.bend(m, c.top(k * (th + L)) - 0.002, th, k); if (i > 12 && s.clash(m)) s.made.length = m })
    },
    row(list, m, size) {
      const mid = (m - 1) / 2, e = s.fit(j => { let far = 0; for (const k of [0, 1, -1]) { let th = 0; for (let i = k ? 1 : 0; i <= (k ? mid : 0); i++) { const g = list(k * i), r = size(k * i); if (i) { const g0 = list(k * (i - 1)), r1 = size(k * (i - 1)), q = c.top(th) + Math.min(s.seat(g0, r1), s.seat(g, r)) * 0.55; th += Math.asin(Math.min(0.95, (wide(s, g0, r1) + wide(s, g, r) + 0.006 + j * 0.006) / q)) } c.put(g, k * th, r); far = Math.max(far, th + wide(s, g, r) / (c.top(th) + 0.05)) } } return far }, 12)
      // the gallery: a rail along each side under the stones, on little posts, so that they are one thing and not several
      const R = Math.max(...Array.from({ length: Math.ceil(mid) + 1 }, (_, i) => size(i))), y = (th: number) => { const t = Math.abs(th) / e; return c.top(th) - 0.012 + Math.max(0.016, s.seat(list(0), size(0)) * 0.42 - c.dip * 0.4) * Math.sqrt(Math.max(0, 1 - t ** 4)) }, wz = (th: number) => { const t = (Math.abs(th) / e) ** 2; return (0.036 + R * 0.5) * (1 - t) + Math.min(0.036 + R * 0.3, c.half(th) * 0.72) * t }
      const k0 = s.made.length; s.fit(q => { for (const k of [-1, 1]) { s.wire(Array.from({ length: 25 }, (_, i) => { const th = (i / 12 - 1) * e; return at3(th, Math.max(R0 + 0.022, y(th) - q * 0.006), k * (wz(th) + q * 0.006 * (1 - (th / e) ** 4))) }), 0.0105, { seg: 80, wood: true }); const np = Math.max(2, Math.round(e / 0.2)) * 2; for (let i = 1; i < np; i++) { const th = (i / np * 2 - 1) * e; s.wire([at3(th, c.top(th) - 0.018, k * Math.min(c.half(th) * 0.7, (wz(th) + q * 0.006) * 0.72)), at3(th, Math.max(R0 + 0.022, y(th) - q * 0.006), k * (wz(th) + q * 0.006))], 0.008, { seg: 4, wood: true }) } } }, 16, 0.1); if (s.clash(k0)) s.made.length = k0
      return e
    } }
  RINGS[p.design!](c)
}
