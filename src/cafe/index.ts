import { dev } from '../core/dev.ts'
import { tearoom } from '../explore/places/tearoom.ts'
import type { Ctx, System } from '../core/types.ts'
import { counterTest, counterTick, pictures, prepare } from './counter.ts'
import { pourTest } from './cup/pour.ts'
import { pullTest } from './bar/pull.ts'
import { steamTest } from './bar/steam.ts'
import { whiskTest } from './bowl/whisk.ts'
import { bakeTest } from './dough/bake.ts'
import { tartTest } from './tart/bake.ts'
import { mixTest } from './glass/mix.ts'
import { MENU, MENUS } from './menu/recipes.ts'
import { openJar, openMenu, openTart, openBake, openCoffee, openHoney, openMatcha, openMilk, openPour } from './drink.ts'
import { cafeGuests, heard, fill, hand, lease, openBack, restoreTearoom, setupTearoom, tearoomTick, welcome, whyNot } from './tearoom.ts'
import { atWork, newHelp, share } from './help.ts'
import { canMake, make, openStand, show } from './pastry.ts'
import { orderOf, PAIRS } from './regulars.ts'
import { bodies } from '../shop/folk.ts'
import { person, S } from '../shop/state.ts'
import { leads } from '../core/leads.ts'
import { C, initCafe } from './state.ts'
export { openCoffee, openMatcha, openPour }
/** The counter is made ready while you walk up to it. Tests step the game by hand and ask for it with &warm. */
const QS = new URLSearchParams(location.search), WARM = !QS.has('test') || QS.has('warm'); let ahead = false
export const cafeTest = { C, leads, pictures, /** which step is up */ where: () => counterTest?.root.isConnected ? counterTest.on : '', shop: S, who: (id: string) => { const b = bodies.find(b => b.v.id === id)!; return { busy: b.busy, inside: b.inside, at: b.stop?.at, x: b.pos.x, z: b.pos.z } }, heard, newHelp, get door() { return tearoom.door }, openTart, get tart() { return tartTest }, orderOf, PAIRS, openBake, get bake() { return bakeTest }, openPour, openMenu, openJar, get mix() { return mixTest }, openCoffee, openMilk, openMatcha, openHoney, openBack, lease, welcome, whyNot, hand, fill, canMake, make, openStand, show, person, guests: cafeGuests, atWork, share, get whisk() { return whiskTest }, get steam() { return steamTest }, get counter() { return counterTest }, get pour() { return pourTest }, get pull() { return pullTest } }
export const cafeSystems: System[] = [{
  name: 'cafe',
  setup(ctx) {
    initCafe(ctx, restoreTearoom); setupTearoom(ctx); (window as unknown as { __cafe?: unknown }).__cafe = cafeTest
    dev({ group: 'Cafe', label: 'The tearoom', find: 'lease open customers guests sign tins pantry money busy', state: () => C.leased ? `${C.open ? 'Open' : 'Closed'}, ${C.served} served` : 'To let', actions: {
      'Open now': c => { lease(c); C.open = true; const d = tearoom.terrace; if (c.space.id === 'world') c.player.teleport(d.x + 1.5, d.z - 3, Math.PI) }, 'A guest': c => { lease(c, false); C.open = true; welcome(c, undefined, true) }, 'Two who should talk': c => { lease(c, false); C.open = true; const p = PAIRS.find(p => p.when() && !C.told.includes('pair:' + p.id)); if (!p) { c.ui.toast('Nobody has anything to settle yet: hear more of their stories first.', { kind: 'info' }); return } for (const id of p.two) { const no = whyNot(c, id); welcome(c, id, true); if (no) c.ui.toast(no, { kind: 'info' }) } }, 'Busy morning': c => { lease(c, false); C.open = true; for (let i = 0; i < 5; i++) welcome(c, undefined, true) }, 'Help: Bettony': c => { lease(c, false); C.help = newHelp('bettony', 0); C.open = true }, 'Help: Wick': c => { lease(c, false); C.help = newHelp('wick', 0); C.open = true }, 'Help: Osric': c => { lease(c, false); C.help = newHelp('osric', 0); C.open = true }, 'Help: Barnaby': c => { lease(c, false); C.help = newHelp('barnaby', 0); C.open = true }, 'Nobody helps': () => { C.help = null }, 'Fill the stand': () => { C.bakes = { loaf: 6, bun: 6, tart: 6, cake: 6 }; C.baked = 1; show() }, 'Fill the tins': () => { C.beans = C.tea = C.milk = 40 },
      Reset: () => { Object.assign(C, { leased: false, open: false, notice: false, rich: -1, wrote: -1, beans: 0, tea: 0, milk: 0, served: 0, taken: 0, guests: {}, help: null }); tearoom.setOpen(false) } } },
      { group: 'Cafe', label: 'A coffee, from the beans', find: 'espresso grinder tamp machine shot', actions: { Make: c => { void openCoffee(c) } } },
      { group: 'Cafe', label: 'From the slate', find: 'americano latte iced cold brew cortado cappuccino long black drink', actions: { ...Object.fromEntries(MENUS.map(id => [MENU[id].name, (c: Ctx) => { void openMenu(c, id) }])), 'The cold jar': c => { void openJar(c) }, 'All of it known': () => { C.served = Math.max(C.served, 40) }, 'Jar ready now': c => { C.brew = { day: Math.floor(c.clock.day) - 2, cups: 6 } } } },
      { group: 'Cafe', label: 'A bowl of matcha', find: 'tea whisk sieve kettle green', actions: { Whisk: c => { void openMatcha(c) } } },
      { group: 'Cafe', label: 'Buns, by hand', find: 'bake dough knead oven bread', actions: { Bake: c => { void openBake(c) } } },
      { group: 'Cafe', label: 'A tart, by hand', find: 'bake pastry fruit', actions: { Strawberry: c => { void openTart(c, 'strawberry') }, Apple: c => { void openTart(c, 'apple') }, Bilberry: c => { void openTart(c, 'blueberry') } } },
      { group: 'Cafe', label: 'Milk under the steam', find: 'foam froth steam wand jug', actions: { Steam: c => { void openMilk(c) } } },
      { group: 'Cafe', label: 'The cup', find: 'latte art milk pour matcha foam', state: () => `${C.poured} poured`, actions: { 'Perfect milk': c => { void openPour(c) }, 'Stiff foam': c => { void openPour(c, { dark: 0.1, foam: 0.95 }) }, 'Thin milk': c => { void openPour(c, { dark: -0.2, foam: 0.05 }) }, Matcha: c => { void openPour(c, { dark: 0, foam: 0.5, matcha: true }) } } })
  },
  update(ctx, dt) { counterTick(dt); if (!ahead && WARM && ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - tearoom.terrace.x, ctx.player.position.z - tearoom.terrace.z) < 40) { ahead = true; prepare(ctx, ['macro', 'bar', 'cup', 'glass', 'bowl', 'tart', 'dough']) } tearoomTick(ctx, dt) },
}]
