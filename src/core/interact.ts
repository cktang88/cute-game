import type { Ctx, Interactable, System } from './types.ts'
import { leads } from './leads.ts'
/** Where the jobs under way want something done: a thing there is offered before a flower beside it. */
let jobs: { x: number; z: number; space: string }[] = []
leads.watch(() => { jobs = leads.list('open').concat(leads.now ?? []).flatMap(l => l.spot && !l.spot.r ? [{ x: l.spot.x, z: l.spot.z, space: l.spot.space ?? 'world' }] : []) })
/** For a scene that wants some prompts gone for a while. Set `hides`, and set it back to null. */
export const quiet: { hides: null | ((i: Interactable) => boolean) } = { hides: null }
/** Nothing is used through a wall. `house` is set by the house: is there an open way, straight, from one spot of the plan to the other. Whoever lists things near the player by hand asks `reaches` too. */
export const walls: { house: null | ((ax: number, az: number, bx: number, bz: number) => boolean) } = { house: null }
export const reaches = (i: Interactable, p: { x: number; z: number }) => i.space !== 'house' || !walls.house || walls.house(p.x, p.z, i.position.x, i.position.z)
/** Picks the best interactable in range and runs it. The UI stream draws the prompt from `current`. */
export const interaction = { current: null as Interactable | null, label: '', progress: 0, busy: false, /** only words, no key */ tells: false }
/** Run a step too far and the prompt stays: what was shown last can still be used a little beyond its own reach, whatever way one faces, as long as nothing else is in reach. `at`: the small thing one is about to stop at, for whoever moves the player. */
export const late = { on: true, more: 0.9, most: 2.3, at: null as Interactable | null }
/** The one rule of the prompt: a press does what the screen says at that moment, or nothing. True if `i` is what is shown and still says the same. For a click between two frames. */
export const shown = (i: Interactable) => interaction.current === i && !interaction.tells && !!interaction.label && i.prompt() === interaction.label
/** Things that somebody put further back on purpose than this (a whole fountain, a view) do not take a flower's key. */
const BUILT = -2
let spent = false
/** What the key went down on. A hold only counts there, so a key held while walking never starts something else. */
let pressedOn: Interactable | null = null
/** Swing, boat, lavender table: the press that lets go of one of them is used up, and does not sit you on the bench beside it. */
let wasCarried = false
export const interactSystem: System = {
  name: 'interact',
  update(ctx: Ctx, dt) {
    const p = ctx.player.position; let best: Interactable | null = null, bs = -Infinity, label = '', built: Interactable | null = null, us = -Infinity
    if (!ctx.input.locked && !ctx.ui.openPanel && ctx.player.state !== 'action') for (const i of ctx.interactables) {
        if (quiet.hides?.(i)) continue
      if (i.space !== ctx.space.id) continue
      const dx = i.position.x - p.x, dz = i.position.z - p.z, d = Math.hypot(dx, dz)
      const over = d > i.radius; if (over && !(late.on && i === interaction.current && d < Math.min(i.radius + late.more, late.most)) || Math.abs(i.position.y - p.y) > 3.5) continue
      const facing = d < 0.3 ? 1 : (dx * Math.sin(ctx.player.yaw) + dz * Math.cos(ctx.player.yaw)) / d
      const s = (i.priority ?? 0) * 10 - d + facing * 0.9 - (over ? 100 : 0)
      const near = !i.wild && d < 1.2 && s > us && (i.priority ?? 0) >= BUILT
      if (s <= bs && !near || !reaches(i, p)) continue
      const t = i.prompt(); if (!t) continue
      if (s > bs) { best = i; bs = s; label = t } if (near) { built = i; us = s }
    }
    // What grows wild gives way to the one thing nearest to where a job is to be done. Signs, beds and people keep the order they had.
    if (best?.wild) { let wd = 2.2, wanted: Interactable | null = null; for (const j of jobs) if (j.space === ctx.space.id && Math.hypot(j.x - p.x, j.z - p.z) < 5) for (const i of ctx.interactables) { if (i.space !== j.space || (i.priority ?? 0) < -0.3) continue; const d = Math.hypot(j.x - i.position.x, j.z - i.position.z); if (d < wd && Math.hypot(i.position.x - p.x, i.position.z - p.z) <= i.radius && Math.abs(i.position.y - p.y) <= 3.5 && !quiet.hides?.(i) && reaches(i, p) && i.prompt()) { wd = d; wanted = i } } if (wanted) { best = wanted; label = (wanted as Interactable).prompt()! } }
    // and to anything somebody made whose own place is right at the paws
    if (best?.wild && built) { best = built; label = built.prompt() ?? '' }
    const same = best === interaction.current && label === interaction.label // the choice above is made anew in the very frame of the press; if it has changed, the player has not seen it yet
    if (!same) { interaction.progress = 0; pressedOn = null }
    interaction.current = best; interaction.label = label; late.at = late.on && best && best.radius < late.most ? best : null
    const begin = (i: Interactable) => { if (i.turn !== false) ctx.player.turnTo(i.position); i.interact() } // whoever uses a thing looks at it
    const down = ctx.input.down('interact'); if (!down || ctx.input.pressed('interact')) { spent = false; pressedOn = null; interaction.progress = 0 }
    const carried = !!ctx.player.carried; if (wasCarried && !carried && down) spent = true; wasCarried = carried
    if (ctx.input.pressed('interact') && same) pressedOn = best
    interaction.tells = !!best?.tells?.(); if (!best || spent || interaction.tells) return
    if (best.hold) { if (down && pressedOn === best && (interaction.progress += dt / best.hold) >= 1) { spent = true; interaction.progress = 0; begin(best) } }
    else if (same && ctx.input.pressed('interact')) { spent = true; begin(best) }
  },
}
