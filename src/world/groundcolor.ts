/**
 * Colour of the living ground, shared by the terrain material and the grass that grows on it.
 * TS:   groundColor(x, z, out) -> linear albedo;  grassCover(x, z) -> 0..1 how much grass belongs here
 * GLSL: put `...groundUniforms` in your uniforms (by reference) and paste GROUND_GLSL, then
 *       vec4 g = groundAt(worldXZ);  // rgb linear albedo of the grass, a = grass cover (0 on paths, rock, sand, snow)
 * Both read the same baked 1 m map, so blades always match the soil under them.
 */
import * as THREE from 'three'
import { HALF, WORLD_SIZE, WATER_LEVEL, UPPER_WATER, clamp, fbm, heightAt, lerp, noise, pathDist, slopeAt, smooth, upperRiverDistAt } from './layout.ts'
import { ecoGrids, sampleGrid } from './fields.ts'

const N = 512
const lin = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as const }
const LIME = lin('#8fa850'), FRESH = lin('#73a648'), LUSH = lin('#4a8e46'), TEAL = lin('#33705a'), GOLD = lin('#b7aa5e'), MOSS = lin('#5f8a3a'), LITTER = lin('#75683c'), HEATH = lin('#8f9a5c')

let map: Uint8Array | null = null, tex: THREE.DataTexture | null = null
const S = (v: number) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
const L8 = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) })

function bake() {
  if (map) return map
  map = new Uint8Array(N * N * 4)
  const { forest, meadow } = ecoGrids()
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * WORLD_SIZE - HALF, z = (j + 0.5) / N * WORLD_SIZE - HALF, k = (j * N + i) * 4
    const h = heightAt(x, z), sl = slopeAt(x, z), f = sampleGrid(forest, x, z), m = sampleGrid(meadow, x, z)
    const a = fbm(x * 0.017 + 31, z * 0.017 + 7, 3), b = fbm(x * 0.061 + 3, z * 0.061 + 50, 2), c = noise(x * 0.27, z * 0.27)
    // broad sweeps from lush to sunny, then patches, then mottling
    const sun = smooth(0.32, 0.68, a * 0.75 + b * 0.35 - 0.05), patch = smooth(0.46, 0.74, b), gold = smooth(0.6, 0.82, fbm(x * 0.028 + 77, z * 0.04 + 13, 2)) * (1 - f)
    const wetH = h > 25 && upperRiverDistAt(x, z) < 20 ? h - UPPER_WATER : h - WATER_LEVEL, damp = 1 - smooth(0.8, 4.5, wetH)
    // big soft darks and lights, cooler in the darks, so open ground is never one value
    const mass = lerp(0.46, 0.98, smooth(0.40, 0.66, fbm(x * 0.04 + 140, z * 0.04 + 61, 3)))
    // at walking scale: straw-pale stands that dried first, blue-green clover in the dips, darker thick tussock between
    const w1 = fbm(x * 0.105 + 210, z * 0.105 + 33, 3), w2 = fbm(x * 0.13 + 17, z * 0.13 + 160, 3), straw = smooth(0.54, 0.64, w1) * (1 - f) * (1 - damp * 0.7), clover = smooth(0.56, 0.66, w2) * (1 - straw), tuft = lerp(0.74, 1.06, smooth(0.36, 0.58, w2 * 0.5 + w1 * 0.5))
    for (let q = 0; q < 3; q++) {
      let v = lerp(LUSH[q], FRESH[q], sun)
      v = lerp(v, LIME[q], patch * (0.25 + 0.55 * m) * sun)
      v = lerp(v, GOLD[q], gold * 0.5)
      v = lerp(v, TEAL[q], clamp((1 - sun) * 0.45 + damp * 0.4, 0, 0.7))
      v = lerp(v, HEATH[q], smooth(26, 52, h) * 0.6)
      v = lerp(v, lerp(MOSS[q], LITTER[q], smooth(0.4, 0.62, b)), f * 0.72)
      v = lerp(lerp(v, GOLD[q], straw * 0.36), TEAL[q], clover * 0.42)
      v *= (0.88 + 0.2 * c) * mass * tuft * (q === 0 ? 0.55 + 0.45 * mass : q === 2 ? 1.14 - 0.14 * mass : 1)
      map[k + q] = Math.round(clamp(S(v), 0, 1) * 255)
    }
    const edge = pathDist(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.1
    const cover = smooth(1.35, 2.5, edge) * (1 - smooth(0.24, 0.4, sl + (c - 0.5) * 0.1)) * smooth(0.5, 1.2, wetH + (c - 0.5) * 0.8 + (a - 0.5) * 2.6) * (1 - smooth(48, 62, h + b * 14))
    map[k + 3] = Math.round(clamp(cover, 0, 1) * 255)
  }
  return map
}
const px = (x: number, z: number) => { const i = clamp(Math.floor((x + HALF) / WORLD_SIZE * N), 0, N - 1), j = clamp(Math.floor((z + HALF) / WORLD_SIZE * N), 0, N - 1); return (j * N + i) * 4 }
/** Linear albedo of the grass at a point. */
export function groundColor(x: number, z: number, out = new THREE.Color()) { const m = bake(), k = px(x, z); return out.setRGB(L8[m[k]], L8[m[k + 1]], L8[m[k + 2]]) }
/** 0..1: how much grass belongs here. Zero on paths, cliffs, beaches, water and snow. Ragged at the edges on purpose. */
export function grassCover(x: number, z: number) { return bake()[px(x, z) + 3] / 255 }
let composed: THREE.Texture | null = null
/** contact.ts swaps in a finer map with every base stamped into it, so grass thins and darkens there too. */
export const _setGround = (t: THREE.Texture | null) => { composed = t }
/** The bare 1 m map. Write to its image and set needsUpdate to change the ground; what is drawn follows. */
export function groundTexture() {
  if (tex) return tex
  tex = new THREE.DataTexture(bake(), N, N, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true
  return tex
}
export const groundUniforms = { uGroundTex: { get value(): THREE.Texture { return composed ?? groundTexture() }, set value(_v: THREE.Texture) { } } }
export const GROUND_GLSL = /* glsl */`
uniform sampler2D uGroundTex;
vec4 groundAt(vec2 xz){ return texture2D(uGroundTex, xz / ${WORLD_SIZE.toFixed(1)} + 0.5); }
`
