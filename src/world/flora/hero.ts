/** Close-range parts: real curved surfaces with veins, used within a few metres of the camera. Farther levels are simpler shapes in the same places. */
import { L } from './paint.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Two axes across n. */
export const frame = (n: V): [V, V] => { const u = norm(Math.abs(n[1]) > 0.98 ? [1, 0, 0] : [n[2], 0, -n[0]]); return [u, cross(n, u)] }
export interface Blade { len: number; wid: number; /** angle from the out axis at the base and the tip */ e0: number; e1: number; /** edges lifted, share of width */ cup?: number; /** outer edge rolled back, share of width */ roll?: number; seg?: number; across?: number; c0: V; c1: V; prof?: (t: number) => number; /** wavy edge, metres */ ruf?: number; notch?: number; sway?: number; mode?: number; ao0?: number; phase?: number; /** no veins drawn on it */ bare?: boolean }
export const oval = (t: number) => Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.97 + 0.03), 0.8)) ** 0.75
/** One petal or leaf: grows from c along `out`, curling toward `up`. uv.x above 2 tells the material to draw veins. */
export function blade(b: Builder, c: V, out: V, up: V, q: Blade) {
  const seg = q.seg ?? 4, X = q.across ?? 2, side = cross(up, out), pr = q.prof ?? oval; let x = c[0], y = c[1], z = c[2], prev = -1
  for (let i = 0; i <= seg; i++) { const t = i / seg, e = q.e0 + (q.e1 - q.e0) * t, C = Math.cos(e), S = Math.sin(e), d: V = [out[0] * C + up[0] * S, out[1] * C + up[1] * S, out[2] * C + up[2] * S], n: V = [up[0] * C - out[0] * S, up[1] * C - out[1] * S, up[2] * C - out[2] * S], w = q.wid / 2 * pr(t), f = b.count, col = mix3(q.c0, q.c1, t)
    if (i) { const k = q.len / seg; x += d[0] * k; y += d[1] * k; z += d[2] * k }
    for (let j = 0; j <= X; j++) { const m = j / X * 2 - 1, lift = (q.cup ?? 0.15) * w * m * m - (q.roll ?? 0) * w * t * Math.max(0, Math.abs(m) - 0.55) ** 2 * 5 + (q.ruf ?? 0) * t * t * Math.sin(m * 5.3 + (q.phase ?? 0)) * Math.abs(m) - (q.notch ?? 0) * 0, back = (q.notch ?? 0) * t * t * t * (1 - Math.abs(m)) + 0.12 * q.len * m * m * t * t * (q.notch ? 0 : 1), tl = -2 * (q.cup ?? 0.15) * m
      b.v([x + side[0] * w * m + n[0] * lift - d[0] * back, y + side[1] * w * m + n[1] * lift - d[1] * back, z + side[2] * w * m + n[2] * lift - d[2] * back], { n: norm([n[0] + side[0] * tl, n[1] + side[1] * tl, n[2] + side[2] * tl]), c: col, ao: (q.ao0 ?? 0.6) + (1 - (q.ao0 ?? 0.6)) * Math.min(1, t * 1.8), uv: q.bare ? [0.5, 0.5] : [2.02 + 0.96 * j / X, t], sway: q.sway ?? 0, flutter: 0.006 * t, layer: L.solid, mode: q.mode ?? MODE.petal }) }
    if (prev >= 0) for (let j = 0; j < X; j++) b.quad(prev + j, prev + j + 1, f + j + 1, f + j)
    prev = f }
}
/** Bell hanging along d: a fused tube whose mouth opens into `lobes` recurved tips. rings: [distance, radius, lobe depth]. */
export function bell(b: Builder, p: V, d: V, rings: [number, number, number][], lobes: number, per: number, c0: V, c1: V, sway: number, lip = 0) {
  const [u, v] = frame(d), N = lobes * per; let prev = -1
  rings.forEach(([l, r, k], i) => { const f = b.count, t = i / (rings.length - 1)
    for (let j = 0; j <= N; j++) { const a = j / N * 6.2832, o = 0.5 + 0.5 * Math.cos(a * lobes), low = lip * t * t * Math.max(0, -(u[1] * Math.cos(a) + v[1] * Math.sin(a))), x = Math.cos(a), y = Math.sin(a), R = r * (1 + 0.28 * k * o), D = l * (1 - 0.2 * k * (1 - o)) - k * o * r * 0.16 + low, n: V = [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y]
      b.v([p[0] + d[0] * D + n[0] * R, p[1] + d[1] * D + n[1] * R, p[2] + d[2] * D + n[2] * R], { n: norm([n[0] - d[0] * 0.25, n[1] - d[1] * 0.25 + 0.25, n[2] - d[2] * 0.25]), c: mix3(mix3(c0, c1, t * t * (1.6 - 0.6 * t)), c0, (1 - o) * 0.5), ao: 0.75 + 0.25 * t, sway, layer: L.solid, mode: MODE.petal, uv: [2.5 + 0.46 * Math.cos(a * lobes), t] }) }
    if (prev >= 0) for (let j = 0; j < N; j++) b.quad(prev + j, prev + j + 1, f + j + 1, f + j); prev = f })
}
/** Small dome: flower hearts, seed pods. */
export function dome(b: Builder, p: V, n: V, r: number, h: number, sides: number, c0: V, c1: V, sway: number) {
  const [u, v] = frame(n); let prev = -1
  for (let i = 0; i < 4; i++) { const t = i / 3, R = r * Math.cos(t * 1.5), H = h * Math.sin(t * 1.57), f = b.count
    for (let j = 0; j <= sides; j++) { const a = j / sides * 6.2832 + i * 0.3, x = Math.cos(a), y = Math.sin(a), m: V = [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y]; b.v([p[0] + m[0] * R + n[0] * H, p[1] + m[1] * R + n[1] * H, p[2] + m[2] * R + n[2] * H], { n: norm([m[0] * (1 - t) + n[0] * (t + 0.2), m[1] * (1 - t) + n[1] * (t + 0.2), m[2] * (1 - t) + n[2] * (t + 0.2)]), c: mix3(c0, c1, t), ao: 0.7 + 0.3 * t, sway, layer: L.solid, mode: MODE.plain }) }
    if (prev >= 0) for (let j = 0; j < sides; j++) b.quad(prev + j, prev + j + 1, f + j + 1, f + j); prev = f }
}
const around = (u: V, v: V, a: number): V => { const x = Math.cos(a), y = Math.sin(a); return [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y] }
/** A flower head facing n: rays of petals round a heart. */
export function head(b: Builder, kind: 'daisy' | 'cornflower' | 'buttercup', c: V, n: V, R: number, sway: number, spin: number, r: () => number, /** 0 just opening, 0.5 full, 1 going over */ age = 0.5) {
  const [u, v] = frame(n), young = Math.max(0, 1 - age * 2), old = Math.max(0, age * 2 - 1)
  if (kind === 'daisy') { for (let k = 0; k < 21; k++) { if (old && r() < old * 0.35) continue; const flop = old * (0.5 + r() * 0.9)
    const a = spin + k / 21 * 6.2832 + (r() - 0.5) * 0.16, i = k % 2, l = R * (0.86 + r() * 0.24); blade(b, [c[0] - n[0] * 0.004 * i, c[1] - n[1] * 0.004 * i, c[2] - n[2] * 0.004 * i], around(u, v, a), n, { len: l, wid: R * (0.19 + r() * 0.07), e0: 0.34 - i * 0.2 + young * 0.85 - flop * 0.55, e1: -0.6 + r() * 0.75 + young * 0.9 - flop * 0.9, cup: -0.55, seg: 5, c0: hex(i ? '#b9b88f' : '#c9c8a2'), c1: hex(i ? '#dad4c6' : '#ece7dc'), prof: t => t < 0.7 ? 0.45 + 0.55 * Math.sin(t * 2.25) : 1 - 0.62 * ((t - 0.7) / 0.3) ** 2, sway, ao0: 0.55, notch: k % 5 ? 0 : R * 0.07 }) } // The heart is a disc of tiny florets, ring inside ring.
    dome(b, c, n, R * 0.25, R * (0.13 + old * 0.16), 9, hex('#a8620f'), hex('#d9961e'), sway)
    for (let k = 0; k < 26; k++) { const q = k * 2.399, w = Math.sqrt((k + 0.5) / 26), o = around(u, v, q), H = R * (0.13 + old * 0.16) * Math.sqrt(1 - w * w * 0.9); blade(b, [c[0] + o[0] * w * R * 0.25 + n[0] * H, c[1] + o[1] * w * R * 0.25 + n[1] * H, c[2] + o[2] * w * R * 0.25 + n[2] * H], n, o, { len: R * 0.085, wid: R * 0.075, e0: 0.3, e1: -0.2, seg: 1, across: 1, c0: hex('#d08a18'), c1: mix3(hex('#ffc72e'), hex('#e8a428'), w * r()), prof: t => 0.6 + 0.4 * t, sway, ao0: 0.8 }) } }
  else if (kind === 'buttercup') { for (let k = 0; k < 5; k++) blade(b, c, around(u, v, spin + k * 1.2566), n, { len: R * 1.15, wid: R * 1.15, e0: 0.25, e1: 1.15, cup: 0.24, roll: 0.45, seg: 5, across: 6, c0: hex('#d08c10'), c1: hex('#f0bd22'), prof: t => 0.28 + 0.75 * Math.sin(Math.min(1, t * 0.95) * 2.2), sway }); dome(b, c, n, R * 0.24, R * 0.3, 7, hex('#a8b83a'), hex('#f2cf3a'), sway) }
  else { for (let k = 0; k < 9; k++) { const o = around(u, v, spin + k * 0.698); for (const m of [-0.26, 0, 0.26]) blade(b, c, around(u, v, spin + k * 0.698 + m), n, { len: R * (m ? 0.98 : 1.12), wid: R * 0.24, e0: 0.55, e1: -0.25, cup: 0.3, roll: 0.3, seg: 4, across: 2, c0: hex('#2a2f9c'), c1: hex('#4f72e6'), prof: t => 0.25 + 0.9 * t * (1.55 - t), sway }); void o } for (let k = 0; k < 9; k++) blade(b, c, around(u, v, k * 2.4), n, { len: R * 0.5, wid: R * 0.1, e0: 1.0 + (k % 3) * 0.15, e1: 0.9, seg: 2, across: 1, c0: hex('#5a2f9a'), c1: hex('#c79af0'), sway }) ; dome(b, [c[0] - n[0] * R * 0.42, c[1] - n[1] * R * 0.42, c[2] - n[2] * R * 0.42], n, R * 0.25, R * 0.42, 7, hex('#557a3c'), hex('#7d9a55'), sway) }
}
/** Two pairs of broad crumpled petals round a dark heart with a ring of stamens. */
export function poppyHead(b: Builder, c: V, n: V, R: number, open: number, sway: number, spin: number, r: () => number) {
  const [u, v] = frame(n)
  for (let k = 0; k < 4; k++) { const i = k % 2, o = around(u, v, spin + (k >> 1) * 3.1416 + i * 1.5708), hot = mix3(hex('#e23a20'), hex('#ff6a34'), r()); blade(b, [c[0] + n[0] * 0.003 * i, c[1] + n[1] * 0.003 * i, c[2] + n[2] * 0.003 * i], o, n, { len: R * (1.62 - i * 0.12), wid: R * 2.05, e0: 0.18 + (1 - open) * 0.5, e1: 1.25 - open * 0.75 + r() * 0.2, cup: 0.32, roll: 0.1, seg: 7, across: 8, c0: hex('#3a1020'), c1: hot, prof: t => t < 0.12 ? 0.22 + t * 3 : 0.55 + 0.45 * Math.sin(Math.min(1, t * 0.92) * 2.0), ruf: R * (0.09 + r() * 0.09), phase: r() * 6, sway, ao0: 0.75 }) }
  dome(b, c, n, R * 0.2, R * 0.36, 8, hex('#50663a'), hex('#9aa95c'), sway)
  for (let k = 0; k < 16; k++) { const d = around(u, v, k * 0.3927 + r() * 0.2), l = R * (0.34 + r() * 0.16), h = R * (0.26 + r() * 0.12), p: V = [c[0] + d[0] * l + n[0] * h, c[1] + d[1] * l + n[1] * h, c[2] + d[2] * l + n[2] * h], s = R * 0.045, o = { layer: L.solid, mode: MODE.plain, sway, c: hex('#2a1626'), n }; const i0 = b.v(c, o), i1 = b.v([p[0] + v[0] * 0.0012, p[1] + 0.001, p[2]], o), i2 = b.v([p[0] - v[0] * 0.0012, p[1] - 0.001, p[2]], o); b.tri(i0, i1, i2); const q = [0, 1, 2, 3].map(j => { const e = around(u, v, j * 1.5708); return b.v([p[0] + e[0] * s, p[1] + e[1] * s, p[2] + e[2] * s], { ...o, c: hex('#4a2a44') }) }); b.quad(q[0], q[1], q[2], q[3]) }
}
/** Fern frond with separate curved pinnae either side of an arching rib. at(t) and dir(t) describe the rib. */
export function frond(b: Builder, root: V, yaw: number, len: number, rise: number, droop: number, c0: V, c1: V, pairs: number, /** 1 for a lady fern, less for a narrow frond */ slim = 1) {
  const cx = Math.cos(yaw), cz = Math.sin(yaw), at = (t: number): V => { const o = len * (t * Math.cos(rise) + droop * 0.25 * t * t), y = len * (t * Math.sin(rise) - droop * t * t * 0.72); return [root[0] + cx * o, root[1] + y, root[2] + cz * o] }, sw = (t: number) => t * t * len * 0.55
  b.tube([0, 0.25, 0.5, 0.75, 1].map(at), [0.011, 0.009, 0.007, 0.005, 0.002].map(q => q * len), 3, { c: mix3(hex('#8a6a3a'), c1, 0.45), layer: L.solid, mode: MODE.plain, ao: 0.7 }, { sway: p => { const t = Math.hypot(p[0] - root[0], p[2] - root[2]) / len; return Math.min(1, t * t) * len * 0.55 } })
  for (let k = 0; k < pairs; k++) { const t = 0.12 + 0.88 * (k + 0.5) / pairs, p = at(t), q = at(t + 0.02), tan = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), l = slim * len * 0.25 * Math.sin(Math.min(1, t * 0.86 + 0.16) * 3.0) ** 0.8 * (1 + 0.1 * Math.sin(k * 2.7 + yaw * 9)) + len * 0.012
    for (const s of [-1, 1]) { const sd: V = [-cz * s, 0, cx * s], out = norm([sd[0] * 0.9 + tan[0] * 0.42, sd[1] + tan[1] * 0.42 + 0.12, sd[2] * 0.9 + tan[2] * 0.42]), up0 = cross(sd, tan), up = norm(up0[1] < 0 ? [-up0[0], -up0[1], -up0[2]] : up0)
      blade(b, p, out, norm([up[0] - out[0] * (up[0] * out[0] + up[1] * out[1] + up[2] * out[2]), up[1] - out[1] * (up[0] * out[0] + up[1] * out[1] + up[2] * out[2]), up[2] - out[2] * (up[0] * out[0] + up[1] * out[1] + up[2] * out[2])]), { len: l, wid: len * 0.92 / pairs * (1.08 - t * 0.45), e0: 0.24 + 0.1 * Math.sin(k * 1.9 + yaw * 5), e1: -0.62, cup: 0.18, seg: 3, across: 1, c0: mix3(c0, c1, t * 0.75), c1: mix3(c0, c1, 0.3 + t * 0.7), prof: x => [0.72, 1, 0.6, 0.04][Math.round(x * 3)], sway: sw(t), mode: MODE.leaf, ao0: 0.42 + 0.4 * t }) } }
}

