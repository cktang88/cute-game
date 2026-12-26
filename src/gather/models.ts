/** Every wild and grown thing, sculpted. Each model is one or two shared geometries, so a hundred cost what one costs. */
import * as THREE from 'three'
import type { ItemDef } from '../core/types.ts'
import { at, C, coarse, GOLDEN, hash1, mix, mul, n3, ring, Sculpt, ss, TAU, type P3, type RGB, type Surf } from './geo.ts'
import { loaf, sack, sheaf } from './grain.ts'
import { moonMelon, primrose } from './dusk.ts'
import { meadowModels } from './meadowmodels.ts'
import { cherryItem, honeyItem, teaItem } from './cups.ts'
import { fruitGeometry, NEW_FRUIT } from '../bake/fruit.ts'
import { gemMat, goldMat, hanging, plantMat, plantWindMat } from './materials.ts'

const G1 = C('#6fa53c'), G2 = C('#a9cf5a'), DG = C('#3f7a3a'), STEM = C('#7fa648'), BARK = C('#6b4a30'), BARK2 = C('#a07a52')
const skin: Surf = [0.8, 0.12, 0, 0], leafS: Surf = [0.35, 0.75, 0, 0], pet: Surf = [0.12, 0.95, 0, 0], mat: Surf = [0.1, 0.05, 0, 0]
const an = (a: number, b: number) => Math.cos(a - b) * 0.5 + 0.5
type B = (s: Sculpt, j: Sculpt) => void
/** Palette of a flower: petal base, petal tip, heart. Cross-breeds pass their own. */
/** outer, inner, centre; a fourth entry marks a garden cross, which grows a different shape of petal */
export type Pal = [string, string, string, 'cross'?]

// ------------------------------------------------------------ shared parts
const twigLeaf = (s: Sculpt, m: THREE.Matrix4, len = 0.4, c = G1, c2 = G2, w = 0.26) => s.leaf({ m, len, w: w * len / 0.55, bend: 0.8, fold: 0.35, c, c2, veins: 6, nv: 14, s: leafS })
const calyx = (s: Sculpt, y: number, r: number, n: number, len: number, t: number, c = G1, c2 = G2, w = 0.3) => { for (let i = 0; i < n; i++) s.leaf({ m: ring(i / n * TAU, r, y, t + (hash1(i) - 0.5) * 0.3), len, w: len * w, bend: -0.7, fold: 0.2, c, c2, veins: 0, nv: 6, nu: 4, s: leafS }) }
const drupes = (s: Sculpt, n: number, R: [number, number], r: number, a: RGB, b: RGB, sf: Surf, m: THREE.Matrix4) => s.with(m, () => {
  s.ball(R[0] * 0.93, mul(a, 0.4), { nu: 14, nv: 10, m: at(0, 0, 0, 0, 0, 0, [1, R[1] / R[0], 1]) })
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), t = i * GOLDEN, tp = 1 - 0.22 * ss(0.2, -1, y), h = hash1(i * 3 + n), c = mix(a, b, h * 0.75 + ss(-1, 1, y) * 0.25)
    s.ball(r * (0.9 + h * 0.2) * tp, (_u, v) => mix(mul(c, 0.62), mix(c, [1, 0.9, 0.85], 0.12), v), { nu: 10, nv: 7, s: sf, m: at(Math.sin(t) * q * R[0] * tp, y * R[1], Math.cos(t) * q * R[0] * tp) })
  }
})
const dew = (s: Sculpt, m: THREE.Matrix4, r = 0.02) => { if (s.d > 0.6) s.ball(r, [0.78, 0.92, 0.95], { nu: 8, nv: 6, s: [1, 0.6, 0.12, 0], m }) }

