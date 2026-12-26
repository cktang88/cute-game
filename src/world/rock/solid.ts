/** Stone as a mason sees it: a solid cut by a few planes, then every edge worn round. Faces stay flat, bevels carry the light. No noise on faces. */
import { rng } from '../maths.ts'

export type V3 = [number, number, number]
/** A cut: outward direction and distance from the middle. `w`: how much wider its edges are worn. */
export interface Cut { n: V3; d: number; w?: number }
/** Vertices of one or more solids. aStone: x wear (1 on the worn edge), y height in the piece 0..1, z a number per face, w openness (0 in a seam). */
export interface Mesh { P: number[]; N: number[]; S: number[]; I: number[] }
export const mesh = (): Mesh => ({ P: [], N: [], S: [], I: [] })

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

interface Face { n: V3; ids: number[] }
/** The convex solid inside all cuts. Corners closer than `weld` become one. */
export function hull(cuts: Cut[], weld: number): { at: V3[]; faces: Face[] } {
  const at: V3[] = [], count: number[] = [], id = (p: V3) => { for (let i = 0; i < at.length; i++) if (Math.hypot(at[i][0] - p[0], at[i][1] - p[1], at[i][2] - p[2]) < weld) { count[i]++; return i } at.push(p); count.push(1); return at.length - 1 }
  const faces: Face[] = []
  for (const c of cuts) {
    const n = c.n, u = unit(Math.abs(n[1]) < .9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n)), v = cross(n, u), o: V3 = [n[0] * c.d, n[1] * c.d, n[2] * c.d], B = 1e3
    let poly: V3[] = ([[-B, -B], [B, -B], [B, B], [-B, B]] as const).map(([a, b]) => add(add(o, u, a), v, b))
    for (const k of cuts) { if (k === c) continue; const out: V3[] = []
      for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = dot(a, k.n) - k.d, db = dot(b, k.n) - k.d; if (da <= 0) out.push(a); if ((da < 0) !== (db < 0) && da !== db) out.push(mix(a, b, da / (da - db))) }
      poly = out; if (poly.length < 3) break }
    if (poly.length >= 3) { const ids = poly.map(id).filter((x, i, l) => x !== l[(i + 1) % l.length]); faces.push({ n, ids }) }
  }
  return { at, faces: faces.filter(f => f.ids.length > 2 && new Set(f.ids).size === f.ids.length) }
}