/** Nodding bud on a hooked stem end, or an upright seed pod with its lid. */
export function pod(b: Builder, c: V, R: number, sway: number, ripe: boolean) {
  const g = hex(ripe ? '#8d9a62' : '#5f8240'), rings: [number, number][] = ripe ? [[0, 0.25], [0.3, 0.8], [0.9, 1], [1.45, 0.75], [1.5, 1.15], [1.68, 0.95], [1.8, 0]] : [[0, 0.2], [-0.35, 0.72], [-0.95, 0.82], [-1.55, 0.5], [-1.85, 0]]; let prev = -1
  for (const [y, w] of rings) { const f = b.count; for (let j = 0; j <= 9; j++) { const a = j / 9 * 6.2832, x = Math.cos(a), z = Math.sin(a), rr = R * w * (1 + 0.07 * Math.cos(a * 4.5)); b.v([c[0] + x * rr, c[1] + y * R, c[2] + z * rr], { n: norm([x, ripe ? 0.3 : 0.1, z]), c: mix3(g, hex(ripe ? '#5d4a34' : '#c5472c'), ripe ? (y > 1.4 ? 0.8 : 0) : (y < -1.4 ? 0.6 : 0)), ao: 0.85, sway, layer: L.solid, mode: MODE.plain }) } if (prev >= 0) for (let j = 0; j < 9; j++) b.quad(prev + j, prev + j + 1, f + j + 1, f + j); prev = f }
}
/** A young frond still rolled up like the head of a violin. */
export function fiddle(b: Builder, root: V, yaw: number, h: number, c0: V, c1: V) {
  const cx = Math.cos(yaw), cz = Math.sin(yaw), R = h * 0.17, P: V[] = [], W: number[] = []
  for (let i = 0; i <= 4; i++) { P.push([root[0] + cx * h * 0.1 * (i / 4) ** 2, root[1] + h * i / 4, root[2] + cz * h * 0.1 * (i / 4) ** 2]); W.push(h * (0.034 - i * 0.002)) }
  const bx = P[4]
  for (let i = 1; i <= 24; i++) { const a = i / 24 * 9.4, q = R * (1 - i / 24 * 0.82), o = R - Math.cos(a) * q; P.push([bx[0] + cx * o, bx[1] + Math.sin(a) * q, bx[2] + cz * o]); W.push(h * 0.026 * (1 - i / 24 * 0.45)) }
  b.tube(P, W, 5, { c: c0, layer: L.solid, mode: MODE.plain, ao: 0.9 }, { tint: p => mix3(c0, c1, Math.min(1, Math.max(0, (p[1] - root[1]) / h))), sway: p => (p[1] - root[1]) * 0.3 })
}
