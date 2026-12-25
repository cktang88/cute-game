import type { Ctx } from '../core/types.ts'
import { openCounter } from './counter.ts'
import { pour, type Made, type Poured } from './cup/pour.ts'
import { pull, type Pulled } from './bar/pull.ts'
import { steam, type Steamed } from './bar/steam.ts'
export interface Drink { kind: 'coffee' | 'matcha'; art: Poured; shot?: Pulled; milk?: Steamed }
/** Only the milk, with everything before it already done. */
export async function openPour(ctx: Ctx, made: Made = { dark: 0, foam: 0.5 }): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, made.matcha ? 'Matcha' : 'The cup', () => r(out)); void c.run(pour(made)).then(art => { out = { kind: made.matcha ? 'matcha' : 'coffee', art }; c.close() }) })
}
const withMilk = (dark: number, s: Steamed): Made => ({ dark, foam: s.milk.air, froth: s.milk.coarse })
/** The steam and the pour, for practice. */
export async function openMilk(ctx: Ctx): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Milk', () => r(out)); void (async () => { const milk = await c.run(steam), art = await c.run(pour(withMilk(0, milk))); out = { kind: 'coffee', art, milk }; c.close() })() })
}
/** A coffee from the beans on. Closing the panel at any point just puts it down. */
export async function openCoffee(ctx: Ctx): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Coffee', () => r(out)); void (async () => { const shot = await c.run(pull), milk = await c.run(steam), art = await c.run(pour(withMilk(shot.dark, milk))); out = { kind: 'coffee', art, shot, milk }; c.close() })() })
}
