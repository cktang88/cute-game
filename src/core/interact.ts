import type { Ctx, Interactable, System } from './types.ts'
import { leads } from './leads.ts'
/** Where the jobs under way want something done: a thing there is offered before a flower beside it. */
let jobs: { x: number; z: number; space: string }[] = []
leads.watch(() => { jobs = leads.list('open').concat(leads.now ?? []).flatMap(l => l.spot && !l.spot.r ? [{ x: l.spot.x, z: l.spot.z, space: l.spot.space ?? 'world' }] : []) })
/** For a scene that wants some prompts gone for a while. Set `hides`, and set it back to null. */
export const quiet: { hides: null | ((i: Interactable) => boolean) } = { hides: null }
/** Picks the best interactable in range and runs it. The UI stream draws the prompt from `current`. */
export const interaction = { current: null as Interactable | null, label: '', progress: 0, busy: false, /** only words, no key */ tells: false }
/** Run a step too far and the prompt stays: what was shown last can still be used a little beyond its own reach, whatever way one faces, as long as nothing else is in reach. `at`: the small thing one is about to stop at, for whoever moves the player. */
export const late = { on: true, more: 0.9, most: 2.3, at: null as Interactable | null }
let spent = false
/** What the key went down on. A hold only counts there, so a key held while walking never starts something else. */
let pressedOn: Interactable | null = null
/** Swing, boat, lavender table: the press that lets go of one of them is used up, and does not sit you on the bench beside it. */
let wasCarried = false
export const interactSystem: System = {
  name: 'interact',
  update(ctx: Ctx, dt) {
    const p = ctx.player.position; let best: Interactable | null = null, bs = -Infinity, label = ''
    // the one thing nearest to where a job is to be done, not all that grows around it
    let wanted: Interactable | null = null, wd = 2.2
    for (const j of jobs) if (j.space === ctx.space.id && Math.hypot(j.x - p.x, j.z - p.z) < 5) for (const i of ctx.interactables) { if (i.space !== j.space || (i.priority ?? 0) < 0) continue; const d = Math.hypot(j.x - i.position.x, j.z - i.position.z); if (d < wd && Math.hypot(i.position.x - p.x, i.position.z - p.z) <= i.radius && !quiet.hides?.(i) && i.prompt()) { wd = d; wanted = i } }
    if (!ctx.input.locked && !ctx.ui.openPanel && ctx.player.state !== 'action') for (const i of ctx.interactables) {
        if (quiet.hides?.(i)) continue
      if (i.space !== ctx.space.id) continue
      const dx = i.position.x - p.x, dz = i.position.z - p.z, d = Math.hypot(dx, dz)
      const over = d > i.radius; if (over && !(late.on && i === interaction.current && d < Math.min(i.radius + late.more, late.most)) || Math.abs(i.position.y - p.y) > 3.5) continue
      const facing = d < 0.3 ? 1 : (dx * Math.sin(ctx.player.yaw) + dz * Math.cos(ctx.player.yaw)) / d
      const s = (i.priority ?? 0) * 10 - d + facing * 0.9 - (over ? 100 : 0)
      /* only over what merely stands nearer. A thing of 1 or more has its place in the order already, and what somebody has put before it stays before it: the bucket beside the rod */ const s1 = i === wanted && (i.priority ?? 0) < 1 ? s + 9 : s
      if (s1 <= bs) continue
      const t = i.prompt(); if (t) { best = i; bs = s1; label = t }
    }
    if (best !== interaction.current) interaction.progress = 0
    interaction.current = best; interaction.label = label; late.at = late.on && best && best.radius < late.most ? best : null
    const begin = (i: Interactable) => { if (i.turn !== false) ctx.player.turnTo(i.position); i.interact() } // whoever uses a thing looks at it
    const down = ctx.input.down('interact'); if (!down) { spent = false; pressedOn = null; interaction.progress = 0 }
    const carried = !!ctx.player.carried; if (wasCarried && !carried && down) spent = true; wasCarried = carried
    if (ctx.input.pressed('interact')) pressedOn = best
    interaction.tells = !!best?.tells?.(); if (!best || spent || interaction.tells) return
    if (best.hold) { if (down && pressedOn === best && (interaction.progress += dt / best.hold) >= 1) { spent = true; interaction.progress = 0; begin(best) } }
    else if (ctx.input.pressed('interact')) { spent = true; begin(best) }
  },
}
