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
export function bedspot(m: THREE.Object3D, dims: readonly [number, number, number], y: number, side: number, size: number): Bedspot {
  const keep = m.parent, at = m.position.clone(), rot = m.rotation.clone(), hold = new THREE.Group(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); hold.add(m); hold.updateMatrixWorld(true); const [w, , l] = dims, x = w > 1.15 ? side * w * 0.19 : 0
  const T = trianglesIn(m, new THREE.Box3(new THREE.Vector3(x - 0.3, y - 0.3, -l / 2 + 0.2), new THREE.Vector3(x + 0.3, y + 0.5, l / 2 - 0.2))); hold.remove(m); m.position.copy(at); m.rotation.copy(rot); keep?.add(m)
  const mean = (z0: number, z1: number, r: number) => { const h: number[] = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const q = outmost(T, 1, x + (i - 2) * r / 2, z0 + (z1 - z0) * j / 4, y + 0.42); if (q > -9) h.push(q) } h.sort((a, b) => a - b); return h.length ? h[Math.floor(h.length * 0.65)] : y }
  const hz = -l / 2 + 0.5, pillow = mean(hz - 0.1, hz + 0.12, 0.14), top = mean(hz + 0.45, hz + 0.85, 0.14), H = 0.7 * size, hy = Math.max(pillow, top) + 0.2 * size, by = top + 0.15 * size, a = Math.min(0.5, Math.max(0, Math.atan2(hy - by, H - 0.27 * size))), tilt = Math.PI / 2 - a
  return { x, y: hy - H * Math.cos(tilt), z: hz + H * Math.sin(tilt), tilt, hipZ: hz + (H - 0.27 * size) * Math.sin(tilt), top, head: [x, hy, hz] }
}
