/** Dust sheets: cloth let fall over whatever stands under it, and pulled away with one good tug. */
import * as THREE from 'three'
import { Build, type Surf } from './geo.ts'
import { noise } from '../world/layout.ts'
/** x, z, half sizes and height of a thing under the sheet. */
export type Lump = [number, number, number, number, number]
const LINEN: Surf = { c: '#e2d8c4', c2: '#d3c7af', r: 1, l: 'plain' }
export interface Sheet { g: THREE.Group; t: number; pull(t: number, x: number, z: number): void }
export function sheet(L: Lump[], seed: number, spare = 0.26, floor = 0.012, cell = 0.036): Sheet {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z, a, b] of L) { x0 = Math.min(x0, x - a); x1 = Math.max(x1, x + a); z0 = Math.min(z0, z - b); z1 = Math.max(z1, z + b) } x0 -= spare; x1 += spare; z0 -= spare; z1 += spare
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), W = nx + 1, H = nz + 1, lo = new Float32Array(W * H).fill(floor), y = new Float32Array(W * H), X = (i: number) => x0 + (x1 - x0) * i / nx, Z = (j: number) => z0 + (z1 - z0) * j / nz
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; for (const [x, z, a, b, h] of L) { const d = Math.hypot(Math.max(0, Math.abs(X(i) - x) - a), Math.max(0, Math.abs(Z(j) - z) - b)); if (d < 0.001) lo[k] = Math.max(lo[k], h) ; else lo[k] = Math.max(lo[k], floor) } y[k] = lo[k] + 0.4 }
  // the cloth sinks, spreads its load, and stops where something holds it up
  for (let n = 0; n < 330; n++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!i || !j || i === nx || j === nz) { y[k] = lo[k]; continue } y[k] = Math.max(lo[k], (y[k - 1] + y[k + 1] + y[k - W] + y[k + W]) / 4 - cell * cell * 3.0) }
  const q = new Float32Array(W * H * 3); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, gx = i && i < nx ? (y[k + 1] - y[k - 1]) / (2 * cell) : 0, gz = j && j < nz ? (y[k + W] - y[k - W]) / (2 * cell) : 0, s = Math.min(1, Math.hypot(gx, gz) / 2), x = X(i), z = Z(j), along = Math.abs(gx) > Math.abs(gz) ? z : x, f = (Math.sin(along * 17 + noise(x * 1.7 + seed, z * 1.7) * 9) * 0.03 + Math.sin(along * 34 + seed + noise(x * 3, z * 3 + seed) * 6) * 0.011) * s, l = Math.hypot(gx, gz) || 1, cr = (noise(x * 9 + seed, z * 9) - 0.5) * 0.02 + (noise(x * 3.1 + seed, z * 3.1) - 0.5) * 0.03
    const hx = Math.max(0, 1 - Math.min(X(i) - x0, x1 - X(i)) / 0.3), hz = Math.max(0, 1 - Math.min(Z(j) - z0, z1 - Z(j)) / 0.3), wv = (a: number) => (noise(a * 2.6 + seed, seed) - 0.35) * 0.26 + Math.sin(a * 9 + seed) * 0.025; q[k * 3] = x + gx / l * f - Math.sign(X(i) - (x0 + x1) / 2) * hx * wv(z); q[k * 3 + 1] = Math.max(floor, y[k] + cr * (1 - s * 0.5)) + 0.004; q[k * 3 + 2] = z + gz / l * f - Math.sign(Z(j) - (z0 + z1) / 2) * hz * wv(x + 7) }
  const id: number[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i; id.push(a, a + W, a + 1, a + 1, a + W, a + W + 1) }
  const g0 = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(q, 3)); g0.setIndex(id); g0.computeVertexNormals(); const uv = new Float32Array(W * H * 2); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { uv[(j * W + i) * 2] = X(i); uv[(j * W + i) * 2 + 1] = Z(j) }
  const b = new Build(); b.mat2(LINEN).raw(q, g0.attributes.normal.array, uv, id); const g = b.done(), m = g.children[0] as THREE.Mesh, P = m.geometry.attributes.position as THREE.BufferAttribute, rest = Float32Array.from(P.array), far = Math.hypot(x1 - x0, z1 - z0); m.frustumCulled = false
  return { g, t: 0, pull(t, tx, tz) {   // t 0..1: the near hem goes first, the rest comes after it, over the top and into a heap
    const dx = tx - (x0 + x1) / 2, dz = tz - (z0 + z1) / 2, dl = Math.hypot(dx, dz) || 1, A = P.array as Float32Array
    for (let i = 0; i < A.length; i += 3) { const x = rest[i], z = rest[i + 2], d = Math.hypot(tx - x, tz - z) / far, e = Math.max(0, Math.min(1, t * 2.1 - d * 1.05)), s = e * e * (3 - 2 * e), n = noise(x * 5 + seed, z * 5), hx = tx + (n - 0.5) * 0.5, hz = tz + (noise(z * 5, x * 5 + seed) - 0.5) * 0.5; A[i] = x + (hx - x) * s + dx / dl * 0; A[i + 1] = rest[i + 1] * (1 - s) + (0.02 + n * 0.16 * (1 - Math.max(0, t - 0.8) * 4)) * s + Math.sin(s * Math.PI) * (0.35 + n * 0.25); A[i + 2] = z + (hz - z) * s }
    P.needsUpdate = true; m.geometry.computeVertexNormals() } }
}
