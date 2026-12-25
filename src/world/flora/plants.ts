import type * as THREE from 'three'
import { noise, rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V, type VertexOpt } from './geo.ts'
import { L } from './texture.ts'
export interface Plant { lods: { geo: THREE.BufferGeometry; near: number; far: number }[]; radius: number; bend: number; shadow?: { geo: THREE.BufferGeometry; far: number } }
const G1 = hex('#9fc24a'), G0 = hex('#3f7d3c'), STEM = hex('#7fa548'), W: V = [1, 1, 1]
/** Arching ribbon with a folded midrib: fern fronds, strap leaves, reeds. */
function ribbon(b: Builder, root: V, yaw: number, len: number, width: number, rise: number, droop: number, seg: number, o: VertexOpt & { c0: V; c1: V }, prof: (t: number) => number, fold = 0.25, tex = false) {
  const cx = Math.cos(yaw), cz = Math.sin(yaw), sx = -cz, sz = cx; let prev = -1
  for (let i = 0; i <= seg; i++) { const t = i / seg, out = len * (t * Math.cos(rise) + droop * 0.25 * t * t), y = len * (t * Math.sin(rise) - droop * t * t * 0.72), w = width * prof(t) / 2, c = mix3(o.c0, o.c1, t), first = b.count
    const tan = norm([cx * (Math.cos(rise) + droop * 0.5 * t), Math.sin(rise) - droop * 1.44 * t, cz * (Math.cos(rise) + droop * 0.5 * t)]), n: V = norm([-cx * tan[1], Math.hypot(tan[0], tan[2]) + 0.35, -cz * tan[1]])
    for (const m of [-1, 0, 1]) b.v([root[0] + cx * out + sx * w * m, root[1] + y + (m ? w * fold : 0), root[2] + cz * out + sz * w * m], { ...o, n: norm([n[0] - sx * m * fold * 1.3, n[1], n[2] - sz * m * fold * 1.3]), c, ao: 0.42 + 0.58 * Math.min(1, t * 1.7), uv: tex ? [0.5 + m * 0.5, t * 0.985] : [0.5, 0.5], sway: t * t * len * 0.55, flutter: 0.012 * t })
    if (prev >= 0) for (const k of [0, 1]) b.quad(prev + k, prev + k + 1, first + k + 1, first + k)
    prev = first }
}
/** Upright card that turns to the camera but keeps its foot planted. */
function upcard(b: Builder, p: V, w: number, h: number, layer: number, o: VertexOpt = {}, lx = 0, lz = 0) {
  const f = (y: number, x: number) => b.v([p[0] + y * lx, p[1] + y * h, p[2] + y * lz], { n: norm([x * 0.35, 1, 0.1]), ...o, layer, uv: [x * 0.5 + 0.5, y], corner: [x * w / 2, 0, 2], sway: y * h * 0.6, ao: 0.5 + 0.5 * y })
  b.quad(f(0, -1), f(0, 1), f(1, 1), f(1, -1))
}
function stem(b: Builder, p: V, top: V, w: number, c = STEM, sides = 3) { const mid: V = [(p[0] + top[0]) / 2 + (top[2] - p[2]) * 0.25, (p[1] + top[1]) / 2, (p[2] + top[2]) / 2 - (top[0] - p[0]) * 0.25]
  b.tube([p, mid, top], [w * 1.2, w, w * 0.8], sides, { c, mode: MODE.plain, layer: L.solid }, { sway: q => (q[1] / Math.max(0.1, top[1])) ** 1.6 * top[1] * 0.6 }) }
