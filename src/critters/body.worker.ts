import type { BufferGeometry, InstancedBufferAttribute } from 'three'
import type { Species } from '../core/types.ts'
import { grow } from './body.ts'
/** Builds the slow half of every body asked for, one after another, and sends each as soon as it is done. */
export interface PackedBody { id: Species; px: Uint8Array<ArrayBuffer>; parts: { attrs: [string, ArrayBufferView, number, boolean][]; index: ArrayBufferView }[]; locks: number }
const pack = (g: BufferGeometry) => ({ attrs: Object.entries(g.attributes).map(([k, a]) => [k, a.array, a.itemSize, !!(a as InstancedBufferAttribute).isInstancedBufferAttribute] as [string, ArrayBufferView, number, boolean]), index: g.index!.array as ArrayBufferView })
const send = self as unknown as Worker
send.onmessage = (e: MessageEvent<Species[]>) => { for (const id of e.data) { const b = grow(id), parts = b.skins.map(pack); if (b.locks) parts.push(pack(b.locks))
  const all = [b.px.buffer, ...parts.flatMap(p => [p.index.buffer, ...p.attrs.map(a => a[1].buffer)])] as ArrayBuffer[]; send.postMessage({ id, px: b.px, parts, locks: b.locks?.instanceCount ?? 0 } satisfies PackedBody, [...new Set(all)]) } }
