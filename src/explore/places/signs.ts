// The six signs, cut long ago into round stones at six places of the valley. Ornament, until the first of them is learnt out in the wide country: then they can be read.
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround } from '../../world/flora/api.ts'
import { Place, rgb } from '../kit.ts'
import { annulus, carveFlat, living, PALE, type SignId, SIGNS, SIGN_IDS } from '../makers.ts'
import { ease, over, part } from '../mend.ts'
import { glows } from '../fx.ts'
import { found } from '../state.ts'

/** Where each lies, and what it lies beside. */
const AT: Record<SignId, [x: number, z: number, beside: string]> = {
  water: [24.9, -128.6, 'the aqueduct'], seed: [-116.1, -93.2, 'the Old Mother'], stone: [-36, -182, 'the Listening Stones'],
  wind: [118.3, -171.5, 'the kites'], sun: [110.5, -165.4, 'the sundial'], star: [-148.3, -142.4, 'the crystals'],
}
const WAY: Record<SignId, string> = { star: 'north', wind: 'north-east', sun: 'east, and a little south', water: 'south', stone: 'south-west', seed: 'north-west' }
/** Learnt in the land it belongs to: `found` holds 'sign-water' and so on. */
export const knows = (id: SignId) => found.has('sign-' + id)
export const signsKnown = () => SIGN_IDS.filter(knows).length

export function signs(ctx: Ctx) {
  const halo = glows(SIGN_IDS.length), C = rgb('#54d6d8'); let host: Place | null = null; const spots: [number, number, number, () => number][] = []
  for (const [i, id] of SIGN_IDS.entries()) {
    const [x, z, beside] = AT[id], p = new Place(ctx, 'sign-' + id, x, z, 8500 + i * 11, 120, 60), b = p.b, S = SIGNS[id], R = 1.02, e = 1.1, gx = (p.h(e, 0) - p.h(-e, 0)) / 2 / e, gz = (p.h(0, e) - p.h(0, -e)) / 2 / e, G = Math.max(p.h(0, 0), (p.h(e, 0) + p.h(-e, 0)) / 2, (p.h(0, e) + p.h(0, -e)) / 2)
    clearGround(x, z, R + .35)
    // the stone: a round slab in a collar of small ones, a little above the turf, one edge sunk
    b.push(0, G + .05, 0, 0, -Math.atan(gz) + (p.r() - .5) * .03, Math.atan(gx) + (p.r() - .5) * .03); annulus(b, R + .03, R + .3, .015, .3, { n: 15, moss: .5 }); b.use('stone', PALE[i % 6], { moss: .03, v: .03 }); b.lathe([[0, -.3], [R, -.3], [R, .02], [R - .035, .05], [R - .1, .05], [R - .13, .035], [0, .035]], 0, 0, 0, 44); carveFlat(b, id, 0, .04, 0, R * .84, 'cut', { w: .05, col: '#6a6350' })
    const lit = living(part(p, 8501 + i * 11, q => carveFlat(q.b, id, 0, .046, 0, R * .84, 'glass', { em: .85, w: .043 }))); b.pop(); p.disc(0, 0, R + .28, (x, z) => G + .09 + gx * x + gz * z)
    let glow = knows(id) ? 1 : 0; lit.show(!!glow)
    p.use(0, G + .1, 0, 1.25, () => ctx.player.state === 'sit' ? null : knows(id) ? `Read the sign of ${S.name}` : 'Look at the old mark', () => {
      ctx.ui.toast(knows(id) ? `${S.name}. The ring is open to the ${WAY[id]}, and that way lies ${S.land}.` : signsKnown() ? `One of the Makers' signs, like the one you know. The ring is open to the ${WAY[id]}.` : `Somebody cut this into the stone by ${beside}, long ago, and with great care. The ring has a gap in it, to the ${WAY[id]}.`)
      if (!found.has('mark-' + id)) found.add('mark-' + id)
    }, -1)
    const wake = () => { glow = .01; lit.show(true); over(2.4, t => { glow = Math.max(.01, ease(t)) }) }
    p.movers.push(() => { if (knows(id) && !glow) wake(); else if (!knows(id) && glow) { glow = 0; lit.show(false) } })
    spots.push([x, G + .15, z, () => glow]); p.finish(); host ??= p
  }
  host!.attach(halo.mesh); halo.mesh.visible = true; const ox = host!.ox, oz = host!.oz
  host!.movers.push(c => { spots.forEach(([x, y, z, k], i) => halo.set(i, x - ox, y, z - oz, 1.7, C, k() * (.05 + .3 * c.clock.night))); halo.flush() })
  dev({ group: 'Puzzles', label: 'The six signs, in the valley', find: 'makers mark stone gap ring', state: () => `${signsKnown()} learnt`, actions: { ...Object.fromEntries(SIGN_IDS.map(id => [SIGNS[id].name, (c: Ctx) => c.player.teleport(AT[id][0], AT[id][1] + 2.2, Math.PI)])), 'Learn all': () => { for (const id of SIGN_IDS) found.add('sign-' + id) }, 'Forget all': () => { for (const id of SIGN_IDS) found.delete('sign-' + id) } } })
}
