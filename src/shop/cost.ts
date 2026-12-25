/** Names the shop's furniture for tools/cost.mjs and keeps it cheap: true shadows close by, plain blocks standing in for them further off, nothing at all beyond 90 m. */
import * as THREE from 'three'
import { shadowProxy } from '../world/sun.ts'
import type { Ctx } from '../core/types.ts'
/** centre x, y, z, then full width, height, depth, and an optional tilt about x */
export type Block = [number, number, number, number, number, number, number?]
interface Kept { g: THREE.Object3D; x: number; z: number; casts: THREE.Mesh[]; proxy: THREE.Mesh | null; near: boolean | null }
const kept: Kept[] = [], NEAR = 22, FAR = 90; let ghost: THREE.Material | null = null; // seen by the sun and nobody else
function blocks(list: Block[]) {
  const pos: number[] = [], idx: number[] = [], M = new THREE.Matrix4(), v = new THREE.Vector3()
  for (const [x, y, z, w, h, d, tilt = 0] of list) {
    M.makeRotationX(tilt).setPosition(x, y, z); const o = pos.length / 3; for (let i = 0; i < 8; i++) { v.set((i & 1 ? 0.5 : -0.5) * w, (i & 2 ? 0.5 : -0.5) * h, (i & 4 ? 0.5 : -0.5) * d).applyMatrix4(M); pos.push(v.x, v.y, v.z) }
    for (const [a, b, c, e] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) idx.push(o + a, o + b, o + c, o + a, o + c, o + e)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  return shadowProxy(new THREE.Mesh(g, ghost ??= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))
}
/** `list` stands in for the shadow of the whole thing; leave it out for small things, which then only cast close by. */
export function keep(name: string, g: THREE.Object3D, list?: Block[]) {
  g.name = 'shop:' + name; const casts: THREE.Mesh[] = []; g.traverse(o => { if ((o as THREE.Mesh).isMesh && o.castShadow) casts.push(o as THREE.Mesh) })
  let proxy: THREE.Mesh | null = null; if (list) { proxy = blocks(list); proxy.name = 'shadow'; g.add(proxy) }
  kept.push({ g, x: g.position.x, z: g.position.z, casts, proxy, near: null }); due = 0
}
export function forget(g: THREE.Object3D) { const i = kept.findIndex(k => k.g === g); if (i >= 0) kept.splice(i, 1) }
let due = 0
export function costTick(ctx: Ctx, dt: number) {
  if ((due -= dt) > 0 || ctx.space.id !== 'world') return; due = 0.35; const c = ctx.cam.camera.position
  for (const k of kept) {
    const d = Math.hypot(c.x - k.x, c.z - k.z); k.g.visible = d < FAR; const near = d < (k.near ? NEAR + 3 : NEAR); if (near === k.near) continue
    k.near = near; for (const m of k.casts) m.castShadow = near; if (k.proxy) { k.proxy.castShadow = !near; k.proxy.visible = !near }
  }
}
