/**
 * Shapes that stand still are stored smaller once the valley is built: directions, colours and surface values at half size, indices in sixteen bits where
 * that is enough. Then, once they are on the card again, all but their places and indices are let go here (onCard.ts). The attribute stays the same object, only the array in it is another, so nobody has to know; whoever wants to write into one must fetch
 * `attribute.array` then and there and not keep it from the start. One or two milliseconds a frame, and only while nothing else is being built.
 */
import * as THREE from 'three'
import type { Ctx } from './types.ts'
import { half, HALVES } from './half.ts'
import { goOnceSent, isAway } from './onCard.ts'

const seen = new WeakSet<THREE.BufferGeometry>(), todo: THREE.Mesh[] = [], LEAST = 1500
export const leanStats = { shapes: 0, saved: 0 }
let next = 4, first = true
/** For tools: true until the first round is through. */
;(globalThis as { __leanBusy?: () => boolean }).__leanBusy = () => first || todo.length > 0
const plain = THREE.BufferAttribute.prototype.onUploadCallback
const still = (a: THREE.BufferAttribute) => a.isBufferAttribute && !(a as unknown as THREE.InstancedBufferAttribute).isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.version === 0
function lean(m: THREE.Mesh) {
  const g = m.geometry, many = !!(m as unknown as { isMany?: boolean }).isMany, land = many && /^(terrain|backdrop)/.test(m.name) /* no ray asks these: the ground's height is reckoned */, go: [THREE.BufferAttribute, boolean][] = [], now: [THREE.BufferAttribute, THREE.TypedArray][] = []
  for (const k in g.attributes) { const a = g.attributes[k] as THREE.BufferAttribute; if (isAway(a)) continue; if ((k !== 'position' || land) && !m.userData.fused && still(a) && a.onUploadCallback === plain) go.push([a, false]); if (!HALVES.has(k) || !still(a) || !(a.array instanceof Float32Array)) continue; const h = half(a.array as Float32Array<ArrayBuffer>); if (h !== a.array) now.push([a, h]) }
  const ix = g.index; if (ix && !many && !m.userData.fused && still(ix) && ix.array instanceof Uint32Array && g.attributes.position.count <= 65535) now.push([ix, new Uint16Array(ix.array)])
  if (ix && many && still(ix) && !isAway(ix) && ix.onUploadCallback === plain) go.push([ix, true])
  if (!now.length && !go.length) return; g.dispose() // the card's copy goes too and comes back smaller
  for (const [a, b] of now) { leanStats.saved += a.array.byteLength - b.byteLength; a.array = b } for (const [a, i] of go) goOnceSent(a, i); leanStats.shapes++
}
/** Every frame. `busy`: something is still being built. */
export function leanSome(ctx: Ctx, busy: boolean, ms = 1.5) {
  if (!todo.length) { if (busy || ctx.time < next) return; next = ctx.time + 6; for (const s of Object.values(ctx.spaces)) s.scene.traverse(o => { const m = o as THREE.Mesh, g = m.geometry; if (m.isMesh && g?.attributes?.position && !(m as unknown as { isFuse?: boolean }).isFuse && !seen.has(g)) { seen.add(g); if (g.attributes.position.count >= LEAST) todo.push(m) } }); first = false; return }
  const t = performance.now(); while (todo.length && performance.now() - t < ms) lean(todo.pop()!)
}
