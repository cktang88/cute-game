import type * as THREE from 'three'
import { rng, noise } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { L } from './paint.ts'
import { PALETTE } from './palette.ts'
import { heads, rootsInto, trunk } from './trunk.ts'
import { Crown, hullInto, ringsInto, wrapInto, spray, strand, type Look, type Mass } from './crown.ts'
import { FIRS, shapeForm, type Fir, type Form, type Shape } from './forms.ts'
export type Kind = 'oak' | 'birch' | 'pine' | 'beech' | 'willow' | 'cherry' | 'maple' | 'elder'
export const KINDS: Kind[] = ['oak', 'birch', 'pine', 'beech', 'willow', 'cherry', 'maple', 'elder']
interface Sculpt { /** storeys of leaf masses: count, height 0..1 in the crown, distance out 0..1, radius in metres */ rings: [number, number, number, number][]; /** mass height over width */ q: number; spray: number; /** metres */ len: number; gap: number; hang: number; stand: number; wall?: number; aspect?: number; strands?: number }
interface Spec { h: number; clear: number; /** crown half width */ w: number; trunk: number; bark: number; barkCol: V; moss: number; roots: number; lean?: number; twist?: number; /** one growth form per shape; without them the crown is built from its rings */ forms?: Form[]; /** limbs end in real twigs, for trees one can see into */ twigs?: boolean; /** how far the roots run, 1 = as usual */ run?: number; /** a conifer's own habit, instead of the forest's three */ fir?: Fir; sculpt: Sculpt }
export const SPEC: Record<Kind, Spec> = {
  oak: { h: 11.5, clear: 0.3, w: 5.6, trunk: 0.66, bark: L.barkOak, barkCol: hex('#8a6d55'), moss: 0.62, roots: 6, twist: 0.3, forms: ['open', 'split', 'low'], sculpt: { rings: [[7, 0.14, 0.68, 1.8], [5, 0.4, 0.54, 2.1], [3, 0.6, 0.26, 2.1], [1, 0.34, 0, 2.9], [1, 0.62, 0, 2.5]], q: 0.84, spray: L.sprayOak, len: 0.62, gap: 0.33, hang: 0.55, stand: 0.5 } },
  birch: { h: 11, clear: 0.3, w: 3, trunk: 0.24, bark: L.barkBirch, barkCol: hex('#c9c2b4'), moss: 0, roots: 3, lean: 0.06, forms: ['tall', 'lean', 'tall'], sculpt: { rings: [[3, 0.06, 0.56, 1], [4, 0.26, 0.64, 1.15], [3, 0.48, 0.52, 1.15], [3, 0.68, 0.34, 1], [1, 0.86, 0, 0.85], [1, 0.4, 0, 1.1]], q: 0.92, spray: L.sprayBirch, len: 0.5, gap: 0.28, hang: 0.8, stand: 0.5 } },
  pine: { h: 16, clear: 0.2, w: 3.1, trunk: 0.43, bark: L.barkPine, barkCol: hex('#a08674'), moss: 0.05, roots: 4, sculpt: { rings: [], q: 0.55, spray: L.sprayPine, wall: L.wallPine, len: 1.05, gap: 0.37, hang: 1.2, stand: 0.45, aspect: 0.6 } },
  beech: { h: 14, clear: 0.33, w: 4.7, trunk: 0.55, bark: L.barkBeech, barkCol: hex('#8a8573'), moss: 0.2, roots: 6, forms: ['tall', 'umbrella', 'lean'], sculpt: { rings: [[6, 0.1, 0.72, 1.6], [6, 0.32, 0.72, 1.85], [4, 0.55, 0.5, 1.95], [2, 0.74, 0.22, 1.8], [1, 0.36, 0, 2.4]], q: 0.84, spray: L.sprayBeech, len: 0.66, gap: 0.37, hang: 0.6, stand: 0.45 } },
  willow: { h: 8.6, clear: 0.3, w: 4.6, trunk: 0.58, bark: L.barkOak, barkCol: hex('#8b8068'), moss: 0.35, roots: 5, lean: 0.12, twist: 0.3, sculpt: { rings: [[6, 0.34, 0.66, 1.25], [5, 0.52, 0.5, 1.5], [2, 0.72, 0.2, 1.5], [1, 0.44, 0, 1.6]], q: 0.8, spray: L.sprayBeech, len: 0.56, gap: 0.33, hang: 1.4, stand: 0.35, strands: 1 } },
  cherry: { h: 6.6, clear: 0.24, w: 4.2, trunk: 0.34, bark: L.barkBeech, barkCol: hex('#a98a80'), moss: 0.12, roots: 4, lean: 0.12, twist: 0.35, twigs: true, sculpt: { rings: [[5, 0.12, 0.88, 0.95], [5, 0.42, 0.7, 0.9], [3, 0.74, 0.36, 0.9], [1, 0.42, 0, 0.95]], q: 0.74, spray: L.sprayCherry, wall: L.wallCherry, len: 0.52, gap: 0.27, hang: 0.3, stand: 0.35 } },
  maple: { h: 9.4, clear: 0.25, w: 3.9, trunk: 0.38, bark: L.barkBeech, barkCol: hex('#8d7a69'), moss: 0.12, roots: 5, forms: ['open', 'tall', 'lean'], sculpt: { rings: [[5, 0.12, 0.66, 1.35], [5, 0.38, 0.66, 1.5], [3, 0.62, 0.36, 1.5], [1, 0.8, 0, 1.2], [1, 0.36, 0, 1.8]], q: 0.9, spray: L.sprayMaple, len: 0.56, gap: 0.31, hang: 0.55, stand: 0.5 } },
  elder: { h: 20, clear: 0.38, w: 8.2, trunk: 1.2, bark: L.barkOak, barkCol: hex('#7d6c58'), moss: 0.8, roots: 8, twist: 0.5, forms: ['umbrella', 'split', 'open'], sculpt: { rings: [[7, 0.1, 0.72, 2.5], [6, 0.34, 0.66, 2.9], [4, 0.58, 0.42, 2.9], [2, 0.76, 0.16, 2.6], [1, 0.34, 0, 3.2]], q: 0.8, spray: L.sprayOak, len: 0.92, gap: 0.5, hang: 0.55, stand: 0.5 } },
}
/** How many shapes the forest grows of a kind. */
export const shapesOf = (k: Kind) => k === 'pine' ? FIRS.length : SPEC[k].forms?.length ?? 2
/** No two trees stand alike: how far one is stretched (0..63) and how far it leans (0..1), from where it stands. The shaders unpack both. */
export function poise(kind: Kind, x: number, z: number) { const f = (v: number) => v - Math.floor(v), a = f(x * 3.17 + z * 1.93), b = f(x * 1.31 - z * 4.71), stiff = kind === 'pine' || kind === 'elder' ? 0.3 : 1
  return { tall: Math.round(kind === 'pine' ? a * 63 : 63 * (a < 0.3 ? a * 2.2 : 0.2 + (a - 0.3) * 0.7)), lean: Math.min(0.95, (b > 0.72 ? 0.35 + (b - 0.72) * 2 : b * 0.4) * stiff) } }
