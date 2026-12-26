import * as THREE from 'three'
export type V = readonly [number, number, number]
const _c = new THREE.Color()
const cache = new Map<string, V>()
export const hex = (h: string): V => { let v = cache.get(h); if (!v) { _c.set(h); v = [_c.r, _c.g, _c.b]; cache.set(h, v) } return v }
export const mix3 = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const norm = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
export const MODE = { leaf: 0, bark: 1, rock: 2, petal: 3, plain: 4, /** lies on a bough and can fall off: gone once the plant counts as picked */ snow: 4.2, glow: 4.6, /** a petal that shuts by day and opens and glows by night; its normal points to where it folds */ moon: 4.7, /** crown parts; the fraction is the tree kind in sixteenths */ spray: 5, hull: 6 } as const
export interface VertexOpt { n?: V; c?: V; ao?: number; uv?: readonly [number, number]; corner?: readonly [number, number, number]; sway?: number; flutter?: number; layer?: number; mode?: number }
/** Collects vertices in the one format every plant and rock shares (see material.ts). */
export class Builder {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; k: number[] = []; d: number[] = []; i: number[] = []
  get count() { return this.p.length / 3 }
  v(pos: V, o: VertexOpt = {}) {
    const c = o.c ?? [1, 1, 1], n = o.n ?? [0, 1, 0], uv = o.uv ?? [0.5, 0.5], k = o.corner ?? [0, 0, 0]
    this.p.push(...pos); this.n.push(...n); this.c.push(c[0], c[1], c[2], o.ao ?? 1); this.u.push(uv[0], uv[1]); this.k.push(...k)
    this.d.push(o.sway ?? 0, o.flutter ?? 0, o.layer ?? 0, o.mode ?? 0); return this.count - 1
  }
  tri(a: number, b: number, c: number) { this.i.push(a, b, c) }
  quad(a: number, b: number, c: number, d: number) { this.i.push(a, b, c, a, c, d) }
  /** Camera-facing leaf cluster. roll in radians; cyl keeps it upright. */
  card(pos: V, w: number, h: number, roll: number, o: VertexOpt, cyl = false) {
    const cs = Math.cos(roll), sn = Math.sin(roll), id: number[] = []
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x * w / 2, Y = y * h / 2
      id.push(this.v(pos, { ...o, uv: [x * 0.5 + 0.5, y * 0.5 + 0.5], corner: [X * cs - Y * sn, X * sn + Y * cs, cyl ? 2 : 1], flutter: cyl ? (y < 0 ? o.flutter : 0) : o.flutter })) }
    this.quad(id[0], id[1], id[2], id[3])
  }
  /** Tapered tube through points. */
  tube(pts: V[], rad: number[], sides: number, o: VertexOpt, opt: { uvScale?: number; sway?: (p: V) => number; flare?: (a: number, i: number) => number; tint?: (p: V, a: number) => V; ao?: (p: V) => number } = {}) {
    let up: V = [1, 0, 0], len = 0, prev = -1
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      let s: V = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]
      if (Math.hypot(...s) < 0.05) s = [t[1], -t[0], 0.01]; s = norm(s)
      const q: V = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]; up = q
      if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])
      const first = this.count, us = Math.max(1, Math.round(rad[0] * 4.2))
      for (let k = 0; k <= sides; k++) { const an = k / sides * Math.PI * 2, n: V = [s[0] * Math.cos(an) + q[0] * Math.sin(an), s[1] * Math.cos(an) + q[1] * Math.sin(an), s[2] * Math.cos(an) + q[2] * Math.sin(an)], r = rad[i] * (opt.flare ? opt.flare(Math.atan2(n[2], n[0]), i) : 1)
        const P: V = [pts[i][0] + n[0] * r, pts[i][1] + n[1] * r, pts[i][2] + n[2] * r]
        this.v(P, { ...o, n, c: opt.tint ? opt.tint(P, an) : o.c, ao: opt.ao ? opt.ao(P) : o.ao, uv: [k / sides * us, len * (opt.uvScale ?? 0.35)], sway: opt.sway ? opt.sway(P) : o.sway }) }
      if (prev >= 0) for (let k = 0; k < sides; k++) this.quad(prev + k, prev + k + 1, first + k + 1, first + k)
      prev = first
    }
  }
  append(o: Builder) { const b = this.count; for (const k of ['p', 'n', 'c', 'u', 'k', 'd'] as const) for (const x of o[k]) this[k].push(x); for (const x of o.i) this.i.push(x + b) }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n)
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 4)); g.setAttribute('aUv', f(this.u, 2)); g.setAttribute('aCorner', f(this.k, 3)); g.setAttribute('aData', f(this.d, 4))
    g.setIndex(this.i); return g
  }
}
