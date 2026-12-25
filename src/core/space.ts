import * as THREE from 'three'
import type { Collider, Space, SpaceId } from './types.ts'
export function createSpace(id: SpaceId, ground: (x: number, z: number) => number, water: (x: number, z: number) => number, ok: (x: number, z: number) => boolean): Space {
  const platforms = new Set<(x: number, z: number) => number>(), last = new THREE.Vector3()
  return {
    id, scene: new THREE.Scene(), colliders: new Set<Collider>(), platforms, waterAt: water,
    groundAt(x, z, y = Infinity) { let h = ground(x, z); for (const p of platforms) { const v = p(x, z); if (v > h && v <= y + 0.6) h = v } return h },
    clamp(p) { if (ok(p.x, p.z)) last.copy(p); else { p.x = last.x; p.z = last.z } },
  }
}
/** Push a circle of radius r out of every collider. Mutates p. */
export function resolve(p: THREE.Vector3, r: number, cs: Iterable<Collider>) {
  for (const c of cs) {
    if (p.y > (c.y1 ?? Infinity) || p.y + 0.8 < (c.y0 ?? -Infinity)) continue
    if (c.kind === 'circle') { const dx = p.x - c.x, dz = p.z - c.z, R = r + c.r, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-4; p.x = c.x + dx / d * R; p.z = c.z + dz / d * R } }
    else {
      const a = c.yaw ?? 0, cs = Math.cos(a), sn = Math.sin(a), dx = p.x - c.x, dz = p.z - c.z
      let lx = dx * cs - dz * sn, lz = dx * sn + dz * cs
      const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz)), ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez
      if (d2 >= r * r) continue
      if (d2 > 1e-8) { const d = Math.sqrt(d2); lx = qx + ex / d * r; lz = qz + ez / d * r }
      else if (c.hx - Math.abs(lx) < c.hz - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r)
      p.x = c.x + lx * cs + lz * sn; p.z = c.z - lx * sn + lz * cs
    }
  }
}
