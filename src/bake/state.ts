/** What the baker knows, and what is under a cloth. */
import type { Ctx } from '../core/types.ts'
import { RECIPES } from './recipes.ts'
export interface Dough { r: string; fills: string[]; /** game hours since the beginning, when it was covered */ at: number; /** 0 ragged .. 1 smooth */ work: number }
export const B = { known: [] as string[], doughs: [] as Dough[], /** how many of each recipe came out of the oven */ made: {} as Record<string, number>, /** the day Bettony wrote, and the day she could have; -1 for not yet */ wrote: -1, since: -1, /** her flour has been found */ gift: false, /** bakes sold, of any kind */ sold: 0, /** the jar by the range: what it is called, when it was begun, and when it last had flour, in game hours */ jar: null as { name: string; begun: number; fed: number } | null, /** who has asked for what, how many, by which day; and the day somebody last asked or was served */ order: null as { who: string; r: string; n: number; day: number } | null, asked: -9 }
/** A starter is ready after a day. Left alone for four it goes to sleep, and a spoon of flour wakes it. It cannot die. */
export const JAR = 24, NAP = 96
export const now = (c: Ctx) => c.clock.day * 24 + c.clock.hour
export const knows = (id: string) => B.known.includes(id) || !!RECIPES.find(r => r.id === id)?.start
export const learn = (id: string) => { if (knows(id)) return false; B.known.push(id); return true }
export const ready = (c: Ctx, d: Dough) => now(c) - d.at >= (RECIPES.find(r => r.id === d.r)?.prove ?? 0)
export const initBake = (c: Ctx) => c.save.slice('bake', { save: () => ({ known: B.known, doughs: B.doughs, made: B.made, wrote: B.wrote, since: B.since, gift: B.gift, sold: B.sold, jar: B.jar, order: B.order, asked: B.asked }), load: d => { B.known = d.known ?? []; B.doughs = (d.doughs ?? []).filter((q: Dough) => RECIPES.some(r => r.id === q.r)); B.made = d.made ?? {}; B.wrote = d.wrote ?? -1; B.since = d.since ?? -1; B.gift = !!d.gift; B.sold = d.sold ?? 0; B.jar = d.jar ?? null; B.order = RECIPES.some(r => r.id === d.order?.r) ? d.order : null; B.asked = d.asked ?? -9 } })