export const stretch = (tall: number) => 0.88 + tall * 0.005
interface Node { p: V; parent: number; r: number; kids: number[]; /** carries no leaves */ dead?: boolean }
function thicken(s: Spec, nodes: Node[], step: number): Node[] {
  // Pipe model: a limb is as thick as everything it feeds.
  const tw = 0.028 + s.trunk * 0.02; for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; let q = 0; for (const k of n.kids) q += nodes[k].r ** 2.25; n.r = Math.max(tw, q ** (1 / 2.25)) }
  const k = s.trunk / nodes[1].r; for (const n of nodes) n.r = Math.max(0.018, n.r * (n.r > tw * 1.5 ? k : Math.min(1, k)))
  // Limbs taper instead of stepping, and every fork is eased into a bend.
  const main = nodes.map(n => n.kids.reduce((a, c) => a < 0 || nodes[c].r > nodes[a].r ? c : a, -1))
  for (let i = 1; i < nodes.length; i++) { const n = nodes[i], q = nodes[n.parent]; n.r = Math.max(n.r, q.r * (main[n.parent] === i ? 0.88 : 0.5)) }
  // Twigs run out to a point instead of ending like sawn pipe.
  const reach = new Array(nodes.length).fill(0); for (let i = nodes.length - 1; i > 0; i--) reach[nodes[i].parent] = Math.max(reach[nodes[i].parent], reach[i] + 1)
  nodes.forEach((n, i) => { n.r = Math.min(n.r, 0.012 + reach[i] * step * 0.085) })
  for (let it = 0; it < 3; it++) { const P = nodes.map(n => n.p); for (let i = 2; i < nodes.length; i++) { const m = main[i]; if (m < 0) continue; const a = P[nodes[i].parent], b = P[m], c = P[i]; nodes[i].p = [c[0] * 0.5 + (a[0] + b[0]) * 0.25, c[1] * 0.5 + (a[1] + b[1]) * 0.25, c[2] * 0.5 + (a[2] + b[2]) * 0.25] } }
  return nodes
}
/** A leaning trunk that forks into a few big limbs; each limb feeds the leaf masses on its side and dies inside them. */
function limbs(s: Spec, r: () => number, seed: number, M: Mass[], form?: Shape): { nodes: Node[]; fork: number } {
  const nodes: Node[] = [{ p: [0, -0.35, 0], parent: -1, r: 0, kids: [] }], add = (p: V, parent: number) => { nodes.push({ p, parent, r: 0, kids: [] }); nodes[parent].kids.push(nodes.length - 1); return nodes.length - 1 }
  const y0 = s.h * (form?.clear ?? s.clear), go = form?.bend ?? 0.35, yf = y0 * 0.9, c = M.reduce<V>((a, m) => [a[0] + m.p[0] / M.length, 0, a[2] + m.p[2] / M.length], [0, 0, 0]), la = seed * 2.4 + 2, lx = Math.cos(la), lz = Math.sin(la), bow = Math.min(0.75, s.trunk) * (0.4 + (s.twist ?? 0.12) * 2), n = Math.max(5, Math.round(yf / 0.42)); let cur = 0
  for (let i = 1; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI * 1.25) * bow; cur = add([c[0] * go * t * t + lx * w, yf * t, c[2] * go * t * t + lz * w], cur) }
  const fork = cur, F = nodes[fork].p, K = form?.forks ?? Math.min(5, Math.max(2, Math.round(M.length / 3.6))), order = M.map((m, i) => ({ m, i, a: Math.atan2(m.p[2] - F[2], m.p[0] - F[0]), d: Math.hypot(m.p[0] - F[0], m.p[2] - F[2]) })), mid = order.filter(o => o.d < s.w * 0.22), out = order.filter(o => o.d >= s.w * 0.22).sort((p, q) => p.a - q.a), groups: Mass[][] = Array.from({ length: K }, () => [])
  out.forEach((o, i) => groups[Math.floor(i / out.length * K)].push(o.m)); if (mid.length) groups.push(mid.map(o => o.m))
  /** A limb leaves along its parent's line, then turns toward where it is going. */
  const reach = (from: number, dir: V, to: V, steps: number, lift: number): [number, V] => { const a = nodes[from].p, L = Math.hypot(to[0] - a[0], to[1] - a[1], to[2] - a[2]), q: V = [a[0] + dir[0] * L * 0.42, a[1] + dir[1] * L * 0.42 + lift * L, a[2] + dir[2] * L * 0.42]; let k = from, last: V = dir
    for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t, p: V = [u * u * a[0] + 2 * u * t * q[0] + t * t * to[0] + (r() - 0.5) * 0.12 * L / steps, u * u * a[1] + 2 * u * t * q[1] + t * t * to[1], u * u * a[2] + 2 * u * t * q[2] + t * t * to[2] + (r() - 0.5) * 0.12 * L / steps]; last = norm([p[0] - nodes[k].p[0], p[1] - nodes[k].p[1], p[2] - nodes[k].p[2]]); k = add(p, k) } return [k, last] }
  let turn = 0; for (const g of [...groups].sort((a, b) => b.length - a.length)) { if (!g.length) continue; const from = form ? Math.max(Math.ceil(n * 0.6), fork - [0, 2, 1, 3][turn++ % 4]) : fork, F = nodes[from].p; const ct = g.reduce<V>((a, m) => [a[0] + m.p[0] / g.length, a[1] + m.p[1] / g.length, a[2] + m.p[2] / g.length], [0, 0, 0]), h: V = [F[0] + (ct[0] - F[0]) * 0.52, F[1] + (ct[1] - F[1]) * 0.55, F[2] + (ct[2] - F[2]) * 0.52], away = norm([ct[0] - F[0], 0, ct[2] - F[2]]), [hub, d] = reach(from, norm([away[0] * (form ? 0.95 : 0.55), form ? 0.5 : 0.85, away[2] * (form ? 0.95 : 0.55)]), h, 5, form ? -0.04 : 0.04)
    for (const m of g) reach(hub, d, [m.p[0], m.p[1] - m.r * 0.1, m.p[2]], 4, 0.05) }
  thicken(s, nodes, s.h * 0.05); if (form) nodes.forEach((q, i) => { if (i > fork) q.r = Math.max(q.r, s.twigs ? 0.022 : 0.05) })
  return { nodes, fork }
}
const BLADE: V[] = [hex('#50762a'), hex('#6a8733'), hex('#4b7034')], SOIL = hex('#4a3a2a')
/** Grass that has grown up against a root and falls over its edge. It starts deep, so it stands on sloping ground too. */
function lap(b: Builder, p: V, out: V, T: number, r: () => number) { const k = Math.min(1.4, 0.55 + T)
  for (let i = 0; i < 4; i++) { const a = r() * 6.283, x = p[0] + (r() - 0.35) * out[0] * 0.14 + (r() - 0.5) * 0.12, z = p[2] + (r() - 0.35) * out[2] * 0.14 + (r() - 0.5) * 0.12, h = (0.24 + 0.26 * r()) * k, w = 0.021 * k, y0 = -0.24 * k, lx = -out[0] * 0.5 + Math.cos(a) * 0.6, lz = -out[2] * 0.5 + Math.sin(a) * 0.6, c = BLADE[Math.floor(r() * 3)], n = norm([lx * 0.4, 1, lz * 0.4]), px = Math.cos(a + 1.57) * w, pz = Math.sin(a + 1.57) * w
    const v = (u: number, e: number) => b.v([x + lx * h * u * u * 0.7 + px * e * (1 - u * 0.75), y0 + (h - y0) * (u - 0.18 * u * u), z + lz * h * u * u * 0.7 + pz * e * (1 - u * 0.75)], { n, c: mix3(SOIL, c, Math.min(1, u * 1.6)), ao: 0.45 + 0.55 * u, uv: [2.5 + e * 0.4, u], mode: MODE.leaf, flutter: 0.02 * u })
    const q = [v(0, -1), v(0, 1), v(0.55, 1), v(0.55, -1)], t = v(1, 0); b.quad(q[0], q[1], q[2], q[3]); b.tri(q[3], q[2], t) } }
