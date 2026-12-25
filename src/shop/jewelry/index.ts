import type { Ctx, ItemDef } from '../../core/types.ts'
import { GEM_INFO, decode, valueOf } from './spec.ts'
import * as THREE from 'three'
import { buildPiece } from './model.ts'
import { stoneMesh } from './gems.ts'
import { descOf, nameOf } from './names.ts'
export function jewelDef(id: string): ItemDef | null {
  const p = decode(id); if (!p) return null; const v = valueOf(p)
  return { id, name: nameOf(p), category: 'jewelry', desc: descOf(p), value: v, rarity: v > 320 ? 3 : v > 170 ? 2 : v > 80 ? 1 : 0, color: GEM_INFO[p.stones[0]].color, build: () => buildPiece(p), tags: [p.form, p.metal, p.detail, ...p.stones, ...(p.cuts ?? []), ...(p.setting ? [p.setting] : []), ...(p.finish ? [p.finish] : [])] }
}
/** Jade comes from Nettle's cousin: a river pebble with one window polished in it. */
const JADE: ItemDef = { id: 'jade', name: 'Jade', category: 'gem', desc: 'Cool until you hold it. Then it is yours.', value: 72, rarity: 2, color: '#8fc3a0', build: () => {
  const g = new THREE.Group(), o = stoneMesh('jade', 'bead'); const geo = o.geometry.clone(), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(x * 2.6 + 1) + 0.05 * Math.sin(z * 3.4 + y * 2) + 0.03 * Math.sin(y * 6 + x * 3); p.setXYZ(i, x * k * 0.54, (y * k * 0.62 + 0.57) * 0.5, z * k * 0.42) } geo.computeVertexNormals()
  const skin = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color: '#a5794c', roughness: 0.75 })), n = skin.geometry.attributes.normal, q = skin.geometry.attributes.position, idx = skin.geometry.index!, keep: number[] = []
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), v = q.getX(a) * 1.6 - q.getY(a) * 2.2 - q.getZ(a) * 1.9 + 0.05 * Math.sin(q.getX(a) * 23) + 0.62; if (v > 0.12 + 0.05 * Math.sin(q.getY(a) * 31)) keep.push(a, idx.getX(i + 1), idx.getX(i + 2)) } skin.geometry.setIndex(keep); for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) + n.getX(i) * 0.007, q.getY(i) + n.getY(i) * 0.007, q.getZ(i) + n.getZ(i) * 0.007)
  const body = new THREE.Mesh(geo, o.material); body.castShadow = skin.castShadow = true; g.add(body, skin); return g
} }
export function registerJewelry(ctx: Ctx) { ctx.items.register([JADE]); ctx.items.family('jw_', jewelDef) }
