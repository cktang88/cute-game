import * as THREE from 'three'
import { KINDS, buildTree, shapesOf, type Kind } from './trees.ts'
import type { Packed } from './trees.worker.ts'
/** The forest's shapes, grown off the main thread from the moment this module loads. Without a worker, or if it dies, they are grown on demand. */
export interface Shapes { near: THREE.BufferGeometry; mid: THREE.BufferGeometry; shadow: THREE.BufferGeometry }
const got = new Map<string, Shapes>(), waiting = new Map<string, () => void>(); let dead = typeof Worker === 'undefined'
const unpack = (p: Packed) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of p.attrs) g.setAttribute(k, new THREE.BufferAttribute(a as Float32Array, n)); g.setIndex(new THREE.BufferAttribute(p.index as Uint32Array, 1)); return g }
const wake = () => { for (const f of waiting.values()) f(); waiting.clear() }
if (!dead) try { const w = new Worker(new URL('./trees.worker.ts', import.meta.url), { type: 'module' }), fail = () => { dead = true; w.terminate(); wake() }, timer = setTimeout(fail, 10000); let n = 0
  w.onmessage = (e: MessageEvent<{ key: string; all: Packed[] }>) => { const [near, mid, shadow] = e.data.all.map(unpack); got.set(e.data.key, { near, mid, shadow }); waiting.get(e.data.key)?.(); waiting.delete(e.data.key); if (++n === KINDS.reduce((a, k) => a + shapesOf(k), 0)) { clearTimeout(timer); w.terminate() } }
  w.onerror = fail } catch { dead = true }
export async function shapeOf(kind: Kind, v: number): Promise<Shapes> {
  const key = kind + v; if (!got.has(key) && !dead) await new Promise<void>(f => waiting.set(key, f))
  const had = got.get(key); if (had) return had
  const t = buildTree(kind, v); return { near: t.lods[0], mid: t.lods[1], shadow: t.shadow }
}
