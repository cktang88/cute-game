import type { Ctx } from '../core/types.ts'
import { openCounter } from './counter.ts'
import { pour, type Made, type Poured } from './cup/pour.ts'
import { pull, type Pulled } from './bar/pull.ts'
export interface Drink { kind: 'coffee' | 'matcha'; art: Poured; shot?: Pulled }
/** Only the milk, with everything before it already done. */
export async function openPour(ctx: Ctx, made: Made = { dark: 0, foam: 0.5 }): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, made.matcha ? 'Matcha' : 'The cup', () => r(out)); void c.run(pour(made)).then(art => { out = { kind: made.matcha ? 'matcha' : 'coffee', art }; c.close() }) })
}
/** A coffee from the beans on. Closing the panel at any point just puts it down. */
export async function openCoffee(ctx: Ctx): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Coffee', () => r(out)); void (async () => { const shot = await c.run(pull), art = await c.run(pour({ dark: shot.dark, foam: 0.5 })); out = { kind: 'coffee', art, shot }; c.close() })() })
}
