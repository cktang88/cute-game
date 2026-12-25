import type { Ctx } from '../core/types.ts'
import { openCounter, type Want } from './counter.ts'
import { pour, type Made, type Poured } from './cup/pour.ts'
import { pull, type Pulled } from './bar/pull.ts'
import { whisk, type Whisked } from './bowl/whisk.ts'
import { tart, type Tart } from './tart/bake.ts'
import { bake, type Baked } from './dough/bake.ts'
import { steam, type Steamed } from './bar/steam.ts'
export interface Drink { kind: 'coffee' | 'matcha' | 'milk'; /** none if it was drunk from the bowl as it is */ art?: Poured; tea?: Whisked; shot?: Pulled; milk?: Steamed }
/** Only the milk, with everything before it already done. */
export async function openPour(ctx: Ctx, made: Made = { dark: 0, foam: 0.5 }): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, made.matcha ? 'Matcha' : 'The cup', () => r(out)); void c.run(pour(made)).then(art => { out = { kind: made.matcha ? 'matcha' : 'coffee', art }; c.close() }) })
}
const withMilk = (dark: number, s: Steamed): Made => ({ dark, foam: s.milk.air, froth: s.milk.coarse })
/** The steam and the pour, for practice. */
export async function openMilk(ctx: Ctx): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Milk', () => r(out)); void (async () => { const milk = await c.run(steam), art = await c.run(pour(withMilk(0, milk))); out = { kind: 'coffee', art, milk }; c.close() })() })
}
/** A coffee from the beans on. Closing the panel at any point just puts it down: nothing is used up. */
export async function openCoffee(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Coffee', () => r(out), want); void (async () => { const shot = await c.run(pull); if (want?.milk === false) { out = { kind: 'coffee', shot }; c.close(); return } const milk = await c.run(steam), art = await c.run(pour(withMilk(shot.dark, milk))); out = { kind: 'coffee', shot, milk, art }; c.close() })() })
}
/** Matcha: sifted, whisked, and then either left alone or taken on to the milk. */
export async function openMatcha(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Matcha', () => r(out), want); void (async () => { const tea = await c.run(whisk); if (!tea.latte) { out = { kind: 'matcha', tea }; c.close(); return } const milk = await c.run(steam), art = await c.run(pour({ ...withMilk(Math.min(0.35, tea.tea.thick * 0.5 - tea.tea.cover * 0.2), milk), matcha: true })); out = { kind: 'matcha', tea, milk, art }; c.close() })() })
}
/** Hot milk with honey, for people who ought to be asleep. */
export async function openHoney(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Milk and honey', () => r(out), want); void (async () => { const milk = await c.run(steam), art = await c.run(pour({ ...withMilk(0, milk), honey: true })); out = { kind: 'milk', milk, art }; c.close() })() })
}
/** A tray of buns, from the flour on. */
export async function openBake(ctx: Ctx): Promise<Baked | null> {
  let out: Baked | null = null; return new Promise(r => { const c = openCounter(ctx, 'Buns', () => r(out)); void c.run(bake).then(b => { out = b; c.close() }) })
}
/** A tart with that fruit on it. */
export async function openTart(ctx: Ctx, fruit: string): Promise<Tart | null> {
  let out: Tart | null = null; return new Promise(r => { const c = openCounter(ctx, 'Tart', () => r(out)); void c.run(tart(fruit)).then(b => { out = b; c.close() }) })
}
