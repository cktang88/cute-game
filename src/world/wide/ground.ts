/**
 * The ground of the outer lands, as made by tools/wide.mjs: heights and water levels every 2 m over 1536 m. Pure, no three.js.
 * Nothing is loaded without the flag ?wide. layout.ts asks here for everything outside the valley, so other streams keep calling heightAt and waterAt.
 */
import { clamp, lerp, smooth, type V2 } from '../maths.ts'
import { WIDE_HALF, WIDE_SIZE } from '../lands.ts'
import { roadCurves, shoreZ } from './plan.ts'

export const STEP = 2
/** Points along one side. */
export const WGRID = WIDE_SIZE / STEP + 1
let H: Float32Array | null = null, LV: Int16Array | null = null, RD: Float32Array | null = null
const NONE = -30000
export const wideReady = () => H !== null
/** Heights in metres, row by row from the north-west corner. */
export const wideGrid = () => H!

async function bytes(): Promise<Uint8Array> {
  const url = new URL('./ground.bin', import.meta.url)
  let raw: ArrayBuffer
  if (url.protocol === 'file:') { const fs = 'node:fs/promises'; raw = new Uint8Array(await (await import(/* @vite-ignore */ fs)).readFile(url)).buffer } // tools
  else if (import.meta.env.PROD) raw = Uint8Array.from(atob((await import('./ground.bin?carried')).default), c => c.charCodeAt(0)).buffer // as a script: some hosts hand out unknown kinds of file as downloads only, and then there is no country round the valley
  else { const r = await fetch(url); if (!r.ok) throw new Error(`ground.bin: ${r.status}`); raw = await r.arrayBuffer() }
  return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
}
export async function loadWideGround() {
  if (H) return
  const b = await bytes(), n = WGRID, NN = n * n; if (b.length !== NN * 4) throw new Error('ground.bin does not fit; run node tools/wide.mjs')
  const open = (o: number) => { const q = new Int16Array(NN); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const z = b[o + k] | b[o + NN + k] << 8, e = z >>> 1 ^ -(z & 1), A = i ? q[k - 1] : 0, B = j ? q[k - n] : 0, C = i && j ? q[k - n - 1] : 0; q[k] = e + (j ? i ? A + B - C : B : A) } return q }
  const h = open(0); LV = open(NN * 2); const f = new Float32Array(NN); for (let k = 0; k < NN; k++) f[k] = h[k] / 100
  RD = distances(roadCurves, REACH); H = f
}
const REACH = 14
function distances(lines: readonly V2[][], reach: number) {
  const n = WGRID, g = new Float32Array(n * n).fill(reach * reach)
  for (const l of lines) for (let s = 0; s < l.length - 1; s++) {
    const [ax, az] = l[s], [bx, bz] = l[s + 1], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1, a = (v: number) => clamp(Math.ceil((v + WIDE_HALF) / STEP), 0, n - 1)
    for (let j = a(Math.min(az, bz) - reach); j <= a(Math.max(az, bz) + reach); j++) for (let i = a(Math.min(ax, bx) - reach); i <= a(Math.max(ax, bx) + reach); i++) {
      const x = i * STEP - WIDE_HALF, z = j * STEP - WIDE_HALF, t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2, k = j * n + i; if (d < g[k]) g[k] = d
    }
  }
  for (let k = 0; k < g.length; k++) g[k] = Math.sqrt(g[k]); return g
}
function sample(g: Float32Array, x: number, z: number) {
  const u = clamp((x + WIDE_HALF) / STEP, 0, WGRID - 1.001), v = clamp((z + WIDE_HALF) / STEP, 0, WGRID - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * WGRID + i
  return lerp(lerp(g[k], g[k + 1], a), lerp(g[k + WGRID], g[k + WGRID + 1], a), b)
}
export const wideHeight = (x: number, z: number) => sample(H!, x, z)
/** Metres to the middle of the nearest road of the wide country (stops at 14). The valley's own paths are in pathDist. */
export const roadDist = (x: number, z: number) => RD ? sample(RD, x, z) : REACH

/** Exactly what is drawn close by: two flat triangles a square, their shared edge turning from square to square as in terrain.ts. On a dune that is up to a hand off the smooth height. */
export function drawnHeight(x: number, z: number) {
  const g = wideGrid(), u = clamp((x + WIDE_HALF) / STEP, 0, WGRID - 1.001), v = clamp((z + WIDE_HALF) / STEP, 0, WGRID - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * WGRID + i, A = g[k], B = g[k + 1], C = g[k + WGRID], D = g[k + WGRID + 1]
  if (i + j & 1) return a + b < 1 ? A + (B - A) * a + (C - A) * b : D + (C - D) * (1 - a) + (B - D) * (1 - b)
  return a > b ? A + (B - A) * a + (D - B) * b : A + (C - A) * b + (D - C) * a
}
/** The tide. `level` in metres: 0 is high water, -1.3 (the lowest) bares some 70 m of the flats. Whoever moves it moves the sea for all: waterAt, swimming, the picture. */
export const tide = { level: 0 }
/** The tide is felt in the sea and a little way up the river mouth, never in the lake. */
export const seaLevelAt = (x: number, z: number) => tide.level === 0 ? 0 : tide.level * tideFelt(x, z)
/** 0..1: how much of the tide comes this far up. The sheet that is drawn (sea.ts) and the water one swims in both go by it. */
export const tideFelt = (x: number, z: number) => z < 300 ? 0 : smooth(-60, -6, z - shoreZ(x))
/** Surface of a stream or pool that lies above the sea, near it; NaN elsewhere. */
export function streamLevel(x: number, z: number) {
  if (!LV) return NaN
  const u = clamp((x + WIDE_HALF) / STEP, 0, WGRID - 1.001), v = clamp((z + WIDE_HALF) / STEP, 0, WGRID - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * WGRID + i
  let s = 0, w = 0; for (const [o, q] of [[k, (1 - a) * (1 - b)], [k + 1, a * (1 - b)], [k + WGRID, (1 - a) * b], [k + WGRID + 1, a * b]]) if (LV[o] !== NONE) { s += LV[o] * q; w += q }
  return w > 0.01 ? s / w / 100 : NaN
}
/** Water surface, or -Infinity where it is dry. */
export function wideWater(x: number, z: number) {
  const h = wideHeight(x, z), l = streamLevel(x, z); if (l > h) return l
  const s = seaLevelAt(x, z); return h < s ? s : -Infinity
}
/** Water levels at the points of the grid, for paint alone: past the last wet point the level sinks away over three steps, so that gravel and damp run out and do not break off along a triangle. 0 where no stream is near. */
export function streamPaint() {
  const n = WGRID, o = new Float32Array(n * n); let edge: number[] = []
  for (let k = 0; k < o.length; k++) if (LV![k] !== NONE && LV![k] > 0) { o[k] = LV![k] / 100; edge.push(k) }
  for (const drop of [1, 1.3, 1.8]) { const next: number[] = []; for (const k of edge) for (const d of [-1, 1, -n, n]) { const q = k + d; if (q < 0 || q >= o.length) continue; if (!o[q]) { o[q] = o[k] - drop; next.push(q) } } edge = next }
  return o
}
