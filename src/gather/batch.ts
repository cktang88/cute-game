/** Instanced drawing of whatever is near the player. begin(), add() many, end(). One draw call per distinct geometry. */
import * as THREE from 'three'
import type { Part } from './models.ts'
interface Bin { mesh: THREE.InstancedMesh; n: number; cap: number; part: Part }
export class Batch {
  private bins = new Map<THREE.BufferGeometry, Bin>(); group = new THREE.Group()
  constructor(private wind: boolean, private shadows = true) {}
  begin() { for (const b of this.bins.values()) b.n = 0 }
  add(parts: Part[], m: THREE.Matrix4) {
    for (const p of parts) {
      let b = this.bins.get(p.geo); if (!b || b.n >= b.cap) b = this.grow(p, b); b.mesh.setMatrixAt(b.n++, m)
    }
  }
  private grow(p: Part, old?: Bin) {
    const cap = old ? old.cap * 2 : 12, mesh = new THREE.InstancedMesh(p.geo, this.wind && p.wind ? p.wind : p.mat, cap); mesh.frustumCulled = false; mesh.castShadow = this.shadows; mesh.receiveShadow = true
    if (old) { (mesh.instanceMatrix.array as Float32Array).set(old.mesh.instanceMatrix.array as Float32Array); this.group.remove(old.mesh); old.mesh.dispose() }
    const b = { mesh, n: old?.n ?? 0, cap, part: p }; this.bins.set(p.geo, b); this.group.add(mesh); return b
  }
  end() { for (const b of this.bins.values()) { b.mesh.count = b.n; b.mesh.visible = b.n > 0; b.mesh.instanceMatrix.needsUpdate = b.n > 0 } }
}
