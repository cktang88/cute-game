/** Dust sheets: cloth pulled taut over whatever stands under it and hanging from there in folds, until somebody takes it away with one good tug. */
import * as THREE from 'three'
import { Build, CLOTHS, type Surf } from './geo.ts'
import { noise } from '../world/layout.ts'
/** x, z, half sizes and height of a thing under the sheet. */
export type Lump = [number, number, number, number, number]
const LINEN: Surf = { ...CLOTHS.chalk, c: '#efe0c2', c2: '#e2cfab' }
export interface Sheet { g: THREE.Group; /** every cloth in it */ m: THREE.Mesh[]; t: number; pull(t: number, x: number, z: number): void }
type P2 = [number, number]
const hull = (p: P2[]) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (q: P2[]) => { const h: P2[] = []; for (const c of q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c) } h.pop(); return h }; return [...half(p), ...half([...p].reverse())] }
/** Several cloths that come off together. */
export function sheets(P: Lump[][], seed: number, hem?: number): Sheet { const S = P.map((l, i) => sheet(l, seed + i * 13, hem)), g = new THREE.Group(); for (const s of S) g.add(s.g); return { g, m: S.flatMap(s => s.m), t: 0, pull(t, x, z) { S.forEach((s, i) => s.pull(Math.max(0, Math.min(1, t * (1 + 0.12 * (S.length - 1)) - i * 0.12)), x, z)) } } }
/** `hem`: how high above the floor the cloth ends. */
export function sheet(L: Lump[], seed: number, hem = 0.035): Sheet {
  // the outline, with every corner a little rounded
  const R = 0.035, pts: P2[] = []; for (const [x, z, a, b] of L) for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i < 3; i++) { const an = i * Math.PI / 4; pts.push([x + s * (a + R * Math.cos(an)), z + t * (b + R * Math.sin(an))]) }
  const H = hull(pts), M = H.length, len = [0]; for (let i = 0; i < M; i++) len.push(len[i] + Math.hypot(H[(i + 1) % M][0] - H[i][0], H[(i + 1) % M][1] - H[i][1])); const per = len[M], N = Math.round(per / 0.022), mx = H.reduce((s, p) => s + p[0], 0) / M, mz = H.reduce((s, p) => s + p[1], 0) / M
  const rim: P2[] = [], nor: P2[] = []; { let k = 0; for (let i = 0; i < N; i++) { const s = i / N * per; while (len[k + 1] < s) k++; const a = H[k], b = H[(k + 1) % M], t = (s - len[k]) / Math.max(1e-6, len[k + 1] - len[k]); rim.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) } for (let i = 0; i < N; i++) { let nx = 0, nz = 0; for (let j = -5; j <= 5; j++) { const a = rim[(i + j - 1 + N) % N], b = rim[(i + j + 1 + N) % N]; nx += b[1] - a[1]; nz -= b[0] - a[0] } const l = Math.hypot(nx, nz) || 1; nor.push([nx / l, nz / l]) } }
  // the top: a net laid over the things and left to sag between them. At the edge it hangs free, which pulls it down there
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of H) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) } const C = 0.03; x0 -= C * 2; z0 -= C * 2
  const W = Math.ceil((x1 - x0) / C) + 3, D = Math.ceil((z1 - z0) / C) + 3, lo = new Float32Array(W * D).fill(-1), y = new Float32Array(W * D), inside = new Uint8Array(W * D), top = Math.max(...L.map(l => l[4]))
  const within = (x: number, z: number) => { for (let i = 0; i < M; i++) { const a = H[i], b = H[(i + 1) % M]; if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-4) return false } return true }
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = j * W + i, X = x0 + i * C, Z = z0 + j * C; inside[k] = within(X, Z) ? 1 : 0; y[k] = top; for (const [x, z, a, b, h] of L) if (Math.abs(X - x) <= a + C / 2 && Math.abs(Z - z) <= b + C / 2) lo[k] = Math.max(lo[k], h) }
  for (let n = 0; n < 420; n++) for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!inside[k]) continue; let s = 0, c = 0; for (const o of [k - 1, k + 1, k - W, k + W]) if (inside[o]) { s += y[o]; c++ } y[k] = Math.max(lo[k], c ? s / c - C * C * (c < 4 ? 4.2 : 0.55) : y[k]) }
  for (let n = 0; n < 3; n++) for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!inside[k]) { let s = 0, c = 0; for (const o of [k - 1, k + 1, k - W, k + W, k - W - 1, k - W + 1, k + W - 1, k + W + 1]) if (inside[o]) { s += y[o]; c++ } if (c) { y[k] = s / c; inside[k] = 2 } } }
  const at = (x: number, z: number) => { const u = Math.max(0, Math.min(W - 1.01, (x - x0) / C)), v = Math.max(0, Math.min(D - 1.01, (z - z0) / C)), i = u | 0, j = v | 0, f = u - i, g = v - j, q = (a: number, b: number) => y[b * W + a]; return q(i, j) * (1 - f) * (1 - g) + q(i + 1, j) * f * (1 - g) + q(i, j + 1) * (1 - f) * g + q(i + 1, j + 1) * f * g }
  let rimH = rim.map(e => at(e[0], e[1])); for (let n = 0; n < 3; n++) rimH = rimH.map((_, i) => { let s = 0; for (let j = -5; j <= 5; j++) s += rimH[(i + j + N) % N]; return s / 11 })
  // rings: over the top, across the rim, and down
  const IN = 24, OUT = 20, K = IN + OUT, p = new Float32Array((K + 1) * N * 3), uv = new Float32Array((K + 1) * N * 2), id: number[] = [], bend = rim.map((_, i) => { const a = nor[(i - 9 + N) % N], b = nor[(i + 9) % N]; return Math.min(1, Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))) })
  for (let r = 0; r <= K; r++) for (let i = 0; i < N; i++) { const o = r * N + i, s = i / N * per, e = rim[i], n = nor[i]; let X: number, Y: number, Z: number
    if (r <= IN) { const f = 1 - Math.pow(1 - r / IN, 1.35); X = mx + (e[0] - mx) * f; Z = mz + (e[1] - mz) * f; const fold = (q: number) => Math.exp(-Math.pow((((q % 0.46) + 0.46) % 0.46 - 0.23) / 0.012, 2)); const q4 = Math.pow(f, 10); Y = at(X, Z) * (1 - q4) + rimH[i] * q4 + 0.007 + (fold(X) + fold(Z + 0.1)) * 0.005 + (noise(X * 6 + seed, Z * 6) - 0.5) * 0.012 * (1 - Math.pow(f, 6)) }
    else { const rimY = rimH[i] + 0.007, drop = Math.max(0.05, rimY - hem - noise(s * 1.7 + seed, 3) * 0.05), d = Math.pow((r - IN) / OUT, 1.25), k = Math.pow(d, 0.62), w1 = Math.sin(s * 15 + noise(s * 1.9, seed) * 11), w2 = Math.sin(s * 29 + noise(s * 3.1, seed + 9) * 8), sharp = Math.sign(w1) * Math.pow(Math.abs(w1), 1.35), fold = (sharp * 0.046 + w2 * 0.014) * k * Math.min(1, drop / 0.5), out = 0.012 + 0.055 * d + 0.04 * k + bend[i] * 0.1 * k * (0.6 + 0.4 * w2), tx = -n[1], tz = n[0], slip = w2 * 0.012 * k
      X = e[0] + n[0] * (out + fold) + tx * slip; Z = e[1] + n[1] * (out + fold) + tz * slip; Y = rimY - drop * d - 0.012 * (1 - Math.exp(-d * 20)); if (r === K) { X -= n[0] * 0.008; Z -= n[1] * 0.008; Y += 0.004 } }
    p[o * 3] = X; p[o * 3 + 1] = Y; p[o * 3 + 2] = Z; uv[o * 2] = s; uv[o * 2 + 1] = r <= IN ? Math.hypot(X - e[0], Z - e[1]) * -1 : (r - IN) / OUT * 0.9; if (r < K) { const j = (i + 1) % N, a = o, b = r * N + j, c = o + N, q = (r + 1) * N + j; id.push(a, b, c, b, q, c) } }
  const g0 = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)); g0.setIndex(id); g0.computeVertexNormals(); if (g0.attributes.normal.getY(0) < 0) { for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i + 1]; id[i + 1] = t } g0.setIndex(id); g0.computeVertexNormals() }
  const b = new Build(); b.mat2(LINEN).raw(p, g0.attributes.normal.array, uv, id); const g = b.done(), m = g.children[0] as THREE.Mesh, P = m.geometry.attributes.position as THREE.BufferAttribute, rest = Float32Array.from(P.array), far = Math.hypot(x1 - x0, z1 - z0) + 0.4; m.frustumCulled = false
  return { g, m: [m], t: 0, pull(t, tx, tz) {   // t 0..1: the near hem goes first, the rest comes after it, over the top and into a heap
    const A = P.array as Float32Array
    for (let i = 0; i < A.length; i += 3) { const x = rest[i], z = rest[i + 2], d = Math.hypot(tx - x, tz - z) / far, e = Math.max(0, Math.min(1, t * 2.1 - d * 1.05)), s = e * e * (3 - 2 * e), n = noise(x * 5 + seed, z * 5), hx = tx + (n - 0.5) * 0.5, hz = tz + (noise(z * 5, x * 5 + seed) - 0.5) * 0.5; A[i] = x + (hx - x) * s; A[i + 1] = rest[i + 1] * (1 - s) + (0.02 + n * 0.16 * (1 - Math.max(0, t - 0.8) * 4)) * s + Math.sin(s * Math.PI) * (0.35 + n * 0.25); A[i + 2] = z + (hz - z) * s }
    P.needsUpdate = true; m.geometry.computeVertexNormals() } }
}
