import * as THREE from 'three'
import { fusable } from '../core/fuse.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const mat = fusable(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 })), M = new THREE.Matrix4()
/** Several small meshes into one, their colours painted on. */
export function bake(list: THREE.Object3D[], shadow = true) {
  const out: THREE.BufferGeometry[] = []; for (const o of list) { o.updateMatrixWorld(true); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const im = q as THREE.InstancedMesh, src0 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), g = im.isInstancedMesh ? mergeGeometries(Array.from({ length: im.count }, (_, i) => { im.getMatrixAt(i, M); return src0.clone().applyMatrix4(M) })) : src0, n = g.attributes.position.count, c = (m.material as THREE.MeshStandardMaterial).color, src = (m.material as THREE.MeshStandardMaterial).vertexColors ? g.attributes.color : null, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r * (src ? src.getX(i) : 1); col[i * 3 + 1] = c.g * (src ? src.getY(i) : 1); col[i * 3 + 2] = c.b * (src ? src.getZ(i) : 1) } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrixWorld); out.push(g) }) }
  const all = mergeGeometries(out); if (!all.index) all.setIndex(Array.from({ length: all.attributes.position.count }, (_, i) => i)) /* so that it can be drawn together with others */; const m = new THREE.Mesh(all, mat); m.castShadow = shadow; m.userData.lod = false; return m
}
