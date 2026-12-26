import { valley, WORKS, type Work } from '../core/valley.ts'
import type { Ctx } from '../core/types.ts'
import { baseId } from '../gather/models.ts'
import { decode } from './jewelry/spec.ts'
import { leaning } from './jewelry/eye.ts'
import type { Seen, Villager, Weather } from './people/types.ts'
import { journal } from '../ui/journal.ts'
import { found } from '../explore/state.ts'
import { sayable } from './people/name.ts'
import { person, S, wornAll } from './state.ts'
import { bakeScore } from '../bake/taste.ts'
import { FISHY } from './people/fishy.ts'
/** Garden items may carry a mark for quality; tastes are about the thing itself. */
export const base = (id: string) => id.startsWith('jw_') || id.startsWith('bk_') ? id : baseId(id)
/** Roughly -1..1.2: how much this villager wants this thing. */
export function score(v: Villager, id: string): number {
  const p = decode(id), t = v.taste
  if (!p && id.startsWith('fish-')) return FISHY[v.id] ?? 0
  if (id.startsWith('bk_')) return bakeScore(v.id, id)
  if (!p) return t.goods.includes(base(id)) ? 0.6 : 0
  return p.stones.reduce((a, g) => a + (t.gems[g] ?? 0), 0) / p.stones.length + (t.metal[p.metal] ?? 0) + (t.form[p.form] ?? 0) + (t.detail[p.detail] ?? 0) + (t.setting?.[p.setting ?? 'claw'] ?? 0) + (t.finish?.[p.finish ?? 'bright'] ?? 0) + (p.quality - 0.5) * 0.14 + leaning(v.id, p)
}
/** How many times the fair price they would pay for it. */
export const willing = (v: Villager, id: string) => 0.98 + Math.max(-0.3, score(v, id)) * 0.42 + v.purse * 0.22 + person(v.id).f * 0.001
const dayHash = (d: number) => { const x = Math.sin(d * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }
export function weather(ctx: Ctx): Weather {
  const w = (ctx as unknown as { weather?: { kind?: string } }).weather?.kind; if (w === 'mist' || w === 'wind' || w === 'grey' || w === 'clear') return w
  const h = ctx.clock.hour, d = dayHash(ctx.clock.day); return h > 4.5 && h < 8.2 && d < 0.6 ? 'mist' : d > 0.72 && h > 10 && h < 19 ? 'wind' : 'clear'
}
export function seen(ctx: Ctx, v: Villager, at: string): Seen {
  const c = ctx.clock, p = person(v.id), all = wornAll(), look = S.wornDay === Math.floor(c.day) || !all.length ? ctx.player.look.necklace ?? '' : all[(Math.floor(c.day) + v.id.charCodeAt(0) + v.id.length) % all.length] /* the new one on its day, and after that each notices something else */, worn = decode(look)
  return {
    hour: c.hour, day: c.day, night: c.hour >= 20.5 || c.hour < 5, golden: c.golden > 0.45, morning: c.hour >= 5 && c.hour < 10.5, evening: c.hour >= 17 && c.hour < 20.5, weather: weather(ctx), f: p.f,
    worn, wornName: worn ? ctx.items.get(look).name : '', mine: [...p.bought, ...p.gifts].flatMap(id => { const q = decode(id); return q ? [{ p: q, name: ctx.items.get(id).name }] : [] }),
    been: id => S.poi.includes(id), places: S.poi.length, story: id => S.people[id]?.story ?? 0, has: f => Object.values(S.people).some(q => q.flags.includes(f)),
    tier: S.tier, made: S.made, sales: S.sold, stock: S.stock.filter(Boolean).length, met: id => !!S.people[id]?.met, at, you: sayable(journal.me),
    did: k => S.did.includes(k), solved: k => found.has(k), known: c.day - (p.metDay ?? 0), owns: id => { const q = S.people[id]; return !!q && [...q.bought, ...q.gifts].some(i => i.startsWith('jw_')) },
    lastSale: S.lastSale && c.day - S.lastSale.day <= 1 && S.lastSale.buyer && S.lastSale.buyer !== v.name && ctx.items.has(S.lastSale.id) ? { what: S.lastSale.id.startsWith('jw_') ? `*${ctx.items.get(S.lastSale.id).name}*` : `the ${ctx.items.get(S.lastSale.id).name.toLowerCase()}`, buyer: S.lastSale.buyer } : null,
    mendedAgo: k => valley.has(k as Work) ? Math.floor(c.day) - Math.floor(valley.since(k as Work)) : -1, mended: (Object.keys(WORKS) as Work[]).filter(k => valley.has(k) && c.day - valley.since(k) <= 3).sort((a, b) => valley.since(b) - valley.since(a))[0] ?? '', bearing: S.bearing,
    found: S.lastPoi && c.day - S.lastPoi.day <= 2 ? S.lastPoi.id : '',
  }
}
