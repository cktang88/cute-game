/** Small sculpting kit: parametric surfaces with vertex colours, merged into one geometry per model. */
import * as THREE from 'three'
export type RGB = [number, number, number]
/** gloss, translucency, glow, metal. In gems: kind, clarity, sparkle, facet id. */
export type Surf = [number, number, number, number]
const cache = new Map<string, RGB>(), tmp = new THREE.Color()
export const C = (h: string): RGB => { let c = cache.get(h); if (!c) { tmp.set(h); cache.set(h, c = [tmp.r, tmp.g, tmp.b]) } return c }
export const mix = (a: RGB, b: RGB, t: number): RGB => { t = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
export const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k]
export const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
export const TAU = Math.PI * 2, GOLDEN = 2.399963
const h3 = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export const hash1 = (n: number) => h3(n | 0, 17, 91)
/** 3D value noise 0..1 */
export function n3(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a: number, b: number, t: number) => a + (b - a) * t
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w)
}
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s))
/** Ring placement: angle a around y, at radius r and height y, tilted outward from vertical by t. */
export const ring = (a: number, r: number, y: number, t: number, s = 1, roll = 0) => new THREE.Matrix4().makeRotationY(a).multiply(at(0, y, r, t, 0, 0, s)).multiply(new THREE.Matrix4().makeRotationY(roll))
/** Catmull-Rom through points, t 0..1 */
export function spline<T extends number[]>(pts: T[], t: number): T {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), k = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)]
  return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k * k * k)) as T
}
export type P3 = [number, number, number]
type ColFn = RGB | ((u: number, v: number, p: P3) => RGB)
export interface LeafOpts { len?: number; w?: number; bend?: number; fold?: number; ruffle?: number; rf?: number; tip?: number; belly?: number; c?: RGB; c2?: RGB; vein?: number; veins?: number; serr?: number; s?: Surf; nu?: number; nv?: number; m?: THREE.Matrix4; col?: (u: number, v: number) => RGB; notch?: number; cup?: number }