/** A limb ends by forking, and its forks fork again; every tip is told, so it can carry leaves. */
function sprig(b: Builder, p: V, d: V, R: number, L: number, depth: number, r: () => number, o: { layer: number; mode: number; c: V }, sway: (y: number) => number, tips: { p: V; n: V }[]) {
  const n = depth > 1 ? 3 : 2, a0 = r() * 6.283, s = norm(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2], 0, -d[0]]), t: V = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]
  for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.283 + (r() - 0.5) * 0.7, w = (depth > 1 && !k ? 0.25 : 0.62) * (0.8 + 0.5 * r()), l = L * (0.75 + 0.5 * r()), e = norm([d[0] + (s[0] * Math.cos(a) + t[0] * Math.sin(a)) * w, d[1] + (s[1] * Math.cos(a) + t[1] * Math.sin(a)) * w, d[2] + (s[2] * Math.cos(a) + t[2] * Math.sin(a)) * w]), f = norm([e[0], e[1] + 0.35, e[2]])
    const back: V = [p[0] - d[0] * R * 0.6, p[1] - d[1] * R * 0.6, p[2] - d[2] * R * 0.6], m: V = [p[0] + e[0] * l * 0.5, p[1] + e[1] * l * 0.5, p[2] + e[2] * l * 0.5], q: V = [m[0] + f[0] * l * 0.5, m[1] + f[1] * l * 0.5, m[2] + f[2] * l * 0.5], thin = depth > 1 ? R * 0.42 : 0.006
    b.tube(depth > 1 ? [back, m, q] : [back, q], depth > 1 ? [R * 0.85, R * 0.58, thin] : [R * 0.9, thin], 3, o, { sway: v => sway(v[1]), uvScale: 0.32 })
    if (depth > 1) sprig(b, q, f, thin, L * 0.62, depth - 1, r, o, sway, tips); else tips.push({ p: q, n: f }) } }
