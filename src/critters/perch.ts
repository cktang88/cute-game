/** Where a round body fits on a piece of furniture: on top of the cushion as it really is, clear of the back and of what lies against it. */
import * as THREE from 'three'
export interface Perch { x: number; y: number; z: number; yaw: number }
type Tri = Float32Array
const known = new Map<string, Perch>()
/** All triangles of `m` that come near the box, in the space of `m`'s parent. */
export function trianglesIn(m: THREE.Object3D, box: THREE.Box3): Tri[] {
  const out: Tri[] = [], a = new THREE.Vector3(), M = new THREE.Matrix4(), base = new THREE.Matrix4(); m.updateWorldMatrix(true, true); if (m.parent) base.copy(m.parent.matrixWorld).invert()
  m.traverse(o => { const q = o as THREE.Mesh; if (!q.isMesh || (q as any).isInstancedMesh) return; M.multiplyMatrices(base, q.matrixWorld); const p = q.geometry.attributes.position, ix = q.geometry.index, n = q.geometry.userData.lodFull ?? ix?.count ?? p.count
    for (let i = 0; i < n; i += 3) { const t = new Float32Array(9); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let k = 0; k < 3; k++) { a.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M); t[k * 3] = a.x; t[k * 3 + 1] = a.y; t[k * 3 + 2] = a.z; x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z) }
      if (x1 > box.min.x && x0 < box.max.x && y1 > box.min.y && y0 < box.max.y && z1 > box.min.z && z0 < box.max.z) out.push(t) } }); return out
}
/** The outermost point along axis `w` (0 x, 1 y, 2 z) over the place (p, q) on the other two, not beyond `cap`. */
export function outmost(T: Tri[], w: 1 | 2, p: number, q: number, cap: number): number {
  const u = 0, v = w === 1 ? 2 : 1; let best = -Infinity
  for (const t of T) { const ax = t[u], ay = t[v], bx = t[3 + u], by = t[3 + v], cx = t[6 + u], cy = t[6 + v], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-10) continue; const i = ((by - cy) * (p - cx) + (cx - bx) * (q - cy)) / d, j = ((cy - ay) * (p - cx) + (ax - cx) * (q - cy)) / d; if (i < 0 || j < 0 || i + j > 1) continue; const h = i * t[w] + j * t[3 + w] + (1 - i - j) * t[6 + w]; if (h > best && h <= cap) best = h }
  return best
}
/** A bushy tail laid round the hip needs room behind. */
export const tailRoom = (species: string) => /redpanda|fox|squirrel|cat/.test(species) ? 0.07 : 0
/** `m`: the model, standing at its own origin; `s`: the seat as drawn up by whoever built it; `size`: of the one who sits. */
export function perch(id: string, m: THREE.Object3D, s: { x: number; y: number; z: number; yaw?: number }, size: number, tail = 0): Perch {
  const key = [id, s.x, s.z, size.toFixed(2), tail].join(); const was = known.get(key); if (was) return was
  const yaw = s.yaw ?? 0, turn = new THREE.Group(), keep = m.parent, at = m.position.clone(), rot = m.rotation.clone(); m.position.set(-s.x, 0, -s.z); m.rotation.set(0, 0, 0); turn.rotation.y = -yaw; const hold = new THREE.Group(); hold.add(turn); turn.add(m); hold.updateMatrixWorld(true)
  // seen from the seat: forward is +z, whichever way it faces
  const R = (0.265 + tail) * size, W = 0.16 * size, T = trianglesIn(turn, new THREE.Box3(new THREE.Vector3(-0.5, s.y - 0.2, -0.7), new THREE.Vector3(0.5, s.y + 0.75 * size, 0.7))); turn.remove(m); m.position.copy(at); m.rotation.copy(rot); keep?.add(m)
  const cap = s.y + 0.09, top = (z: number) => { const h: number[] = []; for (const dx of [-0.8, -0.35, 0, 0.35, 0.8]) for (const dz of [-0.09, 0, 0.09]) { const q = outmost(T, 1, dx * W, z + dz * size, cap); if (q > s.y - 0.12) h.push(q) } h.sort((a, b) => a - b); return h.length ? h[Math.floor(h.length * 0.55)] : s.y }
  let edge = 0; for (let z = 0; z < 0.6; z += 0.03) if ([-0.7, 0, 0.7].some(k => outmost(T, 1, k * W, z, cap) > s.y - 0.1)) edge = z
  let z = 0, y = top(0); for (let k = 0; k < 2; k++) { let back = -Infinity; for (const h of [0.13, 0.22, 0.31, 0.4, 0.5]) for (const x of [-1.1, -0.55, 0, 0.55, 1.1]) { const q = outmost(T, 2, x * W, y + h * size, edge - 0.02), round = R * Math.sqrt(1 - Math.min(0.9, (x * W / (R * 1.05)) ** 2)); if (q > -0.65) back = Math.max(back, q + round) } z = Math.max(Math.min(0, edge - 0.1), Math.min(Math.max(back, -0.12), edge - 0.02)); y = top(z) }
  const c = Math.cos(yaw), n = Math.sin(yaw), out = { x: s.x + n * z, y, z: s.z + c * z, yaw }; known.set(key, out); return out
}

