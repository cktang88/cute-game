/** What the village has already bought today. From the third day, more of the same fetches less and something new a little more; it is forgotten overnight. */
import type { Ctx } from '../core/types.ts'
import { decode } from './jewelry/spec.ts'
import { S } from './state.ts'
import { base } from './taste.ts'

const today = (ctx: Ctx) => S.market.day === ctx.clock.day ? S.market.n : (S.market = { day: ctx.clock.day, n: {} }).n
/** A jewel counts by its form and by its first stone, a loose stone by itself. Garden and forest goods are not affected. */
const kinds = (ctx: Ctx, id: string) => { const p = decode(id); return p ? [p.form, 'of ' + p.stones[0]] : ctx.items.get(id).category === 'gem' ? [base(id)] : [] }
export function noteSale(ctx: Ctx, id: string, n = 1) { const t = today(ctx), k = kinds(ctx, id); for (const x of k) t[x] = (t[x] ?? 0) + n; if (decode(id)) t.jewels = (t.jewels ?? 0) + n }
/** Multiplies the price; `ahead` is how many more like it go first. */
export function demand(ctx: Ctx, id: string, ahead = 0) {
  const k = kinds(ctx, id); if (ctx.clock.day < 3 || !k.length) return 1
  const t = today(ctx), n = Math.max(...k.map(x => t[x] ?? 0)) + ahead
  return n >= 2 ? Math.max(0.6, 1 - 0.1 * (n - 1)) : n === 0 && (t.jewels ?? 0) >= 2 && k.length > 1 ? 1.06 : 1
}
export const demandNote = (ctx: Ctx, id: string) => { const d = demand(ctx, id); return d < 1 ? 'Several sold already, so less today' : d > 1 ? 'None sold yet, so more today' : '' }
