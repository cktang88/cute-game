/** What the outer lands look like from above: colour, grass, forest and slope as maps of 1024 m, 2 m a texel. Same channels as the valley's own maps in fields.ts and groundcolor.ts. */
import * as THREE from 'three'
import { clamp, fbm, lerp, noise, smooth } from '../maths.ts'
import { landAt, WIDE_HALF, WIDE_SIZE, type LandId } from '../lands.ts'
import { cliffAt, shoreZ, SITES } from './plan.ts'
import { roadDist, STEP, streamLevel, WGRID, wideGrid, wideHeight } from './ground.ts'

const N = WIDE_SIZE / STEP, w = landAt(0, 0)
const slope = (x: number, z: number) => { const a = wideHeight(x - 2, z) - wideHeight(x + 2, z), b = wideHeight(x, z - 2) - wideHeight(x, z + 2); return 1 - 4 / Math.hypot(a, 4, b) }
/** 0..1: dune sand, blown up behind the beach. */
export const duneAt = (x: number, z: number) => smooth(250, 282, x) * (1 - smooth(372, 412, x)) * smooth(330, 352, z) * smooth(20, -4, z - shoreZ(x))
/** 0..1 how thickly trees should stand in the outer lands. Flora sows by it; ground, light and map read it. */
export function wideForest(x: number, z: number) {
  const h = wideHeight(x, z), l = streamLevel(x, z); if (h < (l > 0 ? l + 0.3 : 0.5)) return 0
  landAt(x, z, w); const n = fbm(x * 0.016 + 40, z * 0.016 + 11, 3), stand = smooth(0.44, 0.62, n)
  let f = w.elderwood * (0.55 + 0.45 * stand) + w.drowned * 0.5 * stand + w.whitecap * 0.75 * smooth(0.48, 0.62, n) * smooth(104, 78, h) + w.heath * 0.12 * smooth(0.6, 0.7, n) + w.valley * 0.8 * stand
  f *= smooth(0.42, 0.25, slope(x, z)) * smooth(2.5, 6.5, roadDist(x, z))
  for (const s of SITES) { const d = Math.hypot(x - s.x, z - s.z), r = Math.max(s.flat, 7); if (d < r * 1.5) f *= smooth(r * 0.85, r * 1.5, d) }
  return clamp(f, 0, 1)
}
let F: Float32Array | null = null
/** wideForest on an 8 m grid. */
function forests() { if (F) return F; const n = N / 4 + 1; F = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) F[j * n + i] = wideForest(i * 8 - WIDE_HALF, j * 8 - WIDE_HALF); return F }
export function forestIn(x: number, z: number) { const g = forests(), n = N / 4 + 1, u = clamp((x + WIDE_HALF) / 8, 0, n - 1.001), v = clamp((z + WIDE_HALF) / 8, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + n], g[k + n + 1], a), b) }

