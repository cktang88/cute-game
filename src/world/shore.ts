/** Stones at the lake's edge. Waves sort them, so they lie in drifts: a few big ones half in the water, cobbles round them, bare sand between. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { LAKE, heightAt, lerp, noise, pathDist, rng, slopeAt } from './layout.ts'
import { terrainMaterial } from './terrain.ts'
import { shadowRule } from './sun.ts'

function pebble(detail: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, R = rng(seed * 97), cuts = Array.from({ length: 9 }, () => { const a = R() * 6.28, y = R() * 1.6 - 0.5, l = Math.hypot(1, y); return [Math.cos(a) / l, y / l, Math.sin(a) / l, 0.6 + 0.25 * R()] }), at = new Map<string, number>(), P: number[] = [], I: number[] = []
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`; let q = at.get(k)
    if (q === undefined) { q = P.length / 3; at.set(k, q); let r = 1; for (const c of cuts) { const d = x * c[0] + y * c[1] + z * c[2]; if (d > 0.05) r = Math.min(r, c[3] / d) } r *= 0.9 + 0.3 * noise(x * 1.6 + seed * 7 + y, z * 1.6 - y + seed); P.push(x * r, Math.max(y * r, -0.5), z * r) } I.push(q) }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); o.computeVertexNormals(); return o
}
export function createShore(ctx: Ctx) {
  const low = ctx.quality === 'low', R = rng(6021), P: number[] = [], N: number[] = [], I: number[] = [], shapes = Array.from({ length: 5 }, (_, k) => [pebble(low ? 1 : 3, k + 1), pebble(1, k + 1)])
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), t = new THREE.Vector3()
  const put = (x: number, z: number, s: number) => {
    const h = heightAt(x, z); if (h < -0.7 || h > 0.6 || slopeAt(x, z) > 0.5 || pathDist(x, z) < 2.4) return
    const g = shapes[Math.floor(R() * 5)][s > 0.3 && !low ? 0 : 1], b = P.length / 3; q.setFromEuler(e.set((R() - 0.5) * 0.4, R() * 6.28, (R() - 0.5) * 0.4)); m.compose(t.set(x, h + s * (s > 0.3 ? -0.08 : 0.1), z), q, s3.set(s * (1 + 0.4 * R()), s * (0.5 + 0.25 * R()), s)); nm.getNormalMatrix(m)
    const gp = g.attributes.position, gn = g.attributes.normal; for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z) } for (const i of g.index!.array) I.push(i + b)
    if (s > 0.5) ctx.spaces.world.colliders.add({ kind: 'circle', x, z, r: s * 0.9, y0: h - 1, y1: h + s * 0.7 })
  }
  // walk out from the middle of the lake until the ground meets the water
  const edge = (a: number) => { for (let r = 25; r < 110; r += 0.5) { const x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r; if (heightAt(x, z) > 0) return r } return 0 }
  for (let k = 0; k < 420; k++) {
    const a = k / 420 * Math.PI * 2, drift = noise(Math.cos(a) * 9 + 31, Math.sin(a) * 9 + 5), r0 = edge(a); if (!r0 || drift < 0.44) continue
    const n = Math.round(lerp(1, low ? 2 : 6, Math.min(1, (drift - 0.44) * 4)))
    for (let i = 0; i < n; i++) { const b = a + (R() - 0.5) * 0.022, r = r0 + (R() + R() - 1.1) * 2.4, big = R() < 0.07 ? 0.3 + 0.28 * R() : 0.07 + 0.2 * R() * R() + 0.05 * R(); put(LAKE.x + Math.cos(b) * r, LAKE.z + Math.sin(b) * r, big) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I)
  const o = new THREE.Mesh(g, terrainMaterial(ctx, false, true)); o.name = 'shore stones'; o.receiveShadow = true; o.castShadow = !low; shadowRule(o, { far: false, within: 30 }); o.userData.noReflect = true; ctx.spaces.world.scene.add(o)
}
