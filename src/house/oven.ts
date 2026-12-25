/** The kitchen range: a loaf goes in, the house smells of it, a loaf comes out. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { canBake, knead, takeLoaf } from '../gather/index.ts'
import { type Placed, home, toWorld } from './home.ts'
import { warm } from './tea.ts'
/** One loaf at a time. It is kept warm for as long as it takes you to come back. */
export const oven: { loaf: string | null; t: number } = { loaf: null, t: 0 }
const TIME = 12, SMELL = 4.5, door = new THREE.Vector3(), pick = (a: string[]) => a[Math.random() * a.length | 0]
const SMELLS = ['It has started to smell like somebody lives here.', 'The smell has reached the stairs.', 'Warm crust. The furniture is leaning in.']
let ctx: Ctx, said = 0, putting = false
const range = () => home.items.find(p => p.id === 'range' && !home.lifted.has(p.u))
const at = (p: Placed) => { const [x, z] = toWorld(p, 0.44 * 1.14, 0.42); return door.set(x, p.y + 0.62, z) }
export const ovenPrompt = () => putting ? null : oven.loaf ? oven.t >= TIME ? 'Take the loaf out' : null : canBake() ? 'Put a loaf in the oven' : null
export function useOven(p: Placed) {
  if (putting) return; const d = at(p)
  if (oven.loaf) { if (oven.t < TIME) return; const id = oven.loaf; oven.loaf = null; said = 0; void ctx.player.act('pluck', d); setTimeout(() => takeLoaf(id, at(p)), 260); return }
  if (!canBake()) return; putting = true; void ctx.player.act('place', d); setTimeout(() => { putting = false; oven.loaf = knead(at(p)); oven.t = 0; said = 0 }, 300)
}
export function ovenUpdate(c: Ctx, dt: number) {
  ctx = c; if (!oven.loaf) return; const p = range()
  if (!p && !home.items.some(q => q.id === 'range')) { ctx.inventory.add(oven.loaf, 1); oven.loaf = null; return } // the range was put away with the loaf in it
  if (!p) return; oven.t += dt; const d = at(p)
  if (oven.t > SMELL && !warm.some(w => w.w === 0.3)) warm.push({ x: d.x, y: p.y + 0.98, z: d.z - 0.2, t: 3, w: 0.3 })
  if (said < 1 && oven.t > SMELL) { said = 1; if (oven.t < TIME) ctx.ui.toast(pick(SMELLS)) }
  if (said < 2 && oven.t > TIME) { said = 2; ctx.audio.play('place', { at: d, pitch: 1.6, volume: 0.5 }); ctx.ui.toast('That is a done sort of smell.', { icon: ctx.items.icon(oven.loaf), kind: 'good' }) }
}