// ------------------------------------------------------------ fruit
const apple: B = s => {
  const red = C('#c22a26'), deep = C('#7d1420'), gold = C('#e9b23c'), lime = C('#b9c24a')
  s.lathe([[0, -0.33], [0.1, -0.375], [0.22, -0.4], [0.38, -0.25], [0.475, 0.06], [0.43, 0.3], [0.27, 0.41], [0.12, 0.38], [0.045, 0.29], [0, 0.25]], (u, v, p) => {
    const a = u * TAU, st = n3(Math.sin(a) * 9, p[1] * 1.6, Math.cos(a) * 9), blush = an(a, 2.4)
    let c = mix(mix(red, deep, ss(0.15, -0.4, p[1]) * 0.6), gold, ss(0.55, 1, blush) * 0.65 * (0.5 + st)); c = mix(c, lime, ss(0.9, 1, v) * 0.9 + ss(0.06, 0, v) * 0.7)
    const sp = n3(p[0] * 26, p[1] * 26, p[2] * 26); return mix(c, C('#f6dca0'), ss(0.8, 0.9, sp) * 0.6 + ss(0.55, 0.85, st) * 0.16)
  }, { nu: 48, nv: 36, s: skin, bump: (a, t) => 1 + 0.028 * Math.cos(a * 5) * (1 - ss(0, 0.55, t)) + 0.012 * Math.cos(a * 2 + 1) })
  s.tube([[0, 0.26, 0], [0.015, 0.4, 0.01], [0.05, 0.52, 0.02], [0.1, 0.6, 0.02]], t => 0.02 + ss(0.8, 1, t) * 0.016, (_u, v) => mix(BARK, C('#8c7440'), v), { s: mat })
  twigLeaf(s, at(0.04, 0.46, 0.02, 1.15, 1.0, 0.2), 0.46); dew(s, at(0.24, 0.33, 0.28), 0.022); dew(s, at(0.31, 0.25, 0.29), 0.013)
}
const plum: B = s => {
  const a0 = C('#3d2266'), b0 = C('#8a3a78'), bloom = C('#a7a3d6')
  const one = (m: THREE.Matrix4, k: number) => s.with(m, () => {
    s.ball(0.36, (u, v, p) => mix(mix(a0, b0, an(u * TAU, k) * 0.7 * v + 0.1), bloom, ss(0.38, 0.72, n3(p[0] * 5 + k, p[1] * 5, p[2] * 5)) * 0.6 * ss(-0.2, 0.5, v)), { nu: 36, nv: 24, s: [0.55, 0.15, 0, 0], f: (x, y, z) => (1 + 0.13 * y * y) * (1 - 0.13 * Math.exp(-((Math.atan2(x, z) - 0.5) ** 2) * 26) * (1 - y * y * 0.6)) - 0.12 * ss(0.8, 1, y) })
  })
  one(at(-0.2, 0, 0, 0.1, 0.2, 0.18), 0.4); one(at(0.33, -0.05, 0.12, 0.1, 0.5, -0.24, 0.92), 2.2)
  s.tube([[-0.24, 0.32, 0], [-0.16, 0.52, 0], [0.02, 0.68, 0.0]], 0.018, BARK2, { s: mat }); s.tube([[0.37, 0.24, 0.12], [0.26, 0.5, 0.06], [0.02, 0.68, 0]], 0.018, BARK2, { s: mat }); s.tube([[-0.08, 0.72, 0], [0.02, 0.68, 0], [0.14, 0.69, -0.02]], 0.032, BARK, { s: mat })
  twigLeaf(s, at(0.03, 0.67, 0, 1.2, -1.2, 0), 0.42); twigLeaf(s, at(0.05, 0.67, 0, 1.3, 1.3, 0), 0.46, DG)
}
const pear: B = s => {
  const y0 = C('#cdb23c'), g = C('#9fae3e'), bl = C('#d8713c')
  s.with(at(0, 0, 0, 0, 0, -0.1), () => {
    s.lathe([[0, -0.38], [0.09, -0.42], [0.24, -0.42], [0.39, -0.24], [0.385, -0.02], [0.27, 0.2], [0.185, 0.38], [0.14, 0.5], [0.06, 0.55], [0, 0.53]], (u, v, p) => {
      const c = mix(mix(y0, g, ss(0.3, 0.9, v)), bl, ss(0.5, 1, an(u * TAU, 1.0)) * 0.72 * (1 - ss(0.5, 0.95, v)))
      return mix(mix(c, C('#8a6a2e'), ss(0.72, 0.85, n3(p[0] * 30, p[1] * 30, p[2] * 30)) * 0.55), C('#7a5a2c'), ss(0.72, 0.9, n3(p[0] * 7, p[1] * 7, p[2] * 7) * ss(0.6, 1, v) + ss(0.05, 0, v) * 0.8))
    }, { nu: 40, nv: 34, s: [0.6, 0.15, 0, 0], bump: (a, t) => 1 + 0.02 * Math.cos(a * 3 + t * 3) })
    s.tube([[0, 0.52, 0], [0.02, 0.66, 0], [0.09, 0.78, 0]], t => 0.022 + ss(0.75, 1, t) * 0.014, BARK, { s: mat }); twigLeaf(s, at(0.03, 0.68, 0, 1.0, 0.9, 0.1), 0.44)
  })
}
const berrySprig = (s: Sculpt, y: number) => { s.tube([[0, y, 0], [0.02, y + 0.16, 0], [-0.06, y + 0.3, -0.02]], 0.02, (_u, v) => mix(G1, C('#a45a48'), v), { s: mat }) }
const blackberry: B = s => {
  const sf: Surf = [1, 0.1, 0, 0], q = s.d > 0.6 ? 1 : s.d > 0.3 ? 0.75 : 0.45
  drupes(s, Math.round(46 * q), [0.27, 0.34], 0.082 / Math.sqrt(q), C('#231a3c'), C('#5a2352'), sf, at(-0.16, 0, 0.05, 0, 0, 0.14)); s.with(at(-0.2, 0, 0.05), () => { calyx(s, 0.33, 0.03, 6, 0.24, 1.35); berrySprig(s, 0.32) })
  drupes(s, Math.round(38 * q), [0.21, 0.26], 0.074 / Math.sqrt(q), C('#6d1c3c'), C('#c0393f'), sf, at(0.34, -0.09, -0.02, 0, 0, -0.2)); s.with(at(0.4, -0.08, -0.02, 0, 0, -0.1), () => { calyx(s, 0.24, 0.02, 6, 0.19, 1.35); s.tube([[0, 0.24, 0], [-0.14, 0.52, 0], [-0.6, 0.7, 0]], 0.017, G1, { s: mat }) })
  twigLeaf(s, at(-0.24, 0.6, 0, 1.1, 0.7, 0), 0.5, DG); twigLeaf(s, at(-0.26, 0.6, 0, 1.0, -1.1, 0), 0.42)
}
const strawberry: B = s => {
  const one = (m: THREE.Matrix4, h: number) => s.with(m, () => {
    const prof: [number, number][] = [[0, -0.46], [0.1, -0.42], [0.24, -0.2], [0.34, 0.06], [0.33, 0.24], [0.2, 0.34], [0, 0.36]]
    s.lathe(prof, (_u, v, p) => mix(mix(C('#c01528'), C('#e8382e'), n3(p[0] * 4 + h, p[1] * 4, p[2] * 4)), C('#f3c9a0'), ss(0.8, 1, v) * 0.75), { nu: 36, nv: 26, s: skin, bump: (a, t) => 1 + 0.02 * Math.sin(a * 3 + h) + 0.014 * Math.sin(t * 60) * Math.sin(a * 16) })
    for (let i = 0; i < (s.d > 0.6 ? 70 : s.d > 0.3 ? 26 : 12); i++) { const N = s.d > 0.6 ? 70 : s.d > 0.3 ? 26 : 12, t = (i + 1) / (N + 4), a = i * GOLDEN, k = Math.min(prof.length - 1.001, t * 5.0), q = Math.floor(k), f = k - q, r = prof[q][0] + (prof[q + 1][0] - prof[q][0]) * f, y = prof[q][1] + (prof[q + 1][1] - prof[q][1]) * f; s.ball(0.019, C('#f2cf6a'), { nu: 6, nv: 4, s: [0.6, 0, 0, 0], m: at(Math.sin(a) * r * 1.015, y, Math.cos(a) * r * 1.015, -0.3, a, 0, [0.75, 1.5, 0.55]) }) }
    calyx(s, 0.335, 0.03, 9, 0.29, 1.62, G1, G2, 0.27); s.tube([[0, 0.34, 0], [0.02, 0.48, 0], [0.09, 0.6, 0]], 0.022, STEM, { s: mat })
  })
  one(at(-0.14, 0, 0.04, 0.12, 0, 0.18), 0); if (!alone) one(at(0.36, -0.14, -0.05, 0, 0.6, -0.3, 0.7), 4)
}
const blueberry: B = s => {
  const one = (x: number, y: number, z: number, r: number, k: number) => s.with(at(x, y, z, 0.5 + hash1(k) * 0.5, hash1(k + 4) * 1.4 - 0.5, 0), () => {
    s.ball(r, (_u, v, p) => mix(mix(C('#2f3f86'), C('#5a3f86'), hash1(k)), C('#a9bbe8'), ss(0.35, 0.75, n3(p[0] * 8 + k, p[1] * 8, p[2] * 8)) * 0.62 + ss(0.8, 0.95, v) * 0.1), { nu: 26, nv: 18, s: [0.4, 0.1, 0, 0], f: (_x, yy) => 1 - 0.1 * yy * yy - ss(0.93, 1, yy) * 0.1 })
    for (let i = 0; i < 5; i++) s.leaf({ m: ring(i / 5 * TAU, r * 0.24, r * 0.82, 0.55), len: r * 0.34, w: r * 0.2, bend: 0.8, c: C('#3a4a8a'), c2: C('#8093cc'), veins: 0, nv: 4, nu: 2, s: mat })
    s.ball(r * 0.22, C('#1b2350'), { nu: 10, nv: 5, m: at(0, r * 0.76, 0, 0, 0, 0, [1, 0.4, 1]), s: mat })
  })
  one(-0.24, 0, 0.1, 0.27, 1); one(0.27, 0.0, 0.14, 0.25, 2); one(0.02, 0.06, -0.24, 0.24, 3); one(0.03, 0.32, 0.02, 0.23, 7)
  s.tube([[0.0, 0.1, -0.1], [0.12, 0.5, -0.16], [0.02, 0.78, -0.2]], 0.02, C('#7a5a3c'), { s: mat }); twigLeaf(s, at(0.07, 0.62, -0.18, 1.0, 1.2, 0), 0.42, DG); twigLeaf(s, at(0.04, 0.68, -0.18, 0.9, -1.0, 0), 0.46); twigLeaf(s, at(0.02, 0.76, -0.2, 0.2, -0.3, 0.2), 0.3, G1)
}
const cloudberry: B = s => {
  drupes(s, 20, [0.27, 0.24], 0.135, C('#d9601a'), C('#f79a34'), [0.95, 0.6, 0.06, 0], at(0, 0.32, 0)); calyx(s, 0.16, 0.06, 5, 0.34, 1.35, C('#a5563c'), C('#d99a5a'), 0.34)
  s.tube([[0.02, -0.36, 0], [-0.02, -0.1, 0], [0, 0.18, 0]], 0.022, C('#a0604a'), { s: mat })
  for (let i = 0; i < 2; i++) s.with(at(0, -0.3 + i * 0.07, 0, 0, i * 2.6 + 0.8, 0), () => { for (let k = -2; k <= 2; k++) s.leaf({ m: at(0, 0, 0, 1.15, k * 0.5, 0), len: 0.5 - Math.abs(k) * 0.05, w: 0.14, bend: 0.5, fold: 0.3, c: DG, c2: C('#8fae4a'), belly: 0.7, serr: 0.06, veins: 5, s: leafS }) })
}
// ------------------------------------------------------------ nuts
const acorn: B = s => {
  const one = (m: THREE.Matrix4, g: number) => s.with(m, () => {
    s.lathe([[0, -0.47], [0.025, -0.43], [0.09, -0.4], [0.2, -0.27], [0.255, -0.04], [0.245, 0.14], [0.2, 0.2]], (u, v, p) => mix(mix(C('#b9793a'), C('#7d4a22'), n3(Math.sin(u * TAU) * 6, p[1], Math.cos(u * TAU) * 6)), mix(C('#e2b568'), C('#a9b054'), g), ss(0.35, 1, v) * 0.6 + ss(0.08, 0, v) * 0.5), { nu: 32, nv: 20, s: [0.75, 0.05, 0, 0] })
    s.lathe([[0.22, 0.07], [0.3, 0.08], [0.325, 0.16], [0.28, 0.29], [0.16, 0.37], [0, 0.39]], (_u, v) => mix(C('#6b4a2a'), C('#a98352'), v), { nu: 24, nv: 8, s: mat })
    if (s.d > 0.3) for (let r = 0; r < 6; r++) { const n = [20, 20, 18, 15, 11, 6][r], y = [0.1, 0.16, 0.22, 0.285, 0.335, 0.37][r], q = [0.315, 0.318, 0.3, 0.255, 0.18, 0.08][r]; for (let i = 0; i < n; i++) s.ball(0.052, (_u, v) => mix(C('#5d3f24'), mix(C('#c19a63'), C('#a4a25a'), g * 0.5), v), { nu: 6, nv: 5, s: mat, m: ring((i + (r & 1) * 0.5) / n * TAU, q, y, 0.55 + r * 0.14, 1).multiply(at(0, 0, 0, 0, 0, 0, [1, 1.15, 0.55])) }) }
    s.tube([[0, 0.37, 0], [0.02, 0.47, 0], [0.08, 0.56, 0]], 0.025, BARK, { s: mat })
  })
  one(at(-0.12, 0.02, 0, 0, 0, 0.28), 0); if (!alone) one(at(0.34, -0.1, 0.05, 0.2, 0, -0.5, 0.78), 1)
  s.leaf({ m: at(-0.02, 0.5, -0.12, 0.7, -1.2, 0), len: 0.72, w: 0.2, bend: 0.5, fold: 0.2, ruffle: 0.02, col: (u, v) => mix(mix(G1, C('#d59a3c'), v * 0.9), G2, Math.max(0, 1 - Math.abs(u) * 6) * 0.5), nv: 22, serr: 0.12, belly: 1.3, s: leafS })
}
const hazelnut: B = s => {
  const one = (m: THREE.Matrix4) => s.with(m, () => {
    s.lathe([[0, -0.29], [0.15, -0.27], [0.27, -0.1], [0.265, 0.09], [0.15, 0.27], [0.03, 0.34], [0, 0.345]], (u, v, p) => mix(mix(C('#c08546'), C('#8a522a'), n3(Math.sin(u * TAU) * 8, p[1] * 0.8, Math.cos(u * TAU) * 8)), C('#e9cc98'), ss(0.72, 1, v) * 0.75), { nu: 32, nv: 20, s: [0.65, 0.05, 0, 0] })
    for (let i = 0; i < 9; i++) s.leaf({ m: ring(i / 9 * TAU, 0.05, -0.27, 1.35), len: 0.66 + hash1(i) * 0.14, w: 0.14, bend: -1.95, fold: -0.2, ruffle: 0.03, rf: 20, c: C('#7f9a44'), c2: C('#c3cc78'), serr: 0.16, veins: 0, belly: 1.2, nv: 12, s: leafS })
  })
  one(at(-0.24, 0, 0.06, 0.25, 0, 0.3)); one(at(0.29, -0.04, 0, 0.15, 0.4, -0.36, 0.88)); twigLeaf(s, at(0, -0.1, -0.2, 0.35, 0.35, 0.1), 0.72, G1, G2, 0.36)
}
const chestnut: B = s => {
  const nut = (m: THREE.Matrix4) => s.with(m, () => s.ball(0.3, (u, v, p) => mix(mix(C('#5a2614'), C('#9a4a22'), n3(p[0] * 5, p[1] * 1.4, p[2] * 5)), C('#dcbd8e'), ss(0.2, 0.12, v) + ss(0.965, 1, v) * 0.8), { nu: 30, nv: 22, s: [1, 0, 0, 0], f: (_x, y) => 1 - 0.14 * y * y + 0.2 * ss(0.86, 1, y) }))
  nut(at(0.32, -0.04, 0.22, 0.1, 0, -0.55)); nut(at(-0.13, 0.12, 0.05, 0.5, 0.2, 0.2, 0.88))
  s.with(at(-0.16, 0.02, -0.04, 0.42, 0.1, 0.1), () => {
    s.lathe([[0, -0.36], [0.2, -0.32], [0.37, -0.12], [0.4, 0.08], [0.36, 0.17], [0.31, 0.1], [0.28, -0.05]], (_u, v) => mix(C('#8f9a40'), C('#efe2b8'), ss(0.66, 0.8, v)), { nu: 28, nv: 16, s: mat })
    const n = s.d > 0.6 ? 230 : s.d > 0.3 ? 70 : 36; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = -0.35 + t * 0.52, r = y < -0.12 ? 0.37 * Math.sqrt(Math.max(0.01, 1 - ((y + 0.12) / 0.25) ** 2)) : 0.385; s.tube([[0, 0, 0], [0, 0.1, 0.01], [0, 0.17 + hash1(i) * 0.05, 0.0]], q => 0.013 * (1 - q) + 0.002, (_u, v) => mix(C('#8a9a3c'), C('#e6d98a'), v), { nu: 4, nv: 2, s: mat, m: ring(i * GOLDEN, r, y, 1.55 - (y + 0.1) * 1.8 + (hash1(i + 9) - 0.5) * 0.5) }) }
  })
}
const pinecone: B = s => {
  s.lathe([[0, -0.42], [0.2, -0.36], [0.24, -0.1], [0.16, 0.25], [0, 0.46]], C('#3d2718'), { nu: 12, nv: 10, s: mat })
  const n = 92; for (let i = 0; i < n; i++) { const t = i / n, y = -0.38 + t * 0.82, r = (0.22 * Math.sin(Math.PI * Math.pow(0.16 + t * 0.8, 0.72)) + 0.02), k = (1 - t * 0.6) * 0.25 + 0.03; s.leaf({ m: ring(i * GOLDEN, r * 0.6, y, 1.62 - t * 1.15), len: k * 1.15, w: k * 0.56, bend: -0.75, fold: -0.25, belly: 1.6, tip: 0.55, nu: 4, nv: 6, s: [0.25, 0.05, 0, 0], col: (u, v) => mix(mix(C('#4a2e1c'), C('#94643c'), v), C('#dcb482'), ss(0.72, 0.95, v) * (1 - Math.abs(u) * 0.4)) }) }
}
// ------------------------------------------------------------ mushrooms
const moss = (s: Sculpt, r: number, y: number, n = 16) => { for (let i = 0; i < n; i++) s.leaf({ m: ring(i * GOLDEN, r * Math.sqrt(hash1(i)), y, 0.5 + hash1(i + 3) * 0.8), len: 0.1 + hash1(i + 5) * 0.09, w: 0.022, bend: 0.7, c: C('#4d7a34'), c2: C('#a3c452'), veins: 0, nu: 2, nv: 4, s: leafS }) }
const chanterelle: B = s => {
  const one = (m: THREE.Matrix4, h: number, k: number) => s.with(m, () => {
    const wav = (a: number) => Math.sin(a * 3 + k) * 0.6 + Math.sin(a * 5 + k * 2) * 0.4
    s.lathe([[0, -0.5], [0.085, -0.48], [0.085, -0.2], [0.13, 0.05], [0.28, 0.27], [0.45, 0.36], [0.475, 0.4], [0.42, 0.41], [0.22, 0.32], [0.08, 0.19], [0, 0.15]], (u, v, p) => {
      const g = Math.sin(u * TAU * 24 + Math.sin(p[1] * 9) * 1.2); const c = mix(C('#f2cf86'), C('#ec9a22'), ss(0.1, 0.5, v)); return v < 0.6 ? mix(c, mix(C('#b9650f'), C('#ffd98a'), g * 0.5 + 0.5), ss(0.18, 0.4, v) * 0.55) : mix(C('#ffc04a'), C('#d97a14'), ss(0.66, 1, v))
    }, { nu: 72, nv: 34, s: [0.25, 0.55, 0, 0], bump: (a, t) => 1 + wav(a) * 0.09 * ss(0.3, 0.6, t) * (1 - ss(0.7, 0.95, t) * 0.6) + Math.sin(a * 24) * 0.02 * ss(0.2, 0.35, t) * (1 - ss(0.5, 0.56, t)), dy: (a, t, r) => (wav(a + 0.6) * 0.075 + h) * ss(0.15, 0.45, r) })
  })
  one(at(-0.1, 0, 0, 0.18, 0, 0.12), 0, 0); one(at(0.27, -0.17, 0.16, 0.12, 1, -0.24, 0.62), 0, 2.4); one(at(-0.36, -0.28, 0.2, 0.1, 2, 0.4, 0.42), -0.05, 4); s.with(at(0, -0.5, 0), () => moss(s, 0.36, 0, 18))
}
const cap = (s: Sculpt, prof: [number, number][], o: { n: number; under: [RGB, RGB]; top: (u: number, v: number, p: P3) => RGB; edge: number; s?: Surf; s2?: Surf; gill?: number }) => s.lathe(prof, (u, v, p) => v < o.edge ? mix(o.under[0], o.under[1], Math.sin(u * TAU * o.n) * 0.5 + 0.5) : o.top(u, v, p), { nu: s.d > 0.3 ? Math.max(40, o.n * 2) : 60, nv: 26, s: (_u, v) => v < o.edge ? o.s2 ?? mat : o.s ?? skin, bump: (a, t) => 1 + (0.045 * Math.sin(a * 2 + o.n) + 0.03 * Math.sin(a * 5 + o.n * 2) + 0.05 * Math.max(0, Math.cos(a * 1.5 + 2)) ** 12 * -1) * ss(0.12, 0.45, t) * ss(1, 0.6, t), dy: (a, v, r) => (v < o.edge ? Math.sin(a * o.n) * (o.gill ?? 0.008) : 0) + (Math.sin(a * 3 + o.n) * 0.035 + Math.sin(a * 2 + 1) * 0.03) * r })
const porcini: B = s => {
  s.lathe([[0, -0.5], [0.2, -0.49], [0.29, -0.36], [0.25, -0.12], [0.18, 0.1], [0.165, 0.2]], (u, _v, p) => { const net = Math.abs(Math.sin(u * TAU * 9 + p[1] * 22)) * Math.abs(Math.sin(u * TAU * 9 - p[1] * 22)); return mix(mix(C('#ead7b2'), C('#c49a68'), ss(0.1, -0.5, p[1]) * 0.7), C('#fff4dc'), ss(0.35, 0.05, net) * 0.55 * ss(-0.35, 0.1, p[1])) }, { nu: 40, nv: 22, s: mat, bump: a => 1 + 0.025 * Math.sin(a * 2 + 1) })
  s.with(at(0, 0, 0, 0.1, 0, 0.07), () => cap(s, [[0.1, 0.1], [0.3, 0.06], [0.45, 0.08], [0.49, 0.17], [0.44, 0.33], [0.26, 0.47], [0, 0.51]], { n: 30, under: [C('#e8d58c'), C('#c9b264')], edge: 0.4, gill: 0.003, s: [0.26, 0.05, 0, 0], top: (_u, v, p) => mix(mix(C('#dcae74'), C('#8a4f28'), ss(0.47, 0.78, v)), C('#5e2c14'), Math.max(ss(0.45, 0.8, n3(p[0] * 6, p[1] * 6, p[2] * 6)) * 0.6, ss(0.09, 0.0, Math.abs(n3(p[0] * 9, 1, p[2] * 9) - 0.5)) * 0.55) * ss(0.5, 0.7, v)) }))
  s.with(at(0.4, -0.27, 0.24, 0.1, 0, -0.2, 0.46), () => { s.lathe([[0, -0.5], [0.24, -0.48], [0.3, -0.25], [0.24, 0.05], [0.2, 0.15]], (_u, v) => mix(C('#cda878'), C('#f1e2c2'), v), { nu: 22, nv: 10, s: mat }); cap(s, [[0.15, 0.08], [0.36, 0.08], [0.41, 0.18], [0.33, 0.38], [0, 0.48]], { n: 20, under: [C('#e8d58c'), C('#d9c27a')], edge: 0.3, gill: 0, s: [0.34, 0.05, 0, 0], top: (_u, v) => mix(C('#d6a468'), C('#7e4622'), ss(0.35, 0.8, v)) }) })
  s.with(at(0, -0.5, 0), () => moss(s, 0.42, 0, 20))
}
const flyagaric: B = s => {
  s.lathe([[0, -0.52], [0.13, -0.51], [0.175, -0.42], [0.12, -0.3], [0.095, 0], [0.085, 0.2]], (_u, v, p) => mix(C('#fbf4e2'), C('#d8c49c'), ss(0.35, 0, v) * 0.7 + 0.15 * n3(p[0] * 20, p[1] * 5, p[2] * 20)), { nu: 26, nv: 18, s: mat, bump: (_a, t) => 1 + 0.06 * Math.max(0, Math.sin(t * 55)) * ss(0.4, 0.1, t) })
  s.lathe([[0.09, 0.09], [0.14, 0.045], [0.21, -0.04], [0.215, -0.05], [0.13, 0.06], [0.085, 0.1]], (_u, v) => mix(C('#fffaf0'), C('#e5d5a8'), v), { nu: 34, nv: 8, s: pet, dy: (a, t) => Math.sin(a * 9) * 0.014 * ss(0.2, 0.5, t) })
  const prof: [number, number][] = [[0.08, 0.17], [0.3, 0.12], [0.46, 0.09], [0.5, 0.12], [0.47, 0.25], [0.34, 0.41], [0.16, 0.49], [0, 0.505]]
  s.with(at(0, 0, 0, 0.14, 0, -0.1), () => {
    cap(s, prof, { n: 40, under: [C('#fff6e0'), C('#d6c096')], edge: 0.36, gill: 0.012, s: [0.6, 0.2, 0, 0], top: (_u, v) => mix(mix(C('#f0702c'), C('#d22a1e'), ss(0.38, 0.6, v)), C('#a81420'), ss(0.65, 1, v) * 0.7) })
    const wn = s.d > 0.3 ? 40 : 18; for (let i = 0; i < wn; i++) { const t = 0.47 + 0.52 * (1 - Math.sqrt((i + 0.4) / wn)), a = i * GOLDEN, k = t * 7, q = Math.min(6, Math.floor(k)), f = k - q, r = prof[q][0] + (prof[q + 1][0] - prof[q][0]) * f, y = prof[q][1] + (prof[q + 1][1] - prof[q][1]) * f, z = 0.022 + hash1(i) * 0.034 * (0.5 + t * 0.5); s.ball(z, (_u, v) => mix(C('#d9c39a'), C('#fff8e6'), v), { nu: 18, nv: 8, s: mat, m: ring(a, r * 1.0, y + 0.004, 1.5 - ss(0.4, 1, t) * 1.4).multiply(at(0, 0, 0, 0, hash1(i + 2) * 3, 0, [1.25, 0.62, 1])), f: (x, _y, w) => 1 + 0.2 * Math.sin(x * 5 + i) * w + 0.12 * Math.sin(Math.atan2(x, w) * 3 + i * 2) }) }
  }); s.with(at(0, -0.52, 0), () => moss(s, 0.34, 0, 20))
}
const morel: B = s => {
  s.lathe([[0, -0.5], [0.16, -0.49], [0.19, -0.4], [0.135, -0.2], [0.14, 0]], (_u, v, p) => mix(C('#d9c4a0'), C('#f3e8cf'), v * 0.6 + n3(p[0] * 14, p[1] * 14, p[2] * 14) * 0.4), { nu: 28, nv: 14, s: mat, bump: (a, t) => 1 + 0.05 * Math.sin(a * 7 + t * 4) })
  const pit = (a: number, y: number) => { y += 0.035 * Math.sin(a * 4 + 1) + 0.02 * Math.sin(a * 9); const row = Math.floor(y * 9), A = a / TAU * 11 + (row & 1) * 0.5 + 0.3 * Math.sin(y * 20) + 0.25 * Math.sin(a * 3 + row * 2), fx = Math.abs(A - Math.floor(A) - 0.5) * 2, fy = Math.abs(y * 9 - row - 0.5) * 2; return Math.max(ss(0.5, 0.95, fx), ss(0.45, 0.95, fy)) }
  s.with(at(0, 0, 0, 0.05, 0, 0.09), () => s.lathe([[0.12, -0.13], [0.24, -0.12], [0.31, 0.02], [0.29, 0.22], [0.19, 0.42], [0.07, 0.52], [0, 0.535]], (u, v) => { const r = pit(u * TAU, v); return mix(mix(C('#3f2818'), C('#7a5232'), v * 0.5), mix(C('#d9b27a'), C('#efd9a8'), v), r) }, { nu: 132, nv: 72, s: [0.15, 0.25, 0, 0], bump: (a, t) => 1 - (1 - pit(a, t)) * 0.2 * ss(0, 0.1, t) * ss(1, 0.9, t) }))
  s.with(at(0, -0.5, 0), () => moss(s, 0.3, 0, 16)); s.leaf({ m: at(0.2, -0.49, 0.14, 1.5, 0.9, 0), len: 0.42, w: 0.12, bend: -0.6, c: C('#a8642c'), c2: C('#d79a48'), nv: 10, s: leafS })
}
const glowcap: B = s => {
  const one = (m: THREE.Matrix4, k: number) => s.with(m, () => {
    s.tube([[0, -0.5, 0], [0.05 * Math.sin(k), -0.15, 0.03], [0, 0.2, 0]], t => 0.052 - t * 0.02, (_u, v) => mix(C('#3f7f86'), C('#c9fff0'), v), { nu: 10, nv: 10, s: [0.5, 0.9, 0.22, 0] })
    s.lathe([[0.03, 0.2], [0.17, 0.14], [0.31, 0.02], [0.34, 0.0], [0.345, 0.04], [0.3, 0.2], [0.19, 0.35], [0.07, 0.42], [0, 0.435]], (u, v, p) => {
      const rib = Math.sin(u * TAU * 14) * 0.5 + 0.5; if (v < 0.38) return mix(C('#e9fff2'), C('#6ff0cf'), rib)
      const c = mix(C('#2fc9b4'), C('#0f5f80'), ss(0.45, 0.95, v)), sp = ss(0.7, 0.8, n3(p[0] * 13 + k, p[1] * 13, p[2] * 13)); return mix(mix(mix(c, C('#0c3a5c'), ss(0.5, 0.95, v) * 0.75), C('#b6ffe6'), rib * 0.3 * (1 - v) + ss(0.52, 0.4, v) * 0.7), C('#d8ffe8'), sp * 0.8)
    }, { nu: 56, nv: 26, s: (_u, v) => [0.55, 0.5, v < 0.38 ? 0.62 : 0.12 + 0.34 * ss(0.62, 0.4, v), 0], dy: (a, t) => Math.sin(a * 14) * 0.012 * ss(0.15, 0.35, t) * ss(0.6, 0.42, t) })
  })
  one(at(-0.08, 0, 0, 0.1, 0, 0.1), 1); one(at(0.3, -0.16, 0.12, 0.12, 0, -0.26, 0.66), 2); one(at(-0.36, -0.25, 0.16, 0.12, 0, 0.36, 0.46), 3); s.with(at(0, -0.5, 0), () => moss(s, 0.36, 0, 18))
}
// ------------------------------------------------------------ flowers
const blossom = (s: Sculpt, o: { n: number; len: number; w: number; t: number; bend: number; c: RGB; c2: RGB; r?: number; y?: number; ruffle?: number; fold?: number; notch?: number; belly?: number; s?: Surf; seed?: number; tip?: number; cup?: number; nu?: number; nv?: number; col?: (u: number, v: number) => RGB }) => {
  for (let i = 0; i < o.n; i++) { const h = hash1(i + (o.seed ?? 0) * 31); s.leaf({ m: ring((i + (o.seed ?? 0) * 0.5) / o.n * TAU, o.r ?? 0.05, (o.y ?? 0) + h * 0.004, o.t + (h - 0.5) * 0.16), len: o.len * (0.94 + h * 0.12), w: o.w, bend: o.bend, c: o.c, c2: o.c2, ruffle: o.ruffle ?? 0, fold: o.fold ?? 0.1, notch: o.notch, belly: o.belly ?? 1.25, tip: o.tip ?? 0.7, cup: o.cup, vein: 0, veins: 0, nu: o.nu ?? 4, nv: o.nv ?? 8, s: o.s ?? pet, col: o.col }) }
}
const disc = (s: Sculpt, r: number, h: number, n: number, a: RGB, b: RGB, k = 0.1) => { s.ball(r, a, { nu: 18, nv: 8, m: at(0, 0, 0, 0, 0, 0, [1, h, 1]), s: mat }); const N = Math.round(n * (s.d > 0.6 ? 1 : s.d > 0.3 ? 0.4 : 0.12)); for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N), z = q * r * 0.97; s.ball(r * k * (s.d > 0.6 ? 1 : s.d > 0.3 ? 1.55 : 2.6), (_u, v) => mix(mul(b, 0.7), mix(a, b, q), v), { nu: 6, nv: 4, s: mat, m: at(Math.sin(i * GOLDEN) * z, Math.sqrt(Math.max(0, 1 - q * q * 0.94)) * r * h, Math.cos(i * GOLDEN) * z) }) } }
const stalk = (s: Sculpt, pts: P3[], r = 0.018, c = STEM, c0 = DG) => s.tube(pts, t => r * (1.15 - t * 0.3), (_u, v) => mix(c0, c, v), { nu: 7, s: leafS })
const strap = (s: Sculpt, m: THREE.Matrix4, len: number, w: number, bend = 0.8, c = DG, c2 = G1, o = {}) => s.leaf({ m, len, w, bend, fold: 0.45, c, c2, veins: 0, vein: 0.3, belly: 0.7, nv: 10, nu: 4, s: leafS, ...o })
const daisy = (p: Pal = ['#efe9d8', '#fffdf6', '#f0b21f']): B => s => {
  const head = (m: THREE.Matrix4, k: number, sd: number) => s.with(m, () => { blossom(s, { n: 19, len: 0.25 * k, w: 0.043 * k, t: 1.42, bend: 0.3, c: C(p[0]), c2: C(p[1]), r: 0.07 * k, seed: sd, notch: 0.06, fold: -0.2, belly: 1.5, tip: 0.5 }); if (p[3]) for (const [n, l, t, y, q] of [[14, 0.19, 1.12, 0.02, 0.25], [11, 0.145, 0.78, 0.035, 0.6], [8, 0.1, 0.42, 0.045, 0.95]]) blossom(s, { n, len: l * k, w: 0.05 * k, t, bend: 0.5, c: mix(C(p[0]), C('#a83460'), q * 0.5), c2: mix(C(p[1]), C(p[0]), q * 0.6), r: 0.05 * k, y, seed: sd + n, belly: 1.4, tip: 0.5, fold: 0.2, nv: 6 }); s.with(at(0, -0.012, 0), () => disc(s, (p[3] ? 0.05 : 0.095) * k, 0.55, 90, C(p[2]), mul(C(p[2]), 0.75), 0.11)); calyx(s, -0.03, 0.02, 8, 0.1 * k, 1.5) })
  const f = (x: number, y: number, z: number, t: number, a: number, k: number, sd: number) => { stalk(s, [[0, -0.5, 0], [x * 0.25, -0.2, z * 0.3], [x, y, z]], 0.017); head(at(x, y, z, t, a, 0), k, sd) }
  f(-0.12, 0.3, 0.1, 0.85, -0.1, 1.15, 1); f(0.26, 0.08, 0.16, 0.8, 0.55, 0.92, 2); f(0.12, 0.44, -0.14, 0.55, 0.3, 0.78, 3)
  for (let i = 0; i < 6; i++) strap(s, ring(i * 1.1, 0.02, -0.48 + i * 0.02, 0.9 + hash1(i) * 0.4), 0.3, 0.055, 0.7, DG, G1, { serr: 0.14 })
}
const poppy = (p: Pal = ['#e0361c', '#ff7a45', '#3a2430']): B => s => {
  const head = (m: THREE.Matrix4, k: number) => s.with(m, () => {
    for (let L = 0; L < 2; L++) blossom(s, { n: 3, len: 0.36 * k, w: 0.235 * k, t: 1.12 - L * 0.22, bend: -0.55, c: C(p[0]), c2: C(p[1]), r: 0.015, seed: L, ruffle: (p[3] ? 0.085 : 0.035) * k, notch: p[3] ? 0.14 : undefined, belly: 1.55, tip: 0.55, cup: 0.35, nu: 12, nv: 14, col: (u, v) => mix(mix(C(p[2]), C(p[0]), ss(0.13, 0.27, v + Math.abs(u) * 0.05)), C(p[1]), p[3] ? ss(0.62, 0.8, v + Math.sin(u * 30) * 0.05) : ss(0.3, 1, v) * 0.85 + Math.sin(u * 22) * 0.06) })
    s.lathe([[0, 0], [0.05, 0.02], [0.062, 0.08], [0.05, 0.11], [0, 0.115]], (_u, v) => mix(C('#7a9a52'), C('#c7cf86'), v), { nu: 14, nv: 8, s: mat, m: at(0, 0, 0, 0, 0, 0, k) })
    for (let i = 0; i < 26; i++) { const a = i * GOLDEN, h = hash1(i); s.tube([[0, 0.02, 0], [0, 0.07, 0.01], [0, 0.1 + h * 0.03, 0]], t => 0.004 + ss(0.75, 0.9, t) * 0.009, C(p[2]), { nu: 4, nv: 5, s: mat, m: ring(a, 0.03, 0, 0.45 + h * 0.5, k) }) }
  })
  stalk(s, [[0, -0.5, 0], [-0.06, -0.15, 0], [-0.07, 0.12, 0.06]], 0.014); head(at(-0.07, 0.12, 0.06, 0.5, -0.1, 0), 1.08)
  stalk(s, [[0, -0.5, 0], [0.16, -0.2, 0.02], [0.27, 0.02, 0.1]], 0.012); head(at(0.27, 0.0, 0.1, 0.7, 0.9, 0), 0.66)
  stalk(s, [[0, -0.5, 0], [0.1, 0.1, -0.1], [0.24, 0.36, -0.12], [0.3, 0.3, -0.1]], 0.01); s.ball(0.06, (_u, v) => mix(C(p[1]), G1, ss(0.05, 0.4, v)), { m: at(0.3, 0.25, -0.1, 0, 0, 0, [0.8, 1.35, 0.8]), s: leafS })
  for (let i = 0; i < 5; i++) s.with(ring(i * 1.3, 0.02, -0.48, 0.75), () => { for (let k = 0; k < 4; k++) for (const q of [-1, 1]) strap(s, at(0, 0.05 + k * 0.07, 0.01 * k, 0, 0, q * -0.9), 0.13 - k * 0.018, 0.022, 0.3); strap(s, at(), 0.36, 0.03, 0.4) })
}
const lavender = (p: Pal = ['#6d54b0', '#b7a1ea', '#8f7bc8']): B => s => {
  const far = s.d < 0.6
  for (let k = 0; k < 4; k++) s.with(k === 3 ? at(-0.02, -0.12, -0.12, 0, 0, 0, 0.75) : at(), () => {
    const a = [0.2, 1.75, 4.5, 3.4][k], r = [0.03, 0.25, 0.27, 0.12][k], top = [0.44, 0.3, 0.2, 0.36][k], e: P3 = [Math.sin(a) * r, top - 0.34, Math.cos(a) * r], tip: P3 = [Math.sin(a) * r * 1.35, top + 0.06, Math.cos(a) * r * 1.35]
    stalk(s, [[Math.sin(a) * 0.03, -0.5, Math.cos(a) * 0.03], [e[0] * 0.55, -0.2, e[2] * 0.55], e, tip], 0.016, C('#9ab072'))
    if (far) s.lathe([[0.03, -0.03], [0.082, 0.04], [0.076, 0.2], [0.05, 0.36], [0, 0.45]], (u, v) => mix(C(p[0]), C(p[1]), 0.5 + 0.5 * Math.sin(v * 48 + Math.floor(u * 6) * 2)), { nu: s.d < 0.3 ? 25 : 17, nv: s.d < 0.3 ? 35 : 36, s: pet, bump: (_a, t) => 0.8 + 0.4 * Math.abs(Math.sin(t * 24)), m: at(e[0], e[1], e[2], Math.cos(a) * r * 1.0, 0, -Math.sin(a) * r * 1.0) })
    else for (let w = 0; w < 8; w++) { const t = w / 7, n = w === 7 ? 3 : 7, cx = e[0] + (tip[0] - e[0]) * t, cy = e[1] + (tip[1] - e[1]) * t, cz = e[2] + (tip[2] - e[2]) * t, R = 0.058 * (1 - t * 0.4); for (let i = 0; i < n; i++) { const h = hash1(i + w * 9 + k * 50); s.ball(0.036 * (1.05 - t * 0.3), (_u, v) => mix(C(p[0]), mix(C(p[2]), C(p[1]), h), v), { nu: 5, nv: 4, s: pet, m: at(cx, cy, cz).multiply(ring((i + w * 0.5) / n * TAU, R, 0, 0.75)).multiply(at(0, 0, 0, 0, 0, 0, [0.75, 1.5, 0.75])) }) } }
  })
  if (p[3]) for (let k = 0; k < 4; k++) s.with(k === 3 ? at(-0.02, -0.12, -0.12, 0, 0, 0, 0.75) : at(), () => { const a = [0.2, 1.75, 4.5, 3.4][k], r = [0.03, 0.25, 0.27, 0.12][k] * 1.35, top = [0.44, 0.3, 0.2, 0.36][k]; for (let i = 0; i < 4; i++) s.leaf({ m: at(Math.sin(a) * r, top + 0.02, Math.cos(a) * r, 0, i * 1.57 + k, 0).multiply(at(0, 0, 0.01, 0.42, 0, 0)), len: 0.2, w: 0.05, bend: 0.5, ruffle: 0.015, c: C('#c9a5e0'), c2: C('#ffffff'), veins: 0, vein: 0.15, nu: 4, nv: 8, s: pet }) })
  for (let i = 0; i < 12; i++) strap(s, ring(i * GOLDEN, 0.03, -0.49, 0.3 + hash1(i) * 0.6), 0.3 + hash1(i + 2) * 0.14, 0.022, 0.4, C('#7d9a72'), C('#b4c79a'))
}
const bell = (s: Sculpt, m: THREE.Matrix4, k: number, o: { c: RGB; c2: RGB; inn: RGB; lobes: number; flare: number; spots?: boolean; s?: Surf; long?: number }) => s.with(m, () => {
  const L = o.long ?? 1 // hangs down from the origin
  const nu = s.d > 0.3 ? Math.ceil(20 / s.d) : 34
  if (o.spots) { // tube, rolled lip, then back up the pale throat
    s.lathe([[0, 0.004], [0.044, -0.004], [0.06, -0.05], [0.072, -0.13], [0.08, -0.215], [0.122, -0.262], [0.114, -0.272], [0.074, -0.21], [0.06, -0.1]].map(q => [q[0] * k, q[1] * k * L]) as [number, number][], (u, v, p) => { if (v < 0.66) return mix(mix(o.c, o.c2, ss(0.05, 0.55, v)), o.inn, ss(0.5, 0.64, v) * 0.6); const t = ss(0.64, 0.72, v), sp = ss(0.52, 0.64, n3(u * 22, p[1] / k * 55, 3)); return mix(mix(o.c2, o.inn, t), C('#6a1440'), sp * t * 0.9) }, { nu, nv: s.d > 0.3 ? Math.ceil(13 / s.d) : 30, s: pet, bump: (a, t) => 1 + (Math.cos(a) * 0.12 + Math.cos(a * 4) * 0.045) * ss(0.42, 0.6, t), dy: (a, t) => -Math.cos(a) * 0.04 * k * ss(0.4, 0.6, t) })
  } else s.lathe([[0.0, 0], [0.05, -0.012], [0.078, -0.06 * L], [0.085, -0.14 * L], [0.1 + o.flare * 0.4, -0.2 * L], [0.12 + o.flare, -0.235 * L]].map(q => [q[0] * k, q[1] * k]) as [number, number][], (_u, v) => mix(o.c, o.c2, ss(0.1, 1, v)), { nu, nv: 12, s: o.s ?? pet, bump: (a, t) => 1 + Math.cos(a * o.lobes) * 0.16 * ss(0.65, 1, t), dy: (a, t) => (-Math.cos(a * o.lobes) * 0.035 + (o.flare > 0.03 ? 0.03 : 0)) * k * ss(0.7, 1, t) })
  for (let i = 0; i < 3; i++) s.tube([[0, -0.05 * k, 0], [0, -0.14 * L * k, 0.012 * k], [0, -0.215 * L * k, 0.02 * k]], t => (0.005 + ss(0.8, 0.95, t) * 0.012) * k, o.inn, { nu: 5, nv: 4, m: at(0, 0, 0, 0, i * 2.1, 0), s: o.s ?? mat })
  s.lathe([[0.058, -0.03], [0.05, -0.002], [0.02, 0.02], [0, 0.022]].map(q => [q[0] * k, q[1] * k]) as [number, number][], G1, { nu: 8, nv: 4, s: leafS, bump: a => 1 + 0.2 * Math.cos(a * 5) })
})
const foxglove = (p: Pal = ['#b8258a', '#ef86c4', '#fff3f2']): B => s => {
  stalk(s, [[0, -0.5, 0], [0.012, -0.1, 0], [-0.01, 0.25, 0], [0.03, 0.52, 0]], 0.02)
  const nb = s.d > 0.3 ? 23 : 12; for (let i = 0; i < nb; i++) { const t = i / (nb - 1), y = -0.2 + t * 0.72, a = i * GOLDEN + (hash1(i) - 0.5) * 0.3, k = (0.8 - t * 0.5) * (nb < 20 ? 1.2 : 1), open = ss(0.86, 0.6, t)
    if (t < 0.84) bell(s, at(0, y, 0, 0, a, 0).multiply(at(0, 0, 0.02, -0.72 + t * 0.2 - hash1(i + 9) * 0.15, 0, 0, [0.8 + open * 0.2, 1, 0.8 + open * 0.2])), k, { c: mix(C(p[0]), G2, t * 0.3), c2: mix(C(p[1]), G2, ss(0.55, 0.9, t) * 0.6), inn: C(p[2]), lobes: p[3] ? 5 : 4, flare: p[3] ? 0.09 : 0.012, spots: !p[3], long: p[3] ? 0.8 : 1.12 })
    else s.ball(0.03 - (t - 0.84) * 0.09, mix(G2, C(p[1]), 0.25), { nu: 9, nv: 7, m: at(Math.sin(a) * 0.026, y, Math.cos(a) * 0.026, 0.9, a, 0, [0.8, 1.3, 0.8]), s: leafS }) }
  for (let i = 0; i < 7; i++) s.leaf({ m: ring(i * GOLDEN, 0.015, -0.49 + i * 0.025, 0.95 - i * 0.03), len: 0.38 - i * 0.02, w: 0.092, bend: 0.75, fold: 0.3, ruffle: 0.012, c: DG, c2: C('#86b257'), veins: 7, nv: 14, s: leafS })
}
const bluebell = (p: Pal = ['#3a46b8', '#7f8ff0', '#f3f0c8']): B => s => {
  for (let k = 0; k < 2; k++) s.with(at(k * 0.06, 0, k * -0.05, 0, k * 2.4 + 0.2, 0, 1 - k * 0.16), () => {
    const c: P3[] = [[0, -0.5, 0], [-0.05, -0.1, 0], [-0.02, 0.3, 0], [0.12, 0.47, 0.02], [0.33, 0.44, 0.04], [0.42, 0.33, 0.05]]; stalk(s, c, 0.016, C('#8a9a66'), DG)
    const P: [number, number, number, number][] = [[-0.01, 0.31, 0.01, 0.92], [0.08, 0.43, 0.01, 0.98], [0.2, 0.475, 0.02, 0.92], [0.32, 0.445, 0.04, 0.8], [0.41, 0.345, 0.05, 0.62]]
    P.forEach(([x, y, z, q], i) => { const sx = (i & 1 ? 1 : -1) * 0.06; s.tube([[x, y, z], [x + 0.02, y + 0.02, z + sx], [x + 0.03, y - 0.035, z + sx * 1.6]], 0.007, C(p[0]), { nu: 5, nv: 4 }); if (p[3]) s.with(at(x + 0.03, y - 0.03, z + sx * 1.6, 0.95, sx * 3, 0, q), () => { blossom(s, { n: 6, len: 0.165, w: 0.05, t: 1.2, bend: 0.45, c: C(p[1]), c2: C(p[0]), r: 0.012, seed: i, tip: 0.9, col: (u, v) => mix(C(p[1]), C(p[0]), ss(0.3, 0.05, Math.abs(u)) * 0.8 + ss(0.85, 1, v) * 0.5) }); s.ball(0.024, C(p[2]), { nu: 8, nv: 5, s: mat, m: at(0, 0.02, 0) }) }); else bell(s, at(x + 0.03, y - 0.035, z + sx * 1.6, sx * -4, 0, 0.12), q * 0.86, { c: C(p[0]), c2: C(p[1]), inn: C(p[2]), lobes: 6, flare: 0.06, long: 1.5 }) })
  })
  for (let i = 0; i < 9; i++) strap(s, ring(i * GOLDEN, 0.02, -0.49, 0.3 + hash1(i) * 0.5), 0.46 + hash1(i + 5) * 0.16, 0.028, 1.0)
}
const sunflower = (p: Pal = ['#e88f12', '#ffcf34', '#4a2a16']): B => s => {
  stalk(s, [[0, -0.5, 0], [0.03, -0.2, -0.03], [0, 0.12, -0.02]], 0.028)
  s.with(at(0, 0.16, 0.02, 1.02, 0.12, 0), () => {
    blossom(s, { n: 17, len: 0.24, w: 0.052, t: 1.5, bend: 0.25, c: C(p[0]), c2: C(p[1]), r: 0.15, belly: 0.95, tip: 0.9, fold: 0.3, nv: 10, col: p[3] ? (_u, v) => mix(mix(C(p[0]), C(p[1]), ss(0.42, 0.5, v)), C('#ffd76a'), ss(0.74, 0.82, v)) : undefined }); if (p[3]) blossom(s, { n: 26, len: 0.13, w: 0.026, t: 0.75, bend: 0.3, c: C(p[0]), c2: C('#ffb84a'), r: 0.115, y: 0.02, seed: 4, nv: 6 }); blossom(s, { n: 17, len: 0.21, w: 0.05, t: 1.28, bend: 0.2, c: mix(C(p[0]), C(p[2]), 0.12), c2: C(p[1]), r: 0.145, y: 0.015, seed: 1, belly: 0.95, tip: 0.9, fold: 0.3, nv: 10 })
    s.with(at(0, 0, 0), () => disc(s, 0.175, 0.32, 200, C(p[2]), C('#b26a1e'), 0.075)); s.ball(0.06, C('#6f8a34'), { nu: 14, nv: 6, m: at(0, 0.045, 0, 0, 0, 0, [1, 0.35, 1]), s: mat })
    calyx(s, -0.04, 0.08, 11, 0.2, 1.45); s.ball(0.15, G1, { nu: 14, nv: 6, m: at(0, -0.03, 0, 0, 0, 0, [1, 0.4, 1]), s: leafS })
  })
  for (const [a, y, l] of [[1.4, -0.12, 0.36], [-1.5, -0.2, 0.38], [0.3, -0.33, 0.28]]) s.leaf({ m: ring(a, 0.02, y, 1.0), len: l, w: l * 0.36, bend: 0.8, fold: 0.25, belly: 0.62, c: G1, c2: G2, serr: 0.05, veins: 6, nu: 8, nv: 14, s: leafS })
}
const waterlily: B = s => {
  const pad = (m: THREE.Matrix4, r: number) => s.with(m, () => s.surface({ nu: s.seg(40, 14), nv: s.seg(8, 4), s: [0.75, 0.35, 0, 0], p: (u, v) => { const a = 0.18 + u * (TAU - 0.36), q = v * r; return [Math.sin(a) * q, 0.018 * ss(0.8, 1, v) + 0.006 * Math.sin(a * 5) * v, Math.cos(a) * q] }, c: (u, v) => mix(mix(C('#3f8a4c'), C('#7ab35a'), v * 0.6 + 0.25 * Math.max(0, Math.cos(u * TAU * 11))), C('#a8485a'), ss(0.93, 1, v) * 0.75) }))
  pad(at(0, 0, 0, 0, 2.4, 0), 0.46); pad(at(0.32, -0.012, -0.3, 0, 0.4, 0), 0.26)
  s.with(at(-0.02, 0.03, 0.02), () => { [[9, 0.33, 0.085, 1.3], [9, 0.31, 0.08, 0.98], [8, 0.27, 0.072, 0.68], [6, 0.22, 0.06, 0.4]].forEach(([n, l, w, t], i) => blossom(s, { n, len: l, w, t, bend: -0.55, c: mix(C('#f9f1ea'), C('#f2a2bf'), 0.25 + i * 0.1), c2: mix(C('#f59ab8'), C('#fff4f2'), i === 0 ? 0.75 : 0.25), r: 0.04, seed: i, belly: 0.95, tip: 0.95, fold: 0.3, cup: 0.5, nu: 6, nv: 10 })); for (let i = 0; i < 24; i++) s.tube([[0, 0, 0], [0, 0.07, 0.012], [0, 0.12, 0]], t => 0.009 - t * 0.003, (_u, v) => mix(C('#e08a1c'), C('#ffd95a'), v), { nu: 5, nv: 3, s: pet, m: ring(i * GOLDEN, 0.045 * Math.sqrt(hash1(i)), 0.02, 0.15 + hash1(i + 2) * 0.5) }) })
  dew(s, at(0.27, 0.028, 0.27), 0.02); dew(s, at(-0.3, 0.028, 0.24), 0.014)
}
const moonbell = (p: Pal = ['#6f8ee0', '#e8f2ff', '#fff6c8']): B => s => {
  const g: Surf = [0.3, 0.9, 0.55, 0]
  const f = (pts: P3[], k: number, a: number) => { stalk(s, pts, 0.013, C('#a9c4c0'), C('#4f7a78')); const e = pts[pts.length - 1]; s.with(at(e[0], e[1], e[2], 0.25, a, 0.1), () => { bell(s, at(0, 0, 0), k, { c: C(p[0]), c2: C(p[1]), inn: C(p[2]), lobes: p[3] ? 8 : 5, flare: p[3] ? 0.03 : 0.085, s: g, long: p[3] ? 1.35 : 1.05 }); if (p[3]) for (let i = 0; i < 8; i++) s.leaf({ m: at(0, -0.02 * k, 0, 0, i * 0.785, 0).multiply(at(0, 0, 0.05 * k, 2.5, 0, 0)), len: 0.24 * k, w: 0.035 * k, bend: -0.9, c: C('#ffffff'), c2: C(p[0]), veins: 0, nu: 2, nv: 7, s: g }); s.ball(0.02 * k, C(p[2]), { nu: 8, nv: 6, m: at(0, -0.25 * k, 0), s: [0.4, 0.5, 1, 0] }) }) }
  f([[0, -0.5, 0], [-0.1, 0.1, 0], [-0.1, 0.42, 0.02], [0.02, 0.5, 0.08], [0.06, 0.41, 0.11]], 1.3, 0); f([[0.01, -0.5, 0], [0.12, -0.1, 0], [0.25, 0.14, 0], [0.34, 0.15, 0.04], [0.37, 0.07, 0.06]], 0.98, 0.5); f([[-0.01, -0.5, 0], [-0.18, -0.12, 0.03], [-0.3, 0.0, 0.08], [-0.36, -0.02, 0.12], [-0.37, -0.09, 0.14]], 0.82, -0.6)
  for (let i = 0; i < 8; i++) strap(s, ring(i * GOLDEN + 0.4, 0.02, -0.49, 0.45 + hash1(i) * 0.6), 0.42, 0.05, 0.9, C('#4a7c7a'), C('#a7cfc4'))
}
// ------------------------------------------------------------ crops
const carrot: B = s => {
  s.with(at(0, 0, 0, 0.05, 0, 0.22), () => {
    s.lathe([[0, -0.56], [0.02, -0.5], [0.06, -0.34], [0.115, -0.1], [0.165, 0.1], [0.155, 0.17], [0.07, 0.2], [0, 0.195]], (u, v, p) => mix(mix(C('#ee7a1c'), C('#ffa040'), an(u * TAU, 0.4) * 0.5), C('#a84a10'), ss(0.72, 0.95, Math.sin(p[1] * 60 + Math.sin(u * TAU) * 2.5 + n3(p[0] * 9, p[1] * 9, p[2] * 9) * 6)) * 0.5 + ss(0.9, 1, v) * 0.35), { nu: 32, nv: 56, s: [0.5, 0.15, 0, 0], bump: (a, t) => 1 - 0.035 * ss(0.6, 1, Math.sin(t * 46 + Math.sin(a) * 1.4)) + 0.02 * Math.sin(a * 2 + t * 5) })
    for (let k = 0; k < 9; k++) s.with(ring(k * GOLDEN, 0.03, 0.17, k ? 0.2 + hash1(k) * 0.5 : 0.05), () => {
      const L = 0.42 + hash1(k + 3) * 0.14; s.tube([[0, 0, 0], [0, L * 0.5, 0.02], [0, L, 0.09]], t => 0.012 * (1.1 - t), (_u, v) => mix(C('#a8c860'), G1, v), { nu: 5, nv: 6, s: leafS })
      for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const t = 0.28 + i * 0.08; s.leaf({ m: at(0, L * t, 0.09 * t * t, 0.2, 0, q * -(0.95 - t * 0.4)), len: 0.15 * (1.2 - t * 0.8), w: 0.026, bend: 0.4, c: DG, c2: C('#8ec552'), serr: 0.35, veins: 0, nu: 2, nv: 7, s: leafS }) }
    })
  })
}
const pumpkin: B = s => {
  const rib = (a: number) => Math.pow(Math.abs(Math.sin((a + 0.07 * Math.sin(a * 2 + 0.7) + 0.04 * Math.sin(a * 3)) * 5.5)), 0.5) // no two ribs as wide as each other
  s.lathe([[0, -0.24], [0.12, -0.3], [0.3, -0.31], [0.47, -0.17], [0.5, 0.02], [0.42, 0.2], [0.25, 0.28], [0.1, 0.24], [0, 0.19]], (u, v, p) => { const r = rib(u * TAU), bl = n3(p[0] * 5 + 2, p[1] * 4, p[2] * 5), net = ss(0.06, 0.0, Math.abs(n3(p[0] * 9, p[1] * 13 + 4, p[2] * 9) - 0.5)) * ss(0.45, 0.6, bl) * r * 0.4, sun = ss(0.45, 0.1, Math.hypot(Math.sin(u * TAU - 2.1), (v - 0.4) * 1.6)) * (Math.cos(u * TAU - 2.1) > 0 ? 0.55 : 0); const dirt = ss(0.42, 0.08, v + (bl - 0.5) * 0.25) * 0.65, scar = ss(0.68, 0.76, n3(p[0] * 13 + 3, p[1] * 24, p[2] * 13)) * r * 0.65, stem = ss(0.86, 1, v) * (0.4 + 0.5 * n3(u * 40, v * 3, 1)); return mix(mix(mix(mix(mix(mix(mix(C('#7a2f0c'), mix(C('#d96a18'), C('#f2a03c'), ss(0.35, 0.8, v * 0.6 + bl * 0.45)), r), C('#f3d6a0'), s.d < 0.5 ? 0 : net), C('#f0b45c'), sun * r * 0.6), C('#ffd08a'), (ss(0.5, 0.75, n3(p[0] * 14, p[1] * 5, p[2] * 14)) * 0.45 + ss(0.45, 0.7, bl) * 0.35) * r), C('#8a6a48'), dirt), C('#c9a878'), scar), C('#7d8a34'), stem) }, { nu: 88, nv: 28, s: [0.1, 0.06, 0, 0], bump: (a, t) => 0.84 + 0.16 * rib(a) + (0.035 * Math.sin(a + 0.9) + 0.02 * Math.sin(a * 2 + 0.5)) * Math.sin(t * 3), dy: (a, t, r) => -0.05 * Math.sin(a + 0.9) * r * ss(0.3, 0.8, t) - 0.03 * (1 - rib(a)) * ss(0.7, 0.86, t) * ss(1, 0.93, t) })
  s.tube([[0, 0.18, 0], [0.01, 0.32, 0], [0.08, 0.44, 0.02], [0.16, 0.47, 0.03]], (t, a) => (0.062 - t * 0.02 + ss(0.2, 0, t) * 0.04) * (1 + 0.16 * Math.cos(a * 5)), (_u, v) => mix(C('#7f8f3e'), C('#c2b878'), v), { nu: 20, nv: 12, s: mat })
  const co: P3[] = []; for (let i = 0; i < 26; i++) { const t = i / 25; co.push([0.06 + t * 0.34 + Math.sin(t * 19) * 0.045, 0.33 + Math.cos(t * 19) * 0.045 - t * t * 0.06, -0.05 - t * 0.2]) } s.tube(co, t => 0.011 * (1.2 - t), G2, { nu: 5, nv: 60, s: leafS })
  s.leaf({ m: at(-0.03, 0.27, -0.02, 1.25, -0.9, 0), len: 0.48, w: 0.27, bend: 0.8, fold: 0.15, belly: 0.55, tip: 0.6, c: DG, c2: C('#8fbb52'), serr: 0.07, ruffle: 0.02, veins: 5, nu: 10, nv: 16, s: leafS })
}
const tomato: B = s => {
  const one = (m: THREE.Matrix4, k: number, g: number) => s.with(m, () => {
    s.lathe([[0, -0.29], [0.14, -0.3], [0.32, -0.18], [0.385, 0.02], [0.32, 0.2], [0.17, 0.27], [0.06, 0.22], [0, 0.19]], (_u, v) => mix(mix(C('#c8301a'), C('#ef6a24'), ss(0.15, 0.85, v)), C('#e0b440'), ss(0.62, 1, v) * (0.45 + g)), { nu: 44, nv: 26, s: [0.95, 0.2, 0, 0], bump: (a, t) => 1 + 0.045 * Math.cos(a * 6 + k) * ss(0.4, 0.95, t) })
    for (let i = 0; i < 6; i++) s.leaf({ m: ring(i / 6 * TAU + k, 0.02, 0.24, 1.35 + hash1(i) * 0.2), len: 0.3, w: 0.045, bend: i % 2 ? -0.9 : 0.55, fold: 0.4, c: DG, c2: G1, veins: 0, belly: 0.8, nv: 8, s: leafS })
  })
  one(at(-0.18, 0, 0.05), 0, 0); one(at(0.36, -0.08, -0.02, 0, 1, -0.12, 0.72), 2, 0.35)
  s.tube([[-0.18, 0.22, 0.05], [-0.14, 0.36, 0.03], [0.1, 0.42, 0]], 0.02, STEM, { s: leafS }); s.tube([[0.34, 0.1, -0.02], [0.28, 0.3, 0], [0.1, 0.42, 0], [-0.1, 0.52, -0.04]], 0.022, STEM, { s: leafS }); dew(s, at(-0.02, 0.17, 0.31), 0.02)
  s.leaf({ m: at(0.06, 0.42, 0, 0.9, 1.2, 0), len: 0.34, w: 0.1, serr: 0.25, bend: 0.6, c: DG, c2: G1, nv: 14, s: leafS })
}
const cabbage: B = s => {
  s.ball(0.325, (u, v, p) => mix(C('#8fbf62'), C('#cfe49a'), v * 0.7 + 0.3 * n3(p[0] * 5, p[1] * 5, p[2] * 5)), { nu: 24, nv: 16, m: at(0, 0.09, 0), s: [0.4, 0.4, 0, 0] })
  const lf = (m: THREE.Matrix4, len: number, w: number, bend: number, cup: number, ruf: number, k: number) => s.leaf({ m, len, w, bend, fold: 0, cup, ruffle: s.d < 0.6 ? ruf * 0.6 : ruf, rf: s.d < 0.6 ? 11 : 34 /* finer waves than the mesh can carry turn into shards */, belly: 1.6, tip: 0.36, nu: s.d < 0.6 ? 24 : 16, nv: s.d < 0.6 ? 30 : 22, s: [0.35, 0.5, 0, 0], col: (u, v) => { const au = Math.abs(u), vein = Math.max(0, 1 - au * 9) + Math.max(0, Math.sin((v * 5 - au * 1.9) * TAU) - 0.72) * 2; return mix(mix(mix(C('#cfe59a'), C('#4f8f50'), ss(0.05, 0.85, v) * k), C('#b9d89a'), ss(0.86, 1, Math.max(au, v)) * 0.6), C('#f0f7cf'), Math.min(1, vein) * 0.65) } })
  for (let i = 0; i < 8; i++) { const R = 0.33 + i * 0.011, B = 2.95 - (i >> 1) * 0.2; lf(ring(i * GOLDEN + 0.3, 0, 0.09 - R, 1.5), R * B, 0.5, -B, 1.0, 0.014, 0.2 + i * 0.09) } // wrapped round the heart
  for (let i = 0; i < 6; i++) lf(ring(i / 6 * TAU, 0.06, -0.26, 1.4 + hash1(i) * 0.1), 0.66, 0.36, -1.55, 0.55, 0.03, 0.8)
  for (let i = 0; i < 7; i++) lf(ring(i / 7 * TAU + 0.4, 0.1, -0.28, 1.32 + hash1(i + 9) * 0.12), 0.7, 0.36, -0.95, 0.3, 0.05, 1)
  dew(s, at(0.2, 0.34, 0.2), 0.022); dew(s, at(-0.12, 0.35, 0.22), 0.016); dew(s, at(0.42, 0.02, 0.3), 0.018)
}
// ------------------------------------------------------------ shore and sky
const driftwood: B = s => {
  const wood = (u: number, v: number, p: P3): RGB => mix(mix(C('#cbbda2'), C('#8d7c66'), n3(Math.sin(u * TAU) * 5, v * 3 + 2, Math.cos(u * TAU) * 5)), C('#5f5142'), ss(0.62, 0.8, Math.sin(u * TAU * 7 + v * 5 + n3(p[0] * 5, p[1] * 5, p[2] * 5) * 5) * 0.5 + 0.5) * 0.55)
  const gr = (r: number) => (t: number, a: number) => r * (1.1 - t * 0.62) * (1 + 0.1 * Math.sin(a * 3 + t * 7) + 0.05 * Math.sin(a * 8 + t * 4) + 0.12 * Math.exp(-(((t - 0.35) * 14) ** 2)))
  s.tube([[-0.5, -0.06, 0.04], [-0.25, 0.02, 0], [0.02, 0.0, 0.05], [0.26, 0.1, -0.02], [0.5, 0.2, 0.02]], gr(0.1), wood, { nu: 26, nv: 36, s: mat }); s.tube([[-0.02, 0.0, 0.04], [0.1, 0.14, 0.09], [0.13, 0.3, 0.06], [0.2, 0.4, 0.1]], gr(0.062), wood, { nu: 16, nv: 18, s: mat }); s.tube([[-0.26, 0.02, 0.02], [-0.3, 0.14, -0.05], [-0.4, 0.23, -0.06]], gr(0.05), wood, { nu: 14, nv: 12, s: mat })
  s.ball(0.03, C('#4a3d30'), { m: at(0.0, 0.02, 0.135, 0, 0, 0, [1.2, 0.8, 0.4]), s: mat })
}
const feather: B = s => {
  s.with(at(0, 0, 0, 0, 0, -0.5), () => {
    const ax = (v: number): P3 => [0.1 * Math.sin(v * 2.2), -0.55 + v * 1.1, 0.07 * Math.sin(v * 3)]
    for (const q of [-1, 1]) s.surface({ nu: s.seg(10, 4), nv: s.seg(110, 40), s: [0.45, 0.6, 0, 0], p: (u, v) => { const t = 0.17 + v * 0.83, a = ax(t), sh = Math.pow(Math.sin(Math.PI * Math.pow(v * 0.97 + 0.02, 0.8)), 0.6), n = hash1(Math.floor(v * 14) + q * 40) > 0.72 ? ss(0.75, 1, u) * 0.2 * (v * 14 % 1) : 0, w = (q > 0 ? 0.17 : 0.1) * sh * (1 - n); return [a[0] + q * u * w, a[1] + u * w * 0.62, a[2] + u * u * 0.035 + 0.004 * Math.sin(v * 300)] }, c: (u, v) => { if (v < 0.12) return mix(C('#e9e6e0'), C('#aab4c4'), v * 6); const bar = ss(0.1, 0.5, Math.sin((v * 13 - u * 0.75) * TAU)); return q > 0 ? mix(mix(C('#2f7fd8'), C('#a4d8ff'), 0.5 + 0.5 * Math.sin((v * 13 - u * 0.75) * TAU + 2)), C('#122038'), bar * 0.9) : mix(C('#3a4660'), C('#7d8ba6'), u * 0.7 + Math.sin(v * 160) * 0.12) } })
    s.tube([ax(0), ax(0.25), ax(0.5), ax(0.75), ax(1)], t => 0.014 * (1.08 - t), (_u, v) => mix(C('#f4eee0'), C('#5a6070'), v), { nu: 8, nv: 20, s: [0.7, 0.3, 0, 0] })
  })
}
const riverstone: B = s => {
  const st = (m: THREE.Matrix4, r: number, k: number, a: RGB, b: RGB, band: number) => s.ball(r, (_u, _v, p) => { const g = n3(p[0] * 34 + k, p[1] * 34, p[2] * 34), l = p[1] * 1.6 + p[0] * 0.5 + n3(p[0] * 3, p[1] * 3, p[2] * 3 + k) * 0.25; return mix(mix(mix(a, b, n3(p[0] * 4 + k, p[1] * 4, p[2] * 4)), g > 0.72 ? C('#e6e6e2') : C('#3d444c'), Math.abs(g - 0.5) > 0.24 ? 0.32 : 0), C('#eceae2'), band * ss(0.05, 0.02, Math.abs(l - 0.2))) }, { nu: 44, nv: 28, s: [0.92, 0, 0, 0], m, f: (x, y, z) => 1 + 0.12 * Math.sin(x * 2 + k) * z + 0.05 * Math.sin(y * 3 + x * 2 + k) })
  st(at(-0.08, 0, 0, 0.05, 0.4, 0.06, [1.15, 0.6, 0.92]), 0.38, 1, C('#93a2ae'), C('#bcc6ca'), 1); st(at(0.36, -0.09, 0.2, 0, 1, 0, [1.15, 0.68, 0.9]), 0.18, 5, C('#c0a08c'), C('#dcc0a8'), 0); st(at(-0.02, 0.27, 0.02, 0.0, 2, 0.05, [1.15, 0.55, 0.95]), 0.2, 9, C('#7f9792'), C('#b0c3ba'), 0)
}
const nugget = (a: string, b: string, d: string): B => s => {
  const lump = (m: THREE.Matrix4, r: number, k: number) => s.ball(r, (_u, _v, p) => { const g = n3(p[0] * 9 + k, p[1] * 9, p[2] * 9); return mix(mix(C(a), C(b), ss(0.3, 0.75, g)), C(d), ss(0.36, 0.2, g) * 0.75) }, { nu: 40, nv: 28, m, s: [0.95, 0, 0, 1], f: (x, y, z) => 0.8 + 0.34 * n3(x * 2.1 + k, y * 2.1, z * 2.1) + 0.13 * n3(x * 5 + k, y * 5, z * 5) - 0.05 * ss(0.4, 0.2, n3(x * 9 + k, y * 9, z * 9)) })
  lump(at(-0.1, 0, 0, 0, 0, 0.2, [1.15, 0.86, 0.95]), 0.36, 2); lump(at(0.28, 0.08, 0.06), 0.24, 7); lump(at(0.05, 0.26, -0.04), 0.21, 12); lump(at(0.42, -0.17, 0.2), 0.12, 5)
}
/** Native silver grows as curling wires out of dark stone, so it never reads as grey gold. */
const silverWire: B = s => {
  s.ball(0.4, (_u, v, p) => { const g = n3(p[0] * 9, p[1] * 9, p[2] * 9); return mix(mix(C('#34313f'), C('#6d6a78'), g), C('#8f8c96'), ss(0.6, 0.9, v) * g) }, { nu: 40, nv: 26, m: at(0, -0.24, 0, 0, 0, 0, [1.25, 0.62, 1]), s: [0.14, 0, 0, 0], f: (x, y, z) => 0.76 + 0.3 * n3(x * 2.4, y * 2.4 + 5, z * 2.4) + 0.12 * n3(x * 6, y * 6, z * 6) })
  for (let i = 0; i < 9; i++) { const a = i * GOLDEN, h = 0.62 - i * 0.045, R = 0.07 + hash1(i) * 0.05, x = Math.sin(a) * 0.05 * Math.sqrt(i), z = Math.cos(a) * 0.05 * Math.sqrt(i), c: P3[] = []; for (let k = 0; k <= 16; k++) { const t = k / 16, q = t * t * 5.2, l = 0.34 * t * (0.3 + i * 0.1); c.push([x * 2 + Math.sin(a) * (l + R * Math.sin(q) * t * 1.6), -0.12 + h * (t - 0.42 * t * t * t) + R * (1 - Math.cos(q)) * t * 0.4, z * 2 + Math.cos(a) * (l + R * Math.sin(q) * t * 1.6)]) }
    s.tube(c, t => 0.062 * (1.05 - t * 0.72), (_u, v) => mix(C('#9aa6b8'), C('#f4f7fb'), 0.35 + v * 0.6), { nu: 9, nv: 30, s: [0.95, 0, 0, 1] }) }
}
// ------------------------------------------------------------ gems
/** Hexagonal crystal standing on y=0 with an off-centre point. */
export const prism = (j: Sculpt, m: THREE.Matrix4, r: number, h: number, tip: number, c: RGB, c2: RGB, n = 6, s: Surf = [0, 0.5, 1, 0], k = 0) => {
  const T: P3[][] = [], off = (hash1(k + 5) - 0.5) * r * 0.5, A = (i: number, y: number, q = 1): P3 => { const a = i / n * TAU + (i % 2 ? 0.1 : -0.06), w = r * q * (0.92 + hash1(i % n + k) * 0.16); return [Math.sin(a) * w, y, Math.cos(a) * w] }, hh = (i: number) => h * (0.94 + hash1(i % n + k * 3) * 0.12), top: P3 = [off, h + tip, off * 0.6]
  // each side is a flat plate; between two plates runs a thin polished bevel, which is what catches the light on a real crystal
  const bev = j.d > 0.3 ? 0.075 : 0, L = (p: P3, q: P3, t: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], ring3 = (i: number): [P3, P3, P3] => { const a = A(i, 0, 0.94), d = A(i, hh(i)); return [a, d, [d[0] * 0.86 + top[0] * 0.14, d[1] + tip * 0.2, d[2] * 0.86 + top[2] * 0.14]] }, edge: boolean[] = [], add = (e: boolean, ...t: P3[][]) => { for (const x of t) { T.push(x); edge.push(e) } }
  for (let i = 0; i < n; i++) {
    const p = ring3(i), q = ring3(i + 1), o = ring3((i + n - 1) % n), l = p.map((x, k3) => L(x, q[k3], bev)), r2 = p.map((x, k3) => L(q[k3], x, bev)), b = p.map((x, k3) => L(x, i ? o[k3] : ring3(n - 1)[k3], bev))
    add(false, [l[0], r2[0], r2[1]], [l[0], r2[1], l[1]], [l[1], r2[1], r2[2]], [l[1], r2[2], l[2]], [l[2], r2[2], top]); if (bev) add(true, [b[0], l[0], l[1]], [b[0], l[1], b[1]], [b[1], l[1], l[2]], [b[1], l[2], b[2]], [b[2], l[2], top])
  }
  j.facets(T, (_i, f, p) => { const t = p[1] / (h + tip), x = mix(mix(mul(c, 0.22), c, ss(-0.05, 0.45, t)), c2, ss(0.35, 1, t)); return edge[f] ? mix(x, C('#ffffff'), 0.1) : x }, s, m)
}
const matrixRock = (s: Sculpt, w: number, h: number, a = C('#7d7672'), b = C('#b3a898'), inn?: RGB) => s.ball(w, (_u, v, p) => mix(mix(a, b, n3(p[0] * 9, p[1] * 9, p[2] * 9)), inn ?? b, inn ? ss(0.7, 0.85, v) : 0), { nu: 30, nv: 18, s: mat, m: at(0, 0, 0, 0, 0, 0, [1, h, 0.85]), f: (x, y, z) => 0.9 + 0.26 * n3(x * 3 + 2, y * 3, z * 3) - 0.18 * ss(0.62, 1, y) })
const quartz: B = (s, j) => { matrixRock(s, 0.36, 0.42, C('#8d7a74'), C('#d3c2b6')); const a = C('#e47a9c'), b = C('#ffd3df'); [[0, 0.06, 0, 0, 0, 0.165, 0.46, 0.2], [0.21, 0.03, 0.08, 0.1, -0.5, 0.115, 0.3, 0.15], [-0.22, 0.03, 0.06, 0.12, 0.45, 0.125, 0.33, 0.16], [0.07, 0.02, 0.24, 0.55, -0.12, 0.095, 0.2, 0.12], [-0.1, 0.03, -0.2, -0.5, 0.15, 0.1, 0.32, 0.13], [0.3, 0, -0.1, -0.2, -0.85, 0.07, 0.2, 0.1], [-0.12, 0.0, 0.27, 0.8, 0.35, 0.06, 0.13, 0.08]].forEach((q, i) => prism(j, at(q[0], q[1], q[2], q[3], 0, q[4]), q[5], q[6], q[7], a, b, 6, [0, 0.5, 1, 0], i)) }
const amber: B = (s, j) => {
  j.lathe([[0, -0.42], [0.2, -0.4], [0.36, -0.2], [0.37, 0.03], [0.26, 0.28], [0.1, 0.47], [0, 0.52]], (_u, v) => mix(C('#c25c08'), C('#f7a024'), v), { nu: 44, nv: 30, s: [1, 0.6, 0.35, 0], m: at(0, 0, 0, 0, 0, -0.32), bump: (a, t) => 1 + 0.05 * Math.sin(a * 2 + t * 4) + 0.03 * Math.sin(a * 3 - t * 7) })
  // Colin. Set just proud of the surface, where the amber thins.
  s.with(at(0.05, 0.02, 0.352, 0.1, 0.12, 0.5, 0.82), () => { const k = C('#2a1206'); s.ball(0.05, k, { nu: 10, nv: 8, s: skin, m: at(0, 0, 0, 0, 0, 0, [0.72, 1.6, 0.35]) }); s.ball(0.034, k, { nu: 8, nv: 6, s: skin, m: at(0, 0.095, 0, 0, 0, 0, [1, 0.9, 0.4]) }); for (const q of [-1, 1]) { s.leaf({ m: at(q * 0.01, 0.04, 0.012, 0, 0, q * -2.35), len: 0.17, w: 0.04, bend: 0.05, c: C('#8a4a12'), c2: C('#e8a040'), veins: 0, nv: 6, s: pet }); for (let i = 0; i < 3; i++) s.tube([[q * 0.02, 0.05 - i * 0.035, 0], [q * 0.08, 0.07 - i * 0.055, 0.005], [q * 0.12, 0.03 - i * 0.06, 0]], 0.0045, k, { nu: 4, nv: 4 }) } })
}
const amethyst: B = (s, j) => {
  s.with(at(0, 0, 0, 0.62, 0, 0), () => {
    s.lathe([[0, -0.36], [0.25, -0.32], [0.45, -0.12], [0.49, 0.06], [0.44, 0.1], [0.38, 0.03], [0.28, -0.1], [0.12, -0.18], [0, -0.2]], (_u, v, p) => v < 0.5 ? mix(C('#6d625c'), C('#a1948a'), n3(p[0] * 11, p[1] * 11, p[2] * 11)) : mix(C('#e9e2ee'), C('#6f3fae'), ss(0.52, 0.66, v)), { nu: 40, nv: 26, s: mat, bump: (a, t) => (1 + 0.07 * Math.sin(a * 3) + 0.04 * Math.sin(a * 5 + 1)) * (1 + 0.05 * Math.sin(a * 13 + t * 20) * ss(0.5, 0.3, t)) })
    for (let i = 0; i < 40; i++) { const r = Math.sqrt((i + 0.3) / 40) * 0.37, h = hash1(i * 5), a = i * GOLDEN; prism(j, ring(a, r, -0.2 + r * r * 1.3, -r * 1.25 + (h - 0.5) * 0.4), 0.052 + h * 0.03, 0.06 + h * 0.14 * (1.1 - r), 0.085 + h * 0.03, C('#4d1f96'), C('#c79bff'), 6, [0, 0.5, 1, 0], i) }
  })
}
const aquamarine: B = (s, j) => { matrixRock(s, 0.3, 0.34, C('#a39d92'), C('#e2dccf')); const a = C('#2fa6c0'), b = C('#c4f6f4'); prism(j, at(0.02, 0.0, 0, 0.05, 0, -0.1), 0.155, 0.74, 0.07, a, b, 6, [0, 0.5, 1, 0], 2); prism(j, at(-0.17, 0, 0.08, 0.15, 0, 0.36), 0.095, 0.42, 0.05, a, b, 6, [0, 0.5, 1, 0], 7); prism(j, at(0.18, 0, 0.1, 0.25, 0, -0.55), 0.075, 0.27, 0.04, a, b, 6, [0, 0.5, 1, 0], 11) }
const emerald: B = (s, j) => {
  matrixRock(s, 0.4, 0.4, C('#3e4148'), C('#74777c')); const a = C('#04603a'), b = C('#3fd98c')
  const stub = (m: THREE.Matrix4, r: number, h: number, k: number) => { const T: P3[][] = [], P = (i: number, y: number, q: number): P3 => { const t = i / 6 * TAU + 0.2; return [Math.sin(t) * r * q, y, Math.cos(t) * r * q] }; for (let i = 0; i < 6; i++) { const A = P(i, 0, 0.98), B1 = P(i + 1, 0, 0.98), D = P(i, h, 1), E = P(i + 1, h, 1), F = P(i, h + r * 0.17, 0.8), H = P(i + 1, h + r * 0.17, 0.8); T.push([A, B1, E], [A, E, D], [D, E, H], [D, H, F], [F, H, [0, h + r * 0.17, 0]]) } j.facets(T, (_i, _f, p) => mix(a, b, ss(0, h * 1.3, p[1])), [0, 0.5, 1, k], m) }
  stub(at(0, 0.02, 0.02, 0.1, 0, -0.08), 0.215, 0.5, 1); stub(at(-0.25, 0.01, 0.12, 0.25, 0.3, 0.5), 0.125, 0.29, 2); stub(at(0.26, 0.02, 0.08, 0.2, 0.7, -0.52), 0.115, 0.25, 3); stub(at(0.03, 0, 0.26, 0.85, 0.1, 0), 0.085, 0.17, 4)
}
const moonstone: B = (s, j) => { // a cabochon still half in its feldspar, broken open on one side so the blue shows
  s.ball(0.46, (_u, _v, p) => { const a = n3(p[0] * 5, p[1] * 5, p[2] * 5), c = mix(C('#8f7f74'), C('#e2d3c0'), ss(0.25, 0.75, a)); return mix(mix(c, C('#fff6e8'), ss(0.62, 0.7, n3(p[0] * 11 + 4, p[1] * 11, p[2] * 11)) * 0.7), C('#4f4744'), ss(0.7, 0.76, n3(p[0] * 17, p[1] * 17 + 9, p[2] * 17)) * 0.8) }, { nu: 60, nv: 40, s: [0.2, 0, 0, 0], m: at(0, -0.14, -0.06, 0, 0.4, 0, [1.08, 0.78, 0.86]), f: (x, y, z) => { let d = 1; for (const [a, b, c, k] of [[0.8, 0.3, 0.5, 0.8], [-0.7, 0.45, 0.55, 0.82], [0.1, 0.85, -0.5, 0.8], [-0.5, -0.2, -0.84, 0.84], [0.62, -0.5, -0.6, 0.86], [0, -0.95, 0.3, 0.78], [-0.86, -0.4, 0.3, 0.86], [0.2, -0.5, 0.84, 0.86]]) { const q = x * a + y * b + z * c; if (q > 0) d = Math.min(d, k / q) } return d + (n3(x * 4, y * 4, z * 4) - 0.5) * 0.08 } })
  j.ball(0.4, (_u, v, p) => mix(mix(C('#dfeaff'), C('#5f9bff'), ss(0.1, 0.85, 0.5 + p[0] * 0.9 - p[1] * 1.1) * 0.85), C('#ffffff'), ss(0.8, 1, v) * 0.5), { nu: 48, nv: 32, s: [2, 0.55, 0.3, 0], m: at(-0.03, 0.12, 0.1, 0.5, 0, -0.18, [0.98, 0.82, 0.8]), f: (x, y, z) => { const q = x * 0.62 + y * 0.34 + z * 0.7; return q > 0.86 ? 0.86 / q : 1 } })
  for (const [x, y, z, r, a] of [[0.36, -0.12, 0.3, 0.13, 0.5], [-0.4, -0.2, 0.26, 0.1, 2]]) j.ball(r, (_u, v) => mix(C('#7fb0ff'), C('#f3f7ff'), v), { nu: 22, nv: 14, s: [2, 0.55, 0.25, 0], m: at(x, y, z, 0.4, a, 0.3, [1.2, 0.8, 0.9]) })
}
const sunopal: B = (s, j) => {
  s.lathe([[0, -0.36], [0.24, -0.35], [0.44, -0.2], [0.485, 0.02], [0.45, 0.1], [0.38, 0.08]], (_u, v, p) => mix(mix(C('#4a3026'), C('#8a5a3c'), n3(p[0] * 9, p[1] * 9, p[2] * 9)), C('#c88a5a'), ss(0.8, 1, v) * 0.6), { nu: 36, nv: 18, s: mat, m: at(0, 0, 0, 0.35, 0, 0), bump: (a, t) => 1 + 0.06 * Math.sin(a * 4 + 1) + 0.03 * Math.sin(a * 9 + t * 9) })
  j.ball(0.41, [1.0, 0.62, 0.36], { nu: 52, nv: 34, s: [3, 0.5, 0.6, 0], m: at(0, 0.03, 0.03, 0.35, 0, 0, [1, 0.86, 1]), f: (x, _y, z) => 1 + 0.03 * Math.sin(x * 4) * Math.cos(z * 3) })
}

