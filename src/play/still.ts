/** The end of something: one held picture of what has been done, and a line. The hero stands meanwhile. It is a cut there and a cut back; any key ends it. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { quiet } from '../core/interact.ts'
export interface Still { from: THREE.Vector3; to: THREE.Vector3; fov?: number; secs?: number; say?: string; kind?: 'info' | 'good'; /** which way the lens stands afterwards: seen from the hero */ yaw?: number; /** when it is over */ then?(): void }
let left = 0
export const stillOn = () => left > 0
export function still(ctx: Ctx, o: Still) {
  const P = ctx.player.position.clone(), yaw = ctx.player.yaw, snap = () => (ctx.cam as unknown as { snap?(): void }).snap?.(), go = (I = ctx.input) => I.pressed('interact') || I.pressed('jump') || I.pressed('cancel'); let t = 0; left = o.secs ?? 5; quiet.hides = () => true
  ctx.player.carry({ speed: 0, at(dt, p) { t += dt; left -= dt; p.copy(P); if (left <= 0 || t > 0.9 && !ctx.input.locked && !ctx.ui.openPanel && (go() || t > 2 && Math.hypot(ctx.input.move.x, ctx.input.move.y) > 0.3)) { left = 0; ctx.player.carry(null) } return yaw }, off() { left = 0; quiet.hides = null; ctx.cam.focus(null); if (o.yaw !== undefined) ctx.cam.yaw = o.yaw; snap(); o.then?.() } })
  ctx.cam.focus({ position: o.from.clone(), target: o.to.clone(), fov: o.fov ?? 42, soft: 0 }); snap(); if (o.say) ctx.ui.toast(o.say, { kind: o.kind ?? 'info' })
}
