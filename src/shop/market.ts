/** What the village has already bought today. From the third day, more of the same fetches less and something new a little more; it is forgotten overnight. */
import type { Ctx } from '../core/types.ts'
import { decode } from './jewelry/spec.ts'
import type { Villager } from './people/types.ts'
import { person, S } from './state.ts'
import { base } from './taste.ts'

export const today = (ctx: Ctx) => S.market.day === ctx.clock.day ? S.market.n : (S.market = { day: ctx.clock.day, n: {} }).n
/** A jewel counts by its form and by its first stone, a loose stone by itself. A bake counts by its recipe. Garden and forest goods are not affected. */
const kinds = (ctx: Ctx, id: string) => { if (id.startsWith('bk_')) return [id.split('.')[0]]; /* another tart is another tart, whatever is in it */ const p = decode(id); return p ? [p.form, 'of ' + p.stones[0]] : ctx.items.get(id).category === 'gem' ? [base(id)] : [] }
export function noteSale(ctx: Ctx, id: string, n = 1) { const t = today(ctx), k = kinds(ctx, id); for (const x of k) t[x] = (t[x] ?? 0) + n; if (decode(id)) t.jewels = (t.jewels ?? 0) + n }
/** Multiplies the price; `ahead` is how many more like it go first. */
export function demand(ctx: Ctx, id: string, ahead = 0) {
  const k = kinds(ctx, id); if (ctx.clock.day < 3 || !k.length) return 1
  const t = today(ctx), n = Math.max(...k.map(x => t[x] ?? 0)) + ahead
  return n >= 2 ? Math.max(0.6, 1 - 0.1 * (n - 1)) : n === 0 && (t.jewels ?? 0) >= 2 && k.length > 1 ? 1.06 : 1
}
/** A neighbour buys one thing out of the oven a day at most, and not every day. */
export function hungry(ctx: Ctx, v: Villager, id: string) { if (!id.startsWith('bk_')) return true; if (today(ctx)['ate ' + v.id]) return false; let h = Math.imul(Math.floor(ctx.clock.day) + 11, 2654435761); for (const c of v.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) % 100 < 29 }
export const ate = (ctx: Ctx, v: Villager) => { today(ctx)['ate ' + v.id] = 1 }
export const demandNote = (ctx: Ctx, id: string) => { const d = demand(ctx, id); return d < 1 ? 'Several sold already, so less today' : d > 1 ? 'None sold yet, so more today' : '' }

// ---------------------------------------------------------------- what people have to spend
/** Jewelry is bought out of what somebody has put by: a little every day, and never very much. Fruit and flowers come out of the housekeeping and are not counted. */
const daily = (v: Villager) => 10 + v.purse * 14, start = (v: Villager) => 60 + v.purse * 80
export function saved(ctx: Ctx, v: Villager) {
  const p = person(v.id), d = Math.floor(ctx.clock.day); if (p.put === undefined) { p.put = start(v); p.putDay = d }
  if (d > (p.putDay ?? d)) p.put = Math.min(start(v) + daily(v) * 9, p.put + daily(v) * (d - p.putDay!)); p.putDay = d; return p.put
}
export const spend = (ctx: Ctx, v: Villager, n: number) => { person(v.id).put = Math.max(0, saved(ctx, v) - n) }
/** Pieces the whole village will buy outright in one day. After that they ask you to keep things. The first two days are easier: a new stall is news, and people find the money somewhere. */
const early = (ctx: Ctx) => ctx.clock.day < 3
export const outright = (ctx: Ctx) => (today(ctx).jewels ?? 0) < (early(ctx) ? 3 : 2)
/** Days until they could pay for it: 0 today, null if it is out of reach. */
export function days(ctx: Ctx, v: Villager, price: number) {
  if (early(ctx) && outright(ctx) && price <= 240) return 0
  const n = Math.max(0, Math.ceil((price - saved(ctx, v)) / daily(v))); return n > 6 ? null : Math.max(n, outright(ctx) ? 0 : 1)
}
/** What Fennimore has for stones and jewelry. He may overspend once, and then he is out for a day or two. */
export function table(ctx: Ctx) { const d = Math.floor(ctx.clock.day), t = S.table; if (!t.day) t.day = d; if (d > t.day) { t.left = Math.min(240, t.left + 110 * (d - t.day)); t.day = d } return t }