/** Turned down while building the same model for further away. */
export const detail = { k: 1 }
export class Sculpt {
  pos: number[] = []; nor: number[] = []; col: number[] = []; srf: number[] = []; idx: number[] = []
  /** current transform applied to everything added */ M = new THREE.Matrix4()
  d: number; /** far enough away that a leaf is a sliver and a board is a box */ crude: boolean; private skip = 0
  constructor(/** 1 = close-up, 0.5 = in the world */ d = 1) { this.d = d * detail.k; this.crude = this.d < 0.12 }
  seg(n: number, min = 3) { return Math.max(min, Math.round(n * this.d)) }
  /** Run f with an extra transform. */
  with(m: THREE.Matrix4, f: () => void) { const o = this.M; this.M = o.clone().multiply(m); f(); this.M = o; return this }
  surface(o: { nu: number; nv: number; close?: boolean; p: (u: number, v: number) => P3; c: ColFn; s?: Surf | ((u: number, v: number) => Surf); m?: THREE.Matrix4 }) {
    const { nu, nv } = o, W = nu + 1, base = this.pos.length / 3, P: P3[] = [], m = o.m ? this.M.clone().multiply(o.m) : this.M, e = m.elements, nm = new THREE.Matrix3().getNormalMatrix(m).elements
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(o.close && i === nu ? P[j * W] : o.p(i / nu, j / nv))
    const N: P3[] = []
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const i0 = i > 0 ? i - 1 : o.close ? nu - 1 : 0, i1 = i < nu ? i + 1 : o.close ? 1 : nu
      let j0 = Math.max(0, j - 1), j1 = Math.min(nv, j + 1), ju = j
      let a = P[ju * W + i0], b = P[ju * W + i1]
      if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6) { ju = j === 0 ? 1 : j - 1; a = P[ju * W + i0]; b = P[ju * W + i1] }
      const c = P[j0 * W + i], d = P[j1 * W + i], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; N.push([x / l, y / l, z / l])
    }
    if (o.close) for (const j of [0, nv]) { // smooth poles
      const p0 = P[j * W], p1 = P[j * W + (nu >> 1)]; if (Math.hypot(p0[0] - p1[0], p0[1] - p1[1], p0[2] - p1[2]) > 1e-5) continue
      let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { const q = N[j * W + i]; x += q[0]; y += q[1]; z += q[2] } const l = Math.hypot(x, y, z) || 1; for (let i = 0; i <= nu; i++) N[j * W + i] = [x / l, y / l, z / l]
    }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * W + i, p = P[k], n = N[k], c = typeof o.c === 'function' ? o.c(i / nu, j / nv, p) : o.c, s = typeof o.s === 'function' ? o.s(i / nu, j / nv) : o.s ?? [0.2, 0, 0, 0]
      this.pos.push(e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14])
      const x = nm[0] * n[0] + nm[3] * n[1] + nm[6] * n[2], y = nm[1] * n[0] + nm[4] * n[1] + nm[7] * n[2], z = nm[2] * n[0] + nm[5] * n[1] + nm[8] * n[2], l = Math.hypot(x, y, z) || 1
      this.nor.push(x / l, y / l, z / l); this.col.push(c[0], c[1], c[2]); this.srf.push(...s)
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i, b = a + 1, c = a + W + 1, d = a + W; if (!this.same(a, b) && !this.same(b, c)) this.idx.push(a, b, c); if (!this.same(c, d) && !this.same(a, d)) this.idx.push(a, c, d) }
    return this
  }
  private same(a: number, b: number) { const p = this.pos; return Math.abs(p[a * 3] - p[b * 3]) + Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) + Math.abs(p[a * 3 + 2] - p[b * 3 + 2]) < 1e-6 }
  /** Revolve a smooth profile of [radius, y], bottom to top. bump(angle, t) scales the radius. */
  lathe(prof: [number, number][], c: ColFn, o: { nu?: number; nv?: number; s?: Surf | ((u: number, v: number) => Surf); m?: THREE.Matrix4; bump?: (a: number, t: number) => number; dy?: (a: number, t: number, r: number) => number } = {}) {
    return this.surface({
      nu: this.seg(o.nu ?? 32, 6), nv: this.seg(o.nv ?? 24, 5), close: true, c, s: o.s, m: o.m,
      p: (u, v) => { const q = spline(prof, v), a = u * TAU, r = Math.max(0, q[0]) * (o.bump ? o.bump(a, v) : 1); return [Math.sin(a) * r, q[1] + (o.dy ? o.dy(a, v, r) : 0), Math.cos(a) * r] },
    })
  }
  ball(r: number, c: ColFn, o: { nu?: number; nv?: number; s?: Surf; m?: THREE.Matrix4; f?: (x: number, y: number, z: number) => number } = {}) {
    return this.surface({
      nu: this.seg(o.nu ?? 16, this.crude ? 4 : 5), nv: this.seg(o.nv ?? 10, this.crude ? 3 : 4), close: true, c, s: o.s, m: o.m,
      p: (u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI, x = Math.sin(a) * Math.cos(b), y = v === 0 ? -1 : v === 1 ? 1 : Math.sin(b), z = Math.cos(a) * Math.cos(b), k = r * (o.f ? o.f(x, y, z) : 1); return v === 0 || v === 1 ? [0, y * k, 0] : [x * k, y * k, z * k] },
    })
  }
  /** Tube through points. rad(t) is the radius. */
  tube(pts: P3[], rad: number | ((t: number, a: number) => number), c: ColFn, o: { nu?: number; nv?: number; s?: Surf; m?: THREE.Matrix4 } = {}) {
    const R = typeof rad === 'number' ? () => rad : rad, t = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), ref = new THREE.Vector3(0.31, 0.12, 0.94), nv = this.seg(o.nv ?? pts.length * 4, 3)
    return this.surface({
      nu: this.seg(o.nu ?? 8, this.crude ? 3 : 4), nv, close: true, c, s: o.s, m: o.m,
      p: (u, v) => {
        const e = v === 0 || v === 1, q = spline(pts, v), q0 = spline(pts, Math.max(0, v - 0.02)), q1 = spline(pts, Math.min(1, v + 0.02))
        t.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]).normalize(); b.crossVectors(t, ref).normalize(); n.crossVectors(b, t)
        const a = u * TAU, r = R(v, a) * (e ? 0.0 : 1), cs = Math.cos(a) * r, sn = Math.sin(a) * r
        return [q[0] + n.x * cs + b.x * sn, q[1] + n.y * cs + b.y * sn, q[2] + n.z * cs + b.z * sn]
      },
    })
  }
  /** Leaf or petal: grows along +y from the origin, faces +z, positive bend curls it towards +z. */
  leaf(o: LeafOpts) {
    let L = o.len ?? 1, W = o.w ?? 0.3; if (this.crude && L < 0.075) { if (this.skip++ % 3) return this; L *= 1.5; W *= 1.6 }
    const nu = this.crude ? 1 : this.seg(o.nu ?? 6, 2) & ~1 || 2, nv = this.crude ? 2 : this.seg(o.nv ?? 10, this.d < 0.3 ? 2 : 3), few = nv < 4, B = o.bend || 1e-3, tip = o.tip ?? 1, belly = o.belly ?? 0.9, c = o.c ?? C('#5f9a3a'), c2 = o.c2 ?? c, vein = o.vein ?? 0.25, vn = o.veins ?? 7
    return this.surface({
      nu, nv, m: o.m, s: o.s ?? [0.25, 0.7, 0, 0],
      p: (U, v) => {
        const u = U * 2 - 1, au = Math.abs(u), w = few && (v === 0 || v === 1) ? 0 : W * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, v * 0.985 + 0.012), belly)), tip) * (1 + (o.serr ?? 0) * (Math.round(v * (o.nv ?? 10)) & 1 ? au : -au))
        const lx = u * w, th = B * v, nt = (o.notch ?? 0) * (1 - au) * ss(0.7, 1, v), y0 = Math.sin(th) / B * L, z0 = (1 - Math.cos(th)) / B * L
        const up = (o.fold ?? 0.25) * au * w * -1 + (o.ruffle ?? 0) * au * au * Math.sin(v * (o.rf ?? 14) + (u > 0 ? 1.3 : 0)) + (o.cup ?? 0) * u * u * w * -1
        return [lx, y0 - Math.sin(th) * up - nt * L * Math.cos(th), z0 + Math.cos(th) * up]
      },
      c: (U, v) => {
        const u = U * 2 - 1, au = Math.abs(u); if (o.col) return o.col(u, v)
        const k = Math.max(1 - au * 5, 0) * vein + (vn ? Math.max(0, Math.sin((v * vn - au * 1.7) * TAU) - 0.55) * vein * 0.7 : 0)
        return mix(mix(c, c2, v), [0.85, 0.95, 0.6], k)
      },
    })
  }
  /** Flat-faced convex-ish solid from triangles, for gems. */
  facets(tris: P3[][], c: ColFn, s: Surf, m?: THREE.Matrix4) {
    const M = m ? this.M.clone().multiply(m) : this.M, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3()
    tris.forEach((t, f) => {
      const cs = t.map((p, i) => typeof c === 'function' ? c(i, f, p) : c); a.set(...t[0]).applyMatrix4(M); b.set(...t[1]).applyMatrix4(M); d.set(...t[2]).applyMatrix4(M); n.crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize()
      const k = this.pos.length / 3; for (const p of [a, b, d]) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z) } cs.forEach(x => { this.col.push(...x); this.srf.push(s[0], s[1], s[2], hash1(f * 7 + k)) }); this.idx.push(k, k + 1, k + 2)
    }); return this
  }
  bounds() { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < this.pos.length; i += 3) b.expandByPoint(v.set(this.pos[i], this.pos[i + 1], this.pos[i + 2])); return b }
  /** Scale so the longest side is `size`, bottom centre at the origin (or keep x/z). */
  fit(size = 1, others: Sculpt[] = []) {
    const b = this.bounds(); others.forEach(o => o.pos.length && b.union(o.bounds())); const s = b.getSize(new THREE.Vector3()), k = size / Math.max(s.x, s.y, s.z), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2
    for (const g of [this, ...others]) for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] = (g.pos[i] - cx) * k; g.pos[i + 1] = (g.pos[i + 1] - b.min.y) * k; g.pos[i + 2] = (g.pos[i + 2] - cz) * k }
    return this
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(this.srf, 4)); g.setIndex(this.idx); g.computeBoundingSphere(); return g
  }
}

