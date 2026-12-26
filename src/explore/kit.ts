/** Geometry kit. Everything is written straight into merged buffers in local metres. */
import { measure } from './truth.ts'
import { answer, type Note, type Thing } from './answers.ts'
import { ACTS } from '../critters/acts.ts'
import * as THREE from 'three'
import type { Collider, Ctx } from '../core/types.ts'
import { heightAt as valleyHeight, rng } from '../world/layout.ts'
/** The ground places are built on. The bench for a land that has no ground yet (bench.ts) lays its own under it. */
export const land = { h: valleyHeight }
const heightAt = (x: number, z: number) => land.h(x, z)
import { plantGuest } from '../world/flora/api.ts'
import { S, type Surf, uber, uberDouble, leafMaterial, leafDepth, poolMat, glassMat } from './material.ts'
import { addLod, dropLod } from './lod.ts'

export type P3 = readonly [number, number, number]
export type Rand = () => number
/** The gesture for a deed, by the verb its prompt begins with. Until critters has 'strike', 'push' and 'pull', the nearest one there is. */
const VERBS: [RegExp, string, string][] = [[/^(Strike|Drum|Knock|Ring|Set them)/, 'strike', 'place'], [/^(Press|Push)/, 'push', 'place'], [/^(Raise|Lower|Run the|Wind up)/, 'crank', 'shake'], [/^Pull/, 'pull', 'shake'], [/^(Tap|Add|Drop)/, 'place', 'place'], [/^(Pick up|Take|Lift|Reach|Straighten)/, 'pick', 'pick'], [/^Shake/, 'shake', 'shake']]
type Deed = Parameters<Ctx['player']['act']>[0]
export const deed = (verb: string): Deed | null => { const v = VERBS.find(q => q[0].test(verb)); return v ? (v[1] in ACTS ? v[1] : v[2]) as Deed : null }
const cc = new THREE.Color(), lin = new Map<string, [number, number, number]>()
export const rgb = (h: string): [number, number, number] => { let v = lin.get(h); if (!v) { cc.set(h); v = [cc.r, cc.g, cc.b]; lin.set(h, v) } return v }
export const mix3 = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

const h3 = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** 3D value noise, -1..1 */
export function n3(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  return l(l(l(h3(i, j, k), h3(i + 1, j, k), u), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1
}

// chamfered box template: vertex = axis * 8 + corner (bits x y z)
const BOX: number[] = (() => {
  const out: number[] = [], P = (a: number, c: number) => { const p = [0, 1, 2].map(i => ((c >> i & 1) ? 1 : -1) * (i === a ? 1 : 0.7)); return p }
  const tri = (a: [number, number], b: [number, number], c: [number, number]) => {
    const A = P(...a), B = P(...b), C = P(...c), u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = A.map((q, i) => q + B[i] + C[i])
    const id = (q: [number, number]) => q[0] * 8 + q[1]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) out.push(id(a), id(b), id(c)); else out.push(id(a), id(c), id(b))
  }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3
    for (const s of [0, 1]) { const o = s << a; tri([a, o], [a, o | 1 << b], [a, o | 1 << b | 1 << c]); tri([a, o], [a, o | 1 << b | 1 << c], [a, o | 1 << c]) }
    for (const s of [0, 1]) for (const t of [0, 1]) { const o = s << a | t << b, e = o | 1 << c; tri([a, o], [a, e], [b, e]); tri([a, o], [b, e], [b, o]) } }
  for (let c = 0; c < 8; c++) tri([0, c], [1, c], [2, c])
  return out
})()
const icos = new Map<number, { p: Float32Array; i: number[] }>()
function ico(d: number) {
  let r = icos.get(d); if (r) return r
  const g = new THREE.IcosahedronGeometry(1, d), q = g.attributes.position, m = new Map<string, number>(), p: number[] = [], idx: number[] = []
  for (let k = 0; k < q.count; k++) { const key = `${Math.round(q.getX(k) * 1e4)},${Math.round(q.getY(k) * 1e4)},${Math.round(q.getZ(k) * 1e4)}`; let v = m.get(key); if (v === undefined) { v = p.length / 3; m.set(key, v); p.push(q.getX(k), q.getY(k), q.getZ(k)) } idx.push(v) }
  r = { p: new Float32Array(p), i: idx }; icos.set(d, r); return r
}