/** Flat flower face, slightly cupped, tipped toward `n`. */
function face(b: Builder, c: V, n: V, rad: number, layer: number, sway: number, spin: number, cup = 0.16) {
  const u = norm([n[1], -n[0], 0.001]), v: V = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], o = { layer, mode: MODE.petal, sway, flutter: 0.006 }, mid = b.v(c, { ...o, n, uv: [0.5, 0.5] }), ids: number[] = []
  for (let k = 0; k < 8; k++) { const a = spin + k / 8 * 6.283, x = Math.cos(a), y = Math.sin(a), q = 1.08; ids.push(b.v([c[0] + (u[0] * x + v[0] * y) * rad * q + n[0] * rad * cup, c[1] + (u[1] * x + v[1] * y) * rad * q + n[1] * rad * cup, c[2] + (u[2] * x + v[2] * y) * rad * q + n[2] * rad * cup], { ...o, n: norm([n[0] - (u[0] * x + v[0] * y) * 0.3, n[1] - (u[1] * x + v[1] * y) * 0.3 + 0.2, n[2] - (u[2] * x + v[2] * y) * 0.3]), uv: [0.5 + x * 0.499, 0.5 + y * 0.499] })) }
  for (let k = 0; k < 8; k++) b.tri(mid, ids[k], ids[(k + 1) % 8])
}
const lods = (a: Builder, b: Builder, m: number, f: number) => [{ geo: a.build(), near: 0, far: m }, { geo: b.build(), near: m, far: f }]
const fernProf = () => 1, blade = (t: number) => Math.pow(Math.sin(Math.min(1, t * 0.9 + 0.1) * Math.PI), 0.8) + 0.03
function fern(v: number): Plant {
  const r = rng(60 + v), A = new Builder(), B = new Builder(), n = [11, 9, 7, 14][v], flat = [0, 0.12, -0.3, 0.1][v]
  for (let k = 0; k < n; k++) { const inner = k > n - 4, a = k * 2.399 + r() * 0.4, len = (inner ? 0.78 : 1.02) * (0.8 + 0.4 * r()), rise = inner ? 1.15 + r() * 0.2 : 0.62 + flat + r() * 0.35, o = { layer: L.fern, mode: MODE.leaf, c0: G0, c1: mix3(G1, G0, r() * 0.35) }
    ribbon(A, [Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05], a, len, 0.4 * len, rise, 0.62, 6, o, fernProf, 0.22, true); if (k % 3 !== 1) ribbon(B, [0, 0.02, 0], a, len * 1.04, 0.5 * len, rise, 0.62, 2, o, fernProf, 0.1, true) }
  return { lods: lods(A, B, 10.5, 70), radius: 1, bend: 1 }
}
function bush(v: number, layer: number, lit: string, shade: string, berries = false): Plant {
  const r = rng(80 + v + layer), A = new Builder(), B = new Builder(), C = new Builder(), nP = 4 + v
  const add = (b: Builder, n: number, s: number, lay: number) => { const q = rng(5 + v); for (let p = 0; p < nP; p++) { const a = p * 2.4 + v, d = p ? 0.42 : 0, R = p ? 0.46 : 0.62, c: V = [Math.cos(a) * d, R * 0.72 + (p ? 0 : 0.18), Math.sin(a) * d]
    for (let k = 0; k < n; k++) { const u = q() * 1.35 - 0.35, t = q() * 6.283, z = Math.sqrt(1 - u * u), e: V = [z * Math.cos(t), u, z * Math.sin(t)], P: V = [c[0] + e[0] * R * 0.8, c[1] + e[1] * R * 0.75, c[2] + e[2] * R * 0.8]
      b.card(P, s * (0.8 + 0.4 * q()), s * (0.8 + 0.4 * q()), berries ? (q() - 0.5) : q() * 6.28, { n: norm([e[0] + P[0] * 0.4, e[1] + 0.5, e[2] + P[2] * 0.4]), c: mix3(hex(shade), hex(lit), Math.min(1, Math.max(0, P[1] * 0.75 + q() * 0.35 - 0.05))), ao: Math.min(1, 0.35 + P[1] * 0.8), layer: lay, mode: MODE.leaf, sway: P[1] * 0.18, flutter: 0.012 }) } } }
  for (let k = 0; k < 5; k++) { const a = r() * 6.28; stem(A, [0, -0.05, 0], [Math.cos(a) * 0.4, 0.6, Math.sin(a) * 0.4], 0.018, hex('#6b5641'), 4) }
  add(A, berries ? 18 : 34, berries ? 0.5 : 0.36, layer); add(B, 6, 0.85, layer); add(C, 3, 1.05, layer)
  return { lods: lods(A, B, 17, 230), radius: 1.1, bend: 0.5, shadow: { geo: C.build(), far: 34 } }
}
/** Broad glossy strap leaves, as beside the stream in a storybook. */
function straps(v: number, flower: string | null): Plant { const r = rng(120 + v), A = new Builder(), B = new Builder()
  for (let k = 0; k < 9; k++) { const a = k * 2.399, len = 0.5 + r() * 0.35, o = { layer: L.solid, mode: MODE.leaf, c0: hex('#4f8a3c'), c1: mix3(hex('#b4cf5c'), hex('#7fb04a'), r()) }; ribbon(A, [Math.cos(a) * 0.04, -0.02, Math.sin(a) * 0.04], a, len, 0.11, 0.85 + r() * 0.35, 0.75, 6, o, blade, 0.35); if (k % 2 === 0) ribbon(B, [0, 0, 0], a, len, 0.15, 1, 0.75, 2, o, blade, 0.2) }
  if (flower) for (let k = 0; k < 3; k++) { const a = r() * 6.28, h = 0.62 + r() * 0.25, t: V = [Math.cos(a) * 0.16, h, Math.sin(a) * 0.16]; for (const b of [A, B]) stem(b, [0, 0, 0], t, 0.008)
    for (let j = 0; j < 6; j++) { const q = a + j / 6 * 6.283, o = { layer: L.solid, mode: MODE.petal, c0: hex(flower), c1: mix3(hex(flower), W, 0.35) }; ribbon(A, t, q, 0.15, 0.075, j % 2 ? 0.7 : 0.25, 0.9, 3, o, blade, 0.3); if (j % 2) ribbon(B, t, q, 0.17, 0.12, 0.5, 0.9, 1, o, () => 1, 0) } }
  return { lods: lods(A, B, 20, 70), radius: 0.8, bend: 1 } }
function reeds(v: number): Plant { const r = rng(140 + v), A = new Builder(), B = new Builder()
  for (let k = 0; k < 16; k++) { const a = r() * 6.28, d = r() * 0.62, len = 0.7 + r() * 1.5, o = { layer: L.solid, mode: MODE.leaf, c0: hex('#4c8048'), c1: hex(r() < 0.25 ? '#d2c878' : '#a3c35a') }, p: V = [Math.cos(a) * d, -0.25, Math.sin(a) * d]; ribbon(A, p, a, len, 0.042, 1.12 + r() * 0.36, 0.25 + r() * 0.6, 5, o, blade, 0.3); if (k % 2) ribbon(B, p, a, len, 0.085, 1.36, 0.4, 2, o, blade, 0) }
  for (let k = 0; k < 4; k++) { const a = r() * 6.28, d = r() * 0.42, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.05 + r() * 1.0; for (const b of [A, B]) { stem(b, [x, -0.2, z], [x * 1.3, h, z * 1.3], 0.011); const s = h * 0.6
    b.tube([[x * 1.3, h - 0.05, z * 1.3], [x * 1.31, h, z * 1.31], [x * 1.32, h + 0.17, z * 1.32], [x * 1.33, h + 0.21, z * 1.33]], [0.008, 0.032, 0.03, 0.006], b === A ? 7 : 4, { c: hex('#7a4c2e'), mode: MODE.plain, layer: L.solid, sway: s }) } }
  return { lods: lods(A, B, 26, 120), radius: 1.2, bend: 0.8 } }
function lily(v: number): Plant { const r = rng(160 + v), A = new Builder(), B = new Builder()
  for (let k = 0; k < 6; k++) { const a = k * 2.4 + v, d = 0.2 + 0.24 * k * 0.8, R = 0.2 + r() * 0.17, c: V = [Math.cos(a) * d, 0.022 + k * 0.004, Math.sin(a) * d], sp = r() * 6.28, col = mix3(hex('#6fa257'), hex('#a5c267'), r())
    for (const b of [A, B]) { const id = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, y]) => b.v([c[0] + (x * Math.cos(sp) - y * Math.sin(sp)) * R, c[1], c[2] + (x * Math.sin(sp) + y * Math.cos(sp)) * R], { layer: L.pad, mode: MODE.leaf, uv: [x * 0.5 + 0.5, y * 0.5 + 0.5], c: col, flutter: 0.004 })); b.quad(id[0], id[1], id[2], id[3]) } }
  if (v < 2) for (const [n, l, e, c] of [[9, 0.15, 0.35, '#f7d3e0'], [7, 0.13, 0.85, '#fdeaf0'], [5, 0.09, 1.25, '#fff6ec']] as [number, number, number, string][]) for (let k = 0; k < n; k++) { const o = { layer: L.solid, mode: MODE.petal, c0: hex('#e89ab8'), c1: hex(c) }, q = k / n * 6.283 + e; ribbon(A, [0.3, 0.03, 0.1], q, l, 0.065, e, 0.1, 3, o, blade, 0.5); if (k % 2) ribbon(B, [0.3, 0.03, 0.1], q, l * 1.1, 0.12, e, 0.1, 1, o, () => 1, 0) }
  return { lods: lods(A, B, 26, 110), radius: 1, bend: 0 } }
