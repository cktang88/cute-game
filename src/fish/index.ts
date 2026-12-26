/** Fishing: every rod in the world works, and one of them becomes yours. Read docs/refs/fishing.md first. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { settings } from '../core/settings.ts'
import { FINDS, KINDS, kindOf } from './kinds.ts'
import { buildFind } from './finds.ts'
import { fishLog, GONE } from './log.ts'
import { buildFish } from './model.ts'
import { Play } from './play.ts'
import { Net, RACK } from './net.ts'
import { wideReady } from '../world/wide/ground.ts'
import { setupLead } from './lead.ts'
import { puntTest, puntTick, setupPunt } from './punt.ts'
import { setupSites } from './sites.ts'
import { gleamTest, gleamTick, setupGleam } from './gleam.ts'
import { setupStrand, strandTest, strandTick } from './strand.ts'
import { bestYaw, depthAt } from './water.ts'
export { FISH, fishLog } from './log.ts'
export { swim } from './model.ts'
export { BOWL, makeTank, TANK } from './tank.ts'
let net: Net | null = null, play: Play, sites: ReturnType<typeof setupSites>
/** A new fish of this kind in metres, nose towards +z, middle at the origin. Move it with swim(). */
export const fishModel = (id: string, cm = kindOf(id).cm[1]) => { const k = kindOf(id), f = buildFish(k.id, k.shape, k.skin, 7); f.scale.setScalar(cm / 100); return f }
const OLD: Record<string, string> = { ...GONE, shrimps: 'seaglass' }
export const fishSystem: System = {
  name: 'fish',
  setup(ctx: Ctx) {
    fishLog.setup(ctx.save); ctx.items.register(KINDS.map(k => ({ id: k.id, name: k.name, category: 'fish' as const, desc: k.desc, value: k.value, rarity: k.rarity, color: k.skin.side, build: () => { const g = new THREE.Group(), f = fishModel(k.id); f.position.y = k.cm[1] / 100 * k.shape.deep * 0.5; g.add(f); return g } })))
    ctx.items.register(([['boot', 'The right boot', 'It has dried out nicely. It is waiting to be asked for.', '#5a4030'], ['bottle', 'A bottle, with post', 'The note is inside. It said what it had to say.', '#8fb79a']] as const).map(([f, name, desc, color]) => ({ id: 'fish-' + f, name, category: 'keepsake' as const, desc, value: 0, rarity: 1 as const, color, build: () => { const g = new THREE.Group(), m = buildFind(f, ctx.items, ''); m.position.y = f === 'boot' ? 0.42 : 0.17; g.add(m); return g } })))
    play = new Play(ctx); setupStrand(ctx); setupGleam(ctx); setupPunt(ctx, play); sites = setupSites(ctx, play); setupLead(ctx)
    // what used to be in the game and may still be in a save, in the bag or in a tank: it is something else now
    for (const o in OLD) ctx.items.family(o, id => id === o && ctx.items.has(OLD[o]) ? { ...ctx.items.get(OLD[o]), id } : null)
    if (wideReady()) net = new Net(ctx)
    // your own rod, wherever the water is deep enough
    const own = { yaw: 0, ok: false, at: 0 }; ctx.interactables.add({ space: 'world', position: ctx.player.position, radius: 1, priority: -2, prompt: () => { if (!fishLog.rod || play.busy || net?.on || ctx.player.carried) return null; const p = ctx.player; if (p.state !== 'idle' && p.state !== 'walk') return null; if (ctx.time > own.at) { own.at = ctx.time + 0.25; const y = depthAt(p.position.x, p.position.z) < 0.25 ? bestYaw(p.position.x, p.position.z, p.yaw) : null; own.ok = y !== null && Math.abs(Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw))) < 0.75; if (y !== null) own.yaw = y } return own.ok ? 'Cast your line' : null }, interact: () => play.start({ yaw: own.yaw, turn: 0.9, far: ctx.player.position.z > 300 ? 14 : 9.5 }) })
    const go = (i: number) => { const s = sites.sites[i], q = s.go(); play.stop(); ctx.player.teleport(q.x - Math.sin(s.yaw) * 1.1, q.z - Math.cos(s.yaw) * 1.1, s.yaw) }
    dev({ group: 'Fishing', label: 'Rods', find: 'rod cast river bridge pier', actions: Object.fromEntries(sites.sites.map((s, i) => [s.spot.at.replace(/^the /, ''), () => go(i)])) }, { group: 'Fishing', label: 'Sea glass net', find: 'saltings beach flats', actions: { Go: () => { play.stop(); ctx.player.teleport(RACK.x + 0.3, RACK.z + 1.4, 0) } } }, { group: 'Fishing', label: 'Own rod', state: () => fishLog.rod ? 'in the bag' : 'not yet', actions: { Give: () => { fishLog.rod = true }, 'Take away': () => { fishLog.rod = false } } },
      { group: 'Fishing', label: 'Bite', state: () => play.force.now ? 'at once' : 'as usual', actions: { 'At once': () => { play.force.now = !play.force.now }, 'Simple way': () => { settings.easyFishing = !settings.easyFishing } } },
      { group: 'Fishing', label: 'Next fish', find: KINDS.map(k => k.name).join(' '), state: () => play.force.kind ? [...KINDS, ...FINDS].find(k => k.id === play.force.kind)!.name : 'whoever comes', actions: { ...Object.fromEntries([...KINDS, ...FINDS].map(k => [k.name, () => { play.force.kind = k.id }])), Anyone: () => { play.force.kind = undefined } } }, { group: 'Fishing', label: 'Records', state: () => `${fishLog.kinds} kinds, ${fishLog.total} fish`, actions: { Clear: () => fishLog.reset() } })
    ;(globalThis as Record<string, unknown>).__fish = { play, sites, fishLog, KINDS, net, strand: strandTest, punt: puntTest, gleam: gleamTest }
  },
  update(ctx, dt) { for (const o in OLD) { const n = ctx.inventory.count(o); if (n && ctx.items.has(OLD[o])) { ctx.inventory.remove(o, n); ctx.inventory.petals += n * ctx.items.get(OLD[o]).value } } play.update(dt); sites.tick(); net?.tick(); strandTick(ctx, dt); puntTick(ctx, dt); gleamTick(ctx, ctx.space.id === 'world' && Math.hypot(ctx.player.position.x + 300, ctx.player.position.z - 690) < 150) },
}
export const fishSystems: System[] = [fishSystem]
