import type { Ctx, ItemDef } from '../../core/types.ts'
import { GEM_INFO, decode, valueOf } from './spec.ts'
import { buildPiece } from './model.ts'
import { descOf, nameOf } from './names.ts'
export function jewelDef(id: string): ItemDef | null {
  const p = decode(id); if (!p) return null; const v = valueOf(p)
  return { id, name: nameOf(p), category: 'jewelry', desc: descOf(p), value: v, rarity: v > 320 ? 3 : v > 170 ? 2 : v > 80 ? 1 : 0, color: GEM_INFO[p.stones[0]].color, build: () => buildPiece(p), tags: [p.form, p.metal, p.detail, ...p.stones] }
}
export function registerJewelry(ctx: Ctx) { ctx.items.family('jw_', jewelDef) }
