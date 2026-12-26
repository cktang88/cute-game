/**
 * Chambers: Sable's room under the northern dormer of the Lantern Inn. It has one window, on the side of the player's workbench, and that has been shut since a complaint about hammering.
 * You get it open. Nothing here is the player's and none of the furniture is saved, as in tower.ts and clockroom.ts.
 */
import * as THREE from 'three'
import type { Ctx, CritterRig, Interactable, System } from '../core/types.ts'
import { doorstep } from '../core/doorstep.ts'
import { dev } from '../core/dev.ts'
import { S as shop, did } from '../shop/state.ts'
import { SABLE } from '../shop/people/c.ts'
import { Build, CLOTHS, S, WOODS } from './geo.ts'
import { green, takeView } from './green.ts'
import { hang, home, on, own, put, refresh } from './home.ts'
import { poi } from '../world/layout.ts'
import { doors } from '../shop/people/rooms.ts'
import { owned, planChanged } from './plan.ts'
import { state as light, zoneNow } from './light.ts'
import { reprobe } from './mirror.ts'
import { finishBuild } from './index.ts'

const ID = 'chambers' as const, CX = 220, WX = CX - 2.8, W = { w: 1.5, sill: 0.8, head: 2.0 }
/** Behind the inn, on the grass, and the way one looks coming out. */
const DOOR = { x: 109.5, z: 99.1, yaw: Math.PI / 2 }, /** in front of the dormer: towards the green, and Bramble House beyond it */ EYE = { x: 103.0, z: 100.1, up: 6.5 }
let ctx: Ctx, bits: Interactable[] = [], sable: CritterRig | null = null
/** How far the window has got: painted shut, cut free, pushed, wedged. */
const st = { win: 0, /** the evening somebody worked late at the bench, and the one the paw was seen */ late: -1, paw: -1 }
const step = (id: string) => shop.people[id]?.story ?? 0, has = (w: string) => shop.did.includes(w)
const athome = () => { const h = ctx.clock.hour; return h >= 23 || h < 8 }

