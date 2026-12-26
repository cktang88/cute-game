/** Baked maps of the valley as textures, shared by terrain, water and light. */
import * as THREE from 'three'
import { pictureOnly } from '../core/onCard.ts'
import { GRID, HALF, WORLD_SIZE, clamp, forestAt, heightAt, heightGrid, lerp, meadowAt, pathDist } from './layout.ts'
import { WIDE } from './lands.ts'
import { wideLight } from './wide/look.ts'

export const FM = 129
let F: Float32Array | null = null, D: Float32Array | null = null
/** Forest and meadow density on a 4 m grid (they are smooth, and dear to evaluate). */
export function ecoGrids() {
  if (!F || !D) {
    F = new Float32Array(FM * FM); D = new Float32Array(FM * FM)
    for (let j = 0; j < FM; j++) for (let i = 0; i < FM; i++) { const x = i * 4 - HALF, z = j * 4 - HALF; F[j * FM + i] = forestAt(x, z); D[j * FM + i] = meadowAt(x, z) }
  }
  return { forest: F, meadow: D }
}
export function sampleGrid(g: Float32Array, x: number, z: number) {
  const u = clamp((x + HALF) / 4, 0, FM - 1.001), v = clamp((z + HALF) / 4, 0, FM - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * FM + i
  return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + FM], g[k + FM + 1], a), b)
}
const half = (n: number, ch: 1 | 4, fill: (x: number, z: number, o: number[]) => void) => {
  const a = new Uint16Array(n * n * ch), o = [0, 0, 0, 1], f = THREE.DataUtils.toHalfFloat
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { fill((i + 0.5) / n * WORLD_SIZE - HALF, (j + 0.5) / n * WORLD_SIZE - HALF, o); for (let c = 0; c < ch; c++) a[(j * n + i) * ch + c] = f(o[c]) }
  const t = new THREE.DataTexture(a, n, n, ch === 1 ? THREE.RedFormat : THREE.RGBAFormat, THREE.HalfFloatType)
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return pictureOnly(t)
}
let hTex: THREE.DataTexture, nTex: THREE.DataTexture, gTex: THREE.DataTexture
/** Metres, 1 m texels. uv = xz / WORLD_SIZE + 0.5 */
export const heightTexture = () => hTex ??= half(512, 1, (x, z, o) => { o[0] = heightAt(x, z) })
/** r height, g forest density, 4 m texels: what light marches through. The rim is lowered so it never hides the evening sun. */
const lit = (x: number, z: number, o: number[]) => {
  const h = heightAt(x, z), r = Math.hypot(x, z), k = clamp((r - 185) / 40, 0, 1); o[0] = h; o[1] = sampleGrid(ecoGrids().forest, x, z); o[2] = lerp(h, Math.min(h, 5), k)
}
/** With the outer lands it covers all 1536 m, still 4 m a texel. */
export const giField = () => gTex ??= WIDE ? wideLight(lit) : half(128, 4, lit)
/** rg = normal xz, b = path distance / 12, a = forest */
export function normalTexture() {
  if (nTex) return nTex
  const n = 512, a = new Uint8Array(n * n * 4), H = heightGrid, { forest } = ecoGrids()
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * GRID + i, i0 = Math.max(0, i - 1) - i, i1 = Math.min(GRID - 1, i + 2) - i, j0 = (Math.max(0, j - 1) - j) * GRID, j1 = (Math.min(GRID - 1, j + 2) - j) * GRID
    const dx = ((H[k + i0] + H[k + i0 + GRID]) - (H[k + i1] + H[k + i1 + GRID])) / 2 / (i1 - i0), dz = ((H[k + j0] + H[k + j0 + 1]) - (H[k + j1] + H[k + j1 + 1])) / 2 / ((j1 - j0) / GRID)
    const l = Math.hypot(dx, 1, dz), q = (j * n + i) * 4, x = i + 0.5 - HALF, z = j + 0.5 - HALF
    a[q] = (dx / l * 0.5 + 0.5) * 255; a[q + 1] = (dz / l * 0.5 + 0.5) * 255; a[q + 2] = clamp(pathDist(x, z) / 12, 0, 1) * 255; a[q + 3] = sampleGrid(forest, x, z) * 255
  }
  nTex = new THREE.DataTexture(a, n, n); nTex.minFilter = nTex.magFilter = THREE.LinearFilter; nTex.needsUpdate = true; pictureOnly(nTex)
  return nTex
}
