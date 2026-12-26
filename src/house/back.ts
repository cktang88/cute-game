/** Giving furniture back to the catalogue: what was bought, when and for how much. Gifts and things made by hand are not in here, so they stay. */
import { home } from './home.ts'
/** On the day itself all of it comes back, afterwards two thirds. */
const LATER = 2 / 3
export const buy = (id: string, day: number, paid: number) => { (home.bought[id] ??= []).push([day, paid]) }
/** What the last one bought would bring today; null when none was. */
export function worth(id: string, day: number): { petals: number; full: boolean } | null { const b = home.bought[id]?.at(-1); return b ? { petals: b[0] === day ? b[1] : Math.floor(b[1] * LATER), full: b[0] === day } : null }
export function strike(id: string) { const l = home.bought[id]; l?.pop(); if (l && !l.length) delete home.bought[id] }
