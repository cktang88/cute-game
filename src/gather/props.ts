/** Garden joinery and stonework, sculpted with worn edges. */
import * as THREE from 'three'
import { at, C, hash1, mix, mul, n3, ring, Sculpt, ss, TAU, type P3, type RGB, type Surf } from './geo.ts'
import { gemMat, plantMat } from './materials.ts'
export const dull: Surf = [0.08, 0, 0, 0], glaze: Surf = [0.85, 0, 0, 0], iron: Surf = [0.6, 0, 0, 0.8]
export const OAK: [RGB, RGB] = [C('#8a6745'), C('#cfa676')], GREY: [RGB, RGB] = [C('#8d8475'), C('#c6baa6')], PAINT: [RGB, RGB] = [C('#3f7a74'), C('#6fae9f')], ROSE: [RGB, RGB] = [C('#a8584a'), C('#d98a72')]
/** A hand-planed board along +x, centred, with softened arrises, grain, knots and a slight warp. */
export function plank(s: Sculpt, m: THREE.Matrix4, L: number, h: number, w: number, c = OAK, seed = 0, o: { moss?: number; round?: number; worn?: RGB } = {}) {
  const rd = o.round ?? 0.18, nv = Math.max(7, s.seg(7 + L * 5))
  return s.surface({
    nu: 16, nv, close: true, m, s: dull,
    p: (u, v) => {
      const j = Math.round(v * nv), e = Math.min(j, nv - j), sd = j < nv / 2 ? -1 : 1, x = e < 2 ? sd * L / 2 : e === 2 ? sd * (L / 2 - Math.min(0.012, L * 0.05)) : ((j - 2) / (nv - 4) - 0.5) * (L - 0.024), end = e === 0 ? 0 : e === 1 ? 0.9 : 1, a = u * TAU + 0.196, pw = rd + 0.06, sq = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), pw * 1.6), wob = 1 + 0.05 * (n3(v * L * 2.2 + seed, u * 3, 1) - 0.5), k = Math.min(h, w) * 0.5
      return [x, sq(Math.cos(a)) * (e === 0 ? 0 : h / 2 - (1 - end) * k) * wob + Math.sin(v * 3 + seed) * 0.004 * L, sq(Math.sin(a)) * (e === 0 ? 0 : w / 2 - (1 - end) * k) * wob]
    },
    c: (u, v, p) => { const g = n3(p[0] * 1.6 + seed, p[1] * 22, p[2] * 22), k = n3(p[0] * 3 + seed * 3, p[1] * 5, p[2] * 5), e = Math.abs(Math.cos(u * TAU * 2 + 0.39)); let q = mix(mul(c[0], 0.85), c[1], g * 0.75 + ss(0.55, 0.05, e) * 0.35); q = mix(q, mul(c[0], 0.45), ss(0.76, 0.86, k) * 0.7 + (Math.min(v, 1 - v) < 1.5 / nv ? 0.2 : 0)); if (o.worn) q = mix(q, o.worn, ss(0.6, 0.8, n3(p[0] * 7, p[1] * 9 + seed, p[2] * 9)) * 0.8); return mix(q, C('#7f9a45'), (o.moss ?? 0) * ss(0.45, 0.7, n3(p[0] * 4 + seed, p[1] * 6, p[2] * 6))) },
  })
}
export const post = (s: Sculpt, m: THREE.Matrix4, H: number, w: number, c = OAK, seed = 0, o = {}) => plank(s, m.clone().multiply(at(0, H / 2, 0, 0, 0, Math.PI / 2)), H, w, w, c, seed, o)
export const stone = (s: Sculpt, m: THREE.Matrix4, r: number, k: number, a = C('#8d8a84'), b = C('#bdb6a8'), moss = 0.5) => s.ball(r, (_u, v, p) => mix(mix(a, b, n3(p[0] * 7 + k, p[1] * 7, p[2] * 7)), C('#7d9c48'), moss * ss(0.55, 0.95, v) * ss(0.35, 0.6, n3(p[0] * 5, p[2] * 5, k))), { nu: 14, nv: 9, m, s: dull, f: (x, y, z) => { const q = Math.pow(Math.abs(x) ** 3.2 + Math.abs(y) ** 3.2 + Math.abs(z) ** 3.2, -1 / 3.2); return q * (0.92 + 0.16 * n3(x * 2 + k, y * 2, z * 2)) } })
export const BW = 2.2, BL = 4.3, BH = 0.34
/** Raised bed, origin on the ground at its centre, long side along z. */
export function bedModel(seed: number, d = 1) {
  const s = new Sculpt(d), hx = BW / 2, hz = BL / 2
  for (const q of [-1, 1]) { for (let i = 0; i < 2; i++) { plank(s, at(q * hx, 0.09 + i * 0.165, 0, 0, Math.PI / 2, 0), BL, 0.16, 0.075, OAK, seed + i + q * 3, { moss: i ? 0.15 : 0.55 }); plank(s, at(0, 0.09 + i * 0.165, q * hz), BW, 0.16, 0.075, OAK, seed + 9 + i + q, { moss: i ? 0.15 : 0.55 }) }; for (const e of [-1, 1]) { post(s, at(q * hx, -0.08, e * hz), 0.55, 0.13, OAK, seed + q + e * 4, { moss: 0.3 }) } plank(s, at(q * (hx + 0.012), 0.345, 0, 0, Math.PI / 2, 0), BL - 0.1, 0.035, 0.15, [C('#94724c'), C('#d9b380')], seed + 20 + q) }
  return s.geometry()
}
/** Soil per plot so it can change when tilled and wet. 1 x 1 m tile with furrows. */
export function soilModel(tilled: boolean, d = 1) {
  const s = new Sculpt(d), h = (x: number, z: number) => tilled ? 0.045 * Math.sin(x * 19) * ss(0.5, 0.4, Math.abs(x)) + 0.03 * n3(x * 9, z * 9, 2) + 0.04 * (1 - (x * x + z * z) * 1.6) : 0.05 * n3(x * 4, z * 4, 5) - 0.012
  s.surface({ nu: s.seg(26, 10), nv: s.seg(26, 10), s: [0.05, 0, 0, 0], p: (u, v) => { const x = (u - 0.5) * 1.03, z = (0.5 - v) * 1.03; return [x, h(x, z), z] }, c: (_u, _v, p) => { const g = n3(p[0] * 16, p[1] * 30, p[2] * 16); return tilled ? mix(C('#4a2f20'), C('#8a5d3c'), g * 0.7 + ss(-0.02, 0.09, p[1]) * 0.4) : mix(C('#7b6242'), C('#a38b5c'), g) } })
  for (let i = 0; i < (tilled ? 16 : 13); i++) { const x = (hash1(i) - 0.5) * 0.92, z = (hash1(i + 40) - 0.5) * 0.92, r = 0.014 + hash1(i + 9) * 0.02; if (tilled || i < 4) s.ball(r, mix(C('#5a3a26'), C('#a07a54'), hash1(i + 3)), { nu: 6, nv: 5, m: at(x, h(x, z) + r * 0.4, z), s: dull }); else { for (let k = 0; k < 5; k++) s.leaf({ m: at(x, h(x, z), z).multiply(ring(k * 1.3, 0, 0, 0.5)), len: 0.1 + hash1(k + i) * 0.07, w: 0.014, bend: 0.8, c: C('#5c8f3a'), c2: C('#a9cf5a'), veins: 0, nu: 2, nv: 4 }) } }
  if (!tilled) for (let i = 0; i < 7; i++) { // self-sown clover and speedwell, so a resting bed still looks alive
    const x = (hash1(i + 70) - 0.5) * 0.8, z = (hash1(i + 90) - 0.5) * 0.8, y = h(x, z), n = 5 + Math.floor(hash1(i + 3) * 4)
    for (let k = 0; k < n; k++) { const a = k * 2.4 + i, r = 0.02 + 0.085 * Math.sqrt(k / n), e = 0.035 + hash1(k + i * 9) * 0.035; for (let q = 0; q < 3; q++) s.leaf({ m: at(x + Math.sin(a) * r, y + e, z + Math.cos(a) * r).multiply(ring(q * 2.09 + a, 0, 0, 1.25)), len: 0.05, w: 0.021, bend: 0.3, tip: 0.6, belly: 1.3, c: C('#3f7d38'), c2: C('#8fc25a'), vein: 0.4, veins: 0, nu: 2, nv: 3 }) }
    if (i % 2) for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, o = at(x + Math.sin(a) * 0.05, y + 0.08 + hash1(k + i) * 0.03, z + Math.cos(a) * 0.05); for (let q = 0; q < 5; q++) s.leaf({ m: o.clone().multiply(ring(q * 1.257, 0, 0, 1.2)), len: 0.026, w: 0.012, bend: -0.4, tip: 0.5, belly: 1.4, c: C('#f4f0ff'), c2: i % 4 === 1 ? C('#6f8fe0') : C('#f0a9c4'), veins: 0, vein: 0, nu: 2, nv: 3 }) }
  }
  return s.geometry()
}
/** Pegged string where a bed could go. */
export function pegsModel() {
  const s = new Sculpt(1), hx = BW / 2, hz = BL / 2, P: P3[] = [[-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz], [-hx, 0, hz]]
  P.forEach((p, i) => { post(s, at(p[0], -0.08, p[2], 0.05 * (i - 1), i, 0.06), 0.42, 0.06, OAK, i); const q = P[(i + 1) % 4]; s.tube([[p[0], 0.27, p[2]], [(p[0] + q[0]) / 2, 0.2, (p[2] + q[2]) / 2], [q[0], 0.27, q[2]]], 0.009, C('#efe2c0'), { nu: 5, nv: 10 }); s.tube([[p[0], 0.25, p[2]], [p[0], 0.29, p[2]]], 0.04, C('#efe2c0'), { nu: 8, nv: 3 }) })
  return s.geometry()
}
export function canModel() {
  const s = new Sculpt(1), a = C('#3f7f7a'), b = C('#7fc0b0'), brass = C('#c9973c')
  s.lathe([[0, 0], [0.15, 0.0], [0.165, 0.02], [0.155, 0.13], [0.135, 0.26], [0.14, 0.275], [0.12, 0.275], [0.115, 0.24], [0, 0.23]], (u, v, p) => mix(mix(a, b, v), C('#c8a487'), ss(0.72, 0.85, n3(p[0] * 16, p[1] * 16, p[2] * 16)) * 0.5 + v * 0), { nu: 30, nv: 24, s: [0.75, 0, 0, 0.25] })
  s.tube([[0, 0.05, 0.14], [0, 0.13, 0.27], [0, 0.27, 0.4]], t => 0.036 - t * 0.014, a, { nu: 12, nv: 10, s: [0.75, 0, 0, 0.25] }); s.lathe([[0.02, 0], [0.065, 0.045], [0.068, 0.055], [0, 0.065]], brass, { nu: 18, nv: 8, s: iron, m: at(0, 0.265, 0.39, 0.9, 0, 0) })
  s.tube([[0, 0.24, -0.13], [0, 0.42, -0.14], [0, 0.45, 0.02], [0, 0.27, 0.12]], 0.015, brass, { nu: 9, nv: 20, s: iron }); return s.geometry()
}
const parts = (...g: [Sculpt, THREE.Material?][]) => { const o = new THREE.Group(); for (const [s, m] of g) if (s.pos.length) { const k = new THREE.Mesh(s.geometry(), m ?? plantMat); k.castShadow = k.receiveShadow = true; o.add(k) } return o }
const shingles = (s: Sculpt, m: THREE.Matrix4, W: number, L: number, rows: number, seed: number) => s.with(m, () => { const n = Math.round(W / 0.2); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const h = hash1(seed + r * 31 + i * 7), w = W / n; plank(s, at(-W / 2 + (i + 0.5 + (r % 2) * 0.5 - 0.25) * w, 0.03 + r * 0.006, L / 2 - (r + 0.5) * L / rows, 0.13, Math.PI / 2 + (h - 0.5) * 0.09, 0), L / rows * 1.4, 0.026, w * 0.93, h > 0.8 ? [C('#6f7f58'), C('#a9b27a')] : [mix(C('#7a4a3a'), C('#9a5f45'), h), mix(C('#c08262'), C('#d9a27a'), h)], h * 50, { moss: 0.35 * (r / rows) }) } })
/** Tool shed, 2.6 x 2.1 m, door facing +z. */
export function shedModel() {
  const s = new Sculpt(0.6), W = 2.6, D = 2.1, H = 1.95, g = new Sculpt(1)
  for (let i = 0; i < 9; i++) { const x = -W / 2 + (i + 0.5) * W / 9, top = H + 0.72 * (1 - Math.abs(x) / (W / 2)); for (const q of [-1, 1]) { if (q === 1 && Math.abs(x) < 0.5) { post(s, at(x, 1.62, q * D / 2), top - 1.62, 0.05, PAINT, i); continue } plank(s, at(x, top / 2, q * D / 2, 0, 0, Math.PI / 2), top, W / 9 * 0.97, 0.05, PAINT, i + q * 9, { moss: 0.12, worn: C('#c9bfa2') }) } }
  for (let i = 0; i < 8; i++) for (const q of [-1, 1]) plank(s, at(q * W / 2, H / 2, -D / 2 + (i + 0.5) * D / 8, 0, Math.PI / 2, 0).multiply(at(0, 0, 0, 0, 0, Math.PI / 2)), H, D / 8 * 0.97, 0.05, PAINT, i + q * 20, { moss: 0.12, worn: C('#c9bfa2') })
  for (const x of [-1, 1]) for (const z of [-1, 1]) post(s, at(x * W / 2, -0.1, z * D / 2), H + 0.12, 0.13, [C('#d8cdb0'), C('#f3ead2')], x + z)
  for (let i = 0; i < 4; i++) plank(s, at(-0.33 + i * 0.22, 0.8, D / 2 + 0.03, 0, 0, Math.PI / 2), 1.56, 0.21, 0.05, ROSE, i, { worn: C('#e8cfae') }); for (const y of [0.35, 1.25]) plank(s, at(0, y, D / 2 + 0.07), 0.86, 0.12, 0.035, ROSE, y); plank(s, at(0, 0.8, D / 2 + 0.07, 0, 0, 0.83), 1.12, 0.1, 0.03, ROSE, 4)
  s.tube([[0.3, 0.72, D / 2 + 0.08], [0.32, 0.8, D / 2 + 0.13], [0.3, 0.88, D / 2 + 0.08]], 0.017, C('#39383a'), { s: iron }); for (const q of [-1, 1]) plank(s, at(q * 0.5, 0.82, D / 2 + 0.05, 0, 0, Math.PI / 2), 1.7, 0.1, 0.07, [C('#d8cdb0'), C('#f3ead2')], q); plank(s, at(0, 1.66, D / 2 + 0.06), 1.16, 0.11, 0.08, [C('#d8cdb0'), C('#f3ead2')], 3)
  const sl = Math.atan2(0.86, W / 2 + 0.22), len = Math.hypot(0.86, W / 2 + 0.22) + 0.06
  for (const q of [-1, 1]) shingles(s, at(q * (W / 4 + 0.11), H + 0.38, 0, 0, q > 0 ? Math.PI / 2 : -Math.PI / 2, 0).multiply(at(0, 0, 0, sl, 0, 0)), D + 0.44, len, 7, q * 13)
  s.tube([[0, H + 0.86, -D / 2 - 0.26], [0, H + 0.83, 0], [0, H + 0.86, D / 2 + 0.26]], 0.07, (_u, v) => mix(C('#8a5a48'), C('#b98a6a'), n3(v * 20, 1, 1)), { nu: 10, nv: 12, s: dull })
  s.surface({ nu: 1, nv: 1, s: dull, p: (u, v) => [(u - 0.5) * W * 0.97 * (1 - v * 0.98), H - 0.1 + v * 0.8, -D / 2 + 0.06], c: PAINT[0] }); s.surface({ nu: 1, nv: 1, s: dull, p: (u, v) => [(u - 0.5) * W * 0.97 * (1 - v * 0.98), H - 0.1 + v * 0.8, D / 2 - 0.06], c: mul(PAINT[0], 0.8) })
  // window with a warm pane, a sill, and tools that live outside
  plank(s, at(W / 2 + 0.05, 1.2, 0.05, 0, Math.PI / 2, 0), 0.86, 0.09, 0.16, OAK, 5); for (const [y, l] of [[1.62, 0.74], [1.42, 0.7]]) plank(s, at(W / 2 + 0.04, y, 0.05, 0, Math.PI / 2, 0), l, y > 1.5 ? 0.08 : 0.035, 0.05, [C('#d8cdb0'), C('#f3ead2')], y); for (const z of [-0.3, 0.05, 0.4]) post(s, at(W / 2 + 0.04, 1.22, z), 0.42, z === 0.05 ? 0.035 : 0.06, [C('#d8cdb0'), C('#f3ead2')], z)
  g.surface({ nu: 2, nv: 2, s: [0.9, 0, 0.5, 0], p: (u, v) => [W / 2 + 0.03, 1.24 + v * 0.38, 0.38 - u * 0.68], c: (_u, v) => mix(C('#c98a3c'), C('#ffe0a0'), v) })
  const tool = (x: number, z: number, lean: number, f: () => void) => s.with(at(x, 0, z, lean, Math.PI / 2, 0), () => { s.tube([[0, 0.3, 0], [0.01, 0.9, 0], [0, 1.45, 0]], 0.022, (_u, v) => mix(OAK[0], OAK[1], v), { s: dull }); f() })
  tool(W / 2 + 0.34, -0.55, -0.16, () => s.leaf({ m: at(0, 0.36, 0, Math.PI, 0, 0), len: 0.36, w: 0.13, tip: 0.35, belly: 0.8, fold: 0.1, c: C('#6b7076'), c2: C('#b9c0c4'), veins: 0, vein: 0, s: iron })); tool(W / 2 + 0.36, -0.8, -0.18, () => { for (let i = -3; i <= 3; i++) s.tube([[i * 0.05, 0.3, 0], [i * 0.055, 0.2, 0.05], [i * 0.055, 0.1, 0.03]], 0.008, C('#7a8086'), { nu: 5, s: iron }); plank(s, at(0, 0.3, 0), 0.4, 0.04, 0.035, OAK, 2) })
  return parts([s], [g])
}
export function buttModel() {
  const s = new Sculpt(0.8), w = new Sculpt(1), R = 0.42, H = 0.95; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; s.surface({ nu: 6, nv: 12, s: dull, p: (u, v) => { const q = a + (u - 0.5) * TAU / 16 * 0.97, r = R * (0.9 + 0.14 * Math.sin(v * Math.PI)) + 0.012 * Math.sin(u * Math.PI); return [Math.sin(q) * r, v * H, Math.cos(q) * r] }, c: (u, v, p) => mix(mix(OAK[0], OAK[1], n3(p[0] * 9 + i, p[1] * 1.5, p[2] * 9)), C('#6f8c42'), ss(0.35, 0, v) * 0.6 + (Math.abs(u - 0.5) > 0.42 ? 0.2 : 0)) }) }
  for (const y of [0.12, 0.47, 0.83]) { const r = R * (0.9 + 0.14 * Math.sin(y / H * Math.PI)) + 0.016; s.surface({ nu: 36, nv: 3, close: true, s: iron, p: (u, v) => [Math.sin(u * TAU) * (r + 0.006 * Math.sin(v * Math.PI)), y - 0.03 + v * 0.06, Math.cos(u * TAU) * (r + 0.006 * Math.sin(v * Math.PI))], c: (_u, v, p) => mix(C('#4a4c50'), C('#96694a'), n3(p[0] * 12, v, p[2] * 12) * 0.8) }) }
  w.lathe([[R * 0.9, H - 0.09], [R * 0.45, H - 0.088], [0, H - 0.09]], (_u, v) => mix(C('#2f6f7c'), C('#7fc4c8'), v), { nu: 28, nv: 6, s: [1, 0, 0, 0.35] }); w.leaf({ m: at(0.12, H - 0.08, 0.1, Math.PI / 2, 1, 0), len: 0.2, w: 0.07, bend: 0.2, c: C('#c98a34'), c2: C('#eabf5a') })
  s.tube([[0, 0.2, 0.42], [0, 0.2, 0.52], [0, 0.16, 0.53]], 0.024, C('#c9973c'), { s: iron, nu: 9 }); return parts([s], [w])
}
/** Low woven-hazel fence run between two points, and a round-topped gate. */
export function fenceModel(run: { a: [number, number]; b: [number, number] }[], y: (x: number, z: number) => number) {
  const s = new Sculpt(0.7); let k = 0
  for (const { a, b } of run) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 0.62)); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, h = 0.74 + hash1(k++) * 0.16; s.tube([[x, y(x, z) - 0.12, z], [x + 0.015, y(x, z) + h * 0.5, z], [x, y(x, z) + h, z + 0.02]], t2 => 0.036 - t2 * 0.008, (_u, v) => mix(C('#6b5136'), C('#c2a478'), v), { nu: 7, nv: 5, s: dull }) } for (let r = 0; r < 8; r++) { const p: P3[] = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, o = Math.sin(i * Math.PI / 2 + r * Math.PI) * 0.045, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; p.push([x + nx * o, y(x, z) + 0.09 + r * 0.076 + 0.02 * Math.sin(i * 1.3 + r * 2), z + nz * o]) } s.tube(p, 0.026, (_u, v) => mix(mix(C('#7c5f40'), C('#b8925f'), hash1(r + k)), C('#d9bd8a'), n3(v * 30, r, 1) * 0.5), { nu: 4, nv: Math.round(n * 2.6), s: dull }) } }
  return s.geometry()
}
export function gateModel() {
  const s = new Sculpt(0.8), W = 1.5 // arch along x, opening at the centre
  for (const q of [-1, 1]) { post(s, at(q * W / 2, -0.15, 0), 2.2, 0.13, OAK, q, { moss: 0.3 }); post(s, at(q * W / 2, -0.15, -0.5), 2.2, 0.1, OAK, q + 5, { moss: 0.3 }); for (let i = 0; i < 5; i++) plank(s, at(q * W / 2, 0.5 + i * 0.36, -0.25, 0, Math.PI / 2, 0), 0.5, 0.04, 0.03, OAK, i + q) }
  for (const z of [0, -0.5]) s.tube([[-W / 2 - 0.05, 1.98, z], [-W * 0.32, 2.42, z], [0, 2.58, z], [W * 0.32, 2.42, z], [W / 2 + 0.05, 1.98, z]], 0.05, (_u, v) => mix(OAK[0], OAK[1], n3(v * 14, z, 0)), { nu: 8, nv: 24, s: dull }); for (let i = 0; i < 7; i++) { const a = -1.15 + i * 0.383; plank(s, at(Math.sin(a) * W * 0.56, 2.0 + Math.cos(a) * 0.58, -0.25, 0, Math.PI / 2, 0), 0.62, 0.045, 0.045, OAK, i) }
  // roses over the arch
  for (let i = 0; i < 230; i++) { const t = hash1(i), sd = hash1(i + 300), q = t * 2 - 1, up = Math.abs(q) < 0.62; let x: number, y: number; if (up) { const a = q / 0.62 * 1.35; x = Math.sin(a) * W * 0.58; y = 2.02 + Math.cos(a) * 0.62 } else { x = Math.sign(q) * W * 0.54; y = 2.05 - (Math.abs(q) - 0.62) / 0.38 * 1.75 } const p: P3 = [x + (hash1(i + 50) - 0.5) * 0.22, y + (hash1(i + 90) - 0.5) * 0.2, -0.25 + (sd - 0.5) * 0.75], bl = i % 5 === 0
    if (bl) for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) s.leaf({ m: at(p[0] * 1.05, p[1] + 0.05, p[2] + 0.08, (sd - 0.5) * 1.8 + 0.4, hash1(i + 7) * 6, 0).multiply(ring(k / 5 * TAU + r * 0.6, 0, 0, 1.25 - r * 0.6)), len: 0.1 - r * 0.025, w: 0.052 - r * 0.012, bend: -0.8, tip: 0.5, belly: 1.4, c: C('#e2788c'), c2: mix(C('#ffd9d6'), C('#f7a9a4'), sd), veins: 0, vein: 0, nu: 2, nv: 5, s: [0.1, 0.9, 0, 0] })
    else for (let k = -1; k <= 1; k++) s.leaf({ m: at(...p, 1.1, hash1(i + 11) * 6.28 + k * 0.8, 0), len: 0.15, w: 0.05, bend: 0.8, c: mix(C('#33673a'), C('#5f9a3f'), sd), c2: C('#a3cb58'), veins: 0, nu: 2, nv: 5, s: [0.3, 0.8, 0, 0] }) }
  return parts([s])
}
/** Display stands. top = height items stand at. */
export const STANDS: Record<'plinth' | 'shelf' | 'jar' | 'crate', { top: number; build: () => THREE.Object3D }> = {
  plinth: { top: 0.86, build: () => { const s = new Sculpt(0.9), c = (_u: number, v: number, p: P3): RGB => mix(mix(C('#a39c8e'), C('#d9d2c2'), n3(p[0] * 9, p[1] * 9, p[2] * 9)), C('#7f9a4a'), ss(0.3, 0, v) * 0.5 * ss(0.4, 0.6, n3(p[0] * 6, p[1] * 6, p[2] * 6)) + ss(0.62, 0.75, n3(p[0] * 5, 2, p[2] * 5)) * 0.2); s.lathe([[0, -0.05], [0.36, -0.05], [0.37, 0.07], [0.32, 0.1], [0.27, 0.16], [0.215, 0.24], [0.2, 0.5], [0.215, 0.66], [0.29, 0.73], [0.34, 0.75], [0.345, 0.84], [0.31, 0.86], [0, 0.86]], c, { nu: 40, nv: 48, s: dull, bump: (a, t) => 1 + 0.03 * Math.cos(a * 12) * ss(0.36, 0.42, t) * ss(0.64, 0.58, t) }); return parts([s]) } },
  crate: { top: 0.42, build: () => { const s = new Sculpt(0.8); for (let i = 0; i < 4; i++) plank(s, at(0, 0.39, -0.24 + i * 0.16), 0.74, 0.04, 0.145, GREY, i); for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) { plank(s, at(0, 0.08 + i * 0.125, q * 0.3), 0.74, 0.11, 0.03, GREY, i + q * 7); plank(s, at(q * 0.35, 0.08 + i * 0.125, 0, 0, Math.PI / 2, 0), 0.6, 0.11, 0.03, GREY, i + q * 11) } for (const e of [-1, 1]) post(s, at(q * 0.34, -0.03, e * 0.29), 0.43, 0.06, GREY, q + e) } return parts([s]) } },
  shelf: { top: 0.78, build: () => { const s = new Sculpt(0.8); for (let i = 0; i < 3; i++) plank(s, at(0, 0.75, -0.19 + i * 0.19), 3.4, 0.055, 0.18, OAK, i, { moss: 0.1 }); for (const x of [-1.35, 1.35]) for (const z of [-0.2, 0.2]) post(s, at(x, -0.1, z, 0, 0, x * 0.04), 0.86, 0.1, OAK, x + z, { moss: 0.3 }); plank(s, at(0, 0.25, 0), 2.9, 0.045, 0.36, OAK, 8); plank(s, at(0, 0.66, 0.23), 2.8, 0.09, 0.04, OAK, 9)
    for (let i = 0; i < 7; i++) { const x = -1.15 + i * 0.37 + hash1(i) * 0.08, r = 0.1 + hash1(i + 2) * 0.05, h = 0.15 + hash1(i + 4) * 0.1; s.lathe([[0, 0], [r * 0.72, 0], [r, h * 0.85], [r * 1.12, h * 0.88], [r * 1.1, h], [r * 0.9, h], [r * 0.85, h * 0.8], [0, h * 0.78]], (_u, v, p) => v > 0.86 ? C('#4a3222') : mix(mix(C('#b5613e'), C('#dc9468'), n3(p[0] * 9, p[1] * 9, p[2] * 9)), C('#e9dcc6'), ss(0.65, 0.8, n3(p[0] * 7, p[1] * 7 + i, p[2] * 7)) * 0.5), { nu: 20, nv: 18, s: dull, m: at(x, 0.275, (hash1(i + 6) - 0.5) * 0.1, 0, 0, i === 3 ? 0.1 : 0) }); if (i % 2) for (let k = 0; k < 7; k++) s.leaf({ m: at(x, 0.275 + h * 0.8, 0).multiply(ring(k * 2.4, 0.01, 0, 0.6 + hash1(k) * 0.5)), len: 0.17, w: 0.04, bend: 0.8, c: C('#4c8a4a'), c2: C('#b2d668'), nv: 6, nu: 2, veins: 0, s: [0.3, 0.8, 0, 0] }) } return parts([s]) } },
  jar: { top: 0.05, build: () => { const g = new THREE.Group(), gl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.0], [0.17, 0.0], [0.2, 0.03], [0.205, 0.32], [0.16, 0.39], [0.155, 0.44]].map(p => new THREE.Vector2(...p as [number, number])), 32), glass); gl.renderOrder = 2; const s = new Sculpt(0.9); s.lathe([[0, 0.43], [0.165, 0.43], [0.175, 0.45], [0.17, 0.5], [0.1, 0.525], [0, 0.53]], (_u, v, p) => mix(C('#a47c50'), C('#dcb98a'), n3(p[0] * 20, p[1] * 20, p[2] * 20) + v * 0.1), { nu: 24, nv: 12, s: dull }); s.tube(Array.from({ length: 13 }, (_, i) => [Math.sin(i / 12 * TAU) * 0.165, 0.415 + 0.004 * Math.sin(i), Math.cos(i / 12 * TAU) * 0.165] as P3), 0.011, C('#b98a56'), { nu: 6, nv: 30 }); g.add(gl, parts([s])); return g } },
}
const glass = new THREE.MeshPhysicalMaterial({ color: '#dff2ee', transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 })
export function signModel() { const s = new Sculpt(0.9); post(s, at(0, -0.12, 0, 0, 0, 0.03), 0.95, 0.075, OAK, 1); plank(s, at(0, 0.72, 0.05, 0, 0, -0.03), 0.62, 0.3, 0.04, [C('#c4a070'), C('#ead0a0')], 3); s.leaf({ m: at(-0.02, 0.62, 0.078, 0, 0, 0.3), len: 0.2, w: 0.07, bend: 0.05, c: C('#4d8a44'), c2: C('#86bb52'), nv: 8 }); s.tube([[0.07, 0.6, 0.078], [0.06, 0.7, 0.08], [0.09, 0.8, 0.078]], 0.008, C('#3f6a3a')); return parts([s]) }
export { gemMat, parts as groupOf }
