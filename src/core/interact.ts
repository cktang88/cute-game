import type { Ctx, Interactable, System } from './types.ts'
/** For a scene that wants some prompts gone for a while. Set `hides`, and set it back to null. */
export const quiet: { hides: null | ((i: Interactable) => boolean) } = { hides: null }
/** Picks the best interactable in range and runs it. The UI stream draws the prompt from `current`. */
export const interaction = { current: null as Interactable | null, label: '', progress: 0, busy: false, /** only words, no key */ tells: false }
let spent = false
/** What the key went down on. A hold only counts there, so a key held while walking never starts something else. */
let pressedOn: Interactable | null = null
/** Swing, boat, lavender table: the press that lets go of one of them is used up, and does not sit you on the bench beside it. */
let wasCarried = false
export const interactSystem: System = {
  name: 'interact',
  update(ctx: Ctx, dt) {
    const p = ctx.player.position; let best: Interactable | null = null, bs = -Infinity, label = ''
    if (!ctx.input.locked && !ctx.ui.openPanel && ctx.player.state !== 'action') for (const i of ctx.interactables) {
        if (quiet.hides?.(i)) continue
      if (i.space !== ctx.space.id) continue
      const dx = i.position.x - p.x, dz = i.position.z - p.z, d = Math.hypot(dx, dz)
      if (d > i.radius || Math.abs(i.position.y - p.y) > 3.5) continue
      const facing = d < 0.3 ? 1 : (dx * Math.sin(ctx.player.yaw) + dz * Math.cos(ctx.player.yaw)) / d
      const s = (i.priority ?? 0) * 10 - d + facing * 0.9
      if (s <= bs) continue
      const t = i.prompt(); if (t) { best = i; bs = s; label = t }
    }
    if (best !== interaction.current) interaction.progress = 0
    interaction.current = best; interaction.label = label
    const begin = (i: Interactable) => { if (i.turn !== false) ctx.player.turnTo(i.position); i.interact() } // whoever uses a thing looks at it
    const down = ctx.input.down('interact'); if (!down) { spent = false; pressedOn = null; interaction.progress = 0 }
    const carried = !!ctx.player.carried; if (wasCarried && !carried && down) spent = true; wasCarried = carried
    if (ctx.input.pressed('interact')) pressedOn = best
    interaction.tells = !!best?.tells?.(); if (!best || spent || interaction.tells) return
    if (best.hold) { if (down && pressedOn === best && (interaction.progress += dt / best.hold) >= 1) { spent = true; interaction.progress = 0; begin(best) } }
    else if (ctx.input.pressed('interact')) { spent = true; begin(best) }
  },
}
