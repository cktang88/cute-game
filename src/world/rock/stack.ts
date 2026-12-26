/** Cliffs built, not painted: towers of big blocks along a hill, stepping back in terraces, a turf cushion on every tread, fallen stone at the foot. */
import type { SpunCuts } from './loose.ts'
import { clamp, lerp, noise, rng, smooth } from '../maths.ts'
import { block, egg } from './kit.ts'
import { type Cut, type Mesh, type V3, hull, mesh, unit } from './solid.ts'
import { crown, mass, weather } from './weather.ts'

/** A stretch of hill seen along s: `at` stands in the open, `into` points level into the hill, `h` is the ground. */
export interface Hill { s0: number; s1: number; seed: number; reach: number; at(s: number): readonly [number, number]; into(s: number): readonly [number, number]; h(x: number, z: number): number; /** may stone stand here? */ free?(x: number, z: number, r: number): boolean; /** 0 leaves the ground bare, 1 bold */ bold?(s: number): number; /** usual height of a tower */ tall?: number; wide?: number; /** how far a stone may reach back into the hill, in heights: little where the hill is only a ridge */ deep?: number; /** size of the stones that close the gaps, 1 as usual */ fill?: number; /** last word on the finished stones, before anyone looks at them */ hew?(blocks: Block[]): void; /** scale of the pieces along the hill, for ends that run out */ size?(s: number): number }
export interface Block { solids: Cut[][]; x: number; z: number; /** where along the hill */ s: number; w: number; d: number; yaw: number; y0: number; y1: number; bevel: number; seed: number; tread: boolean; loose: boolean; }

type R = () => number
/** Turn a stone about the upright, lean it, and set it down in the world. */
export function placed(cuts: Cut[], yaw: number, tx: number, tz: number, at: V3): Cut[] {
  const c = Math.cos(yaw), s = Math.sin(yaw), cx = Math.cos(tx), sx = Math.sin(tx), cz = Math.cos(tz), sz = Math.sin(tz)
  return cuts.map(q => { let [x, y, z] = q.n; [x, y] = [x * cz - y * sz, x * sz + y * cz]; [y, z] = [y * cx - z * sx, y * sx + z * cx]; [x, z] = [x * c + z * s, -x * s + z * c]; return { n: [x, y, z] as V3, d: q.d + x * at[0] + y * at[1] + z * at[2], w: q.w } })
}
/** Height of a solid's upper side at a place; -Infinity beside it. */
export function topOf(solids: Cut[][], x: number, z: number) {
  let best = -Infinity; for (const c of solids) best = Math.max(best, crown(mass(c), x, z))
  return best
}

