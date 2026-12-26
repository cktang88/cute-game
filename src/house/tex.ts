import * as THREE from 'three'
import { pictureOnly } from '../core/onCard.ts'
import { rng } from '../world/layout.ts'
/** Seeded, tileable value noise as a whole image. cx, cy = lattice cells across the tile. */
export function tileNoise(n: number, cx: number, cy: number, seed: number) {
  const r = rng(seed), L = new Float32Array(cx * cy).map(() => r()), out = new Float32Array(n * n)
  const xi = new Int32Array(n), xj = new Int32Array(n), xf = new Float32Array(n)
  for (let x = 0; x < n; x++) { const v = x / n * cx, i = Math.floor(v), f = v - i; xi[x] = i % cx; xj[x] = (i + 1) % cx; xf[x] = f * f * (3 - 2 * f) }
  for (let y = 0; y < n; y++) {
    const v = y / n * cy, i = Math.floor(v), f0 = v - i, f = f0 * f0 * (3 - 2 * f0), a = (i % cy) * cx, b = ((i + 1) % cy) * cx
    for (let x = 0; x < n; x++) { const p = xi[x], q = xj[x], t = xf[x], u = L[a + p] + (L[a + q] - L[a + p]) * t, w = L[b + p] + (L[b + q] - L[b + p]) * t; out[y * n + x] = u + (w - u) * f }
  }
  return out
}
export const mixN = (n: number, parts: [number, number, number][], seed: number) => {
  const o = new Float32Array(n * n); let s = 0
  parts.forEach(([cx, cy, w], i) => { const t = tileNoise(n, cx, cy, seed + i * 17); s += w; for (let k = 0; k < o.length; k++) o[k] += t[k] * w })
  for (let k = 0; k < o.length; k++) o[k] /= s; return o
}
export function canvas(w: number, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!] as const }
/** Layers of the detail array. Colour comes from vertices; layers add grain, height, gloss and a second-colour mask. */
export const LAYER = { plain: 0, wood: 1, linen: 2, velvet: 3, cane: 4, stone: 5, leather: 6, wool: 7, patina: 8, stripe: 9, gingham: 10, bloom: 11, vine: 12, pages: 13, wicker: 14, leaf: 15, knit: 16, paint: 17, drift: 18 } as const
export type LayerName = keyof typeof LAYER
/** Repeats per metre. */
export const LAYER_SCALE = [1.2, 1.5, 5, 2.2, 8, 1.1, 4, 4.5, 2.5, 2.6, 3.4, 2.1, 1.7, 12, 5, 1, 5, 1.6, 4.2]
const N = 512
function printMask(draw: (g: CanvasRenderingContext2D, n: number) => void) {
  const [, g] = canvas(N); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = '#fff'
  for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); draw(g, N); g.restore() }
  const d = g.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o
}
export const petalFlower = (g: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, rot = 0) => {
  for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(rot + i / n * 6.283); g.beginPath(); g.ellipse(0, -r * 0.62, r * 0.3, r * 0.42, 0, 0, 7); g.fill(); g.restore() }
}
export const leafShape = (g: CanvasRenderingContext2D, x: number, y: number, len: number, a: number, w = 0.32) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * w, len, 0); g.quadraticCurveTo(len * 0.5, len * w, 0, 0); g.fill(); g.restore() }
let arr: THREE.DataArrayTexture | null = null
export function detailArray() {
  if (arr) return arr
  const D = new Uint8Array(N * N * 4 * 19), P = N * N, C = (v: number) => v < 0 ? 0 : v > 1 ? 255 : v * 255
  const put = (l: number, f: (i: number, x: number, y: number) => [number, number, number, number]) => { let k = l * P * 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = f(y * N + x, x, y); D[k++] = C(v[0]); D[k++] = C(v[1]); D[k++] = C(v[2]); D[k++] = C(v[3]) } }
  const cloud = mixN(N, [[4, 4, 3], [9, 9, 2], [23, 23, 1]], 3), fine = mixN(N, [[128, 128, 1], [256, 256, 1]], 9), v4 = [0, 0, 0, 0] as [number, number, number, number]
  const S = (a: number, b: number, c: number, d: number) => { v4[0] = a; v4[1] = b; v4[2] = c; v4[3] = d; return v4 }
  put(0, i => S(0.485 + cloud[i] * 0.03, 0.5 + (cloud[i] - 0.5) * 0.1 + fine[i] * 0.04, 0.47 + cloud[i] * 0.06, 0))
  // wood: long streaks along u, cathedral figure, pores
  const st = mixN(N, [[2, 40, 3], [4, 110, 3], [7, 230, 2]], 21), fig = mixN(N, [[1, 6, 2], [2, 13, 1]], 33), pore = tileNoise(N, 22, 256, 41)
  put(1, (i) => { const ring = 0.5 + 0.5 * Math.sin(fig[i] * 34), g = st[i] * 0.8 + ring * 0.2, p = pore[i] > 0.86 ? (pore[i] - 0.86) * 4.5 : 0; return S(0.35 + g * 0.31 - p * 0.13, 0.5 + g * 0.14 - p * 0.28, 0.42 + g * 0.18 + p * 0.2, Math.max(0, 0.62 - g) * 1.15 + p * 0.45) })
  const weave = (x: number, y: number, n: number) => { const a = x / N * n * 6.2832, b = y / N * n * 6.2832, o = Math.sin(a) * Math.sin(b) > 0; return o ? Math.abs(Math.cos(a * 0.5 + b * 0)) * 0.6 + 0.4 : Math.abs(Math.cos(b * 0.5)) * 0.6 + 0.3 }
  const slub = mixN(N, [[6, 150, 1], [150, 6, 1]], 55), W = new Float32Array(P); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) W[y * N + x] = weave(x, y, 64) * 0.55 + slub[y * N + x] * 0.45
  put(2, i => S(0.36 + W[i] * 0.27, W[i], 0.5, 0))
  const nap = mixN(N, [[5, 4, 3], [11, 7, 2], [40, 40, 1]], 61)
  put(3, i => S(0.36 + nap[i] * 0.28, 0.5 + fine[i] * 0.08, 0.5, 0))
  put(4, (i, x, y) => { const c = 64, u = (x % c) / c - 0.5, v = (y % c) / c - 0.5, h = Math.hypot(u, v) < 0.24 ? 0 : 1, l = Math.min(Math.abs(u), Math.abs(v), Math.abs(Math.abs(u) - Math.abs(v)) * 0.7); return S(h ? 0.55 - Math.min(0.2, l) * 0.5 + fine[i] * 0.06 : 0.1, h, 0.5, h ? 0 : 1) })
  const vein = mixN(N, [[3, 4, 4], [8, 7, 2], [19, 21, 1]], 71), vein2 = mixN(N, [[5, 3, 3], [13, 11, 1]], 77)
  put(5, i => { const v = Math.max(0, 1 - Math.abs(vein[i] - 0.5) * 26), w = Math.max(0, 1 - Math.abs(vein2[i] - 0.48) * 40); return S(0.44 + cloud[i] * 0.12, 0.5 + fine[i] * 0.05, 0.45, Math.min(1, v * 0.8 + w * 0.4) * (0.35 + cloud[i])) })
  const peb = mixN(N, [[60, 60, 2], [90, 90, 1]], 83)
  put(6, i => S(0.38 + cloud[i] * 0.16 + peb[i] * 0.08, 0.4 + Math.abs(peb[i] - 0.5) * 1.1, 0.36 + cloud[i] * 0.2, 0))
  const loops = mixN(N, [[70, 70, 3], [34, 34, 1]], 91)
  put(7, i => S(0.24 + loops[i] * 0.5, loops[i], 0.6, 0))
  put(8, i => S(0.36 + cloud[i] * 0.2 + fine[i] * 0.06, 0.5 + cloud[i] * 0.2, 0.3 + cloud[i] * 0.5, Math.max(0, cloud[i] - 0.62) * 2))
  const cloth = (l: number, m: Float32Array | ((x: number, y: number) => number)) => put(l, (i, x, y) => S(0.34 + W[i] * 0.32, W[i], 0.5, (typeof m === 'function' ? m(x, y) : m[i]) * (0.82 + W[i] * 0.18)))
  cloth(9, x => { const u = (x / N * 4) % 1; return (u > 0.2 && u < 0.52) || (u > 0.62 && u < 0.67) || (u > 0.05 && u < 0.1) ? 1 : 0 })
  cloth(10, (x, y) => { const a = (x / N * 8) % 1 < 0.5 ? 1 : 0, b = (y / N * 8) % 1 < 0.5 ? 1 : 0; return (a + b) / 2 })
  cloth(11, printMask((g, n) => { for (const [x, y, r] of [[0.25, 0.25, 0.115], [0.75, 0.75, 0.115], [0.75, 0.25, 0.07], [0.25, 0.75, 0.07]]) { petalFlower(g, x * n, y * n, r * n, r > 0.1 ? 8 : 6, x); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x * n, y * n, r * n * 0.2, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; leafShape(g, (x + Math.cos(a) * r * 1.15) * n, (y + Math.sin(a) * r * 1.15) * n, r * n * 0.8, a) } } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc((i + 0.5) / 8 * n, (j + (i % 2) * 0.5) / 8 * n, n * 0.005, 0, 7); g.fill() } }))
  cloth(12, printMask((g, n) => { g.lineWidth = n * 0.009; for (const k of [0.25, 0.75]) { g.beginPath(); for (let i = 0; i <= 40; i++) { const y = i / 40; g.lineTo((k + Math.sin(y * 6.283 + k * 6) * 0.1) * n, y * n) } g.stroke(); for (let i = 0; i < 10; i++) { const y = (i + 0.5) / 10, x = k + Math.sin(y * 6.283 + k * 6) * 0.1, s = i % 2 ? 1 : -1; leafShape(g, x * n, y * n, n * 0.13, s > 0 ? -0.5 : Math.PI + 0.5, 0.36); if (i % 3 === 0) petalFlower(g, (x - s * 0.09) * n, (y + 0.02) * n, n * 0.05, 5, i) } } }))
  put(13, (i, _x, y) => { const l = tileNoiseRow(y); return S(0.4 + l * 0.16 + fine[i] * 0.03, l, 0.55, 0) })
  put(14, (i, x, y) => { const c = 64, u = (x % c) / c, v = (y % c) / c, o = (Math.floor(x / c) + Math.floor(y / c)) % 2, h = Math.sin((o ? u : v) * 3.1416) * (0.7 + 0.3 * Math.abs(Math.sin((o ? v : u) * 9.42))); return S(0.18 + h * 0.4 + fine[i] * 0.06, h, 0.5, 0) })
  put(15, (i, x, y) => { const u = x / N, v = y / N - 0.5, m = Math.max(0, 1 - Math.abs(v) * 40), s = Math.max(0, 1 - Math.abs(((u * 9 - Math.abs(v) * 7) % 1 + 1) % 1 - 0.5) * 14) * 0.6; return S(0.42 + cloud[i] * 0.16, 0.5 - m * 0.3 - s * 0.2, 0.42, Math.max(m, s) * 0.8) })
  // knit: columns of plump V stitches, with a cable every fourth rib
  put(16, (i, x, y) => { const c = 64, u = (x % c) / c - 0.5, a = Math.abs(u) * 2, q = ((y / 42.667 + a * 0.75) % 1 + 1) % 1, yarn = Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(a - 0.47) * 2, 4))); return S(0.2 + yarn * 0.34 + fine[i] * 0.08, yarn, 0.6, 0) })
  // brushed paint: long drags along the board, a few proud ridges where the brush lifted
  const drag = mixN(N, [[2, 90, 3], [3, 180, 2]], 131); put(17, i => S(0.5 + (drag[i] - 0.5) * 0.045, 0.5 + (drag[i] - 0.5) * 0.3, 0.42 + drag[i] * 0.16, Math.max(0, drag[i] - 0.6) * 0.25))
  // driftwood: fibres the water has stood proud, silver on top and brown between, and checks that open and close along the grain
  { const fib = mixN(N, [[3, 18, 3], [7, 60, 4], [12, 170, 3]], 211), broad = mixN(N, [[1, 7, 2], [3, 15, 1]], 223), warp = tileNoise(N, 3, 5, 229), gap = printMask((g, n) => { const q = rng(77); for (let i = 0; i < 17; i++) { const x = q() * n, y = q() * n, l = (0.3 + q() * 0.4) * n, m = 40, wd = 1.6 + q() * 2.6, k = q() * 6; g.beginPath(); for (let j = 0; j <= m * 2; j++) { const t = j <= m ? j / m : 2 - j / m, z = Math.sin(t * Math.PI) ** 0.7 * wd * (j <= m ? 0.5 : -0.5); g.lineTo(x + l * t, y + Math.sin(t * 4 + k) * 5 + z) } g.fill() } })
    put(18, (i, x, y) => { const w = y + (warp[i] - 0.5) * 34 + N, w0 = Math.floor(w), wf = w - w0, j = (w0 % N) * N + x, h = fib[j] + (fib[((w0 + 1) % N) * N + x] - fib[j]) * wf, ridge = Math.max(0, h - 0.42) * 2.1, low = Math.max(0, 0.5 - h) * 2.4, G0 = gap[i], k = Math.min(1, Math.max(0, (broad[i] - 0.47) * 4.5)), fl = 0.1 + 0.9 * k; return S(0.41 + ridge * 0.13 * fl + (broad[j] - 0.5) * 0.16 - low * 0.07 * fl - G0 * 0.2, 0.5 + (ridge * 0.36 - low * 0.18) * fl - G0 * 0.42, 0.55, Math.min(1, low * 0.24 * fl + Math.max(0, broad[j] - 0.55) * 0.9 + G0 * 0.95)) }) }
  arr = new THREE.DataArrayTexture(D, N, N, 19); arr.wrapS = arr.wrapT = THREE.RepeatWrapping; arr.magFilter = THREE.LinearFilter; arr.minFilter = THREE.LinearMipmapLinearFilter
  arr.generateMipmaps = true; arr.anisotropy = 8; arr.needsUpdate = true; pictureOnly(arr)
  return arr
}
const rowR = rng(5), rows = Array.from({ length: 128 }, () => rowR()); const tileNoiseRow = (y: number) => rows[Math.floor(y / 4) % 128]
export function toTex(c: HTMLCanvasElement, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t
}
/**
 * A picture the page does not keep: once it is on the card its canvas is let go. Should it be wanted again (the card was reset, or `dispose` took it
 * off), three asks for the image and it is painted afresh, so `paint` has to give the same picture every time.
 */
export function lean(paint: () => HTMLCanvasElement, srgb = true, repeat = true) {
  let c: HTMLCanvasElement | ImageBitmap | null = null; const t = toTex(null as unknown as HTMLCanvasElement, srgb, repeat)
  Object.defineProperty(t.source, 'data', { get: () => c ??= paint(), set: v => { c = v } }); t.onUpdate = () => { if (c) if ('close' in c) c.close(); else c.width = c.height = 0; c = null; t.userData.up = true }; t.addEventListener('dispose', () => { t.userData.up = false }); return t
}
