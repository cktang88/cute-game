/** What the player is pointing at: the free mouse, or the middle of the view once the mouse is caught. A pad, bare keys or a finger point at nothing, and then the nearest thing counts. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { look } from '../critters/input.ts'
import { padActive } from '../ui/hud.ts'

export const point = {
  mode: 'none' as 'none' | 'mouse' | 'centre',
  /** The aim, the view or the hero really moved this frame. While false, whatever was chosen stays chosen, however the camera breathes. */
  fresh: true,
  /** The last thing used was a finger. */ finger: false,
  ray: new THREE.Raycaster().ray,
}
const caster = new THREE.Raycaster(); point.ray = caster.ray
const at = new THREE.Vector2(), last = new THREE.Vector3(1e9, 0, 0), m = { x: 0, y: 0, over: false, moved: 0, seen: false }
/** Seconds walked since the mouse last moved: a mouse left lying is not pointing. */
let walked = 0
export function setupPoint(ctx: Ctx) {
  const cv = ctx.renderer.domElement, on = (e: Event) => e.target === cv || !!(e.target as HTMLElement).closest?.('.prompt') /* the prompt floats over the very thing being pointed at */
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; m.moved += Math.abs(e.movementX) + Math.abs(e.movementY); m.over = on(e); if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { m.seen = true; walked = 0; point.finger = false } m.x = e.clientX; m.y = e.clientY
  }, true)
  addEventListener('pointerdown', e => { point.finger = e.pointerType !== 'mouse'; m.over = on(e); m.x = e.clientX; m.y = e.clientY; m.moved = 9; if (!point.finger) { m.seen = true; walked = 0 } }, true)
}
/** After the view from above: the mouse lies where it was left, and points at nothing until it moves. */
export const forgetPoint = () => { m.seen = false }
/** The ray through a place on the page. */
export function rayAt(ctx: Ctx, x: number, y: number) { const r = ctx.renderer.domElement.getBoundingClientRect(); at.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); caster.setFromCamera(at, ctx.cam.camera); return caster.ray }
export function updatePoint(ctx: Ctx, dt: number, /** looking down on a bed: the pointer always counts there */ view = false) {
  const p = ctx.player.position, mv = ctx.input.move, go = !ctx.input.locked && Math.hypot(mv.x, mv.y) > 0.1, jump = p.distanceToSquared(last) > 0.25; last.copy(p); if (go) walked += dt
  const caught = document.pointerLockElement === ctx.renderer.domElement
  point.mode = view ? (m.seen || point.finger) && m.over ? 'mouse' : 'none' : padActive() || point.finger ? 'none' : caught ? 'centre' : m.seen && m.over && walked < 1.5 ? 'mouse' : 'none'
  point.fresh = go || jump || m.moved > 2 || look.idle <= dt * 1.5; m.moved = 0
  if (point.mode === 'centre') { at.set(0, 0); caster.setFromCamera(at, ctx.cam.camera) } else if (point.mode === 'mouse') rayAt(ctx, m.x, m.y)
}