export interface Style { moss?: number; rough?: number; em?: number; v?: number }
const DEF_ROUGH: Record<Surf, number> = { plain: .8, wood: .82, stone: .95, plaster: .95, cloth: .95, metal: .42, ashlar: .95, window: .1, glow: .3, bark: 1, travertine: .55, thatch: 1, fungus: .6, silk: .72, felt: 0.9, glaze: 0.35, gauze: 0.16 }
export class Batch {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; uv: number[] = []; flow: number[] = []; idx: number[] = []
  m = new THREE.Matrix4(); private nm = new THREE.Matrix3(); private stack: THREE.Matrix4[] = []
  r: Rand; private c: [number, number, number] = [1, 1, 1]; private s = 0; private o = { moss: 0, rough: .8, em: 0, v: .08 }
  private cv: [number, number, number] = [1, 1, 1]; private u0 = 0; private v0 = 0
  water = false; fl: [number, number] = [0, 0]
  /** Things on this batch that answer when tried (answers.ts), in place metres. */ notes: Note[] = []
  note(kind: Thing, x = 0, y = 0, z = 0) { const e = this.m.elements; this.notes.push({ kind, x: e[0] * x + e[4] * y + e[8] * z + e[12], y: e[1] * x + e[5] * y + e[9] * z + e[13], z: e[2] * x + e[6] * y + e[10] * z + e[14] }) }
  constructor(seed = 1) { this.r = rng(seed) }
  get tris() { return this.idx.length / 3 }
  /** Enter a local frame. Pair with pop(). */
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.m.clone()); this.m.multiply(tmpM.compose(tmpV.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz, 'YXZ')), tmpS.set(s, s, s))); this.nm.getNormalMatrix(this.m); return this
  }
  scale(x: number, y: number, z: number) { this.m.multiply(tmpM.makeScale(x, y, z)); this.nm.getNormalMatrix(this.m); return this }
  pop() { this.m.copy(this.stack.pop()!); this.nm.getNormalMatrix(this.m); return this }
  at<T>(x: number, y: number, z: number, ry: number, f: () => T) { this.push(x, y, z, ry); const v = f(); this.pop(); return v }
  use(s: Surf, c: string | readonly [number, number, number], o: Style = {}) { this.s = S[s]; this.c = typeof c === 'string' ? rgb(c) : [...c] as any; this.o = { moss: o.moss ?? 0, rough: o.rough ?? DEF_ROUGH[s], em: o.em ?? 0, v: o.v ?? .08 }; this.fresh(); return this }
  /** New slight colour and grain offset; each piece gets one. */
  fresh() { const k = 1 + (this.r() - .5) * 2 * this.o.v, w = (this.r() - .5) * this.o.v * .35; this.cv = [this.c[0] * k * (1 + w), this.c[1] * k, this.c[2] * k * (1 - w)]; this.u0 = this.r() * 40; this.v0 = this.r() * 40 }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, shade = 1) {
    const e = this.m.elements, n = this.nm.elements
    this.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14])
    const a = n[0] * nx + n[3] * ny + n[6] * nz, b = n[1] * nx + n[4] * ny + n[7] * nz, c = n[2] * nx + n[5] * ny + n[8] * nz, l = Math.hypot(a, b, c) || 1
    this.nor.push(a / l, b / l, c / l); this.col.push(this.cv[0] * shade, this.cv[1] * shade, this.cv[2] * shade)
    if (this.water) this.flow.push(this.fl[0], this.fl[1]); else this.mat.push(this.s, this.o.moss, this.o.rough, this.o.em)
    this.uv.push(u, v); return this.pos.length / 3 - 1
  }
  get uvo(): [number, number] { return this.s === 6 ? [0, 0] : [this.u0, this.v0] }
  /** Bevelled box, centred. `ch` chamfer, `wonk` random corner displacement (hand-made look). */
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, ch = Math.min(.035, Math.min(w, h, d) * .22), wonk = 0, taper = 1) {
    this.fresh(); const rot = ry || rx || rz || x || y || z; if (rot) this.push(x, y, z, ry, rx, rz)
    const H = [w / 2, h / 2, d / 2], L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, base = this.pos.length / 3, [uo, vo] = this.uvo
    const jx: number[] = []; for (let i = 0; i < 24; i++) jx.push(wonk ? (this.r() - .5) * 2 * wonk : 0)
    for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) {
      const p = [0, 1, 2].map(i => ((c >> i & 1) ? 1 : -1) * (H[i] - (i === a ? 0 : ch))), n = [0, 0, 0]; n[a] = (c >> a & 1) ? 1 : -1
      if (taper !== 1 && p[1] > 0) { p[0] *= taper; p[2] *= taper }
      const t1 = (a + 1) % 3, t2 = (a + 2) % 3; let U: number, V: number
      if (this.s === 6 || this.s === 4) { V = a === 1 ? p[2] : p[1] + H[1]; U = a === 0 ? p[2] : p[0] } else { const g = a === L ? t1 : L; U = p[g]; V = p[g === t1 ? t2 : t1] + a * .37 }
      this.vert(p[0] + jx[c * 3], p[1] + jx[c * 3 + 1], p[2] + jx[c * 3 + 2], n[0], n[1], n[2], U + uo, V + vo)
    }
    for (const i of BOX) this.idx.push(base + i)
    if (rot) this.pop(); return this
  }
  /** Box from a to b (a beam, a plank, a rail). */
  beam(a: P3, b: P3, w: number, h: number, ch?: number, roll = 0) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.divideScalar(l)
    const yaw = Math.atan2(-d.z, d.x), pit = Math.asin(d.y); this.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, yaw); this.push(0, 0, 0, 0, 0, pit); if (roll) this.push(0, 0, 0, 0, roll)
    this.box(l, h, w, 0, 0, 0, 0, 0, 0, ch); if (roll) this.pop(); this.pop(); this.pop(); return this
  }
  quad(a: P3, b: P3, c: P3, d: P3, uv?: number[], shade = 1) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], [uo, vo] = this.uvo
    const lu = Math.hypot(...u), lv = Math.hypot(...v), q = uv ?? [0, 0, lu, 0, lu, lv, 0, lv], k = this.pos.length / 3
    ;[a, b, c, d].forEach((p, i) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], q[i * 2] + uo, q[i * 2 + 1] + vo, shade)); this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); return this
  }
  tri(a: P3, b: P3, c: P3) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = this.pos.length / 3; for (const p of [a, b, c]) this.vert(p[0], p[1], p[2], n[0], n[1], n[2], p[0] + p[2], p[1]); this.idx.push(k, k + 1, k + 2); return this }
  /** Flat polygon (convex or star-shaped round its first point) in the local xy plane, facing +z, extruded back by d. */
  prism(pts: readonly (readonly [number, number])[], d: number) {
    this.fresh(); const [uo, vo] = this.uvo, tr = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])
    for (const z of [0, -d]) { const k = this.pos.length / 3; for (const p of pts) this.vert(p[0], p[1], z, 0, 0, z ? -1 : 1, p[0] + uo, p[1] + vo); for (const t of tr) { const [a, b, c] = t, s = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]) > 0; if (s !== !!z) this.idx.push(k + a, k + b, k + c); else this.idx.push(k + a, k + c, k + b) } }
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1] })
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; const [A, B] = area > 0 ? [p, q] : [q, p]; this.quad([A[0], A[1], -d], [B[0], B[1], -d], [B[0], B[1], 0], [A[0], A[1], 0]) }); return this
  }
  /** Round tube along points. rad: number per point or fn(t, angle). */
  tube(pts: readonly P3[], rad: number | ((t: number, a: number) => number), seg = 8, cap = true) {
    this.fresh(); const n = pts.length, [uo, vo] = this.uvo, R = typeof rad === 'number' ? () => rad : rad, k = this.pos.length / 3
    const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), pv = new THREE.Vector3(); let L = 0
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      if (!i) { N.set(Math.abs(T.y) > .9 ? 1 : 0, Math.abs(T.y) > .9 ? 0 : 1, 0) } N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N)
      if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); const t = i / (n - 1), rr = R(t, 0)
      for (let j = 0; j <= seg; j++) { const an = j / seg * 6.28318, r = R(t, j === seg ? 0 : an), c = Math.cos(an), s = Math.sin(an); pv.set(N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s); this.vert(pts[i][0] + pv.x * r, pts[i][1] + pv.y * r, pts[i][2] + pv.z * r, pv.x, pv.y, pv.z, L + uo, j / seg * Math.max(.25, rr) * 6.28 + vo) }
    }
    const w = seg + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = k + i * w + j; this.idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) }
    if (cap) for (const e of [0, n - 1]) { const p = pts[e], q = pts[e ? n - 2 : 1], d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], c = this.vert(p[0], p[1], p[2], d[0], d[1], d[2], uo, vo); const f = this.pos.length / 3; for (let j = 0; j < seg; j++) { this.copyVert(k + e * w + j); this.setNormal(this.pos.length / 3 - 1, d as any) } for (let j = 0; j < seg; j++) { const a = f + j, b = f + (j + 1) % seg; if (e) this.idx.push(c, a, b); else this.idx.push(c, b, a) } }
    return this
  }
  private copyVert(i: number) { for (let k = 0; k < 3; k++) { this.pos.push(this.pos[i * 3 + k]); this.nor.push(this.nor[i * 3 + k]); this.col.push(this.col[i * 3 + k]) } if (this.water) this.flow.push(this.flow[i * 2], this.flow[i * 2 + 1]); else for (let k = 0; k < 4; k++) this.mat.push(this.mat[i * 4 + k]); this.uv.push(this.uv[i * 2], this.uv[i * 2 + 1]) }
  private setNormal(i: number, d: P3) { tmpV.set(d[0], d[1], d[2]).applyMatrix3(this.nm).normalize(); this.nor[i * 3] = tmpV.x; this.nor[i * 3 + 1] = tmpV.y; this.nor[i * 3 + 2] = tmpV.z }
  cyl(r0: number, r1: number, h: number, x = 0, y = 0, z = 0, seg = 12, bevel = Math.min(.03, r1 * .3)) { return this.lathe([[0, 0], [r0, 0], [r1, h - bevel], [Math.max(0, r1 - bevel), h], [0, h]], x, y, z, seg) }
  /** Surface of revolution, profile [radius, y] from bottom to top. Hard edges stay hard. */
  lathe(pr: readonly (readonly [number, number])[], x = 0, y = 0, z = 0, seg = 16, wob = 0, arc = 6.28318) {
    this.fresh(); const [uo, vo] = this.uvo; let L = 0; const n = pr.length, sm: [number, number][] = []
    for (let i = 0; i < n - 1; i++) { const dx = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dy) || 1; sm.push([dy / l, -dx / l]) }
    for (let i = 0; i < n - 1; i++) {
      const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], l = Math.hypot(r1 - r0, y1 - y0), s = sm[i], pv = sm[i - 1], nx = sm[i + 1]
      const a = pv && pv[0] * s[0] + pv[1] * s[1] > .6 ? [pv[0] + s[0], pv[1] + s[1]] : s, b = nx && nx[0] * s[0] + nx[1] * s[1] > .6 ? [nx[0] + s[0], nx[1] + s[1]] : s, k = this.pos.length / 3
      for (let j = 0; j <= seg; j++) { const an = j / seg * arc, c = Math.cos(an), q = Math.sin(an), w = wob ? 1 + wob * n3(c * 1.7 + 9, y0 * .7, q * 1.7) : 1, w1 = wob ? 1 + wob * n3(c * 1.7 + 9, y1 * .7, q * 1.7) : 1
        const uu = an * Math.max(r0, r1); const wd = this.s === 1 || this.s === 9 || this.s === 11
        this.vert(x + c * r0 * w, y + y0, z + q * r0 * w, c * a[0], a[1], q * a[0], (wd ? L : uu) + uo, (wd ? uu : L) + vo); this.vert(x + c * r1 * w1, y + y1, z + q * r1 * w1, c * b[0], b[1], q * b[0], (wd ? L + l : uu) + uo, (wd ? uu : L + l) + vo) }
      for (let j = 0; j < seg; j++) { const a0 = k + j * 2; if (r0 > 1e-5) this.idx.push(a0, a0 + 1, a0 + 2); if (r1 > 1e-5) this.idx.push(a0 + 1, a0 + 3, a0 + 2) } L += l
    }
    return this
  }
  /** Lumpy ball. cuts > 0 slices flats off it, which makes a boulder. fn can displace further. */
  blob(rx: number, ry: number, rz: number, x = 0, y = 0, z = 0, o: { d?: number; amp?: number; f?: number; cuts?: number; ry?: number; fn?: (p: THREE.Vector3) => void } = {}) {
    this.fresh(); const t = ico(o.d ?? 2), amp = o.amp ?? .12, f = o.f ?? 1.6, k = this.pos.length / 3, sd = this.r() * 50, pl: number[][] = [], [uo, vo] = this.uvo
    for (let i = 0; i < (o.cuts ?? 0); i++) { const a = this.r() * 6.28, e = Math.asin(this.r() * 1.7 - .7); pl.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), .62 + this.r() * .24]) }
    const q = new Float32Array(t.p.length), n = new Float32Array(t.p.length), ed = new Float32Array(t.p.length / 3), ca = Math.cos(o.ry ?? 0), sa = Math.sin(o.ry ?? 0), v = new THREE.Vector3()
    for (let i = 0; i < q.length; i += 3) {
      v.set(t.p[i], t.p[i + 1], t.p[i + 2]); const g = 1 + amp * (n3(v.x * f + sd, v.y * f, v.z * f) + .4 * n3(v.x * f * 2.7 + sd, v.y * f * 2.7, v.z * f * 2.7)); v.multiplyScalar(g)
      let d1 = -9, d2 = -9; for (const c of pl) { const d0 = v.x * c[0] + v.y * c[1] + v.z * c[2] - c[3]; if (d0 > d1) { d2 = d1; d1 = d0 } else if (d0 > d2) d2 = d0 } if (pl.length) ed[i / 3] = d2 > -.02 ? .34 * Math.exp(-(d1 - d2) * 16) : d1 > 0 ? -.1 : .04; for (const c of pl) { const d = v.x * c[0] + v.y * c[1] + v.z * c[2] - c[3]; if (d > 0) { v.x -= c[0] * d * .93; v.y -= c[1] * d * .93; v.z -= c[2] * d * .93 } }
      // boulders weather along their bedding: ledges that step back, and a few cracks across them
      if (pl.length > 9) { const u = (v.y + v.x * .22 + v.z * .13) * 2.6 + sd + .5 * n3(v.x * 1.1, v.z * 1.1 + sd, 3), fr = u - Math.floor(u), le = fr < .22 ? 1 - fr / .22 : 0, cr = Math.max(0, 1 - Math.abs(n3(v.x * 1.5 + sd, v.y * .7, v.z * 1.5)) * 11), k = 1 - .075 * le - .07 * cr * cr + .03 * n3(v.x * 6, v.y * 6 + sd, v.z * 6); v.x *= k; v.z *= k; v.y *= 1 - .05 * cr * cr; ed[i / 3] -= .22 * le + .3 * cr }
      v.set(v.x * rx, v.y * ry, v.z * rz); o.fn?.(v); q[i] = v.x * ca + v.z * sa; q[i + 1] = v.y; q[i + 2] = -v.x * sa + v.z * ca
    }
    for (let i = 0; i < t.i.length; i += 3) { const [a, b, c] = [t.i[i] * 3, t.i[i + 1] * 3, t.i[i + 2] * 3], ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; for (const e of [a, b, c]) { n[e] += X; n[e + 1] += Y; n[e + 2] += Z } }
    for (let i = 0; i < q.length; i += 3) this.vert(x + q[i], y + q[i + 1], z + q[i + 2], n[i], n[i + 1], n[i + 2], q[i] + uo, q[i + 1] + vo, 1 + ed[i / 3])
    for (const i of t.i) this.idx.push(k + i); return this
  }
  ball(r: number, x = 0, y = 0, z = 0, sy = 1, d = 2) { return this.blob(r, r * sy, r, x, y, z, { amp: 0, d }) }
  /** Rows of individual shingles over a quad: eave left, eave right, ridge right, ridge left (seen from outside). */
  shingles(A: P3, B: P3, C: P3, D: P3, o: { w?: number; row?: number; th?: number; cols: string[]; moss?: number; round?: boolean }) {
    const w = o.w ?? .34, row = o.row ?? .27, th = o.th ?? .045, a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), c = new THREE.Vector3(...C), d = new THREE.Vector3(...D)
    const up = d.clone().add(c).sub(a).sub(b).multiplyScalar(.5), sl = up.length(), eave = b.clone().sub(a).normalize(); up.addScaledVector(eave, -up.dot(eave)).normalize(); const n = new THREE.Vector3().crossVectors(eave, up), rows = Math.max(1, Math.round(sl / row)), l = new THREE.Vector3(), r = new THREE.Vector3(), p = new THREE.Vector3()
    // solid underlay
    this.use('wood', '#4c4038', { v: 0 }); const un = (v: THREE.Vector3): P3 => [v.x - n.x * .03, v.y - n.y * .03, v.z - n.z * .03]; this.quad(un(a), un(b), un(c), un(d)); this.quad(un(b), un(a), un(d), un(c), undefined, .8)
    for (let i = 0; i < rows; i++) {
      const t = i / rows; l.copy(a).lerp(d, t); r.copy(b).lerp(c, t); const len = r.distanceTo(l), cnt = Math.max(1, Math.round(len / w)), off = i % 2 ? .5 : 0, hl = sl / rows * 1.45
      for (let j = 0; j < cnt + (off ? 1 : 0); j++) {
        let s0 = (j - off) / cnt, s1 = (j + 1 - off) / cnt; s0 = Math.max(0, s0); s1 = Math.min(1, s1); if (s1 - s0 < .15 / cnt) continue
        this.use('stone', o.cols[Math.floor(this.r() * o.cols.length)], { moss: (o.moss ?? .2) * (.6 + this.r() * .8), v: .1, rough: .78 })
        const j0 = (this.r() - .5) * .05, lift = th * (.85 + this.r() * .5), g = .012, x0 = s0 * len + g, x1 = s1 * len - g, W = x1 - x0, q = (x: number, y: number, h: number): P3 => { p.copy(l).addScaledVector(eave, x).addScaledVector(up, y).addScaledVector(n, h); return [p.x, p.y, p.z] }
        const f = j0 - .02, rd = o.round ? W * .26 : W * .06
        // top face as a hexagon with clipped lower corners, then the exposed butt edge
        const T = [q(x0 + rd, f, lift + .02), q(x1 - rd, f, lift + .02), q(x1, f + rd, lift + .018), q(x1, hl, .012), q(x0, hl, .012), q(x0, f + rd, lift + .018)], k = this.pos.length / 3
        const nn: P3 = [n.x - up.x * .1, n.y - up.y * .1, n.z - up.z * .1]; T.forEach((v, i) => this.vert(v[0], v[1], v[2], nn[0] + eave.x * (i === 1 || i === 2 ? .12 : i === 0 || i === 5 ? -.12 : 0), nn[1], nn[2] + eave.z * (i === 1 || i === 2 ? .12 : i === 0 || i === 5 ? -.12 : 0), v[0], v[2], i === 3 || i === 4 ? .6 : 1)); for (let e = 1; e < 5; e++) this.idx.push(k, k + e, k + e + 1)
        const E = [q(x0, f + rd, 0), q(x0 + rd, f, 0), q(x1 - rd, f, 0), q(x1, f + rd, 0)]; this.quad(E[1], E[2], T[1], T[0], undefined, .8); this.quad(E[0], E[1], T[0], T[5], undefined, .8); this.quad(E[2], E[3], T[2], T[1], undefined, .8)
      }
    }
    return this
  }
  mesh(mat: THREE.Material, cast = true, receive = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n)
    g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('aUv', F(this.uv, 2))
    if (this.water) g.setAttribute('aFlow', F(this.flow, 2)); else g.setAttribute('aMat', F(this.mat, 4))
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox()
    this.pos = []; this.nor = []; this.col = []; this.mat = []; this.uv = []; this.idx = []; this.flow = []; return g
  }
}
const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3()

