/** Things with roots: fruit trees, berry bushes, and every stage a garden plant goes through. Real metres. */
import * as THREE from 'three'
import { at, C, GOLDEN, hash1, mix, mul, n3, ring, Sculpt, ss, TAU, type P3, type RGB, type Surf } from './geo.ts'
import { plantMat, plantWindMat, goldMat } from './materials.ts'
import { baseId, CROSSES, isPerfect, itemParts, type Part } from './models.ts'
const leafS: Surf = [0.3, 0.8, 0, 0], bark: Surf = [0.08, 0, 0, 0], pet: Surf = [0.1, 0.95, 0, 0]
const G1 = C('#5f9a3a'), G2 = C('#a6cf52'), DG = C('#35703a')
const part = (s: Sculpt): Part[] => [{ geo: s.geometry(), mat: plantMat, wind: plantWindMat }]
interface Leafy { c0: RGB; c1: RGB; c2: RGB; len: number; w: number; serr?: number; blossom?: RGB }
/** A lobe of foliage: a dark lumpy core, wrapped in overlapping leaves whose normals follow the lobe so light rolls over it. */
function lobe(s: Sculpt, x: number, y: number, z: number, r: number, n: number, o: Leafy, seed: number, flat = 0.82) {
  s.ball(r * 0.86, (_u, v) => mix(mul(o.c0, 0.6), mul(mix(o.c0, o.c1, 0.6), 0.9), v), { nu: 14, nv: 9, s: bark, m: at(x, y, z, 0, seed, 0, [1, flat, 1]), f: (a, b, c) => 0.86 + 0.28 * n3(a * 2.3 + seed, b * 2.3, c * 2.3) })
  const N = Math.round(n * s.d), big = Math.sqrt(1 / s.d) ** 0.92 * 0.92
  for (let i = 0; i < N; i++) {
    const h = hash1(i * 7 + ((seed * 131) | 0)), h2 = hash1(i * 13 + ((seed * 77) | 0) + 5000), h3 = hash1(i * 5 + ((seed * 53) | 0) + 9000), v = Math.max(-0.8, 1 - (i + 0.5) / N * 1.75 - h3 * 0.12), q = Math.sqrt(1 - v * v), a = i * GOLDEN + seed + (h2 - 0.5) * 0.7, lump = 0.86 + 0.26 * n3(Math.sin(a) * q * 2.3 + seed, v * 2.3, Math.cos(a) * q * 2.3), R = r * lump * (0.86 + h * 0.16)
    const px = Math.sin(a) * q * R, py = v * R * flat, pz = Math.cos(a) * q * R, k0 = s.pos.length, tilt = Math.acos(v)
    const lit = ss(-0.7, 0.95, v + (h - 0.5) * 0.7), c = mix(mix(o.c0, o.c1, ss(0, 0.6, lit)), o.c2, ss(0.55, 1.05, lit)), L = o.len * (0.62 + h2 * 0.5) * big
    if (o.blossom && h > 0.62) { for (let p = 0; p < 5; p++) s.leaf({ m: at(x + px * 1.03, y + py * 1.03, z + pz * 1.03, 0, a, 0).multiply(at(0, 0, 0, tilt, 0, 0)).multiply(ring(p / 5 * TAU, 0, 0, 1.1)), len: L * 0.4, w: L * 0.2, bend: -0.5, c: mix(o.blossom, C('#ffffff'), 0.3), c2: mix(o.blossom, C('#ffffff'), 0.55), nu: 2, nv: 4, veins: 0, vein: 0, s: pet }) }
    else s.leaf({ m: at(x + px, y + py, z + pz, 0, a, 0).multiply(at(0, 0, 0, tilt + 0.25 + h * 0.8, 0, (h3 - 0.5) * 2.2)).multiply(new THREE.Matrix4().makeRotationY((h2 - 0.5) * 2.0)), len: L, w: L * o.w, bend: 0.7, fold: 0.25, c: mul(c, 0.82), c2: mix(c, o.c2, 0.18), vein: 0.12, veins: 0, nu: 2, nv: 4, serr: o.serr, s: leafS })
    for (let k = k0; k < s.pos.length; k += 3) { const nx = s.nor[k] * 0.3 + px / R, ny = s.nor[k + 1] * 0.3 + py / R + 0.1, nz = s.nor[k + 2] * 0.3 + pz / R, l = Math.hypot(nx, ny, nz) || 1; s.nor[k] = nx / l; s.nor[k + 1] = ny / l; s.nor[k + 2] = nz / l }
  }
}
export interface Woody { parts: Part[]; /** where fruit hangs, local metres */ anchors: P3[]; r: number; h: number }
const cache = new Map<string, Woody>()
export const TREES: Record<string, { leaf: Leafy; bark: [RGB, RGB]; h: number; spread: number; fruit: number; n: number; lean: number; name: string }> = {
  apple: { name: 'apple tree', leaf: { c0: C('#2f6b3a'), c1: C('#5f9d3a'), c2: C('#b3d455'), len: 0.27, w: 0.34 }, bark: [C('#4d3b30'), C('#8a7360')], h: 3.7, spread: 1.5, fruit: 0.215, n: 9, lean: 0.16 },
  plum: { name: 'plum tree', leaf: { c0: C('#34463c'), c1: C('#5a6f44'), c2: C('#a9b85c'), len: 0.25, w: 0.3 }, bark: [C('#3b2c31'), C('#78605e')], h: 3.5, spread: 1.4, fruit: 0.19, n: 10, lean: -0.12 },
  pear: { name: 'pear tree', leaf: { c0: C('#24634a'), c1: C('#4b9350'), c2: C('#9fd062'), len: 0.24, w: 0.38 }, bark: [C('#4a4038'), C('#93836e')], h: 4.3, spread: 1.25, fruit: 0.24, n: 9, lean: 0.08 },
  hazelnut: { name: 'hazel', leaf: { c0: C('#386a2e'), c1: C('#74a53a'), c2: C('#cbdc62'), len: 0.32, w: 0.46, serr: 0.08 }, bark: [C('#5b4632'), C('#a08560')], h: 3.0, spread: 1.4, fruit: 0.24, n: 9, lean: 0 },
  chestnut: { name: 'chestnut', leaf: { c0: C('#2c5f30'), c1: C('#5c9436'), c2: C('#bccf50'), len: 0.42, w: 0.22, serr: 0.09 }, bark: [C('#46392f'), C('#85705a')], h: 5.2, spread: 1.95, fruit: 0.28, n: 10, lean: 0.1 },
  acorn: { name: 'oak', leaf: { c0: C('#2d5a32'), c1: C('#5b8c36'), c2: C('#b9c850'), len: 0.3, w: 0.32, serr: 0.16 }, bark: [C('#41372f'), C('#8b7b66')], h: 5.4, spread: 2.15, fruit: 0.22, n: 11, lean: -0.1 },
}
/** grow 0..1: sapling to full tree. blossom: before the first fruit. */
export function treeModel(id: string, lod: 0 | 1 | 2, variant = 0, grow = 1, blossom = false): Woody {
  const key = `${id}:${lod}:${variant}:${grow}:${blossom}`; let r = cache.get(key); if (r) return r
  const T = TREES[id], s = new Sculpt([0.62, 0.3, 0.1][lod]), H = T.h * grow, W = T.spread * grow, sd = variant * 17 + id.length * 3, R = (0.13 + T.h * 0.022) * (0.35 + grow * 0.65), hz = (i: number) => hash1(sd + i * 11), leaf = blossom ? { ...T.leaf, blossom: id === 'plum' ? C('#f4b6cb') : C('#fbdfe4') } : T.leaf
  const col = (u: number, v: number, p: P3): RGB => { const g = n3(Math.sin(u * TAU) * 3.2, p[1] * 2.2 + sd, Math.cos(u * TAU) * 3.2), rg = Math.abs(Math.sin(u * TAU * 5 + g * 6 + p[1] * 2)); return mix(mix(mul(T.bark[0], 0.8), T.bark[1], g * 0.5 + rg * 0.45), C('#6d9440'), ss(0.5, 0.05, p[1]) * 0.55 * ss(0.3, 0.7, g) + v * 0) }
  const fork: P3 = [T.lean * H * 0.45, H * 0.4, 0.06 * H * (hz(1) - 0.5)], trunk: P3[] = [[0, -0.15, 0], [T.lean * 0.12 * H + 0.03, H * 0.12, 0.02], [T.lean * 0.32 * H - 0.05 * grow, H * 0.27, 0.05 * grow], fork, [fork[0] * 1.15, H * 0.56, fork[2]]]
  s.tube(trunk, (t, a) => R * (1.15 - t * 0.6 + 0.95 * Math.exp(-t * 9) * (0.75 + 0.5 * Math.cos(a * 5 + sd))) * (1 + 0.07 * Math.sin(a * 7 + t * 9)), col, { nu: 18, nv: 18, s: bark })
  if (grow > 0.5) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + sd; s.tube([[Math.sin(a) * R * 0.7, 0.16, Math.cos(a) * R * 0.7], [Math.sin(a) * R * 1.9, 0.045, Math.cos(a) * R * 1.9], [Math.sin(a + 0.25) * R * 3.3, -0.08, Math.cos(a + 0.25) * R * 3.3]], t => R * 0.36 * (1.1 - t * 0.7), col, { nu: 8, nv: 6, s: bark }) }
  const n = Math.max(3, Math.round(T.n * (0.35 + grow * 0.65))), anchors: P3[] = [], lobes: [number, number, number, number][] = []
  for (let i = 0; i < n; i++) { const top = i >= n - 2, a = i * GOLDEN + sd, rr = top ? W * 0.36 : W * (0.74 + hz(i) * 0.34), y = top ? H * (0.84 + (i - n + 2) * 0.03) : H * (0.5 + hz(i + 5) * 0.3), lr = W * (0.3 + hz(i + 9) * 0.19) * (top ? 1.15 : 1); lobes.push([fork[0] + Math.sin(a) * rr, y, Math.cos(a) * rr, lr]) }
  lobes.push([fork[0], H * 0.74, 0, W * 0.44])
  lobes.forEach(([x, y, z, lr], i) => { if (i < n) s.tube([[fork[0], fork[1] - 0.1 * grow, fork[2]], [fork[0] + (x - fork[0]) * 0.35, fork[1] + (y - fork[1]) * 0.55, z * 0.35], [fork[0] + (x - fork[0]) * 0.85, y - lr * 0.1, z * 0.85]], t => R * 0.62 * (1.05 - t * 0.75), col, { nu: 8, nv: 8, s: bark }); lobe(s, x, y, z, lr, Math.round([330, 260, 330][lod] * (0.5 + grow * 0.5)), leaf, sd + i * 1.7) })
  for (let i = 0; i < n * 5 && anchors.length < 30; i++) { const l = lobes[i % n]; const a = Math.atan2(l[0] - fork[0], l[2]) + (hz(i + 30) - 0.5) * 2.4, e = hz(i + 40) * 1.5 - 0.85, q = l[3] * 1.12 * Math.cos(e); anchors.push([l[0] + Math.sin(a) * q, l[1] + l[3] * 0.94 * Math.sin(e), l[2] + Math.cos(a) * q]) }
  r = { parts: part(s), anchors, r: R * 1.25, h: H }; r.parts[0].geo.name = key; cache.set(key, r); return r
}
const BUSH: Record<string, Leafy & { h: number; w: number; lobes: number; fruit: number }> = {
  blackberry: { c0: C('#28553a'), c1: C('#4e8a3e'), c2: C('#a3c653'), len: 0.24, w: 0.42, serr: 0.1, h: 0.85, w2: 0, lobes: 6, fruit: 0.24 } as any,
  blueberry: { c0: C('#25603f'), c1: C('#4f9a4c'), c2: C('#a4d468'), len: 0.16, w: 0.42, h: 0.62, lobes: 5, fruit: 0.23 } as any,
}
BUSH.blackberry.w = 0.42; BUSH.blueberry.w = 0.42
export function bushModel(id: string, lod: 0 | 1 | 2, variant = 0): Woody {
  const key = `bush:${id}:${lod}:${variant}`; let r = cache.get(key); if (r) return r
  const B = BUSH[id], s = new Sculpt([0.7, 0.32, 0.12][lod]), anchors: P3[] = [], sd = variant * 5.3 + 1
  for (let i = 0; i < B.lobes; i++) { const a = i / (B.lobes - 1) * TAU + sd, mid = i === B.lobes - 1, rr = mid ? 0 : 0.48 * (0.8 + hash1(i + variant) * 0.4), lr = (mid ? 0.55 : 0.36 + hash1(i * 3 + variant) * 0.1) * (B.h / 0.8), y = mid ? B.h * 0.55 : lr * 0.62; lobe(s, Math.sin(a) * rr, y, Math.cos(a) * rr, lr, [260, 220, 260][lod], B, sd + i * 2.1, 0.86)
    for (let k = 0; k < (mid ? 3 : 2); k++) { const b = a + (mid ? k * 2.1 : (k - 0.5) * 1.1), e = 0.35 + hash1(i * 5 + k) * 0.45, q = lr * 0.98; anchors.push([Math.sin(a) * rr + Math.sin(b) * q * Math.cos(e), y + Math.sin(e) * q * 0.86 - 0.12, Math.cos(a) * rr + Math.cos(b) * q * Math.cos(e)]) } }
  if (id === 'blackberry') for (let i = 0; i < 6; i++) { const a = i * 1.05 + sd; s.tube([[Math.sin(a) * 0.1, 0.1, Math.cos(a) * 0.1], [Math.sin(a) * 0.55, 0.98 + hash1(i) * 0.2, Math.cos(a) * 0.55], [Math.sin(a) * 1.0, 0.75, Math.cos(a) * 1.0], [Math.sin(a) * 1.18, 0.35, Math.cos(a) * 1.18]], t => 0.017 * (1.2 - t), (_u, v) => mix(C('#7a4a4a'), G1, v), { nu: 5, nv: 10, s: bark }); for (let k = 0; k < 4; k++) s.leaf({ m: at(Math.sin(a) * (0.5 + k * 0.2), 1.05 - k * k * 0.055, Math.cos(a) * (0.5 + k * 0.2), 1.1, a + (k % 2 ? 1 : -1), 0), len: 0.24, w: 0.1, bend: 0.8, c: G1, c2: G2, serr: 0.1, veins: 4, nv: 8, s: leafS }) }
  r = { parts: part(s), anchors, r: 0.5, h: B.h }; r.parts[0].geo.name = key; cache.set(key, r); return r
}
export const bushFruit = (id: string) => BUSH[id].fruit

