/** The beach fire on the west shore of the Saltings (docs/status/bake.md). Only where that shore is open. */
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { doings } from '../../core/doings.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { company, companyTick, goHome, invite, sendAll } from './company.ts'
import { cookTest, sitDown } from './cook.ts'
import { at, douse, F, fireTick, heat, lay, light, lit, near, pickUp, S, setupFire, strewn } from './fire.ts'
export const shoreTest = { F, S, at, company, invite, sendAll, goHome, sitDown, douse, strewn, light, cook: cookTest, get heat() { return heat }, get near() { return near } }
let on = false, busy = false
const wrap = (f: Promise<void>) => { busy = true; void f.finally(() => { busy = false }) }
export function setupShore(c: Ctx) {
  if (!wideReady()) return; on = true; setupFire(c); const has = () => c.inventory.count('driftwood')
  c.interactables.add({ space: 'world', position: at(0, 0.35, 0), radius: 3.3, priority: 1, prompt: () => busy || cookTest.K.on ? null : lit(c) ? 'Sit down by the fire' : S.wood >= 3 ? 'Light the fire' : has() ? S.wood + has() >= 3 ? 'Lay a fire with your driftwood' : 'Lay your driftwood in the ring' : S.wood ? 'Look at the fire that is not one yet' : 'Look at the cold fireplace', interact: () => {
    if (lit(c)) sitDown(c); else if (S.wood >= 3) wrap(light(c).then(() => { if (!cookTest.K.on) c.ui.toast('It will burn until morning. There are sticks in the jar, and a tin with a note on it: *One each. I count. B.*'.replace(/\*/g, ''), { title: 'A fire by the sea', kind: 'good' }) }))
    else if (has()) wrap(lay(c).then(() => { const n = 3 - S.wood; if (n > 0) c.ui.toast(`${n === 1 ? 'One more piece' : 'Two more pieces'} of driftwood, and it will hold a flame.`, { kind: 'info' }) }))
    else c.ui.toast(`${S.wood === 2 ? 'One more piece' : S.wood ? 'Two more pieces' : 'Three pieces'} of driftwood would do it. The sea leaves them lying about, a few steps from here.`, { title: S.wood ? undefined : 'Somebody has sat here before', kind: 'info' }) } })
  c.interactables.add({ space: 'world', position: near.pos, radius: 1.6, priority: 2, prompt: () => near.i < 0 || cookTest.K.on ? null : 'Pick up the driftwood', interact: () => pickUp(c) })
  c.save.slice('beach-fire', { save: () => S, load: (d: Partial<typeof S>) => { Object.assign(S, { wood: d.wood ?? 0, until: d.until ?? -1, got: d.got ?? [], day: d.day ?? -1, made: d.made ?? {}, gold: d.gold ?? 0, came: d.came ?? {}, told: d.told ?? [] }) } })
  doings.push({ place: 'salt-seals', x: F.x, z: F.z, text: 'Light a fire from driftwood, and toast something' })
  dev({ group: 'Activities', label: 'The beach fire, west shore', find: 'fire beach saltings marshmallow driftwood toast apple flatbread fish', state: () => lit(c) ? `burning, ${company.length} here` : `${S.wood} of 3 laid`, actions: { Go: c => { const p = at(0.4, 0, -3.4); c.player.teleport(p.x, p.z, F.yaw) }, 'Light it': c => { S.wood = 3; void light(c) }, 'Put it out': () => douse(), 'Somebody comes': c => { invite(c) }, 'Three sit here': c => { for (let i = 0; i < 3; i++) invite(c, undefined, true) }, 'To cook with': c => { for (const i of ['flour', 'apple', 'fish-roach', 'driftwood']) c.inventory.add(i, 3) } } })
}
export function shoreTick(c: Ctx, dt: number) { if (!on) return; fireTick(c, dt); companyTick(c, dt) }