/** Flowers are flora's modelled ones, never a painted card: the kind nearest in colour, varied from spot to spot. World x, z. */
function flower(x: number, y: number, z: number, size: number, c: readonly number[]) {
  const v = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1, [r, g, b] = c
  if (b > r * 1.05) v < .72 ? plantGuest('lupin', x, z, size * .8, [1, 1, 1], y) : plantGuest('bluebell', x, z, size * .85, [1, 1, 1], y)
  else if (g > .55 * r && b > .5 * r) v < .6 ? plantGuest('daisy', x, z, size * .8, [1, 1, 1], y) : plantGuest('lupin', x, z, size * .75, [1.7, 1.6, 1.1], y)
  else if (g > .3 * r && g > b) plantGuest('buttercup', x, z, size * .8, [1, 1, 1], y)
  else v < .55 ? plantGuest('lupin', x, z, size * .8, [1.75, .95, .98], y) : plantGuest('foxglove', x, z, size * .8, [1, 1, 1], y)
}
export class Leaves {
  /** Set by a Place that stands in the world for good: where its flowers go. */
  root: [number, number] | null = null; private lx = NaN; private lz = NaN
  pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = []; sw: number[] = []; idx: number[] = []
  constructor(public r: Rand) {}
  /** One textured card, lit as if its surface faced (nx,ny,nz). up: stands upright, rooted at y (ferns, grass). */
  card(x: number, y: number, z: number, size: number, nx: number, ny: number, nz: number, cell: number, c: readonly number[], sway = .3, up = false, flat = 0) {
    if (up && cell === 5 && this.root) { if (x !== this.lx || z !== this.lz) flower(this.root[0] + x, y, this.root[1] + z, size, c); this.lx = x; this.lz = z; this.r(); return this }
    if (up && cell === 3) { for (const q of [1, .92, .85, .75, .6]) this.frond(x, y, z, size * q, c, sway); return this }
    const r = this.r, k = this.pos.length / 3; let ax: number, ay: number, az: number, bx: number, by: number, bz: number
    if (up) { const a = r() * 6.28; ax = Math.cos(a); ay = 0; az = Math.sin(a); bx = nx * .35; by = 1; bz = nz * .35 }
    else { // facing roughly along the normal, tipped at random
      let fx = nx + (r() - .5) * 1.5 * (1 - flat), fy = ny + (r() - .5) * 1.5 * (1 - flat), fz = nz + (r() - .5) * 1.5 * (1 - flat), l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l
      const a = r() * 6.28, ux = Math.abs(fy) > .9 ? 1 : 0, uy = ux ? 0 : 1; let tx = uy * fz, ty = -ux * fz, tz = ux * fy - uy * fx; l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l
      const sx = fy * tz - fz * ty, sy = fz * tx - fx * tz, sz = fx * ty - fy * tx, C = Math.cos(a), S = Math.sin(a); ax = tx * C + sx * S; ay = ty * C + sy * S; az = tz * C + sz * S; bx = sx * C - tx * S; by = sy * C - ty * S; bz = sz * C - tz * S
    }
    const h = size / 2, u0 = (cell % 4) / 4, v0 = (cell >> 2) / 2, e = .004, oy = up ? h * .96 : 0
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.pos.push(x + (ax * i + bx * j) * h + (up ? bx * h : 0), y + (ay * i + by * j) * h + oy, z + (az * i + bz * j) * h + (up ? bz * h : 0)); this.nor.push(nx, ny, nz); this.col.push(c[0], c[1], c[2]); this.uv.push(u0 + (i < 0 ? e : .25 - e), v0 + (j < 0 ? .5 - e : e)); this.sw.push(up ? (j < 0 ? 0 : sway) : sway) }
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); return this
  }
  /** One arching fern frond, rooted at the point, leaning out in a random direction. */
  frond(x: number, y: number, z: number, size: number, c: readonly number[], sway = .15) {
    const r = this.r, a = r() * 6.283, dx = Math.cos(a), dz = Math.sin(a), l = size * (.85 + r() * .4), w = l * .34, up = .75 + r() * .35, k = this.pos.length / 3, u0 = .75, m = .8 + r() * .4, N = 4
    let px = 0, py = 0
    for (let i = 0; i <= N; i++) { const t = i / N, an = up * 1.35 - t * t * 1.75, nx = -Math.sin(an) * dx, ny = Math.cos(an), nz = -Math.sin(an) * dz, dk = .5 + .5 * Math.min(1, t * 1.6)
      for (const s of [-1, 1]) { this.pos.push(x + dx * px - dz * s * w, y + py + Math.abs(s) * 0, z + dz * px + dx * s * w); this.nor.push(nx * .5 - dz * s * .25, Math.max(.35, ny), nz * .5 + dx * s * .25); this.col.push(c[0] * m * dk, c[1] * m * dk, c[2] * m * dk); this.uv.push(u0 + (s < 0 ? .004 : .246), .5 - .004 - t * .492); this.sw.push(sway * t) }
      if (i < N) { const e = k + i * 2; this.idx.push(e, e + 1, e + 3, e, e + 3, e + 2) } px += Math.cos(an) * l / N; py += Math.sin(an) * l / N }
    return this
  }
  /** Rounded clump of foliage: bright on top, deep and cool underneath. */
  clump(x: number, y: number, z: number, rx: number, ry: number, rz: number, n: number, size: number, cell: number, lo: string, hi: string, sway = .3, bottom = -.5) {
    const r = this.r, a = rgb(lo), b = rgb(hi)
    for (let i = 0; i < n; i++) { let ny = 1 - (i + .5) / n * (1 - bottom); const an = i * 2.39996 + r() * .5, q = Math.sqrt(Math.max(0, 1 - ny * ny)), nx = Math.cos(an) * q, nz = Math.sin(an) * q, d = .72 + r() * .34, t = Math.min(1, Math.max(0, (ny * .5 + .5) * .8 + (d - .72) * .9 + (r() - .5) * .34 - .08))
      const v = .82 + r() * .3, c = mix3(a, b, t * t * (3 - 2 * t)); this.card(x + nx * rx * d, y + ny * ry * d, z + nz * rz * d, size * (.75 + r() * .5), nx, ny * .8 + .25, nz, cell, [c[0] * v, c[1] * v, c[2] * v], sway) }
    return this
  }
  /** Climbing cover on a wall patch: origin, two edge vectors, normal. density in cards per square metre; mask(u,v) 0..1. */
  climb(o: P3, u: P3, v: P3, n: P3, dens: number, size: number, cell: number, lo: string, hi: string, mask: (u: number, v: number) => number) {
    const r = this.r, ar = Math.hypot(...u) * Math.hypot(...v), a = rgb(lo), b = rgb(hi), N = Math.round(ar * dens)
    for (let i = 0; i < N; i++) { const s = r(), t = r(), m = mask(s, t); if (r() > m) continue; const d = .03 + r() * .16 * m, c = mix3(a, b, Math.min(1, r() * .8 + d * 1.6)); this.card(o[0] + u[0] * s + v[0] * t + n[0] * d, o[1] + u[1] * s + v[1] * t + n[1] * d, o[2] + u[2] * s + v[2] * t + n[2] * d, size * (.65 + r() * .6), n[0] + (r() - .5) * .7, n[1] + .35 + (r() - .5) * .5, n[2] + (r() - .5) * .7, cell, c, .05, false, .55) }
    return this
  }
  mesh() {
    const g = new THREE.BufferGeometry(), F = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n)
    g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('aSway', F(this.sw, 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.idx), 1))
    const m = new THREE.Mesh(g, leafMaterial()); m.customDepthMaterial = leafDepth(); m.castShadow = m.receiveShadow = true; this.pos = []; this.nor = []; this.col = []; this.uv = []; this.sw = []; this.idx = []; return m
  }
}