// ------------------------------------------------------------ garden stages
export const STAGES = 5
type Form = 'flower' | 'mushroom' | 'root' | 'head' | 'vine' | 'stake' | 'berry' | 'tree'
export interface Grow { form: Form; /** game hours per stage */ hours: number; yield: number; size: number; again?: boolean; likes: string; leaf?: [RGB, RGB] }
const F = (hours: number, size: number, likes: string, y = 2): Grow => ({ form: 'flower', hours, yield: y, size, likes })
export const GROW: Record<string, Grow> = {
  daisy: F(1.6, 0.62, 'strawberry', 3), poppy: F(1.8, 0.68, 'daisy', 3), lavender: F(2.4, 0.66, 'carrot', 3), foxglove: F(3, 0.95, 'bluebell'), bluebell: F(2.6, 0.62, 'glowcap', 3), sunflower: F(3.2, 1.15, 'pumpkin'), moonbell: F(5, 0.72, 'glowcap'),
  chanterelle: { form: 'mushroom', hours: 3, yield: 2, size: 0.42, likes: 'bluebell' }, porcini: { form: 'mushroom', hours: 2.8, yield: 2, size: 0.42, likes: 'foxglove' }, flyagaric: { form: 'mushroom', hours: 2.2, yield: 2, size: 0.42, likes: 'bluebell' }, glowcap: { form: 'mushroom', hours: 3.6, yield: 2, size: 0.42, likes: 'moonbell' },
  carrot: { form: 'root', hours: 1.8, yield: 2, size: 0.6, likes: 'lavender' }, cabbage: { form: 'head', hours: 2.6, yield: 1, size: 0.74, likes: 'daisy' }, pumpkin: { form: 'vine', hours: 4, yield: 1, size: 0.66, likes: 'sunflower' }, tomato: { form: 'stake', hours: 2.6, yield: 3, size: 0.24, likes: 'poppy', again: true },
  strawberry: { form: 'berry', hours: 2.2, yield: 3, size: 0.19, likes: 'daisy', again: true }, blueberry: { form: 'berry', hours: 3, yield: 3, size: 0.18, likes: 'flyagaric', again: true }, blackberry: { form: 'berry', hours: 2.8, yield: 3, size: 0.2, likes: 'poppy', again: true }, cloudberry: { form: 'berry', hours: 4.4, yield: 2, size: 0.26, likes: 'chanterelle', again: true },
  apple: { form: 'tree', hours: 9, yield: 4, size: 0.27, likes: 'daisy', again: true }, plum: { form: 'tree', hours: 9, yield: 4, size: 0.26, likes: 'lavender', again: true }, pear: { form: 'tree', hours: 9, yield: 4, size: 0.29, likes: 'bluebell', again: true }, hazelnut: { form: 'tree', hours: 8, yield: 5, size: 0.24, likes: 'chanterelle', again: true }, acorn: { form: 'tree', hours: 10, yield: 6, size: 0.22, likes: 'porcini', again: true },
}
export const growOf = (id: string): Grow | undefined => { const b = baseId(id); return GROW[b] ?? GROW[CROSSES.find(c => c.id === b)?.of ?? ''] }
export const kindOf = (id: string) => { const b = baseId(id); return CROSSES.find(c => c.id === b)?.of ?? b }
const sprout = (s: Sculpt, k = 1, n = 2, c = C('#6fb23f'), c2 = C('#c2e56a')) => { s.tube([[0, -0.03, 0], [0.01 * k, 0.05 * k, 0], [0, 0.11 * k, 0]], 0.012 * k, c2, { nu: 7, nv: 5, s: leafS }); for (let i = 0; i < n; i++) s.leaf({ m: ring(i / n * TAU + 0.5, 0.004, 0.1 * k, 0.85), len: 0.13 * k, w: 0.055 * k, bend: 0.75, fold: 0.15, c, c2, veins: 0, belly: 0.9, tip: 0.6, nv: 8, s: leafS }) }
const rosette = (s: Sculpt, n: number, len: number, w: number, c: RGB, c2: RGB, o: { t?: number; serr?: number; seed?: number; bend?: number; ruffle?: number } = {}) => { for (let i = 0; i < n; i++) { const h = hash1(i * 3 + (o.seed ?? 0)); s.leaf({ m: ring(i * GOLDEN, 0.02, 0.0, (o.t ?? 0.7) + (h - 0.5) * 0.4), len: len * (0.75 + h * 0.4), w, bend: o.bend ?? 0.8, fold: 0.3, ruffle: o.ruffle ?? 0, c, c2, serr: o.serr, veins: 5, nv: 12, s: leafS }) } }
const fronds = (s: Sculpt, n: number, L: number) => { for (let k = 0; k < n; k++) s.with(ring(k * GOLDEN, 0.02, 0, k ? 0.25 + hash1(k) * 0.55 : 0.08), () => { const l = L * (0.8 + hash1(k + 3) * 0.35); s.tube([[0, 0, 0], [0, l * 0.5, 0.02], [0, l, l * 0.25]], t => 0.011 * (1.1 - t), (_u, v) => mix(C('#b5d06a'), G1, v), { nu: 5, nv: 6, s: leafS }); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const t = 0.26 + i * 0.082; s.leaf({ m: at(0, l * t, l * 0.25 * t * t, 0.2, 0, q * -(1 - t * 0.45)), len: l * 0.36 * (1.2 - t * 0.8), w: l * 0.07, bend: 0.4, c: DG, c2: C('#86c04e'), serr: 0.35, veins: 0, nu: 2, nv: 7, s: leafS }) } }) }
export interface StagePart { parts: Part[]; m: THREE.Matrix4 }
const sc = new Map<string, StagePart[]>()
/** Everything to draw for a plant at a stage 0..4 (4 = ripe). `fruit` false hides the crop (just picked). */
export function stageModel(id: string, stage: number, variant = 0): StagePart[] {
  const key = `${id}:${stage}:${variant}`; let out = sc.get(key); if (out) return out
  const b = baseId(id), k = kindOf(id), g = growOf(id)!, s = new Sculpt(0.5), I = new THREE.Matrix4(); out = []; const def = b
  const small = g.form === 'berry' || g.form === 'stake' || g.form === 'tree', put = (item: string, m: THREE.Matrix4) => out!.push({ parts: itemParts(item, small ? 2 : 1), m }), tint = (h: string) => C(h), v = (i: number) => hash1(variant * 19 + i)
  const pal = ({ daisy: '#fdf6e4', poppy: '#ee4a26', lavender: '#8f7bd8', foxglove: '#d873b2', bluebell: '#6d7ae6', sunflower: '#ffc42e', moonbell: '#c9dcff' } as Record<string, string>)[k]
  if (g.form === 'tree') { const gr = [0.12, 0.3, 0.55, 0.85, 1][stage]; if (stage === 0) sprout(s, 1.7, 3); else { const t = treeModel(k, stage > 2 ? 0 : 1, variant % 2, gr, stage === 3); out.push({ parts: t.parts, m: I }); if (stage === 4) t.anchors.forEach((a, i) => put(id, at(a[0], a[1] - g.size, a[2], 0, i, 0, g.size))) } }
  else if (stage === 0) { if (g.form === 'mushroom') { for (let i = 0; i < 9; i++) s.ball(0.022 + v(i) * 0.016, (_u, q) => mix(C('#cdbfa4'), C('#fff8ea'), q), { nu: 8, nv: 6, m: at((v(i + 3) - 0.5) * 0.3, 0.012, (v(i + 7) - 0.5) * 0.3, 0, 0, 0, [1, 1.2, 1]) }) } else sprout(s, 0.9 + v(1) * 0.3) }
  else switch (g.form) {
    case 'flower': {
      const L: [RGB, RGB] = k === 'moonbell' ? [C('#4a7c7a'), C('#a7cfc4')] : k === 'lavender' ? [C('#7d9a72'), C('#b4c79a')] : [DG, C('#8fc24c')], narrow = k === 'bluebell' || k === 'lavender', up = k === 'sunflower' && stage === 4 ? 0.42 : 0
      if (stage < 3) { const q = stage === 1 ? 0.55 : 1; rosette(s, narrow ? 12 : 8, g.size * 0.42 * q, narrow ? 0.022 : 0.06 * q + 0.01, L[0], L[1], { t: narrow ? 0.45 : 0.75, serr: k === 'poppy' || k === 'daisy' ? 0.2 : 0, seed: variant }) }
      if (stage === 2 || stage === 3) { const q = stage === 2 ? 0.52 : 0.8; for (let i = 0; i < 4; i++) { const a = i * 1.7 + variant, r = i ? 0.09 : 0, h = g.size * q * (0.75 + v(i) * 0.3); s.tube([[0, 0, 0], [Math.sin(a) * r * 0.6, h * 0.5, Math.cos(a) * r * 0.6], [Math.sin(a) * r * 1.5, h, Math.cos(a) * r * 1.5]], 0.012, (_u, t) => mix(DG, G2, t), { nu: 6, nv: 6, s: leafS }); s.ball(0.034 * (0.7 + g.size * 0.5), (_u, t) => mix(G1, tint(pal), ss(0.35, 0.75, t + (stage === 3 ? 0.25 : -0.1))), { nu: 10, nv: 8, m: at(Math.sin(a) * r * 1.5, h, Math.cos(a) * r * 1.5, 0, a, 0, [0.85, 1.5, 0.85]), s: leafS }) } }
      if (stage === 3) put(def, at(0.02, 0, 0, 0, variant, 0, g.size * 0.62)); if (up) for (const [x, z, q] of [[-0.05, 0.03, 1], [0.15, -0.1, 0.7]]) s.tube([[x * 0.5, -0.05, z * 0.5], [x, up * q * 0.6, z], [x, up * q + 0.1, z]], 0.034, (_u, t) => mix(DG, G1, t), { nu: 8, nv: 6, s: leafS }); if (stage < 3) {} else if (stage === 4) { put(id, at(-0.05, up, 0.03, 0, variant * 1.3 - 0.4, 0, g.size)); put(id, at(0.15, up * 0.7, -0.1, 0, variant * 2 + 2.2, 0, g.size * 0.8)); if (k !== 'sunflower') put(id, at(-0.12, 0, -0.14, 0, variant + 4, 0, g.size * 0.7)) }
      break }
    case 'mushroom': { const q = [0, 0.38, 0.6, 0.82, 1][stage]; put(def === b && stage === 4 ? id : b, at(0, -0.01, 0.02, 0, variant * 1.4 - 0.3, 0, g.size * q)); if (stage > 1) put(b, at(0.2, -0.01, -0.13, 0, variant + 2, 0, g.size * q * 0.62)); if (stage > 2) put(b, at(-0.2, -0.01, -0.1, 0, variant + 4, 0, g.size * q * 0.5)); break }
    case 'root': fronds(s, [0, 4, 6, 8, 9][stage], [0, 0.17, 0.28, 0.38, 0.46][stage]); if (stage > 2) s.lathe([[0.075, -0.1], [0.085, -0.02], [0.078, 0.025], [0.035, 0.05], [0, 0.05]].map(p => [p[0] * (stage === 4 ? 1.1 : 0.75), p[1]] as [number, number]), (_u, q) => mix(C('#e8761a'), C('#a85a18'), ss(0.7, 1, q)), { nu: 18, nv: 10, s: isPerfect(id) ? [1, 0.2, 0.3, 0] : [0.5, 0.1, 0, 0] }); break
    case 'head': if (stage < 3) rosette(s, 5 + stage * 3, 0.14 + stage * 0.09, 0.07 + stage * 0.035, C('#5f9a56'), C('#b5d98c'), { t: 0.95, ruffle: 0.012, seed: variant, bend: -0.3 }); else put(stage === 4 ? id : b, at(0, -0.02, 0, 0, variant * 1.7, 0, g.size * (stage === 4 ? 1 : 0.72))); break
    case 'vine': {
      for (let i = stage === 4 ? 3 : 0; i < 3 + stage * 2 + (stage === 4 ? 2 : 0); i++) { const a = i * GOLDEN + variant, r = 0.1 + (i / 11) * 0.36 * (stage / 3), h = 0.13 + v(i) * 0.12 + stage * 0.02; s.tube([[0, 0.02, 0], [Math.sin(a) * r * 0.7, h * 0.8, Math.cos(a) * r * 0.7], [Math.sin(a) * r, h, Math.cos(a) * r]], 0.012, G2, { nu: 5, nv: 5, s: leafS }); const LL = 0.16 + stage * 0.03, tl = 1.1 + v(i + 5) * 0.4; for (const q of [-2, -1, 0, 1, 2]) s.leaf({ m: at(Math.sin(a) * r, h, Math.cos(a) * r, tl, a, 0).multiply(at(0, 0, 0.004 * Math.abs(q), 0, 0, q * -0.78)), len: LL * (1.12 - Math.abs(q) * 0.13), w: LL * 0.47, bend: 0.75, fold: 0.22, belly: 0.8, tip: 0.62, serr: 0.1, ruffle: 0.016, rf: 17, nu: 8, nv: 12, s: [0.12, 0.7, 0, 0], col: (u, w) => { const au = Math.abs(u), vn = Math.max(0, 1 - au * 8) + Math.max(0, Math.sin((w * 5 - au * 1.6) * TAU) - 0.7) * 2.2, bl = n3(u * 4 + i, w * 6, q + variant); return mix(mix(mix(C('#2f6a34'), C('#6fa544'), bl * 0.9), C('#a9c95e'), ss(0.7, 1, Math.max(au, w)) * 0.5), C('#d3e59a'), Math.min(1, vn) * 0.55) } }) }
      for (let i = 0; i < stage; i++) { const a = i * 2.1 + 1, w0 = 0.3 + stage * 0.03; s.tube([[Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12], [Math.sin(a + 0.4) * w0, 0.1, Math.cos(a + 0.4) * w0], [Math.sin(a + 0.8) * w0 * 1.2, 0.05, Math.cos(a + 0.8) * w0 * 1.2], [Math.sin(a + 1.1) * w0 * 1.3, 0.12, Math.cos(a + 1.1) * w0 * 1.3], [Math.sin(a + 1.1) * w0 * 1.2, 0.15, Math.cos(a + 1.1) * w0 * 1.2]], 0.008, G2, { nu: 5, nv: 14, s: leafS }) }
      if (stage === 2) for (let i = 0; i < 2; i++) for (let p = 0; p < 5; p++) s.leaf({ m: at(0.16 - i * 0.3, 0.27, 0.12 + i * 0.1).multiply(ring(p / 5 * TAU, 0, 0, 0.75)), len: 0.13, w: 0.05, bend: 0.4, c: C('#f08a10'), c2: C('#ffcf3e'), nv: 6, s: pet })
      if (stage === 3) { s.ball(0.12, (u) => mix(C('#5f8f3a'), C('#c9d06a'), Math.abs(Math.sin(u * TAU * 4))), { m: at(0.06, 0.1, 0.12, 0, 0, 0, [1, 0.85, 1]), s: [0.6, 0.1, 0, 0] }) } if (stage === 4) put(id, at(0.03, -0.01, 0.08, 0, variant * 1.9, 0, g.size)); break }
    case 'stake': case 'berry': {
      const st = g.form === 'stake', H = st ? [0, 0.32, 0.62, 0.9, 0.95][stage] : [0, 0.18, 0.28, 0.36, 0.4][stage] * (k === 'strawberry' ? 1 : 1.2), c1 = k === 'cloudberry' ? C('#4c7a34') : DG
      if (st) { s.tube([[0.03, -0.1, -0.03], [0.02, 0.55, -0.03], [0.035, 1.15, -0.03]], 0.019, (_u, q) => mix(C('#7d6242'), C('#c0a274'), q), { nu: 7, nv: 6, s: bark }); s.tube([[0, 0, 0], [0.03, H * 0.35, 0.02], [-0.02, H * 0.7, 0], [0.02, H, 0]], 0.017, G2, { nu: 7, nv: 10, s: leafS }) }
      const n = st ? 5 + stage * 4 : 8 + stage * 5; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * GOLDEN + variant, y = st ? H * (0.15 + t * 0.85) : H * 0.25; for (let q = -1; q <= 1; q++) s.leaf({ m: ring(a, 0.02, y, st ? 1.1 : 0.08 + t * 1.15 + v(i) * 0.2).multiply(at(0, st ? 0.05 : H * 0.55, 0, 0.2, 0, q * -0.85)), len: (st ? 0.19 * (1.2 - t * 0.5) : 0.1 + H * 0.33) * (q ? 0.82 : 1), w: st ? 0.05 : 0.045 + H * 0.12, bend: 0.8, fold: 0.25, c: c1, c2: C('#8cc24e'), serr: 0.12, veins: 4, nu: 4, nv: 8, s: leafS }); if (!st) s.tube([[0, 0, 0], [Math.sin(a) * H * 0.25, H * 0.5, Math.cos(a) * H * 0.25]], 0.008, G2, { nu: 4, nv: 3, s: leafS }) }
      if (stage === 2 || stage === 3) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4, y = st ? H * (0.45 + i * 0.13) : H * 1.05, r = st ? 0.13 : H * 0.65; if (stage === 2) for (let p = 0; p < 5; p++) s.leaf({ m: at(Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0).multiply(at(0, 0, 0, 0.9, 0, 0)).multiply(ring(p / 5 * TAU, 0, 0, 1.15)), len: 0.05, w: 0.022, bend: 0.2, c: C(st ? '#ffcf3e' : '#fff4ea'), nv: 4, nu: 2, veins: 0, s: pet }); else s.ball(st ? 0.062 : 0.032, (_u, q) => mix(C('#7fae45'), C('#d9e08a'), q), { nu: 10, nv: 8, m: at(Math.sin(a) * r, y - 0.05, Math.cos(a) * r), s: [0.7, 0.2, 0, 0] }) }
      if (stage === 4) for (let i = 0; i < (st ? 5 : 5); i++) { const a = i * 1.3 + 0.4, y = st ? 0.2 + i * 0.13 : 0.12 + (i % 2) * 0.13, r = st ? 0.15 : 0.34 - (i % 2) * 0.1; put(id, at(Math.sin(a) * r, y - g.size * 0.35, Math.cos(a) * r, 0.1, a, 0, g.size)) }
    }
  }
  if (g.form !== 'tree' && stage > 1) for (let i = 0; i < 15 + stage; i++) { const a = i * GOLDEN + variant, r = 0.14 + 0.38 * Math.sqrt(v(i + 21)), x = Math.sin(a) * r, z = Math.cos(a) * r, e = 0.05 + v(i + 33) * 0.05, L = 0.05 + v(i + 40) * 0.03; for (let q = 0; q < 4; q++) s.leaf({ m: at(x, e, z).multiply(ring(q * 1.57 + a, 0, 0, 1.1)), len: L, w: L * 0.4, bend: 0.5, tip: 0.6, c: C('#3f7a3c'), c2: C('#9cc65c'), veins: 0, nu: 2, nv: 5, s: leafS }); if (i % 4 === 1) for (let q = 0; q < 5; q++) s.leaf({ m: at(x, e + 0.03, z).multiply(ring(q * 1.257, 0, 0, 1)), len: 0.028, w: 0.013, bend: -0.4, tip: 0.5, c: C('#fff6ee'), c2: C(variant ? '#f3b8cf' : '#c9c4f2'), vein: 0, veins: 0, nu: 2, nv: 5, s: pet }) }
  if (s.pos.length) { out.push({ parts: part(s), m: I }); out[out.length - 1].parts[0].geo.name = key } sc.set(key, out); return out
}
export { goldMat }
