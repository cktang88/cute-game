/** Snowmen at Whitecap: rolled, stacked, dressed, and left standing. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { MAN } from '../world/wide/hamlet.ts'
import { doings } from '../core/doings.ts'
import { first, firstAgain, firstTick } from './first.ts'
import { guestTest, lend, snowGuests } from './guests.ts'
import { dev } from '../core/dev.ts'
import { WIDE } from '../world/lands.ts'
import { onIce } from '../world/ice.ts'
import { wideReady } from '../world/wide/ground.ts'
import { runAt } from '../world/wide/plan.ts'
import { bind, drop, isMan, live, lively, loading, menTick, nearestMan, rebuild, saving, snow } from './men.ts'
import { bindRoll, once, rolling, rollTick, snowAt, stop, take } from './roll.ts'
import { admire, bindDress, dressing, dressTick, open } from './dress.ts'
import { pictures } from './pictures.ts'

const here = new THREE.Vector3(0, -99, 0), there = new THREE.Vector3(0, -99, 0); let still = 0, offer = false, look = 0
const free = (ctx: Ctx) => ctx.space.id === 'world' && !ctx.player.carried && !rolling.on && !dressing.on
export const snowmanSystems: System[] = [{
  name: 'snowmen',
  setup(ctx) {
    if (!WIDE) return; bind(ctx); bindRoll(ctx); bindDress(ctx); pictures(ctx); ctx.save.slice('snowmen', { save: saving, load: d => { loading(d); firstAgain() } })
    ctx.interactables.add({ space: 'world', position: here, radius: 1.6, priority: -1, turn: false, prompt: () => offer && free(ctx) && Math.hypot(ctx.player.position.x - admire.x, ctx.player.position.z - admire.z) > 0.5 ? 'Take a pawful of snow' : null, interact: () => { const p = ctx.player.position; if (runAt(p.x, p.z) > -0.8) { ctx.ui.toast('This is a run, and somebody will come down it. A few steps to the side the snow is all yours.'); return } take(); once(ctx, 'roll', 'Walk, and it grows. Two or three of them on top of each other are somebody.') } })
    ctx.interactables.add({ space: 'world', position: there, radius: 2.2, priority: 0.2, prompt: () => { if (!free(ctx) || Math.hypot(ctx.player.position.x - admire.x, ctx.player.position.z - admire.z) < 0.5) return null; const m = nearestMan(ctx.player.position.x, ctx.player.position.z, 1.5); return !m ? null : isMan(m) ? m.ops.length ? 'Go on dressing them' : 'Dress them' : m.stay ? 'Roll the head over to them' : 'Roll it on' }, interact: () => { const m = nearestMan(ctx.player.position.x, ctx.player.position.z, 1.5); if (m) { if (isMan(m)) open(m); else take(m) } } })
    ctx.events.on('space', () => stop())
    doings.push({ place: 'whitecap', x: MAN.x, z: MAN.z, text: 'Roll a snowman, and give them a face' })
    dev({ group: 'Activities', label: 'Snowmen', find: 'snowman snowball roll whitecap', state: () => `${snow.list.length} about, ${live.size} drawn${rolling.on ? `, rolling ${rolling.on.b.r.toFixed(2)} m` : ''}`, actions: { Go: c => c.player.teleport(-20, -436, 0.6), 'A pawful': () => take(), 'All gone': () => { for (const m of [...snow.list]) drop(m) } } })
    ;(window as unknown as { __snow?: unknown }).__snow = { snow, live, take, rolling, open, dressing, drop, lively, rebuild, first, guestTest, lend }
  },
  update(ctx, dt) {
    if (!WIDE || !wideReady()) return; firstTick(ctx); rollTick(dt); menTick(dt); dressTick(dt)
    const p = ctx.player.position, on = ctx.player.state === 'idle' && free(ctx); if (!on) { still = 0; offer = false } else { still += dt; if (still > 0.3 && !offer && (look -= dt) < 0) { look = 0.25; offer = p.z < -200 && snowAt(p.x, p.z) > 0.6 && !onIce(p.x, p.z); if (offer) here.set(p.x + Math.sin(ctx.player.yaw) * 0.5, p.y + 0.2, p.z + Math.cos(ctx.player.yaw) * 0.5) } }
    const m = free(ctx) ? nearestMan(p.x, p.z, 1.5) : undefined; if (m) { const d = Math.hypot(m.x - p.x, m.z - p.z) || 1, q = Math.max(0, d - m.balls[0].r) / d; there.set(p.x + (m.x - p.x) * q, m.y + 0.5, p.z + (m.z - p.z) * q) } else there.y = -99
  },
}, snowGuests]