// ------------------------------------------------------------------ lamps
export interface Lamp { x: number; y: number; z: number; c: [number, number, number]; size: number; power: number; always: boolean; on: number; /** carried about: the light follows x, y, z */ moves?: boolean }
export const lamps: Lamp[] = []
export const lamp = (x: number, y: number, z: number, c = '#ffb255', size = 1, power = 1, always = false) => { const l = { x, y, z, c: rgb(c), size, power, always, on: 1 }; lamps.push(l); return l }

// ------------------------------------------------------------------ places
export const places: Place[] = []
/** A composed spot. Local x/z are relative to (ox, oz); y is world height. */
const footMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, forceSinglePass: true })
export class Place {
  group = new THREE.Group(); r: Rand
  /** main solid / thin double-sided / small props (culled sooner) / leaves / water / glass */
  b: Batch; d: Batch; s: Batch; w: Batch; g: Batch; l: Leaves
  movers: ((ctx: Ctx, dt: number, near: number) => void)[] = []
  /** Set when a place is built a second time in another dress: its lamps are already lit. */ static again = false
  private undo: (() => void)[] = []
  private floor(f: (x: number, z: number) => number, tops = false) { Object.assign(f, { of: tops ? '' : this.id, ox: this.ox, oz: this.oz }) /* for tools/rails.mjs */; const s = this.ctx.spaces.world.platforms; s.add(f); this.undo.push(() => s.delete(f)) }
  /** Take the place out of the world, colliders and all. */
  drop() { for (const f of this.undo) f(); this.undo.length = 0; places.splice(places.indexOf(this), 1); dropLod(this.group); this.group.removeFromParent(); this.group.traverse(o => (o as THREE.Mesh).geometry?.dispose()) }
  small: THREE.Object3D[] = []; big: THREE.Object3D[] = []; dist = 0; cast?: boolean
  constructor(public ctx: Ctx, public id: string, public ox: number, public oz: number, seed: number, public far = 330, public near = 95) {
    this.r = rng(seed); this.b = new Batch(seed + 1); this.d = new Batch(seed + 2); this.s = new Batch(seed + 3); this.w = new Batch(seed + 4); this.w.water = true; this.g = new Batch(seed + 5); this.l = new Leaves(this.r); if (!/^(k$|home)/.test(id)) this.l.root = [ox, oz] // the house is rebuilt with its style, too late to plant
    this.group.position.set(ox, 0, oz); this.group.name = 'place:' + id; places.push(this)
  }
  h(x: number, z: number) { return heightAt(this.ox + x, this.oz + z) }
  private wp(x: number, z: number): [number, number, number] { const e = this.b.m.elements; return [this.ox + e[0] * x + e[8] * z + e[12], this.oz + e[2] * x + e[10] * z + e[14], Math.atan2(-e[2], e[0])] }
  /** Colliders and lamps respect the current frame of batch b. */
  /** The piece of a puzzle, or something too fine to stand on: no paw catches its edge. */
  solo(x: number, z: number, r: number, y0?: number, y1?: number) { this.solid(x, z, r, y0, y1); this.last!.noClimb = true }
  /** the collider added last */ last?: Collider
  solid(x: number, z: number, r: number, y0?: number, y1?: number) { const [X, Z] = this.wp(x, z); this.add({ kind: 'circle', x: X, z: Z, r, y0, y1 }); if (y0 === undefined || y0 < -50) this.feet.push([X - this.ox, Z - this.oz, r, r, 0]) }
  wall(x: number, z: number, hx: number, hz: number, yaw = 0, y0?: number, y1?: number) { const [X, Z, a] = this.wp(x, z); this.add({ kind: 'box', x: X, z: Z, hx, hz, yaw: a + yaw, y0, y1 }); if (y0 === undefined || y0 < -50) this.feet.push([X - this.ox, Z - this.oz, hx, hz, a + yaw]) }
  /** A railing that holds: points along its foot, in the current frame, y in world metres. Nobody walks, runs or jumps past it.
   *  `hop`: a lookout or a bridge, which one may leave on purpose: jump and open the umbrella. `h` is how high it looks. tools/everyrail.mjs tries every length. */
  rail(pts: readonly P3[], o: { hop?: boolean; h?: number } = {}) {
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz); if (L < .02) continue; const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1])
      this.wall((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, L / 2 + .04, .06, -Math.atan2(dz, dx), lo - .35, hi + 2.6); this.last!.rail = this.last!.noClimb = true; if (o.hop) this.last!.hop = hi + (o.h ?? 1) }
  }
  /** Soft contact shade on the ground, in the current frame. Solids and walls get one by themselves. */
  foot(x: number, z: number, rx: number, rz = rx, yaw = 0) { const [X, Z, a] = this.wp(x, z); this.feet.push([X - this.ox, Z - this.oz, rx, rz, a + yaw]) }
  private feet: [number, number, number, number, number][] = []
  private solids: Collider[] = []
  add(c: Collider) { this.last = c; this.solids.push(c); const s = this.ctx.spaces.world.colliders; s.add(c); this.undo.push(() => s.delete(c)) }
  lamp(x: number, y: number, z: number, c?: string, size?: number, power?: number, always?: boolean) { const e = this.b.m.elements; const l = lamp(this.ox + e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], this.oz + e[2] * x + e[6] * y + e[10] * z + e[14], c, size, power, always); if (Place.again) lamps.pop(); return l }
  /** Local point to world. */
  world(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z).applyMatrix4(this.b.m).add(new THREE.Vector3(this.ox, 0, this.oz)) }
  /** Walkable surface over a circle or rotated rectangle, in the current frame; y in world metres (number or fn of local x,z). */
  deck(x: number, z: number, hx: number, hz: number, y: number | ((lx: number, lz: number) => number), yaw = 0) {
    const [X, Z, a0] = this.wp(x, z), a = a0 + yaw, c = Math.cos(a), s = Math.sin(a), R = Math.hypot(hx, hz)
    this.floor((px, pz) => { const dx = px - X, dz = pz - Z; if (dx > R || dx < -R || dz > R || dz < -R) return -Infinity; const lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= hx && Math.abs(lz) <= hz ? (typeof y === 'number' ? y : y(lx, lz)) : -Infinity })
  }
  disc(x: number, z: number, r: number, y: number | ((dx: number, dz: number) => number)) { const [X, Z] = this.wp(x, z); this.floor((px, pz) => { const dx = px - X, dz = pz - Z; return dx * dx + dz * dz > r * r ? -Infinity : typeof y === 'number' ? y : y(dx, dz) }) }
  /** Walk along a polyline (roots, logs, stairs): half-width w, height from the points. */
  trail(pts: readonly P3[], w: number, round = 0) {
    const q = pts.map(p => { const v = this.world(...p); return [v.x, v.y, v.z] }), X0 = Math.min(...q.map(p => p[0])) - w, X1 = Math.max(...q.map(p => p[0])) + w, Z0 = Math.min(...q.map(p => p[2])) - w, Z1 = Math.max(...q.map(p => p[2])) + w
    this.floor((x, z) => { if (x < X0 || x > X1 || z < Z0 || z > Z1) return -Infinity; let best = -Infinity, bd = w * w
      for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))), d = (x - a[0] - dx * t) ** 2 + (z - a[2] - dz * t) ** 2; if (d < bd) { bd = d; best = a[1] + (b[1] - a[1]) * t - (round ? round * (1 - Math.sqrt(1 - Math.min(1, d / (w * w * 1.2)))) : 0) } }
      return best })
  }
  /** Whether `use` gives the hero a gesture by itself. Off where a place directs its own. */
  gestures = true
  /** Coarser levels start this many times further away: for ruins and other open stonework. */
  fine = 1
  use(x: number, y: number, z: number, radius: number, prompt: string | (() => string | null), fn: () => void, priority = 0, hold?: number) { const i = { space: 'world' as const, position: this.world(x, y, z), radius, prompt: typeof prompt === 'string' ? () => prompt : prompt, interact: () => { const at = i.position, kind = hold || !this.gestures ? null : deed(i.prompt() ?? ''); if (kind) void this.ctx.player.act(kind, at).then(fn); else fn() } /* sound and answer come when the paw arrives, not with the key */, priority, hold }; this.ctx.interactables.add(i); this.undo.push(() => this.ctx.interactables.delete(i)); return i }
  /** Bench or perch: sit facing yaw (local). */
  seat(x: number, y: number, z: number, yaw: number, label = 'Sit a while', radius = 1.7) { const e = this.b.m.elements, a = Math.atan2(-e[2], e[0]) + yaw, at = this.world(x, y, z); return Object.assign(this.use(x, y, z, radius, () => this.ctx.player.state === 'sit' ? null : label, () => this.ctx.player.sit(at.clone(), a), -1), { seat: { at, yaw: a, id: this.id } /* for tools */ }) }
  attach(o: THREE.Object3D, small = false) { this.group.add(o); (small ? this.small : this.big).push(o); return o }
  private contact() {
    // bases take up damp and dirt from the soil: darker over the last hand's breadth, a little moss
    const G = new Map<number, number>(), g1 = (i: number, j: number) => { const k = i * 4096 + j; let v = G.get(k); if (v === undefined) G.set(k, v = heightAt(this.ox + i * .75, this.oz + j * .75)); return v }
    for (const b of [this.b, this.s]) for (let i = 0; i < b.pos.length; i += 3) { const x = b.pos[i] / .75, z = b.pos[i + 2] / .75, X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, d = b.pos[i + 1] - (g1(X, Z) * (1 - u) + g1(X + 1, Z) * u) * (1 - v) - (g1(X, Z + 1) * (1 - u) + g1(X + 1, Z + 1) * u) * v
      if (d > .38) continue; const t = Math.max(0, d) / .38, k = .5 + .5 * t * (2 - t); b.col[i] *= k; b.col[i + 1] *= k * 1.02; b.col[i + 2] *= k * .97; const m = i / 3 * 4; if (b.mat[m] === S.stone || b.mat[m] === S.bark) b.mat[m + 1] = Math.min(.9, b.mat[m + 1] + .3 * (1 - t)) }
    if (!this.feet.length) return
    const P: number[] = [], C: number[] = [], I: number[] = [], N = 12, R = [0, 1, 1.2, 1.6], A = [.6, .6, .3, 0]
    for (const [x, z, hx, hz, a] of this.feet) { const c = Math.cos(a), q = Math.sin(a), box = hx !== hz || a !== 0, K = P.length / 3, m = Math.min(.55, Math.max(hx, hz))
      R.forEach((r, i) => { for (let k = 0; k <= N; k++) { const t = k / N * 6.2832, ct = Math.cos(t), st = Math.sin(t), e = box ? 1 / Math.max(Math.abs(ct), Math.abs(st)) ** .8 : 1, g = Math.max(0, r - 1) * m, lx = ct * e * (hx * Math.min(1, r) + g), lz = st * e * (hz * Math.min(1, r) + g), X = x + lx * c + lz * q, Z = z - lx * q + lz * c; P.push(X, this.h(X, Z) + .035, Z); C.push(.018, .024, .012, A[i]) } })
      for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) { const o = K + i * (N + 1) + k; I.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const m = new THREE.Mesh(g, footMat); m.renderOrder = -1; m.name = 'contact'; this.attach(m, true)
  }
  /** The meshes that were attached, as triangles in place coordinates. */
  private attached() { const out: { pos: number[]; idx: number[] }[] = [], v = new THREE.Vector3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(); this.group.updateMatrixWorld(true); inv.copy(this.group.matrixWorld).invert()
    this.group.traverse(o => { const q = o as THREE.Mesh, g = q.geometry as THREE.BufferGeometry | undefined; if (!q.isMesh || (q as unknown as THREE.InstancedMesh).isInstancedMesh || (q.material as THREE.Material).transparent || !g?.index) return; const P = g.getAttribute('position'), pos: number[] = []; m.multiplyMatrices(inv, q.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z) } out.push({ pos, idx: g.index.array as unknown as number[] }) }); return out }
  finish() {
    answer(this, [...this.b.notes, ...this.s.notes])
    this.contact(); const tops = this.id === 'k' ? null : measure(this.id, this.ox, this.oz, this.solids, [this.b, this.s], () => this.attached()); if (tops) this.floor(tops, true)
    const add = (b: Batch, m: THREE.Material, small: boolean, cast = true) => { if (b.idx.length) { const k = this.attach(b.mesh(m, cast), small) as THREE.Mesh; if (m !== poolMat && m !== glassMat) addLod(k, this.ox, this.oz, false, small, this.fine); return k } }
    add(this.b, uber, false); add(this.s, uber, true); add(this.d, uberDouble, true); add(this.w, poolMat, false, false)?.renderOrder !== undefined; const g = add(this.g, glassMat, false, false); if (g) g.renderOrder = 3
    if (this.l.idx.length) addLod(this.attach(this.l.mesh()) as THREE.Mesh, this.ox, this.oz, true)
    this.ctx.spaces.world.scene.add(this.group)
  }
}
/** Pebble-smooth list of points between two, sagging by s. */
export function sag(a: P3, b: P3, s: number, n = 10): P3[] { return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as P3 }) }
/** Catmull-Rom through 3D points. */
export function spline(p: readonly P3[], n: number): P3[] { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))); return c.getPoints(n).map(v => [v.x, v.y, v.z] as P3) }
