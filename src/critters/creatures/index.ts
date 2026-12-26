/** The curious creatures of the wide country. Each land's maker calls the ones that live there; until then they can be met in developer mode. */
import { KEEPER_LOOKS } from '../species.ts'
import type { CritterRig, Ctx, System } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { heightAt, waterAt } from '../../world/layout.ts'
import { crabLamps, createCrabs, type Crabs } from './crabs.ts'
import { createMossback, type Mossback } from './mossback.ts'
import { createOwlets, type Owlets } from './owlets.ts'
export { createOwlets, type Owlet, type OwletOptions, type Owlets, type Perch } from './owlets.ts'
import { createFoxes, type Foxes } from './foxes.ts'
export { createFoxes, type Fox, type Foxes, type FoxOptions, type Wick } from './foxes.ts'
import { WIDE } from '../../world/lands.ts'
import { createHares, type Hares } from './hares.ts'
export { createHares, HARES, type Hare, type Hares } from './hares.ts'
import { createLarks, type Larks } from './larks.ts'
export { createLarks, type Lark, type Larks } from './larks.ts'
import { saveCrook } from './crook.ts'
import { createSheep, type Flock } from './sheep.ts'
export { createSheep, type Flock, type Sheep, type SheepOptions } from './sheep.ts'
import { theSnowfolk, updateSnowfolk } from './snowfolk.ts'
import { createFrogs, type Frogs } from './frogs.ts'
export { createFrogs, type Frogs, type Frog, type FrogOptions } from './frogs.ts'
export { createMossback, type Mossback } from './mossback.ts'
export { createCrabs, type Crabs, type SmallLight, type LightKind } from './crabs.ts'

