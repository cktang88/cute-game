import { BETTONY, OSRIC, TILLY } from './a.ts'
import { DORRIT, FENNIMORE, MARLOW, NETTLE } from './b.ts'
import { BARNABY, ISOLDE, SABLE, WICK } from './c.ts'
import type { Villager } from './types.ts'
export const PEOPLE: Villager[] = [TILLY, OSRIC, BETTONY, NETTLE, FENNIMORE, DORRIT, MARLOW, BARNABY, ISOLDE, SABLE, WICK]
export const who = (id: string) => PEOPLE.find(p => p.id === id)!