export function stack(f: Hill): Block[] { const g = stacking(f); for (;;) { const r = g.next(); if (r.done) return r.value } }
/** The same, one tower at a time. */
export function* stacking(f: Hill): Generator<void, Block[]> {
  const r = rng(f.seed), out: Block[] = [], lean = .05 + .04 * r()
  const profile = (s: number, D = .3) => { const [ax, az] = f.at(s), [dx, dz] = f.into(s), g: number[] = []; let top = -1e9; for (let k = 0; k <= f.reach / D; k++) { top = Math.max(top, f.h(ax + dx * k * D, az + dz * k * D)); g.push(top) } return g }
  const depth = (g: number[], y: number, D = .3) => { for (let k = 0; k < g.length; k++) if (g[k] >= y) return k * D; return 1e3 }
  const set = (raw: Cut[][], s: number, q: number, y0: number, y1: number, w: number, d: number, bevel: number, o: { yaw?: number; tilt?: [number, number]; tread?: boolean; loose?: boolean } = {}) => {
    const [ax, az] = f.at(s), [dx, dz] = f.into(s), x = ax + dx * q, z = az + dz * q; if (f.free && !f.free(x, z, Math.max(w, d) / 2)) return
    const yaw = Math.atan2(-dx, -dz) + (o.yaw ?? 0), t = o.tilt ?? [0, 0]; out.push({ solids: raw.map(c => placed(c, yaw, t[0], t[1], [x, y0, z])), x, z, s, w, d, yaw, y0, y1, bevel, seed: out.length * 13 + f.seed, tread: o.tread ?? false, loose: o.loose ?? false })
  }
  yield; let last = 1 // what the last tower was: 0 a recess, 1 an ordinary one, 2 a bold one that stands out and up
  for (let s = f.s0; s < f.s1;) { const size = f.size?.(s) ?? 1, tall = (f.tall ?? 7) * size, wide = (f.wide ?? 5.2) * size; yield
    const kind = s === f.s0 ? 1 : (last = last === 2 ? (r() < .5 ? 0 : 1) : last === 0 ? (r() < .6 ? 2 : 1) : r() < .5 ? 2 : 0), w = wide * [.55 + .2 * r(), .90 + .3 * r(), 1.25 + .35 * r()][kind], push = [-.22, .06, .30][kind] * tall * (.7 + .6 * r()), rise = [-.06, 0, .16][kind] * tall, mid = s + w / 2, bold = f.bold?.(mid) ?? 1; s += w * .97; if (bold <= 0) continue
    const g = profile(mid), gl = profile(mid - w * .36), gr = profile(mid + w * .36), edge = [.36, .5, .64].map(k => profile(mid + w * k, .75)), dep = (y: number) => { const l = [depth(gl, y), depth(g, y), depth(gr, y)].sort((a, b) => a - b); return l[0] * .55 + Math.min(l[1], 900) * .45 }
    // where the hill turns into a wall, and where it stops being one
    let lo = Math.ceil(g[0]), hi = Math.floor(g[g.length - 1]); while (lo < hi && dep(lo + 2) - dep(lo) > 2.6) lo++; while (hi > lo && dep(hi) - dep(hi - 2) > 3.2) hi--
    const H = hi - lo; if (H < tall * .3) continue
    const n = clamp(Math.round(H / (tall * [.9, 1, 1.45][kind]) + (r() - .5) * .5), 1, 5), cut = [lo]; for (let i = 1; i < n; i++) cut.push(lo + H * (i + (r() - .5) * .42) / n); cut.push(hi + (r() - .3) * tall * .16 + rise)
    let front = -1e9
    for (let i = 0; i < n; i++) {
      const ya = cut[i], yb = cut[i + 1], want = dep(ya + (yb - ya) * .28) - (tall * .06 * (1 + r()) + push * (1 - .45 * i / n)) * bold, q0 = Math.max(want, front + (i ? tall * (.16 + .16 * r()) : 0)); front = q0
      let low = ya - tall * (i ? .14 : .26); for (const u of [-.5, 0, .5]) { const [ax, az] = f.at(mid + w * u), [dx, dz] = f.into(mid + w * u); low = Math.min(low, f.h(ax + dx * (q0 - tall * .1), az + dz * (q0 - tall * .1)) - tall * .08) }
      const h = yb - low, y0 = low, d = clamp(dep(yb - .2) - q0 + tall * .22, tall * .42, tall * (f.deep ?? 1.6)), W = w * (1.22 + .14 * r()), small = Math.min(W, h, d)
      let c = block(r, [W, h, d], { lean: .06, corners: 2 + Math.floor(r() * 2), flakes: 2 + Math.floor(r() * 3), taper: .045 }), solids = [c]
      { const u = unit([r() < .5 ? .9 : -.9, .75 + .4 * r(), .45 + .4 * r()]); let m = -1e9; for (const p of hull(c, .01).at) m = Math.max(m, p[0] * u[0] + p[1] * u[1] + p[2] * u[2]); c = [...c, { n: u, d: m - small * (.20 + .24 * r()), w: 1.3 }]; solids = [c] }
      set(solids, mid, q0 + d / 2, y0, yb, W, d, clamp(small * .042, .06, .24), { yaw: (r() - .5) * .34, tilt: [0, lean + (r() - .5) * .04], tread: true })
      // a plain wall of the same stone behind, so that no gap between towers shows the hill
      set([block(r, [w * 1.7, h * .97, d], { corners: 4, flakes: 4, taper: .08 })], mid + (r() - .5) * w * .3, q0 + d / 2 + tall * .17, y0, y0 + h * .97, w * 1.7, d, clamp(small * .042, .06, .24), { yaw: (r() - .5) * .16, tilt: [0, lean], tread: true })
      // and a step at its foot: the middle size between tower and rubble
      if (r() < .55) { const bw = w * (.42 + .25 * r()), bh = (yb - ya) * (.24 + .2 * r()) + ya - low, bd = d * .6; set([block(r, [bw, bh, bd], { corners: 3, flakes: 2 })], mid + (r() - .5) * w * .5, q0 + bd / 2 - tall * (.05 + .07 * r()), y0, y0 + bh, bw, bd, clamp(bh * .05, .04, .12), { yaw: (r() - .5) * .5, tilt: [0, lean], tread: r() < .6 }) }
      // a narrower stone fills the cleft beside it
      { const fw = Math.max(w * (.52 + .24 * r()), tall * .36), fh = h * (.72 + .28 * r()), qe = Math.max(front - tall * .95, Math.min(q0 + tall * .06, ...edge.flatMap(g => [.05, .3, .6, .85].map(k => depth(g, ya + (yb - ya) * k, .75) - tall * .07)))), fd = d * .7, one = block(r, [fw, fh, fd], { corners: 3, flakes: 2, taper: .07 })
        set([one], mid + w * .5, qe + fd / 2 - r() * tall * .05, y0, y0 + fh, fw, fd, clamp(fw * .05, .04, .12), { yaw: (r() - .5) * .5, tilt: [(r() - .5) * .1, lean], tread: fw > 1.4 }) }
    }
    // the foot: a family that came down from above, large, middle, small
    if (r() < .5) { const base = dep(lo + .5), a = (r() - .5) * w * .5; let q = base - tall * .16, x = mid + a
      for (const k of [.34 + .16 * r(), .16 + .06 * r(), .08 + .03 * r()]) { const S = tall * k, [ax, az] = f.at(x), [dx, dz] = f.into(x), y = f.h(ax + dx * q, az + dz * q), v: V3 = [S * 1.25, S * (.75 + .3 * r()), S]
        set([r() < .5 ? egg(r, v, 9) : block(r, v, { corners: 3, flakes: 1, taper: .1 })], x, q, y - v[1] * .3, y + v[1] * .7, v[0], v[2], clamp(S * .055, .025, .1), { yaw: r() * 6.28, tilt: [(r() - .5) * .3, (r() - .5) * .3], loose: true }); x += S * (.75 + .3 * r()) * (a > 0 ? -1 : 1); q -= S * (.35 + .4 * r()) } }
  }
  // wherever the hill still shows bare and steep between the stones, a stone goes
  const box = out.map(b => b.solids.map(k => mass(k))), hid = (x: number, y: number, z: number) => box.some(l => l.some(m => x > m.lo[0] && x < m.hi[0] && y > m.lo[1] && y < m.hi[1] && z > m.lo[2] && z < m.hi[2] && m.cuts.every(q => q.n[0] * x + q.n[1] * y + q.n[2] * z < q.d - Math.min(.4, m.s * .3))))
  for (let s = f.s0 + .6; s < f.s1; s += 1.1) { yield; const tall = (f.tall ?? 7) * (f.size?.(s) ?? 1); if ((f.bold?.(s) ?? 1) <= 0) continue; const g = profile(s), [ax, az] = f.at(s), [dx, dz] = f.into(s)
    for (let y = g[0] + .5; y < g[g.length - 1] - .4; y += .9) { const q = depth(g, y), px = ax + dx * q, pz = az + dz * q; if (Math.hypot(f.h(px + .6, pz) - f.h(px - .6, pz), f.h(px, pz + .6) - f.h(px, pz - .6)) < 1.25 || hid(ax + dx * q, y, az + dz * q)) continue
      const F = f.fill ?? 1, v: V3 = [tall * F * (.44 + .16 * r()), tall * F * (.46 + .26 * r()), tall * F * .38], n = out.length; set([block(r, v, { corners: 3, flakes: 2, taper: .08 })], s, q + v[2] * .5 - tall * .06, y - v[1] * .45, y + v[1] * .55, v[0], v[2], clamp(v[2] * .05, .04, .14), { yaw: (r() - .5) * .6, tilt: [(r() - .5) * .1, lean], tread: r() < .5 }); if (out.length > n) box.push(out[n].solids.map(k => mass(k))) } }
  return out
}