export interface Bedspot { /** the feet of whoever lies there, before the bed is turned and moved */ x: number; y: number; z: number; tilt: number; /** where they sit up */ hipZ: number; top: number; head: [number, number, number] }
/** Head on the pillow, the rest along the mattress; the head of a bed is at -z. `side`: which of two pillows. */
export function bedspot(m: THREE.Object3D, dims: readonly [number, number, number], y: number, side: number, size: number, spin = 0): Bedspot {
  const keep = m.parent, at = m.position.clone(), rot = m.rotation.clone(), hold = new THREE.Group(); m.position.set(0, 0, 0); m.rotation.set(0, -spin, 0); hold.add(m); hold.updateMatrixWorld(true); const [w, , l] = dims, x = side * Math.max(0, Math.min(w * 0.19, w / 2 - 0.58 * size)) /* never so near the edge that the blanket ends on them */
  const T = trianglesIn(m, new THREE.Box3(new THREE.Vector3(x - 0.3, y - 0.3, -l / 2 + 0.2), new THREE.Vector3(x + 0.3, y + 0.5, l / 2 - 0.2))); hold.remove(m); m.position.copy(at); m.rotation.copy(rot); keep?.add(m)
  const mean = (z0: number, z1: number, r: number) => { const h: number[] = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const q = outmost(T, 1, x + (i - 2) * r / 2, z0 + (z1 - z0) * j / 4, y + 0.42); if (q > -9) h.push(q) } h.sort((a, b) => a - b); return h.length ? h[Math.floor(h.length * 0.65)] : y }
  const hz = -l / 2 + 0.5, pillow = mean(hz - 0.1, hz + 0.12, 0.14), top = mean(hz + 0.45, hz + 0.85, 0.14), H = 0.7 * size, hy = Math.max(pillow, top) + 0.2 * size, by = top + 0.15 * size, a = Math.min(0.5, Math.max(0, Math.atan2(hy - by, H - 0.27 * size))), tilt = Math.PI / 2 - a
  return { x, y: hy - H * Math.cos(tilt), z: hz + H * Math.sin(tilt), tilt, hipZ: hz + (H - 0.27 * size) * Math.sin(tilt), top, head: [x, hy, hz] }
}

