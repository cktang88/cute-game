import { dev } from '../core/dev.ts'
import type { System } from '../core/types.ts'
import { counterTest, counterTick } from './counter.ts'
import { pourTest } from './cup/pour.ts'
import { pullTest } from './bar/pull.ts'
import { steamTest } from './bar/steam.ts'
import { whiskTest } from './bowl/whisk.ts'
import { openCoffee, openMatcha, openMilk, openPour } from './drink.ts'
import { C, initCafe } from './state.ts'
export { openCoffee, openMatcha, openPour }
export const cafeTest = { C, openPour, openCoffee, openMilk, openMatcha, get whisk() { return whiskTest }, get steam() { return steamTest }, get counter() { return counterTest }, get pour() { return pourTest }, get pull() { return pullTest } }
export const cafeSystems: System[] = [{
  name: 'cafe',
  setup(ctx) {
    initCafe(ctx, () => {}); (window as unknown as { __cafe?: unknown }).__cafe = cafeTest
    dev({ group: 'Cafe', label: 'A coffee, from the beans', find: 'espresso grinder tamp machine shot', actions: { Make: c => { void openCoffee(c) } } },
      { group: 'Cafe', label: 'A bowl of matcha', find: 'tea whisk sieve kettle green', actions: { Whisk: c => { void openMatcha(c) } } },
      { group: 'Cafe', label: 'Milk under the steam', find: 'foam froth steam wand jug', actions: { Steam: c => { void openMilk(c) } } },
      { group: 'Cafe', label: 'The cup', find: 'latte art milk pour matcha foam', state: () => `${C.poured} poured`, actions: { 'Perfect milk': c => { void openPour(c) }, 'Stiff foam': c => { void openPour(c, { dark: 0.1, foam: 0.95 }) }, 'Thin milk': c => { void openPour(c, { dark: -0.2, foam: 0.05 }) }, Matcha: c => { void openPour(c, { dark: 0, foam: 0.5, matcha: true }) } } })
  },
  update(_ctx, dt) { counterTick(dt) },
}]
