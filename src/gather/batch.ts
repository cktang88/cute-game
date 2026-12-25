/** Draws hundreds of different small things in one call per material, each culled on its own in every pass (shadow cascades too).
 *  begin(), add() many, end(). Instances are reused, so refreshing allocates nothing. */
import * as THREE from 'three'
import type { Part } from './models.ts'
interface Bin { mesh: THREE.BatchedMesh; ids: Map<THREE.BufferGeometry, number>; n: number; cap: number; v: number; i: number; vMax: number; iMax: number }
export class Batch {
  private bins = new Map<THREE.Material, Bin>(); group = new THREE.Group()
  constructor(private wind: boolean, private shadows = true, private reflect = false) {}
  begin() { for (const b of this.bins.values()) b.n = 0 }
  add(parts: Part[], m: THREE.Matrix4) {
    for (const p of parts) {
      const mat = this.wind && p.wind ? p.wind : p.mat; let b = this.bins.get(mat); if (!b) b = this.bin(mat); let id = b.ids.get(p.geo)
      if (id === undefined) {
        const v = p.geo.attributes.position.count, i = p.geo.index!.count; if (b.v + v > b.vMax || b.i + i > b.iMax) { b.vMax = Math.max(b.vMax * 2, b.v + v); b.iMax = Math.max(b.iMax * 2, b.i + i); b.mesh.setGeometrySize(b.vMax, b.iMax) }
        b.ids.set(p.geo, id = b.mesh.addGeometry(p.geo)); b.v += v; b.i += i
      }
      if (b.n === b.cap) { b.mesh.setInstanceCount(b.cap *= 2); for (let k = b.n; k < b.cap; k++) b.mesh.setVisibleAt(b.mesh.addInstance(id), false) }
      b.mesh.setGeometryIdAt(b.n, id); b.mesh.setMatrixAt(b.n, m); b.mesh.setVisibleAt(b.n, true); b.n++
    }
  }
  private bin(mat: THREE.Material) {
    const cap = 64, vMax = 24000, iMax = 80000, mesh = new THREE.BatchedMesh(cap, vMax, iMax, mat); mesh.sortObjects = false; mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false; mesh.castShadow = this.shadows; mesh.receiveShadow = true; if (!this.reflect) mesh.userData.noReflect = true
    const b: Bin = { mesh, ids: new Map(), n: 0, cap, v: 0, i: 0, vMax, iMax }, seed = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['aSurf', 4]] as const) seed.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * s), s)); seed.setIndex([0, 1, 2]); const id = mesh.addGeometry(seed); b.v = 3; b.i = 3
    for (let k = 0; k < cap; k++) mesh.setVisibleAt(mesh.addInstance(id), false); this.bins.set(mat, b); this.group.add(mesh); return b
  }
  end() { for (const b of this.bins.values()) { for (let k = b.n; k < b.cap; k++) if (b.mesh.getVisibleAt(k)) b.mesh.setVisibleAt(k, false); b.mesh.visible = b.n > 0 } }
}
