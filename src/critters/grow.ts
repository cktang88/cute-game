/** Bodies are built away from the picture, from the moment the page opens: on the main thread each costs a quarter of a second in one frame.
 *  Whoever asks for a body that is not here yet gets it built on the spot, as if there were no worker. */
import * as THREE from 'three'
import type { Species } from '../core/types.ts'
import { grown, has } from './body.ts'
import type { PackedBody } from './body.worker.ts'
import { KEEPERS, SPECIES, trial } from './species.ts'

const open = ({ attrs, index }: PackedBody['parts'][0], locks: number) => {
  const g = locks ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); if (locks) (g as THREE.InstancedBufferGeometry).instanceCount = locks
  for (const [k, a, n, each] of attrs) g.setAttribute(k, each ? new THREE.InstancedBufferAttribute(a as Float32Array, n) : new THREE.BufferAttribute(a as Float32Array, n))
  g.setIndex(new THREE.BufferAttribute(index as Uint32Array, 1)); return g
}
/** For tests: when each came, in ms after the page opened. */
export const came: Record<string, number> = {}
function start(list: Species[]) {
  let left = list.length; const w = new Worker(new URL('./body.worker.ts', import.meta.url), { type: 'module' })
  w.onerror = () => w.terminate()
  w.onmessage = (e: MessageEvent<PackedBody>) => { const { id, px, parts, locks } = e.data; if (!has(id)) grown.set(id, { px, skins: parts.slice(0, 4).map(p => open(p, 0)), locks: locks ? open(parts[4], locks) as THREE.InstancedBufferGeometry : null }); came[id] = performance.now() | 0; if (!--left) w.terminate() }
  w.postMessage(list)
}
/** `first` is whoever is played. */
export function growBodies(first?: string) {
  if (trial) return // the page for comparing shapes has its own
  const all = [...SPECIES, ...KEEPERS as Species[]], q = all.filter(s => s !== first); if (first && all.includes(first as Species)) q.unshift(first as Species)
  try { start(q.filter((_, i) => i % 2 === 0)); start(q.filter((_, i) => i % 2 === 1)) } catch { /* then as before, one by one */ }
}