export interface Wear { /** width of the worn edge in metres */ bevel: number; /** 0 crisp to 1 badly chipped */ chip: number; seed: number; /** 0 near, 1 middle, 2 far */ level: number; y0: number; y1: number; /** openness at a point */ open?: (p: V3) => number; /** how long the pieces of an edge are, in widths of it (3.2) */ step?: number }
/** Adds a solid with worn edges to `m`. */
export function carve(m: Mesh, cuts: Cut[], q: Wear) {
  const { at, faces } = hull(cuts, q.bevel * .55), R = rng(q.seed), ec = new Map<string, { w: number; ph: number; nick: number; nw: number }>(), key = (a: number, b: number) => a < b ? a + ',' + b : b + ',' + a
  const wOf = (n: V3) => cuts.find(c => c.n === n)?.w ?? 1
  const mid = faces.map(f => { let c: V3 = [0, 0, 0]; for (const i of f.ids) c = add(c, at[i], 1 / f.ids.length); return c })
  const sides = new Map<string, [number, number][]>()
  faces.forEach((f, fi) => f.ids.forEach((a, i) => { const k = key(a, f.ids[(i + 1) % f.ids.length]); let l = sides.get(k); if (!l) sides.set(k, l = []); l.push([fi, i]) }))
  for (const [k, l] of sides) { let w = q.bevel * (.32 + 2.3 * R() ** 3 + .3 * R()); for (const [fi, i] of l) { const f = faces[fi], a = at[f.ids[i]], b = at[f.ids[(i + 1) % f.ids.length]], d = unit(add(b, a, -1)), t = add(mid[fi], a, -1); w = Math.min(w * wOf(f.n), Math.hypot(...add(t, d, -dot(t, d))) * .5) } ec.set(k, { w, ph: R() * 50, nick: .15 + .7 * R(), nw: .08 + .16 * R() }) }
  // corners of every face after its edges are taken back; narrow them until no face turns inside out
  const inset = (fi: number) => { const f = faces[fi], n = f.ids.length; return f.ids.map((id, i) => {
    const p = at[id], a = at[f.ids[(i + n - 1) % n]], b = at[f.ids[(i + 1) % n]], dp = unit(add(a, p, -1)), dn = unit(add(b, p, -1)), s = Math.max(.25, Math.hypot(...cross(dn, dp))), wp = ec.get(key(id, f.ids[(i + n - 1) % n]))!.w, wn = ec.get(key(id, f.ids[(i + 1) % n]))!.w
    return add(add(p, dn, wp / s), dp, wn / s) }) }
  let ins = faces.map((_, i) => inset(i))
  for (let r = 0; r < 14; r++) { let bad = false; faces.forEach((f, fi) => { const n = f.ids.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = add(at[f.ids[j]], at[f.ids[i]], -1), e = add(ins[fi][j], ins[fi][i], -1); if (dot(o, e) < dot(o, o) * .22) { bad = true; for (const [x, y] of [[(i + n - 1) % n, i], [i, j], [j, (j + 1) % n]]) ec.get(key(f.ids[x], f.ids[y]))!.w *= .82 } } }); if (!bad) break; ins = faces.map((_, i) => inset(i)) }
  const span = Math.max(q.y1 - q.y0, .01), put = (p: V3, n: V3, wear: number, face: number) => { m.P.push(...p); m.N.push(...n); m.S.push(wear, Math.min(1, Math.max(0, (p[1] - q.y0) / span)), face, q.open ? q.open(p) : 1); return m.P.length / 3 - 1 }
  const tone = faces.map(() => R()), tri = (a: number, b: number, c: number, n: V3) => { const g = (i: number): V3 => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], A = g(a); dot(cross(add(g(b), A, -1), add(g(c), A, -1)), n) >= 0 ? m.I.push(a, b, c) : m.I.push(a, c, b) }
  const rims: number[][] = faces.map(() => []), ends = new Map<string, number>(), step = q.bevel * (q.step ?? 3.2)
  if (q.level > 1) { faces.forEach((f, fi) => { const v = f.ids.map(i => { let n: V3 = f.n; faces.forEach(g => { if (g.ids.includes(i)) n = add(n, g.n, .22) }); return put(at[i], unit(n), .3, tone[fi]) }); for (let i = 2; i < v.length; i++) tri(v[0], v[i - 1], v[i], f.n) }); return }
  // the strip along each edge: flat face, worn middle, flat face
  const rows = new Map<string, { a: number[]; m: number[]; b: number[] }>()
  for (const [k, l] of sides) {
    if (l.length < 2) continue
    const [[fa, ia], [fb, ib]] = l, A = faces[fa], B = faces[fb], nA = A.ids.length, nB = B.ids.length, c = ec.get(k)!, a0 = A.ids[ia], a1 = A.ids[(ia + 1) % nA], len = Math.hypot(...add(at[a1], at[a0], -1)), ns = q.level ? 1 : Math.max(1, Math.min(7, Math.round(len / step)))
    const PA = ins[fa][ia], QA = ins[fa][(ia + 1) % nA], PB = ins[fb][(ib + 1) % nB], QB = ins[fb][ib], nm = unit(add(A.n, B.n)), sharp = Math.min(1, Math.max(.0, (1 - dot(A.n, B.n)) * 1.7 - .06)), ca = unit(add(mid[fa], mix(PA, QA, .5), -1)), cb = unit(add(mid[fb], mix(PB, QB, .5), -1)), r = { a: [] as number[], m: [] as number[], b: [] as number[] }
    for (let s = 0; s <= ns; s++) {
      const t = s / ns, inner = s > 0 && s < ns ? 1 : 0, bite = inner * c.w * q.chip * (Math.max(0, 1 - Math.abs(t - c.nick) / c.nw) * 2.6 + .5 * Math.sin(c.ph + s * 2.4)), pa = add(mix(PA, QA, t), ca, bite), pb = add(mix(PB, QB, t), cb, bite * .8)
      const h = mix(pa, pb, .5), e = mix(at[a0], at[a1], t), pm = mix(h, e, .42 - Math.min(.3, Math.max(0, bite / c.w) * .3))
      r.a.push(put(pa, A.n, 0, tone[fa])); r.b.push(put(pb, B.n, 0, tone[fb])); r.m.push(put(pm, nm, sharp, (tone[fa] + tone[fb]) / 2))
    }
    for (let s = 0; s < ns; s++) for (const [x, y] of [[r.a, r.m], [r.m, r.b]]) { tri(x[s], x[s + 1], y[s], nm); tri(x[s + 1], y[s + 1], y[s], nm) }
    rows.set(k, r); ends.set(k + '|' + a0, r.m[0]); ends.set(k + '|' + a1, r.m[ns])
  }
  faces.forEach((f, fi) => {
    const n = f.ids.length, rim = rims[fi]
    for (let i = 0; i < n; i++) { const k = key(f.ids[i], f.ids[(i + 1) % n]), r = rows.get(k); if (!r) continue; const first = sides.get(k)![0][0] === fi, l = first ? r.a : [...r.b].reverse(); rim.push(...(rim.length ? l : l)) }
    if (rim.length < 3) return; const c = put(mix(mid[fi], add(mid[fi], f.n, -q.bevel * .12), 1), f.n, 0, tone[fi]); for (let i = 0; i < rim.length; i++) tri(c, rim[i], rim[(i + 1) % rim.length], f.n)
  })
  // the corners: a small worn cap
  at.forEach((p, vi) => {
    const fs = faces.map((f, fi) => ({ fi, i: f.ids.indexOf(vi) })).filter(x => x.i >= 0); if (fs.length < 3) return
    let n: V3 = [0, 0, 0], c: V3 = [0, 0, 0]; for (const { fi, i } of fs) { n = add(n, faces[fi].n); c = add(c, ins[fi][i], 1 / fs.length) } n = unit(n); let sharp = 0; for (const { fi } of fs) sharp = Math.max(sharp, 1 - dot(n, faces[fi].n)); const mid = put(mix(c, p, .38), n, Math.min(1, sharp * 2.2), .5)
    for (const { fi, i } of fs) { const f = faces[fi], k = f.ids.length, kp = key(vi, f.ids[(i + k - 1) % k]), kn = key(vi, f.ids[(i + 1) % k]), e0 = ends.get(kp + '|' + vi), e1 = ends.get(kn + '|' + vi); if (e0 === undefined || e1 === undefined) continue; const at0 = put(ins[fi][i], f.n, 0, tone[fi]); tri(mid, e0, at0, n); tri(mid, at0, e1, n) }
  })
}
