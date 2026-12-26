/** How the tearoom is come by, said plainly (docs/refs/guidance.md): Bettony writes once it can nearly be paid for, and the steps lead to the first cup served. */
import type { Ctx } from '../core/types.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { tearoom, type Seat } from '../explore/places/tearoom.ts'
import { S, rolling } from '../shop/state.ts'
import { STALL } from '../shop/trade.ts'
import { C } from './state.ts'
const NEAR = 100
export function setupLead(ctx: Ctx, price: number, guests: () => { phase: string; seat: Seat }[]) {
  const door = (): Spot => ({ x: tearoom.door.x, z: tearoom.door.z - 1 }), terrace = (): Spot => ({ x: tearoom.terrace.x, z: tearoom.terrace.z })
  leads.add({
    id: 'cafe', title: 'The empty tearoom', who: 'Bettony',
    letter: `That tearoom on the green's still to let, pet, the one by the fountain with the striped awning. A hundred and twenty petals and it's yours, and there's coffee left in the tins.\nEverybody here can drink a cup and nobody can make one. There's a notice on the door. Go and read it.`,
    status: () => C.served ? 'done' : C.leased || C.notice ? 'open' : C.wrote >= 0 ? 'new' : 'hidden', at: door,
    steps: (): Step[] => {
      const n = ctx.inventory.petals, g = guests().find(g => g.phase === 'wait')
      return [
        { text: 'Read the notice on the tearoom', done: C.notice || C.leased, at: door() },
        n >= price || C.leased ? { text: 'Take the tearoom on at the door', done: C.leased, at: door() } : { text: 'Earn petals for the tearoom', count: `${n} of ${price}`, done: false, at: { x: STALL.x, z: STALL.z } },
        ...(!C.leased ? [] : [
          { text: 'Go in and fill the tins', done: C.beans > 0 && C.tea > 0 && C.milk > 0, at: door() },
          { text: 'Go in and turn the sign to open', done: C.open, at: door() },
          { text: 'Wait on the terrace for a guest', done: !!g, at: terrace() },
          { text: 'Make their drink and serve it', done: false, at: g ? { x: g.seat.x, z: g.seat.z } : terrace() },
        ])]
    },
  })
}
/** One letter a morning for everybody: the story's own come first, at seven. After a day of waiting this one goes out all the same. */
export function leadTick(ctx: Ctx) {
  if (C.wrote >= 0 || C.leased || C.notice || !rolling() || ctx.inventory.petals < NEAR && C.rich < 0) return
  const D = Math.floor(ctx.clock.day), H = ctx.clock.hour; if (C.rich < 0) C.rich = D
  if (H < 7.5 || H > 21 || ctx.ui.openPanel || S.mailDay >= D && D <= C.rich) return
  C.wrote = S.mailDay = D; leads.refresh(); ctx.save.write()
}
