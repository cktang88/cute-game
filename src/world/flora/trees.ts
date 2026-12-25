import type * as THREE from 'three'
import { rng, noise } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { L } from './texture.ts'
export type Kind = 'oak' | 'birch' | 'pine' | 'beech' | 'willow' | 'cherry' | 'maple' | 'elder'
export const KINDS: Kind[] = ['oak', 'birch', 'pine', 'beech', 'willow', 'cherry', 'maple', 'elder']
interface Spec {
  h: number; clear: number; /** crown half width */ w: number; trunk: number; layer: number; far: number; card: number; cards: number; puffs: number; puffR: number
  bark: number; barkCol: V; moss: number; roots: number; lit: V; shade: V; /** crown half-width profile, t = 0 base .. 1 top */ shape: (t: number) => number
  points: number; lean?: number; up?: number; twist?: number
}
const round = (t: number) => Math.sqrt(Math.max(0, 1 - (t * 2 - 0.86) ** 2 * 0.8)), dome = (t: number) => Math.pow(Math.max(0, 1 - t ** 2.3), 0.5) * (0.72 + 0.28 * Math.min(1, t * 5))
export const SPEC: Record<Kind, Spec> = {
  oak: { h: 11.5, clear: 0.27, w: 5.6, trunk: 0.5, layer: L.oak, far: L.puff, card: 1.45, cards: 860, puffs: 40, puffR: 1.55, bark: L.barkOak, barkCol: hex('#8a6d55'), moss: 0.3, roots: 6, lit: hex('#aec25a'), shade: hex('#40835a'), shape: dome, points: 420, up: 0.05, twist: 0.3 },
  birch: { h: 11, clear: 0.3, w: 2.5, trunk: 0.19, layer: L.birch, far: L.puff, card: 1.12, cards: 580, puffs: 32, puffR: 1.02, bark: L.barkBirch, barkCol: hex('#f6f1e8'), moss: 0, roots: 3, lit: hex('#b9c765'), shade: hex('#578f5a'), shape: t => Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.13) * Math.PI), 0.7), points: 260, up: 0.12, lean: 0.06 },
  pine: { h: 16, clear: 0.2, w: 3.1, trunk: 0.34, layer: L.pine, far: L.pinePuff, card: 1.7, cards: 520, puffs: 0, puffR: 1.2, bark: L.barkPine, barkCol: hex('#b98a66'), moss: 0.05, roots: 4, lit: hex('#6e9a4c'), shade: hex('#275a4c'), shape: t => 1 - t, points: 0 },
  beech: { h: 14, clear: 0.33, w: 4.7, trunk: 0.44, layer: L.beech, far: L.puff, card: 1.38, cards: 820, puffs: 42, puffR: 1.45, bark: L.barkBeech, barkCol: hex('#a5a596'), moss: 0.2, roots: 6, lit: hex('#a3c25a'), shade: hex('#357a5c'), shape: t => Math.pow(Math.sin(Math.min(1, t * 0.84 + 0.14) * Math.PI), 0.55), points: 420, up: 0.12 },
  willow: { h: 8.6, clear: 0.3, w: 4.6, trunk: 0.46, layer: L.beech, far: L.puff, card: 1.3, cards: 260, puffs: 26, puffR: 1.1, bark: L.barkOak, barkCol: hex('#8b8068'), moss: 0.35, roots: 5, lit: hex('#c3cf63'), shade: hex('#6c9a5a'), shape: dome, points: 320, lean: 0.12, twist: 0.3 },
  cherry: { h: 6.6, clear: 0.24, w: 4.2, trunk: 0.27, layer: L.cherry, far: L.cherryPuff, card: 1.18, cards: 860, puffs: 34, puffR: 1.02, bark: L.barkBeech, barkCol: hex('#a98a80'), moss: 0.12, roots: 4, lit: hex('#fff0ee'), shade: hex('#eaa9bf'), shape: dome, points: 380, lean: 0.12, up: -0.02, twist: 0.35 },
  maple: { h: 9.4, clear: 0.25, w: 3.9, trunk: 0.3, layer: L.maple, far: L.puff, card: 1.32, cards: 760, puffs: 36, puffR: 1.3, bark: L.barkBeech, barkCol: hex('#8d7a69'), moss: 0.12, roots: 5, lit: hex('#f7bd52'), shade: hex('#a83a44'), shape: round, points: 380, up: 0.06 },
  elder: { h: 20, clear: 0.38, w: 8.2, trunk: 1.15, layer: L.oak, far: L.puff, card: 2.55, cards: 580, puffs: 52, puffR: 2.1, bark: L.barkOak, barkCol: hex('#7d6c58'), moss: 1.05, roots: 9, lit: hex('#8bb544'), shade: hex('#2c6a4e'), shape: dome, points: 520, twist: 0.5 },
}
interface Node { p: V; parent: number; r: number; kids: number[] }
/** Space colonisation (Runions et al. 2007): branches race toward points of light and split the crown between them. */
function grow(s: Spec, r: () => number, seed: number): Node[] {
  const nodes: Node[] = [{ p: [0, -0.35, 0], parent: -1, r: 0, kids: [] }], y0 = s.h * s.clear, H = s.h * 0.93 - y0, step = s.h * 0.035 + 0.06
  const la = r() * 6.28, lean = (s.lean ?? 0.03) * s.h
  const axis = (y: number): V => { const t = y / s.h; return [Math.cos(la) * lean * t * t * 2 + (noise(y * 0.5 + seed, 3) - 0.5) * (s.twist ?? 0.12) * 1.6 * Math.min(1, t * 6), y, Math.sin(la) * lean * t * t * 2 + (noise(y * 0.5, seed + 9) - 0.5) * (s.twist ?? 0.12) * 1.6 * Math.min(1, t * 6)] }
  const add = (p: V, parent: number) => { nodes.push({ p, parent, r: 0, kids: [] }); nodes[parent].kids.push(nodes.length - 1); return nodes.length - 1 }
  let cur = 0; for (let y = step * 0.4; y < y0 + H * 0.3; y += step) cur = add(axis(y), cur)
  const pts: V[] = [], off = axis(s.h * 0.7); let guard = 0
  while (pts.length < s.points && guard++ < 9000) { const t = r(), a = r() * 6.283, rad = Math.sqrt(r()), w = s.shape(t) * s.w
    // Lobes in the envelope: real crowns are lumpy, not lathe-turned.
    const lob = 0.68 + 0.52 * noise(Math.cos(a) * 1.6 + seed * 3.1, Math.sin(a) * 1.6 + t * 2.6 + seed)
    if (r() < rad * 0.75 + 0.25) pts.push([off[0] * t * 1.2 + Math.cos(a) * rad * w * lob, y0 + t * H, off[2] * t * 1.2 + Math.sin(a) * rad * w * lob]) }
  const near = new Int32Array(pts.length).fill(-1), nd = new Float32Array(pts.length).fill(1e9), kill = step * 1.7; let from = Math.max(1, Math.floor(y0 * 0.75 / step))
  for (let it = 0; it < 60 && pts.length; it++) {
    for (let i = 0; i < pts.length; i++) if (nd[i] >= 0) for (let k = from; k < nodes.length; k++) { const q = nodes[k].p, d = (q[0] - pts[i][0]) ** 2 + (q[1] - pts[i][1]) ** 2 + (q[2] - pts[i][2]) ** 2; if (d < nd[i]) { nd[i] = d; near[i] = k } }
    from = nodes.length
    const pull = new Map<number, [number, number, number, number]>()
    for (let i = 0; i < pts.length; i++) { if (nd[i] < 0) continue; if (nd[i] < kill * kill) { nd[i] = -1; continue } const q = nodes[near[i]].p, d = Math.sqrt(nd[i]); let v = pull.get(near[i]); if (!v) pull.set(near[i], v = [0, 0, 0, 0]); v[0] += (pts[i][0] - q[0]) / d; v[1] += (pts[i][1] - q[1]) / d; v[2] += (pts[i][2] - q[2]) / d; v[3]++ }
    if (!pull.size) break
    for (const [k, v] of pull) { const nn = nodes[k], par = nodes[Math.max(0, nn.parent)].p, m = norm([nn.p[0] - par[0], nn.p[1] - par[1], nn.p[2] - par[2]])
      const d = norm([v[0] / v[3] + m[0] * 0.55 + (r() - 0.5) * 0.35, v[1] / v[3] + m[1] * 0.55 + (s.up ?? 0) + (r() - 0.5) * 0.25, v[2] / v[3] + m[2] * 0.55 + (r() - 0.5) * 0.35])
      if (nn.kids.length < 3) add([nn.p[0] + d[0] * step, nn.p[1] + d[1] * step, nn.p[2] + d[2] * step], k) }
  }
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
function growPine(s: Spec, r: () => number, seed: number): Node[] {
  const nodes: Node[] = [{ p: [0, -0.35, 0], parent: -1, r: s.trunk, kids: [] }], add = (p: V, parent: number, rad: number) => { nodes.push({ p, parent, r: rad, kids: [] }); nodes[parent].kids.push(nodes.length - 1); return nodes.length - 1 }
  let cur = 0; const n = 24, tr: number[] = []
  for (let i = 1; i <= n; i++) { const t = i / n; cur = add([(noise(t * 3, seed) - 0.5) * 0.7 * t, t * s.h, (noise(t * 3, seed + 4) - 0.5) * 0.7 * t], cur, s.trunk * (1 - t * 0.93) * (0.94 + 0.12 * r())); tr.push(cur) }
  // Boughs sit in separate skirts that droop and lift again at the tip, with trunk showing between them.
  for (let i = 5; i < n; i += i > 18 ? 1 : 2) { const t0 = i / n, m = t0 < 0.24 ? 3 : t0 > 0.8 ? 5 : 7, a0 = r() * 6.28
    for (let k = 0; k < m; k++) { const bi = Math.min(n - 1, Math.max(4, i + Math.round((r() - 0.5) * 3.4))), t = bi / n, base = nodes[tr[bi - 1]], a = a0 + k / m * 6.283 + (r() - 0.5) * 0.9, len = s.w * Math.pow(1 - t, 0.8) * (0.45 + 0.8 * r()) * Math.min(1, (t - 0.06) * 5) + 0.25; let at = tr[bi - 1]
      for (let j = 1; j <= 4; j++) { const u = j / 4; at = add([base.p[0] + Math.cos(a) * len * u, base.p[1] - len * (0.62 * u - 0.3 * u * u * u) * (1.25 - t * 0.7) + (r() - 0.5) * 0.06, base.p[2] + Math.sin(a) * len * u], at, Math.max(0.015, base.r * 0.3 * (1.1 - u))) } } }
  return nodes
}
interface Card { p: V; n: V; c: V; ao: number; s: number; roll: number; strand?: number; rank: number }
export interface TreeGeo { lods: THREE.BufferGeometry[]; shadow: THREE.BufferGeometry; tris: number[] }
export function buildTree(kind: Kind, variant: number, fine = true): TreeGeo {
  const s = SPEC[kind], seed = KINDS.indexOf(kind) * 31 + variant * 7 + 3, r = rng(seed * 977), nodes = kind === 'pine' ? growPine(s, r, seed) : grow(s, r, seed)
  const y0 = s.h * s.clear, cy = y0 + (s.h - y0) * 0.42, sway = (y: number) => (Math.max(0, y) / s.h) ** 1.7 * s.h * 0.075
  const cards: Card[] = [], light = (p: V, q: number) => { const ph = Math.min(1, Math.max(0, (p[1] - y0) / (s.h - y0))); return Math.min(1, Math.max(0, 0.26 + ph * 0.38 + q * 0.48)) }
  if (kind === 'pine') {
    const tips = nodes.map((n, i) => ({ n, i })).filter(o => o.n.parent > 0 && o.i > 24)
    for (const { n } of tips) { const h = Math.hypot(n.p[0], n.p[2]), t = n.p[1] / s.h, R = s.w * Math.pow(1 - t, 0.72) + 0.4, e = Math.min(1, h / R)
      const m = e > 0.4 ? 2 : r() < 0.6 ? 1 : 0
      for (let k = 0; k < m; k++) { const p: V = [n.p[0] + (r() - 0.5) * 0.5, n.p[1] + (r() - 0.35) * 0.36, n.p[2] + (r() - 0.5) * 0.5]; cards.push({ p, n: norm([p[0] * 1.3, 0.55 + r() * 0.7, p[2] * 1.3]), c: mix3(s.shade, s.lit, Math.min(1, Math.max(0, light(p, e * 1.1 + r() * 0.4 - 0.62)))), ao: 0.12 + 0.88 * e * e, s: s.card * (0.42 + 0.5 * (1 - t)) * (0.85 + 0.3 * r()), roll: (r() - 0.5) * 1.5, rank: r() }) } }
    for (let k = 0; k < 5; k++) cards.push({ p: [nodes[24].p[0], s.h * (0.95 + k * 0.014), nodes[24].p[2]], n: [0, 1, 0], c: s.lit, ao: 1, s: 0.95 - k * 0.12, roll: (r() - 0.5) * 0.5, rank: 0 })
  } else {
    // Leaf masses gather at the lightest branch ends; gaps between them let sky and limbs show.
    const tips = nodes.filter(n => n.parent > 0 && n.kids.length === 0 && n.p[1] > y0 * 0.95), pf: { p: V; r: number }[] = [], gap = s.puffR * (kind === 'willow' ? 0.9 : 1.22)
    for (let pass = 0; pass < 2; pass++) for (const n of tips) { if (pf.length >= s.puffs) break; if (pf.every(q => Math.hypot(q.p[0] - n.p[0], (q.p[1] - n.p[1]) * 1.3, q.p[2] - n.p[2]) > gap * (pass ? 0.86 : 1.12))) pf.push({ p: n.p, r: s.puffR * (0.68 + 0.5 * r()) }) }
    // No bare sticks: any twig the big masses miss gets its own small one.
    for (const n of tips) if (pf.every(q => Math.hypot(q.p[0] - n.p[0], q.p[1] - n.p[1], q.p[2] - n.p[2]) > q.r * 1.15)) pf.push({ p: n.p, r: s.puffR * 0.5 })
    const tot = pf.reduce((a, q) => a + q.r * q.r, 0)
    pf.forEach((q, pi) => { const n = Math.round(s.cards * q.r * q.r / tot), hue = (noise(pi * 3.7, seed) - 0.5) * 0.3
      for (let k = 0; k < n; k++) { const u = r() * 1.62 - 0.62, a = r() * 6.283, z = Math.sqrt(Math.max(0, 1 - u * u)), d: V = [z * Math.cos(a), u, z * Math.sin(a)], rr = q.r * (0.42 + 0.58 * Math.sqrt(r()))
        const p: [number, number, number] = [q.p[0] + d[0] * rr, q.p[1] + d[1] * rr * 0.74, q.p[2] + d[2] * rr], out = norm([p[0], (p[1] - cy) * 1.1 + s.h * 0.06, p[2]])
        const nn = norm([d[0] * 0.42 + out[0] * 0.95, d[1] * 0.42 + out[1] * 0.95 + 0.1, d[2] * 0.42 + out[2] * 0.95]), depth = Math.min(1, Math.hypot(p[0] / s.w, (p[1] - cy) / (s.h * 0.4), p[2] / s.w))
        const loose = r() < 0.2; if (loose) { p[0] += d[0] * q.r * 0.3; p[1] += d[1] * q.r * 0.2; p[2] += d[2] * q.r * 0.3 }
        cards.push({ p, n: nn, c: mix3(s.shade, s.lit, Math.min(1, Math.max(0, light(p, d[1] * 0.35 + 0.12) + hue))), ao: Math.min(1, (0.06 + 0.94 * depth ** 1.9) * (0.4 + 0.6 * Math.min(1, Math.max(0, d[1] * 0.8 + 0.62))) * (0.72 + 0.28 * Math.min(1, (p[1] - y0) / (s.h - y0) * 1.8))), s: s.card * (loose ? 0.34 + 0.2 * r() : 0.5 + 0.5 * r()) * (q.r / s.puffR) ** 0.4, roll: r() * 6.283, rank: k / n }) } })
    if (kind === 'willow') for (const q of pf) for (let k = 0; k < 7; k++) { const a = r() * 6.283, p: V = [q.p[0] + Math.cos(a) * q.r * 0.8, q.p[1] + (r() - 0.3) * 0.5, q.p[2] + Math.sin(a) * q.r * 0.8], len = Math.min(p[1] - 0.5, 2.2 + r() * 3.2)
      if (Math.hypot(p[0], p[2]) > 1.4) cards.push({ p: [p[0], p[1] - len / 2, p[2]], n: norm([p[0], 1.6, p[2]]), c: mix3(s.shade, s.lit, 0.35 + 0.55 * r()), ao: 0.45 + 0.5 * r(), s: 1.05, roll: 0, strand: len, rank: r() }) }
  }
  const barkOpt = { layer: s.bark, mode: MODE.bark, c: s.barkCol }
  const mossAt = (p: V, n: number) => 1 - Math.min(0.95, s.moss * (0.35 + 0.75 * Math.exp(-Math.max(0, p[1]) * 0.42)) + n)
  const wood = (b: Builder, minR: number, sides: (r: number) => number, skip: number, roots: boolean) => {
    const f1 = r() * 6, fl = s.roots
    const flare = (a: number, y: number) => 1 + Math.exp(-Math.max(0, y) / (s.trunk * 1.25)) * (0.55 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos(a * Math.max(3, Math.round(fl * 0.6)) + f1), 2)) + 0.05 * Math.sin(a * 3 + y * 1.4)
    const walk = (start: number, from: number) => { const chain = from >= 0 ? [from] : []; let k = start
      for (;;) { chain.push(k); const kids = nodes[k].kids; if (!kids.length) break; let best = kids[0]; for (const c of kids) if (nodes[c].r > nodes[best].r) best = c; for (const c of kids) if (c !== best && nodes[c].r > minR) walk(c, k); if (nodes[best].r <= minR) { break } k = best }
      if (chain.length < 2) return; const every = Math.max(skip, nodes[chain[1]].r < 0.09 ? 2 : 1); const keep = chain.filter((_, i) => i === 0 || i === chain.length - 1 || i % every === 0 || (skip > 1 && from < 0 && i < 3)), P = keep.map(i => nodes[i].p), Rr = keep.map((i, j) => from >= 0 && j === 0 ? Math.min(nodes[i].r, nodes[keep[1]].r * 1.25) : nodes[i].r)
      const trunk = from < 0
      Rr[Rr.length - 1] = Math.min(Rr[Rr.length - 1], 0.012)
      b.tube(P, Rr, sides(Rr[0]), barkOpt, { sway: p => sway(p[1]), flare: trunk ? (a, i) => flare(a, P[i][1]) : undefined, ao: p => mossAt(p, 0), uvScale: 0.32 }) }
    walk(0, -1)
    if (roots) for (let k = 0; k < s.roots; k++) { const a = f1 + k / s.roots * 6.283 + (r() - 0.5) * 0.5, l = s.trunk * (2.2 + r() * 2.4), P: V[] = [], Rr: number[] = []
      for (let j = 0; j <= 5; j++) { const u = j / 5, w = a + Math.sin(u * 3 + k) * 0.35 * u, d = s.trunk * 0.55 + l * u; P.push([Math.cos(w) * d, s.trunk * 0.62 * (1 - u) ** 2.2 - 0.12 * u - 0.015 + 0.05 * Math.sin(u * 9 + k) * s.trunk, Math.sin(w) * d]); Rr.push(s.trunk * 0.34 * (1 - u * 0.86)) }
      b.tube(P, Rr, 6, barkOpt, { ao: p => mossAt(p, s.moss * 0.25), uvScale: 0.5 }) }
  }
  const leaves = (b: Builder, frac: number, size: number, layer: number, cap = 1e9) => { let k = 0
    const list = cards.filter(c => c.rank <= frac); const st = Math.max(1, list.length / cap)
    for (let i = 0; i < list.length; i += st, k++) { const c = list[Math.floor(i)], o = { n: c.n, c: c.c, ao: c.ao, sway: sway(c.p[1]), flutter: 0.022, layer, mode: kind === 'cherry' ? MODE.petal : MODE.leaf }
      if (c.strand) b.card(c.p, c.s * (size > 1 ? 0.8 : 1), c.strand, 0, { ...o, layer: L.willow, flutter: 0.11 }, true); else b.card(c.p, c.s * size * (kind === 'pine' ? 1.15 : 1), c.s * size * (kind === 'pine' ? 1.02 : 1), c.roll, o) } }
  /** Far conifers: one wide drooping bough per storey, alternately offset, so the outline stays ragged and pointed. */
  const skirts = (b: Builder) => { for (let i = 0; i < 17; i++) { const t = 0.24 + 0.76 * (i + (r() - 0.5) * 0.9 * (i < 15 ? 1 : 0)) / 16.4, y = t * s.h, w = (s.w * Math.pow(1 - t, 0.8) + 0.24) * 2.5 * (0.55 + 0.6 * r()), a = i * 2.4, o = s.w * (1 - t) * 0.48
    for (const k of i < 8 ? [0, 1] : [0]) b.card([Math.cos(a + k * 3) * o, y - k * 0.35, Math.sin(a + k * 3) * o], w * (k ? 0.72 : 1), Math.max(1, w * (0.52 + 0.3 * r())), (r() - 0.5) * 0.5, { n: norm([Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3]), c: mix3(s.shade, s.lit, 0.15 + t * 0.6 + k * 0.15), ao: 0.55 + 0.45 * t, sway: sway(y), flutter: 0.01, layer: L.pinePuff, mode: MODE.leaf }) } }
  /** Moss tufts and ivy: small cards that give the trunk a soft, broken edge. */
  const fuzz = (b: Builder, n: number, ivy: boolean) => { for (let k = 0; k < n; k++) { const y = ivy ? r() * s.h * 0.42 : Math.pow(r(), 1.7) * s.h * 0.2, a = ivy ? variant * 2 + y * 0.7 + (r() - 0.5) * 1.5 : r() * 6.283, seg = nodes[Math.min(nodes.length - 1, Math.max(1, Math.round(y / (s.h * 0.035 + 0.06)) + 1))], rad = s.trunk * (1 + Math.exp(-y / (s.trunk * 1.25)) * 0.72) * 0.99, d: V = [Math.cos(a), 0.25, Math.sin(a)], z = ivy ? 0.34 + r() * 0.3 : 0.2 + r() * 0.24
    b.card([seg.p[0] + d[0] * rad, y, seg.p[2] + d[2] * rad], z, z * (ivy ? 1 : 0.7), ivy ? r() * 6.28 : (r() - 0.5), { n: norm(d), c: ivy ? mix3(hex('#2f6a3c'), hex('#86b04c'), r() * r()) : mix3(hex('#4f7a2a'), hex('#a9b848'), r()), ao: 0.75, layer: ivy ? L.ivy : L.puff, mode: MODE.leaf, sway: sway(y), flutter: 0.004 }) } }
  const A = new Builder(), B = new Builder(), C = new Builder(), D = new Builder()
  if (fine) { wood(A, 0.06, q => q > 0.5 ? 15 : q > 0.2 ? 11 : q > 0.09 ? 6 : 3, 1, true); leaves(A, 1, 1, s.layer); fuzz(A, Math.round(s.moss * 90), false); if ((kind === 'oak' || kind === 'beech' || kind === 'elder') && variant === 1) fuzz(A, 110, true) }
  wood(B, 0.085, q => q > 0.3 ? 8 : q > 0.15 ? 5 : 3, 3, false); leaves(B, kind === 'elder' || kind === 'pine' ? 0.34 : 0.27, kind === 'elder' || kind === 'pine' ? 1.42 : 1.72, s.layer)
  wood(C, s.trunk * 0.5, () => 4, 6, false); if (kind === 'pine') skirts(C); else leaves(C, 0.5, kind === 'elder' ? 1.5 : 1.78, s.far, 104)
  wood(D, 0.14, () => 4, 4, false); leaves(D, 0.2, 1.25, s.layer, 64)
  const lods = [A.build(), B.build(), C.build()]; return { lods, shadow: D.build(), tris: [A, B, C, D].map(b => b.i.length / 3) }
}