function sapling(v: number): Plant { const r = rng(180 + v), A = new Builder(), B = new Builder(), h = 1.7
  for (const b of [A, B]) b.tube([[0, -0.05, 0], [0.04, h * 0.5, 0.03], [0, h, 0.06]], [0.035, 0.024, 0.008], 5, { c: hex('#8a7560'), mode: MODE.bark, layer: L.barkBeech, ao: 0.9 }, { sway: p => p[1] * 0.25 })
  for (let k = 0; k < 9; k++) { const t = 0.36 + 0.06 * k, a = k * 2.4, l = 0.5 * Math.sin((t - 0.2) * 3); stem(A, [0.02, h * t - 0.12, 0.03], [Math.cos(a) * l, h * t + 0.12, Math.sin(a) * l], 0.008, hex('#8a7560')) }
  for (let k = 0; k < 54; k++) { const t = 0.38 + 0.66 * k / 54, a = k * 2.4, d = (0.2 + 0.62 * Math.sin((t - 0.3) * 3.4)) * (0.55 + 0.6 * r()), p: V = [Math.cos(a) * d, h * t + r() * 0.1, Math.sin(a) * d], o = { n: norm([p[0], 0.8, p[2]]), c: mix3(hex('#417f43'), hex('#86b34c'), t * 0.7 + r() * 0.3 - 0.1), ao: 0.6 + 0.4 * t, layer: v ? L.birch : L.beech, mode: MODE.leaf, sway: p[1] * 0.25, flutter: 0.02 }; const z = 0.24 + r() * 0.14; A.card(p, z, z, r() * 6.28, o); if (k % 5 === 0) B.card(p, 0.72, 0.72, r() * 6.28, o) }
  return { lods: lods(A, B, 26, 110), radius: 1.1, bend: 0.6 } }
/** Flat scatter of fallen leaves or petals. */
function litter(cols: string[], n: number, size: number): Plant { const r = rng(200 + n), A = new Builder(), B = new Builder()
  for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.2, s = size * (0.7 + 0.6 * r()), sp = r() * 6.28, c = hex(cols[Math.floor(r() * cols.length)]), tx = (r() - 0.5) * 0.7, tz = (r() - 0.5) * 0.7
    const q = (b: Builder, s2: number) => { const id = ([[-0.6, 0], [0.6, 0], [0.6, 1.3], [-0.6, 1.3]] as const).map(([x, y]) => { const X = (x * Math.cos(sp) - y * Math.sin(sp)) * s2, Z = (x * Math.sin(sp) + y * Math.cos(sp)) * s2; return b.v([Math.cos(a) * d + X, 0.035 + Math.abs(X * tx + Z * tz) + 0.01 * r(), Math.sin(a) * d + Z], { layer: L.petals, mode: MODE.petal, n: norm([tx, 1, tz]), c, uv: [x / 1.2 + 0.5, y / 1.3] }) }); b.quad(id[0], id[1], id[2], id[3]) }
    q(A, s); if (k % 3 === 0) q(B, s * 1.7) }
  return { lods: lods(A, B, 12, 42), radius: 1.3, bend: 0 } }
function clover(): Plant { const r = rng(220), A = new Builder(), B = new Builder()
  for (let k = 0; k < 6; k++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6, s = 0.24, y = 0.07 + r() * 0.07, sp = r() * 6.28; for (const b of k % 2 ? [A] : [A, B]) { const id = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]) => b.v([x + (a * Math.cos(sp) - c * Math.sin(sp)) * s, y + 0.03 * a, z + (a * Math.sin(sp) + c * Math.cos(sp)) * s], { layer: L.clover, mode: MODE.leaf, uv: [a / 2 + 0.5, c / 2 + 0.5], c: mix3(hex('#5fa04a'), hex('#8fc05a'), r()), sway: 0.05, ao: 0.85 })); b.quad(id[0], id[1], id[2], id[3]) } }
  for (let k = 0; k < 4; k++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.7, h = 0.16 + r() * 0.09; A.card([x, h, z], 0.085, 0.085, 0, { c: hex('#f7eef0'), layer: L.cherryPuff, mode: MODE.petal, sway: 0.08 }) }
  return { lods: lods(A, B, 13, 34), radius: 0.7, bend: 1 } }
function seedgrass(tint: string): Plant { const r = rng(240), A = new Builder(), B = new Builder(); for (let k = 0; k < 5; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.4, p: V = [Math.cos(a) * d, -0.03, Math.sin(a) * d], h = 0.75 + r() * 0.4; upcard(A, p, h * 0.55, h, L.seedhead, { c: hex(tint), mode: MODE.petal }); if (k % 2) upcard(B, p, h * 1.0, h, L.seedhead, { c: hex(tint), mode: MODE.petal }) } return { lods: lods(A, B, 22, 80), radius: 0.9, bend: 1 } }
/** Daisy-type flowers: several heads per plant at uneven heights. */
function faces(layer: number, heads: number, h0: number, h1: number, rad: number, leaves = true): Plant { const r = rng(260 + layer), A = new Builder(), B = new Builder()
  for (let k = 0; k < heads; k++) { const a = k * 2.399 + r(), d = 0.05 + r() * 0.24, h = h0 + (h1 - h0) * r(), top: V = [Math.cos(a) * d * 1.5, h, Math.sin(a) * d * 1.5], n = norm([Math.cos(a) * 0.85 + 0.15, 0.45 + r() * 0.6, Math.sin(a) * 0.85 + 0.25]), R = rad * (0.75 + 0.45 * r()); stem(A, [Math.cos(a) * d * 0.5, -0.03, Math.sin(a) * d * 0.5], top, 0.007); face(A, top, n, R, layer, h * 0.6, r() * 6)
    B.card(top, R * 2.3, R * 1.7, 0, { n: [0, 1, 0], layer, mode: MODE.petal, sway: h * 0.6 }) }
  if (leaves) for (let k = 0; k < 5; k++) ribbon(A, [0, -0.01, 0], k * 1.3 + r(), 0.2 + r() * 0.12, 0.06, 0.8, 0.7, 3, { layer: L.solid, mode: MODE.leaf, c0: G0, c1: G1 }, blade)
  return { lods: lods(A, B, 19, 95), radius: 0.8, bend: 1 } }
