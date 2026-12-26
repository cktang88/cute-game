/** The trays: a true copy of everything you have ever made, kept for good. Not an item: it cannot be sold, lost or given away. Drawn by tray.ts. */
import type { Ctx } from '../core/types.ts'
import { decode, encode, USUAL, type Piece } from './jewelry/spec.ts'
import { S, wornAll } from './state.ts'

/** Short names, because there may be hundreds. */
export interface Kept {
  /** the piece, whatever its quality, see `same` */ id: string; /** how many you have made */ n: number; /** the best of them */ q: 0 | 1 | 2
  /** day of the first; 0: before the trays were kept */ d: number; /** day of the last, if there was more than one */ l?: number
  /** your own name for it */ name?: string; heart?: 1; /** who has one, and for how many petals: 0 is a present, -1 nobody wrote it down. Latest last, eight at most */ to?: [string, number][]
}
/** One id for one design: quality and what older ids leave out make no difference. */
export const same = (p: Piece) => encode({ ...p, cuts: p.stones.map((g, i) => p.cuts?.[i] ?? USUAL[g]), setting: p.setting ?? 'claw', finish: p.finish ?? 'bright', quality: 1 })
const index = new Map<string, Kept>(); let from: Kept[] | null = null
function find(key: string) { if (from !== S.trays) { index.clear(); for (const k of S.trays ?? []) index.set(k.id, k); from = S.trays ?? null } return index.get(key) }
export const keptOf = (id: string) => { const p = decode(id); return p ? find(same(p)) : undefined }
/** The item id of the best one, for its picture. */
export const bestId = (k: Kept) => { const p = decode(k.id); return p ? encode({ ...p, quality: k.q }) : k.id }
function keep(id: string, day: number, more = 1) {
  const p = decode(id); if (!p) return; const key = same(p), was = find(key); S.trays ??= []
  if (was) { was.n += more; was.q = Math.max(was.q, p.quality) as 0 | 1 | 2; if (more && day) was.l = day; return was }
  const k: Kept = { id: key, n: 1, q: p.quality, d: day }; S.trays.push(k); if (from !== S.trays) find(key); index.set(key, k); return k
}
/** It has gone to somebody. */
export function gone(id: string, who: string, petals: number) { const k = keptOf(id); if (k) k.to = [...k.to ?? [], [who, petals] as [string, number]].slice(-8) }
/** A save from before the trays: whatever of yours can still be found, in the bag, on the stall, worn, or with the neighbours. */
function adopt(ctx: Ctx) {
  S.trays = []; from = null; const mine = [...ctx.inventory.all().flatMap(i => Array<string>(i.n ?? ctx.inventory.count(i.id)).fill(i.id)), ...S.stock.flatMap(s => s ? Array<string>(s.n ?? 1).fill(s.id) : [])]
  for (const id of mine) keep(id, 0); for (const [who, p] of Object.entries(S.people)) { for (const id of p.bought) if (keep(id, 0)) gone(id, who, -1); for (const id of p.gifts) if (keep(id, 0)) gone(id, who, 0); if (p.wearing && !keptOf(p.wearing)) { keep(p.wearing, 0); gone(p.wearing, who, -1) } }
  for (const id of [...wornAll(), ...S.book]) if (id && !keptOf(id)) keep(id, 0)
}
export const trays = {
  all: (): Kept[] => (S.trays ?? []).filter(k => decode(k.id)),
  /** For the glass cabinet: the hearts, and then the best of the rest. Item ids. */
  favourites: (n: number) => trays.all().sort((a, b) => (b.heart ?? 0) - (a.heart ?? 0) || b.q - a.q || b.d - a.d).slice(0, n).map(bestId),
}
export function setupCollection(ctx: Ctx) {
  ctx.events.on('craft', d => { keep(d.id, Math.floor(ctx.clock.day)) }); ctx.events.on('sale', d => gone(d.id, d.buyer ?? '', d.petals))
}
/** After a load, or on a new game. */
export function collectionTick(ctx: Ctx) { if (!S.trays) adopt(ctx) }
