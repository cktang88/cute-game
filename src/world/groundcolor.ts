/**
 * Colour of the living ground, shared by the terrain material and the grass that grows on it.
 * TS:   groundColor(x, z, out) -> linear albedo;  grassCover(x, z) -> 0..1 how much grass belongs here
 * GLSL: put `...groundUniforms` in your uniforms (by reference) and paste GROUND_GLSL, then
 *       vec4 g = groundAt(worldXZ);  // rgb linear albedo of the grass, a = grass cover (0 on paths, rock, sand, snow)
 * Both read the same baked 1 m map, so blades always match the soil under them.
 */
import * as THREE from 'three'
import { HALF, WORLD_SIZE, WATER_LEVEL, UPPER_WATER, clamp, fbm, forestAt, heightAt, lerp, meadowAt, noise, pathDist, slopeAt, smooth, upperRiverDistAt } from './layout.ts'

const N = 512
const lin = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as const }
const LIME = lin('#a9c14c'), FRESH = lin('#7bb045'), LUSH = lin('#4f9a45'), TEAL = lin('#3a7f58'), GOLD = lin('#c4bb62'), MOSS = lin('#5f8a3a'), LITTER = lin('#75683c'), HEATH = lin('#8f9a5c')

let map: Uint8Array | null = null, tex: THREE.DataTexture | null = null
const S = (v: number) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
const L8 = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) })

function bake() {
  if (map) return map
  map = new Uint8Array(N * N * 4)
  // forest and meadow are smooth, so 4 m is plenty
  const M = 129, F = new Float32Array(M * M), D = new Float32Array(M * M)
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i * 4 - HALF, z = j * 4 - HALF; F[j * M + i] = forestAt(x, z); D[j * M + i] = meadowAt(x, z) }
  const at = (g: Float32Array, u: number, v: number) => { const i = Math.min(M - 2, u | 0), j = Math.min(M - 2, v | 0), a = u - i, b = v - j, k = j * M + i; return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + M], g[k + M + 1], a), b) }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * WORLD_SIZE - HALF, z = (j + 0.5) / N * WORLD_SIZE - HALF, k = (j * N + i) * 4
    const h = heightAt(x, z), sl = slopeAt(x, z), f = at(F, (x + HALF) / 4, (z + HALF) / 4), m = at(D, (x + HALF) / 4, (z + HALF) / 4)
    const a = fbm(x * 0.017 + 31, z * 0.017 + 7, 3), b = fbm(x * 0.061 + 3, z * 0.061 + 50, 2), c = noise(x * 0.27, z * 0.27)
    // broad sweeps from lush to sunny, then patches, then mottling
    const sun = smooth(0.32, 0.68, a * 0.75 + b * 0.35 - 0.05), patch = smooth(0.46, 0.74, b), gold = smooth(0.6, 0.82, fbm(x * 0.028 + 77, z * 0.04 + 13, 2)) * (1 - f)
    const wetH = h > 25 && upperRiverDistAt(x, z) < 20 ? h - UPPER_WATER : h - WATER_LEVEL, damp = 1 - smooth(0.8, 4.5, wetH)
    for (let q = 0; q < 3; q++) {
      let v = lerp(LUSH[q], FRESH[q], sun)
      v = lerp(v, LIME[q], patch * (0.25 + 0.55 * m) * sun)
      v = lerp(v, GOLD[q], gold * 0.5)
      v = lerp(v, TEAL[q], clamp((1 - sun) * 0.45 + damp * 0.4, 0, 0.7))
      v = lerp(v, HEATH[q], smooth(26, 52, h) * 0.6)
      v = lerp(v, lerp(MOSS[q], LITTER[q], smooth(0.4, 0.62, b)), f * 0.72)
      v *= 0.9 + 0.2 * c
      map[k + q] = Math.round(clamp(S(v), 0, 1) * 255)
    }
    const edge = pathDist(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.1
    const cover = smooth(1.35, 2.5, edge) * (1 - smooth(0.24, 0.4, sl + (c - 0.5) * 0.1)) * smooth(0.55, 1.35, wetH + (c - 0.5) * 0.5) * (1 - smooth(48, 62, h + b * 14))
    map[k + 3] = Math.round(clamp(cover, 0, 1) * 255)
  }
  return map
}
const px = (x: number, z: number) => { const i = clamp(Math.floor((x + HALF) / WORLD_SIZE * N), 0, N - 1), j = clamp(Math.floor((z + HALF) / WORLD_SIZE * N), 0, N - 1); return (j * N + i) * 4 }
/** Linear albedo of the grass at a point. */
export function groundColor(x: number, z: number, out = new THREE.Color()) { const m = bake(), k = px(x, z); return out.setRGB(L8[m[k]], L8[m[k + 1]], L8[m[k + 2]]) }
/** 0..1: how much grass belongs here. Zero on paths, cliffs, beaches, water and snow. Ragged at the edges on purpose. */
export function grassCover(x: number, z: number) { return bake()[px(x, z) + 3] / 255 }
export function groundTexture() {
  if (tex) return tex
  tex = new THREE.DataTexture(bake(), N, N, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true
  return tex
}
export const groundUniforms = { uGroundTex: { get value() { return groundTexture() }, set value(_v: THREE.Texture) { } } }
export const GROUND_GLSL = /* glsl */`
uniform sampler2D uGroundTex;
vec4 groundAt(vec2 xz){ return texture2D(uGroundTex, xz / ${WORLD_SIZE.toFixed(1)} + 0.5); }
`
