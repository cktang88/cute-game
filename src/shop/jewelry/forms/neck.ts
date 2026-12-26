/** Necklaces. Each is a line of stiff parts and joints: a joint is where the wire of one ring lies in the wire of the next. The same code lays it on a stand or round a real neck. */
import * as THREE from 'three'
import { outward, Smith, V, WOOD, circle, type Stone } from '../smith.ts'
import { SIZES, type Chain, type Detail, type Piece } from '../spec.ts'
import { DOWN, EYE, F, LOW, UP, X, at, carve, flat, halo, hangStone, lathe, over, strand } from './parts.ts'

export const P2 = Math.PI * 2, W = EYE * 0.32, IN = EYE - W
/** A line to hang things on: `P(u)` along it, `N(u)` away from the chest. For a necklace u is 0 in front and runs to the right. `lift` keeps a point off the body. */
export interface Line { P: (u: number) => THREE.Vector3; N: (u: number) => THREE.Vector3; L: number; lift?: (p: THREE.Vector3) => THREE.Vector3 }
export function lineOf(pts: THREE.Vector3[], closed: boolean, N: Line['N'] = () => F.clone(), lift?: Line['lift']): Line { const c = new THREE.CatmullRomCurve3(pts, closed); c.arcLengthDivisions = 500; const L = c.getLength(); return { L, N, lift, P: u => c.getPointAt(closed ? ((u / L) % 1 + 1) % 1 : Math.min(1, Math.max(0, u / L))) } }
/** The drape a necklace takes over a stand: `w` to each side, `h` high. */
export const drape = (w: number, h: number, /** less than 1: a V, drawn down by what hangs from it */ v = 1) => lineOf(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * P2, q = (1 - Math.cos(a)) / 2; return V(Math.sin(a) * w * (1 - 0.42 * q * q), q ** v * h, -0.05 * q) }), true)
/** A stiff part, drawn lying along x, `len` from joint to joint. It may give back places to hang things from, which hang straight down whichever way the part lies. */
export interface Part { len: number; /** `low` is which way is down, seen from the part; not a number where the part stands too steep to hang anything from */ make: (low: number) => { p: THREE.Vector3; f: () => void }[] | void }
const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, p: THREE.Vector3) => new THREE.Matrix4().makeBasis(x, y, z).setPosition(p)

