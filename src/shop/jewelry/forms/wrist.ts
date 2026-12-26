/** Ten bracelets. The wrist goes up through the middle; the front is +z. Soft ones are walked along a line, as necklaces are; stiff ones are bands. */
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { outward, polished, Smith, V, WOOD, circle, type Stone } from '../smith.ts'
import { SIZES, type Detail, type Piece } from '../spec.ts'
import { DOWN, EYE, F, LOW, UP, X, at, carve, hangStone, lathe, over, strand } from './parts.ts'
import { bell } from './lock.ts'
import { foot, sheet, trial } from './pin.ts'
import { IN, P2, W, Walk, clasp, gem, laid, lineOf, link, station, type Line, type Part } from './neck.ts'

const FLAT = 0.86, Y0 = 0.16, step = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q) }
/** Once round the wrist, `R` from the middle at the sides; from the front to the right. */
function round(R: number): Line {
  const pts = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * P2; return V(Math.sin(a) * R, Y0, Math.cos(a) * R * FLAT) }), l = lineOf(pts, true)
  l.N = u => { const t = l.P(u + 0.004).sub(l.P(u - 0.004)); return V(-t.z, 0, t.x).normalize() }; return l
}
interface Wrist { s: Smith; st: Stone[]; n: number; d: Detail; p: Piece; z: <T>(...v: [T, T, T, T]) => T; /** a line with room under it for a stone this big */ line: (r: number, deep?: number) => Line }
/** A band from `a` to `b` along a line: `prof` is its section, [up, out], times `h(u)` and `t`. */
function band(s: Smith, l: Line, a: number, b: number, prof: number[][], h: (u: number) => number, t: (u: number) => number, shut = false) {
  const N = s.far ? 36 : 110, m = prof.length, ps: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const u = a + (b - a) * i / N, p = l.P(u), n = l.N(u), H = h(u), T = t(u); for (const [y, o] of prof) ps.push(p.x + n.x * o * T, p.y + y * H, p.z + n.z * o * T) }
  for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; ix.push(q, q + 1, q + m, q + 1, q + m + 1, q + m) } if (!shut) for (const [i, f] of [[0, 1], [N, 0]]) for (let j = 1; j < m - 2; j++) f ? ix.push(i * m, i * m + j + 1, i * m + j) : ix.push(i * m, i * m + j, i * m + j + 1)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); s.put(polished(toCreasedNormals(outward(g), 0.6)), WOOD[0])
}
/** Rounded outside, flat inside. */
const DOME = [[-1, 0], [-0.99, 0.35], [-0.9, 0.62], [-0.7, 0.82], [-0.4, 0.95], [0, 1], [0.4, 0.95], [0.7, 0.82], [0.9, 0.62], [0.99, 0.35], [1, 0], [0.9, -0.18], [0, -0.22], [-0.9, -0.18], [-1, 0]]
/** Flat outside, between two raised edges. */
const TRAY = [[-1, 0], [-1, 0.85], [-0.95, 1], [-0.88, 1], [-0.84, 0.8], [-0.4, 0.8], [0, 0.8], [0.4, 0.8], [0.84, 0.8], [0.88, 1], [0.95, 1], [1, 0.85], [1, 0], [0.9, -0.15], [-0.9, -0.15], [-1, 0]]
const off = (l: Line, u: number, y: number, o: number) => { const n = l.N(u); return l.P(u).addScaledVector(n, o).setY(Y0 + y) }
const row = (l: Line, a: number, b: number, y: (u: number) => number, o: (u: number) => number, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return off(l, u, y(u), o(u)) })
/** A stone soldered to a band that is `o` thick, facing out. */
const put = (c: Wrist, l: Line, g: Stone, u: number, o: number, r: number, y = 0) => c.s.set(g, off(l, u, y, o + c.s.base(g, r) - 0.0018), l.N(u), r, V(0, 1, 0), { back: true })
/** Stones in a row from the middle out, near but not touching. Returns how far they reach. */
function along(c: Wrist, l: Line, m: number, of: (i: number) => Stone, r: (i: number) => number, o: number, gap = 0.012) {
  const { s } = c, half = (m - 1) / 2, side = (i: number, a: number) => Math.max(...[-0.6, -0.3, 0, 0.3, 0.6].map(q => s.reach(of(i), r(i), a + q) * Math.cos(q))); put(c, l, of(0), 0, o, r(0)); let far = 0
  for (const k of [-1, 1]) { let u = side(0, k > 0 ? 0 : Math.PI); for (let i = 1; i <= half; i++) { const q = k * i; u += s.fit(j => { const v = side(q, k > 0 ? Math.PI : 0) + gap + j * 0.008; put(c, l, of(q), k * (u + v), o, r(q)); return v }, 10); u += side(q, k > 0 ? 0 : Math.PI) } far = Math.max(far, u) }
  return far
}
/** Ornaments lying along the band on both sides, from `e` round from the middle. */
const sides = (c: Wrist, l: Line, e: number, L: number, o: number, r = 0.0135) => { if (c.d === 'plain') return; for (const k of [-1, 1]) c.s.fit(i => { const u = k * (e + 0.03 + i * 0.03), z = l.N(u), x = V(k * z.z, 0, -k * z.x); c.s.ornament(c.d, L, new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z).setPosition(off(l, u, 0, o)), r) }, 8) }
/** A stiff bar in the chain with an ornament along it. */
const motif = (c: Wrist, k: number, L: number): Part => { const { s, d } = c, h = L / 2 + 0.004; return { len: 2 * (h + EYE + IN), make: () => { for (const e of [-1, 1]) { s.eye(V(e * (h + EYE), 0, 0), F, EYE, W); s.bead(V(e * h, 0, 0), 0.0085) } s.wire([V(-h, 0, 0), V(h, 0, 0)], 0.0065, { seg: 3, wood: true }); s.ornament(d, L * (d === 'moons' ? 0.74 : 0.9), at(-k * L * 0.46, 0, 0.006, k > 0 ? 0 : Math.PI), 0.0098) } } }
const nth = (st: Stone[], i: number, k: number) => st.length < 2 ? st[0] : st[1 + ((i - 1) * 2 + (k > 0 ? 0 : 1)) % (st.length - 1)]