export interface Blanket { p: Float32Array; n: Float32Array; u: Float32Array; i: number[]; /** `up` 0 folded back over the foot of the bed .. 1 drawn up to the chin; `breath` a little either way of 0. Moves the points of `g`, made from the arrays above in their order. */ lay(g: THREE.BufferGeometry, up: number, breath: number): void }
/** A blanket as wide as the mattress: it lies on the bed as the bed is, flat along its edges, and rises over whoever is under it. In the space of the bed standing at its own origin. */
export function blanket(m: THREE.Object3D, dims: readonly [number, number, number], q: Bedspot, size: number, spin = 0): Blanket {
  const [w, , l] = dims, hi = spin ? 0.62 : 0.3 /* over the cushions at the foot of a daybed */, keep = m.parent, at = m.position.clone(), rot = m.rotation.clone(), hold = new THREE.Group(); m.position.set(0, 0, 0); m.rotation.set(0, -spin, 0); hold.add(m); hold.updateMatrixWorld(true)
  const chin = q.head[2] + 0.46 * size /* the paws lie on top of the hem */, foot = l / 2 - 0.12, T = trianglesIn(m, new THREE.Box3(new THREE.Vector3(-w / 2, q.top - 0.3, chin - 0.1), new THREE.Vector3(w / 2, q.top + hi + 0.1, l / 2))); hold.remove(m); m.position.copy(at); m.rotation.copy(rot); keep?.add(m)
  // the bed itself, felt out on a grid; a cloth bridges small dips and never sinks into a cushion
  const GX = 25, GZ = 29, raw: number[] = [], edge = Math.min(w / 2 - 0.05, 1.05), half = Math.max(edge, 0.56 * size) /* over the side of a narrow one */; for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const h = outmost(T, 1, -half + 2 * half * i / (GX - 1), chin - 0.05 + (foot - chin + 0.05) * j / (GZ - 1), q.top + hi); raw.push(h > q.top - 0.16 ? h : q.top - 0.04) }
  let bed = raw; for (let r = 0; r < 2; r++) { const was = bed; bed = was.map((h, k) => { const i = k % GX, j = (k - i) / GX; let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < GX && j + b >= 0 && j + b < GZ) { s += was[k + a + b * GX]; n++ } return Math.max(raw[k], s / n) }) }
  const under = (x: number, z: number) => { const u = Math.max(0, Math.min(GX - 1.001, (x + half) / (2 * half) * (GX - 1))), v = Math.max(0, Math.min(GZ - 1.001, (z - chin + 0.05) / (foot - chin + 0.05) * (GZ - 1))), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = i + j * GX; return (bed[k] * (1 - a) + bed[k + 1] * a) * (1 - b) + (bed[k + GX] * (1 - a) + bed[k + GX + 1] * a) * b }
  const NX = 49, NZ = 45, N = NX * NZ, p = new Float32Array(N * 3), n = new Float32Array(N * 3), u = new Float32Array(N * 2), ix: number[] = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = i + j * NX; p[k * 3] = -half + 2 * half * i / (NX - 1); n[k * 3 + 1] = 1; u[k * 2] = p[k * 3]; u[k * 2 + 1] = (foot - chin) * j / (NZ - 1); if (i < NX - 1 && j < NZ - 1) ix.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1) }
  const S = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
  const height = (x: number, z: number, breath: number) => { // tummy first, then down to the toes; the cloth hangs in a wide soft slope
    const d = (z - chin) / size, a = Math.abs(x - q.x) / size, tall = 0.5 * (1 - 0.3 * S(0.08, 0.4, d)) * (1 - S(0.3, 0.79, d)) + breath * 0.012, wide = 0.54 - 0.14 * S(0.3, 0.8, d), fold = 0.007 * Math.sin(x * 23 + z * 9) * S(0.1, 0.3, a) * (1 - S(0.5, 0.8, a))
    return Math.max(0, tall) * size * (1 - S(0.2, wide, a)) + fold }
  const lay = (g: THREE.BufferGeometry, up: number, breath: number) => { const P = g.attributes.position as THREE.BufferAttribute, near = foot - 0.3 + (chin - foot + 0.3) * up
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = i + j * NX, v = j / (NZ - 1), x = p[k * 3], z = near + (foot - near) * v, hem = 0.022 * (Math.min(1, j / 1.5) * Math.min(1, (NZ - 1 - j) / 1.5) * Math.min(1, i / 1.5) * Math.min(1, (NX - 1 - i) / 1.5)); P.setXYZ(k, x, Math.max(under(x, z), q.top - 0.1) + 0.004 + hem + height(x, z, breath) - Math.max(0, Math.abs(x) - edge) * 1.6, z) }
    P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere() }
  return { p, n, u, i: ix, lay }
}