function poppy(): Plant { const r = rng(300), A = new Builder(), B = new Builder()
  for (let k = 0; k < 4; k++) { const a = k * 2.4 + r(), d = 0.06 + r() * 0.2, h = 0.42 + r() * 0.34, t: V = [Math.cos(a) * d * 1.5, h, Math.sin(a) * d * 1.5], R = 0.085 + r() * 0.03, sw = h * 0.6; stem(A, [Math.cos(a) * d * 0.5, -0.03, Math.sin(a) * d * 0.5], t, 0.006, hex('#8aa35a'))
    // Six crumpled petals in two whorls, the whole cup nodding to one side.
    const nod: V = norm([Math.cos(a + 1) * 0.8, 0.85, Math.sin(a + 1) * 0.8]), U = norm([nod[1], -nod[0], 0.001]), VV: V = [nod[1] * U[2] - nod[2] * U[1], nod[2] * U[0] - nod[0] * U[2], nod[0] * U[1] - nod[1] * U[0]], open = 0.75 + r() * 0.45
    for (let j = 0; j < 6; j++) { const q = a + j / 6 * 6.283 + (j % 2) * 0.12, inner = j % 2, c = mix3(hex('#dd3322'), hex('#ff7040'), r() * 0.5 + inner * 0.25), rows = 4; let pr = -1
      for (let u = 0; u <= rows; u++) { const f = A.count, e = u / rows, w = 0.86 * Math.sin(Math.min(1, e * 0.75 + 0.2) * Math.PI) ** 0.7, rr = R * (inner ? 0.86 : 1.08) * Math.sin(e * 1.45) * (0.55 + 0.45 * open), hh = R * 1.15 * (1 - Math.cos(e * 1.5)) * (1.25 - open * 0.75)
        for (const m of [-1, -0.35, 0.35, 1]) { const an = q + m * w, ruf = u === rows ? (r() - 0.5) * R * 0.17 : 0, X = Math.cos(an) * rr, Y = Math.sin(an) * rr, Z = hh + ruf - Math.abs(m) * R * 0.06; A.v([t[0] + U[0] * X + VV[0] * Y + nod[0] * Z, t[1] + U[1] * X + VV[1] * Y + nod[1] * Z, t[2] + U[2] * X + VV[2] * Y + nod[2] * Z], { layer: L.solid, mode: MODE.petal, c: u === 0 ? hex('#451423') : mix3(c, hex('#ff8a55'), e * e * 0.3), n: norm([nod[0] * 0.8 + Math.cos(an) * 0.5, 0.8, nod[2] * 0.8 + Math.sin(an) * 0.5]), sway: sw, flutter: 0.007, ao: 0.65 + 0.35 * e }) }
        if (pr >= 0) for (const k2 of [0, 1, 2]) A.quad(pr + k2, pr + k2 + 1, f + k2 + 1, f + k2); pr = f } }
    A.card([t[0], t[1] + 0.02, t[2]], 0.045, 0.045, 0, { c: hex('#2a1a24'), layer: L.puff, mode: MODE.plain, sway: sw })
  }
  for (let k = 0; k < 3; k++) upcard(B, [Math.cos(k * 2.1) * 0.13, -0.02, Math.sin(k * 2.1) * 0.13], 0.62, 0.78 - k * 0.09, L.poppy, { mode: MODE.petal })
  for (let k = 0; k < 6; k++) ribbon(A, [0, -0.01, 0], k * 1.1, 0.24, 0.07, 0.9, 0.7, 3, { layer: L.solid, mode: MODE.leaf, c0: G0, c1: hex('#9ab865') }, blade)
  return { lods: lods(A, B, 15, 110), radius: 0.8, bend: 1 } }
function lupin(): Plant { const r = rng(320), A = new Builder(), B = new Builder()
  for (let s = 0; s < 4; s++) { const a = s * 2.3, d = s ? 0.2 : 0, h = 0.95 + r() * 0.35 - (s ? 0.22 : 0), x = Math.cos(a) * d, z = Math.sin(a) * d, base: V = [x, h * 0.42, z]; stem(A, [x * 0.5, -0.03, z * 0.5], [x, h, z], 0.011)
    for (let k = 0; k < 44; k++) { const t = k / 44, y = base[1] + t * h * 0.6, q = k * 2.399, rr = 0.074 * (1 - t * 0.72), c = mix3(mix3(hex('#5a4cc4'), hex('#8d72e4'), r()), hex('#e8d4fb'), t > 0.62 ? 0.15 : r() < 0.3 ? 0.6 : 0.05), n = norm([Math.cos(q), 0.55, Math.sin(q)]), sz = 0.058 * (1.1 - t * 0.6)
      const P = (u: number, v: number, o: number): V => [x + Math.cos(q) * (rr + o) - Math.sin(q) * u, y + v, z + Math.sin(q) * (rr + o) + Math.cos(q) * u], o = { layer: L.solid, mode: MODE.petal, n, sway: y * 0.6, c, ao: 0.75 + 0.25 * t }
      const m0 = A.v(P(0, -sz * 0.7, 0), { ...o, c: mix3(c, hex('#3a2c90'), 0.4) }), l = A.v(P(-sz * 0.62, sz * 0.1, 0.004), o), rt = A.v(P(sz * 0.62, sz * 0.1, 0.004), o), tp = A.v(P(0, sz * 0.8, 0.024), { ...o, c: mix3(c, W, 0.3) }); A.tri(m0, rt, tp); A.tri(m0, tp, l) }
    upcard(B, [x, h * 0.36, z], 0.24, h * 0.7, L.lupin, { mode: MODE.petal }) }
  for (let k = 0; k < 7; k++) { const a = k * 0.9, h = 0.24 + r() * 0.24, c: V = [Math.cos(a) * 0.24, h, Math.sin(a) * 0.24]; stem(A, [0, 0, 0], c, 0.005); for (let j = 0; j < 7; j++) ribbon(A, c, j * 0.9, 0.13, 0.04, 0.3, 0.6, 2, { layer: L.solid, mode: MODE.leaf, c0: G0, c1: hex('#8fbb58') }, blade); B.card(c, 0.28, 0.2, a, { c: G0, layer: L.birch, mode: MODE.leaf, n: [0, 1, 0], sway: h * 0.6 }) }
  return { lods: lods(A, B, 17, 110), radius: 1, bend: 1 } }
