/**
 * THE CHALK GIANT: a hare 56 m long, cut into the turf of the long slope behind the Chalk Gap some thousand years ago, and not weeded for seven.
 * Overgrown, it is a paler shape in the grass that one may take for anything. Wherever somebody clears it, turf and blades go and the chalk shows.
 *
 *   clearGiant(x, z, r)   takes the turf off in a circle; returns how many square metres of figure came to light just now (0: nothing left here, or not the figure)
 *   giantDone()           0..1 of the whole;  giantParts() the same for each limb, by name
 *   giantAt(x, z)         metres to the outline: below 0 is inside the figure;  giantCleared(x, z) 0..1
 *   giantPlace(u, v)      world x, z of a point of the drawing: u metres along the slope (the hare runs towards +u), v uphill
 *   EYE                   where the stone goes, a round of turf that stays;  setEye(true) once it lies there
 * Saved by itself. `giantRev.n` counts up with every change.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { clamp, noise, smooth } from '../maths.ts'
import { GIANT } from './plan.ts'

type S = readonly (readonly [number, number, number])[]
/** Strokes of the drawing: u, v before stretching, and half the width. */
const LIMBS: Record<string, S[]> = {
  body: [[[13.5, 11.6, 2.9], [17, 13.2, 3.2], [22, 14.6, 2.9], [28, 14.2, 2.5], [33, 12.9, 2.7], [36, 13.2, 2.0], [39.5, 15, 1.5]]],
  head: [[[39.5, 15, 1.5], [43.2, 16.4, 2.2], [45.8, 16, 1.85], [48.6, 14.9, 1.1]]],
  ears: [[[42.4, 17.8, 0.95], [38.6, 20.4, 1.15], [33.4, 21.3, 0.3]], [[43.8, 18.1, 0.95], [41, 21.9, 1.15], [36.8, 24.2, 0.3]]],
  hind: [[[13, 10.4, 2.2], [8.6, 8.4, 1.35], [4.4, 7.6, 0.85], [-1.6, 4.4, 0.8], [-3.4, 4.6, 0.4]], [[16.6, 10.4, 2.2], [13.4, 6.6, 1.3], [9.4, 4.8, 0.8], [4.6, 1, 0.8], [2.8, 1, 0.4]]],
  fore: [[[34.4, 11.4, 1.7], [39.6, 8.6, 1.05], [45, 8.2, 0.8], [50, 9.4, 0.75], [51.8, 9, 0.4]], [[32.4, 11, 1.6], [36.6, 6.4, 1.0], [41.4, 4.2, 0.8], [46.4, 3.8, 0.75], [48, 3, 0.4]]],
  tail: [[[11.4, 14.2, 0.8], [9.6, 16.6, 1.15], [9.4, 18.6, 0.35]]],
}
const NAMES = Object.keys(LIMBS), STRETCH = 1.42, EYE_AT = [43.6, 16.9] as const, EYE_R = 0.95
/** The canvas: 64 by 44 m, texels of a quarter metre. */
const W = 64, H = 44, NX = 256, NY = 176, Q = NX / W, C = Math.cos(GIANT.yaw), D = Math.sin(GIANT.yaw)
const toU = (u: number) => u - 24, toV = (v: number) => (v - 12) * STRETCH
export const giantPlace = (u: number, v: number): [number, number] => [GIANT.x + C * u + D * v, GIANT.z + D * u - C * v]
const local = (x: number, z: number): [number, number] => { const a = x - GIANT.x, b = z - GIANT.z; return [a * C + b * D, a * D - b * C] }
export const EYE = (() => { const [x, z] = giantPlace(toU(EYE_AT[0]), toV(EYE_AT[1])); return { x, z, r: EYE_R } })()