interface Near { cuts: Cut[]; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
const known = new WeakMap<Block[], Map<Block, Near[]>>()
/** The solids that may touch each block, worked out once. */
function around(blocks: Block[]) {
  let kin = known.get(blocks); if (kin) return kin; known.set(blocks, kin = new Map())
  const all = blocks.map(b => b.solids.map((cuts): Near => { const n: Near = { cuts, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; for (const [x, y, z] of mass(cuts).at) { n.x0 = Math.min(n.x0, x - .9); n.x1 = Math.max(n.x1, x + .9); n.y0 = Math.min(n.y0, y - .9); n.y1 = Math.max(n.y1, y + .9); n.z0 = Math.min(n.z0, z - .9); n.z1 = Math.max(n.z1, z + .9) } return n }))
  blocks.forEach((b, i) => { const l: Near[] = []; for (const me of all[i]) blocks.forEach((_, j) => { if (j !== i) for (const o of all[j]) if (o.x0 < me.x1 && o.x1 > me.x0 && o.y0 < me.y1 && o.y1 > me.y0 && o.z0 < me.z1 && o.z1 > me.z0 && !l.includes(o)) l.push(o) }); kin!.set(b, l) }); return kin
}

/** All blocks as one skin. What lies under the ground or inside a neighbour is left out. */
export function skin(blocks: Block[], level: number, ground: (x: number, z: number) => number, into: Mesh = mesh(), only?: Set<Block>, grow = 0): Mesh { const g = skinSlowly(blocks, level, ground, into, only, grow); while (!g.next().done); return into }
/** The same, one block at a time. */
export function* skinSlowly(blocks: Block[], level: number, ground: (x: number, z: number) => number, into: Mesh, only?: Set<Block>, grow = 0): Generator<void, void> {
  const inside = (p: V3, near: Near[]) => { let m = 1e9; for (const b of near) { if (p[0] < b.x0 || p[0] > b.x1 || p[1] < b.y0 || p[1] > b.y1 || p[2] < b.z0 || p[2] > b.z1) continue; let a = -1e9; for (const q of b.cuts) { const k = q.n[0] * p[0] + q.n[1] * p[1] + q.n[2] * p[2] - q.d; if (k > a) { a = k; if (a > m) break } } if (a < m) m = a } return m }
  const kin = around(blocks)
  for (const b of blocks) if (!only || only.has(b)) for (const [i, c] of b.solids.entries()) {
    const by = kin.get(b)!, m = mesh(), near = clamp(b.bevel * 5, .2, .8), own = b.solids, deep: number[] = [], over: number[] = []
const size = mass(c).s * ((c as SpunCuts).spun ? .8 : 1)
    weather(m, grow && !(c as SpunCuts).spun ? c.map(q => ({ ...q, d: q.d + grow })) : c, { grid: [clamp(size * .16, .12, .27), clamp(size * .36, .22, .62), clamp(size * .8, .5, 2.4), clamp(size * .5, .36, 1.1), clamp(size * .62, .45, 1.5)][level], buried: p => p[1] < ground(p[0], p[2]) - .9 || inside(p, by) < -1.25, tone: (b.seed * .618) % 1, y0: b.y0 + (b.y1 - b.y0) * .12, y1: b.y1, open: p => {
      const away = inside(p, by), up = p[1] - ground(p[0], p[2]); deep.push(away); over.push(up); let o = Math.min(smooth(-.05, near, away), .35 + .65 * smooth(-.1, near * 1.2, up))
      own.forEach((k, q) => { if (q !== i) { let a = -1e9; for (const u of k) a = Math.max(a, u.n[0] * p[0] + u.n[1] * p[1] + u.n[2] * p[2] - u.d); o = Math.min(o, smooth(-.02, b.bevel * 1.7, a)) } }); return o } })
    yield; const gone = (p: V3) => p[1] < ground(p[0], p[2]) - .25 || inside(p, by) < -1.15, dead: boolean[] = []; for (let v = 0; v < deep.length; v++) dead.push(over[v] < -.25 || deep[v] < -1.15)
    const map = new Map<number, number>(), take = (v: number) => { let k = map.get(v); if (k === undefined) { map.set(v, k = into.P.length / 3); into.P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); into.N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); into.S.push(m.S[v * 4], m.S[v * 4 + 1], m.S[v * 4 + 2], m.S[v * 4 + 3]) } return k }
    for (let t = 0; t < m.I.length; t += 3) { if (t % 600 === 597) yield; const [a, q, e] = [m.I[t], m.I[t + 1], m.I[t + 2]]; if (dead[a] && dead[q] && dead[e]) { const mid = (i: number, j: number, l: number): V3 => [0, 1, 2].map(k => (m.P[i * 3 + k] + m.P[j * 3 + k] + m.P[l * 3 + k]) / 3) as V3; if ([mid(a, q, e), mid(a, a, q), mid(q, q, e), mid(e, e, a)].every(gone)) continue } into.I.push(take(a), take(q), take(e)) }
    yield }
}