function foxglove(): Plant { const r = rng(340), A = new Builder(), B = new Builder()
  for (let s = 0; s < 2; s++) { const x = s * 0.2, z = s * 0.1, h = 1.35 - s * 0.35; stem(A, [x, -0.03, z], [x, h, z], 0.014)
    for (let k = 0; k < 24; k++) { const t = k / 24, y = h * (0.36 + 0.62 * t), q = k * 2.399 * 0.55 + s, l = 0.115 * (1.08 - t * 0.78), R = l * 0.36, c = mix3(hex('#c55a9c'), hex('#eeb0d2'), t * 0.55 + r() * 0.2), dir: V = norm([Math.cos(q), -0.62 + t * 0.5, Math.sin(q)])
      const p0: V = [x, y, z], at = (u: number): V => [p0[0] + dir[0] * l * u, p0[1] + dir[1] * l * u, p0[2] + dir[2] * l * u]
      A.tube([at(0.05), at(0.45), at(0.9), at(1.05)], [R * 0.35, R * 0.8, R * 0.85, R * 1.25], 6, { c, layer: L.solid, mode: MODE.petal, sway: y * 0.6, ao: 1 }, { tint: p => mix3(c, hex('#ffe9f4'), Math.min(1, Math.hypot(p[0] - x, p[2] - z) / l * 0.35)) }) }
    upcard(B, [x, h * 0.3, z], 0.36, h * 0.74, L.foxglove, { mode: MODE.petal }); stem(B, [x, -0.03, z], [x, h * 0.4, z], 0.014) }
  for (let k = 0; k < 8; k++) { const o = { layer: L.solid, mode: MODE.leaf, c0: G0, c1: hex('#93b965') }; ribbon(A, [0, 0, 0], k * 0.8, 0.42, 0.14, 0.7, 0.8, 5, o, blade, 0.4); if (k % 2) ribbon(B, [0, 0, 0], k * 0.8, 0.42, 0.18, 0.7, 0.8, 2, o, blade, 0.1) }
  return { lods: lods(A, B, 17, 95), radius: 1.1, bend: 1 } }
function tuft(layer: number, n: number, w: number, h: number, spread: number, leafy: boolean): Plant { const r = rng(360 + layer), A = new Builder(), B = new Builder()
  for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), d = Math.sqrt((k + 0.4) / n) * spread, p: V = [Math.cos(a) * d, -0.02, Math.sin(a) * d], s = 0.62 + 0.6 * r(), c = mix3(W, hex(layer === L.lavender ? '#b9a0f0' : '#a8b4ff'), r() * 0.5), lx = Math.cos(a) * d * 0.5, lz = Math.sin(a) * d * 0.5
    if (!leafy) upcard(A, p, w * s, h * s, layer, { mode: MODE.petal, c }, lx, lz); if (k % 2 === 0 || leafy) upcard(B, p, w * 1.4 * s, h * s, layer, { mode: MODE.petal, c }, lx, lz) }
  // Bluebells up close: real arching stems with nodding bells on one side.
  if (leafy) { for (let q = 0; q < 4; q++) { const a = q * 1.7 + r(), dx = Math.cos(a), dz = Math.sin(a), H = h * (0.7 + 0.5 * r()), x0 = dx * 0.07, z0 = dz * 0.07, P = (t: number): V => [x0 + dx * H * 0.42 * t ** 3, H * (t < 0.82 ? t * 1.16 : 0.95 - (t - 0.82) * 0.55), z0 + dz * H * 0.42 * t ** 3]
      A.tube([0, 0.4, 0.75, 0.9, 1].map(P), [0.007, 0.006, 0.005, 0.004, 0.003], 3, { c: hex('#7d8f62'), mode: MODE.plain, layer: L.solid }, { sway: v => v[1] * 0.6 })
      for (let i = 0; i < 6; i++) { const b = P(0.58 + i * 0.08), z = 0.034 * (1.15 - i * 0.07), c = mix3(hex('#4f5fce'), hex('#9a8df0'), r() * 0.7), sd = i % 2 ? 1 : -1, bx = b[0] - dz * sd * 0.018 + dx * 0.012, bz = b[2] + dx * sd * 0.018 + dz * 0.012; A.tube([[bx, b[1], bz], [bx, b[1] - z * 0.55, bz], [bx, b[1] - z * 1.55, bz], [bx, b[1] - z * 1.75, bz]], [z * 0.2, z * 0.5, z * 0.52, z * 0.86], 4, { c, mode: MODE.petal, layer: L.solid, sway: b[1] * 0.6 }, { tint: v => mix3(c, hex('#a9a6f6'), Math.min(1, Math.max(0, (b[1] - v[1]) / z * 0.3))) }) } }
    for (let k = 0; k < 8; k++) ribbon(A, [Math.cos(k) * 0.08, -0.01, Math.sin(k) * 0.08], k * 0.8, 0.32, 0.026, 0.9, 0.8, 3, { layer: L.solid, mode: MODE.leaf, c0: G0, c1: hex('#7fb257') }, blade) }
  return { lods: lods(A, B, leafy ? 7 : 19, 100), radius: 0.9, bend: 1 } }
/** Plantain and dock: low broad leaves that break up the lawn. */
function rosette(v: number): Plant { const r = rng(380 + v), A = new Builder(), B = new Builder(); for (let k = 0; k < 8; k++) { const a = k * 2.399, o = { layer: L.solid, mode: MODE.leaf, c0: hex('#4a7f3a'), c1: mix3(hex('#8fb84e'), hex('#5f9a4c'), r()) }, len = 0.16 + r() * 0.16; ribbon(A, [0, 0, 0], a, len, 0.075 + v * 0.05, 0.45 + r() * 0.5, 0.6, 3, o, blade, 0.35); if (k % 2) ribbon(B, [0, 0, 0], a, len * 1.1, 0.13 + v * 0.05, 0.6, 0.6, 1, o, () => 1, 0) }
  if (v) for (const b of [A, B]) for (let k = 0; k < 3; k++) { const a = k * 2, h = 0.4 + r() * 0.2; stem(b, [0, 0, 0], [Math.cos(a) * 0.08, h, Math.sin(a) * 0.08], 0.005, hex('#9a7a55')); b.tube([[Math.cos(a) * 0.08, h, Math.sin(a) * 0.08], [Math.cos(a) * 0.09, h + 0.05, Math.sin(a) * 0.09], [Math.cos(a) * 0.1, h + 0.1, Math.sin(a) * 0.1]], [0.005, 0.014, 0.004], 4, { c: hex('#a8764e'), mode: MODE.plain, layer: L.solid, sway: h * 0.6 }) }
  return { lods: lods(A, B, 13, 38), radius: 0.5, bend: 1 } }
