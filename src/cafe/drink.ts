import type { Ctx } from '../core/types.ts'
import type { Verb } from './rail.ts'
import { openCounter, prepare, type Counter, type Picture, type Want } from './counter.ts'
import { pour, type Made, type Poured } from './cup/pour.ts'
import { pull, type Pulled } from './bar/pull.ts'
import { whisk, type Whisked } from './bowl/whisk.ts'
import { tart, type Tart } from './tart/bake.ts'
import { bake, type Baked } from './dough/bake.ts'
import { steam, type Steamed } from './bar/steam.ts'
import { macro } from './film/macro.ts'
import { mix, type Mixed } from './glass/mix.ts'
import { MENU, type MenuId } from './menu/recipes.ts'
import { C, ready } from './state.ts'
export interface Drink { /** from the slate, if it was not simply a coffee */ menu?: MenuId; mixed?: Mixed; kind: 'coffee' | 'matcha' | 'milk'; /** none if it was drunk from the bowl as it is */ art?: Poured; tea?: Whisked; shot?: Pulled; milk?: Steamed }
const SHOT: Verb[] = ['Beans', 'Grind', 'Press', 'Pull'], steaming = (c: Counter) => { c.at('Steam'); return steam(c) }, pouring = (m: Made) => (c: Counter) => { c.at('Pour'); return pour(m)(c) }
/** Which pictures a drink goes through, to have them ready in time. */
export const needs = (kind: Drink['kind'], milk: boolean, menu?: MenuId): Picture[] => { if (menu) { const m = MENU[menu]; return [...(m.shot ? ['macro', 'bar'] as const : m.steam ? ['bar'] as const : []), m.glass ? 'glass' : 'cup'] } return kind === 'matcha' ? milk ? ['bowl', 'bar', 'cup'] : ['bowl'] : kind === 'milk' ? ['bar', 'cup'] : milk ? ['macro', 'bar', 'cup'] : ['macro', 'bar'] }
/** Beans one time, ground coffee the next. */
const opening = () => macro((C.seen.beans ?? 0) > (C.seen.dust ?? 0) ? 'dust' : 'beans', 1.1, C.roast)
/** Only the milk, with everything before it already done. */
export async function openPour(ctx: Ctx, made: Made = { dark: 0, foam: 0.5 }): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, made.matcha ? 'Matcha' : 'The cup', () => r(out)); void c.run(pour(made)).then(art => { out = { kind: made.matcha ? 'matcha' : 'coffee', art }; c.close() }) })
}
const withMilk = (dark: number, s: Steamed): Made => ({ dark, foam: s.milk.air, froth: s.milk.coarse })
/** The steam and the pour, for practice. */
export async function openMilk(ctx: Ctx): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Milk', () => r(out)); void (async () => { c.rail(['Steam', 'Pour']); const milk = await c.run(steaming), art = await c.run(pouring(withMilk(0, milk))); out = { kind: 'coffee', art, milk }; c.close() })() })
}
/** A coffee from the beans on. Closing the panel at any point just puts it down: nothing is used up. */
export async function openCoffee(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Coffee', () => r(out), want); prepare(ctx, needs('coffee', want?.milk !== false)); void (async () => { c.rail(want?.milk === false ? SHOT : [...SHOT, 'Steam', 'Pour']); c.at('Beans'); if (ready.shot !== Math.floor(ctx.clock.day)) await c.run(opening()); const shot = await c.run(pull); if (want?.milk === false) { out = { kind: 'coffee', shot }; c.close(); return } const milk = await c.run(steaming), art = await c.run(pouring(withMilk(shot.dark, milk))); out = { kind: 'coffee', shot, milk, art }; c.close() })() })
}
/** Matcha: sifted, whisked, and then either left alone or taken on to the milk. */
export async function openMatcha(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Matcha', () => r(out), want); prepare(ctx, needs('matcha', want?.milk !== false)); void (async () => { c.rail(want?.milk === false ? ['Scoop', 'Sift', 'Water', 'Whisk'] : ['Scoop', 'Sift', 'Water', 'Whisk', 'Steam', 'Pour']); const tea = await c.run(whisk); if (!tea.latte) { out = { kind: 'matcha', tea }; c.close(); return } const milk = await c.run(steaming), art = await c.run(pouring({ ...withMilk(Math.min(0.35, tea.tea.thick * 0.5 - tea.tea.cover * 0.2), milk), matcha: true })); out = { kind: 'matcha', tea, milk, art }; c.close() })() })
}
/** Hot milk with honey, for people who ought to be asleep. */
export async function openHoney(ctx: Ctx, want: Want | null = null): Promise<Drink | null> {
  let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, 'Milk and honey', () => r(out), want); prepare(ctx, needs('milk', true)); void (async () => { c.rail(['Steam', 'Pour']); const milk = await c.run(steaming), art = await c.run(pouring({ ...withMilk(0, milk), honey: true })); out = { kind: 'milk', milk, art }; c.close() })() })
}
/** A tray of buns, from the flour on. */
export async function openBake(ctx: Ctx): Promise<Baked | null> {
  let out: Baked | null = null; return new Promise(r => { const c = openCounter(ctx, 'Buns', () => r(out)); void c.run(bake).then(b => { out = b; c.close() }) })
}
/** A tart with that fruit on it. */
export async function openTart(ctx: Ctx, fruit: string): Promise<Tart | null> {
  let out: Tart | null = null; return new Promise(r => { const c = openCounter(ctx, 'Tart', () => r(out)); void c.run(tart(fruit)).then(b => { out = b; c.close() }) })
}
/** Anything else on the slate: the shot and the milk if it wants them, then the glass. */
export async function openMenu(ctx: Ctx, id: MenuId, want: Want | null = null): Promise<Drink | null> {
  const m = MENU[id]; let out: Drink | null = null; return new Promise(r => { const c = openCounter(ctx, m.name, () => r(out), { ...want, milk: m.steam, glass: !!m.glass }); prepare(ctx, needs('coffee', m.steam, id)); void (async () => {
    let shot: Pulled | undefined, milk: Steamed | undefined, art: Poured | undefined, mixed: Mixed | undefined; c.rail([...(m.shot ? SHOT : []), ...(m.steam ? ['Steam' as Verb] : []), m.glass ? 'Mix' : 'Pour']); if (m.shot) { c.at('Beans'); if (ready.shot !== Math.floor(ctx.clock.day)) await c.run(opening()); shot = await c.run(pull) } if (m.steam) milk = await c.run(steaming)
    c.at('Mix'); if (m.glass) mixed = await c.run(mix(id)); else art = await c.run(pouring({ ...withMilk(shot?.dark ?? 0, milk!), foam: Math.max(0.72, milk!.milk.air) })); C.made[id] = (C.made[id] ?? 0) + 1; out = { kind: m.tea ? 'matcha' : 'coffee', menu: id, shot, milk, art, mixed }; c.close() })() })
}
/** The jar for tomorrow. True if it was filled. */
export async function openJar(ctx: Ctx): Promise<boolean> { let ok = false; return new Promise(r => { const c = openCounter(ctx, 'The cold jar', () => r(ok)); void c.run(mix('jar')).then(() => { ok = true; c.close() }) }) }