function woodwork(s: Spec, r: () => number, nodes: Node[], sway: (y: number) => number, seed: number, fork = 0, tuft?: (p: V, n: V) => void, /** signed distance to the crown */ skin?: (p: V) => number) {
  const f1 = r() * 6
  const barkOpt = { layer: s.bark, mode: MODE.bark, c: s.barkCol }
  const mossAt = (p: V, n: number) => 1 - Math.min(0.95, s.moss * (0.35 + 0.75 * Math.exp(-Math.max(0, p[1]) * 0.42)) + n)
  return (b: Builder, minR: number, sides: (r: number) => number, skip: number, roots: boolean, tips?: { p: V; n: V }[]) => {
    const fl = s.roots
    const flare = (a: number, y: number) => 1 + Math.exp(-Math.max(0, y) / (s.trunk * 1.25)) * (0.55 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(a * Math.max(3, Math.round(fl * 0.6)) + f1), 2)) + 0.05 * Math.sin(a * 3 + y * 1.4)
    const walk = (start: number, from: number) => { const chain = from >= 0 ? [from] : []; let k = start
      for (;;) { chain.push(k); const kids = nodes[k].kids; if (!kids.length) break; let best = kids[0]; for (const c of kids) if (nodes[c].r > nodes[best].r) best = c; for (const c of kids) if (c !== best && nodes[c].r > minR) walk(c, k); if (nodes[best].r <= minR) { break } k = best }
      if (chain.length < 2) return; const every = Math.max(skip, nodes[chain[1]].r < 0.09 ? 2 : 1); const keep = chain.filter((_, i) => i === 0 || i === chain.length - 1 || i % every === 0 || (skip > 1 && from < 0 && i < 3)), P = keep.map(i => nodes[i].p), Rr = keep.map((i, j) => from >= 0 && j === 0 ? Math.min(nodes[i].r, nodes[keep[1]].r * 1.25) : nodes[i].r)
      if (fork && from >= 0) { // collar: start deep inside the parent, swollen, so the joint reads as one piece of wood
        const g = nodes[from].parent; Rr[0] = Math.min(nodes[from].r * 0.86, nodes[keep[1]].r * 1.5); if (g > 0) { P.unshift(mix3(nodes[from].p, nodes[g].p, 0.9)); Rr.unshift(Math.min(nodes[from].r * 0.8, nodes[keep[1]].r * 1.45)) } }
      if (skin) { let was = false; for (let i = 0; i < P.length; i++) { const d = skin(P[i]); if (was && d > -0.3 && i > 1) { P.length = Rr.length = i; break } was ||= d < -0.4 } } // a limb that has entered the crown never pokes out again
      const stem = from < 0
      if (stem && roots) { // the lower trunk is sculpted; the leader above it stays a plain tube
        let e = fork ? P.findIndex(p => p === nodes[fork].p) : Rr.findIndex((q, i) => i > 3 && q < s.trunk * 0.3); if (e < 0) e = P.length - 1
        trunk(b, P.slice(0, e + 1), Rr.slice(0, e + 1), { layer: s.bark, col: s.barkCol, moss: s.moss, roots: s.roots, rootAt: f1, radius: s.trunk, ridge: s.bark === L.barkOak ? 0.24 : s.bark === L.barkPine ? 0.15 : 0.05, twist: (s.twist ?? 0.1) * 0.9, hollow: s.trunk > 0.42 && seed % 3 === 1, seed, sides: Math.round(20 + s.trunk * 24), step: 0.13 + s.trunk * 0.07, sway, dome: fork > 0, tuft })
        P.splice(0, e); Rr.splice(0, e); if (P.length < 2) return }
      const z = P.length - 1; if (tips && z > 0) { Rr[z] = Math.min(Math.max(Rr[z], 0.02), Rr[z - 1] * 0.62, 0.075); const d = norm([P[z][0] - P[z - 1][0], P[z][1] - P[z - 1][1], P[z][2] - P[z - 1][2]]); sprig(b, P[z], d, Rr[z], Math.min(0.62, 0.3 + Rr[z] * 4), roots || Rr[z] > 0.035 ? 2 : 1, r, barkOpt, sway, tips) }
      else Rr[z] = Math.min(Rr[z], 0.012)
      b.tube(P, Rr, sides(Rr[0]), barkOpt, { sway: p => sway(p[1]), flare: stem && !roots ? (a, i) => flare(a, P[i][1]) : undefined, ao: p => mossAt(p, 0), uvScale: 0.32 }) }
    walk(0, -1)
    if (s.roots) rootsInto(b, heads(s.roots, f1, seed).map(q => ({ a: q.a + 0.18 * Math.sin(q.a), s: q.s })), s.trunk, { layer: s.bark, col: s.barkCol, moss: s.moss, seed, run: s.run, rows: roots ? 9 : 4, edge: roots ? (p, out) => lap(b, p, out, s.trunk, r) : undefined })
  }
}
/** The crown is composed first: storeys of big leaf masses, then small bumps that break their outline. */
function masses(s: Spec, r: () => number, seed: number, form?: Shape): { big: Mass[]; all: Mass[] } {
  const q = s.sculpt, y0 = s.h * s.clear, H = s.h - y0, big: Mass[] = form ? form.big : [], la = seed * 2.4, lx = Math.cos(la) * (s.lean ?? 0.03) * s.h, lz = Math.sin(la) * (s.lean ?? 0.03) * s.h
  if (!form) q.rings.forEach(([n, t, out, R], k) => { const a0 = seed * 1.9 + k * 1.1; for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - 0.5) * 0.55) / n * 6.283, d = n === 1 ? r() * 0.4 : out * s.w * (0.82 + 0.36 * r()), rad = R * (0.68 + 0.6 * r()), y = y0 + H * (t + (r() - 0.5) * 0.15) + rad * 0.35; big.push({ p: [Math.cos(a) * d + lx * t * 1.6, y, Math.sin(a) * d + lz * t * 1.6], r: rad, q: q.q * (0.9 + 0.2 * r()) }) } })
  const all = [...big]
  for (const m of big) for (let k = 0; k < (form ? 8 : 3); k++) { const u = (form ? -0.25 : 0.1) + r() * (form ? 1.1 : 0.7), w = Math.sqrt(1 - u * u), b = Math.atan2(m.p[2], m.p[0]) + (r() - 0.5) * (form ? 5.4 : 3.6), R = m.r * (form ? 0.27 + 0.22 * r() : 0.36 + 0.2 * r()); all.push({ p: [m.p[0] + Math.cos(b) * w * m.r * 0.8, m.p[1] + u * m.r * m.q * 0.82, m.p[2] + Math.sin(b) * w * m.r * 0.8], r: R, q: 0.88 }) }
  return { big, all }
}
/** Conifers: boughs at every height and heading, each sagging from the trunk with its weight at the tip. No storeys. */
function pineMasses(s: Spec, r: () => number, seed: number, variant: number): { big: Mass[]; all: Mass[]; nodes: Node[] } {
  const big: Mass[] = [], small: Mass[] = [], nodes: Node[] = [{ p: [0, -0.35, 0], parent: -1, r: s.trunk, kids: [] }], add = (p: V, parent: number, rad: number) => { nodes.push({ p, parent, r: rad, kids: [] }); nodes[parent].kids.push(nodes.length - 1); return nodes.length - 1 }
  const f = s.fir ?? FIRS[variant % FIRS.length], h = s.h * f.tall, n = 26, bx = (r() - 0.5) * f.lean * 2.2, bz = (r() - 0.5) * f.lean, tr: number[] = []; let cur = 0
  for (let i = 1; i <= n; i++) { const t = i / n * f.snap; cur = add([bx * t * t + (noise(t * 3, seed) - 0.5) * 0.5 * t, t * h * 0.97, bz * t * t + (noise(t * 3, seed + 4) - 0.5) * 0.6 * t], cur, s.trunk * (1 - t * 0.94)); tr.push(cur) }
  const N = f.boughs, W = 8 + variant, half = seed * 1.3, top0 = f.snap < 1 ? f.snap - 0.05 : 0.94
  for (let i = 0; i < N; i++) { const u = (i + (r() - 0.5) * 0.8) / N, e = Math.pow(Math.max(0, u), 0.92), t = f.from + 0.02 + (top0 - f.from) * (e * 0.3 + 0.7 * Math.min(1, (Math.round(e * W) + 0.45 * Math.sin(Math.round(e * W) * 5.1 + seed)) / W)), a = i * 2.39996 + (r() - 0.5) * 0.9, face = 0.5 + 0.5 * Math.cos(a - half), side = 0.86 + 0.2 * Math.cos(a - half); if (f.thin && face < 0.45 && r() < f.thin) continue
    const len = (s.w * f.wide * Math.pow(1 - t, 0.8) * 1.16 + 0.3) * (0.6 + 0.6 * r()) * side * Math.min(1, 0.6 + (t - f.from) * 4)
    const at = tr[Math.min(n - 1, Math.floor(t / f.snap * n))], b = nodes[at].p, dr = (0.3 + 0.18 * r()) * (1.25 - t * 0.7) * f.droop, P = (k: number): V => [b[0] + Math.cos(a) * len * k, b[1] - len * dr * k * (1.5 - 0.5 * k), b[2] + Math.sin(a) * len * k], R = (0.34 + len * 0.42) * (f.thin ? 0.86 : 1)
    big.push({ p: P(0.62), r: R, q: 0.5 }); small.push({ p: P(0.98), r: R * 0.58, q: 0.55 }, { p: P(0.28), r: R * 0.72, q: 0.62 }); let c = at; for (const k of [0.4, 0.8]) c = add(P(k), c, Math.max(0.02, s.trunk * 0.16 * (1.2 - k) * (1.1 - t))) }
  // Below the living boughs an old pine keeps the stubs of dead ones.
  if (f.from > 0.2) for (let i = 0; i < 9; i++) { const t = 0.12 + (f.from - 0.1) * i / 9, at = tr[Math.min(n - 1, Math.floor(t / f.snap * n))], b = nodes[at].p, a = i * 2.4 + r(), l = 0.6 + 1.3 * r(); let c = at; for (const k of [0.5, 1]) { c = add([b[0] + Math.cos(a) * l * k, b[1] - l * 0.12 * k, b[2] + Math.sin(a) * l * k], c, 0.075 * (1.4 - k)); nodes[c].dead = true } }
  for (let i = 0; i < 7; i++) { const t = f.from + 0.08 + i * (0.86 - f.from) / 7; const b = nodes[tr[Math.min(n - 1, Math.floor(t / f.snap * n))]].p; small.push({ p: b, r: 0.3 + (1 - t) * s.w * 0.36, q: 1.7 }) }
  if (f.snap === 1) { const top = nodes[tr[n - 1]].p; small.push({ p: [top[0], top[1] - 0.5, top[2]], r: 0.34, q: 2 }, { p: [top[0], top[1] + 0.05, top[2]], r: 0.17, q: 3 }) }
  return { big, all: [...big, ...small], nodes }
}
function sculpted(kind: Kind, variant: number, fine: boolean, s: Spec, r: () => number, seed: number, sway: (y: number) => number): TreeGeo {
  const q = s.sculpt, pine = kind === 'pine', pm = pine ? pineMasses(s, r, seed, variant) : null, form = s.forms && !pine ? shapeForm(s.forms[variant % s.forms.length], s.h, s.w, r) : undefined, { big, all } = pm ?? masses(s, r, seed, form), lb = pm ? null : limbs(s, r, seed, big, form), nodes = pm ? pm.nodes : lb!.nodes, R = pine ? 1.25 : q.rings.reduce((a, g) => Math.max(a, g[3]), 0)
  const loose = kind === 'cherry' || !!form
  const C = new Crown(all, big, R * (pine ? 0.22 : form ? 0.12 : loose ? 0.16 : 0.34), pine ? 0.2 : form ? R * 0.1 : 0.3, variant * 9 + 2), pts = C.skin(q.gap * (form ? 1.12 : 1), r), tufts: { p: V; n: V }[] = [], wood = woodwork(s, r, nodes, sway, seed, lb?.fork, (p, n) => { if (n[1] > -0.3 && r() < (n[1] > 0.1 ? 0.12 : 0.07)) tufts.push({ p, n }) }, pine || loose ? undefined : p => C.d(p[0], p[1], p[2])), look: Look = { layer: q.spray, wall: q.wall ?? L.wall, kind: KINDS.indexOf(kind), stand: form ? 1.05 : q.stand, hang: q.hang, aspect: q.aspect, puff: kind === 'cherry', comb: pine }
  // Boughs that cross open air carry leaves of their own, so none ends as a bare spike.
  if (loose) nodes.forEach((q, i) => { if (i < 8 || q.dead || q.r > s.trunk * (form ? 0.32 : 0.4) || C.d(q.p[0], q.p[1], q.p[2]) < -0.15) return
    for (let j = 0; j < 5; j++) { const a = r() * 6.283, y = r() * 1.3 - 0.3, n = norm([Math.cos(a), y, Math.sin(a)]), d = q.r + 0.1 + r() * 0.16, p: V = [q.p[0] + n[0] * d, q.p[1] + n[1] * d, q.p[2] + n[2] * d]; pts.push({ p, n, o: C.open(p, n), rank: r(), size: 0.7 + 0.4 * r(), roll: r(), low: 0.4 }) } })
  const A = new Builder(), B = new Builder(), F = new Builder(), D = new Builder(), rim = q.strands ? pts.filter(p => p.n[1] < 0.35 && p.n[1] > -0.75 && Math.hypot(p.p[0], p.p[2]) > s.w * 0.34) : []
  const cover = (b: Builder, n: number, size: number, clumps = false) => { for (const p of pts) if (p.rank <= n) spray(b, p, q.len * size * (clumps ? (p.roll * 53 % 1 > 0.7 ? 1.45 : 0.95) : 1), look, sway(p.p[1]))
    for (const p of rim) if (p.rank <= n * 0.42) strand(b, p, Math.min(p.p[1] - 0.45, 1.6 + p.size * 1.7 * (0.6 + p.low * 0.6)), 0.62 * size, { ...look, layer: L.sprayWillow }, sway(p.p[1])) }
  const stem = (y: number): V => { let i = 1; while (i < 26 && nodes[i + 1] && nodes[i + 1].p[1] < y) i++; return nodes[i].p }
  const skin = (b: Builder, f: number, inset: number, rows: number, cols: number) => pine ? ringsInto(b, C, stem, rows, cols, inset, look, sway) : wrapInto(b, C, f, inset, look, sway)
  // From afar a trunk is one tapering post that ends inside the crown.
  const post = (b: Builder) => { const top: V = [(C.lo[0] + C.hi[0]) / 2, C.lo[1] + (C.hi[1] - C.lo[1]) * 0.55, (C.lo[2] + C.hi[2]) / 2], f = lb?.fork ? nodes[lb.fork].p : mix3(nodes[0].p, top, 0.5); b.tube([nodes[0].p, mix3(nodes[0].p, f, 0.35), f, top], [s.trunk * 1.5, s.trunk * 0.9, s.trunk * 0.75, 0.1], 4, { layer: s.bark, mode: MODE.bark, c: s.barkCol }, { sway: p => sway(p[1]), uvScale: 0.32 }) }
  // Hull cell size for a wanted triangle count, from the crown's own area.
  const area = pts.length * q.gap * q.gap * 1.25, cell = (tris: number) => Math.sqrt(2.3 * area / tris)
  const twigs = (b: Builder, tips: { p: V; n: V }[], size: number) => { for (const t of tips) spray(b, { ...t, o: C.open(t.p, t.n), rank: 0, size: 0.8 + 0.4 * r(), roll: r(), low: 0.4 }, q.len * size, look, sway(t.p[1])) }, near: { p: V; n: V }[] | undefined = s.twigs ? [] : undefined, far: typeof near = s.twigs ? [] : undefined
  if (fine) { wood(A, form && s.twigs ? 0.016 : 0.045, q => q > 0.5 ? 12 : q > 0.2 ? 9 : q > 0.1 ? 5 : 3, 1, true, near); if (near) twigs(A, near, 1); pine ? ringsInto(A, C, stem, 27, 12, 0.7, look, sway) : kind === 'cherry' || form && s.twigs ? 0 : hullInto(A, C, cell(520), form ? 0.14 : 0.42, look, sway, form ? 14 : 28); cover(A, 1, kind === 'cherry' || pine ? 1.2 : 1.14, kind === 'cherry') }
  for (const t of tufts) spray(A, { ...t, o: [t.n[0] * 0.7, 0.2 + t.n[1] * 0.6, t.n[2] * 0.7, 0.68], rank: 0, size: 0.75 + 0.5 * r(), roll: r(), low: 0 }, 0.13 + s.trunk * 0.05, { layer: L.sprayMoss, wall: 0, kind: 8, stand: 0.5, hang: 0.3 }, sway(t.p[1]))
  wood(B, s.twigs ? form ? 0.03 : 0.055 : form ? 0.045 : 0.13, q => q > 0.3 ? 7 : q > 0.1 ? 4 : 3, s.twigs ? 2 : 3, false, far); if (far) twigs(B, far, 1.2); kind === 'cherry' ? 0 : loose ? hullInto(B, C, cell(420), form ? 0.06 : 0.1, look, sway, form ? 10 : 28) : skin(B, 4, pine ? 0.4 : 0.26, 17, 9); cover(B, Math.min(0.75, (kind === 'elder' ? 620 : pine ? 420 : form ? 430 : 980) / pts.length), kind === 'elder' || pine ? 1.5 : form ? 1.65 : 1.3, true)
  post(F); skin(F, 2, 0.05, 9, 5); cover(F, (pine ? 20 : 42) / pts.length, pine ? 1.7 : 2.05) // for gather's orchard; the forest itself uses cards this far out
  post(D); if (form) hullInto(D, C, cell(80), 0.1, look, sway, 4); else skin(D, 2, 0.05, 11, 6); if (!pine) cover(D, 44 / pts.length, 2); if (rim.length) for (const p of rim) if (p.rank < 0.1) strand(D, p, 2, 1.2, { ...look, layer: L.sprayWillow }, sway(p.p[1]))
  return { lods: [A, B, F].map(b => b.build()), shadow: D.build(), tris: [A, B, F, D].map(b => b.i.length / 3) }
}
export interface TreeGeo { lods: THREE.BufferGeometry[]; shadow: THREE.BufferGeometry; tris: number[] }
export function buildTree(kind: Kind, variant: number, /** false leaves the close-up level empty */ fine = true): TreeGeo {
  const s = SPEC[kind], seed = KINDS.indexOf(kind) * 31 + variant * 7 + 3
  return sculpted(kind, variant, fine, s, rng(seed * 977), seed, y => (Math.max(0, y) / s.h) ** 1.7 * s.h * 0.075)
}
/** The near and middle levels of a tree with colours and leaf corners baked in, for materials that do not know crowns (the garden seen from the house). */
export function plainTree(kind: Kind, variant: number): THREE.BufferGeometry[] {
  const [lit, dim] = PALETTE[KINDS.indexOf(kind)]
  return buildTree(kind, variant).lods.slice(0, 2).map(g => { const P = g.attributes.position.array, K = g.attributes.aCorner.array, C = g.attributes.aCol.array, D = g.attributes.aData.array
    for (let i = 0, n = P.length / 3; i < n; i++) { if (D[i * 4 + 3] < 4.9) continue; const w = C[i * 4 + 3], c = mix3(dim, lit, Math.min(1, Math.max(0, w * 0.7 + C[i * 4 + 1] * 0.45))); const puff = K[i * 3 + 2] === 1; for (let k = 0; k < 3; k++) { if (!puff) { P[i * 3 + k] += K[i * 3 + k]; K[i * 3 + k] = 0 } C[i * 4 + k] = c[k] } C[i * 4 + 3] = Math.min(1, w * 1.5) }
    return g })
}
