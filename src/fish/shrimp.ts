import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from '../world/layout.ts'
/** One shrimp, 1 long, nose to +z: a bent, jointed, see-through body with black eyes, long feelers and a fan. */
export function shrimpGeo() {
  const parts: THREE.BufferGeometry[] = [], c = new THREE.Color(), put = (g: THREE.BufferGeometry, hex: string) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); c.set(hex); const a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(q) }
  for (let i = 0; i < 8; i++) { const t = i / 7, r = 0.105 * (1 - t * 0.6) * (i === 0 ? 0.8 : 1); put(new THREE.SphereGeometry(r, 9, 7).scale(0.82, 1, 1.35).translate(0, 0.03 + 0.11 * Math.sin(t * Math.PI) - t * t * 0.1, 0.3 - t * 0.66), i % 2 ? '#c9a878' : '#b28e62') }
  for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.027, 8, 6).translate(s * 0.075, 0.085, 0.4), '#15120f'); put(new THREE.CylinderGeometry(0.004, 0.007, 0.6, 4).rotateX(1.15).rotateY(s * 0.32).translate(s * 0.11, 0.15, 0.66), '#a8784c'); put(new THREE.SphereGeometry(0.08, 7, 5).scale(0.6, 0.18, 1.2).rotateY(s * 0.5).translate(s * 0.05, -0.05, -0.44), '#9a7348'); for (let k = 0; k < 4; k++) put(new THREE.CylinderGeometry(0.005, 0.009, 0.16, 4).rotateZ(s * 0.5).translate(s * 0.07, -0.06, 0.24 - k * 0.1), '#b98f62') }
  return mergeGeometries(parts)
}
/** A pawful of them, for the bag. */
export function shrimpItem() { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, emissive: '#3a2a16', emissiveIntensity: 0.3 }), q = shrimpGeo(), r = rng(5); for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(q, m), a = i / 6 * 6.283; o.scale.setScalar(0.17); o.position.set(Math.cos(a) * 0.055, 0.02 + (i % 3) * 0.022, Math.sin(a) * 0.055); o.rotation.set(0, a + 1.2 + r() * 0.6, (r() - 0.5) * 0.8); g.add(o) } return g }
/** Five of them for a tank: they walk on the sand, stop, think, and now and then are somewhere else. */
export function shrimpTroop(floor: (x: number, z: number) => number, hw: number, hd: number, k: number, seed = 1) {
  const n = 5, r = rng(seed * 31 + 9), g = shrimpGeo(), mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 0.8, transparent: true, opacity: 0.88, emissive: '#5a4022', emissiveIntensity: 0.45 }), mesh = new THREE.InstancedMesh(g, mat, n), one = new THREE.Object3D(), size = 0.085 * Math.max(0.7, k), w = Math.max(0.03, hw - size * 0.8), d = Math.max(0.02, hd - size * 0.8); one.rotation.order = 'YXZ'; mesh.frustumCulled = false; mesh.userData.lod = false
  const l = Array.from({ length: n }, () => ({ x: (r() * 2 - 1) * w, z: (r() * 2 - 1) * d, yaw: r() * 6.283, want: r() * 6.283, go: 0, next: r() * 3, hop: -1, fx: 0, fz: 0 }))
  return { mesh, dispose() { g.dispose(); mat.dispose(); mesh.dispose() }, tick(dt: number) {
    l.forEach((s, i) => {
      let y = 0, pitch = 0; if (s.hop >= 0) { s.hop += dt / 0.45; const u = Math.min(1, s.hop); one.position.x = s.fx + (s.x - s.fx) * u; one.position.z = s.fz + (s.z - s.fz) * u; y = Math.sin(u * Math.PI) * 0.09 * k; pitch = -0.6 * Math.cos(u * Math.PI); if (u >= 1) s.hop = -1 }
      else { if ((s.next -= dt) < 0) { s.next = 1.5 + r() * 5; if (r() < 0.16) { s.hop = 0; s.fx = s.x; s.fz = s.z; s.x = Math.max(-w, Math.min(w, s.x - Math.sin(s.yaw) * 0.16 * k)); s.z = Math.max(-d, Math.min(d, s.z - Math.cos(s.yaw) * 0.16 * k)) } else { s.go = r() < 0.6 ? 0.012 + r() * 0.02 : 0; s.want = Math.abs(s.x) > w * 0.8 || Math.abs(s.z) > d * 0.8 ? Math.atan2(-s.x, -s.z) : s.yaw + (r() - 0.5) * 2 } }
        s.yaw += Math.atan2(Math.sin(s.want - s.yaw), Math.cos(s.want - s.yaw)) * Math.min(1, dt * 2); const X = s.x + Math.sin(s.yaw) * s.go * dt, Z = s.z + Math.cos(s.yaw) * s.go * dt; if (Math.abs(X) < w) s.x = X; if (Math.abs(Z) < d) s.z = Z; one.position.x = s.x; one.position.z = s.z }
      one.position.y = floor(one.position.x, one.position.z) + size * 0.14 + y; one.rotation.set(pitch, s.yaw, 0); one.scale.setScalar(size); one.updateMatrix(); mesh.setMatrixAt(i, one.matrix) }); mesh.instanceMatrix.needsUpdate = true
  } }
}
