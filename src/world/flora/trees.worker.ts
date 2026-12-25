import type { BufferGeometry } from 'three'
import { KINDS, buildTree, shapesOf } from './trees.ts'
/** Grows every shape of every kind and sends each back as soon as it is ready. */
export interface Packed { attrs: [string, ArrayBufferView, number][]; index: ArrayBufferView }
const pack = (g: BufferGeometry): Packed => ({ attrs: Object.entries(g.attributes).map(([k, a]) => [k, a.array, a.itemSize]), index: g.index!.array })
for (const kind of KINDS) for (let v = 0; v < shapesOf(kind); v++) { const t = buildTree(kind, v), all = [...t.lods.slice(0, 2), t.shadow].map(pack)
  ;(self as unknown as Worker).postMessage({ key: kind + v, all }, all.flatMap(p => [...p.attrs.map(a => a[1].buffer), p.index.buffer]) as ArrayBuffer[]) }
