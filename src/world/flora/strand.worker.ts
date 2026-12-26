/** Grows the plants of the shore off the main thread. */
import type * as THREE from 'three'
import { STRAND_TREES, dress, strandPlants } from './strand.ts'
import { KINDS, SPEC, buildTree } from './trees.ts'
type Geo = { attrs: [string, Float32Array, number][]; index: Uint32Array }
export interface PackedPlant { id: string; radius: number; bend: number; lods: (Geo & { near: number; far: number })[]; shadow?: Geo; /** what the picture for far away is taken of */ shot?: Geo; kind?: number }
const pack = (g: THREE.BufferGeometry): Geo => ({ attrs: Object.entries(g.attributes).map(([k, a]) => [k, new Float32Array(a.array), a.itemSize]), index: new Uint32Array(g.index!.array) })
const send = (p: PackedPlant) => (self as unknown as Worker).postMessage(p, [...p.lods, ...(p.shadow ? [p.shadow] : []), ...(p.shot ? [p.shot] : [])].flatMap(q => [q.index.buffer, ...q.attrs.map(a => a[1].buffer)]) as ArrayBuffer[])
for (const id in STRAND_TREES) { const t = STRAND_TREES[id], own = SPEC[t.like]; SPEC[t.like] = t.spec; const q = buildTree(t.like, 0); SPEC[t.like] = own
  const l = dress(id, q.lods).slice(0, 2), at = id === 'duneRose' ? [0, 8, 50] : [0, 16, 50]; send({ id, radius: t.spec.h * 0.62, bend: 0, lods: l.map((g, i) => ({ ...pack(g), near: at[i], far: at[i + 1] })), shadow: pack(q.shadow), shot: pack(q.lods[0]), kind: KINDS.indexOf(t.like) }) }
const P = strandPlants(); for (const id in P) send({ id, radius: P[id].radius, bend: P[id].bend, lods: P[id].lods.map(l => ({ ...pack(l.geo), near: l.near, far: l.far })) })
