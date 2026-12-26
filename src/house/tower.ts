/** The lighthouse, inside: one round room at the foot of the tower, with a stair round the wall. It is somebody's home, so nothing here is the player's: the furniture is put in when they enter and taken out when they leave, and none of it is saved. */
import { doorstep } from '../core/doorstep.ts'
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { Build, S, WOODS, type Surf } from './geo.ts'
import { CASE } from './items/lighthouse.ts'
import { type Placed, home, on, own, put, refresh } from './home.ts'
import { owned, planChanged } from './plan.ts'
import { stairs, state as light, zoneNow } from './light.ts'
import { green, takeView } from './green.ts'
import { reprobe } from './mirror.ts'
import { finishBuild } from './index.ts'
import { TX, TR, STEPS, STOVE, stepAt } from './round.ts'
const ID = 'lighthouse' as const
/** Where the tower stands out there. Explore passes this in; coming out again is by the same door. */
export interface Tower { door: { x: number; z: number; yaw: number }; gallery?: { x: number; z: number; yaw: number }; /** what the windows look out on: middle of the tower, and how high the eye is */ eye: { x: number; y: number; z: number; r: number } }
let ctx: Ctx, at: Tower | null = null, bits: Interactable[] = []
/** A place by the wall: degrees round from the door, over east; metres in from the wall. */
const spot = (deg: number, off: number): [number, number, number] => { const a = deg * Math.PI / 180, r = TR - off; return [TX + Math.sin(a) * r, Math.cos(a) * r, deg + 180] }
const by = (id: string, deg: number, off: number, o: Partial<Placed> = {}, turn = 0) => { const [x, z, d] = spot(deg, off); return put(id, ID, x, z, d + turn, o) }
/** Flat things on a round wall stand off it a little in the middle. */
const pin = (id: string, deg: number, y: number, w: number) => by(id, deg, TR - Math.sqrt(TR * TR - w * w / 4), { y, side: 'n' })
function furnish() {
  put('rug-rope', ID, TX - 0.1, 0.35); const t = put('bistro-table', ID, TX - 0.1, 0.35); put('rope-chair', ID, TX - 0.98, 0.42, 88); put('rope-chair', ID, TX + 0.78, 0.3, -92); on(t, 'ship-lantern', 0.0, -0.16, 20); on(t, 'cup-on-table', -0.2, 0.05, 60); on(t, 'cup-on-table', 0.2, 0.04, -70)
  by('keepers-bunk', 248, 0.92, {}, 90); by('wood-stove', STOVE, 0.42); by('_weight-case', 334, 0.29); by('fire-tools', STOVE - 13, 0.24); by('_slippers', 268, 1.86, {}, 150)
  by('_log-desk', 188, 0.42); by('harbour-chair', 186, 1.02, {}, 172)
  const l = by('_lamp-stores', 143, 0.42); on(l, 'book-stack', -0.3, 0, 8); on(l, 'shell-bowl', 0.22, 0.02, 30); const c = by('sea-chest', 116, 0.56); on(c, '_chess', -0.18, 0, 12); by('log-basket', 95, 0.5); by('boots', 41, 1.12, {}, 10)
  pin('_oilskins', 26, 0.62, 1.1); pin('_bay-chart', 157, 1.32, 0.6)
  // eleven keepers going up with the stair, and a nail
  let k = 0; for (const a of [44, 55, 66, 112, 122, 132, 142, 152, 206, 216, 226]) pin(`_keeper-${k++}`, a, a < 200 ? stepAt((a - 38) / 11.7).y + 0.86 + (k % 3) * 0.05 : 1.62 + (k % 2) * 0.2, 0.2); pin('_keeper-space', 236, 1.72, 0.2)
  put('float-cluster', ID, TX, 0, 10, { y: 4.2, off: true })
  const off = ctx.clock.hour > 7.5 && ctx.clock.hour < 17; pin('sconce-brass', 291, 1.5, 0.2).off = off
}
// ---------------------------------------------------------------- the clockwork
const W = { up: 0.35, to: 0.35, tick: 0 }, moving = new THREE.Group(); let weight: THREE.Group | null = null, chain: THREE.Mesh | null = null, crank: THREE.Group | null = null
function clockwork() {
  const [x, z, d] = spot(334, 0.29), b = new Build(), iron: Surf = { c: '#3c4447', c2: '#59605f', r: 0.5, m: 0.6 }; b.mat(iron).lathe([[0, 0], [0.1, 0], [0.108, 0.012], [0.108, 0.3], [0.1, 0.315], [0.03, 0.33], [0.024, 0.38], [0, 0.38]], 0, 0, 0, { seg: 24 }); b.mat(S.brass).lathe([[0.109, 0.1], [0.111, 0.11], [0.111, 0.2], [0.109, 0.21]], 0, 0, 0, { seg: 24 }); weight = b.done()
  const c = new Build().mat(iron); for (let i = 0; i < 90; i++) c.push(0, i * 0.035, 0, { ry: i % 2 ? 1.571 : 0 }).tube([[0.009, -0.011, 0], [0.009, 0.024, 0], [0, 0.031, 0], [-0.009, 0.024, 0], [-0.009, -0.011, 0], [0, -0.018, 0]], 0.003, { closed: true, seg: 12, rad: 5 }).pop(); const cg = c.done(); chain = cg.children[0] as THREE.Mesh
  const k = new Build(); k.mat(S.brass).cyl(0.014, 0.014, 0.1, 0, 0, 0, { rz: -Math.PI / 2, seg: 12 }); k.mat(iron).box(0.018, 0.2, 0.026, 0.09, -0.02, 0, { b: 0.005 }); k.mat(WOODS.walnut).cyl(0.019, 0.016, 0.1, 0.1, 0.165, 0, { rz: -Math.PI / 2, seg: 14 }); crank = k.done(); crank.position.set(0.255, 1.05, 0.02)
  const g = new THREE.Group(); g.add(weight, cg, crank); g.position.set(x, 0, z); g.rotation.y = d * Math.PI / 180; moving.add(g); moving.name = 'clockwork'; moving.visible = false; home.scene.add(moving)
}
/** The chain is one long piece whose top runs up into the case. */
const set = () => { const y = CASE.low + (CASE.top - CASE.low) * W.up; weight!.position.y = y; const c = chain!.parent!; c.position.y = y + 0.39; c.scale.y = 1; chain!.geometry.setDrawRange(0, Math.max(0, Math.min(90, Math.floor((4.0 - y - 0.39) / 0.035))) * (chain!.geometry.index!.count / 90)); crank!.rotation.x = -W.up * 44 }
const LOG = ['"Visitors: none. Made two coffees."', '"Wind south-west. Lamp lit at dusk. No answer."', '"Fog. Rang the bell for an hour. A gull came."', '"Lamp lit at dusk. No answer. Soup."', '"Clear. Counted the lights on the far shore: none, as yesterday."', '"The sea is still out. I have written to it."', '"Polished the mirror. Somebody ought to look into it and it had better be clean."', '"Laid two places again. It is easier than explaining."', '"Lamp lit at dusk. Thought I saw one blink. It was a crab."', 'The next line has been started, with the date, and left.']
const FACES = ['Eleven keepers, in black paper. All of them are looking out of the window.', 'Keeper number three was a hare and is said to have rung the bell too fast.', 'After the eleventh there is a nail, and a pencil line round where the next one goes.']
let face = 0, page = 0, settle = 0
// ---------------------------------------------------------------- in and out
const strip = () => { if (!owned.has(ID)) return; home.items = home.items.filter(p => p.room !== ID); owned.delete(ID); planChanged(); home.dirty.delete(ID); home.dirty.add(ID); home.relight = true; moving.visible = false; bits.forEach(b => ctx.interactables.delete(b)); bits = [] }
const fade = () => new Promise<void>(r => { document.getElementById('fade')?.classList.add('on'); setTimeout(r, 340) })
export async function enterLighthouse(c: Ctx, tower: Tower) {
  if (c.space.id !== 'world') return; at = tower; stairs.to = tower.gallery ?? null; await fade(); finishBuild(); try { takeView(c, tower.eye) } catch (e) { console.error('[lighthouse] view', e) }
  strip(); own(ID); furnish(); home.dirty.add(ID); jobs(); moving.visible = true; set(); await c.enter('house', TX, 1.95, Math.PI); doorstep.at = { ...tower.door }; settle = 0.6
}
export async function leaveLighthouse(c: Ctx, up = false) { const to = up && at?.gallery || at?.door; if (to) await c.enter('world', to.x, to.z, to.yaw) }
export const lighthouseRoom = { get inside() { return ctx?.space.id === 'house' && zoneNow() === ID }, /** Where the keeper can be: beside the stove, at the table, at the desk, and where the bed is. */ spots: { stove: { x: TX - 1.35, z: 1.25, yaw: -2.2 }, table: { x: TX + 0.78, y: 0.41, z: 0.3, yaw: -1.6 }, desk: { x: TX, y: 0.45, z: -1.62, yaw: Math.PI } }, /** 0 to 1, how far the weight has been wound up. */ get wound() { return W.up } }
function jobs() {
  const add = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, priority = 0.3) => { const i: Interactable = { space: 'house', position: new THREE.Vector3(x, y, z), radius, priority, prompt, interact }; bits.push(i); ctx.interactables.add(i) }
  add(TX, 0, 2.95, 1.15, () => 'Out to the headland', () => void leaveLighthouse(ctx), 0.6)
  const f = stepAt(0), [x, z] = [TX + Math.sin(f.a - 0.16) * (TR - 0.7), Math.cos(f.a - 0.16) * (TR - 0.7)]; add(x, 0, z, 0.95, () => at?.gallery ? 'Up to the lamp' : 'Look up the stair', () => { if (at?.gallery) void leaveLighthouse(ctx, true); else ctx.ui.toast(`${STEPS} steps here, and about sixty after that.`) }, 0.5)
  { const [cx, cz] = spot(334, 0.7); add(cx, 0.9, cz, 1.0, () => W.up > 0.93 || W.to > W.up ? null : 'Wind the clockwork', () => { W.to = Math.min(1, W.up + 0.36); void ctx.player.act('crank', new THREE.Vector3(...[cx, 1, cz] as [number, number, number])) }, 0.45) }
  { const [x, z] = spot(216, 0.5); add(x, 1.5, z, 1.0, () => 'Look at the keepers', () => ctx.ui.toast(FACES[face++ % FACES.length]), 0.2) }
  { const [x, z] = spot(276, 1.3); add(x, 1.6, z, 0.8, () => 'Read the flags', () => ctx.ui.toast('S, O, U, P. It can be read from two miles out to sea.'), 0.1) }
  { const [x, z] = spot(116, 0.8); add(x, 0.6, z, 1.0, () => 'Look at the game', () => ctx.ui.toast(['Black to move. The keeper is also black, and is thinking.', 'White is losing, and says it is the light.'][face++ % 2]), 0.3) }
  add(spot(188, 0.8)[0], 0.8, -2.2, 1.2, () => 'Read the log', () => { ctx.ui.toast(LOG[page++ % LOG.length]); ctx.audio.play('ui-open') }, 0.4)
}
export const lighthouseSystem: System = {
  name: 'lighthouse',
  setup(c) {
    ctx = c; clockwork(); c.events.on('space', () => { if (owned.has(ID) && !(c.space.id === 'house' && zoneNow() === ID || c.space.id === 'house' && Math.abs(c.player.position.x - TX) < 5)) { strip(); refresh(true) } })
    dev({ group: 'House', label: 'The lighthouse, inside', find: 'keeper tower round saltings room lamp', state: () => lighthouseRoom.inside ? 'You are in it' : 'Nobody in', actions: { Go: async c => { if (c.space.id !== 'world') await c.enter('world', -8, 68, 0); const p = c.player.position; await enterLighthouse(c, { door: { x: p.x, z: p.z, yaw: c.player.yaw }, eye: { x: p.x, y: p.y + 9, z: p.z, r: 2 } }) } } })
  },
  update(_c, dt) {
    if (!lighthouseRoom.inside || !weight) return
    if (W.to > W.up) { W.up = Math.min(W.to, W.up + dt * 0.17); W.tick -= dt; if (W.tick < 0) { W.tick = 0.13; ctx.audio.play('ui-click', { pitch: 0.55 + W.up * 0.25, volume: 0.5 }) } if (W.up >= W.to && W.up > 0.93) ctx.ui.toast('Wound to the top. Up there, something agrees.') } else W.to = W.up = Math.max(0, W.up - dt * 0.0009)
    if (settle > 0 && (settle -= dt) <= 0) reprobe(); set(); green.drum.visible = true; green.view.uWet.value = 0; green.view.uLift.value = light.day; if (at && ctx.quality !== 'low' && Math.abs(green.hour - ctx.clock.hour) > 0.75) takeView(ctx, at.eye)
  },
}