/** One broad five-lobed leaf, all in one curved sheet: stalk at the origin, growing along +y, facing +z. For squashes, melons and vines. */
export function palmLeaf(s: Sculpt, m: THREE.Matrix4, R: number, o: { c?: RGB; mid?: RGB; tip?: RGB; vein?: RGB; seed?: number; cup?: number; s?: Surf; tired?: number } = {}) {
  const k = o.seed ?? 0, c = o.c ?? C('#2c6433'), mid = o.mid ?? C('#649c41'), tip = o.tip ?? C('#9cc258'), vein = o.vein ?? C('#cfe39a'), G = 1.04, W = 2.62
  const edge = (a: number) => { const n = Math.round(a / G), f = Math.abs(a / G - n) * 2; return (0.6 + 0.4 * (1 - f * f)) * (1 - 0.055 * n * n) * (1 + 0.03 * Math.sin(a * 23 + k)) }
  return s.surface({ nu: s.crude ? 7 : s.seg(56, 10), nv: s.crude ? 2 : s.seg(8, 3), m, s: o.s ?? [0.14, 0.7, 0, 0],
    p: (u, v) => { const a = (u * 2 - 1) * W, f = (a / G - Math.round(a / G)) * 2, r = R * v * (1 + (edge(a) - 1) * v), dip = -0.05 * R * v * (1 - Math.abs(f)) /* the ribs sit low, the blade swells between them */; return [Math.sin(a) * r, Math.cos(a) * r, R * ((o.cup ?? 0.34) * v - 0.42 * v * v) + dip + 0.035 * R * v * v * Math.sin(a * 5.3 + k * 2)] },
    c: (u, v, p) => { const a = (u * 2 - 1) * W, d = Math.abs(a / G - Math.round(a / G)) * G * v, side = Math.max(0, Math.sin((v * 5.5 - d * 4.2) * TAU) - 0.75) * 2.6 * (1 - d), rib = ss(0.055, 0.012, d) + side * 0.45, bl = n3(p[0] / R * 3 + k, p[1] / R * 3, 2); return mix(mix(mix(mix(c, mid, bl * 0.9 + 0.1), tip, ss(0.72, 1, v) * 0.55), C('#b79c4a'), (o.tired ?? 0) * ss(0.45, 1, v + bl * 0.4)), vein, Math.min(1, rib) * 0.62 * (1 - v * 0.35)) } })
}

