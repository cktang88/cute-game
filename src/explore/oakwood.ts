// Big trees of ours in the forest's own wood: same bark layer, moss and shader as every oak around them.
import * as THREE from 'three'
import { Bag, STRIDE } from '../world/flora/scatter.ts'
import { Builder, MODE } from '../world/flora/geo.ts'
import { L as FL } from '../world/flora/paint.ts'
import { floraMaterial } from '../world/flora/material.ts'
import { type Batch, n3, type Place } from './kit.ts'

/** Stands the wood at (X, G, Z) in the world, as a part of place p (whose origin is ox, oz). */
export function woodMesh(p: Place, wood: Builder, X: number, G: number, Z: number, name: string) {
  const geo = new THREE.InstancedBufferGeometry(), src = wood.build(), bag = new Bag(); for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index); bag.add(X, G, Z, 1, 0, [1, 1, 1], 0, .5 / 5.31)
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(bag.a.slice(0, STRIDE)), STRIDE); geo.setAttribute('iPos', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('iRot', new THREE.InterleavedBufferAttribute(buf, 4, 4)); geo.instanceCount = 1
  const lod = [-1, 0, 1e5, 2e5], m = new THREE.Mesh(geo, floraMaterial(lod)); m.customDepthMaterial = floraMaterial(lod, 0, true); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = name; m.position.set(-p.ox, 0, -p.oz) /* its shader works in world space */; p.attach(m); return m
}
/** Turns shapes made in a Batch (place coordinates, heights above y = 0) into forest wood. `moss` 0..1 for a point and the way it faces; `c` the bark's colour, linear. */
export function oakSkin(b: Batch, c: readonly [number, number, number], base: number, moss: (x: number, y: number, z: number, ny: number) => number) {
  const w = new Builder(), P = b.pos, N = b.nor
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], k = b.col[i] /* shade put in by the shape */, m = Math.min(1, Math.max(0, moss(x, y - base, z, N[i + 1]) + n3(x * .7, y * .5, z * .7) * .35))
    w.v([x, y - base, z], { n: [N[i], N[i + 1], N[i + 2]], c: [c[0] * k, c[1] * k, c[2] * k], ao: 1 - m, uv: [b.uv[i / 3 * 2 + 1] * .5, b.uv[i / 3 * 2] * .25] /* ours keep the grain first, theirs last */, layer: FL.barkOak, mode: MODE.bark }) }
  for (const i of b.idx) w.i.push(i); return w
}