const WRISTS: Record<string, (c: Wrist) => void> = {
  bangle(c) {
    const { s, st, n, z, d } = c, l = c.line(0), h = z(0.036, 0.048, 0.064, 0.084), T = z(0.026, 0.028, 0.032, 0.036), H = l.L / 2; band(s, l, -H, H, DOME, () => h, () => T, true)
    for (const k of [-1, 1]) { s.twist(circle(90, a => off(l, a / P2 * l.L, k * h * 0.98, T * 0.42)), z(0.0085, 0.01, 0.012, 0.014), { closed: true }); s.grains(circle(120, a => off(l, a / P2 * l.L, k * h * 0.7, T * 0.84 + 0.001)), z(0.0045, 0.005, 0.006, 0.007), true) }
    const r = h * (n > 1 ? 0.98 : 1.25), e = along(c, l, n < 3 ? n * 2 - 1 : n % 2 ? n : n + 1, i => i ? nth(st, Math.abs(i), i) : st[0], i => r * (1 - 0.1 * Math.abs(i)), T); sides(c, l, e, 0.22, T, 0.012)
    // small flowers of grain all the way round, where nothing else is
    const from = e + (d === 'plain' ? 0.06 : 0.36), m = Math.max(1, Math.floor((H - from) / (h * 2.6))); for (const k of [-1, 1]) for (let i = 0; i < m; i++) { const u = k * (from + (i + 0.5) * (H - from) / m), N = l.N(u), x = V(N.z, 0, -N.x), q = h * 0.24, o = off(l, u, 0, T); for (let j = 0; j < 6; j++) { const a = j / 6 * P2; s.bead(o.clone().addScaledVector(x, Math.cos(a) * q).setY(o.y + Math.sin(a) * q).addScaledVector(N, -0.001), q * 0.42) } s.bead(o, q * 0.55); for (const e of [-1, 1]) s.wire([o.clone().addScaledVector(x, e * q * 1.6), o.clone().addScaledVector(x, e * h * 0.82)], 0.0042, { seg: 3, wood: true }) }
  },
  chain(c) {
    const { s, st, n, z, d } = c, r = z(0.056, 0.076, 0.1, 0.132), l = c.line(r); laid(s, l, c.p.chain ?? 'cable')(gem(s, st[0], r, d === 'knot' ? { low: () => s.silkDrop(V(0, 0, 0), 0.036, 0.16, EYE) } : {}), (w, k) => {
      if (carve(d)) { w.links(w.u + k * 0.06); w.put(motif(c, k, z(0.15, 0.17, 0.19, 0.21))) }
      for (let i = k > 0 ? 1 : 2; i < n; i += 2) { w.links(w.u + k * z(0.06, 0.08, 0.08, 0.08)); w.put(gem(s, st[i], r * (0.72 - 0.05 * Math.floor(i / 2)))) }
    })
  },
  beads(c) {
    const { s, st, n, z, d } = c, r = z(0.02, 0.026, 0.034, 0.044), R = r * 1.9, l = c.line(R), H = l.L / 2; laid(s, l, 'cable')(gem(s, st[0], R, d === 'knot' ? { low: () => s.silkDrop(V(0, 0, 0), 0.036, 0.16, EYE) } : {}), (w, k) => {
      for (let i = k > 0 ? 1 : 2; i < n; i += 2) { w.ring(); w.put(gem(s, st[i], R * 0.7)) } if (carve(d)) { w.ring(); w.put(motif(c, k, z(0.14, 0.16, 0.18, 0.2))) }
      w.beads(k * (H - 0.07), u => r * (1 - 0.22 * Math.abs(u) / H), i => i % 4 === 1 ? 'bead' : 'pearl') })
  },
  cuff(c) {
    const { s, st, n, z } = c, T = z(0.024, 0.027, 0.031, 0.036), l = c.line(0, T * 0.7), H = l.L / 2 - 0.24, h0 = z(0.055, 0.085, 0.125, 0.165), h = (u: number) => h0 * (0.5 + 0.5 * Math.cos(Math.min(1, Math.abs(u) / H) * Math.PI) * 0.62 + 0.12) * (1 - 0.0 * u); band(s, l, -H, H, TRAY, h, () => T)
    for (const k of [-1, 1]) { s.grains(row(l, -H + 0.01, H - 0.01, u => k * h(u) * 0.76, () => T * 0.8 + 0.001), z(0.005, 0.0062, 0.0075, 0.009)); lathe(s, [[0, -1], [0.7, -0.75], [1, 0], [0.7, 0.75], [0, 1]], T * 0.95, off(l, k * H, 0, T * 0.3)); s.wire([off(l, k * H, -h(H) * 0.95, T * 0.4), off(l, k * H, h(H) * 0.95, T * 0.4)], T * 0.52, { seg: 6, wood: true }) }
    const r = Math.min(h0 * 0.8, 0.13), m = n < 2 ? 1 : n < 4 ? 3 : 5, e = along(c, l, m, i => i ? nth(st, Math.abs(i), i) : st[0], i => r * (1 - 0.3 * Math.min(1, Math.abs(i)) - 0.08 * Math.max(0, Math.abs(i) - 1)), T * 0.8); sides(c, l, e, 0.24, T * 0.8)
    // scrolls in pairs, smaller toward the back
    const from = e + (c.d === 'plain' ? 0.02 : 0.32); for (const k of [-1, 1]) { let u = from; for (let i = 0; i < 9; i++) { const q = h(u) * 0.3; if (u + q * 2.2 > H - 0.03) break; for (const f of [-1, 1]) s.wire(Array.from({ length: 16 }, (_, j) => { const t = j / 15, a = t * Math.PI * 3, w = q * (1 - t * 0.8); return off(l, k * (u + q - Math.cos(a) * w), f * (q * 1.02 - Math.sin(a) * w * 0.98), T * 0.8 + 0.001) }), 0.0048, { wood: true, taper: 0.3 }); s.bead(off(l, k * (u + q * 2.05), 0, T * 0.8), q * 0.26); u += q * 2.3 } }
  },
  line(c) {
    const { s, st, z } = c, r = z(0.042, 0.054, 0.068, 0.088), l = c.line(r); laid(s, l, 'cable', clasp(s, 1.1))(gem(s, st[0], r), (w, k) => { for (let i = 1; i < 40; i++) { const q = gem(s, st[i % st.length], r); if (Math.abs(w.u) + q.len + 0.03 > l.L / 2 - 0.075) break; w.ring(); w.put(q) } })
  },
  charm(c) {
    const { s, st, n, z, d } = c, m = z(4, 3, 3, 2), r = z(0.058, 0.074, 0.092, 0.115), l = c.line(0, Math.max(r * 0.75, ...st.map(g => Math.max(s.base(g, r), s.base(g, r * 1.08)))) + 0.0145), gap = (l.L / 2 - 0.12) / (m + 0.35), S = r * 0.8
    const small = [
      (e: THREE.Vector3) => { lathe(s, [[0, 0], [0.3, -0.05], [0.52, -0.42], [0.6, -0.95], [0.86, -1.4], [0.78, -1.44], [0.5, -0.95], [0.2, -0.24], [0, -0.2]].reverse(), S, V(e.x, e.y - EYE + 0.001, e.z), 24); s.wire([V(e.x, e.y - EYE - S * 0.14, e.z), V(e.x, e.y - EYE - S * 1.42, e.z)], 0.004, { seg: 3, wood: true }); s.bead(V(e.x, e.y - EYE - S * 1.5, e.z), S * 0.24) },
      (e: THREE.Vector3) => { const q = S * 0.85, o = V(e.x, e.y - EYE - q, e.z); lathe(s, [[0, -0.16], [0.95, -0.16], [1.02, -0.1], [1.02, 0.1], [0.95, 0.16], [0, 0.16]], q, o, 36, new THREE.Matrix4().makeRotationX(UP)); for (const f of [1, -1]) { s.grains(circle(40, t => V(o.x + Math.cos(t) * q * 0.86, o.y + Math.sin(t) * q * 0.86, o.z + f * q * 0.17)), q * 0.07, true); for (let i = 0; i < 6; i++) { const a = i / 6 * P2 + UP; s.wire([V(o.x, o.y, o.z + f * q * 0.17), V(o.x + Math.cos(a) * q * 0.62, o.y + Math.sin(a) * q * 0.62, o.z + f * q * 0.17)], q * 0.07, { seg: 3, taper: 0.4, wood: true }) } s.bead(V(o.x, o.y, o.z + f * q * 0.17), q * 0.15) } },
      (e: THREE.Vector3) => { const q = S * 0.36, y = e.y - EYE; s.wire([V(e.x, y + 0.002, e.z), V(e.x, y - S * 1.7, e.z)], q * 0.24, { seg: 4, wood: true }); for (const a of [0, 1, 2]) { const t = UP + (a - 1) * 2.1 + Math.PI; s.wire(circle(16, b => V(e.x + Math.cos(t) * q * 0.75 + Math.cos(b) * q * 0.62, y - q * 0.95 + Math.sin(t) * q * 0.75 + Math.sin(b) * q * 0.62, e.z)), q * 0.2, { closed: true, wood: true }) } for (const f of [1.3, 1.58]) s.wire([V(e.x, y - S * f, e.z), V(e.x + S * (f > 1.4 ? 0.42 : 0.34), y - S * f, e.z)], q * 0.24, { seg: 2, wood: true }); s.bead(V(e.x, y - S * 1.7, e.z), q * 0.34) },
      (e: THREE.Vector3) => { s.pearl(V(e.x, e.y - EYE - 0.006 - S * 0.52, e.z), S * 0.55); s.bead(V(e.x, e.y - EYE - 0.004, e.z), 0.011); s.bead(V(e.x, e.y - EYE - 0.006 - S * 1.07, e.z), 0.009) },
    ]
    const hang = (i: number): Part => station(s, () => { const g = st[i / 2 | 0]; if (d === 'knot' && i === 0) return s.silkDrop(V(0, 0, 0), 0.036, 0.16, EYE); if (i % 2 === 0 && i / 2 < n) hangStone(s, V(0, 0, 0), g, r * (i ? 0.88 : 1.08), { tips: [[LOW, 0.012]], ...(['ruyi', 'lotus'].includes(s.kindOf(g, r)) && c.p.size === 'xl' ? { R: EYE * 1.8, eye: EYE } : {}) }) /* clouds round a large stone reach up to the links */; else s.hang(V(0, -IN, 0), () => { const e = s.jump(V(0, 0, 0), DOWN, X, EYE, W, EYE * 1.1, W, EYE, W); s.eye(e, F, EYE, W); small[(i >> 1) % 4](e) }) }, 0.0185, 0.005)
    laid(s, l, c.p.chain ?? 'cable')(hang(0), (w, k) => { for (let i = 1; i <= m; i++) { w.links(k * (gap * i - 0.0135)); w.put(hang(k > 0 ? i * 2 - 1 : i * 2)) } })
  },
  panel(c) {
    const { s, st, z, d } = c, h = z(0.055, 0.075, 0.1, 0.13), a = h * 0.92, w = 0.0095, r = h * 0.62, hy = h * 0.55, len = 2 * (a + w * 0.4 + EYE + IN)
    // plates are joined twice, above and below, so that they fold one way only
    const plate = (i: number, g: Stone | null): Part => ({ len, make: () => {
      const e = 0.8, sq = (t: number, k: number) => { const x = Math.cos(t), y = Math.sin(t), p = (q: number) => Math.sign(q) * Math.abs(q) ** (e * 0.55); return V(p(x) * a * k, p(y) * h * k, 0) }; s.wire(circle(40, t => sq(t, 1)), w, { closed: true, wood: true }); s.grains(circle(60, t => sq(t, 1).setZ(w * 0.92)), w * 0.42, true)
      for (const k of [-1, 1]) for (const y of [-hy, hy]) s.eye(V(k * (a + w * 0.4 + EYE), y, 0), F, EYE, W)
      s.wire([V(-a, 0, 0), V(a, 0, 0)], 0.0075, { seg: 4, wood: true }); s.wire([V(0, -h, 0), V(0, h, 0)], 0.0075, { seg: 4, wood: true })
      if (g) s.set(g, V(0, 0, over(s, g, r, 0.0075)), F, r, V(0, 1, 0), { back: true })
      for (const x of [-1, 1]) for (const y of [-1, 1]) if (g) { const q = h * 0.17, o = V(x * (a * 0.95 - q), y * (h * 0.95 - q), 0); s.wire(circle(18, t => V(o.x + Math.cos(t) * q, o.y + Math.sin(t) * q, 0)), 0.0055, { closed: true, wood: true }) } else { const q = h * 0.42, o = V(x * q * 1.02, y * q * 1.06, 0); s.wire(circle(24, t => V(o.x + Math.cos(t) * q, o.y + Math.sin(t) * q, 0)), 0.0068, { closed: true, wood: true }); }
      if (!g) { s.bead(V(0, 0, 0.004), h * 0.17); s.grains(circle(20, t => V(Math.cos(t) * h * 0.24, Math.sin(t) * h * 0.24, 0.006)), h * 0.035, true); if (carve(d)) void i }
    } })
    const J = IN * 2 - W * 1.4, two = (q = J): Part => ({ len: q, make: () => { for (const y of [-hy, hy]) { const k = s.made.length; link(s, q, W, EYE, UP, { sq: 1 }); s.turn(k, new THREE.Matrix4().makeTranslation(0, y, 0)) } if (q > J) { s.wire([V(0, -hy - 0.026, 0), V(0, hy + 0.026, 0)], 0.0076, { seg: 4, wood: true }); s.bead(V(0, hy + 0.03, 0), 0.0165); s.bead(V(0, -hy - 0.028, 0), 0.0115) } } })
    const all = len + J, wide = 2 * W + 0.0206, m = Math.max(5, Math.ceil(5.86 * (0.375 + len * len / 2.85) / FLAT / all)), half = len / 2
    // the last joint is a pin that can be drawn: a longer one, with a bead at each end
    const L2 = lineOf(Array.from({ length: 60 }, (_, i) => { const q = i / 60 * P2, R = (m * all + wide - J) / 5.855; return V(Math.sin(q) * R, Y0, Math.cos(q) * R * FLAT) }), true); L2.N = q => { const t = L2.P(q + 0.004).sub(L2.P(q - 0.004)); return V(-t.z, 0, t.x).normalize() }
    const w2 = new Walk(s, L2, -half, 1, 'cable'), B = m >> 1; for (let i = 0; i < m; i++) { const q = i <= B ? i : i - m; w2.put(plate(i, q % 2 === 0 ? st[Math.abs(q / 2) % st.length] : null)); w2.put(two(i === B ? wide : J)) }
  },
  spring(c) {
    const { s, st, n, z, d } = c, turns = 2.5, r = z(0.0165, 0.02, 0.025, 0.031), l = c.line(0, r * 1.5), dy = r * 2.7, a = -turns / 2 * l.L, N = 110, pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return off(l, a + turns * l.L * t, (t - 0.5) * turns * dy, 0) }); s.wire(pts, r, { seg: 220, wood: true })
    const yAt = (u: number) => u / l.L * dy, R = z(0.07, 0.092, 0.12, 0.155), T = Math.abs
    for (const k of [-1, 1]) { const u = k * turns / 2 * l.L, p = off(l, u, yAt(u), 0), t = off(l, u + k * 0.01, yAt(u), 0).sub(p).normalize(), rot = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t)); lathe(s, [[0, -1.6], [1.12, -1.5], [1.2, -1.2], [1.05, -1], [1.25, -0.3], [1.3, 0.2], [0.95, 0.9], [0.4, 1.35], [0.32, 1.5], [0.42, 1.7], [0.2, 1.95], [0, 2]], r, p, 28, rot)
      for (let i = 0; i < 7; i++) { const v = u - k * r * (2.6 + i * 0.75), q = off(l, v, yAt(v), 0), N2 = l.N(v); s.wire(circle(18, b => q.clone().addScaledVector(N2, Math.cos(b) * r * 1.03).add(V(0, Math.sin(b) * r * 1.03, 0))), r * 0.17, { closed: true, wood: true }) } }
    // stays across the turns, so the coil keeps its shape; the one in front carries the stone
    for (const f of [0, 1, 2, 3, 4, 5]) { const u = f / 6 * l.L, y = [-1, 0, 1].map(j => yAt(u) + j * dy).filter(v => T(v) < turns / 2 * dy); if (y.length > 1) s.wire([off(l, u, Math.min(...y) - r * 0.3, -r * 0.9), off(l, u, Math.max(...y) + r * 0.3, -r * 0.9)], r * 0.42, { seg: 4, wood: true }) }
    put(c, l, st[0], 0, r, R); for (const k of [-1, 1]) if (n > 1) { const g = st[n > 2 && k < 0 ? 2 : 1]; s.fit(i => { const u = k * (R + s.reach(g, R * 0.6, 0) + 0.03 + i * 0.015); put(c, l, g, u, r, R * 0.6, yAt(u)) }, 12) } else if (carve(d)) sides(c, l, R + 0.02, 0.2, r, 0.011)
  },
  ends(c) {
    const { s, st, n, z } = c, r = z(0.026, 0.034, 0.043, 0.055), R = r * 2.4, l = c.line(0, r * 1.6), g = Math.max(s.reach(st[0], R, UP), s.reach(st[1], R, UP), s.reach(st[0], R, 0), s.reach(st[1], R, 0)) + z(0.014, 0.016, 0.02, 0.024), N = 60, a = g + r * 1.2; s.twist(Array.from({ length: N + 1 }, (_, i) => l.P(a + (l.L - a * 2) * i / N)), r, { pitch: 5 })
    for (const k of [-1, 1]) { const u = k * g, m = l.N(u), p = l.P(u), t = l.P(u + k * 0.01).sub(p).normalize(); lathe(s, [[0, -1.45], [0.6, -1.4], [0.92, -1], [1.08, -0.35], [1.02, 0.25], [0.8, 0.62], [0.86, 0.74], [0.86, 0.9], [0.72, 1], [0.78, 1.12], [0.78, 1.28], [0, 1.32]], r * 1.42, p, 32, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t))); s.made[s.made.length - 1].sawn = true
      const h = st[k > 0 ? 1 : 0]; s.set(h, p.clone().addScaledVector(m, r * 1.46 + s.base(h, R) * (s.metal === 'grass' ? 0.92 : 0.55)), m, R, V(0, 1, 0), { back: true })
      for (let i = k > 0 ? 2 : 3; i < 4; i += 2) { const v = k * (g + R * 2.3), q = l.P(v), b = l.N(v), S = r * 1.35, e = st[i]; for (const f of [-1, 1]) for (const w of [0.55, 0.95]) { const o = l.P(v + f * w * r), M = l.N(v + f * w * r); s.wire(circle(20, x => o.clone().addScaledVector(M, Math.cos(x) * r * 1.08).add(V(0, Math.sin(x) * r * 1.08, 0))), r * 0.2, { closed: true, wood: true }) } if (e) s.set(e, q.clone().addScaledVector(b, r * 1.12 + s.base(e, S)), b, S, V(0, 1, 0), { back: true }) }
    } void n
  },
  hinged(c) {
    const { s, st, n, z } = c, l = c.line(0, 0.012), T = z(0.026, 0.03, 0.035, 0.04), h0 = z(0.055, 0.075, 0.1, 0.135), Q = l.L / 4, h = (u: number) => h0 * (1 - 0.32 * step(Math.abs(u) / Q)), hb = h0 * 0.68; band(s, l, -Q + 0.016, Q - 0.016, TRAY, h, () => T); band(s, l, Q + 0.016, l.L - Q - 0.016, DOME, () => hb, () => T * 0.8)
    // knuckles at both sides, on a pin: one is the hinge, the other opens and has a head to pull it by
    for (const k of [-1, 1]) { const p = off(l, k * Q, 0, T * 0.3), H = hb * 1.02; for (let i = 0; i < 5; i++) { const e = H * 2 / 5; s.put(new THREE.CylinderGeometry(0.0235, 0.0235, e * 0.95, 20).translate(p.x, p.y - H + e * (i + 0.5), p.z), WOOD[0]) } s.wire([V(p.x, p.y - H - 0.008, p.z), V(p.x, p.y + H + 0.012, p.z)], 0.012, { seg: 4, wood: true }); for (const f of [-1, 1]) s.bead(V(p.x, p.y + f * (H + 0.012), p.z), k < 0 ? 0.016 : f > 0 ? 0.027 : 0.016) }
    for (const k of [-1, 1]) s.twist(row(l, -Q + 0.03, Q - 0.03, u => k * h(u) * 0.7, () => T * 0.8 + 0.002), z(0.006, 0.0072, 0.0085, 0.01))
    const r = h0 * 0.56, m = n < 2 ? 1 : n < 4 ? 3 : n < 6 ? 5 : 7, e = along(c, l, m, i => i ? nth(st, Math.abs(i), i) : st[0], i => r * (1 - 0.1 * Math.abs(i)), T * 0.8); if (e < Q - 0.32) sides(c, l, e, 0.2, T * 0.8, 0.011)
    // palmettes engraved on the back, in wire
    for (let i = -3; i <= 3; i++) { const u = l.L / 2 + i * hb * 1.9; if (Math.abs(i) * hb * 1.9 > Q - 0.07) continue; const q = hb * 0.62; for (const f of [-1, 0, 1]) s.wire([off(l, u - q * 0.7, 0, T * 0.8), off(l, u + q * 0.1, f * q * 0.62, T * 0.76), off(l, u + q * 0.8, f * q * 0.3, T * 0.79)], 0.0045, { seg: 8, wood: true }); s.bead(off(l, u - q * 0.7, 0, T * 0.8), q * 0.17) }
  },
}
/** What an ankle or a tail wears that a wrist does not. Bells hang from rings in the chain, or from the band. */
const LOWER: Record<string, (c: Wrist) => void> = {
  bells(c) {
    const { s, st, n, z } = c, r = z(0.05, 0.066, 0.086, 0.112), m = z(5, 4, 4, 3), k = z(0.027, 0.034, 0.042, 0.05), l = c.line(r, 0), gap = (l.L / 2 - 0.13) / (m + 0.2); laid(s, l, c.p.chain ?? 'cable')(gem(s, st[0], r, c.d === 'knot' ? { low: () => s.silkDrop(V(0, 0, 0), 0.036, 0.16, EYE) } : {}), (w, e) => {
      for (let i = 0; i < m; i++) { const g = i % 2 ? st[i + (e > 0 ? 0 : 1)] : undefined; w.links(e * (gap * (i + 0.85) + r * 0.4)); if (g && i < n) w.put(gem(s, g, r * 0.6)); else w.put(station(s, () => bell(s, V(0, 0, 0), k))) } })
  },
  knobs(c) {
    const { s, st, n, z } = c, l = c.line(0), h = z(0.045, 0.058, 0.075, 0.096), T = 0.026, H = l.L / 2; band(s, l, -H, H, TRAY, () => h, () => T, true); const r = h * 1.05, e = along(c, l, n < 3 ? n * 2 - 1 : n % 2 ? n : n + 1, i => i ? nth(st, Math.abs(i), i) : st[0], i => r * (1 - 0.09 * Math.abs(i)), T * 0.8); sides(c, l, e, 0.22, T * 0.8, 0.011)
    // round knobs all the way, each in a ring of grain
    const from = e + (c.d === 'plain' ? 0.03 : 0.32), q = h * 0.5, m = Math.max(1, Math.floor((H - from) / (q * 2.5))); for (const k of [-1, 1]) for (let i = 0; i < m; i++) { const u = k * (from + (i + 0.5) * (H - from) / m), N = l.N(u), x = V(N.z, 0, -N.x), o = off(l, u, 0, T * 0.8); s.bead(o.clone().addScaledVector(N, Math.max(0, q * 0.8 - T * 0.9)), q * 0.8); for (let j = 0; j < 10; j++) { const a = j / 10 * P2; s.bead(o.clone().addScaledVector(x, Math.cos(a) * q).setY(o.y + Math.sin(a) * q), q * 0.2) } }
    for (const k of [-1, 1]) s.twist(circle(90, a => off(l, a / P2 * l.L, k * h * 0.98, T * 0.5)), 0.0105, { closed: true })
  },
  bell(c) {
    const { s, st, n, z } = c, l = c.line(0), h = z(0.034, 0.044, 0.057, 0.074), T = 0.026, H = l.L / 2, r = h * 1.5; band(s, l, -H, H, DOME, () => h, () => T, true); for (const k of [-1, 1]) s.twist(circle(90, a => off(l, a / P2 * l.L, k * h * 0.98, T * 0.42)), 0.0095, { closed: true }); const e = along(c, l, n < 2 ? 1 : n < 4 ? 3 : n < 6 ? 5 : 7, i => i ? nth(st, Math.abs(i), i) : st[0], i => r * (i ? 0.66 - 0.05 * Math.abs(i) : 1), T); sides(c, l, e, 0.2, T, 0.0105)
    const low = s.reach(st[0], r, LOW), a = off(l, 0, 0, T), y = Y0 - Math.max(low, h) - 0.014 - EYE, z1 = a.z + (c.d === 'knot' ? 0.03 : z(0.042, 0.054, 0.069, 0.088) * 1.6 - T); s.wire([a.clone().setY(Y0 - h * 0.7), V(0, Y0 - h - 0.004, a.z - 0.012), V(0, Y0 - Math.max(low, h) - 0.006, a.z - 0.004), V(0, y + EYE - 0.001, z1)], 0.0105, { seg: 8, wood: true }); s.eye(V(0, y, z1), F, EYE, W); if (c.d === 'knot') s.silkDrop(V(0, y, z1), 0.045, 0.2, EYE); else bell(s, V(0, y, z1), z(0.042, 0.054, 0.069, 0.088))
  },
  bow(c) {
    const { s, st, n, z } = c, l = c.line(0), h = z(0.026, 0.032, 0.04, 0.05), T = 0.026, H = l.L / 2, L = z(0.17, 0.22, 0.28, 0.35), r = z(0.05, 0.064, 0.08, 0.1); band(s, l, -H, H, DOME, () => h, () => T, true); const o = off(l, 0, 0, T + 0.004), hold = s.made.length
    for (const e of [-1, 1]) { const loop = (k: number): THREE.Vector3[] => [V(0, 0.012, 0), V(e * L * 0.45, L * 0.32 * k, 0), V(e * L * 0.92, L * 0.36 * k, 0), V(e * L * k, 0, 0), V(e * L * 0.9, -L * 0.24 * k, 0), V(e * L * 0.42, -L * 0.13 * k, 0), V(0, -0.012, 0)]; const q = loop(1); s.enamel(() => { sheet(s, e > 0 ? q.reverse() : q, 0.022, -0.008, { bevel: 0.01, n: 70 }) }); s.enamel(() => { const t = [V(e * 0.006, 0, -0.006), V(e * L * 0.3, -L * 0.42, -0.006), V(e * L * 0.42, -L * 0.88, -0.006), V(e * L * 0.27, -L * 0.8, -0.006), V(e * L * 0.16, -L * 0.94, -0.006), V(-e * 0.01, -L * 0.1, -0.006)]; sheet(s, e > 0 ? t.reverse() : t, 0.016, -0.008, { sharp: true, bevel: 0.007 }) }); }
    const kn = V(0, 0, 0.021); foot(s, st[0], r, V(0, 0, -0.03), 0.051); s.set(st[0], kn.clone().setZ(kn.z + s.base(st[0], r) - 0.0018), F, r, V(0, 1, 0), { back: true }); for (const e of [-1, 1]) trial(s, j => s.wire([V(e * (r * 0.9 + j * 0.01), L * 0.03, 0.0135), V(e * L * 0.55, L * 0.1, 0.0135), V(e * L * 0.84, L * 0.08, 0.0135)], 0.0052, { seg: 12, taper: 0.3, wood: true }), 8); s.turn(hold, new THREE.Matrix4().makeTranslation(o.x, o.y, o.z))
    for (let i = 1; i < n; i++) { const e = i % 2 ? 1 : -1, j = (i - 1) >> 1; s.fit(v => put(c, l, st[i], e * (L * 1.12 + r * 0.6 + j * r * 1.7 + v * 0.02), T, r * (0.62 - j * 0.06)), 10) }
  },
}
/** The same makers' tricks, for whatever goes round a leg or a tail. */
const SAME: Record<string, string> = { 'anklet.beads': 'beads', 'anklet.charm': 'charm', 'tail.band': 'bangle', 'tail.coil': 'spring', 'tail.ends': 'ends' }
export function wrists(s: Smith, p: Piece, st: Stone[]) {
  const i = SIZES.indexOf(p.size ?? 'm'), z = (<T,>(...v: T[]) => v[i]) as Wrist['z']
  const make = p.form === 'bracelet' ? WRISTS[p.design!] : LOWER[p.design!] ?? WRISTS[SAME[`${p.form}.${p.design}`]]; make({ s, st, n: st.length, d: p.detail, p, z, line: (r, deep0) => { if (!r) return round(Math.max(0.425, (0.358 + (deep0 ?? 0)) / FLAT)); const deep = Math.max(...st.map(g => s.base(g, r))), half = Math.max(...st.map(g => s.eyeOut(g, r, 0, EYE))) + EYE; return round(Math.max(0.44, (0.362 + deep + half * half / 0.72) / FLAT)) } })
}
export { strand }