/** One closed link along x. `w` is its wire, `b` half its height, `turn` how it lies, `twist` how far one end is turned from the other. */
export function link(s: Smith, len: number, w: number, b: number, turn: number, o: { twist?: number; sq?: number; pinch?: number } = {}) {
  const h = len / 2 + w, n = 18, sq = o.sq ?? 0.8, pw = (x: number) => Math.sign(x) * Math.abs(x) ** sq
  s.wire(Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * P2, x = pw(Math.cos(a)), y = pw(Math.sin(a)) * b * (1 - (o.pinch ?? 0) * (1 - x * x)), q = turn + (o.twist ?? 0) * x; return V(x * h, y * Math.cos(q), y * Math.sin(q)) }), w, { closed: true, seg: s.worn ? 12 : len > 0.05 ? 28 : 20, wood: true })
}
export class Walk {
  constructor(public s: Smith, public l: Line, public u: number, public dir: 1 | -1, public chain: Chain) {}
  /** the next place on the line that is `len` away in a straight line */
  step(len: number) { const a = this.l.P(this.u); let d = len; for (let i = 0; i < 6; i++) { const q = this.l.P(this.u + this.dir * d).distanceTo(a); d *= len / Math.max(1e-6, q); if (Math.abs(q - len) < 1e-6) break } return this.u + this.dir * d }
  frame(u0: number, u1: number) { const a = this.l.P(Math.min(u0, u1)), b = this.l.P(Math.max(u0, u1)), x = b.clone().sub(a).normalize(), y = this.l.N((u0 + u1) / 2).clone().cross(x).normalize(); return basis(x, y, x.clone().cross(y), a.add(b).multiplyScalar(0.5)) }
  put(p: Part, u1 = this.step(p.len), only = true) {
    const { s, l } = this, k = s.made.length, q = s.units.length, m = this.frame(this.u, u1), mid = (this.u + u1) / 2, y = m.elements, dn = Math.atan2(-y[5], -y[1]), hung = p.make(Math.abs(dn - LOW) < 0.95 ? dn : NaN); s.turn(k, m, q)
    for (const h of hung ?? []) hangAt(s, l, mid, h.p.clone().applyMatrix4(m), h.f); if (only) this.u = u1; return this
  }
  /** centred on where we stand; then we are at its far end */
  centre(p: Part) { const u0 = this.u, back = new Walk(this.s, this.l, u0, -1, this.chain).step(p.len / 2), fore = new Walk(this.s, this.l, u0, 1, this.chain).step(p.len / 2); this.u = back; this.dir = 1; this.put(p, fore); return [fore, back] as const }
  /** a small ring that joins the eyes of two neighbours */
  ring() { return this.put({ len: IN * 2 - W * 1.4, make: () => link(this.s, IN * 2 - W * 1.4, W, EYE, UP, { sq: 1 }) }) }
  /** chain all the way to `to`, starting and ending with a ring that lies across the eye it holds */
  links(to: number, plain = false) {
    const { s } = this, L = Math.abs(to - this.u), kind = !plain && s.metal === 'grass' && this.chain !== 'rope' ? 'rope' : this.chain
    if (L < 0.17 && (kind === 'rope' || kind === 'snake')) return new Walk(s, this.l, this.u, this.dir, 'cable').plain(to, this)
    const each = (lens: number[], f: (i: number, len: number, n: number) => void) => { const all = lens.reduce((a, b) => a + b, 0), u0 = this.u; let g = 0; lens.forEach((q, i) => { g += q; const u1 = u0 + this.dir * L * g / all, len = this.l.P(this.u).distanceTo(this.l.P(u1)); this.put({ len, make: () => f(i, len, lens.length) }, u1) }) }
    const K = s.worn ? 1.6 : 1, even = (pitch: number) => Array<number>(Math.max(1, Math.round((L / (pitch * K) - 1) / 2) * 2 + 1)).fill(1), end = (i: number, n: number) => i === 0 || i === n - 1
    if (kind === 'cable') each(even(0.0335), (i, q) => link(s, q, 0.0046 * K, 0.0132 * K, i % 2 ? 0 : UP))
    else if (kind === 'curb') each(even(0.0235), (i, q, n) => end(i, n) ? link(s, q, 0.0048 * K, 0.0125 * K, UP) : link(s, q, 0.0056 * K, 0.0165 * K, 0, { twist: Math.PI / 4 }))
    else if (kind === 'figaro') { const m = Math.max(1, Math.round((L / (0.0235 * K) - 5) / 5.4)), l = [1, 1, ...Array.from({ length: m }, () => [2.4, 1, 1, 1]).flat(), 1]; each(L < 0.14 ? even(0.0235) : l, (i, q, n) => end(i, n) ? link(s, q, 0.0046 * K, 0.0122 * K, UP) : link(s, q, 0.0052 * K, 0.0155 * K, 0, { twist: Math.PI / 4, sq: 0.7 })) }
    else if (kind === 'box') each(even(0.0268), (i, q) => link(s, q, 0.0062 * K, 0.0128 * K, i % 2 ? 0 : UP, { sq: 0.45 }))
    else if (kind === 'loop') each(even(0.0225), (i, q) => link(s, q, 0.0044 * K, 0.0165 * K, i % 2 ? 0 : UP, { pinch: 0.42 }))
    else if (kind === 'bar') { const m = Math.max(0, Math.round((L - 0.03) / 0.17)), r = 0.02, b = 0.15; each(m ? [r, ...Array.from({ length: m }, () => [b, r]).flat()] : even(0.0335), (i, q) => { if (!m || i % 2 === 0) return link(s, q, 0.0046 * K, 0.0125 * K, i % 2 ? 0 : UP); const e = q / 2 - IN; for (const k of [-1, 1]) { s.eye(V(k * e, 0, 0), F, EYE, W); s.bead(V(k * (e - EYE), 0, 0), 0.0082) } s.wire([V(-e + EYE, 0, 0), V(e - EYE, 0, 0)], 0.0056, { seg: 2, wood: true }) }) }
    else this.solid(to, kind === 'snake' ? (pts => { const c = new THREE.CatmullRomCurve3(pts), n = Math.round(c.getLength() / 0.0125), q = new THREE.Quaternion(); s.wire(pts, 0.0098 * (s.worn ? 1.4 : 1), { seg: Math.min(200, n * 2), wood: true }); if (!s.worn) for (let i = 0; i <= n; i++) { q.setFromUnitVectors(F, c.getTangentAt(i / n)); s.put(new THREE.TorusGeometry(0.0098, 0.0042, 5, 14), WOOD[0], new THREE.Matrix4().compose(c.getPointAt(i / n), q, V(1, 1, 1))) } }) : pts => s.metal === 'grass' ? s.wire(pts, 0.0145 * (s.worn ? 1.3 : 1)) : s.twist(pts, 0.0125 * (s.worn ? 1.5 : 1)))
    return this
  }
  /** the same, where it is too short for anything but plain links */
  plain(to: number, was: Walk) { this.links(to, true); was.u = this.u; return was }
  /** something soft or stiff that runs without joints, with a cap and an eye at each end, and a ring in each eye */
  solid(to: number, f: (pts: THREE.Vector3[], u0: number, u1: number) => void, cap = 0.0135) {
    const { s } = this, back = new Walk(s, this.l, to, -this.dir as 1 | -1, this.chain); this.ring(); back.ring(); const E = 2 * EYE - W + 0.004, ends = [this, back].map(w => { w.put({ len: E, make: () => { const k = w.dir, e = -k * (E / 2 - IN); s.eye(V(e, 0, 0), F, EYE, W); s.bead(V(k * (E / 2 + 0.001), 0, 0), cap) } }); return w.u }), n = Math.max(3, Math.ceil(Math.abs(ends[1] - ends[0]) / 0.045))
    f(Array.from({ length: n + 1 }, (_, i) => this.l.P(ends[0] + (ends[1] - ends[0]) * i / n)), ends[0], ends[1]); this.u = to; return this
  }
  /** beads on a wire, `size(u)` big, `kind(i)` pearl or metal */
  beads(to: number, size: (u: number) => number, kind: (i: number) => 'pearl' | 'bead' = () => 'pearl') {
    return this.solid(to, (pts, a, b) => { this.s.wire(pts, 0.0036, { wood: true }); let u = a, i = 0; const D = Math.sign(b - a), r0 = size(a); u += D * (0.01 + r0 * 0.9); while ((b - u) * D > size(u) * 0.9 + 0.008) { const r = size(u), p = this.l.P(u); if (kind(i++) === 'pearl') { this.s.pearl(p, r); this.s.bead(this.l.P(u + D * r * 0.98), Math.min(0.006, r * 0.36)) } else this.s.bead(p, r); u += D * r * 1.99 } })
  }
}
/** Builds something that hangs from an eye at 0,0,0 and hangs it at `p`, straight down. */
function hangAt(s: Smith, l: Line, u: number, p: THREE.Vector3, f: () => void) { const k = s.made.length, q = s.units.length, n = l.N(u).clone().normalize(), y = V(0, 1, 0).addScaledVector(n, -n.y).normalize(); f(); s.turn(k, basis(y.clone().cross(n), y, n, p), q) }
/** A stone in its setting, with an eye at each side; and one under it if something hangs there. */
export const gem = (s: Smith, st: Stone, r: number, o: { low?: () => void; stubs?: number[]; tips?: number[][] } = {}): Part => {
  const a = s.eyeOut(st, r, 0, EYE), b = s.eyeOut(st, r, Math.PI, EYE), mid = (a - b) / 2; return { len: a + b + IN * 2, make: tilt => { const low = tilt && st.cut === 'gourd' ? LOW : tilt, k = s.set(st, V(-mid, 0, 0), F, r, V(0, 1, 0), { lugs: [0, Math.PI, ...(o.low && low ? [low] : [])], eye: EYE, tips: o.tips }); return o.low && low ? [{ p: k.eyes[2], f: o.low }] : [] } }
}
/** A ring in the chain for something to hang from. */
export const station = (s: Smith, f: () => void, R = 0.0205, r = 0.0052): Part => ({ len: 2 * (R - r), make: low => { s.eye(V(0, 0, 0), F, R, r); return [{ p: V(Math.cos(low) * (R - r - IN), Math.sin(low) * (R - r - IN), 0), f }] } })
/** The clasp at the nape: a small barrel, turned on a lathe. */
export const clasp = (s: Smith, k = 1): Part => { const h = 0.034 * k; return { len: 2 * (h + EYE + IN), make: () => { lathe(s, [[0, -1.02], [0.2, -1.02], [0.24, -0.9], [0.36, -0.82], [0.42, -0.4], [0.36, -0.1], [0.43, -0.05], [0.43, 0.05], [0.36, 0.1], [0.42, 0.4], [0.36, 0.82], [0.24, 0.9], [0.2, 1.02], [0, 1.02]], h, V(0, 0, 0), 18, new THREE.Matrix4().makeRotationZ(-UP)); for (const e of [-1, 1]) s.eye(V(e * (h + EYE), 0, 0), F, EYE, W) } } }
/** Chain hanging from an eye; returns the eye at its end. For use inside something that hangs. */
export function fall(s: Smith, e: THREE.Vector3, n: number) { const m = new THREE.Matrix4(), q = 0.0335; let y = e.y - IN; for (let i = 0; i < n * 2 + 1; i++) { const k = s.made.length; link(s, q, 0.0046, 0.0132, i % 2 ? 0 : UP); s.turn(k, m.makeRotationZ(UP).setPosition(e.x, y - q / 2, e.z)); y -= q } const E = V(e.x, y - IN + 0, e.z); s.eye(E, F, EYE, W); return E }

