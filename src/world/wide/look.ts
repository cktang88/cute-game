/** What the outer lands look like from above: colour, grass, forest and slope as maps of the whole country, 2 m a texel. Same channels as the valley's own maps in fields.ts and groundcolor.ts. */
import * as THREE from 'three'
import { pictureOnly } from '../../core/onCard.ts'
import { clamp, fbm, lerp, noise, smooth } from '../maths.ts'
import { landAt, WIDE_HALF, WIDE_SIZE, type LandId } from '../lands.ts'
import { duneForm } from './plan.ts'
import { elderAt, litterAt, type Elder } from './districts.ts'
import { chalkNear, downsAt, duneAt, landHere, wideForest, wideSlope } from './soil.ts'
import { roadDist, STEP, streamLevel, WGRID, wideGrid, wideHeight } from './ground.ts'

const N = WIDE_SIZE / STEP, w = landAt(0, 0), slope = wideSlope
let F: Float32Array | null = null
/** wideForest on an 8 m grid. */
function forests() { if (F) return F; const n = N / 4 + 1; F = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) F[j * n + i] = wideForest(i * 8 - WIDE_HALF, j * 8 - WIDE_HALF); return F }
export function forestIn(x: number, z: number) { const g = forests(), n = N / 4 + 1, u = clamp((x + WIDE_HALF) / 8, 0, n - 1.001), v = clamp((z + WIDE_HALF) / 8, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + n], g[k + n + 1], a), b) }