function mushrooms(cap: string, under: string, spots: boolean, R: number, glow = false): Plant { const r = rng(400 + cap.charCodeAt(1)), A = new Builder(), B = new Builder()
  for (let k = 0; k < 6; k++) { const a = k * 2.4, d = k ? 0.1 + r() * 0.2 : 0, s = (k ? 0.45 + r() * 0.5 : 1) * R, x = Math.cos(a) * d, z = Math.sin(a) * d, h = s * 1.7, tx = x * 0.25, tz = z * 0.25
    for (const [b, q] of [[A, 12], [B, 6]] as [Builder, number][]) { if (b === B && k > 3) continue; const pl = { mode: MODE.plain, layer: L.solid }
      b.tube([[x, -0.03, z], [x + tx * 0.5, h * 0.5, z + tz * 0.5], [x + tx, h, z + tz]], [s * 0.24, s * 0.17, s * 0.18], Math.max(5, q - 4), { ...pl, c: hex('#efe3cc') }); const cx = x + tx, cz = z + tz, prof: [number, number][] = [[0.17, -0.02], [0.92, -0.06], [1, 0.04], [0.86, 0.3], [0.55, 0.52], [0.24, 0.62], [0.001, 0.64]]; let pr = -1
      prof.forEach(([rr, y], j) => { const f = b.count; for (let e = 0; e <= q; e++) { const an = e / q * 6.283, w = 1 + 0.05 * Math.sin(an * 3 + k), n: V = j < 2 ? [Math.cos(an) * 0.3, -0.8, Math.sin(an) * 0.3] : norm([Math.cos(an) * rr, 0.25 + y * 1.4, Math.sin(an) * rr]); b.v([cx + Math.cos(an) * rr * s * w, h + y * s, cz + Math.sin(an) * rr * s * w], { ...pl, mode: glow ? MODE.glow : MODE.petal, n, c: j < 2 ? hex(under) : mix3(hex(cap), mix3(hex(cap), W, 0.28), y * 1.3), ao: j < 2 ? 0.6 : 1 }) } if (pr >= 0) for (let e = 0; e < q; e++) b.quad(pr + e, pr + e + 1, f + e + 1, f + e); pr = f })
      if (spots && b === A) for (let e = 0; e < 11; e++) { const an = e * 2.4, rr = Math.sqrt((e + 0.6) / 11) * 0.84, y = 0.64 * Math.sqrt(1 - rr * rr * 0.92), n = norm([Math.cos(an) * rr, 0.25 + y * 1.4, Math.sin(an) * rr]), id: number[] = [], u = norm([n[1], -n[0], 0.01]), v: V = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; const c0 = A.v([cx + Math.cos(an) * rr * s + n[0] * 0.012, h + y * s + n[1] * 0.012, cz + Math.sin(an) * rr * s + n[2] * 0.012], { ...pl, n, c: hex('#fff8ea') })
        for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, m = s * 0.085 * (0.8 + 0.4 * r()); id.push(A.v([cx + Math.cos(an) * rr * s + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * m, h + y * s + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * m, cz + Math.sin(an) * rr * s + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * m], { ...pl, n, c: hex('#f5e6d0') })) } for (let i = 0; i < 6; i++) A.tri(c0, id[i], id[(i + 1) % 6]) } } }
  return { lods: lods(A, B, 16, 55), radius: 0.6, bend: 0 } }
function log(v: number): Plant { const r = rng(420 + v), len = 5.4 + v * 1.4, R = 0.48, out: Builder[] = []
  for (const [sides, seg] of [[16, 14], [8, 5]] as const) { const b = new Builder(), P: V[] = [], Rr: number[] = []; for (let i = 0; i <= seg; i++) { const t = i / seg; P.push([(t - 0.5) * len, R * 0.72 + 0.1 * Math.sin(t * 5 + v), 0.25 * Math.sin(t * 3 + v)]); Rr.push(R * (1 - t * 0.28) * (1 + 0.1 * noise(t * 9, v))) }
    b.tube(P, Rr, sides, { c: hex('#85705a'), layer: L.barkOak, mode: MODE.bark }, { flare: (a, i) => 1 + 0.09 * Math.sin(a * 3 + i * 0.6) + 0.05 * Math.sin(a * 7), ao: p => 1 - Math.min(0.95, 0.42 + (p[1] - R * 0.7) * 1.1) })
    for (const e of [0, seg]) { const c = P[e], rad = Rr[e], sg = e ? 1 : -1, rim: number[] = [], inn: number[] = [], o = { mode: MODE.plain, layer: L.solid, n: [sg, 0.15, 0] as V }; for (let k = 0; k <= sides; k++) { const a = k / sides * 6.283; for (const [q, l, cc, dx] of [[1, rim, '#c79a63', 0], [0.68, inn, '#6d4a30', -0.12]] as const) l.push(b.v([c[0] + sg * dx, c[1] + Math.sin(a) * rad * q, c[2] + Math.cos(a) * rad * q], { ...o, c: hex(cc) })) } const m = b.v([c[0] - sg * 0.6, c[1], c[2]], { ...o, c: hex('#1d130f'), ao: 0.2 }); for (let k = 0; k < sides; k++) { b.quad(rim[k], rim[k + 1], inn[k + 1], inn[k]); b.tri(inn[k], inn[k + 1], m) } }
    for (let k = 0; k < 3; k++) { const x = (r() - 0.5) * len * 0.7, a = 0.5 + r() * 2; b.tube([[x, R * 0.8, 0], [x + 0.2, R * 0.8 + Math.sin(a) * 0.9, Math.cos(a) * 0.9]], [0.12, 0.05], 5, { c: hex('#85705a'), layer: L.barkOak, mode: MODE.bark, ao: 0.6 }) }
    if (sides > 10) for (let k = 0; k < 16; k++) { const x = (r() - 0.5) * len * 0.95, z = (r() - 0.5) * 0.5; b.card([x, R * 1.42 + r() * 0.08, z], 0.42, 0.34, r() * 6, { layer: L.clover, mode: MODE.leaf, c: mix3(G0, G1, r()), ao: 0.8, sway: 0.03 }) }
    out.push(b) }
  return { lods: lods(out[0], out[1], 30, 130), radius: len / 2, bend: 0, shadow: { geo: out[1].build(), far: 40 } } }
