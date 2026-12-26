/** The end of something: one held picture of what has been done, and a line. The hero stands meanwhile. It is a cut there and a cut back; any key ends it. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { quiet } from '../core/interact.ts'
export interface Still { from: THREE.Vector3; to: THREE.Vector3; fov?: number; secs?: number; say?: string; kind?: 'info' | 'good'; /** which way the lens stands afterwards: seen from the hero */ yaw?: number; /** which way the hero looks meanwhile */ face?: number; /** when it is over */ then?(): void }
let left = 0
export const stillOn = () => left > 0
export function still(ctx: Ctx, o: Still) {
  const P = ctx.player.position.clone(), yaw = ctx.player.yaw, snap = () => (ctx.cam as unknown as { snap?(): void }).snap?.(), go = (I = ctx.input) => I.pressed('interact') || I.pressed('jump') || I.pressed('cancel'); let t = 0; left = o.secs ?? 5; quiet.hides = () => true
  ctx.player.carry({ speed: 0, at(dt, p) { t += dt; left -= dt; p.copy(P); if (left <= 0 || t > 0.9 && !ctx.input.locked && !ctx.ui.openPanel && (go() || t > 2 && Math.hypot(ctx.input.move.x, ctx.input.move.y) > 0.3)) { left = 0; ctx.player.carry(null) } return o.face ?? yaw }, off() { left = 0; document.documentElement.classList.remove('play-ride'); quiet.hides = null; ctx.cam.focus(null); if (o.yaw !== undefined) ctx.cam.yaw = o.yaw; snap(); o.then?.() } })
  document.documentElement.classList.add('play-ride') /* a held picture has no menu in it */; ctx.cam.focus({ position: o.from.clone(), target: o.to.clone(), fov: o.fov ?? 42, soft: 0 }); snap(); if (o.say) ctx.ui.toast(o.say, { kind: o.kind ?? 'info' })
}
let g: { ctx: Ctx; o: Still; t: number } | null = null, soon: { ctx: Ctx; o: Still; t: number } | null = null
/** The same picture for somebody who goes on sitting, or stands where they are: only the lens leaves. Any key, or a step, brings it back. */
export function glance(ctx: Ctx, o: Still) { if (g || left > 0) return; if (ctx.input.locked || ctx.ui.openPanel) { soon = { ctx, o, t: soon?.o === o ? soon.t : 0 }; return } /* a talk lets go of the keys a moment after its last word */ soon = null; g = { ctx, o, t: 0 }; quiet.hides = () => true; document.documentElement.classList.add('play-ride', 'play-look'); ctx.cam.focus({ position: o.from.clone(), target: o.to.clone(), fov: o.fov ?? 42, soft: 0 }); (ctx.cam as unknown as { snap?(): void }).snap?.(); if (o.say) ctx.ui.toast(o.say, { kind: o.kind ?? 'info' }) }
export function glanceTick(dt: number) { if (soon) { if ((soon.t += dt) > 1.5) soon = null; else glance(soon.ctx, soon.o) } if (!g) return; const { ctx, o } = g, I = ctx.input; g.t += dt; if (g.t < (o.secs ?? 5) && ctx.space.id === 'world' && !I.locked && !ctx.ui.openPanel && !(g.t > 0.5 && (I.pressed('interact') || I.pressed('jump') || I.pressed('cancel') || Math.hypot(I.move.x, I.move.y) > 0.3))) return; g = null; quiet.hides = null; document.documentElement.classList.remove('play-ride', 'play-look'); ctx.cam.focus(null); (ctx.cam as unknown as { snap?(): void }).snap?.(); o.then?.() }
