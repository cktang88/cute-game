/** A telescope that swings on its stand: keys, stick, mouse or a finger. Hold it still on something and one learns what it is. Kite Overlook and the top of the way by the cleft. */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../core/types.ts'
import type { Place } from './kit.ts'
import { reveal } from './places/farm.ts'

export interface Sight { id: string; x: number; y: number; z: number; name: string }
/** `use`: where the paw goes, in place metres. `eye`: where one looks from, in the world. Angles from +x towards +z: `mid` in the middle of the swing, `span` to each side, `first` what it points at when one bends down to it. */
export function telescope(ctx: Ctx, p: Place, o: { use: [number, number, number]; reach: number; eye: THREE.Vector3; mid: number; span: number; first: { yaw: number; pit: number }; sights: () => readonly Sight[]; /** metres to what is mostly looked at: it is sharp there */ range?: number; turn?: (yaw: number, pit: number) => void; seen?: () => void }): Interactable {
  let un: (() => void) | null = null, t0 = 0, shut = false, yaw = 0, pit = 0, dx = 0, dy = 0, still = 0; const q = o.eye, f = { position: q, target: new THREE.Vector3(), fov: 22 }, told = new Set<string>()
  const aim = () => { const a = o.mid + yaw, R = o.range ?? 150, c = Math.cos(pit) * R; f.target.set(q.x + Math.cos(a) * c, q.y + Math.sin(pit) * R, q.z + Math.sin(a) * c); o.turn?.(a, pit) }
  addEventListener('pointermove', e => { if (un && Math.abs(e.movementX) < 200) { dx += e.movementX; dy += e.movementY } })
  const i = p.use(...o.use, o.reach, 'Look through the telescope', () => { if (un) return; t0 = ctx.time; shut = false; yaw = Math.atan2(Math.sin(o.first.yaw - o.mid), Math.cos(o.first.yaw - o.mid)); pit = o.first.pit; dx = dy = still = 0; told.clear(); aim(); ctx.cam.focus(f); un = ctx.input.lock('telescope'); reveal.now?.(300); o.seen?.(); ctx.ui.toast('It turns on its stand. Move to look about, and press use to step back.', { kind: 'info' }) }, .2)
  p.movers.push((c, dt) => { if (!un) return; if (shut) { un(); un = null; c.cam.focus(null); return } if (c.time - t0 > .3 && (c.input.pressed('interact') || c.input.pressed('cancel') || c.input.pressed('jump'))) { shut = true; return }
    const m = c.input.move, sx = m.x * .42 * dt + dx * .0009, sy = m.y * .3 * dt - dy * .0009; dx = dy = 0; yaw = Math.max(-o.span, Math.min(o.span, yaw + sx)); pit = Math.max(-.62, Math.min(.16, pit + sy)); aim(); still = Math.abs(sx) + Math.abs(sy) > .0004 ? 0 : still + dt
    if (still > .5) { still = -9; let best = .05, hit: Sight | null = null; for (const s of o.sights()) { const X = s.x - q.x, Z = s.z - q.z, d = Math.hypot(X, Z); if (d < 45 || told.has(s.id)) continue; const a = Math.atan2(Z, X) - o.mid - yaw, e = Math.hypot(Math.atan2(Math.sin(a), Math.cos(a)), (Math.atan2(s.y - q.y, d) - pit) * .7); if (e < best) { best = e; hit = s } } if (hit) { told.add(hit.id); c.ui.toast(`Through the glass: ${hit.name}`, { kind: 'info' }) } } })
  return i
}