export interface Turf extends Mesh { /** roots for anything that wants to grow: x y z, and which way is over the edge */ roots: [number, number, number, number, number][] }
/** A cushion of turf on every tread: thick, with a rounded rim that hangs over the stone. S: x 1 on top to 0 under the rim, y a random number, z 0, w openness. */
export function turf(blocks: Block[], level: number, ground: (x: number, z: number) => number, only?: Set<Block>): Turf {
  const T: Turf = { ...mesh(), roots: [] }
  for (const b of blocks) { if (!b.tread || b.loose || only && !only.has(b)) continue
    b.solids.forEach((c, si) => {
      // the outline of everything on this solid that faces up
      const { at, faces } = mass(c), ids = new Set<number>(); let area = 0; for (const f of faces) if (f.n[1] > .80) for (const i of f.ids) { ids.add(i); area++ } if (area < 3) return
      const pts = [...ids].map(i => at[i]).sort((p, q) => p[0] - q[0] || p[2] - q[2]), turn = (o: V3, a: V3, q: V3) => (a[0] - o[0]) * (q[2] - o[2]) - (a[2] - o[2]) * (q[0] - o[0]), half = (l: V3[]) => { const h: V3[] = []; for (const p of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
      const ring = [...half(pts), ...half([...pts].reverse())]; if (ring.length < 3) return
      let cx = 0, cz = 0, len = 0; for (const p of ring) { cx += p[0] / ring.length; cz += p[2] / ring.length } ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; len += Math.hypot(p[0] - q[0], p[2] - q[2]) }); if (len < 3) return
      const y = (x: number, z: number) => { const t = topOf([c], cx + (x - cx) * .94, cz + (z - cz) * .94); return t > -1e8 ? t : b.y1 }, Y = y(cx, cz)
      if (b.solids.some((k, q) => q !== si && topOf([k], cx, cz) > Y + .3)) return
      const step = level ? .8 : .36, n = Math.max(8, Math.round(len / step)), size = len / 6.28, th = clamp(size * .15, .10, .38), R = rng(b.seed * 3 + si), ph = R() * 9, line: [number, number][] = []
      { let i = 0, a = ring[0], q = ring[1 % ring.length], l = Math.hypot(q[0] - a[0], q[2] - a[2]), u = 0; for (let k = 0; k < n; k++) { const want = k / n * len; while (u + l < want && i < ring.length - 1) { u += l; i++; a = ring[i]; q = ring[(i + 1) % ring.length]; l = Math.hypot(q[0] - a[0], q[2] - a[2]) } const t = clamp((want - u) / (l || 1), 0, 1); line.push([lerp(a[0], q[0], t), lerp(a[2], q[2], t)]) } }
      for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = line[(i + n - 1) % n], q = line[(i + 1) % n], p = line[i]; line[i] = [p[0] * .5 + (a[0] + q[0]) * .25, p[1] * .5 + (a[1] + q[1]) * .25] }
      // where a flake falls away the turf keeps back from it
      for (const p of line) for (let k = 0; k < 9 && topOf([c], cx + (p[0] - cx) * .94, cz + (p[1] - cz) * .94) < Y - .12 - size * .22; k++) { p[0] += (cx - p[0]) * .09; p[1] += (cz - p[1]) * .09 }
      // a tread mostly under other stones, or in the hill, grows nothing
      const by = blocks.filter(o => o !== b && Math.hypot(o.x - cx, o.z - cz) < (o.w + o.d) * .75 + size && o.y0 < Y + .3 && o.y1 > Y), lid = (x: number, z: number, yy: number) => { for (const o of by) for (const k of o.solids) { let a = -1e9; for (const u of k) { a = Math.max(a, u.n[0] * x + u.n[1] * yy + u.n[2] * z - u.d); if (a > -.05) break } if (a <= -.05) return true } return false }
      let open = 0; for (const p of line) { const yy = y(p[0], p[1]) + .15; if (yy > ground(p[0], p[1]) + .3 && !lid(p[0], p[1], yy)) open++ } if (open < n * .22) return
      const rows: number[][] = [], put = (x: number, yy: number, z: number, nx: number, ny: number, nz: number, k: number) => { const l = Math.hypot(nx, ny, nz) || 1; T.P.push(x, yy, z); T.N.push(nx / l, ny / l, nz / l); T.S.push(k, R(), 0, smooth(-.1, .5, yy - ground(x, z) + .3)); return T.P.length / 3 - 1 }
      const ways = line.map((p, i) => { const a = line[(i + n - 1) % n], q = line[(i + 1) % n], tx = q[0] - a[0], tz = q[1] - a[1], l = Math.hypot(tx, tz) || 1; let ox = tz / l, oz = -tx / l; if (ox * (p[0] - cx) + oz * (p[1] - cz) < 0) { ox = -ox; oz = -oz } return [ox, oz] })
      const wob = line.map((p, i) => { const a = i / n * 6.283; return .55 + .22 * Math.sin(a * 3 + ph) + .14 * Math.sin(a * 7 + ph * 2) + (noise(p[0] * .9, p[1] * .9) - .5) * .8 })
      // rim from under the edge, over the bulge, onto the top
      const prof: [number, number, number, number][] = level ? [[.4, -1.3, -.3, 0], [.9, .1, .6, .55], [-1.4, 1, 3, 1]] : [[.15, -1.5, -.5, 0], [.85, -1.15, -.1, .15], [1, -.1, .5, .5], [.1, .72, 1.4, .8], [-1.6, 1.05, 4, 1]]
      for (const [o, up, ny, k] of prof) rows.push(line.map((p, i) => { const [ox, oz] = ways[i], g = th * Math.max(.35, .75 + .9 * wob[i]), x = p[0] + ox * o * g, z = p[1] + oz * o * g; return put(x, y(p[0], p[1]) + up * g * (up < 0 ? Math.max(.3, .6 + 1.3 * wob[i]) : 1), z, ox, ny, oz, k) }))
      const mid = put(cx, Y + th * 1.25, cz, 0, 1, 0, 1), tri = (a: number, q: number, e: number) => { const P = T.P, ux = P[q * 3] - P[a * 3], uy = P[q * 3 + 1] - P[a * 3 + 1], uz = P[q * 3 + 2] - P[a * 3 + 2], vx = P[e * 3] - P[a * 3], vy = P[e * 3 + 1] - P[a * 3 + 1], vz = P[e * 3 + 2] - P[a * 3 + 2], N = T.N, d = (uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2]; d >= 0 ? T.I.push(a, q, e) : T.I.push(a, e, q) }
      const sunk = (v: number) => T.P[v * 3 + 1] < ground(T.P[v * 3], T.P[v * 3 + 2]) - .15 || lid(T.P[v * 3], T.P[v * 3 + 2], T.P[v * 3 + 1])
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = rows[j][i], q = rows[j][k], e = rows[j + 1][i], d = rows[j + 1][k]; if (sunk(a) && sunk(q) && sunk(e) && sunk(d)) continue; tri(a, q, e); tri(q, d, e) }
      const last = rows[rows.length - 1]; for (let i = 0; i < n; i++) if (!(sunk(last[i]) && sunk(last[(i + 1) % n]) && sunk(mid))) tri(mid, last[i], last[(i + 1) % n])
      line.forEach((p, i) => { const x = p[0], z = p[1], yy = y(x, z) + th * .5; if (yy > ground(x, z) + .3 && !lid(x, z, yy + .1)) T.roots.push([x, yy, z, ways[i][0], ways[i][1]]) }) ; if (Y > ground(cx, cz) + .1 && !lid(cx, cz, Y + .2)) T.roots.push([cx, Y + th * 1.2, cz, 0, 0])
    })
  }
  return T
}
/** Blades on the rim: a few leaves to a tuft, the outer ones hanging over the edge. x of S: 0 at the root, 1 at the tip. */
export function blades(roots: Turf['roots'], per: number, size: number, seed: number): Mesh {
  const m = mesh(), R = rng(seed)
  for (const [x, y, z, ox, oz] of roots) for (let k = 0; k < per; k++) {
    const a = R() * 6.283, out = ox || oz ? .35 + .9 * R() : 0, dx = Math.cos(a) * .55 + ox * out, dz = Math.sin(a) * .55 + oz * out, l = Math.hypot(dx, dz) || 1, L = size * (.45 + 1.0 * R()), w = L * .10, px = x + (R() - .5) * .4, pz = z + (R() - .5) * .4, sx = -dz / l * w, sz = dx / l * w, hang = out > .7 ? 1 : 0, tone = R(), b = m.P.length / 3
    const pts: [number, number, number][] = [[0, 0, 1], [.42, hang ? .42 : .62, .8], [.95, hang ? -.45 : .95, 0]]
    for (const [f, u, v] of pts) for (const sd of v ? [-1, 1] : [0]) { m.P.push(px + dx * f * L + sx * v * sd, y + u * L - .02, pz + dz * f * L + sz * v * sd); m.N.push(dx * .35, 1, dz * .35); m.S.push(f, tone, 1, 1) }
    m.I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4)
  }
  return m
}