/** The same shape seen from far away: corners closer together than `cell` become one, and what falls flat is dropped. Merges several shapes that share a material. */
export function coarse(list: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[], cell: number) {
  const ids = new Map<string, number>(), sum: number[][] = [], idx: number[] = [], seen = new Set<string>(), v = new THREE.Vector3(), n = new THREE.Vector3()
  for (const { geo, m } of list) {
    const a = geo.attributes, map: number[] = []
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position as THREE.BufferAttribute, i).applyMatrix4(m); n.fromBufferAttribute(a.normal as THREE.BufferAttribute, i).transformDirection(m)
      const key = `${Math.round(v.x / cell)},${Math.round(v.y / cell)},${Math.round(v.z / cell)}`; let k = ids.get(key); if (k === undefined) { ids.set(key, k = sum.length); sum.push(new Array(14).fill(0)) }
      const s = sum[k], c = a.color, f = a.aSurf; s[0] += v.x; s[1] += v.y; s[2] += v.z; s[3] += n.x; s[4] += n.y; s[5] += n.z; s[6] += c.getX(i); s[7] += c.getY(i); s[8] += c.getZ(i); s[9] += f.getX(i); s[10] += f.getY(i); s[11] += f.getZ(i); s[12] += f.getW(i); s[13]++; map.push(k)
    }
    const ix = geo.index!; for (let i = 0; i < ix.count; i += 3) { const p = map[ix.getX(i)], q = map[ix.getX(i + 1)], r = map[ix.getX(i + 2)]; if (p === q || q === r || p === r) continue; const key = [p, q, r].sort((x, y) => x - y).join(); if (seen.has(key)) continue; seen.add(key); idx.push(p, q, r) }
  }
  const g = new THREE.BufferGeometry(), put = (name: string, o: number, w: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(sum.flatMap(s => { const k = name === 'normal' ? Math.hypot(s[3], s[4], s[5]) || 1 : s[13]; return s.slice(o, o + w).map(x => x / k) }), w))
  put('position', 0, 3); put('normal', 3, 3); put('color', 6, 3); put('aSurf', 9, 4); g.setIndex(idx); return g
}