const lin = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as const }
/** Per land: the usual cover, what grows in patches between it, and what it dries to. */
const TURF: Record<LandId, readonly [ReturnType<typeof lin>, ReturnType<typeof lin>, ReturnType<typeof lin>]> = {
  valley: [lin('#5f9a4a'), lin('#8fa850'), lin('#33705a')],
  saltings: [lin('#86a255'), lin('#a9ad62'), lin('#6f8f56')],
  drowned: [lin('#55703a'), lin('#8b8a4a'), lin('#345339')],
  elderwood: [lin('#4d7a35'), lin('#6a8f3c'), lin('#2f5a3c')],
  whitecap: [lin('#dfe6ef'), lin('#f0f3f7'), lin('#b9c8dc')],
  heath: [lin('#7d6a52'), lin('#7f5c78'), lin('#66733f')],
  amber: [lin('#c39a4c'), lin('#d8b566'), lin('#a5743c')],
}
const MARSH = lin('#76854c'), LAVENDER = lin('#8f86a0'), SAND = lin('#d9c79c'), MARRAM = lin('#a4a768')
const S = (v: number) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
let col: THREE.DataTexture | null = null, nrm: THREE.DataTexture | null = null, hgt: THREE.DataTexture | null = null, light: THREE.DataTexture | null = null
/** rgb albedo of what grows, a = how much of it there is. */
export function wideColour() {
  if (col) return col
  const m = new Uint8Array(N * N * 4), c = [0, 0, 0], ids = Object.keys(TURF) as LandId[]
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) * STEP - WIDE_HALF, z = (j + 0.5) * STEP - WIDE_HALF, k = (j * N + i) * 4; if (Math.abs(x) < 250 && Math.abs(z) < 250 && Math.hypot(x, z) < 225) continue
    const h = wideHeight(x, z), l = streamLevel(x, z), wet = h - (l > 0 ? l : 0), a = fbm(x * 0.021 + 31, z * 0.021 + 7, 3), b = fbm(x * 0.07 + 3, z * 0.07 + 50, 2), q = noise(x * 0.31, z * 0.31), mass = lerp(0.62, 1.02, smooth(0.38, 0.66, fbm(x * 0.04 + 140, z * 0.04 + 61, 2)))
    landAt(x, z, w); const p1 = smooth(0.46, 0.6, b), p2 = smooth(0.5, 0.68, a) * (1 - p1), d = duneAt(x, z), marsh = w.saltings * smooth(7, 3.5, h) * (1 - d)
    for (let t = 0; t < 3; t++) {
      let v = 0; for (const id of ids) if (w[id] > 0) { const T = TURF[id]; v += w[id] * lerp(lerp(T[0][t], T[1][t], p1 * 0.85), T[2][t], p2 * 0.8) }
      v = lerp(v, lerp(MARSH[t], LAVENDER[t], smooth(0.52, 0.66, b) * 0.7), marsh); v = lerp(v, lerp(SAND[t], MARRAM[t], smooth(0.4, 0.62, a * 0.6 + b * 0.4)), d)
      c[t] = v * lerp(mass, 1, w.whitecap * 0.8) * (0.9 + 0.2 * q)
    }
    const sl = slope(x, z), edge = roadDist(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.1
    let cover = smooth(1.35, 2.7, edge) * (1 - smooth(0.24, 0.42, sl + (q - 0.5) * 0.1)) * smooth(0.45, 1, wet + (q - 0.5) * 0.7) * (1 - w.whitecap) * (1 - smooth(84, 98, h))
    cover *= 1 - 0.72 * d * smooth(0.6, 0.4, a * 0.6 + b * 0.4); cover *= 1 - w.amber * 0.6 * smooth(0.5, 0.36, b); if (cliffAt(x) > 0.3 && z > shoreZ(x) - 5) cover = 0
    for (let t = 0; t < 3; t++) m[k + t] = Math.round(clamp(S(c[t]), 0, 1) * 255); m[k + 3] = Math.round(clamp(cover, 0, 1) * 255)
  }
  col = new THREE.DataTexture(m, N, N, THREE.RGBAFormat); col.colorSpace = THREE.SRGBColorSpace; col.minFilter = THREE.LinearMipmapLinearFilter; col.magFilter = THREE.LinearFilter; col.generateMipmaps = true; col.needsUpdate = true; return col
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
  nrm = new THREE.DataTexture(a, N, N); nrm.minFilter = nrm.magFilter = THREE.LinearFilter; nrm.needsUpdate = true; return nrm
}
const halves = (n: number, ch: 1 | 4, fill: (x: number, z: number, o: number[]) => void) => {
  const a = new Uint16Array(n * n * ch), o = [0, 0, 0, 1], f = THREE.DataUtils.toHalfFloat, s = WIDE_SIZE / n
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { fill((i + 0.5) * s - WIDE_HALF, (j + 0.5) * s - WIDE_HALF, o); for (let c = 0; c < ch; c++) a[(j * n + i) * ch + c] = f(o[c]) }
  const t = new THREE.DataTexture(a, n, n, ch === 1 ? THREE.RedFormat : THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
}
export const wideHeights = () => hgt ??= halves(N, 1, (x, z, o) => { o[0] = wideHeight(x, z) })
/** What light marches through, 4 m: height, forest, height that may hide the sun. `inner` answers for the valley, so that its light does not change. */
export const wideLight = (inner: (x: number, z: number, o: number[]) => void) => light ??= halves(N / 2, 4, (x, z, o) => { if (Math.abs(x) < 256 && Math.abs(z) < 256) inner(x, z, o); else { o[0] = o[2] = wideHeight(x, z); o[1] = forestIn(x, z) } })
