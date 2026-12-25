import { dev } from '../core/dev.ts'
import type { System } from '../core/types.ts'
import { openPour, pourTest, pourTick } from './cup/pour.ts'
import { C, initCafe } from './state.ts'
export { openPour }
export const cafeTest = { C, openPour, get pour() { return pourTest } }
export const cafeSystems: System[] = [{
  name: 'cafe',
  setup(ctx) {
    initCafe(ctx, () => {}); (window as unknown as { __cafe?: unknown }).__cafe = cafeTest
    dev({ group: 'Cafe', label: 'The cup', find: 'latte art espresso milk pour matcha foam', state: () => `${C.poured} poured`, actions: { 'Perfect milk': c => { void openPour(c) }, 'Stiff foam': c => { void openPour(c, { dark: 0.1, foam: 0.95 }) }, 'Thin milk': c => { void openPour(c, { dark: -0.2, foam: 0.05 }) }, Matcha: c => { void openPour(c, { dark: 0, foam: 0.5, matcha: true }) } } })
  },
  update(_ctx, dt) { pourTick(dt) },
}]
