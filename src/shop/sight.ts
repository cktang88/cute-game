/** Can the lens see them? Gathers the few triangles round a conversation once, then tests sight lines against those. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import type { Many } from '../core/many.ts'

let tri = new Float32Array(9 * 4096), n = 0
const inv = new THREE.Matrix4(), own = new THREE.Matrix4(), c = new THREE.Vector3(), v = new THREE.Vector3(), ball = new THREE.Sphere(), SKIP = /^(terrain|backdrop|far trees|wild)/
/** Everything solid within R of a point; people and the ground are left out. */
export function survey(ctx: Ctx, at: THREE.Vector3, R: number, people: THREE.Object3D[]) {
  n = 0; const walk = (o: THREE.Object3D) => {
    if (!o.visible || SKIP.test(o.name) || people.includes(o)) return; const m = o as THREE.Mesh
    if (m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh && !(m.material as THREE.Material).transparent) {
      const bm = o as THREE.BatchedMesh
      const many = o as unknown as Many
      if (many.isMany) many.pieces.forEach((p, i) => { if (many.world[i].center.distanceTo(at) < many.world[i].radius + R) gather(m, at, R, m.matrixWorld, p.lv[0][0], p.lv[0][1]) }) // core/many.ts
      else if (!bm.isBatchedMesh) gather(m, at, R, m.matrixWorld)
      else for (let i = 0; i < bm.instanceCount; i++) try { if (!bm.getVisibleAt(i)) continue; own.multiplyMatrices(bm.matrixWorld, bm.getMatrixAt(i, own)); if (v.setFromMatrixPosition(own).distanceTo(at) < R + 1) { const q = bm.getGeometryRangeAt(bm.getGeometryIdAt(i)); if (q) gather(m, at, R, own, q.start, q.count) } } catch { /* a freed slot */ }
    }
    for (const k of o.children) walk(k)
  }; walk(ctx.space.scene)
}
function gather(m: THREE.Mesh, at: THREE.Vector3, R: number, M: THREE.Matrix4, from = -1, count = 0) {
  const g = m.geometry, p = g.attributes.position as THREE.BufferAttribute | undefined; if (!p || (p as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) return; const P = p.array, I = g.index?.array
  if (from < 0) { if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); if (ball.center.distanceTo(at) > ball.radius + R) return }
  c.copy(at).applyMatrix4(inv.copy(M).invert()); const r = R / M.getMaxScaleOnAxis(), ix = g.index, i0 = from < 0 ? g.drawRange.start : from, end = Math.min(ix?.count ?? p.count, i0 + (from < 0 ? g.drawRange.count : count))
  const x0 = c.x - r, x1 = c.x + r, y0 = c.y - r, y1 = c.y + r, z0 = c.z - r, z1 = c.z + r
  for (let i = i0; i + 2 < end; i += 3) {
    const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, d = (I ? I[i + 2] : i + 2) * 3, ax = P[a], bx = P[b], dx = P[d]; if (ax < x0 && bx < x0 && dx < x0 || ax > x1 && bx > x1 && dx > x1) continue
    const az = P[a + 2], bz = P[b + 2], dz = P[d + 2]; if (az < z0 && bz < z0 && dz < z0 || az > z1 && bz > z1 && dz > z1) continue; const ay = P[a + 1], by = P[b + 1], dy = P[d + 1]; if (ay < y0 && by < y0 && dy < y0 || ay > y1 && by > y1 && dy > y1) continue
    if (n * 9 + 9 > tri.length) { const t = new Float32Array(tri.length * 2); t.set(tri); tri = t }
    const o = n++ * 9; v.set(ax, ay, az).applyMatrix4(M).toArray(tri, o); v.set(bx, by, bz).applyMatrix4(M).toArray(tri, o + 3); v.set(dx, dy, dz).applyMatrix4(M).toArray(tri, o + 6)
  }
}
/** Whether anything gathered stands between the lens and u of the way to the point. */
export function barred(x: number, y: number, z: number, tx: number, ty: number, tz: number, u = 0.8) {
  const dx = (tx - x) * u, dy = (ty - y) * u, dz = (tz - z) * u
  for (let i = 0; i < n * 9; i += 9) {
    const ax = tri[i], ay = tri[i + 1], az = tri[i + 2], ex = tri[i + 3] - ax, ey = tri[i + 4] - ay, ez = tri[i + 5] - az, fx = tri[i + 6] - ax, fy = tri[i + 7] - ay, fz = tri[i + 8] - az
    const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-9 && det < 1e-9) continue
    const k = 1 / det, sx = x - ax, sy = y - ay, sz = z - az, q = (sx * px + sy * py + sz * pz) * k; if (q < 0 || q > 1) continue
    const rx = sy * ez - sz * ey, ry = sz * ex - sx * ez, rz = sx * ey - sy * ex, w = (dx * rx + dy * ry + dz * rz) * k; if (w < 0 || q + w > 1) continue
    const t = (fx * rx + fy * ry + fz * rz) * k; if (t > 0 && t < 1) return true
  }
  return false
}
export const surveyed = () => n
