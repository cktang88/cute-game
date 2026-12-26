import * as THREE from 'three'
import { M } from './mats.ts'
import { LAYER, type LayerName } from './tex.ts'
/** A finish: colour, second colour (grain, print, vein), and how it meets light. */
export interface Surf { c: string; c2?: string; r: number; m?: number; l?: LayerName; s?: number }
const sf = (c: string, c2: string, r: number, l: LayerName = 'plain', m = 0, s = 0): Surf => ({ c, c2, r, l, m, s })
export const WOODS: Record<string, Surf & { name: string }> = {
  oak: { name: 'Oak', ...sf('#b98a57', '#6f4623', 0.55, 'wood') }, ash: { name: 'Pale ash', ...sf('#dcc29a', '#a88659', 0.6, 'wood') }, walnut: { name: 'Walnut', ...sf('#6e4429', '#2f1a10', 0.42, 'wood') },
  cherry: { name: 'Cherry', ...sf('#a4552f', '#562512', 0.4, 'wood') }, black: { name: 'Blackened oak', ...sf('#3a302b', '#171210', 0.5, 'wood') }, drift: { name: 'Limed oak', ...sf('#c9bba4', '#8f7f69', 0.75, 'wood') },
  cream: { name: 'Buttermilk paint', ...sf('#eee3c9', '#d8c8a4', 0.5, 'paint') }, white: { name: 'Chalk paint', ...sf('#ece9e1', '#d3cec2', 0.55, 'paint') }, sage: { name: 'Sage paint', ...sf('#8c9c7c', '#6d7d60', 0.5, 'paint') },
  olive: { name: 'Olive paint', ...sf('#5d6440', '#3f452b', 0.48, 'paint') }, ink: { name: 'Ink paint', ...sf('#2b3a4a', '#18232e', 0.42, 'paint') }, brick: { name: 'Oxide paint', ...sf('#9a4a35', '#6d3022', 0.5, 'paint') }, duck: { name: 'Duck-egg paint', ...sf('#a9c4bd', '#83a29b', 0.5, 'paint') }, mustard: { name: 'Ochre paint', ...sf('#c99a3f', '#a17a2c', 0.5, 'paint') },
}
export const CLOTHS: Record<string, Surf & { name: string }> = {
  oat: { name: 'Oat linen', ...sf('#ddcfb4', '#ddcfb4', 0.9, 'linen', 0, 0.15) }, chalk: { name: 'Chalk linen', ...sf('#efe9dc', '#efe9dc', 0.9, 'linen', 0, 0.15) }, moss: { name: 'Moss linen', ...sf('#7d8452', '#7d8452', 0.9, 'linen', 0, 0.15) },
  rust: { name: 'Rust linen', ...sf('#b8623a', '#b8623a', 0.9, 'linen', 0, 0.15) }, denim: { name: 'Harbour linen', ...sf('#4c6886', '#4c6886', 0.9, 'linen', 0, 0.15) }, rose: { name: 'Faded rose linen', ...sf('#cf9689', '#cf9689', 0.9, 'linen', 0, 0.15) },
  teal: { name: 'Teal velvet', ...sf('#1f5a5c', '#1f5a5c', 0.75, 'velvet', 0, 1) }, inkv: { name: 'Ink velvet', ...sf('#27345a', '#27345a', 0.75, 'velvet', 0, 1) }, plum: { name: 'Plum velvet', ...sf('#6b2f48', '#6b2f48', 0.75, 'velvet', 0, 1) }, gold: { name: 'Ochre velvet', ...sf('#b8842c', '#b8842c', 0.75, 'velvet', 0, 0.9) }, bottle: { name: 'Bottle velvet', ...sf('#2c4a33', '#2c4a33', 0.75, 'velvet', 0, 1) },
  boucle: { name: 'Boucle', ...sf('#e6dccb', '#e6dccb', 0.95, 'wool', 0, 0.3) }, char: { name: 'Charcoal wool', ...sf('#4a4a4c', '#4a4a4c', 0.95, 'wool', 0, 0.3) }, tan: { name: 'Saddle leather', ...sf('#9c5c32', '#9c5c32', 0.45, 'leather', 0, 0) },
  ticking: { name: 'Harbour stripe', ...sf('#ece6d8', '#3f5d80', 0.9, 'stripe', 0, 0.15) }, rticking: { name: 'Madder stripe', ...sf('#efe5d2', '#b0503a', 0.9, 'stripe', 0, 0.15) }, gingham: { name: 'Apple gingham', ...sf('#f1ead9', '#b8412f', 0.9, 'gingham', 0, 0.1) }, ggingham: { name: 'Pear gingham', ...sf('#f1ecd9', '#8a9a4c', 0.9, 'gingham', 0, 0.1) },
  bloom: { name: 'Hedgerow bloom', ...sf('#e9dfc6', '#a8503f', 0.9, 'bloom', 0, 0.15) }, bbloom: { name: 'Bilberry bloom', ...sf('#e8e2d2', '#46618c', 0.9, 'bloom', 0, 0.15) }, vine: { name: 'Hedgerow vine', ...sf('#ebe2ca', '#66743f', 0.9, 'vine', 0, 0.15) }, dvine: { name: 'Midnight vine', ...sf('#25333f', '#b99a5c', 0.85, 'vine', 0, 0.3) },
}
export const S = {
  brass: sf('#c89a4c', '#7a5524', 0.26, 'patina', 1), copper: sf('#dc8f62', '#8a4a2c', 0.2, 'patina', 1), iron: sf('#3d3b38', '#241f1b', 0.42, 'patina', 0.8), silver: sf('#c9ccd0', '#8b8f95', 0.2, 'patina', 1), enamel: sf('#ece8de', '#d8d2c4', 0.16), porcelain: sf('#f4f0e6', '#e2dccd', 0.12),
  blueware: sf('#46618f', '#2f4670', 0.15), terracotta: sf('#b8694a', '#94503a', 0.85), glaze: sf('#6f8f7c', '#4c6a5a', 0.2), celadon: sf('#a9c0ac', '#8aa592', 0.18), tenmoku: sf('#3a241b', '#7a4a28', 0.2, 'patina'), stoneware: sf('#b7a78f', '#8e7e69', 0.6), marble: sf('#ebe7e0', '#8d8a88', 0.22, 'stone'), slate: sf('#4c5254', '#7a8082', 0.5, 'stone'), limestone: sf('#dccfb4', '#c4b18e', 0.8, 'patina'), soot: sf('#1c1917', '#0f0e0d', 0.95),
  wicker: sf('#b98f58', '#7a5830', 0.75, 'wicker'), cane: sf('#d6b27a', '#4e3820', 0.65, 'cane'), rope: sf('#c9ae7e', '#a08658', 0.9, 'wool'), paper: sf('#f1e6cc', '#d9c9a5', 0.9, 'pages'), wax: sf('#f2e8d2', '#e5d6b6', 0.5), soil: sf('#3c2a1e', '#20150e', 1, 'wool'), black: sf('#1d1c1e', '#111', 0.35), log: sf('#7b5a3c', '#3c2818', 0.9, 'wood'), bark: sf('#5e4a3a', '#352820', 0.95, 'wool'), mirror: sf('#dfe4e6', '#dfe4e6', 0.03, 'plain', 1),
  leafy: sf('#4d7a3a', '#86a85c', 0.5, 'leaf', 0, 0.2), leafd: sf('#2f5a38', '#5e8a55', 0.35, 'leaf', 0, 0.1), leafo: sf('#7f9474', '#a9b99a', 0.6, 'leaf', 0, 0.2), fern: sf('#5f9440', '#8fbb5c', 0.6, 'leaf', 0, 0.2),
}
/** Lampshade and flame finishes. */
export const glow = (c: string, e: number, l: LayerName = 'linen'): Surf => ({ c, c2: c, r: 0.9, l, s: 2 + e })
export const flame: Surf = { c: '#ffb45a', c2: '#ffb45a', r: 1, l: 'plain', s: 7.2 }
export const tint = (s: Surf, c: string, c2 = c): Surf => ({ ...s, c, c2 })
type Bucket = { p: number[]; n: number[]; u: number[]; c: number[]; c2: number[]; s: number[]; i: number[] }
const nb = (): Bucket => ({ p: [], n: [], u: [], c: [], c2: [], s: [], i: [] })
const cc = new Map<string, THREE.Color>(), col = (h: string) => { let c = cc.get(h); if (!c) cc.set(h, c = new THREE.Color(h)); return c }
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1)
export type Rot = { rx?: number; ry?: number; rz?: number }
/** Small modelling kit. Everything lands in a few merged buffers that share the house materials. */
export class Build {
  solid = nb(); leaf = nb(); glass = nb(); extra: THREE.Object3D[] = []
  private m = new THREE.Matrix4(); private stack: THREE.Matrix4[] = []; private nm = new THREE.Matrix3(); s: Surf = S.porcelain; private b = this.solid
  mat(s: Surf) { this.s = s; this.b = this.solid; return this }
  mat2(s: Surf) { this.s = s; this.b = this.leaf; return this }
  /** Colours of the vertices added since `from` in the solid part, each times f(k): for hollows and worn ridges. */
  shade(from: number, f: (k: number) => [number, number, number]) { const b = this.solid; for (let i = from; i < b.p.length / 3; i++) { const q = f(i - from); for (let k = 0; k < 3; k++) { b.c[i * 3 + k] *= q[k]; b.c2[i * 3 + k] *= q[k] } } return this }
  get count() { return this.solid.p.length / 3 }
  matGlass(c = '#dfeee8') { this.s = { c, r: 0.05 }; this.b = this.glass; return this }
  push(x = 0, y = 0, z = 0, r: Rot = {}, sc = 1) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(r.rx ?? 0, r.ry ?? 0, r.rz ?? 0)), V2.set(sc, sc, sc))); return this }
  mirrorX() { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); return this }
  pop() { this.m = this.stack.pop()!; return this }
  /** Run f at each place. */
  at(ps: [number, number, number][], f: (i: number) => void) { ps.forEach((p, i) => { this.push(...p); f(i); this.pop() }); return this }
  /** The four corners of a rectangle, mirrored so shaped legs face outward. */
  four(hx: number, hz: number, f: () => void) { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeTranslation(a * hx, 0, b * hz)).multiply(new THREE.Matrix4().makeScale(a, 1, b)); f(); this.pop() } return this }
  raw(p: ArrayLike<number>, n: ArrayLike<number>, u: ArrayLike<number>, idx: ArrayLike<number>, local?: THREE.Matrix4) {
    const b = this.b, m = local ? new THREE.Matrix4().multiplyMatrices(this.m, local) : this.m, base = b.p.length / 3, s = this.s, c = col(s.c), d = col(s.c2 ?? s.c), l = LAYER[s.l ?? 'plain'], flip = m.determinant() < 0; this.nm.getNormalMatrix(m)
    for (let i = 0; i < p.length; i += 3) {
      V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); b.p.push(V.x, V.y, V.z); V.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(this.nm).normalize(); b.n.push(V.x, V.y, V.z)
      b.u.push(u[i / 3 * 2], u[i / 3 * 2 + 1]); b.c.push(c.r, c.g, c.b); b.c2.push(d.r, d.g, d.b); b.s.push(s.r, s.m ?? 0, l, s.s ?? 0)
    }
    for (let i = 0; i < idx.length; i += 3) flip ? b.i.push(base + idx[i], base + idx[i + 2], base + idx[i + 1]) : b.i.push(base + idx[i], base + idx[i + 1], base + idx[i + 2])
    return this
  }
  private loc(x: number, y: number, z: number, r: Rot) { return new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(r.rx ?? 0, r.ry ?? 0, r.rz ?? 0)), ONE) }
  /** Bevelled box centred on x, z, sitting on y. Grain runs along the longest side. */
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, o: Rot & { b?: number; mid?: boolean } = {}) {
    const B = Math.min(o.b ?? 0.012, w * 0.45, h * 0.45, d * 0.45), H = [w / 2, h / 2, d / 2], p: number[] = [], n: number[] = [], u: number[] = [], id: number[] = [], long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, off = (this.b.p.length * 0.0137) % 3
    const vi = (ax: number, sg: number, a: number, b: number) => (ax * 2 + (sg > 0 ? 1 : 0)) * 4 + (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0)
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) for (const b of [-1, 1]) for (const a of [-1, 1]) {
      const v = [0, 0, 0], A = (ax + 1) % 3, Bx = (ax + 2) % 3; v[ax] = sg * H[ax]; v[A] = a * (H[A] - B); v[Bx] = b * (H[Bx] - B); p.push(...v); const nn = [0, 0, 0]; nn[ax] = sg; n.push(...nn)
      const g = A === long ? A : Bx === long ? Bx : A, t = g === A ? Bx : A; u.push(v[g] + off, v[t] + off * 0.7 + ax * 0.31)
    }
    const quad = (a: number, b: number, c: number, d: number) => {   // orient by geometry
      const P = (i: number) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), A = P(a), cr = P(b).sub(A).cross(P(c).sub(A)), ctr = P(a).add(P(b)).add(P(c)).add(P(d)); cr.dot(ctr) > 0 ? id.push(a, b, c, a, c, d) : id.push(a, c, b, a, d, c)
    }
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) quad(vi(ax, sg, -1, -1), vi(ax, sg, 1, -1), vi(ax, sg, 1, 1), vi(ax, sg, -1, 1))
    if (B > 0)
    // edge between +axis ax and +axis A, running along Bx
    for (let ax = 0; ax < 3; ax++) { for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) quad(vi(ax, s1, s2, -1), vi(ax, s1, s2, 1), vi((ax + 1) % 3, s2, 1, s1), vi((ax + 1) % 3, s2, -1, s1)) }
    if (B > 0) for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { const i0 = vi(0, a, b, c), i1 = vi(1, b, c, a), i2 = vi(2, c, a, b); quad(i0, i1, i2, i2) }
    return this.raw(p, n, u, id, this.loc(x, o.mid ? y : y + h / 2, z, o))
  }
  /** Upholstered block: generous radius and a slight swell. */
  soft(w: number, h: number, d: number, x = 0, y = 0, z = 0, o: Rot & { r?: number; puff?: number; mid?: boolean; n?: number } = {}) {
    const r = Math.min(o.r ?? 0.06, w / 2, h / 2, d / 2), puff = o.puff ?? 0.02, N = o.n ?? 6, H = [w / 2, h / 2, d / 2], p: number[] = [], n: number[] = [], u: number[] = [], id: number[] = []
    const ts = Array.from({ length: N + 1 }, (_, i) => i), len = (k: number, i: number) => { const f = i / N; const I = H[k] - r; return i === 0 ? -H[k] : i === N ? H[k] : i === 1 ? -I - r * 0.3 : i === N - 1 ? I + r * 0.3 : (f - 0.5) * 2 * I * 1.05 }
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const A = (ax + 1) % 3, Bx = (ax + 2) % 3, base = p.length / 3
      for (const j of ts) for (const i of ts) {
        const v = [0, 0, 0]; v[ax] = sg * H[ax]; v[A] = len(A, i); v[Bx] = len(Bx, j); const c = v.map((q, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, q))), dl = v.map((q, k) => q - c[k]), L = Math.hypot(...dl) || 1, nn = dl.map(q => q / L)
        const pf = puff * (1 - (v[A] / H[A]) ** 2) * (1 - (v[Bx] / H[Bx]) ** 2), q = c.map((e, k) => e + nn[k] * r); q[ax] += sg * pf; p.push(...q)
        const sl = [0, 0, 0]; sl[ax] = 0; sl[A] = 2 * v[A] / H[A] ** 2 * puff; sl[Bx] = 2 * v[Bx] / H[Bx] ** 2 * puff; const f = nn.map((e, k) => e + sl[k]), l2 = Math.hypot(...f); n.push(...f.map(e => e / l2)); u.push(...(ax === 0 ? [v[2], v[1]] : ax === 1 ? [v[0], v[2]] : [v[0], v[1]]))
      }
      const W = N + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * W + i; sg > 0 ? id.push(a, a + 1, a + W + 1, a, a + W + 1, a + W) : id.push(a, a + W + 1, a + 1, a, a + W, a + W + 1) }
    }
    return this.raw(p, n, u, id, this.loc(x, o.mid ? y : y + h / 2, z, o))
  }
  /** Scatter cushion with pinched corners and piping. Lies flat; rotate to stand it up. */
  cushion(w: number, d: number, t: number, x: number, y: number, z: number, o: Rot & { pipe?: Surf } = {}) {
    const N = 14, p: number[] = [], n: number[] = [], u: number[] = [], id: number[] = [], f = (a: number, b: number) => Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), 0.5), k1 = Math.sin(x * 91 + z * 57 + w * 33) * 3, big = Math.min(w, d)
    // rounded corners, seams drawn in a little, and creases that run in from them
    const P = (i: number, j: number, s: number) => { const a = Math.sin((i / N - 0.5) * Math.PI), c = Math.sin((j / N - 0.5) * Math.PI), q = 1 - 0.11 * a * a * c * c, e = f(a, c) /* nothing at the seam: the halves have to meet there */, cr = Math.sin(Math.atan2(c, a) * 9 + k1) * Math.pow(Math.max(Math.abs(a), Math.abs(c)), 3) * 0.05 + Math.sin(a * 5 + k1) * Math.sin(c * 4 - k1) * 0.05
      return new THREE.Vector3(a * w / 2 * q * (1 - 0.05 * (1 - c * c) * Math.abs(a)), s * (e * t / 2 * (1 + cr) + big * 0.008 * Math.min(1, e * 3)), c * d / 2 * q * (1 - 0.05 * (1 - a * a) * Math.abs(c))) }
    for (const s of [1, -1]) { const base = p.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const c = P(i, j, s), dx = P(Math.min(N, i + 0.3), j, s).sub(P(Math.max(0, i - 0.3), j, s)), dz = P(i, Math.min(N, j + 0.3), s).sub(P(i, Math.max(0, j - 0.3), s)), nn = dz.cross(dx).multiplyScalar(s).normalize(); p.push(c.x, c.y, c.z); n.push(nn.x, nn.y, nn.z); u.push(c.x + 0.25, c.z + 0.25) }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, W = N + 1; s > 0 ? id.push(a, a + W + 1, a + 1, a, a + W, a + W + 1) : id.push(a, a + 1, a + W + 1, a, a + W + 1, a + W) } }
    const L = this.loc(x, y, z, o); this.raw(p, n, u, id, L)
    if (o.pipe) { const s = this.s; this.mat(o.pipe); const pts: V3[] = []; for (let k = 0; k < 4; k++) for (let i = 0; i < N; i += 2) { const q = k === 0 ? P(i, 0, 1) : k === 1 ? P(N, i, 1) : k === 2 ? P(N - i, N, 1) : P(0, N - i, 1); q.applyMatrix4(L); pts.push([q.x, q.y, q.z]) } this.tube(pts, 0.007, { closed: true, seg: 28, rad: 5 }); this.s = s }
    return this
  }
  /** Turned form. Profile is [radius, height] from bottom to top. Sharp corners get split normals. */
  lathe(pr: [number, number][], x = 0, y = 0, z = 0, o: Rot & { seg?: number; arc?: number } = {}) {
    const sg = o.seg ?? 20, arc = o.arc ?? 6.28318, p: number[] = [], n: number[] = [], u: number[] = [], id: number[] = []; let L = 0
    const N2 = pr.slice(1).map((q, i) => { const dr = q[0] - pr[i][0], dy = q[1] - pr[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l] })
    for (let k = 0; k < pr.length - 1; k++) {
      const [r0, y0] = pr[k], [r1, y1] = pr[k + 1], a = N2[k], pv = N2[k - 1], nx = N2[k + 1], sm = (b?: number[]) => b && a[0] * b[0] + a[1] * b[1] > 0.5 ? [a[0] + b[0], a[1] + b[1]] : a, n0 = sm(pv), n1 = sm(nx), seg = Math.hypot(r1 - r0, y1 - y0), base = p.length / 3
      for (let i = 0; i <= sg; i++) { const t = i / sg * arc, c = Math.cos(t), s = Math.sin(t); for (const [r, yy, nn, l] of [[r0, y0, n0, L], [r1, y1, n1, L + seg]] as [number, number, number[], number][]) { const q = Math.hypot(nn[0], nn[1]); p.push(c * r, yy, -s * r); n.push(c * nn[0] / q, nn[1] / q, -s * nn[0] / q); u.push(l, t * Math.max(r0, r1, 0.03)) } }
      for (let i = 0; i < sg; i++) { const e = base + i * 2; id.push(e, e + 2, e + 3, e, e + 3, e + 1) }
      L += seg
    }
    return this.raw(p, n, u, id, this.loc(x, y, z, o))
  }
  cyl(r0: number, r1: number, h: number, x = 0, y = 0, z = 0, o: Rot & { seg?: number } = {}) { const b = Math.min(0.006, h * 0.2, r0 * 0.3 + 0.001); return this.lathe([[0, 0], [Math.max(0, r0 - b), 0], [r0, b], [r1, h - b], [Math.max(0, r1 - b), h], [0, h]], x, y, z, { seg: 16, ...o }) }
  ball(r: number, x: number, y: number, z: number, o: { sy?: number; seg?: number } = {}) { const n = 8; return this.lathe(Array.from({ length: n + 1 }, (_, i) => [Math.sin(i / n * Math.PI) * r, -Math.cos(i / n * Math.PI) * r * (o.sy ?? 1)] as [number, number]), x, y, z, { seg: o.seg ?? 12 }) }
  /** Swept round section through points; radius may taper. */
  tube(pts: V3[], r: number | ((t: number) => number), o: { closed?: boolean; seg?: number; rad?: number } = {}) {
    const cv = pts.length === 2 ? new THREE.LineCurve3(new THREE.Vector3(...pts[0]), new THREE.Vector3(...pts[1])) : new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), o.closed), S1 = pts.length === 2 ? (o.seg ?? 1) : (o.seg ?? pts.length * 4), K = o.rad ?? 8, f = cv.computeFrenetFrames(S1, !!o.closed), L = cv.getLength(), p: number[] = [], n: number[] = [], u: number[] = [], id: number[] = []
    for (let i = 0; i <= S1; i++) { const t = i / S1, c = cv.getPointAt(t), R = typeof r === 'number' ? r : r(t); for (let k = 0; k <= K; k++) { const a = k / K * 6.28318, nn = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); p.push(c.x + nn.x * R, c.y + nn.y * R, c.z + nn.z * R); n.push(nn.x, nn.y, nn.z); u.push(t * L, k / K * 6.28 * Math.max(R, 0.01)) } }
    for (let i = 0; i < S1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k; id.push(a, a + 1, a + K + 2, a, a + K + 2, a + K + 1) }
    if (!o.closed) for (const [i, s] of [[0, 1], [S1, -1]]) { const t = f.tangents[i], c = cv.getPointAt(i / S1), b = p.length / 3; p.push(c.x, c.y, c.z); n.push(-t.x * s, -t.y * s, -t.z * s); u.push(0, 0); for (let k = 0; k <= K; k++) { const a = i * (K + 1) + k; p.push(p[a * 3], p[a * 3 + 1], p[a * 3 + 2]); n.push(-t.x * s, -t.y * s, -t.z * s); u.push(0, 0) } for (let k = 0; k < K; k++) s > 0 ? id.push(b, b + k + 2, b + k + 1) : id.push(b, b + k + 1, b + k + 2) }
    return this.raw(p, n, u, id)
  }
  /** Flat outline in x,y extruded along z, with a bevel. */
  shape(sh: THREE.Shape, d: number, x = 0, y = 0, z = 0, o: Rot & { b?: number; seg?: number } = {}) {
    const B = o.b ?? 0.008, g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, d - B * 2), bevelEnabled: B > 0, bevelSize: B, bevelOffset: -B, bevelThickness: B, bevelSegments: 1, curveSegments: o.seg ?? 10 }).translate(0, 0, -d / 2 + B), P = g.attributes.position, N = g.attributes.normal, u: number[] = [], id: number[] = []
    for (let i = 0; i < P.count; i++) { u.push(P.getY(i) + P.getZ(i), P.getX(i)); id.push(i) } this.raw(P.array, N.array, u, id, this.loc(x, y, z, o)); g.dispose(); return this
  }
  /** Any three.js geometry (leaves, cloth). UVs are kept, times k. */
  geo(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, o: Rot & { k?: number } = {}) { const P = g.attributes.position, U = g.attributes.uv, k = o.k ?? 1, u: number[] = []; for (let i = 0; i < P.count; i++) u.push(U ? U.getX(i) * k : 0, U ? U.getY(i) * k : 0); return this.raw(P.array, g.attributes.normal.array, u, g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), this.loc(x, y, z, o)) }
  add(o: THREE.Object3D) { o.applyMatrix4(this.m); this.extra.push(o); return this }
  static geom(b: Bucket) { const g = new THREE.BufferGeometry(), f = (k: string, a: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', b.p, 3); f('normal', b.n, 3); f('uv', b.u, 2); f('color', b.c, 3); f('color2', b.c2, 3); f('surf', b.s, 4); g.setIndex(b.i); return g }
  done(o: { mat?: THREE.Material; cast?: boolean } = {}) {
    const g = new THREE.Group(); for (const [b, m] of [[this.solid, o.mat ?? M.solid], [this.leaf, M.leaf], [this.glass, M.glass]] as const) if (b.i.length) { const k = new THREE.Mesh(Build.geom(b), m); k.castShadow = o.cast ?? m !== M.glass; k.receiveShadow = true; if (m === M.glass) k.renderOrder = 3; g.add(k) }
    this.extra.forEach(e => g.add(e)); return g
  }
}
export type V3 = [number, number, number]
/** Merge many built objects into one geometry per shared material. Returns what could not be merged. */
/** Triangles as built: core/lod.ts keeps its coarser versions behind them in the same index, and those must never be merged in. */
const whole = (g: THREE.BufferGeometry): number => g.userData.lodFull ?? g.index!.count
export function mergeInto(objs: THREE.Object3D[], target: THREE.Group) {
  const bk = new Map<THREE.Material, THREE.Mesh[]>(), live: THREE.Object3D[] = []
  const walk = (o: THREE.Object3D) => { if (o.userData.live) { live.push(o); return } const m = o as THREE.Mesh; if (m.isMesh) { const mt = m.material as THREE.Material; if (mt.userData.shared && m.geometry.attributes.surf) { if (!bk.has(mt)) bk.set(mt, []); bk.get(mt)!.push(m) } else live.push(o) } if (!m.isMesh) o.children.forEach(walk) }
  objs.forEach(o => { o.updateMatrixWorld(true); walk(o) })
  const nm = new THREE.Matrix3(), v = new THREE.Vector3()
  for (const [mt, ms] of bk) {
    let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += whole(m.geometry) }
    const A: Record<string, Float32Array> = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), color: new Float32Array(nv * 3), color2: new Float32Array(nv * 3), surf: new Float32Array(nv * 4) }, I = new Uint32Array(ni); let vo = 0, io = 0
    for (const m of ms) {
      const g = m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, c = g.attributes.position.count; nm.getNormalMatrix(m.matrixWorld)
      for (let i = 0; i < c; i++) { v.fromArray(P, i * 3).applyMatrix4(m.matrixWorld).toArray(A.position, (vo + i) * 3); v.fromArray(N, i * 3).applyMatrix3(nm).normalize().toArray(A.normal, (vo + i) * 3) }
      A.uv.set(g.attributes.uv.array, vo * 2); A.color.set(g.attributes.color.array, vo * 3); A.color2.set(g.attributes.color2.array, vo * 3); A.surf.set(g.attributes.surf.array, vo * 4)
      const ix = g.index!.array; const ni = whole(g); for (let i = 0; i < ni; i++) I[io + i] = ix[i] + vo; vo += c; io += ni
    }
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(A[k], k === 'uv' ? 2 : k === 'surf' ? 4 : 3)); g.setIndex(new THREE.BufferAttribute(I, 1))
    const k = new THREE.Mesh(g, mt); k.castShadow = mt !== M.glass; k.receiveShadow = true; if (mt === M.glass) k.renderOrder = 3; target.add(k)
  }
  return live
}
