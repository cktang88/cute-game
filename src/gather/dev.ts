/** Developer mode: buttons that show the garden, the seams and the wild finds in seconds. Nothing here runs in the real game. */
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { bake, breadDev, canBake } from './bread.ts'
import { cupDev } from './glasshouse.ts'
import { valley } from '../core/valley.ts'
import { gardenDev as G } from './garden.ts'
import { GROW } from './plants.ts'
import { CROSSES } from './models.ts'
import { RARES } from './rare.ts'
import { rareDev, rareLuck } from './rarefinds.ts'
import { seamDev, seamList } from './seams.ts'
import { wildDev, wildSpawns } from './wild.ts'

const NOTHING_LEFT = 'None is left. Press Refresh all, under Farm.'
/** What is out now; for things that only show after dark, night falls first. */
const out = (c: Ctx, id: string) => { let l = wildDev.out(id); if (!l.length && wildSpawns.some(s => s.id === id && s.night)) { c.clock.hour = 21; l = wildDev.out(id) } return l }
const beside = async (c: Ctx, x: number, z: number, r: number) => { // stand on the side the hero comes from, looking at it
  const p = c.player.position, d = Math.hypot(p.x - x, p.z - z) || 1, px = x + (p.x - x) / d * r, pz = z + (p.z - z) / d * r, yaw = Math.atan2(x - px, z - pz)
  if (c.space.id === 'world') c.player.teleport(px, pz, yaw); else await c.enter('world', px, pz, yaw)
}
const garden = async (c: Ctx) => { const yaw = -Math.PI / 2; if (c.space.id === 'world') c.player.teleport(-20.4, 67.45, yaw); else await c.enter('world', -20.4, 67.45, yaw) }
/** In the garden, unless already there. */
const there = async (c: Ctx) => { if (c.space.id !== 'world' || Math.hypot(c.player.position.x + 25.6, c.player.position.z - 67.6) > 14) await garden(c) }
let find = 0, seam = 0
export function gatherDev(ctx: Ctx) {
  const kinds = [...new Set(wildSpawns.map(s => s.id))].sort(), gems = [...new Set(seamList.map(s => s.gem))].sort(), nm = (id: string) => ctx.items.has(id) ? ctx.items.get(id).name.toLowerCase() : id /* the bench adds jade later */
  const nearest = <T extends { x: number; z: number }>(l: T[]) => { const p = ctx.player.position, d = (s: T) => Math.hypot(s.x - p.x, s.z - p.z), far = ctx.space.id !== 'world' ? l : l.filter(s => d(s) > 3); return (far.length ? far : l).reduce<T | null>((a, s) => !a || d(s) < d(a) ? s : a, null) }
  dev(
    { group: 'Farm', label: 'Garden', find: 'beds plots field', state: G.state, actions: { Go: garden, 'Own all beds': async c => { await there(c); G.buy() }, 'Reset garden': async c => { await there(c); G.reset() } } },
    { group: 'Farm', label: 'Field', find: 'crops harvest water ripe dry', state: G.field, actions: { 'Ripe field': async c => { await there(c); G.fill(4) }, 'Dry field': async c => { await there(c); G.fill(2); G.dry() }, 'Plant everything': async c => { await there(c); G.fill(0) } } },
    { group: 'Farm', label: 'Growing', find: 'time grow stage', state: G.field, actions: { 'Grow one stage': async c => { await there(c); G.stage() }, 'Grow a day': async c => { await there(c); G.day() }, 'Water everything': async c => { await there(c); G.wet() } } },
    { group: 'Farm', label: 'Seeds', find: 'plantable can', state: () => `${Object.keys(GROW).filter(id => ctx.inventory.count(id) > 0).length} of ${Object.keys(GROW).length} kinds in the bag. The can never runs dry`, actions: { 'Ten of each': c => { for (const id of Object.keys(GROW)) c.inventory.add(id, 10) } } },
    { group: 'Farm', label: 'Garden rill', find: 'wheel water channel row', state: () => valley.has('wheel') ? 'running: the wheel is mended' : 'dry: the wheel is broken', actions: { 'Let it run': async c => { await garden(c); valley.undo('wheel'); valley.mend('wheel') }, 'Dry it up': () => valley.undo('wheel') } },
    { group: 'Farm', label: 'Bread', find: 'wheat flour mill loaf bake hopper', state: () => `${ctx.inventory.count('wheat')} wheat, ${ctx.inventory.count('flour')} flour, ${ctx.inventory.count('bread')} bread, ${breadDev.fed()}`, actions: { 'Wheat at the mill': async c => { valley.mend('mill'); c.inventory.add('wheat', 12); c.inventory.add('perfect-wheat', 4); await beside(c, breadDev.hop.x, breadDev.hop.z, 1.1) }, 'Bake a loaf': c => { if (!canBake()) c.inventory.add('flour', 2); bake(c.player.position.clone().setY(c.player.position.y + 0.8)) } } },
    { group: 'Farm', label: 'Coffee and honey', find: 'cafe tea cherries bees glasshouse greenhouse', state: cupDev.state, actions: { 'Ripe coffee': async c => { cupDev.ripen(); await beside(c, cupDev.at.x, cupDev.at.z, 0.2) }, 'Ask the bees': async c => { cupDev.bees(); await beside(c, cupDev.hive.x, cupDev.hive.z, 2.2) } } },
    { group: 'Farm', label: 'Rare finds', find: 'rare giant glowing golden luck', state: () => `${rareDev.state()}. Luck times ${rareLuck.times}`, actions: { 'One ahead of me': () => { rareDev.roll() }, 'Luck x20': () => { rareLuck.times = 20 }, 'Usual luck': () => { rareLuck.times = 1 }, 'Clear them': () => rareDev.clear() } },
    ...RARES.map(r => ({ group: 'Farm' as const, label: `Rare: ${r.name.toLowerCase()}`, find: `rare ${r.of}`, state: () => r.hint, actions: { 'In front of me': () => { rareDev.show(r.id) }, 'In the bag': (c: Ctx) => c.inventory.add(r.id) } })),
    { group: 'Farm', label: 'Surprises', find: 'giant stranger volunteer', state: G.state, actions: { 'Grow a giant': async c => { await there(c); G.giant() }, 'Sow a stranger': async c => { await there(c); G.stranger() } } },
    { group: 'Farm', label: 'Night garden', find: 'moon melon primrose moth dark flowers', state: () => G.night(), actions: { 'Go after dark': async c => { await there(c); G.dusk(); c.clock.hour = 21 }, 'Same bed by day': async c => { await there(c); G.dusk(); c.clock.hour = 11 } } },
    { group: 'Farm', label: 'Cross-breeding', find: 'flowers neighbours perfect', state: () => `${CROSSES.length} crosses`, actions: { 'Try a cross': async c => { await there(c); G.cross() }, 'All perfect': async c => { await there(c); G.perfect() } } },
    { group: 'Farm', label: 'Wild plants', find: 'gather pick forage nearest ' + kinds.map(nm).join(' '), state: () => `Next: ${nm(kinds[find])}, ${wildDev.count(kinds[find])} out`, actions: { 'Go to nearest': async c => { const s = nearest(out(c, kinds[find])); if (!s) throw new Error(NOTHING_LEFT); await beside(c, s.x, s.z, s.kind === 'tree' ? 2 : 1) }, 'Other kind': () => { find = (find + 1) % kinds.length }, 'Refresh all': () => wildDev.refresh() } },
    { group: 'Farm', label: 'Gem seams', find: 'mine mining rock nearest ' + gems.map(nm).join(' '), state: () => `Next: ${nm(gems[seam])}, ${seamDev.count(gems[seam])} standing`, actions: { 'Go to nearest': async c => { const s = nearest(seamDev.out(gems[seam])); if (!s) throw new Error(NOTHING_LEFT); await beside(c, s.x, s.z, 1.5 * s.s) }, 'Other gem': () => { seam = (seam + 1) % gems.length }, 'Refresh all': () => seamDev.refresh() } },
    ...kinds.map(id => ({ group: 'Go' as const, label: `Nearest ${nm(id)}`, find: `gather wild ${id}`, state: () => `${wildDev.count(id)} out`, actions: { Go: async (c: Ctx) => { const s = nearest(out(c, id)); if (!s) throw new Error(NOTHING_LEFT); await beside(c, s.x, s.z, s.kind === 'tree' ? 2 : 1) } } })),
    ...gems.map(id => ({ group: 'Go' as const, label: `Nearest ${nm(id)} seam`, find: `mine gem ${id}`, state: () => `${seamDev.count(id)} standing`, actions: { Go: async (c: Ctx) => { const s = nearest(seamDev.out(id)); if (!s) throw new Error(NOTHING_LEFT); await beside(c, s.x, s.z, 1.5 * s.s) } } })),
  )
}