interface Neck { s: Smith; st: Stone[]; n: number; d: Detail; l: Line; z: <T>(...v: [T, T, T, T]) => T; from: (u: number, dir: 1 | -1) => Walk; /** the middle part, then what each side does, then chain to the clasp */ lay: (mid: Part, side?: (w: Walk, k: 1 | -1) => void) => void }
/** a longer ring where a stone with a flower or clouds round it hangs, or is hung from */
export const roomy = (s: Smith, ...q: [Stone, number][]) => EYE * (q.some(([g, r]) => ['ruyi', 'lotus'].includes(s.kindOf(g, r))) ? 3.2 : 1.5)
const mirror = (st: Stone[], i: number) => st[i % st.length]
const NECKS: Record<string, { drape: [number, number, number?]; make: (c: Neck) => void }> = {
  solo: { drape: [0.24, 0.52], make({ s, st, n, d, z, lay }) {
    const r = z(0.092, 0.128, 0.168, 0.22), r1 = r * 0.5; lay(station(s, () => {
      const next = (i: number, e: THREE.Vector3): void => { hangStone(s, e, st[i], i > 1 ? r1 * 0.82 : r1, { lugs: i + 1 < n || d === 'knot' ? [LOW] : [], tips: i + 1 < n || d === 'knot' ? [] : [[LOW, 0.014]], then: k => { if (i + 1 < n) next(i + 1, k.eyes[1]); else if (d === 'knot') s.silkDrop(k.eyes[1], 0.045, 0.22, EYE) } }) }
      hangStone(s, V(0, 0, 0), st[0], r, { lugs: n > 1 || d === 'knot' ? [LOW] : [], tips: n > 1 || d === 'knot' ? [] : [[LOW, 0.018]], stubs: carve(d) ? [0.2, Math.PI - 0.2] : [], then: k => { if (carve(d)) { s.grow(d, k.ends[0], r * 0.95, 0.4, 0.0125); s.grow(d, k.ends[1], r * 0.95, Math.PI - 0.4, 0.0125) } if (n > 1) next(1, k.eyes[1]); else if (d === 'knot') s.silkDrop(k.eyes[1], 0.052, 0.25, EYE) } })
    }, z(0.0205, 0.023, 0.027, 0.032), z(0.0052, 0.006, 0.0068, 0.008)))
  } },
  pingan: { drape: [0.29, 0.72, 0.64], make({ s, st, d, z, l }) {
    // nothing but cord holds it: a lark's head through the hole, a vajra knot above, and a sliding knot at the nape
    const r = z(0.105, 0.135, 0.17, 0.215), w = z(0.0098, 0.0115, 0.0132, 0.0155) * (s.worn ? 1.25 : 1), H = l.L / 2, k0 = d === 'knot' ? r * 0.42 : 0, K = w * 8.5, top = -w * 2 - K - k0 * 2, yc = top - w * 3.4 - r * 1.04, rim = yc + r * 0.67, up = yc + r * 1.04, t = r * 0.24 + w * 0.86, a = w * 1.08
    hangAt(s, l, 0, l.P(0), () => s.hang(V(0, -w * 2, 0), () => {
      s.vajra(V(0, -w * 2, 0), V(0, -w * 2 - K, 0), F, w); if (k0) s.knot(k0, at(0, -w * 1.6 - K - k0, 0))
      for (const e of [-1, 1]) s.cord([V(e * a * 0.9, -w * 2.4, 0), V(e * a * 0.9, top + K * 0.3, 0), V(e * a, top - w * 1.2, 0), V(e * a, up + w * 0.9, t * 0.75), V(e * a, rim + r * 0.06, t), V(e * a, rim - r * 0.3, t * 0.55), V(e * a * 1.05, rim - r * 0.37 - w * 0.55, 0), V(e * a * 1.2, rim - r * 0.3, -t * 0.6), V(e * a * 1.7, rim + r * 0.06, -t), V(e * a * 2.3, up + w * 0.5, -t * 0.72), V(e * a * 2.5, up + w * 1.5, w * 0.4), V(e * a * 1.7, up + w * 1.6, t * 0.75 + w * 1.5), V(0, up + w * 1.5, t * 0.75 + w * 2)], w, false, undefined, s.far ? 40 : 90)
      s.bare(st[0], V(0, yc, 0), r)
    }))
    for (const e of [-1, 1]) {
      // up from the knot, past a bead of metal between two small knots, round to the nape, through the sliding knot and a little beyond
      const P = (u: number, o = 0) => l.P(e * u).addScaledVector(l.N(e * u), o), u0 = 0.05, end = H + 0.085, m = 26; s.cord([V(e * a * 0.9, -w * 3.2, 0).add(l.P(0)), l.P(0).add(V(e * a * 0.9, -w * 0.9, 0)), ...Array.from({ length: m }, (_, i) => P(u0 + (H - 0.06 - u0) * i / (m - 1))), P(H - 0.03, e * a * 0.8), P(H + 0.03, e * a * 0.8), P(end)], w, false, undefined, s.far ? 90 : 170)
      const q = 0.17, B = w * 2.5; for (const i of [-1, 1]) s.vajra(P(q + i * B * 0.92), P(q + i * (B * 0.92 + w * 3.4)), l.N(e * q), w * 0.92); s.bead(P(q), B); s.bead(P(end + w * 1.1), w * 1.9)
    }
    s.vajra(l.P(H - 0.034), l.P(H + 0.034), l.N(H), w * 1.12)
  } },
  beads: { drape: [0.36, 0.78], make({ s, st, n, z, l, lay }) {
    const r = z(0.017, 0.021, 0.026, 0.032), R = r * 2.1, H = l.L / 2; lay(gem(s, st[0], R), (w, k) => { for (let i = k > 0 ? 1 : 2; i < n; i += 2) { w.ring(); w.put(gem(s, st[i], R * 0.68)) } w.beads(k * (H - 0.06), u => r * (1 - 0.42 * Math.abs(u) / H), i => i % 6 === 0 && i > 0 ? 'bead' : 'pearl') })
  } },
  station: { drape: [0.36, 0.78], make({ s, st, n, z, l, lay }) {
    const r = z(0.042, 0.056, 0.072, 0.092), m = Math.max(1, Math.ceil((n - 1) / 2)) + 1, gap = l.L * 0.4 / (m + 0.2); lay(gem(s, st[0], r), (w, k) => { for (let i = 1; i <= m; i++) { const g = st[n < 2 ? 0 : 1 + ((i - 1) * 2 + (k > 0 ? 0 : 1)) % (n - 1)], r1 = r * (1 - 0.12 * i), q = gem(s, g, r1 * Math.min(1, (gap - 0.075) / gem(s, g, r1).len)); w.links(k * Math.max(Math.abs(w.u) + 0.05, gap * i - q.len / 2)); w.put(q) } })
  } },
  pair: { drape: [0.27, 0.56], make({ s, st, n, z, d, lay }) {
    // two drops on chains that do not agree, from a bar with a stone on it
    const r = z(0.072, 0.096, 0.126, 0.165), top = st[2] ?? st[0], rt = r * 0.66, half = Math.max(r * 1.05, s.reach(top, rt, 0) + 0.02); void d; lay({ len: 2 * (half + EYE + IN), make: () => {
      s.wire([V(-half, 0, 0), V(-half * 0.5, 0.004, 0), V(0, 0.006, 0), V(half * 0.5, 0.004, 0), V(half, 0, 0)], 0.0085, { seg: 20, wood: true }); s.set(top, V(0, 0.006, over(s, top, rt)), F, rt, V(0, 1, 0), { back: true }); const hung: { p: THREE.Vector3; f: () => void }[] = []
      for (const k of [-1, 1]) { s.eye(V(k * (half + EYE), 0, 0), F, EYE, W); s.bead(V(k * half, 0, 0), 0.0115); const p = V(k * half * 0.93, -0.0085 - EYE + 0.002, 0); s.eye(p, F, EYE, W); hung.push({ p, f: () => { s.hang(V(0, -IN, 0), () => { const e = fall(s, V(0, 0, 0), z(2, 3, 3, 4) + (k > 0 ? z(2, 3, 4, 5) : 0)); hangStone(s, e, st[k > 0 ? 0 : 1], k > 0 ? r : r * 0.86, { tips: [[LOW, 0.015]] }) }) } }) } return hung
    } }, (w, k) => { for (let i = k > 0 ? 3 : 4; i < n; i += 2) { w.ring(); w.put(gem(s, st[i], rt * 0.8)) } })
  } },
  lavalier: { drape: [0.29, 0.6], make({ s, st, n, z, lay }) {
    const r = z(0.066, 0.086, 0.108, 0.134), a = st[0], b = st[1] ?? a, c = st[2] ?? a
    lay(gem(s, a, r, { low: () => hangStone(s, V(0, 0, 0), b, r * 0.62, { R: roomy(s, [a, r], [b, r * 0.62]), eye: EYE, lugs: [LOW], then: k => { hangStone(s, k.eyes[1], c, r * 1.12, { R: roomy(s, [b, r * 0.62], [c, r * 1.12]), eye: EYE, lugs: [LOW], then: j => { strand(s, j.eyes[1], [['bead', 0.008], ['pearl', r * 0.2], ['bead', 0.007]]) } }) } }) }), (w, k) => {
      for (let i = 0; i < 2; i++) { const g = st[n > 3 ? 3 + (i * 2 + (k > 0 ? 0 : 1)) % (n - 3) : i % 2 ? 0 : Math.min(1, n - 1)], q = r * (0.5 - i * 0.08); if (i) w.ring(); else w.links(w.u + k * 0.07); w.put(gem(s, g, q, i % 2 ? {} : { low: () => { strand(s, V(0, 0, 0), [['bead', 0.007], ['pearl', r * (0.17 - i * 0.02)]]) } })) } })
  } },
  medal: { drape: [0.24, 0.52], make({ s, st, n, d, z, lay }) {
    const R = z(0.105, 0.14, 0.18, 0.23), r = R * (n > 1 ? 0.4 : 0.46); lay(station(s, () => s.hang(V(0, -IN, 0), () => {
      const E = s.jump(V(0, 0, 0), DOWN, X, EYE, W, EYE * 1.5, W * 1.3), c = V(0, E.y - EYE - R * 1.022, 0); s.eye(E, F, EYE, W); lathe(s, [[0, -0.12], [0.98, -0.12], [1.02, -0.06], [1.0, 0], [0.93, 0.01], [0.88, -0.035], [0.5, -0.02], [0, 0]], R, c, 64, flat); const top = (q: number) => q > 0.93 ? 0 : q > 0.88 ? -0.035 * R : -0.02 * R
      s.twist(circle(56, t => V(c.x + Math.cos(t) * R * 0.955, c.y + Math.sin(t) * R * 0.955, 0.006)), R * 0.05, { closed: true }); s.grains(circle(80, t => V(c.x + Math.cos(t) * R * 0.855, c.y + Math.sin(t) * R * 0.855, top(0.8) + 0.003)), R * 0.028, true); s.set(st[0], V(c.x, c.y, s.base(st[0], r) - 0.002), F, r, V(0, 1, 0), { back: true })
      const inn = s.reach(st[0], r, 0) / R + 0.02, m = n > 1 ? n - 1 : 0, r2 = R * z(0.115, 0.12, 0.125, 0.13); for (let i = 0; i < m; i++) { const a = UP + (i + 0.5) / m * P2; s.fit(j => { const q = R * (0.715 + j * 0.01); s.set(st[i + 1], V(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q, top(0.7) + s.base(st[i + 1], r2) + 0.001), F, r2, V(Math.cos(a), Math.sin(a), 0), { back: true }) }, 5) }
      // rays, or petals, laid flat on the disc between the stones
      const N = m ? m * z(2, 2, 3, 3) : 12; for (let i = 0; i < N; i++) { const a = UP + (i + (m ? 0 : 0.5)) / N * P2, near = m ? Math.min(...Array.from({ length: m }, (_, j) => { const b = UP + (j + 0.5) / m * P2; return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) })) : 9; if (near * 0.7 < 0.2 || inn > 0.72) continue; const q = (f: number, w: number) => V(c.x + (Math.cos(a) * f - Math.sin(a) * w) * R, c.y + (Math.sin(a) * f + Math.cos(a) * w) * R, top(0.7) + 0.0025), wd = Math.min(0.1, 0.55 * 2 / N); s.wire([q(inn, 0), q((inn + 0.8) * 0.52, wd), q(0.79, 0), q((inn + 0.8) * 0.52, -wd)], 0.0038, { closed: true, seg: 26, wood: true }); s.bead(q((inn + 0.8) * 0.53, 0), R * 0.026) }
      if (d === 'knot') { const e = V(0, c.y - R * 1.02 - EYE, -0.05 * R); s.eye(e, F, EYE, W); s.silkDrop(e, 0.045, 0.22, EYE) }
    }), z(0.0205, 0.023, 0.026, 0.03)))
  } },
  locket: { drape: [0.24, 0.52], make({ s, st, n, z, lay, d }) {
    const R = z(0.085, 0.115, 0.15, 0.195), H = R * 1.22, T = R * 0.36, r = R * 0.42; lay(station(s, () => s.hang(V(0, -IN, 0), () => {
      const E = s.jump(V(0, 0, 0), DOWN, X, EYE, W, EYE * 1.5, W * 1.3), c = V(0, E.y - EYE - H - 0.004, 0), up = (x: number, y: number) => 0.012 + T * Math.sqrt(Math.max(0, 1 - (x / R) ** 2 - (y / H) ** 2)) ** 0.8, p = (x: number, y: number, e = 0) => V(c.x + x, c.y + y, up(x, y) + e); s.eye(E, F, EYE, W)
      // two shells and the crack between them
      for (const k of [1, -1]) { const g = Array.from({ length: 13 }, (_, i) => { const f = i / 12 * UP; return new THREE.Vector2(Math.cos(f), 0.012 / T + Math.sin(f) ** 0.8) }); const o = new THREE.LatheGeometry([new THREE.Vector2(0.0, 0.004 / T), new THREE.Vector2(0.97, 0.004 / T), ...g].reverse(), 60); s.put(outward(o).applyMatrix4(new THREE.Matrix4().makeRotationX(k * UP)).scale(R, H, T).translate(c.x, c.y, 0), WOOD[0]) }
      s.wire(circle(48, t => V(c.x + Math.cos(t) * R * 0.985, c.y + Math.sin(t) * H * 0.985, 0)), 0.0052, { closed: true, wood: true }); for (const y of [-1, 0, 1]) s.put(new THREE.CylinderGeometry(0.0085, 0.0085, H * 0.13, 14).translate(c.x - R * 1.02, c.y + y * H * 0.135, 0), WOOD[0]); s.bead(V(c.x + R * 1.01, c.y, 0), 0.0125)
      s.twist(circle(56, t => p(Math.cos(t) * R * 0.86, Math.sin(t) * H * 0.86, 0.001)), R * 0.042, { closed: true }); s.set(st[0], V(c.x, c.y, up(r * 0.55, 0) + s.base(st[0], r) - 0.002), F, r, V(0, 1, 0), { back: true })
      const a0 = Math.max(s.reach(st[0], r, UP), s.reach(st[0], r, LOW)) / H; for (const k of [-1, 1]) { const y = (a0 + 0.8) / 2; if (n > 1 && a0 < 0.6) { const q = R * 0.12, g = st[n > 2 && k < 0 ? 2 : 1]; s.fit(i => s.set(g, V(c.x, c.y + k * H * (y + i * 0.012), up(q * 0.6, H * y) + s.base(g, q)), F, q, V(0, k, 0), { back: true }), 5) }
        for (const e of [-1, 1]) for (const [w0, w1] of [[0.62, 0.28], [0.28, 0.5]]) { const Q = (u: number, v: number) => p(R * e * u, H * k * v, 0.0012); if (a0 < 0.62) s.wire([Q(w1 * 0.7, 0.68), Q(w0 * 0.8, 0.6), Q(0.66, 0.36), Q(0.6, 0.22), Q(0.52, 0.28)], 0.0036, { seg: 26, wood: true }) } }
      if (d === 'knot') { const e = V(0, c.y - H - EYE - 0.004, 0); s.eye(e, F, EYE, W); s.silkDrop(e, 0.045, 0.22, EYE) }
    }), z(0.0205, 0.023, 0.026, 0.03)))
  } },
  moon: { drape: [0.33, 0.62], make({ s, st, n, d, z, lay }) {
    const R = z(0.13, 0.175, 0.225, 0.29), T = R * 0.19, a0 = Math.PI * 1.02, turn = Math.PI * 0.96, tip = R * Math.cos(0.06), w = (_: number, t: number) => T * Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, t))) ** 0.85 + 0.0042, y0 = -0.05 * R
    lay({ len: 2 * (tip + EYE + IN), make: () => {
      const N = 72, ps: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * turn, q = w(a, t); for (let j = 0; j <= 14; j++) { const b = j / 14 * P2, e = R - T * 0.4 + Math.cos(b) * q + q * 0.4; ps.push(Math.cos(a) * e, y0 + Math.sin(a) * e, Math.sin(b) * q * 0.42) } } for (let i = 0; i < N; i++) for (let j = 0; j < 14; j++) { const q = i * 15 + j; ix.push(q, q + 15, q + 1, q + 1, q + 15, q + 16) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); s.put(g, WOOD[0])
      const at2 = (t: number, e: number, zz = 0) => { const a = a0 + t * turn, q = w(a, t), k = R - T * 0.4 + q * 0.4 + e * q; return V(Math.cos(a) * k, y0 + Math.sin(a) * k, q * 0.42 * Math.sqrt(Math.max(0, 1 - e * e)) + zz) }
      for (const k of [0, 1]) { const p = at2(k, 0), f = k ? 1 : -1; s.eye(V(f * (tip + EYE), 0, 0), F, EYE, W); s.wire([V(p.x, p.y, 0), V(f * (tip + 0.001), 0, 0)], 0.007, { seg: 3, wood: true }); s.bead(V(f * tip, 0, 0), 0.0105) }
      s.grains(Array.from({ length: 33 }, (_, i) => at2(0.04 + i / 32 * 0.92, 1)), R * 0.026); const r = T * 0.78; s.set(st[0], at2(0.5, 0.05, s.base(st[0], r) - 0.002), F, r, V(0, 1, 0), { back: true }); let e = (s.reach(st[0], r, 0) + 0.004) / (R * turn); const out: { p: THREE.Vector3; f: () => void }[] = []
      for (let i = 1; i < n; i += 2) { const q = r * (i > 2 ? 0.52 : 0.68), dt = q * 1.25 / (R * turn); s.fit(j => { for (const k of [-1, 1]) { const g = st[k > 0 ? i : Math.min(n - 1, i + 1)], t = 0.5 + k * (e + dt + j * 0.01), a = a0 + t * turn; s.set(g, at2(t, 0.05, s.base(g, q) - 0.002), F, q, V(Math.cos(a), Math.sin(a), 0), { back: true }) } }, 6); e += dt * 2.1 + 0.012 }
      for (const k of [-1, 1]) { const m = 4; for (let i = 0; i < m; i++) { const t = 0.5 + k * (e + 0.02 + (0.46 - e) * i / m), q = 0.3 * T * (1 - i * 0.16); if (Math.abs(t - 0.5) < 0.44) { const c = at2(t, 0.1, 0.001); s.wire(circle(14, b => V(c.x + Math.cos(b) * q, c.y + Math.sin(b) * q, c.z)), 0.0034, { closed: true, wood: true }); s.bead(c, q * 0.42) } } }
      const m = z(3, 5, 7, 7); for (let i = 0; i < m; i++) { const f = i - (m - 1) / 2, t = 0.5 + f * 0.68 / m, c = at2(t, 1), a = a0 + t * turn, p = V(c.x + Math.cos(a) * 0.002, c.y - EYE - R * 0.022, 0); if (!f && d === 'knot') continue; s.eye(p, F, EYE, W); out.push({ p, f: () => strand(s, V(0, 0, 0), [['bead', 0.0075], ['pearl', R * 0.062 * (1 - Math.abs(f) * 0.1)], ['bead', 0.007]]) }) }
      if (d === 'knot') { const c = at2(0.5, 1), p = V(0, c.y - EYE - R * 0.022, 0); s.eye(p, F, EYE, W); out.push({ p, f: () => s.silkDrop(V(0, 0, 0), 0.045, 0.2, EYE) }) } return out
    } })
  } },
  riviere: { drape: [0.36, 0.78], make({ s, st, n, z, l, lay }) {
    const r = z(0.05, 0.066, 0.086, 0.112); lay(gem(s, st[0], r), (w, k) => { for (let i = 1; i < 20; i++) { const q = gem(s, mirror(st, n > 1 ? i : 0), Math.max(0.034, r * (1 - 0.052 * i))); if (Math.abs(w.u) + q.len > l.L * z(0.4, 0.42, 0.43, 0.43)) break; w.ring(); w.put(q) } })
  } },
  festoon: { drape: [0.4, 0.78], make(c) {
    // panels, with two lengths of chain between each and the next, the lower one looser
    const { s, st, n, z, lay } = c, r = z(0.056, 0.074, 0.096, 0.124) * (n > 3 ? z(1, 0.92, 0.82, 0.68) : 1), gap = z(0.13, 0.15, 0.17, 0.19)
    const panel = (g: Stone, q: number, i: number, last = false): Part => { const R = Math.max(...Array.from({ length: 12 }, (_, i) => s.reach(g, q, i / 12 * P2))) + 0.015; return { len: 2 * (R + 0.0075 + EYE + IN), make: low => { const zz = -s.base(g, q) - 0.006; s.set(g, V(0, 0, 0), F, q, V(0, 1, 0), { back: true }); halo(s, V(0, 0, zz), R, 0.0062, 6, q * 0.34); for (const k of [-1, 1]) { s.eye(V(k * (R + 0.0075 + EYE), 0, 0), F, EYE, W); s.wire([V(k * R, 0, zz), V(k * (R + 0.0085), 0, 0)], 0.0068, { seg: 3, wood: true }) }
      const out: { p: THREE.Vector3; f: () => void }[] = []; for (const k of [-1, 1]) { if (last && k * i > 0) continue; const A = (low || LOW) + k * 0.85, p = V(Math.cos(A) * (R + 0.0075 + EYE), Math.sin(A) * (R + 0.0075 + EYE), zz); s.eye(p, F, EYE, W); mark.push([i, k, p]) }
      const p = V(Math.cos(low) * (R + 0.0075 + EYE), Math.sin(low) * (R + 0.0075 + EYE), zz); if (low && (!i || z(0, 1, 1, 1))) { s.eye(p, F, EYE, W); out.push({ p, f: () => strand(s, V(0, 0, 0), [['bead', 0.0075], ['pearl', q * 0.24], ['pearl', q * 0.18], ['bead', 0.007]]) }) } return out } } }
    const mark: [number, number, THREE.Vector3][] = [], pos = new Map<string, THREE.Vector3>(), keep = (w: Walk, u0: number, u1: number) => { const m = w.frame(u0, u1); for (const [i, k, p] of mark.splice(0)) pos.set(i + '.' + k, p.clone().applyMatrix4(m)) }
    const half = Math.max(1, Math.ceil((n - 1) / 2)); lay({ ...panel(st[0], r, 0) }, (w, k) => {
      if (k > 0) { const m = w.frame(-w.u, w.u); for (const [i, e, p] of mark.splice(0)) pos.set(i + '.' + e, p.clone().applyMatrix4(m)) }
      for (let i = 1; i <= half; i++) { const g = st[n < 2 ? 0 : Math.min(n - 1, i * 2 - (k > 0 ? 1 : 0))], p = panel(g, r * (1 - 0.13 * i), k * i, i === half); w.links(w.u + k * gap * (1 - 0.1 * i)); const u0 = w.u; w.put(p); keep(w, u0, w.u)
        const A = pos.get(`${k * (i - 1)}.${k}`)!, B = pos.get(`${k * i}.${-k}`)!, from = k > 0 ? A : B, to = k > 0 ? B : A; swag(c, from, to, A.distanceTo(B) * 0.24, (Math.abs(u0) - 0.05) * k) } })
  } },
  collar: { drape: [0.36, 0.7], make({ s, st, n, z, l, lay }) {
    // a strap of small plates with seeds under it, longest in the middle
    const h = z(0.026, 0.032, 0.039, 0.048), len = 2 * (h * 0.72 + EYE * 0.62 + IN), all = l.L * 0.33, plate = (i: number, u = 0): Part => ({ len, make: () => {
      const a = h * 0.72; s.plate([[0, h * 0.4, a * 0.86], [0, -h * 0.4, a * 0.86], [0, 0, a]], 0, 0, h * 0.2, h * 0.13, new THREE.Matrix4()); for (const k of [-1, 1]) s.eye(V(k * (a + EYE * 0.62), 0, 0), F, EYE, W); s.grains(circle(20, t => V(Math.cos(t) * a * 0.55, Math.sin(t) * a * 0.55, h * 0.19)), h * 0.075, true); s.bead(V(0, 0, h * 0.2), h * 0.24)
      if (Math.abs(u) > l.L * 0.205) return
      const p = V(0, -h * 1.0 - EYE * 0.8 - (i % 2 === 0 && i / 2 < n ? h * 0.45 : 0), 0), f = 1 - Math.min(1, i * len / all); s.wire([V(0, -h * 0.8, 0), V(0, p.y + EYE, 0)], 0.0062, { seg: 2, wood: true }); s.eye(p, F, EYE, W); const g = i % 2 === 0 && i / 2 < n ? st[i / 2] : null
      return [{ p, f: () => { if (g) { const q = h * (0.85 + 0.75 * f), wd = Math.max(s.reach(g, q, 0), s.reach(g, q, Math.PI)) / q; hangStone(s, V(0, 0, 0), g, Math.min(q, (2 * len - h * 1.25) * 0.39 / wd), { tips: [[LOW, 0.012]] }) } else { const q = h * (0.3 + 0.16 * f); s.hang(V(0, -IN, 0), () => { const E = s.jump(V(0, 0, 0), DOWN, X, EYE, W, EYE * 1.1, W, EYE, W); s.eye(E, F, EYE, W); lathe(s, [[0, 0], [0.28, -0.05], [0.34, -0.3], [0.6, -0.9], [1, -2.1], [1.02, -2.7], [0.7, -3.3], [0.2, -3.6], [0, -3.62]].reverse(), q, V(0, E.y - EYE + 0.001, 0), 18); s.bead(V(0, E.y - EYE - q * 3.68, 0), q * 0.3) }) } } }] } })
    lay(plate(0), (w, k) => { for (let i = 1; Math.abs(w.u) < all; i++) { w.ring(); w.put(plate(i, w.u)) } })
  } },
  bib: { drape: [0.38, 0.7], make(c) {
    const { s, st, n, z, l, lay } = c, m = z(2, 3, 3, 4), dy = z(0.075, 0.08, 0.092, 0.1), H = dy * (m - 1), r = z(0.05, 0.062, 0.078, 0.098), where = l.L * z(0.13, 0.145, 0.16, 0.175), low: Record<string, THREE.Vector3> = {}
    // three-cornered ends gather the rows, one after another
    const end = (k: number): Part => ({ len: 2 * (0.03 + EYE + IN), make: () => { const e = 0.03; s.wire([V(k * e, 0, 0), V(-k * e, 0.0, 0), V(-k * e, -H * 1.02, 0)], 0.0085, { closed: true, seg: 60, wood: true }); s.wire([V(-k * e, 0, 0.004), V(-k * e, -H, 0.004)], 0.0075, { seg: 8, wood: true }); for (const f of [-1, 1]) s.eye(V(f * (e + EYE), 0, 0), F, EYE, W); s.bead(V(k * e, 0, 0), 0.012); for (let i = 0; i < m; i++) { s.bead(V(-k * e, -i * dy, 0.002), 0.0125); if (i) { const p = V(-k * (e + EYE + 0.004), -i * dy, 0); s.eye(p, F, EYE, W); low[k + '.' + i] = p } } } })
    lay(gem(s, st[0], r * 0.8), (w, k) => { w.links(k * where); const u0 = w.u; w.put(end(k)); const M = w.frame(u0, w.u); for (let i = 1; i < m; i++) low[k + '.' + i].applyMatrix4(M) })
    let y = l.P(0).y, was = s.reach(st[0], r * 0.8, LOW); for (let i = 1; i < m; i++) { const A = low['-1.' + i], B = low['1.' + i], g = st[i % n], q = r * (0.8 + 0.12 * i); y -= was + s.reach(g, q, UP) + 0.042; was = s.reach(g, q, LOW); swag(c, A, B, Math.max(0.03, (A.y + B.y) / 2 - IN * 0.8 - y), 0, w => w.centre(gem(s, g, q, i === m - 1 ? { low: () => { strand(s, V(0, 0, 0), [['bead', 0.008], ['pearl', r * 0.26], ['bead', 0.0075]]) } } : {}))) }
  } },
  choker: { drape: [0.36, 0.66], make({ s, st, n, z, l, lay }) {
    const r = z(0.0135, 0.0165, 0.0165, 0.02), rows = z(2, 3, 4, 4), dy = r * 2.12, H = dy * (rows - 1) / 2, R = Math.max(H * 0.9, 0.05), off = (u: number, y: number) => { const a = l.P(u - 0.004), b = l.P(u + 0.004), x = b.sub(a).normalize(); return l.P(u).addScaledVector(l.N(u).clone().cross(x).normalize(), y) }
    const bar = (g: Stone | null, q: number): Part => { const w = 0.012; return { len: 2 * w, make: () => { for (const k of [-1, 1]) s.wire([V(k * w, -H - r * 1.1, 0), V(k * w, H + r * 1.1, 0)], 0.0068, { seg: 6, wood: true }); for (let i = 0; i <= rows; i++) s.wire([V(-w, (i / rows * 2 - 1) * (H + r * 1.05), 0), V(w, (i / rows * 2 - 1) * (H + r * 1.05), 0)], 0.0062, { seg: 2, wood: true }); if (g) s.set(g, V(0, 0, over(s, g, q, 0.0068)), F, q, V(0, 1, 0), { back: true }); else s.grains([V(0, -H - r, 0.004), V(0, H + r, 0.004)], 0.0062); s.wire([V(0, -H - r, 0), V(0, H + r, 0)], 0.0062, { seg: 4, wood: true }) } } }
    const row = (a: number, b: number, clear: number, clearB: number) => { for (let i = 0; i < rows; i++) { const y = i * dy - H, A = Math.min(a, b), B = Math.max(a, b), m = 14; s.wire(Array.from({ length: m + 1 }, (_, j) => off(A - 0.004 + (B - A + 0.008) * j / m, y)), 0.0036, { wood: true, seg: 60 }); const la = a < b ? clear : clearB, lb = a < b ? clearB : clear, N = Math.floor((B - A - la - lb) / (r * 1.99)), pad = (B - A - la - lb - N * r * 1.99) / 2; for (let j = 0; j < N; j++) { const u = A + la + pad + r + j * r * 1.99; s.pearl(off(u, y), r) } } }
    const half = Math.max(1, Math.ceil((n - 1) / 2)), step = l.L * 0.31 / half 
    lay(bar(st[0], R), (w, k) => { for (let i = 1; i <= half; i++) { const g = st[n < 2 ? 0 : Math.min(n - 1, i * 2 - (k > 0 ? 1 : 0))], to = k * (step * i - 0.012); row(w.u, to, 0.008, 0.008); w.u = to; w.put(bar(i < half || n > 2 ? g : null, R * 0.62)) }
      const e = { len: 2 * (0.034 + EYE + IN), make: () => { const x = 0.034 + EYE + IN; s.wire([V(k * 0.034, 0, 0), V(-k * (x + 0), H, 0), V(-k * (x + 0), -H, 0)], 0.0068, { closed: true, seg: 40, wood: true }); s.wire([V(-k * x, H, 0), V(-k * x, -H, 0)], 0.0066, { seg: 4, wood: true }); s.eye(V(k * (0.034 + EYE), 0, 0), F, EYE, W); s.bead(V(k * 0.034, 0, 0), 0.0105) } }; w.put(e) })
  } },
  torc: { drape: [0.36, 0.72], make({ s, st, n, z, l }) {
    const r = z(0.021, 0.027, 0.034, 0.043), g = z(0.075, 0.09, 0.11, 0.14), N = 44, pts = Array.from({ length: N + 1 }, (_, i) => l.P(g + (l.L - g * 2) * i / N)), R = r * 2.6; s.twist(pts, r, { pitch: 5 })
    for (const k of [-1, 1]) { const u = k * g, m = l.N(u), p = l.P(u), T = l.P(u + k * 0.01).sub(p).normalize(), h = st[k < 0 ? 0 : Math.min(1, n - 1)]; lathe(s, [[0, -1.35], [0.62, -1.3], [0.92, -0.9], [1.05, -0.3], [0.96, 0.2], [0.72, 0.5], [0.74, 0.62], [0.6, 0.72], [0.62, 0.9], [0, 0.95]], r * 1.55, p, 28, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), T))); s.made[s.made.length - 1].sawn = true // the stone sits down in it
      const y = m.clone().cross(T).normalize(); s.set(h, p.clone().addScaledVector(m, r * 1.52 + s.base(h, R * 0.62) * (s.metal === 'grass' ? 1 : 0.5)).addScaledVector(T, -r * 0.42), m, R * 0.62, k > 0 ? y : y.negate(), { back: true })
      // wire bound round, where rope meets end
      for (let i = 0; i < 3; i++) { const q = l.P(u + k * r * (1.75 + i * 0.42)), t = l.P(u + k * r * (1.85 + i * 0.42)).sub(q).normalize(), a = m.clone().cross(t).normalize(), b = t.clone().cross(a); s.wire(circle(20, v => q.clone().addScaledVector(a, Math.cos(v) * r * 1.06).addScaledVector(b, Math.sin(v) * r * 1.06)), r * 0.2, { closed: true, wood: true }) }
      for (let i = k > 0 ? 2 : 3; i < n; i += 2) { const v = k * (g + r * 5 + (i > 3 ? r * 5.2 : 0)), q = l.P(v), t = l.P(v + 0.01).sub(q).normalize(), a = m.clone().cross(t).normalize(), b = t.clone().cross(a), S = r * 1.15; for (const e of [-1, 1]) s.wire(circle(20, x => q.clone().addScaledVector(t, e * r * 0.55).addScaledVector(a, Math.cos(x) * r * 1.08).addScaledVector(b, Math.sin(x) * r * 1.08)), r * 0.2, { closed: true, wood: true }); s.set(st[i], q.clone().addScaledVector(m, r * 1.1 + s.base(st[i], S)), m, S, a, { back: true }) }
    }
  } },
  sautoir: { drape: [0.26, 0.92], make({ s, st, n, d, z, l, lay }) {
    const r = z(0.066, 0.088, 0.114, 0.148), cap = r * 0.44, long = z(0.17, 0.21, 0.26, 0.31), rp = z(0.0068, 0.0075, 0.0085, 0.0095)
    const tassel = (e: THREE.Vector3) => s.hang(V(e.x, e.y - IN, e.z), () => { const E = s.jump(e, DOWN, X, EYE, W, EYE * 1.1, W, EYE, W), y = E.y - EYE; s.eye(E, F, EYE, W); lathe(s, [[0, 0.02], [0.3, 0], [0.42, -0.25], [0.95, -0.7], [1.06, -1.2], [0.9, -1.24], [0, -1.1]].reverse(), cap, V(E.x, y, E.z), 28); s.grains(circle(30, t => V(E.x + Math.cos(t) * cap * 1.02, y - cap * 1.1, E.z + Math.sin(t) * cap * 1.02)), cap * 0.1, true); const m = 7
      for (let i = 0; i < m; i++) { const a = i / m * P2, o = V(Math.cos(a), 0, Math.sin(a)), t = V(-o.z, 0, o.x), q = (f: number, v: number, k: number) => V(E.x + o.x * f + t.x * k, y - cap * 1.05 - v * long, E.z + o.z * f + t.z * k), c = new THREE.CatmullRomCurve3([q(cap * 0.7, -0.03, -cap * 0.2), q(cap * 0.86, 0.4, -cap * 0.25), q(cap * 1.02, 0.9, -cap * 0.2), q(cap * 1.08, 1 + 0.03 * Math.sin(i * 3), 0), q(cap * 1.02, 0.9, cap * 0.2), q(cap * 0.86, 0.4, cap * 0.25), q(cap * 0.7, -0.03, cap * 0.2)]), N = Math.floor(c.getLength() / (rp * 1.97)); s.wire(c.getSpacedPoints(24), rp * 0.34, { seg: 40, wood: true }); for (let j = 0; j <= N; j++) s.pearl(c.getPointAt(j / N), rp) } })
    lay(gem(s, st[0], r, { low: () => n > 1 ? hangStone(s, V(0, 0, 0), st[1], r * 0.55, { R: roomy(s, [st[0], r]), eye: EYE, lugs: [LOW], then: k => { if (d === 'knot') s.silkDrop(k.eyes[1], 0.045, 0.24, EYE); else tassel(k.eyes[1]) } }) : d === 'knot' ? s.silkDrop(V(0, 0, 0), 0.05, 0.26, EYE) : tassel(V(0, 0, 0)) }), (w, k) => {
      const beat = l.L * 0.5 / 4.4; for (let i = 0; i < 3; i++) { const g = st[2 + i * 2 + (k > 0 ? 0 : 1)]; if (g || i < 3) { w.links(k * Math.max(Math.abs(w.u) + 0.1, beat * (i + 1) - 0.04)); if (g) w.put(gem(s, g, r * 0.42)); else { w.put({ len: 2 * (0.02 + EYE + IN), make: () => { const q = 0.02; for (const e of [-1, 1]) s.eye(V(e * (q + EYE), 0, 0), F, EYE, W); s.wire([V(-q, 0, 0), V(q, 0, 0)], 0.004, { seg: 2, wood: true }); s.pearl(V(0, 0, 0), q * 0.94); for (const e of [-1, 1]) s.bead(V(e * q * 0.98, 0, 0), 0.0068) } }) } } } })
  } },
}
/** Chain between two eyes, looser than it need be; with something in the middle of it, if you like. */
function swag(c: Neck, a: THREE.Vector3, b: THREE.Vector3, sag: number, u: number, mid?: (w: Walk) => readonly [number, number]) {
  const x = b.clone().sub(a).normalize(), y = V(0, -1, 0), n = c.l.N(u), A = a.clone(), B = b.clone(), N = 12, dirA = x.clone().multiplyScalar(0.6).addScaledVector(y, 0.8).normalize(), dirB = x.clone().multiplyScalar(-0.6).addScaledVector(y, 0.8).normalize(); A.addScaledVector(dirA, IN); B.addScaledVector(dirB, IN)
  const l = lineOf(Array.from({ length: N + 1 }, (_, i) => { const t = i / N, p = A.clone().lerp(B, t).addScaledVector(y, sag * 4 * t * (1 - t)); return c.l.lift && i && i < N ? c.l.lift(p) : p }), false, () => n), w = new Walk(c.s, l, 0, 1, c.s.metal === 'grass' ? 'rope' : 'cable')
  if (!mid) { w.links(l.L); return } w.u = l.L / 2; const [f, g] = mid(w); w.u = f; w.dir = 1; w.links(l.L); w.u = g; w.dir = -1; w.links(0)
}
/** Lays a chain right round: a middle part, what each side does, then chain to the clasp. */
export const laid = (s: Smith, l: Line, chain: Chain, shut = clasp(s)): Neck['lay'] => (mid, side) => {
  const [f, b] = new Walk(s, l, 0, 1, chain).centre(mid), back = new Walk(s, l, l.L / 2, 1, chain).centre(shut); for (const [k, u] of [[1, f], [-1, b]] as const) { const w = new Walk(s, l, u, k, chain); side?.(w, k); const to = k > 0 ? back[1] : back[0] - l.L; if ((to - w.u) * k > 0.02) w.links(to) }
}
export function necks(s: Smith, p: Piece, st: Stone[], body?: Line) {
  const i = SIZES.indexOf(p.size ?? 'm'), z = (<T,>(...v: T[]) => v[i]) as Neck['z'], D = NECKS[p.design!], l = body ?? drape(...D.drape), chain = p.chain ?? 'cable'
  const c: Neck = { s, st, n: st.length, d: p.detail, l, z, from: (u, dir) => new Walk(s, l, u, dir, chain), lay: laid(s, l, chain) }
  D.make(c)
}
export { at }
