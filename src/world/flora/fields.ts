import { HALF, WORLD_SIZE, clamp, fbm, forestAt, heightAt, lakeDistAt, lerp, meadowAt, pathDist, poi, riverDistAt, slopeAt, smooth, upperRiverDistAt } from '../layout.ts'
/** Coarse (2 m) copies of the slow layout queries, plus soil moisture. Everything that grows reads these. */
const N = WORLD_SIZE / 2 + 1
export interface Fields { forest(x: number, z: number): number; meadow(x: number, z: number): number; moist(x: number, z: number): number; slope(x: number, z: number): number }
let f: Fields | null = null
export function fields(): Fields {
  if (f) return f
  const F = new Float32Array(N * N), M = new Float32Array(N * N), W = new Float32Array(N * N), S = new Float32Array(N * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * 2 - HALF, z = j * 2 - HALF, k = j * N + i, r = Math.hypot(x, z); S[k] = slopeAt(x, z)
    if (r > 262) continue
    F[k] = forestAt(x, z); M[k] = F[k] > 0.95 ? 0 : meadowAt(x, z)
    const h = heightAt(x, z), hollow = (heightAt(x + 14, z) + heightAt(x - 14, z) + heightAt(x, z + 14) + heightAt(x, z - 14)) / 4 - h
    W[k] = clamp(waterDist(x, z) < 30 ? 1 - waterDist(x, z) / 30 : 0, 0, 1) * 0.6 + clamp(0.25 + hollow * 0.09, 0, 0.5) + 0.2 * fbm(x * 0.02 + 7, z * 0.02 + 3, 2) - clamp((h - 14) * 0.012, 0, 0.25) }
  const at = (g: Float32Array) => (x: number, z: number) => { const a = clamp((x + HALF) / 2, 0, N - 1.001), b = clamp((z + HALF) / 2, 0, N - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * N + i; return lerp(lerp(g[k], g[k + 1], u), lerp(g[k + N], g[k + N + 1], u), v) }
  return f = { forest: at(F), meadow: at(M), moist: at(W), slope: at(S) }
}
export const waterDist = (x: number, z: number) => Math.min(Math.max(-9, lakeDistAt(x, z)), riverDistAt(x, z) - 7, heightAt(x, z) > 20 ? upperRiverDistAt(x, z) - 5 : 99)
/** 1 inside r0 of a landmark, fading to 0 at r1. */
export const zone = (id: string, x: number, z: number, r0: number, r1: number) => { const q = poi(id); return 1 - smooth(r0, r1, Math.hypot(x - q.x, z - q.z)) }
export const clearOf = (x: number, z: number, path: number) => pathDist(x, z) > path && heightAt(x, z) > 0.35