type Critter = CritterRig & { dispose(): void }
const row: Critter[] = []
let trial: Crabs | null = null, hill: Mossback | null = null, choir: Frogs | null = null, flock: Flock | null = null, den: Foxes | null = null, nest: Owlets | null = null
/** A moss-back asleep at the edge of Hushwood. */
export function tryMossback(ctx: Ctx, x = -60, z = 20, yaw = 1) { hill?.dispose(); return hill = createMossback(ctx, { x, z, yaw, r: 60 }) }
/** Seven crabs on the sand of the lake, with a row to stand in and three lights to find. */
export function tryCrabs(ctx: Ctx, x = 42.5, z = -31.6) {
  trial?.dispose(); let gx = heightAt(x + 1, z) - heightAt(x - 1, z), gz = heightAt(x, z + 1) - heightAt(x, z - 1); const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l
  trial = createCrabs(ctx, { x, z, r: 6, count: 7, row: { x0: x - gz * 3, z0: z + gx * 3, x1: x + gz * 3, z1: z - gx * 3 }, awake: () => 1 })
  trial.light(x + 1, z + 1, 5, 'jar'); trial.light(x - 1.4, z + 0.6, 1, 'glass'); trial.light(x + 0.2, z - 1.2, 3, 'candle'); return trial
}
/** Five bell frogs on lily pads by the lake shore, out of tune. */
export function tryFrogs(ctx: Ctx, x = 40, z = -33.5) {
  choir?.dispose(); const seats: { x: number; z: number }[] = []; for (let r = 0; r < 9 && seats.length < 5; r += 0.5) for (let a = 0; a < 6.28 && seats.length < 5; a += 0.5 / Math.max(0.5, r)) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, d = waterAt(X, Z) - heightAt(X, Z); if (d > 0.1 && d < 0.34 && seats.every(s => Math.hypot(s.x - X, s.z - Z) > 0.95)) seats.push({ x: X, z: Z }) }
  return choir = createFrogs(ctx, { seats, notes: [7, 0, 16, 4, 12].slice(0, seats.length), awake: () => 1 })
}
/** Seven thistle sheep on the green, and a corner of it that is their fold. */
export function trySheep(ctx: Ctx, x = -6, z = 46) { flock?.dispose(); return flock = createSheep(ctx, { x, z, r: 9, count: 7, fold: { x: x + 15, z: z + 4, r: 4 }, windy: () => 0.8 }) }
/** The downland flock where it lives, near the fold; or with places of their own. */
export function tryDowns(ctx: Ctx, at?: [number, number][]) { flock?.dispose(); return flock = createSheep(ctx, { x: 258, z: 418, r: 10, count: 7, breed: 'down', at, fold: { x: 222, z: 420, r: 5.5 } }) }
/** Five snow owlets hidden about the green, and a place in a row for each. */
export function tryOwlets(ctx: Ctx, x = -3, z = 46) { nest?.dispose(); nest = createOwlets(ctx, { seats: [0, 1, 2, 3, 4].map(i => ({ x: x + Math.sin(i * 1.257) * 6, z: z + Math.cos(i * 1.257) * 6 })), roost: [0, 1, 2, 3, 4].map(i => ({ x: x + [0, 0.27, -0.27, 0.54, -0.54][i], z, yaw: Math.PI })) }); return nest }
/** Three ember foxes asleep on the green, and five clay lamps round them. */
export function tryFoxes(ctx: Ctx, x = -6, z = 46) { den?.dispose(); den = createFoxes(ctx, { x, z, r: 5, count: 3 }); for (let i = 0; i < 5; i++) den.wick(x + Math.sin(i * 1.257) * 7, z + Math.cos(i * 1.257) * 7); return den }
/** The hares live on the turf round the chalk hare; they come into being when somebody first gets near. */
const TURF = { x: 145, z: 365, r: 46 }; let race: Hares | null = null
/** And the skylarks on the long grass above the cliffs. */
const LARKS = { x: 235, z: 464, r: 34 }; let larks: Larks | null = null
export const theLarks = () => larks
export const theHares = () => race
export const creatureSystem: System = {
  name: 'creatures',
  setup(ctx) {
    crabLamps(); saveCrook(ctx)
    dev({ group: 'Creatures', label: 'Lantern crabs, on the lake shore', find: 'saltings crab light', state: () => trial ? `${trial.crabs.length} crabs, ${trial.lights.size} lights${trial.order() ? ', in a row' : ''}` : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', 42.5, -31.6, -1.35); else c.player.teleport(42.5, -31.6, -1.35); tryCrabs(c, 40, -31) }, 'One more light': () => { trial?.light(ctx.player.position.x, ctx.player.position.z, 1 + Math.floor(Math.random() * 6), (['candle', 'jar', 'glass'] as const)[Math.floor(Math.random() * 3)]) }, 'Send them home': () => { trial?.dispose(); trial = null } } })
    dev({ group: 'Creatures', label: 'The seven keepers, in a row', find: 'pell hobday hatch weir tamsin umber edda puffin sloth beaver cow koala bear lands', state: () => row.length ? 'Here' : 'Nobody called', actions: { Call: c => {
      for (const k of row.splice(0)) { k.root.removeFromParent(); k.dispose() } const p = c.player.position, a = c.player.yaw
      Object.values(KEEPER_LOOKS).forEach((l, i) => { const k = c.makeCritter({ ...l }) as Critter, d = (i - 3) * 1.3, x = p.x + Math.sin(a) * 3.4 + Math.cos(a) * d, z = p.z + Math.cos(a) * 3.4 - Math.sin(a) * d; k.root.position.set(x, c.space.groundAt(x, z, p.y + 1), z); k.root.rotation.y = a + Math.PI; c.space.scene.add(k.root); row.push(k) }) },
      'Pell: the cup': () => { void row[0]?.act('cup') }, 'Pell: the lens': () => { void row[0]?.act('lens') }, 'Pell: not looking': () => { void row[0]?.act('notlook') },
      'Send them home': () => { for (const k of row.splice(0)) { k.root.removeFromParent(); k.dispose() } } } })
    dev({ group: 'Creatures', label: 'Bell frogs, on the lake shore', find: 'drowned wood frog note tune sing lily', state: () => choir ? choir.tuned ? 'In tune' : choir.held ? 'You carry one' : 'Out of tune' : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', 42.5, -31.6, -1.35); else c.player.teleport(42.5, -31.6, -1.35); tryFrogs(c) }, Sing: () => choir?.sing(), 'Send them home': () => { choir?.dispose(); choir = null } } })
    dev({ group: 'Creatures', label: 'Thistle sheep, on the green', find: 'heath flock wool float wind herd', state: () => flock ? `${flock.home} of ${flock.flock.length} in the fold` : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', -6, 40, 0); else c.player.teleport(-6, 40, 0); trySheep(c) }, 'Send them home': () => { flock?.dispose(); flock = null } } })
    dev({ group: 'Creatures', label: 'Downland sheep, by the lighthouse', find: 'saltings downs flock bell umbrella herd fold', state: () => flock ? `${flock.home} of ${flock.flock.length} in the fold` : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', 258, 430, Math.PI); else c.player.teleport(258, 430, Math.PI); tryDowns(c) }, 'Send them home': () => { flock?.dispose(); flock = null } } })
    if (WIDE) dev({ group: 'Creatures', label: 'Hares, on the downs', find: 'saltings hare race run already nearly quite soon', state: () => race ? race.hares.map(h => `${h.name}: ${h.mode}`).join(', ') : 'Nobody near', actions: { Go: async c => { if (c.space.id !== 'world') await c.enter('world', TURF.x, TURF.z - 20, 0); else c.player.teleport(TURF.x, TURF.z - 20, 0) } } })
    if (WIDE) dev({ group: 'Creatures', label: 'Who skis at Snow Cross', find: 'whitecap ski snowboard skate badger mouse cat deer hedgehog', state: () => theSnowfolk()?.folk.map(f => `${f.name}: ${f.mode}`).join(', ') ?? 'Nobody near', actions: Object.fromEntries([['The slope', [-46, -470, 2.6]], ['The tarn', [30, -440, 3.1]]].map(([n, v]) => [n as string, async (c: Ctx) => { const [x, z, a] = v as number[]; if (c.space.id !== 'world') await c.enter('world', x, z, a); else c.player.teleport(x, z, a) }])) })
    if (WIDE) dev({ group: 'Creatures', label: 'Skylarks, above the cliffs', find: 'saltings downs lark bird song sing sky', state: () => larks ? larks.larks.map(l => l.mode).join(', ') : 'Nobody near', actions: { Go: async c => { if (c.space.id !== 'world') await c.enter('world', LARKS.x, LARKS.z - 14, 0); else c.player.teleport(LARKS.x, LARKS.z - 14, 0) }, 'Send one up': () => larks?.send() } })
    dev({ group: 'Creatures', label: 'Snow owlets, on the green', find: 'whitecap owl snow eyes hide', state: () => nest ? `${nest.found} of ${nest.owlets.length} found` : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', -3, 38, 0); else c.player.teleport(-3, 38, 0); tryOwlets(c) }, 'Send them home': () => { nest?.dispose(); nest = null } } })
    dev({ group: 'Creatures', label: 'Ember foxes, on the green', find: 'amberlands ash fire lamp wick light', state: () => den ? `${den.foxes.filter(f => f.mode !== 'sleep').length} awake, ${den.lit} of ${den.wicks.length} lamps lit` : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', -6, 38, 0); else c.player.teleport(-6, 38, 0); tryFoxes(c) }, 'Send them home': () => { den?.dispose(); den = null } } })
    dev({ group: 'Creatures', label: 'A moss-back, where you stand', find: 'elderwood hill moss sing hum', state: () => hill ? hill.up > 0.5 ? 'Up and about' : hill.wake > 0.3 ? 'Awake' : 'Asleep' : 'Nobody called', actions: {
      Call: async c => { if (c.space.id !== 'world') await c.enter('world', -60, 20, 0); const p = c.player.position, a = c.player.yaw; tryMossback(c, p.x + Math.sin(a) * 7, p.z + Math.cos(a) * 7, a + Math.PI) }, Hum: () => hill?.hum(), 'Send it home': () => { hill?.dispose(); hill = null } } })
  },
  update(ctx, dt) { if (WIDE) updateSnowfolk(ctx, dt); if (WIDE && !race && ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - TURF.x, ctx.player.position.z - TURF.z) < TURF.r + 90) race = createHares(ctx, TURF); race?.update(dt); if (WIDE && !larks && ctx.space.id === 'world' && Math.hypot(ctx.player.position.x - LARKS.x, ctx.player.position.z - LARKS.z) < LARKS.r + 90) larks = createLarks(ctx, LARKS); larks?.update(dt); trial?.update(dt); hill?.update(dt); choir?.update(dt); flock?.update(dt); den?.update(dt); nest?.update(dt); for (const k of row) { k.lookAt(ctx.player.position); k.update(dt, { speed: 0, grounded: true }) } },
}