const lin = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as const }
/** Per land: the usual cover, what grows in patches between it, and what it dries to. */
const TURF: Record<LandId, readonly [ReturnType<typeof lin>, ReturnType<typeof lin>, ReturnType<typeof lin>]> = {
  valley: [lin('#5f9a4a'), lin('#8fa850'), lin('#33705a')],
  saltings: [lin('#7a984b'), lin('#979d52'), lin('#64854e')],
  drowned: [lin('#55703a'), lin('#8b8a4a'), lin('#345339')],
  elderwood: [lin('#4d7a35'), lin('#6a8f3c'), lin('#2f5a3c')],
  whitecap: [lin('#dfe6ef'), lin('#f0f3f7'), lin('#b9c8dc')],
  heath: [lin('#7d6a52'), lin('#7f5c78'), lin('#66733f')],
  amber: [lin('#c39a4c'), lin('#d8b566'), lin('#a5743c')],
}
const MARSH = lin('#76854c'), LAVENDER = lin('#8f86a0'), SAND = lin('#d9c79c'), LONG = lin('#5d7f42'), BITTEN = lin('#a9ae5c'), dn = { long: 0, bitten: 0, scar: 0 }, MARRAM = lin('#a4a768')
/** Elderwood by district: moss, the lighter leaf between it, what lies in the shade. */
const ELDER: Record<keyof Elder, readonly [ReturnType<typeof lin>, ReturnType<typeof lin>, ReturnType<typeof lin>]> = {
  trunks: [lin('#5f7a35'), lin('#8a8f3e'), lin('#3f5a34')], gorge: [lin('#2f6b3c'), lin('#4f8a48'), lin('#1f4a38')], city: [lin('#7f8f58'), lin('#a8a66c'), lin('#5a7354')], crowns: [lin('#7b7a38'), lin('#9c8a45'), lin('#53602f')],
}
const KINDS = Object.keys(ELDER) as (keyof Elder)[], el: Elder = { trunks: 1, gorge: 0, city: 0, crowns: 0 }
const S = (v: number) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
let col: THREE.DataTexture | null = null, nrm: THREE.DataTexture | null = null, hgt: THREE.DataTexture | null = null, light: THREE.DataTexture | null = null
/** rgb albedo of what grows, a = how much of it there is. */
const half = { m: null as Uint8Array<ArrayBuffer> | null, row: 0 }
/** wideColour a quarter at a time, for loading steps of their own. */
export function partColour(k: number) { if (!col) paint(N * k / 4) }
export function wideColour() {
  if (col) return col
  const m = paint(N); half.m = null
  col = new THREE.DataTexture(m, N, N, THREE.RGBAFormat); col.colorSpace = THREE.SRGBColorSpace; col.minFilter = THREE.LinearMipmapLinearFilter; col.magFilter = THREE.LinearFilter; col.generateMipmaps = true; col.needsUpdate = true; return pictureOnly(col)
}
function paint(to: number) {
  const m = half.m ??= new Uint8Array(N * N * 4), c = [0, 0, 0], ids = Object.keys(TURF) as LandId[], from = half.row; half.row = to
  for (let j = from; j < to; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * STEP - WIDE_HALF, z = (j + 0.5) * STEP - WIDE_HALF, k = (j * N + i) * 4; if (Math.abs(x) < 250 && Math.abs(z) < 250 && Math.hypot(x, z) < 225) continue
    const h = wideHeight(x, z), l = streamLevel(x, z), wet = h - (l > 0 ? l : 0), a = fbm(x * 0.021 + 31, z * 0.021 + 7, 3), b = fbm(x * 0.07 + 3, z * 0.07 + 50, 2), q = noise(x * 0.31, z * 0.31), mass = lerp(0.62, 1.02, smooth(0.38, 0.66, fbm(x * 0.04 + 140, z * 0.04 + 61, 2)))
    landHere(x, z, w); const p1 = smooth(0.46, 0.6, b), p2 = smooth(0.5, 0.68, a) * (1 - p1), d = duneAt(x, z), marsh = w.saltings * smooth(4.3, 2.6, h) * smooth(0.12, 0.04, slope(x, z)) * (1 - d)
    const old = w.elderwood > 0.01; if (old) elderAt(x, z, el)
    for (let t = 0; t < 3; t++) {
      let v = 0; for (const id of ids) if (w[id] > 0) { if (old && id === 'elderwood') { for (const q of KINDS) if (el[q] > 0) { const T = ELDER[q]; v += w[id] * el[q] * lerp(lerp(T[0][t], T[1][t], p1 * 0.85), T[2][t], p2 * 0.8) } continue } const T = TURF[id]; v += w[id] * lerp(lerp(T[0][t], T[1][t], p1 * 0.85), T[2][t], p2 * 0.8) }
      v = lerp(v, lerp(MARSH[t], LAVENDER[t], smooth(0.52, 0.66, b) * 0.7), marsh); v = lerp(v, lerp(SAND[t], MARRAM[t], smooth(0.4, 0.62, a * 0.6 + b * 0.4)), d)
      c[t] = v * lerp(mass, 1, w.whitecap * 0.8) * (0.9 + 0.2 * q)
    }
    const sl = slope(x, z); if (w.saltings > 0.5 && x > 60) { downsAt(x, z, h, sl, dn); for (let t = 0; t < 3; t++) c[t] = lerp(lerp(c[t], LONG[t], dn.long * 0.8), BITTEN[t], dn.bitten * 0.7) } else dn.scar = 0
    const edge = roadDist(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * lerp(1.1, 0.4, w.saltings)
    let cover = smooth(1.35 - 0.2 * w.saltings, 2.7 - 0.75 * w.saltings, edge + w.saltings * (fbm(x * 0.09 + 7, z * 0.09, 2) - 0.5) * 0.7) * (1 - smooth(0.24 + 0.14 * w.saltings, 0.42 + 0.16 * w.saltings, sl + (q - 0.5) * 0.1)) * smooth(0.45, 1, wet + (q - 0.5) * 0.7) * (1 - w.whitecap) * (1 - smooth(84, 98, h))
    if (d) cover *= lerp(1, smooth(0.45, 0.8, duneForm(x, z) + (b - 0.5) * 0.8) * smooth(0.36, 0.5, a) + 0.5 * smooth(0.62, 0.7, a), d); cover *= 1 - w.amber * 0.6 * smooth(0.5, 0.36, b); if (old) cover *= 1 - litterAt(x, z, el) * smooth(0.6, 0.92, w.elderwood) * smooth(0.26, 0.12, sl); cover *= 1 - dn.scar; if (chalkNear(x, z) > 0.3) cover = 0
    // bare shore and cliff foot throw back the light of sand, not of grass
    if (w.saltings > 0.01) { const bare = (1 - cover) * w.saltings * smooth(3.4, 2.4, h); for (let t = 0; t < 3; t++) c[t] = lerp(c[t], SAND[t] * (h < 0.4 ? 0.55 : 0.85), bare) }
    for (let t = 0; t < 3; t++) m[k + t] = Math.round(clamp(S(c[t]), 0, 1) * 255); m[k + 3] = Math.round(clamp(cover, 0, 1) * 255)
  }
  return m
}
/** rg slope, b road distance / 12, a forest: as normalTexture() in fields.ts. */
export function wideNormals() {
  if (nrm) return nrm
  const a = new Uint8Array(N * N * 4), H = wideGrid()
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * WGRID + i, i0 = i ? -1 : 0, i1 = i < N - 1 ? 2 : 1, j0 = (j ? -1 : 0) * WGRID, j1 = (j < N - 1 ? 2 : 1) * WGRID, x = (i + 0.5) * STEP - WIDE_HALF, z = (j + 0.5) * STEP - WIDE_HALF
    const dx = ((H[k + i0] + H[k + i0 + WGRID]) - (H[k + i1] + H[k + i1 + WGRID])) / 2 / ((i1 - i0) * STEP), dz = ((H[k + j0] + H[k + j0 + 1]) - (H[k + j1] + H[k + j1 + 1])) / 2 / ((j1 - j0) / WGRID * STEP), l = Math.hypot(dx, 1, dz), q = (j * N + i) * 4
    a[q] = (dx / l * 0.5 + 0.5) * 255; a[q + 1] = (dz / l * 0.5 + 0.5) * 255; a[q + 2] = clamp(roadDist(x, z) / 12, 0, 1) * 255; a[q + 3] = forestIn(x, z) * 255
  }
  nrm = new THREE.DataTexture(a, N, N); nrm.minFilter = nrm.magFilter = THREE.LinearFilter; nrm.needsUpdate = true; return pictureOnly(nrm)
}
const halves = (n: number, ch: 1 | 4, fill: (x: number, z: number, o: number[]) => void) => {
  const a = new Uint16Array(n * n * ch), o = [0, 0, 0, 1], f = THREE.DataUtils.toHalfFloat, s = WIDE_SIZE / n
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { fill((i + 0.5) * s - WIDE_HALF, (j + 0.5) * s - WIDE_HALF, o); for (let c = 0; c < ch; c++) a[(j * n + i) * ch + c] = f(o[c]) }
  const t = new THREE.DataTexture(a, n, n, ch === 1 ? THREE.RedFormat : THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return pictureOnly(t)
}
export const wideHeights = () => hgt ??= halves(N, 1, (x, z, o) => { o[0] = wideHeight(x, z) })
/** What light marches through, 4 m: height, forest, height that may hide the sun. `inner` answers for the valley, so that its light does not change. */
export const wideLight = (inner: (x: number, z: number, o: number[]) => void) => light ??= halves(N / 2, 4, (x, z, o) => { if (Math.abs(x) < 256 && Math.abs(z) < 256) inner(x, z, o); else { o[0] = o[2] = wideHeight(x, z); o[1] = forestIn(x, z) } })