// ------------------------------------------------------------ registry
/** Colours that only appear when two flowers have been neighbours for a while. parent -> [id suffix, name, description, palette, mate]. */
export const CROSSES: { id: string; of: string; mate: string; name: string; desc: string; color: string; pal: Pal }[] = [
  { id: 'daisy-rose', of: 'daisy', mate: 'poppy', name: 'Blushing daisy', desc: 'Something was said to it.', color: '#f4a9b8', pal: ['#e0708e', '#ffe3e4', '#e8902a', 'cross'] },
  { id: 'poppy-apricot', of: 'poppy', mate: 'sunflower', name: 'Apricot poppy', desc: 'The colour of a late lunch.', color: '#f7a765', pal: ['#ee7f3c', '#ffd09a', '#5a3018', 'cross'] },
  { id: 'lavender-white', of: 'lavender', mate: 'daisy', name: 'Snow lavender', desc: 'Smells the same. Feels superior.', color: '#f2eefa', pal: ['#b9b0d4', '#ffffff', '#e6e0f2', 'cross'] },
  { id: 'foxglove-apricot', of: 'foxglove', mate: 'poppy', name: 'Peach foxglove', desc: 'A fox did ask, this time.', color: '#f5b48c', pal: ['#e07f58', '#ffdcb8', '#fff6e0', 'cross'] },
  { id: 'bluebell-pink', of: 'bluebell', mate: 'foxglove', name: 'Pink bluebell', desc: 'The name is under review.', color: '#eea0c8', pal: ['#cf5a9c', '#ffc6e0', '#fff0c8', 'cross'] },
  { id: 'sunflower-russet', of: 'sunflower', mate: 'poppy', name: 'Russet sunflower', desc: 'Has seen things, facing west.', color: '#b4481f', pal: ['#7a1f14', '#e8762c', '#2c1812', 'cross'] },
  { id: 'moonbell-rose', of: 'moonbell', mate: 'foxglove', name: 'Dawnbell', desc: 'Stayed up so late it got early.', color: '#ffc3d6', pal: ['#c05a9c', '#ffe6ea', '#fff0b0', 'cross'] },
]
const FLOWERS: Record<string, (p?: Pal) => B> = { daisy, poppy, lavender, foxglove, bluebell, sunflower, moonbell }
const BUILD: Record<string, B> = {
  ...meadowModels({ blossom, disc, stalk, strap, moss }),
  apple, plum, pear, blackberry, strawberry, blueberry, cloudberry, acorn, hazelnut, chestnut, pinecone, chanterelle, porcini, flyagaric, morel, glowcap, waterlily, carrot, pumpkin, tomato, cabbage, 'coffee-cherry': cherryItem, 'tea-leaves': teaItem, honey: honeyItem, 'moon-melon': moonMelon, 'evening-primrose': primrose, wheat: sheaf(false), oats: sheaf(true), flour: sack(false), 'flour-fine': sack(true), bread: loaf(false), 'bread-fine': loaf(true), driftwood, feather, riverstone,
  silver: silverWire, gold: nugget('#e0a128', '#ffe08a', '#8a4f10'), quartz, amber, amethyst, aquamarine, emerald, moonstone, sunopal,
  ...Object.fromEntries(Object.entries(FLOWERS).map(([k, f]) => [k, f()])), ...Object.fromEntries(CROSSES.map(c => [c.id, FLOWERS[c.of](c.pal)])),
}
export const isPerfect = (id: string) => id.startsWith('perfect-')
export const baseId = (id: string) => isPerfect(id) ? id.slice(8) : id
export interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; wind?: THREE.Material }
const parts = new Map<string, Part[]>()
/** The rare varieties (rare.ts): what each is a sort of, and who builds it. */
export const rareOf: Record<string, string> = {}, extraParts: ((id: string, lod: 0 | 1 | 2 | 3) => Part[] | null)[] = []
/** Shared geometry for an item. lod 0 = held and icons, 1 = close by in the world, 2 = across a clearing, 3 = across a field. */
export function itemParts(id: string, lod: 0 | 1 | 2 | 3 = 0): Part[] {
  const b = baseId(id), key = `${id}:${lod}`; let r = parts.get(key); if (r) return r; for (const f of extraParts) if ((r = f(id, lod) ?? undefined)) return r
  if (isPerfect(id)) { r = itemParts(b, lod).map(p => ({ geo: p.geo, mat: p.mat === plantMat ? goldMat : p.mat })); parts.set(key, r); return r }
  if (NEW_FRUIT.includes(b)) { let geo = fruitGeometry(b, [1, 0.42, 0.16, 0.05][lod]); const most = [1e9, 900, 260, 60][lod] * 3 // strings and plates of beads are hung by the hundred
    for (let e = [0, 0.025, 0.045, 0.09][lod]; lod && geo.index!.count > most && e < 0.3; e *= 1.35) geo = coarse([{ geo: fruitGeometry(b, [1, 0.42, 0.16, 0.05][lod]), m: new THREE.Matrix4() }], e)
    geo.name = key; r = [{ geo, mat: plantMat, wind: plantWindMat }]; parts.set(key, r); return r }
  const d = [1, 0.42, 0.16, 0.05][lod], s = new Sculpt(d), j = new Sculpt([1, 0.5, 0.3, 0.16][lod]); BUILD[b](s, j); (s.pos.length ? s : j).fit(1, s.pos.length ? [j] : []); r = []
  if (s.pos.length) r.push({ geo: s.geometry(), mat: plantMat, wind: plantWindMat }); if (j.pos.length) r.push({ geo: j.geometry(), mat: gemMat })
  if (lod > 1) for (const p of r) if (p.geo.index!.count > (lod === 2 ? 7500 : 900)) { const g = coarse([{ geo: p.geo, m: new THREE.Matrix4() }], lod === 2 ? 0.03 : 0.075); p.geo.dispose(); p.geo = g } // husks and bells keep far too much when only their curves are thinned
  r.forEach(p => { p.geo.name = key }); parts.set(key, r); return r
}
/** Just the one: a giant does not come in pairs. */
let alone = false
export function soloParts(id: string, lod: 0 | 1 | 2 | 3): Part[] { const key = `${id}:${lod}`, had = parts.get(key); parts.delete(key); alone = true; const r = itemParts(id, lod); alone = false; if (had) parts.set(key, had); else parts.delete(key); return r }
const hung = new Map<Part[], Part[]>()
/** An item as it hangs in a tree. */
export function hungParts(id: string, lod: 0 | 1 | 2 | 3 = 0): Part[] { const p = itemParts(id, lod); let r = hung.get(p); if (!r) hung.set(p, r = p.map(q => ({ geo: q.geo, mat: hanging(q.mat) }))); return r }
export function buildItem(id: string, lod: 0 | 1 = 0) { const g = new THREE.Group(); for (const p of itemParts(id, lod)) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; g.add(m) } g.name = id; return g }
/** Attaches builders to the shared defs, adds cross-breeds and the perfect specimens of anything that can be grown. */
/** Not planted from the bag, but there is a perfect one all the same. */
const BEST = ['coffee-cherry', 'tea-leaves', 'honey']
export function itemDefs(have: ItemDef[]): ItemDef[] {
  const out: ItemDef[] = have.filter(d => BUILD[d.id]).map(d => ({ ...d, build: () => buildItem(d.id) }))
  for (const c of CROSSES) { const o = have.find(d => d.id === c.of)!; out.push({ ...o, id: c.id, name: c.name, desc: c.desc, color: c.color, value: Math.round(o.value * 2.2) + 4, rarity: Math.min(3, o.rarity + 2) as 0, growsInto: c.id, tags: ['cross'], build: () => buildItem(c.id) }) }
  for (const d of out.filter(d => d.growsInto || BEST.includes(d.id))) out.push({ ...d, id: `perfect-${d.id}`, name: `Perfect ${d.name.toLowerCase()}`, desc: 'Gold at the edges. It knows.', value: d.value * 3, rarity: Math.min(3, d.rarity + 1) as 0, tags: [...d.tags ?? [], 'perfect'], build: () => buildItem(`perfect-${d.id}`) })
  return out
}
