/** Leaves and petals the wind has left where wind leaves things: along the foot of the stall, against the cart, in the lee of barrels. */
import { keep } from './cost.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { fbm, noise, rng, smooth, clamp } from '../world/layout.ts'
const COLS = ['#c8642c', '#d99a34', '#a8452f', '#8f8a3a', '#c98a4a', '#e8b8b4', '#b7743a']
/** x, z of a drift, the direction it is drawn out in, how long, how many */
const DRIFTS: [number, number, number, number, number][] = [[-1.4, 1.62, 0.1, 1.6, 34], [1.9, 1.7, -0.15, 0.9, 22], [2.95, 0.4, 1.4, 1.1, 24], [-3.0, 0.9, 1.7, 1.0, 20], [-1.0, 4.3, 0.5, 1.9, 26], [1.9, 5.4, 0.35, 1.6, 22], [3.4, 3.2, 1.1, 1.3, 20], [-3.6, 6.4, 0.7, 1.6, 18], [0.2, 7.6, 0.5, 1.8, 18]]
export function litter(ctx: Ctx, STALL: { x: number; z: number }) {
  const r = rng(9241), n = DRIFTS.reduce((a, d) => a + d[4], 0), g = new THREE.PlaneGeometry(0.075, 0.13, 4, 6), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.065, u = p.getX(i) / 0.0375, w = Math.pow(Math.max(0, Math.cos(v * 1.45)), 0.75) * (1 - 0.18 * v); p.setXYZ(i, u * 0.0375 * w, p.getY(i), 0.016 * (v * v) + 0.013 * u * u * w - 0.004) }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals()
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), W = ctx.spaces.world; let k = 0
  // flagstones stand 6 to 8 cm proud of the walking height
  for (const [x, z, a, L, count] of DRIFTS) for (let i = 0; i < count; i++) {
    const s = (r() + r() - 1) * L, t = (r() + r() + r() - 1.5) * 0.34, X = STALL.x + x + Math.cos(a) * s - Math.sin(a) * t, Z = STALL.z + z + Math.sin(a) * s + Math.cos(a) * t, z2 = 0.7 + r() * 0.65
    e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); M.compose(new THREE.Vector3(X - STALL.x, W.groundAt(X, Z, 99) + 0.082 + r() * 0.012, Z - STALL.z), q.setFromEuler(e), new THREE.Vector3(z2, z2, z2)); m.setMatrixAt(k, M)
    m.setColorAt(k++, c.set(COLS[Math.floor(r() * r() * COLS.length)]).multiplyScalar(0.75 + r() * 0.35))
  }
  m.receiveShadow = m.castShadow = true; m.userData.noReflect = true; W.scene.add(m); m.position.set(STALL.x, 0, STALL.z); keep('litter', m)
}