function stump(): Plant { const out: Builder[] = []
  for (const sides of [18, 9]) { const b = new Builder(), fl = (a: number, i: number) => 1 + (i < 2 ? 0.5 - i * 0.28 : 0) * (0.5 + 0.8 * Math.pow(0.5 + 0.5 * Math.cos(a * 5), 2)) + 0.05 * Math.sin(a * 3)
    b.tube([[0, -0.1, 0], [0, 0.15, 0], [0, 0.4, 0], [0.02, 0.68, 0]], [0.44, 0.4, 0.37, 0.36], sides, { c: hex('#8a745c'), layer: L.barkOak, mode: MODE.bark }, { flare: fl, ao: p => 0.32 + p[1] * 0.45 }); const id: number[][] = [[], []]; for (let k = 0; k <= sides; k++) { const a = k / sides * 6.283, w = 1 + 0.05 * Math.sin(a * 3); [[0.365, 0.68, '#b98f5e'], [0.31, 0.71, '#e0bd85']].forEach(([q, y, c], j) => id[j].push(b.v([0.02 + Math.cos(a) * (q as number) * w, y as number, Math.sin(a) * (q as number) * w], { c: hex(c as string), mode: MODE.plain, layer: L.solid }))) }
    const m = b.v([0.02, 0.7, 0], { c: hex('#a8763f'), mode: MODE.plain, layer: L.solid }); for (let k = 0; k < sides; k++) { b.quad(id[0][k], id[0][k + 1], id[1][k + 1], id[1][k]); b.tri(id[1][k], id[1][k + 1], m) } out.push(b) }
  return { lods: lods(out[0], out[1], 28, 100), radius: 0.8, bend: 0, shadow: { geo: out[1].build(), far: 30 } } }
/** Boulder: an icosphere cut by random planes, softened, then roughened. */
export function rock(seed: number, detail: number, flat: number, smoothish: boolean): Builder {
  const r = rng(seed), b = new Builder(), t = (1 + Math.sqrt(5)) / 2, vs: V[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V[]).map(norm)
  let fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  for (let d = 0; d < detail; d++) { const mid = new Map<number, number>(), M = (a: number, c: number) => { const k = Math.min(a, c) * 65536 + Math.max(a, c); let m = mid.get(k); if (m === undefined) { m = vs.length; vs.push(norm([vs[a][0] + vs[c][0], vs[a][1] + vs[c][1], vs[a][2] + vs[c][2]])); mid.set(k, m) } return m }; fs = fs.flatMap(([a, c, e]) => { const x = M(a, c), y = M(c, e), z = M(e, a); return [[a, x, z], [c, y, x], [e, z, y], [x, y, z]] }) }
  const cuts = Array.from({ length: smoothish ? 5 : 11 }, () => ({ n: norm([r() * 2 - 1, r() * 1.7 - 0.6, r() * 2 - 1]), d: (smoothish ? 0.78 : 0.56) + r() * 0.26 }))
  const P = vs.map(v => { let k = 1.05; for (const c of cuts) { const q = v[0] * c.n[0] + v[1] * c.n[1] + v[2] * c.n[2]; if (q > 0.05) { const l = c.d / q; k = -Math.log(Math.exp(-k * 34) + Math.exp(-l * 34)) / 34 } } k *= 1 + (noise(v[0] * 4 + seed, v[1] * 4 + v[2] * 3) - 0.5) * (smoothish ? 0.05 : 0.12); return [v[0] * k, v[1] * k * flat, v[2] * k * 0.86] as V })
  const N = P.map(() => [0, 0, 0]); for (const [a, c, e] of fs) { const u = [P[c][0] - P[a][0], P[c][1] - P[a][1], P[c][2] - P[a][2]], v = [P[e][0] - P[a][0], P[e][1] - P[a][1], P[e][2] - P[a][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, c, e]) for (let k = 0; k < 3; k++) N[i][k] += n[k] }
  P.forEach((p, i) => b.v(p, { n: norm(N[i] as unknown as V), c: hex('#a39d96'), mode: MODE.rock, layer: L.solid, ao: Math.min(1, 0.5 + (p[1] / flat + 0.6) * 0.5) })); for (const f of fs) b.tri(f[0], f[1], f[2]); return b
}
const boulder = (s: number, flat: number, sm = false, far = 250, a = 3): Plant => { const g2 = rock(s, a - 2, flat, sm).build(); return { lods: [{ geo: rock(s, a, flat, sm).build(), near: 0, far: 22 }, { geo: rock(s, a - 1, flat, sm).build(), near: 22, far: 60 }, { geo: g2, near: 60, far }], radius: 1.1, bend: 0, shadow: { geo: g2, far: 45 } } }
function pebbles(): Plant { const r = rng(500), A = new Builder(), B = new Builder(); for (let k = 0; k < 9; k++) { const s = 0.05 + r() * 0.12, a = r() * 6.28, d = Math.sqrt(r()) * 0.75; for (const [b, l] of [[A, 2], [B, 1]] as [Builder, number][]) { if (b === B && k % 2) continue; const q = rock(510 + k, l, 0.6, true), t = 0.75 + r() * 0.5; for (let i = 0; i < q.p.length; i += 3) { q.p[i] = q.p[i] * s + Math.cos(a) * d; q.p[i + 1] = q.p[i + 1] * s + s * 0.25; q.p[i + 2] = q.p[i + 2] * s + Math.sin(a) * d } for (let i = 0; i < q.c.length; i += 4) { q.c[i] *= t; q.c[i + 1] *= t; q.c[i + 2] *= t * 1.04 } b.append(q) } } return { lods: lods(A, B, 12, 45), radius: 0.9, bend: 0 } }
/** Woodland litter lying flat: sticks, cones, needles, husks. Near only, no shadows. */
function floor(kind: 'twigs' | 'cones' | 'needles' | 'husks'): Plant { const r = rng(520 + kind.length * 7), A = new Builder(), n = { twigs: 9, cones: 5, needles: 210, husks: 9 }[kind]
  for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.95, x = Math.cos(a) * d, z = Math.sin(a) * d, b = r() * 6.28, cx = Math.cos(b), cz = Math.sin(b)
    if (kind === 'twigs') { const l = 0.12 + r() * 0.26, w = 0.015 + r() * 0.013, o = { c: mix3(hex('#8a6244'), hex('#bda488'), r()), mode: MODE.plain, layer: L.solid, ao: 0.85 }; A.tube([[x - cx * l, 0.012, z - cz * l], [x + cz * l * 0.2, 0.03, z - cx * l * 0.2], [x + cx * l, 0.014, z + cz * l]], [w, w * 0.8, w * 0.4], 4, o); if (k % 2) A.tube([[x, 0.028, z], [x + cz * l * 0.6, 0.04, z - cx * l * 0.4]], [w * 0.6, w * 0.25], 3, o) }
    else if (kind === 'cones') { const s = 0.034 + r() * 0.012, c = mix3(hex('#8a5a38'), hex('#a87a50'), r()), dk = hex('#55331f')
      // Overlapping rows of scales: each row is a short skirt that opens backwards over the next, so the outline is saw-toothed.
      for (let q = 0; q < 6; q++) { const u = q / 6, R = s * 1.05 * Math.sin(0.55 + u * 2.35), a0 = s * q * 0.42, P = (d: number): [number, number, number] => [x + cx * d, s * 0.55, z + cz * d]; A.tube([P(a0 + s * 0.62), P(a0 + s * 0.12), P(a0)], [R * 0.6, R * 1.02, R * 1.12], 7, { mode: MODE.plain, layer: L.solid, c }, { tint: q0 => (q0[0] - x) * cx + (q0[2] - z) * cz - a0 > s * 0.35 ? dk : c, flare: (g, i) => i === 2 ? 1 + 0.16 * Math.cos(g * 7 + q * 3.14) : 1 }) } }
    else if (kind === 'husks') { const s = 0.027 + r() * 0.008, o = { mode: MODE.plain, layer: L.solid }; A.tube([0, 0.5, 1.5, 2.3, 2.8].map(q => [x + cx * s * q, s, z + cz * s * q]), [0.75, 0.95, 0.9, 0.5, 0.05].map(q => q * s), 6, { ...o, c: mix3(hex('#a8742f'), hex('#8fa048'), r() * 0.7) }); A.tube([[x - cx * s * 0.7, s, z - cz * s * 0.7], [x - cx * s * 0.2, s, z - cz * s * 0.2], [x + cx * s * 0.6, s, z + cz * s * 0.6]], [s * 0.3, s * 1.05, s * 1.12], 6, { ...o, c: hex('#5f452c') }) }
    else { const l = 0.022 + r() * 0.03, w = 0.004, c = mix3(hex('#94552e'), hex('#c98a52'), r()), y = 0.012 + r() * 0.02, id = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => A.v([x + cx * u * l - cz * v * w, y, z + cz * u * l + cx * v * w], { n: [0, 1, 0], c, mode: MODE.plain, layer: L.solid, ao: 0.9 })); A.quad(id[0], id[1], id[2], id[3]) } }
  return { lods: [{ geo: A.build(), near: 0, far: 25 }], radius: 1.1, bend: 0 } }
