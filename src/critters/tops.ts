import type * as THREE from 'three'

/**
 * The upper surface of a model, for feet: rocks are lopsided and logs lie crooked, so a flat lid over them is a floor of air.
 *   const top = topOf(geometry)                         once for each model; reads its triangles into a small height map
 *   collider.top = top.at(x, y, z, scale, yaw, lean, seed)    once for each thing standing in the world, in the same numbers as flora's Bag (and drawn as material.ts draws it)
 * A collider without one is taken to have a level top at y1.
 */
export interface Top { at(x: number, y: number, z: number, scale: number, yaw: number, lean?: number, seed?: number): (wx: number, wz: number) => number }
const N = 28
export function topOf(g: THREE.BufferGeometry): Top {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, map = new Float32Array(N * N).fill(-Infinity); let R = 0.01
  for (let i = 0; i < p.count; i++) R = Math.max(R, Math.abs(p.getX(i)), Math.abs(p.getZ(i)))
  const d = 2 * R / (N - 1), X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0]
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { const v = ix ? ix.getX(i + k) : i + k; X[k] = (p.getX(v) + R) / d; Y[k] = p.getY(v); Z[k] = (p.getZ(v) + R) / d }
    const D = (Z[1] - Z[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Z[0] - Z[2]); if (Math.abs(D) < 1e-9) continue
    for (let c = Math.max(0, Math.ceil(Math.min(X[0], X[1], X[2]))), c1 = Math.min(N - 1, Math.max(X[0], X[1], X[2])); c <= c1; c++) for (let r = Math.max(0, Math.ceil(Math.min(Z[0], Z[1], Z[2]))), r1 = Math.min(N - 1, Math.max(Z[0], Z[1], Z[2])); r <= r1; r++) {
      const a = ((Z[1] - Z[2]) * (c - X[2]) + (X[2] - X[1]) * (r - Z[2])) / D, b = ((Z[2] - Z[0]) * (c - X[2]) + (X[0] - X[2]) * (r - Z[2])) / D, e = 1 - a - b; if (a < -0.001 || b < -0.001 || e < -0.001) continue
      const y = a * Y[0] + b * Y[1] + e * Y[2]; if (y > map[r * N + c]) map[r * N + c] = y
    }
  }
  const read = (x: number, z: number) => { // between four samples; past the edge there is nothing to stand on
    const u = (x + R) / d, v = (z + R) / d, c = Math.floor(u), r = Math.floor(v); if (c < 0 || r < 0 || c >= N - 1 || r >= N - 1) return -Infinity
    let s = 0, w = 0; for (let k = 0; k < 4; k++) { const cc = c + (k & 1), rr = r + (k >> 1), h = map[rr * N + cc], q = (k & 1 ? u - c : 1 - u + c) * (k >> 1 ? v - r : 1 - v + r); if (h > -1e9) { s += h * q; w += q } } return w > 0.35 ? s / w : -Infinity
  }
  return { at(x, y, z, scale, yaw, lean = 0, seed = NaN) {
    const c = Math.cos(yaw), s = Math.sin(yaw), f = seed * 5.31, wide = Number.isNaN(seed) ? 1 : 0.86 + 0.28 * (f - Math.floor(f)), k = lean > 500 ? lean - 1000 : 0, gx = lean > 500 ? Math.floor(k / 256) / 127.5 - 1 : 0, gz = lean > 500 ? (k - Math.floor(k / 256) * 256) / 127.5 - 1 : 0
    return (wx, wz) => { const X = (wx - x) / scale / wide, Z = (wz - z) / scale / wide; return y + scale * read(X * c - Z * s, X * s + Z * c) + gx * (wx - x) + gz * (wz - z) }
  } }
}