function furnish() {
  put('rug-runner', ID, CX - 0.3, 0.05, 90); put('_file-wall', ID, CX - 1.2, -2.5); put('_evidence', ID, CX + 1.75, -2.46)
  put('_judge-desk', ID, CX + 0.35, -0.62); put('_judge-chair', ID, CX + 0.35, -1.32); put(step('barnaby') >= 5 ? '_second-chair-c' : '_second-chair', ID, CX + 0.35, 0.36, 180)
  put('hall-bench', ID, WX + 0.34, 0, 90); put('_ivo-bed', ID, CX - 1.72, 2.16, 90)
  const t = put('bistro-table', ID, CX + 0.7, 2.12); put('bentwood-chair', ID, CX + 0.08, 2.14, 90); on(t, 'cup-on-table', -0.18, 0.03, 20); if (has('hb-found')) { put('bentwood-chair', ID, CX + 1.32, 2.12, -90); on(t, 'cup-on-table', 0.18, -0.03, 200) }
  hang('_inn-door', ID, 'e', 0.95, 0); hang('_notice', ID, 'w', -1.55, 1.25); hang('_hedge', ID, 's', CX - 1.75, 1.32); if (step('sable') >= 5) hang('_by-law', ID, 's', CX - 0.35, 1.3); if (has('hb-found')) hang('_garden-map', ID, 's', CX + 0.75, 1.36)
  put('midnight-floor-lamp', ID, CX + 2.4, -1.55)
}
// ---------------------------------------------------------------- the window
const moving = new THREE.Group(); let leaves: THREE.Object3D[] = [], paint: THREE.Object3D, wedge: THREE.Object3D, drape: THREE.Object3D[] = [], open = 0, want = 0, sag = 0, settle = 0, seen = ''
function build() {
  const fr = WOODS.white, X = WX - 0.2, H = W.head - W.sill; { const b = new Build(); b.mat(fr); for (const s of [-1, 1]) b.box(0.07, H, 0.06, X, W.sill, s * (W.w / 2 - 0.03), { b: 0.006 }); for (const y of [W.sill, W.head - 0.06]) b.box(0.07, 0.06, W.w, X, y, 0, { b: 0.006 }); moving.add(b.done()) }
  leaves = [-1, 1].map(s => { const b = new Build(), w = W.w / 2 - 0.065, h = H - 0.13; b.mat(fr); for (const z of [0.025, w - 0.025]) b.box(0.04, h, 0.05, 0, 0, -s * z, { b: 0.006 }); for (const y of [0, h / 2 - 0.015, h - 0.05]) b.box(0.036, y && y < h - 0.06 ? 0.026 : 0.05, w, 0, y, -s * w / 2, { b: 0.005 }); b.matGlass('#e6f0ee').box(0.004, h - 0.04, w - 0.04, 0, 0.02, -s * w / 2, { b: 0.0005 }); b.mat(S.brass).box(0.03, 0.012, 0.1, 0.03, h / 2 - 0.1, -s * (w - 0.05), { b: 0.003 }); const g = b.done(); g.position.set(X, W.sill + 0.065, s * (W.w / 2 - 0.06)); moving.add(g); return g })
  // paint across the join, in several coats
  { const b = new Build(); b.mat({ c: '#efe9da', c2: '#ddd4bf', r: 0.6, l: 'paint' }); b.tube([[X + 0.026, W.sill + 0.06, 0], [X + 0.03, W.sill + 0.6, 0.004], [X + 0.026, W.head - 0.06, 0]], 0.016, { seg: 16, rad: 7 }); for (const y of [W.sill + 0.064, W.head - 0.064]) b.tube([[X + 0.028, y, -W.w / 2 + 0.06], [X + 0.032, y, 0.1], [X + 0.028, y, W.w / 2 - 0.06]], 0.012, { seg: 16, rad: 7 }); paint = b.done(); moving.add(paint) }
  // a ruling, two petals, folded eight times
  { const b = new Build(); b.mat({ c: '#efe5cb', c2: '#cbb98a', r: 0.95, l: 'patina' }).box(0.075, 0.035, 0.05, 0, 0, 0, { b: 0.006, rz: 0.12 }); b.mat({ c: '#a8392f', r: 0.7 }).cyl(0.012, 0.012, 0.004, 0.01, 0.036, 0, { seg: 12 }); wedge = b.done(); wedge.position.set(X - 0.04, W.sill + 0.05, W.w / 2 - 0.14); moving.add(wedge) }
  { const b = new Build(); b.mat(S.brass).tube([[WX + 0.09, W.head + 0.17, -1.08], [WX + 0.09, W.head + 0.17, 1.08]], 0.011, { rad: 9, seg: 4 }); for (const z of [-1.1, 1.1]) b.ball(0.024, WX + 0.09, W.head + 0.17, z, { seg: 12 }); moving.add(b.done()) }
  drape = [-1, 1].map(s => { const b = new Build(), h = 1.62, P: number[] = [], N = 28; b.mat(CLOTHS.plum); void P; for (let i = 0; i < N; i++) { const z = (i / N - 0.5) * 0.34; b.tube([[Math.sin(i * 1.3) * 0.018, 0, z], [Math.sin(i * 1.3) * 0.026, -h * 0.5, z * 0.9], [Math.sin(i * 1.3 + 0.4) * 0.034, -h, z * 1.12]], 0.0125, { seg: 8, rad: 6 }) } const g = b.done(); g.position.set(WX + 0.09, W.head + 0.165, s * 0.93); moving.add(g); return g })
  moving.name = 'chambers'; moving.visible = false; home.scene.add(moving)
}
const strip = () => { if (!owned.has(ID)) return; home.items = home.items.filter(p => p.room !== ID); owned.delete(ID); planChanged(); home.dirty.add(ID); home.relight = true; moving.visible = false; bits.forEach(b => ctx.interactables.delete(b)); bits = []; sable?.root.removeFromParent(); sable = null; seen = '' }
const fade = () => new Promise<void>(r => { document.getElementById('fade')?.classList.add('on'); setTimeout(r, 340) })
let going = false
export async function enterChambers(c: Ctx) {
  if (c.space.id !== 'world' || going) return; going = true
  try { c.audio.play('step-wood', { pitch: 0.8 }); await fade(); finishBuild(); if (!moving.children.length) build(); try { takeView(c, { x: EYE.x, y: c.spaces.world.groundAt(DOOR.x, DOOR.z) + EYE.up, z: EYE.z, r: 0.6 }, { x: CX, turn: -1 }) } catch (e) { console.error('[chambers] view', e) }
    strip(); own(ID); furnish(); home.dirty.add(ID); jobs(); want = open = st.win > 2 ? 1 : 0; moving.visible = true; await c.enter('house', CX + 1.95, 0.95, -Math.PI / 2); doorstep.at = { ...DOOR }; settle = 0.6 } finally { going = false }
}
export const leaveChambers = (c: Ctx) => c.enter('world', DOOR.x, DOOR.z, DOOR.yaw)
export const chambers = { get inside() { return ctx?.space.id === 'house' && zoneNow() === ID }, st, get athome() { return athome() } }
const say = (t: string, title: string) => ctx.ui.toast(t, { title, kind: 'info' })
function jobs() {
  const add = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, priority = 0.3) => { const i: Interactable = { space: 'house', position: new THREE.Vector3(x, y, z), radius, priority, prompt, interact }; bits.push(i); ctx.interactables.add(i) }
  add(CX + 2.6, 0, 0.95, 1.0, () => 'Down to the garden', () => void leaveChambers(ctx), 0.6)
  add(WX + 0.6, 1, 0, 1.25, () => st.win === 0 ? 'Cut the paint round the window' : st.win === 1 ? 'Push the window' : st.win === 2 ? 'Wedge it with the folded ruling' : null, () => {
    const at = new THREE.Vector3(WX, 1.2, 0); if (st.win === 0) { st.win = 1; void ctx.player.act('pick', at); ctx.audio.play('ui-click', { pitch: 0.6 }) } else if (st.win === 1) { st.win = 2; want = 1; sag = 2.2; void ctx.player.act('pick', at); ctx.audio.play('step-wood', { pitch: 0.55, volume: 1 }) } else { st.win = 3; want = 1; ctx.audio.play('done'); did('rs-window') } ctx.save.write() }, 0.9)
  // drafts; the words are the shop's to change
  add(CX + 1.75, 0.9, -1.95, 0.9, () => 'Look at the evidence', () => say('Three jars of jam, a mirror that was not haunted, and a twig. The twig has a shelf to itself.', 'Exhibits'))
  add(CX - 1.2, 1, -1.95, 1.0, () => 'Look at the files', () => say('Hedges take up two walls. "Noise" is one file. It is very thin, and the corners have gone soft.', 'Case files'))
  add(CX - 0.55, 0.8, -0.7, 0.75, () => 'Look at the register', () => say('"Bramble House: the occupant" has been struck out, and a name written in.', 'The register'))
  add(CX + 0.35, 0.5, 0.65, 0.7, () => 'Look at the second chair', () => say(step('barnaby') >= 5 ? 'It has a cushion now. It is a yellow one, and nobody has said anything about it.' : 'It is for the file. The file is on it.', 'The second chair'), 0.35)
  add(CX - 1.75, 1, 1.45, 0.8, () => 'Look at the hedge', () => say('One hedge. The tally underneath goes on past the edge of the frame.', 'From life'))
}
/** She is at home from eleven at night. She does not sleep much; she sits by the window. */
function person() { const k = athome() ? 'home' : ''; if (k === seen) return; seen = k; sable?.root.removeFromParent(); sable = null; if (!k) return; sable = ctx.makeCritter(SABLE.look); sable.root.position.set(WX + 0.42, 0.46, -0.42); sable.root.rotation.y = Math.PI / 2 - 0.5; (sable as CritterRig & { sit?: (on: boolean) => void }).sit?.(true); home.scene.add(sable.root) }
const P = new THREE.Vector3()
// ---------------------------------------------------------------- a paw at the glass
/** Whoever has hammered after nine sees, once that night and only from eleven on, a paw laid against the lit window. Nobody says anything about it, then or later. */
let paw: THREE.Group | null = null, shown = -1
/** The inn as src/explore/places/village.ts sets it down; the dormer stands 1.7 to the left of its middle. */
const INN = { x: 13.8, z: -2.2, yaw: -1.5 }
function pawAt(c: Ctx) {
  const v = poi('village'), b = new Build(), w = c.spaces.world, s = Math.sin(INN.yaw), k = Math.cos(INN.yaw), X = v.x + INN.x, Z = v.z + INN.z; b.mat({ c: '#1c1b21', c2: '#2b2a32', r: 1, l: 'wool' })
  b.tube([[0.035, 0, 0], [0.014, 0.12, 0.01], [0, 0.24, 0.014]], t => 0.058 + 0.008 * t, { seg: 8, rad: 10 }); b.push(0, 0.29, 0.016, {}, 1.25).ball(0.078, 0, 0, 0, { seg: 14, sy: 0.95 }); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.42; b.ball(0.031, Math.sin(a) * 0.082, Math.cos(a) * 0.082, 0.012, { seg: 10 }) } b.pop()
  const g = b.done({ cast: false }), at = (x: number, z: number) => [X + x * k + z * s, Z - x * s + z * k] as const, [x, z] = at(-1.52, 2.28), q = new THREE.Group(); q.add(g); g.name = 'paw'; q.position.set(x, v.flat! + 6.035, z); q.rotation.y = INN.yaw; q.visible = false; w.scene.add(q); return q
}
const night = (c: Ctx) => c.clock.hour < 8 ? c.clock.day - 1 : c.clock.day
function lookUp(c: Ctx, dt: number) {
  if (c.space.id !== 'world') { if (paw) paw.visible = false; shown = -1; return } const h = c.clock.hour, n = night(c)
  if (c.ui.openPanel === 'bench' && (h >= 21 || h < 3)) st.late = n
  if (shown < 0) { if (st.late !== n || st.paw === n || st.win > 2 || !(h >= 23 || h < 4) || step('sable') < 5 || c.ui.openPanel) return; paw ??= pawAt(c); const d = P.copy(paw.position).distanceTo(c.cam.camera.position); if (d > 48 || d < 5) return; P.project(c.cam.camera); if (P.z > 1 || Math.abs(P.x) > 0.7 || Math.abs(P.y) > 0.75) return; st.paw = n; shown = 0; paw.visible = true }
  shown += dt; const up = Math.min(1, shown / 0.7), down = Math.max(0, Math.min(1, (shown - 4.2) / 0.9)), e = up * up * (3 - 2 * up) - down * down * (3 - 2 * down); const g = paw!.children[0]; g.rotation.z = 0.05 * Math.sin(shown * 1.3); g.scale.set(1, Math.max(0.001, e), 0.35 + 0.65 * e) /* up from the sill: nothing of it is ever seen below */; if (down >= 1) { paw!.visible = false; shown = -1 }
}
export const chambersSystem: System = {
  name: 'chambers',
  setup(c) {
    ctx = c; doors.add('sable'); c.save.slice<typeof st>('chambers', { save: () => ({ ...st }), load: d => { Object.assign(st, { win: 0, late: -1, paw: -1 }, d) } })
    c.events.on('space', () => { if (owned.has(ID) && !(c.space.id === 'house' && Math.abs(c.player.position.x - CX) < 5)) { strip(); refresh(true) } })
    c.interactables.add({ space: 'world', position: new THREE.Vector3(DOOR.x - 0.7, c.spaces.world.groundAt(DOOR.x, DOOR.z) + 0.9, DOOR.z), radius: 1.3, priority: 1.6, prompt: () => has('room-sable') ? 'Up to chambers' : null, interact: () => void enterChambers(c) })
    dev({ group: 'House', label: 'Chambers', find: 'sable magistrate inn room window', state: () => `window ${['painted shut', 'cut free', 'pushed', 'open'][st.win]}`, actions: { Go: async c => { if (c.space.id !== 'world') await c.enter('world', DOOR.x, DOOR.z, 0); await enterChambers(c) }, 'Shut it again': () => { st.win = 0; want = 0 } } })
  },
  update(c, dt) {
    lookUp(c, dt)
    if (!chambers.inside || !moving.visible) return; if (settle > 0 && (settle -= dt) <= 0) reprobe(); person()
    green.drum.visible = true; green.view.uWet.value = 0; green.view.uLift.value = light.day
    // pushed and not wedged, it comes slowly back
    if (st.win === 2 && (sag -= dt) < 0) want = 0.16; if (st.win < 2) want = 0
    open += (want - open) * Math.min(1, dt * (want > open ? 5 : 1.1)); const T = ctx.time, air = open * (0.5 + 0.5 * Math.sin(T * 0.7)); leaves[0].rotation.y = -open * 1.25 - air * 0.02; leaves[1].rotation.y = -leaves[0].rotation.y; paint.visible = st.win === 0; wedge.visible = st.win > 2
    drape.forEach((d, i) => { d.rotation.z = open * (0.05 + 0.05 * Math.sin(T * 1.1 + i)); d.rotation.x = open * 0.03 * Math.sin(T * 0.8 + i * 2) })
    if (sable) { sable.lookAt(Math.hypot(ctx.player.position.x - WX, ctx.player.position.z) < 2.6 ? P.copy(ctx.player.position).setY(ctx.player.position.y + 0.7) : P.set(WX - 6, 1.2, 1)); sable.update(dt, { speed: 0, grounded: true }) }
  },
}
