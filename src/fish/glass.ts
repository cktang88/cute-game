import * as THREE from 'three'
import { rng } from '../world/layout.ts'
/** What the sea has made of old bottles. */
export const GLASS = ['#38c6b4', '#5fd18a', '#2f86e0', '#ff8fa8', '#ffc24a', '#9fe3f2', '#8a6be0']
/** One piece, about 1 across: rounded by the tide, a little three-cornered, thick in the middle. */
export function glassGeo() {
  const g = new THREE.SphereGeometry(0.5, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 0.86 + 0.13 * Math.cos(a * 3) + 0.05 * Math.cos(a * 2 + 1); p.setXYZ(i, x * k * 1.12, y * 0.42, z * k) } g.computeVertexNormals(); return g
}
/** Frosted, with the light standing in it. */
export const glassMat = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.1 })
/** Gives every piece of a crowd its colour, always the same one. */
export function tint(m: THREE.InstancedMesh, seed: number) { const r = rng(seed), c = new THREE.Color(); for (let i = 0; i < m.count; i++) m.setColorAt(i, c.set(GLASS[Math.floor(r() * GLASS.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.06)); m.instanceColor!.needsUpdate = true }
/** Many of them lying on the sea bed, seen from above: coloured dots, close in the middle. */
export function carpet() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!, r = rng(77); for (let k = 0; k < 150; k++) { const a = k * 2.4, q = Math.sqrt(k / 150) * 112; x.globalAlpha = 1 - 0.65 * (k / 150); x.fillStyle = GLASS[Math.floor(r() * GLASS.length)]; x.beginPath(); x.ellipse(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 6 + r() * 5, 5 + r() * 3, r() * 3, 0, 7); x.fill() }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
