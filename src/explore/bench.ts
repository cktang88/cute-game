/** Dev only: a piece of country that world has not laid yet. `?xp=saltings` builds just that land on stand-in ground, with the valley out of the way. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { land } from './kit.ts'

export interface Bench { x: number; z: number; r: number; ground: (x: number, z: number) => number; sea: () => number; col: (h: number, x: number, z: number, slope: number) => string }
export function bench(ctx: Ctx, o: Bench) {
  const sp = ctx.spaces.world, inside = (x: number, z: number) => Math.hypot(x - o.x, z - o.z) < o.r, was = { h: land.h, g: sp.groundAt, w: sp.waterAt, c: sp.clamp }
  land.h = (x, z) => inside(x, z) ? o.ground(x - o.x, z - o.z) : was.h(x, z)
  sp.groundAt = (x, z, y = Infinity) => { if (!inside(x, z)) return was.g(x, z, y); let h = land.h(x, z); for (const p of sp.platforms) { const v = p(x, z); if (v > h && v <= y + .6) h = v } return h }
  sp.waterAt = (x, z) => inside(x, z) ? land.h(x, z) < o.sea() ? o.sea() : -Infinity : was.w(x, z)
  sp.clamp = p => { if (!inside(p.x, p.z)) was.c(p) }
  const n = 260, S = o.r * 2, g = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), P = g.attributes.position as THREE.BufferAttribute, C = new Float32Array(P.count * 3), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = o.ground(x, z), e = .6, sl = Math.hypot(o.ground(x + e, z) - o.ground(x - e, z), o.ground(x, z + e) - o.ground(x, z - e)) / 2 / e; P.setY(i, h); c.set(o.col(h, x, z, sl)); c.toArray(C, i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals()
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = m.castShadow = true; m.name = 'bench ground'; m.position.set(o.x, 0, o.z)
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f8f96', roughness: .12, transparent: true, opacity: .82 })); sea.position.set(o.x, 0, o.z); sea.name = 'bench sea'
  const root = new THREE.Group(); root.name = 'bench'; root.add(m, sea); sp.scene.add(root)
  let done = false
  return () => { sea.position.y = o.sea(); if (done && ctx.time % 1 > .1) return; done = true; for (const q of sp.scene.children) if (/^(terrain|backdrop|far trees|flora|water|shore stones|mist|gather|shop|wild|Veil|Silver|Wagon|bell)/.test(q.name)) q.visible = false }
}