/** Smooth line through a stroke: the drawing hand does not turn corners. */
const lines = Object.values(LIMBS).map(l => l.map(s => { const o: [number, number, number][] = []; for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < 6; k++) { const a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(s.length - 1, i + 2)], t = k / 6, f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([toU(f(0)), toV(f(1)), f(2)]) } const e = s[s.length - 1]; o.push([toU(e[0]), toV(e[1]), e[2]]); return o }))
function measure(u: number, v: number, limb: { i: number }) {
  let best = 99; lines.forEach((l, i) => { for (const s of l) for (let k = 0; k < s.length - 1; k++) { const a = s[k], b = s[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(u - a[0] - dx * t, (v - a[1] - dy * t) / 1.18) - (a[2] + (b[2] - a[2]) * t); if (d < best) { best = d; limb.i = i } } })
  return Math.max(best, EYE_R - Math.hypot(u - toU(EYE_AT[0]), v - toV(EYE_AT[1])))
}
let sd: Float32Array | null = null, limb: Uint8Array, px: Uint8Array, tex: THREE.DataTexture; const whole = new Float32Array(8), got = new Float32Array(8), l = { i: 0 }
function draw() {
  if (sd) return; sd = new Float32Array(NX * NY); limb = new Uint8Array(NX * NY); px = new Uint8Array(NX * NY * 2)
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, u = (i + 0.5) / Q - W / 2, v = (j + 0.5) / Q - H / 2, d = sd[k] = measure(u, v, l) + (noise(u * 0.9 + 60, v * 0.9 + 9) - 0.5) * 0.34; limb[k] = l.i; px[k * 2] = Math.round(clamp(0.5 - d / 6, 0, 1) * 255); if (d < 0) whole[l.i]++ }
  tex = new THREE.DataTexture(px, NX, NY, THREE.RGFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; giantUniforms.uGiant.value = tex
}
export const giantUniforms = { uGiant: { value: null as THREE.Texture | null } }
/** giantCut(xz): x chalk laid bare 0..1, y how much of the overgrown shape can be guessed 0..1, z metres to the outline (below 0 inside). */
export const GIANT_GLSL = /* glsl */`
uniform sampler2D uGiant;
vec3 giantCut(vec2 xz, float soft){
  vec2 a = xz - vec2(${GIANT.x.toFixed(2)}, ${GIANT.z.toFixed(2)}), q = vec2(dot(a, vec2(${C.toFixed(5)}, ${D.toFixed(5)})), dot(a, vec2(${D.toFixed(5)}, ${(-C).toFixed(5)}))) / vec2(${W}., ${H}.) + .5;
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec3(0., 0., 9.);
  vec2 t = textureLod(uGiant, q, 0.).rg; float d = (.5 - t.r) * 6., in_ = 1. - smoothstep(-soft, soft, d); return vec3(in_ * smoothstep(.38, .62, t.g), in_ * (1. - t.g), d);
}`
const at = (x: number, z: number) => { draw(); const [u, v] = local(x, z), i = Math.floor((u + W / 2) * Q), j = Math.floor((v + H / 2) * Q); return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i }
export const giantAt = (x: number, z: number) => { const k = at(x, z); return k < 0 ? 99 : sd![k] }
export const giantCleared = (x: number, z: number) => { const k = at(x, z); return k < 0 ? 0 : px[k * 2 + 1] / 255 }
export const giantRev = { n: 0 }
export function clearGiant(x: number, z: number, r: number) {
  draw(); const [u, v] = local(x, z), i0 = Math.max(0, Math.floor((u - r + W / 2) * Q)), i1 = Math.min(NX - 1, Math.ceil((u + r + W / 2) * Q)), j0 = Math.max(0, Math.floor((v - r + H / 2) * Q)), j1 = Math.min(NY - 1, Math.ceil((v + r + H / 2) * Q)); let n = 0, any = false
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; if (sd![k] > 0.5) continue; const e = Math.hypot((i + 0.5) / Q - W / 2 - u, (j + 0.5) / Q - H / 2 - v), c = Math.round(255 * smooth(r, r * 0.72, e + (noise(i * 0.4, j * 0.4) - 0.5) * 0.3)), was = px[k * 2 + 1]; if (c <= was) continue; px[k * 2 + 1] = c; any = true; if (was < 128 && c >= 128 && sd![k] < 0) { n++; got[limb[k]]++ } }
  if (any) { tex.needsUpdate = true; giantRev.n++ } return n / Q / Q
}
export const giantParts = () => { draw(); return Object.fromEntries(NAMES.map((n, i) => [n, got[i] / whole[i]])) as Record<string, number> }
export const giantDone = () => { draw(); let a = 0, b = 0; for (let i = 0; i < NAMES.length; i++) { a += got[i]; b += whole[i] } return a / b }
let eye = false; export const eyeIn = () => eye
export function setEye(on: boolean) { eye = on; giantRev.n++ }
/** Half-metre cells, a bit each. */
const pack = () => { let s = ''; for (let k = 0, v = 0, b = 0; k < NX * NY / 4; k++) { const i = k % (NX / 2) * 2, j = Math.floor(k / (NX / 2)) * 2; if (px[(j * NX + i) * 2 + 1] + px[((j + 1) * NX + i + 1) * 2 + 1] > 255) v |= 1 << b; if (++b === 8) { s += String.fromCharCode(v); v = b = 0 } } return s.replace(/\0+$/, '') }
function unpack(s: string) {
  got.fill(0); const bit = (i: number, j: number) => { if (i < 0 || j < 0 || i >= NX / 2 || j >= NY / 2) return 0; const k = j * (NX / 2) + i; return (k >> 3) < s.length ? s.charCodeAt(k >> 3) >> (k & 7) & 1 : 0 }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = (i - 0.5) / 2, b = (j - 0.5) / 2, i0 = Math.floor(a), j0 = Math.floor(b), f = a - i0, g = b - j0, q = (bit(i0, j0) * (1 - f) + bit(i0 + 1, j0) * f) * (1 - g) + (bit(i0, j0 + 1) * (1 - f) + bit(i0 + 1, j0 + 1) * f) * g, k = j * NX + i; px[k * 2 + 1] = Math.round(q * 255); if (q > 0.5 && sd![k] < 0) got[limb[k]]++ }
  tex.needsUpdate = true; giantRev.n++
}
export function setupGiant(ctx: Ctx) { draw(); ctx.save.slice('chalk', { save: () => ({ m: btoa(pack()), e: eye }), load: (d: { m: string; e: boolean }) => { unpack(atob(d.m ?? '')); setEye(!!d.e) } }) }