/** Beyond its own detail a flower becomes a dab of colour, two triangles, so drifts read across the valley. */
function across(p: Plant, col: string, w = 1.15, h = 0.5): Plant { const b = new Builder(); upcard(b, [0, 0.12, 0], w, h, L.dots, { c: hex(col), mode: MODE.petal, n: [0, 1, 0], ao: 1 }); const l = p.lods[p.lods.length - 1]; l.far = 72; p.lods.push({ geo: b.build(), near: 72, far: 235 }); return p }
/** All small plants and stones, built once. */
export const makePlants = () => ({
  fern0: fern(0), fern1: fern(1), fern2: fern(2), fern3: fern(3), bush0: bush(0, L.bush, '#a6c84e', '#3f8246'), bush1: bush(1, L.beech, '#86b84c', '#2f7050'), bramble: bush(2, L.bramble, '#8fb04c', '#3b6b44', true),
  strap: straps(0, null), iris: straps(1, '#6d5fd0'), lilium: straps(2, '#f2a23c'), reeds: reeds(0), lily0: lily(0), lily1: lily(3), sapling0: sapling(0), sapling1: sapling(1),
  leaves: litter(['#b5803f', '#8a5a30', '#c99a4a', '#a0522d', '#7d7a3c'], 16, 0.1), petals: litter(['#ffdfe8', '#f9c3d5', '#fff0f3', '#f3aec6'], 26, 0.055), clover: clover(), dock0: rosette(0), dock1: rosette(1), seedA: seedgrass('#d9dcb8'), seedB: seedgrass('#e2c4ae'),
  daisy: across(faces(L.daisy, 5, 0.36, 0.78, 0.1), '#fffaf0'), cornflower: across(faces(L.cornflower, 4, 0.42, 0.72, 0.075), '#4c6fe0'), buttercup: across(faces(L.buttercup, 6, 0.24, 0.48, 0.055), '#ffd23a'), poppy: across(poppy(), '#ee4a26'), lupin: across(lupin(), '#8a74e0'), foxglove: across(foxglove(), '#d98abb'),
  bluebell: across(tuft(L.bluebell, 5, 0.34, 0.46, 0.3, true), '#6f7de6'), lavender: across(tuft(L.lavender, 8, 0.44, 0.72, 0.36, false), '#a48ee0'), toadstool: mushrooms('#d13a28', '#f3e6cf', true, 0.13), browncap: mushrooms('#b87a45', '#ecd9b4', false, 0.11),
  twigs: floor('twigs'), cones: floor('cones'), needles: floor('needles'), husks: floor('husks'), glowcap: mushrooms('#4fd8c4', '#7fe8d0', false, 0.1, true),
  log0: log(0), log1: log(1), stump: stump(), rock0: boulder(601, 0.78), rock1: boulder(617, 1.05), rock2: boulder(633, 0.6), stone: boulder(650, 0.55, true, 90, 3), pebbles: pebbles(),
})
export type PlantId = keyof ReturnType<typeof makePlants>
