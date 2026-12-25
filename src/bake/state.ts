/** What the baker knows, and what is under a cloth. */
import type { Ctx } from '../core/types.ts'
import { RECIPES } from './recipes.ts'
export interface Dough { r: string; fills: string[]; /** game hours since the beginning, when it was covered */ at: number; /** 0 ragged .. 1 smooth */ work: number }
export const B = { known: [] as string[], doughs: [] as Dough[], /** how many of each recipe came out of the oven */ made: {} as Record<string, number> }
export const now = (c: Ctx) => c.clock.day * 24 + c.clock.hour
export const knows = (id: string) => B.known.includes(id) || !!RECIPES.find(r => r.id === id)?.start
export const learn = (id: string) => { if (knows(id)) return false; B.known.push(id); return true }
export const ready = (c: Ctx, d: Dough) => now(c) - d.at >= (RECIPES.find(r => r.id === d.r)?.prove ?? 0)
export const initBake = (c: Ctx) => c.save.slice('bake', { save: () => ({ known: B.known, doughs: B.doughs, made: B.made }), load: d => { B.known = d.known ?? []; B.doughs = (d.doughs ?? []).filter((q: Dough) => RECIPES.some(r => r.id === q.r)); B.made = d.made ?? {} } })
