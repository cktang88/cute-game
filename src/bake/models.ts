/** Bakes as things: for the bag, the stall and the hand. */
import * as THREE from 'three'
import { at, C, hash1, mix, n3, Sculpt, ss, TAU, type RGB } from '../gather/geo.ts'
import { plantMat } from '../gather/materials.ts'
import { filling, plain } from './fillings.ts'
import { lookOf, MARKS, type Look } from './looks.ts'
import { even, HALF, lanes, strand } from './plait.ts'
import type { Good, Tone } from './goods.ts'
const CRUST: Record<Tone, [string, string]> = { p: ['#e2b878', '#c08a48'], g: ['#dca052', '#96602a'], d: ['#a4682f', '#5e3416'] }
/** Baked colour at a place: patchy, darker on top. */
const crust = (t: Tone, p: readonly number[], up: number): RGB => { const [a, b] = CRUST[t]; return mix(mix(C(a), C(b), n3(p[0] * 6 + 2, p[1] * 6, p[2] * 6) * 0.55 + up * 0.5), C('#5a2a10'), ss(0.55, 0.85, n3(p[0] * 9 + 5, p[1] * 9, p[2] * 9)) * 0.22) }
/** A round loaf: one long cut that opened into an ear, a leaf of small ones beside it, and the rings of its basket in flour. */
function boule(s: Sculpt, g: Good) { const l = lookOf(g.r.id), [x, y, z] = l.size, f = Math.max(1, x, z) ** 0.5 / l.small; s.with(new THREE.Matrix4().makeScale(x / f, y / f, z / f), () => round(s, g, l)) }
function round(s: Sculpt, g: Good, l: Look) {
  const R = 0.45, H = 0.34, one = l.mark === 'ear', P = (l.cut ? MARKS[l.mark] : []).map(f => Array.from({ length: 13 }, (_, i) => f(i / 12).map(q => q * R))), W = 0.75 + 0.5 * l.gape
  /** how open a cut is at a place, 0 to 1, and how near its lip */ const near = (x: number, z: number) => { let k = 0, e = 0; for (const q of P) { let d = 9, at = 0; for (let i = 1; i < q.length; i++) { const [ax, az] = q[i - 1], bx = q[i][0] - ax, bz = q[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))), h = Math.hypot(x - ax - bx * t, z - az - bz * t); if (h < d) { d = h; at = (i - 1 + t) / 12 } } const end = Math.min(1, at * 5, (1 - at) * 5) ** 0.5, w = (one ? 0.05 : 0.036) * W * end; k = Math.max(k, 1 - ss(w * 0.55, w, d)); e = Math.max(e, end * Math.exp(-(((d - w * 1.35) / 0.018) ** 2))) } return [k, e] as const }
  const cut = (x: number, z: number) => near(x, z)[0], ear = (x: number, z: number) => { const e = near(x, z)[1]; return one ? (x < 0.045 + 0.24 * R * Math.sin((z / R / 1.44 + 0.5) * Math.PI) ? e : 0) : e * 0.35 }
  s.surface({ nu: 96, nv: 60, close: true, s: [0.22 + 0.36 * l.shine, 0, 0, 0],
    p: (u, v) => { const a = u * TAU, t = Math.min(1.5707, v * 1.93 - 0.36), r = (1 - l.knob * ss(0.9, 0, t) * (0.10 + 0.06 * Math.cos(a * 12))) * (t < 0 ? R * (1 + t * 0.32) * (t < -0.33 ? 0 : 1) : R * Math.max(0, Math.cos(t)) ** 0.7), x = Math.sin(a) * r * 1.03, z = Math.cos(a) * r * 0.97, y0 = t < 0 ? 0.075 + t * 0.2 : 0.075 + H * Math.sin(t) ** 0.9; let y = y0; const on = ss(0.18, 0.24, y), q = Math.hypot(x, z) / R, f = Math.abs(x) / R - 0.35; if (t > 0) { if (l.knob) y += 0.085 * Math.sqrt(Math.max(0, 1 - q * q / 0.2304)) - 0.033 * Math.exp(-(((q - 0.51) / 0.06) ** 2)); if (l.folds) y -= (0.07 * Math.exp(-((f / 0.075) ** 2)) + 0.02 * ss(0, 0.5, f)) * on } return [x - ear(x, z) * on * -0.02, y - cut(x, z) * on * 0.035 + ear(x, z) * on * 0.035 + (n3(x * 9, y * 9, z * 9) - 0.5) * 0.02, z] },
    c: (_u, v, p) => { const on = ss(0.18, 0.24, p[1]), k = cut(p[0], p[2]) * on, rings = 0.5 + 0.5 * Math.sin(Math.hypot(p[0], p[2]) * 86 + n3(p[0] * 7, 1, p[2] * 7) * 2); let c = crust(g.tone, p, ss(0.12, 0.42, p[1])); { const t = mix(C('#ffffff'), C(l.crust), 0.55); c = [c[0] * t[0], c[1] * t[1], c[2] * t[2]] as RGB }; if (l.crack) c = mix(mix(c, mix(C('#edd2a6'), C(l.dough), 0.3), 0.55), mix(c, C('#a05a28'), 0.35), Math.max(0, 1 - ss(0.012, 0.045, Math.abs(n3(p[0] * 7 + 3, p[1] * 7, p[2] * 7) - 0.5)), 0.8 * (1 - ss(0.01, 0.03, Math.abs(n3(p[0] * 13, p[1] * 13 + 5, p[2] * 13) - 0.5))) * ss(0.4, 0.6, n3(p[0] * 4, 9, p[2] * 4))))
      c = mix(c, C('#f6ead2'), ss(0.2, 0.34, p[1]) * ss(0.42, 0.9, rings * 0.62 + n3(p[0] * 15, p[1] * 15, p[2] * 15) * 0.5) * (l.top === 'flour' ? 0.2 + 0.25 * l.rings : 0) * (1 - k) * (1 - ear(p[0], p[2]))); 
      c = mix(c, mix(C(g.tone === 'd' ? '#c98a44' : '#f6d6a8'), C(g.tone === 'd' ? '#8a4a20' : '#cf9450'), n3(p[0] * 34, 4, p[2] * 12)), k * 0.95); return mix(c, C('#6e3a1c'), ss(0.1, 0, v) * 0.8) } })
  const oats = l.top === 'oats'; if (l.top === 'seeds' || oats) for (let i = 0; i < s.seg(170, 40); i++) { const q = Math.sqrt((i + 0.5) / s.seg(170, 40)) * 0.40 * (0.9 + 0.2 * hash1(i + 90)), a = i * 2.39996, x = Math.sin(a) * q, z = Math.cos(a) * q; if (cut(x, z) > 0.3) continue; const cs = Math.min(1, q / R) ** (1 / 0.7), y = 0.079 + H * Math.sqrt(Math.max(0, 1 - cs * cs)) ** 0.9; s.ball((oats ? 0.021 : 0.013) + hash1(i) * 0.007, C((oats ? ['#e8c083', '#d9a763', '#f0d29c', '#c98f4c'] : ['#e2bf82', '#5f6334', '#2b2830', '#f0d9a8'])[i % 4]), { nu: 6, nv: 5, m: at(x, y, z, a * 3, q * 1.4, 0, oats ? [0.8, 0.22, 1.1] : [0.7, 0.45, 1.4]), s: [0.35, 0, 0, 0] }) }
  // nuts show where the crust let them out
  const f = g.fills[0] && filling(g.fills[0]); if (f) for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.4, r = 0.12 + hash1(i) * 0.22, y = 0.075 + H * Math.sqrt(1 - (r / R) ** 2); s.ball(0.044 + hash1(i + 5) * 0.018, (u, v) => mix(mix(C(f.skin), C('#4a2612'), 0.6), C('#2c140a'), 0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 7)), { nu: 12, nv: 8, m: at(Math.sin(a) * r, y - 0.016, Math.cos(a) * r, a, i, 0, [1, 0.7, 1.2]), s: [0.35, 0, 0, 0] }) }
}
/** One piece of fruit as it is cut for a tart, its pretty side up. */
function piece(s: Sculpt, id: string, m: THREE.Matrix4, i: number) {
  const f = filling(id)!, skin = f.cut === 'half' ? mix(C(f.skin), mix(C(f.jam), C('#000000'), 0.35), 0.65) : C(f.skin), flesh = C(f.flesh), jam = C(f.jam), wet: [number, number, number, number] = [0.95, 0.15, 0, 0]
  s.with(m, () => {
    if (f.cut === 'half') s.surface({ nu: 14, nv: 9, close: true, s: wet, p: (u, v) => { const a = u * TAU, t = v * Math.PI, r = Math.sin(t) * 0.066, y = -Math.cos(t); return [Math.sin(a) * r, (y > 0 ? y * 0.018 : y * 0.05) + 0.05, Math.cos(a) * r * 1.22] }, c: (_u, v, p) => { const q = Math.hypot(p[0], p[2] / 1.22) / 0.066; return v < 0.52 ? skin : mix(mix(C('#5a2410'), mix(flesh, jam, 0.35), ss(0.18, 0.4, q)), skin, ss(0.72, 0.98, q)) } })
    else if (f.cut === 'slice') s.surface({ nu: 14, nv: 4, s: wet, p: (u, v) => { const x = (u - 0.5) * 0.19, b = 1 - (u * 2 - 1) ** 2; return [x, 0.03 + v * 0.045 + b * 0.012, -0.05 * b * (0.25 + v) + 0.02] }, c: (_u, v) => mix(mix(flesh, jam, 0.3 + 0.25 * hash1(i)), skin, ss(0.8, 0.95, v)) })
    else if (f.cut === 'berry') { s.ball(0.045, mix(skin, C('#000000'), 0.25), { nu: 9, nv: 7, m: at(0, 0.045), s: wet }); for (let k = 0; k < 14; k++) { const y = 1 - (k + 0.5) / 8.5, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4; if (y > -0.5) s.ball(0.017, mix(skin, flesh, hash1(k + i) * 0.7), { nu: 6, nv: 5, m: at(Math.sin(a) * q * 0.042, 0.047 + y * 0.04, Math.cos(a) * q * 0.042), s: wet }) } }
    else if (f.cut === 'nut') s.surface({ nu: 12, nv: 7, close: true, s: [0.5, 0, 0, 0], p: (u, v) => { const a = u * TAU, t = v * Math.PI, r = Math.sin(t) * 0.045 * (1 + 0.12 * Math.sin(a * 4)); return [Math.sin(a) * r, 0.035 - Math.cos(t) * 0.03, Math.cos(a) * r * 1.2] }, c: (u, v) => mix(flesh, skin, 0.35 + 0.65 * Math.abs(Math.sin(u * TAU * 3 + v * 4))) })
    else s.ball(0.042, (_u, v) => mix(skin, C('#ffffff'), v > 0.93 ? 0.1 : 0), { nu: 12, nv: 9, m: at(0, 0.043, 0, 0, 0, 0, [1, 0.92, 1]), s: wet })
  })
}
const STEP: Record<string, number> = { half: 0.137, slice: 0.092, berry: 0.098, round: 0.086, nut: 0.094 }
/** A fluted shell; cream, and the fruit in rings. */
function tart(s: Sculpt, g: Good) {
  const R = 0.46, [a, b] = CRUST[g.tone], flute = (u: number) => 0.5 + 0.5 * Math.cos(u * TAU * 34), biscuit = (_u: number, v: number, p: readonly number[]) => mix(mix(C(a), C('#f0cf94'), g.tone === 'd' ? 0.1 : 0.45), C(b), ss(0.55, 0.8, v) * (1 - ss(0.8, 0.95, v)) * 0.55 + n3(p[0] * 18, p[1] * 18, p[2] * 18) * 0.3)
  s.surface({ nu: 204, nv: 14, close: true, s: [0.22, 0, 0, 0], c: biscuit, p: (u, v) => { const P = [[0, 0], [0.8, 0], [0.86, 0.02], [0.92, 0.11], [0.95, 0.15], [0.93, 0.165], [0.88, 0.15], [0.86, 0.1], [0, 0.1]], t = v * 8, i = Math.min(7, Math.floor(t)), k = t - i, r = (P[i][0] + (P[i + 1][0] - P[i][0]) * k), y = P[i][1] + (P[i + 1][1] - P[i][1]) * k, w = ss(0.12, 0.3, v) * (1 - ss(0.68, 0.8, v)), q = R * (r + w * flute(u) * 0.075), A = u * TAU; return [Math.sin(A) * q, y + ss(0.4, 0.55, v) * (1 - ss(0.7, 0.85, v)) * 0.008 * flute(u), Math.cos(A) * q] } })
  s.surface({ nu: 48, nv: 5, close: true, s: [0.6, 0.2, 0, 0], c: () => mix(C('#f7e3a6'), C(filling(g.fills[0])!.jam), 0.12), p: (u, v) => { const q = (1 - v) * R * 0.88, A = u * TAU; return [Math.sin(A) * q, 0.12 + 0.012 * v + 0.004 * n3(Math.sin(A) * q * 14, 1, Math.cos(A) * q * 14), Math.cos(A) * q] } })
  let r = R * 0.76, row = 0, i = 0; while (r > 0.02) { const id = g.fills[row % g.fills.length], st = STEP[filling(id)!.cut], n = Math.max(1, Math.round(TAU * r / st)); for (let k = 0; k < n; k++, i++) { const A = k / n * TAU + row * 0.3; piece(s, plain(id), at(Math.sin(A) * r, 0.105, Math.cos(A) * r, 0.18, A, 0), i) } r -= STEP[filling(g.fills[(row + 1) % g.fills.length])!.cut] * 1.02; row++ }
}
/** Folded once, freckled. */
function flatOf(s: Sculpt, g: Good) {
  const k = g.tone === 'p' ? 0.3 : g.tone === 'd' ? 1 : 0.65; for (const top of [1, 0]) s.surface({ nu: s.seg(72, 24), nv: s.seg(34, 10), s: [0.22, 0, 0, 0], p: (u, v) => { const a = u * TAU, q = Math.sin(v * Math.PI / 2 * (v > 0.98 ? 1.02 : 1)), r = 0.42 * q * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)), x = Math.cos(a) * r + (top ? 0.05 : 0), z = Math.sin(a) * r * 0.86 - (top ? 0.03 : 0); return [x, (top ? 0.105 : 0.045) - 0.045 * q ** 8 + 0.022 * n3(x * 7, top * 4, z * 7) * (1 - q ** 6), z] },
    c: (_u, v, p) => { const n = n3(p[0] * 15 + 3, top * 5, p[2] * 15), m = n3(p[0] * 31, top * 3, p[2] * 31 + 4), q = Math.min(1, k * 1.25); return mix(mix(C('#f0cc94'), C('#c98544'), q * Math.max(ss(0.46, 0.72, n), 0.6 * ss(0.55, 0.75, m))), C('#5a2810'), q * ss(0.72, 0.86, n * 0.75 + m * 0.3)) } })
}
/** A jar with a cloth on. */
function jar(s: Sculpt, g: Good) {
  const A = C(filling(g.fills[0] ?? 'plum')!.jam), B = g.fills[1] ? C(filling(g.fills[1])!.jam) : A, H = 0.56, R = 0.25, dark = C('#000000'), t = g.tone === 'd' ? 0.35 : g.tone === 'p' ? -0.1 : 0.08; const wall: [number, number][] = [[0, 0], [0.8, 0], [1, 0.08], [1, 0.72], [0.8, 0.88], [0.8, 1]]
  const prof = (l: [number, number][], v: number) => { const i = Math.min(l.length - 2, Math.floor(v * (l.length - 1))), k = v * (l.length - 1) - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * k, l[i][1] + (l[i + 1][1] - l[i][1]) * k] }
  s.surface({ nu: s.seg(40, 18), nv: 15, s: [0.9, 0, 0, 0], p: (u, v) => { const [r, y] = prof(wall, v), a = u * TAU; return [Math.cos(a) * r * R, y * H, Math.sin(a) * r * R] }, c: (u, _v, p) => { const y = p[1] / H, m = mix(A, B, ss(0.45, 0.55, n3(p[0] * 9, p[1] * 9, p[2] * 9) + 0.5)); return y > 0.80 ? C('#dfe9e2') : mix(t < 0 ? mix(m, C('#ffffff'), -t) : mix(m, dark, t), C('#fff4e6'), ss(0.96, 1, Math.sin(u * TAU + 0.6)) * 0.8) } })
  s.surface({ nu: s.seg(96, 28), nv: s.seg(30, 9), s: [0.22, 0, 0, 0], p: (u, v) => { const a = u * TAU, q = ss(0.55, 1, v), r = R * (Math.min(1, v / 0.55) * 0.92 + q * 0.42 * (1 + 0.25 * Math.sin(a * 11))); return [Math.cos(a) * r, H * 1.03 + 0.03 * (1 - v) - q * 0.13, Math.sin(a) * r] }, c: (_u, v, p) => { const k = (x: number) => Math.abs((x * 5.5 + 100) % 1 - 0.5) > 0.25 ? 1 : 0; return v > 0.52 && v < 0.62 ? C('#8a5a30') : mix(C('#f3ead8'), C('#a32a26'), (k(p[0]) + k(p[2])) / 2) } })
}
/** One bun: diamonds in a crust, or pleats round a knot with the fruit looking out. */
function bunsOf(s: Sculpt, g: Good) {
  const sweet = g.r.form === 'melon', F = g.fills.length ? C(filling(g.fills[0])!.jam) : C('#7a1836'), R = 0.36
  s.surface({ nu: s.seg(88, 32), nv: s.seg(30, 14), s: [sweet ? 0.8 : 0.6, 0, 0, 0], p: (u, v) => { const a = u * TAU, q = Math.sin(v * Math.PI * 0.62), y = Math.max(0, Math.cos(v * Math.PI * 0.62) + 0.36) / 1.36, r = R * Math.min(1, q); let h = 0.36 * Math.pow(y, 0.72); const x = Math.cos(a) * r, z = Math.sin(a) * r
      if (sweet) { const l = (k: number) => { const f = Math.abs((k / 0.15 + 100.5) % 1 - 0.5); return 1 - ss(0.04, 0.16, f) }; h -= 0.022 * Math.max(l((x + z) * 0.7071), l((z - x) * 0.7071)) * ss(0.1, 0.35, y) } else { const e = r / R; h -= 0.034 * (0.5 + 0.5 * Math.sin(a * 10 + (1 - e) * 6)) * ss(1, 0.6, e) * ss(0.03, 0.2, e) + 0.05 * Math.exp(-((e / 0.1) ** 2)) } return [x, h, z] },
    c: (_u, v, p) => { const x = p[0], z = p[2], e = Math.hypot(x, z) / R; if (!sweet) return mix(F, mix(C('#f8f0e0'), C('#c9b394'), ss(0.62, 0.95, 0.5 + 0.5 * Math.sin(_u * TAU * 10 + (1 - e) * 6)) * ss(1, 0.6, e)), ss(0.10, 0.19, e)); const l = (k: number) => 1 - ss(0.05, 0.15, Math.abs((k / 0.15 + 100.5) % 1 - 0.5)), n = Math.max(l((x + z) * 0.7071), l((z - x) * 0.7071)) * ss(1, 0.9, e); return mix(mix(crust(g.tone, p, 0.5), C('#d08a34'), 0.3), C('#fbd9a6'), Math.max(n * 0.8, ss(0.9, 1, e))) } })
}
/** Three strands, back and front by turns. */
function plait(s: Sculpt, g: Good) {
  const l = even(8), L = lanes(l), K = 0.46, a: [number, number, number] = [0, 0, 0]
  for (let q = 0; q < 3; q++) s.surface({ nu: s.seg(84, 24), nv: 12, s: [0.75, 0, 0, 0], p: (u, v) => { const x = (u * 2 - 1) * HALF, A = v * TAU; strand(l, L, q, x, 1, 1.1, a); const r = a[2] * (u > 0.004 && u < 0.996 ? 1 : 0.05); return [x * K, Math.max(0.002, (a[0] + Math.sin(A) * r) * K), (a[1] + Math.cos(A) * r) * K] }, c: (_u, v, p) => { const up = Math.max(0, Math.sin(v * TAU)); return mix(mix(C('#f2c592'), crust(g.tone, p, 0.5), ss(0.05, 0.6, up)), C('#7a3a16'), ss(0.7, 1, up) * (g.tone === 'p' ? 0.1 : 0.4)) } })
}
/** Flat, with dents, tomatoes and rosemary. */
function focaccia(s: Sculpt, g: Good) {
  const D: [number, number][] = Array.from({ length: 17 }, (_, i) => [((i % 6) / 5 - 0.5) * 0.74 + (Math.floor(i / 6) % 2) * 0.05 + (hash1(i) - 0.5) * 0.05, (Math.floor(i / 6) / 2 - 0.5) * 0.44 + (hash1(i + 9) - 0.5) * 0.05]), dent = (x: number, z: number) => { let m = 0; for (const [a, b] of D) m = Math.max(m, Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 0.0016)); return m }, top = (x: number, z: number) => 0.135 + 0.02 * n3(x * 7, 1, z * 7) - 0.055 * dent(x, z)
  s.surface({ nu: 120, nv: 34, close: true, s: [0.55, 0, 0, 0], p: (u, v) => { const A = u * TAU, c = Math.cos(A), n = Math.sin(A), k = 1 / (Math.abs(c) ** 4 + Math.abs(n) ** 4) ** 0.25, q = v < 0.3 ? 0.93 + 0.07 * Math.sin(v / 0.3 * Math.PI) : (1 - v) / 0.7 * 0.93, x = n * k * q * 0.47, z = c * k * q * 0.32; return [x, v < 0.3 ? 0.12 * ss(0, 0.3, v) : top(x, z) - 0.018 * ss(0.8, 0.93, q), z] },
    c: (_u, v, p) => mix(mix(crust(g.tone, p, ss(0.05, 0.14, p[1])), C('#efbf7c'), g.tone === 'd' ? 0.1 : 0.35), C('#e6b065'), v < 0.3 ? 0 : dent(p[0], p[2]) * 0.7) })
  for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.27 + (hash1(i + 3) - 0.5) * 0.08, z = (i > 2 ? 0.12 : -0.12) + (hash1(i + 6) - 0.5) * 0.06; s.ball(0.05, (_u, v) => mix(C('#c23a1c'), C('#e88a4a'), v > 0.8 ? 0.6 : 0), { nu: 14, nv: 8, m: at(x, top(x, z) + 0.002, z, i, 0, 0, [1, 0.3, 1]), s: [0.9, 0.1, 0, 0] }) }
  for (let i = 0; i < 26; i++) { const x = (hash1(i * 3) - 0.5) * 0.78, z = (hash1(i * 7 + 1) - 0.5) * 0.5; s.ball(0.024, C('#4c5a2c'), { nu: 5, nv: 4, m: at(x, top(x, z) + 0.004, z, i * 1.9, 0, 0, [0.16, 0.16, 1]) }) }
}
/** A deep dish, the juice, and ten strips woven over it. */
function pie(s: Sculpt, g: Good) {
  const R = 0.46, [a, b] = CRUST[g.tone], bake = (_u: number, _v: number, p: readonly number[]) => mix(mix(C(a), C('#f3cf8c'), g.tone === 'd' ? 0 : 0.35), C(b), ss(0.3, 0.8, n3(p[0] * 11, p[1] * 11, p[2] * 11)) * 0.6 + ss(0.24, 0.32, p[1]) * 0.25), jam = g.fills.map(f => C(filling(f)!.jam)), low = mix(jam[0], jam[jam.length - 1], 0.5)
  s.lathe([[0, 0], [0.33, 0], [0.36, 0.01], [0.45, 0.15], [0.49, 0.165], [0.485, 0.18], [0.4, 0.17]], C('#f2ece0'), { nu: 48, nv: 18, s: [0.8, 0, 0, 0] }); s.surface({ nu: 48, nv: 6, close: true, s: [0.9, 0.1, 0, 0], c: (_u, _v, p) => mix(low, C('#1a0508'), 0.35 * n3(p[0] * 16, 2, p[2] * 16)), p: (u, v) => { const q = (1 - v) * 0.44, A = u * TAU; return [Math.sin(A) * q, 0.175 + 0.035 * v + 0.012 * n3(Math.sin(A) * q * 22, 1, Math.cos(A) * q * 22), Math.cos(A) * q] } })
  for (let i = 0; i < 34; i++) { const r = 0.4 * Math.sqrt((i + 0.5) / 34), A = i * 2.39996; piece(s, plain(g.fills[i % g.fills.length]), at(Math.sin(A) * r, 0.16 + 0.03 * (1 - (r / 0.45) ** 2), Math.cos(A) * r, 0.3, i, 0), i) }
  const D = [-0.3, -0.15, 0, 0.15, 0.3]; for (let k = 0; k < 2; k++) D.forEach((d, i) => { const half = Math.sqrt(R * R - d * d) * 1.0; s.with(at(0, 0, 0, 0, 0.5 + k * Math.PI / 2, 0), () => s.surface({ nu: s.seg(44, 10), nv: 8, s: [0.3, 0, 0, 0], c: bake, p: (u, v) => { const t = (u * 2 - 1) * half, A = v * TAU; let y = 0.215 + 0.045 * (1 - (t * t + d * d) / (R * R)); D.forEach((e, j) => { y += (((i + j + k) & 1) ? 0.02 : -0.006) * Math.exp(-(((t - (k ? -e : e)) / 0.042) ** 2)) }); return [t, y + Math.sin(A) * 0.012, d + Math.sign(Math.cos(A)) * Math.abs(Math.cos(A)) ** 0.4 * 0.046] } })) })
  s.surface({ nu: 168, nv: 12, close: true, s: [0.28, 0, 0, 0], c: bake, p: (u, v) => { const A = u * TAU, w = Math.cos(A * 28), B = v * TAU, r = R + 0.004 + Math.cos(B) * 0.042 + w * 0.014; return [Math.sin(A) * r, 0.2 + Math.sin(B) * 0.026 + w * 0.009, Math.cos(A) * r] } })
}
const MAKE: Partial<Record<string, (s: Sculpt, g: Good) => void>> = { boule, tart, pie, focaccia, plait, melon: bunsOf, steamed: bunsOf, flat: flatOf, jar }
const made = new Map<string, THREE.BufferGeometry>()
export function buildGood(id: string, g: Good, detail = 1) {
  const k = `${id}:${detail}`; let q = made.get(k); if (!q) { const s = new Sculpt(detail); (MAKE[g.r.form] ?? boule)(s, g); made.set(k, q = s.geometry()) }
  const m = new THREE.Mesh(q, plantMat); m.castShadow = m.receiveShadow = true; return new THREE.Group().add(m)
}
