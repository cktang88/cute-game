/** What cannot be had yet, and how to come by it: pieces from a land nobody has been to, pieces and rooms that cost more than you have. No refusal without a direction. */
import { settings } from '../core/settings.ts'
import type { Ctx } from '../core/types.ts'
import { found } from '../explore/state.ts'
import { hints } from '../shop/jewelry/bench.ts'
import type { Hint } from '../shop/unlock.ts'
import { WIDE, land } from '../world/lands.ts'
import { poi } from '../world/layout.ts'
import { FURN } from './items/index.ts'
/** Where the things builders ask for lie about, and how petals are come by. */
export const WAYS: Record<string, string> = { petals: 'Petals come from your stall on the green, from orders on the notice board there, from looking after guests in the tearoom, and from Nettle, who buys most things.', driftwood: 'Driftwood lies along the water.', riverstone: 'River stones lie on the banks.', feather: 'Feathers lie in the meadows, more of them near the woods.', silver: 'Silver is sold from Nettle\'s cart, and shows in the rock at the seams.' }
/** Is it in the catalogue? 'no' while its land is still being built, 'shut' until somebody has been there. What is owned already is asked nothing. */
export const offered = (id: string): 'yes' | 'shut' | 'no' => FURN.get(id)!.from ? settings.dev ? 'yes' : FURN.get(id)!.from === 'sable' || WIDE ? 'shut' : 'no' : FURN.get(id)!.col !== 'Saltings' || settings.dev || found.has('saltings') ? 'yes' : WIDE ? 'shut' : 'no'
/** The bench's card in the house's hands: the words, and the place on the map. `leave` puts away what is open first. */
export function shutCard(ctx: Ctx, x: Pick<Hint, 'name' | 'note' | 'how'> & { spot: (NonNullable<Hint['spot']> & { name?: string }) | null }, pic = '', leave = () => ctx.ui.close()) {
  const c = hints.hintCard(ctx, { key: '', soon: false, step: '', title: '', ...x }, pic); c.classList.add('house-shut')
  if (x.spot) { const m = document.createElement('button'), s = x.spot; m.type = 'button'; m.className = 'btn small'; m.textContent = 'Show me on the map'; m.onclick = () => { ctx.audio.play('ui-click'); leave(); ctx.events.emit('map:show', { x: s.x, z: s.z, name: s.name ?? x.name }) }; const r = document.createElement('div'); r.className = 'row'; r.append(m); c.append(r) }
  return c
}
export const green = () => { const v = poi('village'); return { x: v.x, z: v.z, name: 'The green: your stall, the notice board and Nettle\'s cart' } }
export function pieceCard(ctx: Ctx, id: string, leave: () => void) {
  const f = FURN.get(id)!
  if (f.from === 'sable') return shutCard(ctx, { name: f.name, note: f.desc, how: `Sable sells it, for ${f.price} petals. Talk to her and ask about the garden.`, spot: { x: 93.9, z: 113.65, name: 'Sable\'s wall' } }, id, leave)
  if (f.from) return shutCard(ctx, { name: f.name, note: f.desc, how: `The weaver on the Saltings sells it, for ${f.price} petals. The baskets stand on a plank by the seat, with a tin beside them.`, spot: { x: 354.4, z: 500.2, name: 'The weaver\'s place' } }, id, leave)
  if (offered(id) === 'shut') { const l = land('saltings'); return shutCard(ctx, { name: f.name, note: f.desc, how: 'It is made of driftwood from the Saltings, the shore to the south of the valley. Go there once, and the whole set is yours to order.', spot: { x: l.x, z: l.z, name: 'The Saltings' } }, id, leave) }
  return shutCard(ctx, { name: f.name, note: f.desc, how: `${f.price} petals. You are ${f.price - ctx.inventory.petals} short. ${WAYS.petals}`, spot: green() }, id, leave)
}
