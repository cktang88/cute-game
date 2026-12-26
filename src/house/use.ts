/** Living in it: doors, chairs, bed, fire, music, tea, and the business of arranging flowers. */
import { lazyIcon } from '../ui/journal.ts'
import * as THREE from 'three'
import type { Carry, CritterRig, Ctx, Interactable, System } from '../core/types.ts'
import { otherSide } from '../core/record.ts'
import { settings } from '../core/settings.ts'
import { openMirror } from '../critters/index.ts'
import type { Engine } from '../ui/audio/engine.ts'
import { type Placed, batches, byU, furn, home, local, lookAgain, model, solidOf, optsFor, refresh, shownNow, swimTanks, toWorld, touch } from './home.ts'
import { bedspot, blanket, tailRoom } from '../critters/perch.ts'
import { Build } from './geo.ts'
import { zoneNow } from './light.ts'
import { OPENINGS, SIDES, SPOTS, STAIR, ROOMS, inRoom, theirs, owned, room, roomAt, sideOrigin, toU, type RoomId } from './plan.ts'
import { ceilAt } from './shell.ts'
import { snaps } from './art.ts'
import { decor } from './decorate.ts'
import { hangSigns } from './signs.ts'
import { flick, hangSwitches, nextSwitch, switches } from './switch.ts'
import { expand, openPlan } from './rooms.ts'
import { openCamera } from './photo.ts'
import { boiling, putOn, taken, teaSetup, teaUpdate, warm, seatFor } from './tea.ts'
export { eveningFalls, guestHere, guestLeft, guestSeat, onKettle, seatGuest, type Seat } from './tea.ts'
import { dream, dreamsSetup, steeped } from './dreams.ts'
import { journal } from '../ui/journal.ts'
import { songs } from '../ui/audio/songbook.ts'
import { oven, ovenHush, ovenPrompt, ovenUpdate, useOven } from './oven.ts'
import { openBench, openTrays } from '../shop/index.ts'
let ctx: Ctx, mine: Interactable[] = [], seen = -1; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)], say = (t: string) => ctx.ui.toast(t)
const add = (x: number, y: number, z: number, radius: number, prompt: () => string | null, interact: () => void, priority = 0, hold?: number, rm?: RoomId) => { const i: Interactable = { space: 'house', position: V(x, y, z), radius, prompt: rm ? () => reach(rm) ? prompt() : null : prompt, interact, priority, hold }; mine.push(i); ctx.interactables.add(i) }
/** Nothing is reached through a wall: only things in the room you stand in, or the ones either side of a doorway. */
const reach = (rm: RoomId) => { const P = ctx.player.position; return inRoom(room(rm), P.x, P.z, roomAt(P.x, P.z) ? 0 : -0.35) }
const go = (s: { x: number; z: number; yaw?: number }) => { const y = s.yaw; void ctx.enter('house', s.x, s.z, y) }
// ---------------------------------------------------------------- sound
const engine = () => (ctx.audio as unknown as { engine: Engine | null }).engine, hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
interface Tune { name: string; beat: number; /** [beat, midi, beats, loudness] */ notes: [number, number, number, number][]; len: number }
/** Little pieces built from a chord row: bass on the first beat, inner voice, and a tune that likes to come home. */
function compose(name: string, beat: number, meter: number, key: number, row: number[][], mel: (number | null)[]): Tune { const notes: Tune['notes'] = []; row.forEach((c, b) => { const t = b * meter; notes.push([t, key - 24 + c[0], meter * 0.9, 0.5]); for (let i = 1; i < meter; i++) for (const n of c.slice(1)) notes.push([t + i, key - 12 + n, 0.8, 0.2]) }); mel.forEach((m, i) => { if (m !== null) notes.push([i * 0.5, key + m, 0.9, 0.62]) }); notes.sort((a, b) => a[0] - b[0]); return { name, beat, notes, len: row.length * meter } }
const _ = null, TUNES = [
  compose('Waltz for a Damp Umbrella', 0.42, 3, 65, [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 17], [9, 12, 16], [4, 7, 11], [5, 9, 12], [0, 4, 7], [2, 5, 9], [7, 11, 17], [0, 4, 7], [0, 4, 7]], [7, _, _, 9, 12, _, 16, _, _, 14, 12, _, 9, _, 12, _, 9, _, 7, _, _, _, _, _, 7, _, _, 9, 12, _, 11, _, _, 12, 14, _, 17, _, 16, _, 12, _, 14, _, _, _, _, _, 12, _, _, 14, 16, _, 19, _, _, 16, 11, _, 12, _, 9, _, 5, _, 7, _, _, _, 4, _, 5, _, 9, _, 14, _, 11, _, _, 14, 17, _, 16, _, 12, _, 7, _, 12, _, _, _, _, _]),
  compose('The Badger Regrets', 0.5, 4, 62, [[0, 3, 7, 10], [5, 8, 12, 15], [10, 14, 17], [3, 7, 10, 14], [8, 12, 15], [2, 5, 8, 12], [7, 11, 14, 17], [0, 3, 7, 10]], [_, 7, 10, 12, 15, _, 14, 12, 8, _, _, 10, 12, _, _, _, _, 5, 8, 10, 14, _, 12, 10, 7, _, _, _, _, _, 3, 5, 8, _, 7, 5, 3, _, 0, _, 2, _, 5, _, 8, _, 7, _, 11, _, _, 7, 5, _, 2, _, 3, _, 0, _, _, _, _, _]),
  compose('Slow Boat, Quick Tea', 0.31, 4, 67, [[0, 4, 9], [9, 12, 16], [2, 5, 9], [7, 11, 14], [0, 4, 9], [9, 13, 16], [2, 5, 9], [7, 11, 14], [5, 9, 12], [6, 9, 12], [0, 7, 16], [9, 13, 16], [2, 6, 9], [7, 11, 17], [0, 4, 9], [7, 11, 14]], [4, _, 7, 9, _, 7, 9, _, 12, _, _, 9, 7, _, 4, _, 5, _, 9, 12, _, 9, 12, _, 14, _, _, 11, 7, _, _, _, 4, _, 7, 9, _, 7, 9, _, 13, _, _, 16, 13, _, 9, _, 14, _, 12, 9, _, 5, 9, _, 7, _, _, 11, 14, _, _, _, 17, _, 16, 14, _, 12, 9, _, 18, _, 16, 12, _, 9, 6, _, 16, _, _, 12, 7, _, 4, _, 13, _, 16, _, 19, _, 16, _, 18, _, 14, _, 9, _, 6, _, 17, _, 14, _, 11, _, 7, _, 12, _, _, 7, 9, _, 12, _, _, _, _, _, _, _, _, _])]
let play: { u: number; tune: Tune; t0: number; i: number; out: GainNode; x: number; z: number } | null = null
function music(p: Placed | null) {
  const e = engine(); if (play) { const old = play; const t = e!.ac.currentTime; old.out.gain.setTargetAtTime(0, t, 0.15); e!.music.gain.setTargetAtTime(settings.music ** 2 * 1.25, t + 0.5, 1.2); play = null; } if (!p) return; const tune = pick(TUNES.filter(t => t.name !== lastTune)); lastTune = tune.name; say(pick(['You play it from memory. Most of it.', 'The left hand is confident. The right hand is trying.'])); if (!e) return
  const t = e.ac.currentTime, out = e.ac.createGain(); out.gain.value = 1; out.connect(e.effects); const wet = e.ac.createGain(); wet.gain.value = 0.35; out.connect(wet).connect(e.room); e.music.gain.setTargetAtTime(0, t, 0.6)
  play = { u: p.u, tune, t0: t + 0.4, i: 0, out, x: p.x, z: p.z }
}
let lastTune = ''
/** Whoever plays sits: on a stool that already stands there, or on the piano's own, drawn out from under the keys. Only where there is no room for either do they stand. */
let atPiano = 0, pianoT = 0, seated = false; const OUT = 0.44
function sitAtPiano(p: Placed) {
  const [x, z] = toWorld(p, 0, 0.2 + OUT), near = home.items.find(q => q.room === p.room && q.u !== p.u && furn(q).kind === 'floor' && furn(q).seats?.length === 1 && Math.hypot(q.x - x, q.z - z) < 0.3), h = near ? near.y + furn(near).seats![0].y : p.y + 0.48
  const blocked = !near && [...ctx.space.colliders].some(c => (c.y0 ?? 0) < 0.6 && solidOf(c) !== p.u && (c.kind === 'circle' ? Math.hypot(x - c.x, z - c.z) < c.r + 0.12 : (() => { const k = Math.cos(c.yaw ?? 0), n = Math.sin(c.yaw ?? 0), dx = x - c.x, dz = z - c.z; return Math.abs(dx * k - dz * n) < c.hx + 0.12 && Math.abs(dx * n + dz * k) < c.hz + 0.12 })()))
  atPiano = p.u; pianoT = 0; seated = !blocked; own = !near && !blocked; if (seated) ctx.player.sit(V(near ? near.x : x, h, near ? near.z : z), p.r + Math.PI)
}
let own = false
const leavePiano = () => { atPiano = 0; music(null) }
/** Music begins once they sit, and ends when they get up or walk off. */
function piano(dt: number) {
  if (!atPiano) return; const p = byU(atPiano), was = pianoT; pianoT += dt; if (!p || ctx.space.id !== 'house') { leavePiano(); return } if (was < 1.5 && pianoT >= 1.5) music(p); const P = ctx.player.position
  if (pianoT > 2.4 && (seated ? ctx.player.state !== 'sit' : Math.hypot(P.x - p.x, P.z - p.z) > 2.2) || pianoT > 4 && engine() && !play) leavePiano()
}
function pump() { const e = engine(); if (!play || !e) return; const n = play.tune.notes, now = e.ac.currentTime; const P = ctx.player.position, d = Math.hypot(P.x - play.x, P.z - play.z); play.out.gain.setTargetAtTime(1 / (1 + (d / 6) ** 2), now, 0.2); while (play.i < n.length && play.t0 + n[play.i][0] * play.tune.beat < now + 0.3) { const [b, m, l, g] = n[play.i++], t = play.t0 + b * play.tune.beat + Math.random() * 0.012, dur = l * play.tune.beat, f = hz(m); e.tone(t, { f, type: 'triangle', a: 0.003, d: 1.1 + dur, g: g * 0.2, out: play.out }); e.tone(t, { f: f * 2.003, a: 0.002, d: 0.5, g: g * 0.05, out: play.out }) } if (play.i >= n.length && now > play.t0 + play.tune.len * play.tune.beat) { music(null) } }
// ---------------------------------------------------------------- sleeping
/** Up onto the bed, sitting a moment, then back onto the pillow and under the blanket; and in the morning the same the other way about. */
function toBed(p: Placed) {
  const f = furn(p), m = model(p), spin = f.size[0] > f.size[2] * 1.3 ? Math.PI / 2 : 0 /* a daybed is lain on along its length */, dims = (spin ? [f.size[2], f.size[1], f.size[0]] : f.size) as [number, number, number]; if (spin) p = { ...p, r: p.r + spin }
  const P = ctx.player, size = P.look.size, from = P.position.clone(), yaw0 = P.yaw, q = bedspot(m, dims, f.seats?.[0].y ?? Math.min(0.66, f.size[1] * 0.62), local(p, from.x, from.z)[0] < 0 ? -1 : 1, size, spin), W = (x: number, y: number, z: number) => { const [a, b] = toWorld(p, x, z); return V(a, p.y + y, b) }, sit = W(q.x, q.top + 0.04 * size, q.hipZ), flat = W(q.x, q.y, q.z), E = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
  const cloth = blanket(m, dims, q, size, spin), hold = new Build().mat2(optsFor(f, p).cloth2).raw(cloth.p, cloth.n, cloth.u, cloth.i).done(), sheet = (hold.children[0] as THREE.Mesh).geometry; hold.children[0].userData.always = hold.children[0].userData.alone = true; hold.position.set(p.x, p.y, p.z); hold.rotation.y = p.r; hold.visible = false; home.scene.add(hold)
  let t = 0, out = -1, gone = false, breath = 0; const turn = Math.atan2(Math.sin(p.r - yaw0), Math.cos(p.r - yaw0))
  const c: Carry = { sit: false, lie: false, asleep: 0, tilt: 0, eye: { at: W(q.x, q.top + 0.25, (q.hipZ + q.head[2]) / 2), dist: 2.5, pitch: 0.72, yaw: p.r + (q.x > 0 ? 0.5 : -0.5), always: true }, off() { gone = true; if (P.look.bag || P.look.hat || P.look.glasses) (P as unknown as { rig: CritterRig }).rig.setLook(P.look); hold.removeFromParent(); hold.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }) }, at(dt, o) {
    let k: number; if (out >= 0) { out += dt; k = Math.max(0, 1.9 - out) } else { t += dt; k = Math.min(1.9, t) } // one and the same way in and out
    const up = E(0, 0.45, k), back = E(0.85, 1.75, k), a = out < 0 ? E(1.7, 2.3, t) : 1 - E(-0.9, -0.2, out - 0.9); c.sit = k > 0.2 && k < 0.95; c.lie = k >= 0.95; c.tilt = q.tilt * back; c.asleep = a
    o.lerpVectors(from, sit, up); o.y += 0.3 * Math.sin(Math.PI * up) * (up < 1 ? 1 : 0); if (back) o.lerp(flat, back); breath += dt * 1.6; hold.visible = back > 0.3; if (hold.visible) cloth.lay(sheet, E(0.3, 1, back), a * Math.sin(breath)); return yaw0 + turn * up } }
  P.carry(c); if (P.look.bag || P.look.hat || P.look.glasses) (P as unknown as { rig: CritterRig }).rig.setLook({ ...P.look, bag: undefined, hat: undefined, glasses: undefined }) /* nobody goes to bed in those */; const until = async (s: number) => { while (!gone && t < s) await wait(40) }
  return { until, async up() { await wait(500); out = 0; while (!gone && out < 1.9) await wait(30); if (!gone && P.carried === c) { P.carry(null); P.teleport(from.x, from.z, yaw0) } } }
}
async function sleep(p: Placed) {
  const b = furn(p), f = document.getElementById('fade'), un = ctx.input.lock('sleep'), h = ctx.clock.hour, nap = h > 6 && h < 17.5, bed = toBed(p); await bed.until(3.7); f?.classList.add('on'); await wait(1300)
  if (nap) ctx.clock.hour = h < 13 ? h + 2 : 20; else { if (h > 7) { ctx.clock.day++; ctx.clock.hour = 7; ctx.events.emit('day', { day: ctx.clock.day }) } else ctx.clock.hour = 7 } for (const q of home.items) if (furn(q).fire && !nap && q.id !== 'range') { q.off = true; touch(q) } home.relight = true; refresh(true); ctx.save.write(); await wait(700); f?.classList.remove('on'); await bed.up(); un(); say(nap ? h < 13 ? 'Two hours, gone. No regrets.' : 'Evening. Somebody ought to see to the lamps.' : dream())
}
// ---------------------------------------------------------------- arranging finds
export function arrange(p: Placed) {
  const h = furn(p).hold!, el = document.createElement('div'); el.className = 'col'; const draw = () => { p.fill ??= []; const fits = (id: string) => { const d = ctx.items.get(id); if (h.fits && !h.fits(id)) return false; return h.accept.includes(d.category) || h.accept.includes(id) || !!d.tags?.some(t => h.accept.includes(t)) }, have = ctx.inventory.all().filter(i => fits(i.id)), cell = (id: string, n: number, on: () => void, label: string) => { const b = document.createElement('button'); b.className = 'cell'; b.type = 'button'; b.dataset.cat = ctx.items.get(id).category; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = `<img alt="">${n > 1 ? `<span class="n">${n}</span>` : ''}`; lazyIcon(b.querySelector('img')!, id); b.onclick = on; return b }
    const sec = (t: string, cells: HTMLElement[], none: string) => { const s = document.createElement('div'); s.className = 'col'; s.innerHTML = `<div class="h2">${t}</div>`; if (cells.length) { const g = document.createElement('div'); g.className = 'grid'; g.append(...cells); s.append(g) } else s.insertAdjacentHTML('beforeend', `<p class="soft">${none}</p>`); return s }
    const change = () => { touch(p); refresh(true); ctx.audio.play('place', { pitch: 1.5 }); draw() }
    el.replaceChildren(sec(`In it (${p.fill.length} of ${h.spots.length})`, p.fill.map(([id], i) => cell(id, 1, () => { p.fill!.splice(i, 1); ctx.inventory.add(id, 1); change() }, `Take out ${ctx.items.get(id).name}`)), 'Empty, but hopeful.'), sec('From your bag', have.map(i => cell(i.id, i.n, () => { const used = new Set(p.fill!.map(q => q[1])), s = h.spots.findIndex((_, k) => !used.has(k)); if (s < 0) { say('Full. Tastefully so.'); return } if (!ctx.inventory.remove(i.id, 1)) return; p.fill!.push([i.id, s]); change() }, `Add ${ctx.items.get(i.id).name}`)), `No ${h.what} in the bag just now.`)) }
  draw(); ctx.ui.open({ id: 'arrange', title: furn(p).name, element: el, width: 'narrow', side: 'right' })
}
export function frame(p: Placed) { const el = document.createElement('div'); el.className = 'house-homes'; if (!snaps.length) el.innerHTML = '<p class="soft">No pictures yet. Press P anywhere to take a photograph, or sit down at a picnic and draw what you see.</p>'; for (const s of [...snaps].reverse()) { const b = document.createElement('button'); b.type = 'button'; b.className = s.id === p.snap ? 'on' : ''; b.innerHTML = `<img alt="${s.id[0] === 'd' ? 'Drawing' : 'Photograph'} from day ${s.day}" src="${s.url}"><span class="house-under">${s.at ?? `Day ${s.day}`}</span>`; b.onclick = () => { p.snap = s.id; touch(p); refresh(true); ctx.audio.play('place'); ctx.ui.close('frame'); ctx.save.write() }; el.append(b) } ctx.ui.open({ id: 'frame', title: 'Choose a picture', element: el, width: 'narrow', side: 'right' }) }
// ---------------------------------------------------------------- everything within reach
const PEEK = ['A cloud shaped like a different cloud.', 'The village, very small and very busy.', 'Somebody across the lake is looking back.', 'The moon has more craters than it admits.', 'A star. Then, on reflection, a moth.']
/** A bed is wide: it answers from whichever edge one stands at, not from its middle, where every stool beside one is nearer. */
const beds: [Interactable, Placed][] = []
/** In a seat, E gets up again, whatever else is in reach. */
let sitting: Interactable | null = null, sat = false
function rise() {
  const P = ctx.player; if (P.state === 'sit') sat = true; else if (sat) { sat = false; chair = false }
  if (!sitting) ctx.interactables.add(sitting = { space: 'house', position: V(0, -99, 0), radius: 1, priority: 5, turn: false, prompt: () => chair && sat && !atPiano ? 'Get up' : null, interact: () => { for (const t of ['keydown', 'keyup']) setTimeout(() => dispatchEvent(new KeyboardEvent(t, { code: 'Space' })), t === 'keyup' ? 90 : 0) } }); if (chair) sitting.position.copy(P.position); else sitting.position.y = -99
}
let chair = false
function bedside() { const P = ctx.player.position; for (const [i, p] of beds) { const f = furn(p), hx = f.size[0] / 2 - 0.1, hz = f.size[2] / 2 - 0.1, [u, v] = local(p, P.x, P.z), [x, z] = toWorld(p, Math.max(-hx, Math.min(hx, u)), Math.max(-hz, Math.min(hz, v))); i.position.set(x, p.y, z); i.radius = 1; i.priority = ctx.clock.hour > 20 || ctx.clock.hour < 6 ? 0.6 : 0.1 /* at night nobody walks up to a bed for the flowers */ } }
function sync() {
  beds.length = 0
  mine.forEach(i => ctx.interactables.delete(i)); mine = []; const cap = (s: string) => s[0].toLowerCase() + s.slice(1)
  add(0, 0, 6.2, 1.5, () => 'Go outside', () => { music(null); void ctx.enter('world', -8, 68, 0) }, 1); if (owned.has('attic')) { add(SPOTS.stairFoot.x, 0, SPOTS.stairFoot.z, 1.1, () => 'Up to the attic', () => go(SPOTS.atticIn), 1); add(SPOTS.attic.x - 0.9, 0, SPOTS.attic.z, 1.2, () => 'Down to the hall', () => go({ x: -1.75, z: 1.9, yaw: 0 }), 1) } else add(SPOTS.stairFoot.x, 0, SPOTS.stairFoot.z, 1.1, () => 'Plan a room upstairs', () => openPlan(ctx, 'attic'))
  if (owned.has('cellar')) { add(SPOTS.cellarDoor.x, 0, SPOTS.cellarDoor.z, 1.0, () => 'Down to the cellar', () => go(SPOTS.cellarIn), 1); add(SPOTS.cellar.x + 0.8, 0, SPOTS.cellar.z, 1.2, () => 'Up to the hall', () => go({ x: -0.3, z: -1.7, yaw: Math.PI / 2 }), 1) } else add(SPOTS.cellarDoor.x, 0, SPOTS.cellarDoor.z, 1.0, () => 'Try the cellar door', () => openPlan(ctx, 'cellar'))
  for (const o of OPENINGS) if (o.b && o.alt && owned.has(o.a) && !owned.has(o.b)) { const r = room(o.a), [ox, oz] = sideOrigin(r, o.side), [x, z] = toWorld({ x: ox, z: oz, r: SIDES[o.side].yaw }, toU(r, o.side, o.c), 0.3), id = o.b; add(x, 0, z, 1.3, () => `Picture a ${cap(room(id).name)} here`, () => openPlan(ctx, id), -1, undefined, o.a) }
  hangSigns(); hangSwitches(); for (const s of switches) add(s.x, 0, s.z, 1.05, () => nextSwitch(s.room)?.say ?? null, () => flick(s.room), 0.02, undefined, s.room)
  for (const p of home.items) { const f = furn(p), T = p.p ? home.items.find(i => i.u === p.p) : null, under = T ? furn(T) : null, R = (d: number) => Math.max(0.9, Math.hypot(f.size[0], f.size[2]) / 2 + d, under ? Math.hypot(under.size[0], under.size[2]) / 2 + 0.65 : 0) /* across a table with its chairs pushed in */, at = (pr: () => string | null, on: () => void, k = 0, d = 0.75) => add(p.x, p.y, p.z, f.kind === 'ceiling' ? 1.55 : R(d), pr, on, k, undefined, p.room)
    if (f.bed && theirs(p.room)) continue
    if (f.bed) { at(() => ctx.clock.hour > 6 && ctx.clock.hour < 17.5 ? ctx.clock.hour < 13 ? 'Have a nap' : 'Nap until the lamps are lit' : 'Sleep until morning', () => void sleep(p), 0.1); beds.push([mine[mine.length - 1], p]) }
    else if (f.use === 'piano') at(() => atPiano === p.u ? 'Stop playing' : 'Play something', () => { if (atPiano === p.u) leavePiano(); else sitAtPiano(p) }, 0.2)
    else if (f.use === 'bath') at(() => 'Get in', () => { const [x, z] = toWorld(p, -0.1, 0); ctx.player.sit(V(x, 0.36, z), p.r + Math.PI / 2); ctx.audio.play('splash', { volume: 0.5 }); warm.push({ x, y: 0.62, z, t: 40 }); say(pick(['The world can wait. It is good at it.', 'Too hot. Perfect.', 'You have taken off nothing, being mostly fur.'])) }, 0.1)
    else if (f.seats?.length) at(() => taken(p.u) && f.seats!.length < 2 || ctx.player.state === 'sit' ? null : 'Sit down', () => { let b = f.seats![0], bd = 1e9; const P = ctx.player.position; for (const s of f.seats!) { const [x, z] = toWorld(p, s.x, s.z), d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = s } } const s = seatFor(p, b, ctx.player.look.size, tailRoom(ctx.player.look.species)); chair = true; ctx.player.sit(V(s.x, s.y, s.z), s.yaw, !f.bed && f.size[1] > b.y + 0.25 /* a back to lean on: the tail comes round the side */) }, 0, 0.45)
    if (f.fire) at(() => p.id === 'range' && (oven.loaf || ovenPrompt()) ? null : p.off ? 'Light the fire' : 'Put the fire out', () => { p.off = !p.off || undefined; touch(p); refresh(true); ctx.audio.play(p.off ? 'water' : 'craft', { volume: 0.6 }); if (!p.off) say(pick(['First match. Nobody saw, but still.', 'It catches. The room leans in.', 'Third match. We will say first.'])) }, 0.1, 0.9)
    else if (f.lamp && !f.use) at(() => p.off ? `Light the ${cap(f.name)}` : null, () => { p.off = undefined; touch(p); refresh(true); ctx.audio.play('ui-click') }, -0.05, 0.6), f.kind !== 'ceiling' && at(() => p.off ? null : `Put out the ${cap(f.name)}`, () => { p.off = true; touch(p); refresh(true); ctx.audio.play('ui-click', { pitch: 0.7 }) }, -0.05, 0.4)
    if (f.use === 'gramophone') at(() => otherSide.label?.() ?? (songs.now?.asked ? 'Next song' : 'Choose a record'), () => { if (otherSide.label?.()) otherSide.turn!(V(p.x, p.y + 0.55, p.z)); else if (songs.now?.asked) songs.next(); else journal.open('songs') }, 0.2)
    if (f.use === 'mirror') at(() => 'Look in the mirror', () => openMirror(ctx), 0.2 /* as much as a record player beside it: the nearer one answers */, 0.9)
    if (f.use === 'kettle') at(() => boiling(p.u) ? null : 'Put the kettle on', () => { putOn(p); steeped() }, 0.15, 0.8)
    if (p.id === 'range') at(ovenPrompt, () => useOven(p), 0.25, 0.9)
    if (f.use === 'bench') at(() => 'Sit down at the bench', () => openBench(ctx), 0.35)
    if (f.use === 'trays') at(() => shownNow().length ? 'Look closer' : 'Look at the empty velvet', () => { if (shownNow().length) openTrays(ctx); else say('Nothing in it yet. Whatever you make at a jeweller\u2019s bench leaves a copy here.') }, 0.3)
    if (f.use === 'globe') at(() => 'Spin the globe', () => { whirl.set(p.u, 9); say(pick(['Your finger lands in the sea. Again.', 'Somewhere warm, by the look of it.', 'You are here. Good choice.'])) }, 0.1)
    if (f.use === 'telescope') at(() => 'Look through it', () => say(pick(PEEK)), 0.1); if (f.use === 'clock') at(() => null, () => {}, 0)
    if (f.hold) at(() => f.hold!.verb, () => arrange(p), 0.05, 0.7); if (f.id.startsWith('photo-frame')) at(() => p.snap ? 'Change the picture' : 'Choose a picture', () => frame(p), 0.05, 0.9) }
}
const whirl = new Map<number, number>()
/** The music stops. */
export const hush = () => leavePiano()
export function wire(c: Ctx) {
  ctx = c; teaSetup(c); dreamsSetup(c); const door = V(-8, ctx.spaces.world.groundAt(-8, 66.5), 66.5); ctx.interactables.add({ space: 'world', position: door, radius: 2, priority: 1, prompt: () => 'Go inside', interact: () => void ctx.enter('house', SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw) })
  ctx.events.on('space', () => { seen = -1; if (ctx.space.id !== 'house') leavePiano() })
}
/** The record goes round while there is music. */
let songT = 0, turning = false
/** Whoever walks on at the foot of the stairs goes up them; where there is nothing yet, one is told what there could be. */
let push = 0, spoke = -1e3
function mount(dt: number) {
  const p = ctx.player.position, mv = ctx.input.move; if (decor.on || ctx.input.locked || ctx.ui.openPanel || zoneNow() !== 'main' || Math.hypot(mv.x, mv.y) < 0.3 || p.x < STAIR.x0 || p.x > STAIR.x1 + 0.1 || p.z < STAIR.z1 || p.z > STAIR.z1 + 0.62 || Math.cos(ctx.player.yaw) > -0.75) { push = 0; return }
  if ((push += dt) < 0.35) return; push = -1.5; if (owned.has('attic')) go(SPOTS.atticIn); else if (ctx.time - spoke > 60) { spoke = ctx.time; ctx.ui.toast('Up there is only the roof as yet, and the light through it. With E here you can plan a room.') }
}
export const useSystem: System = { name: 'house-use', setup() {}, update(_c, dt) {
  if (!decor.on && ctx.input.pressed('photo') && !ctx.input.locked && !ctx.ui.openPanel) openCamera(ctx); if (ctx.space.id !== 'house' || !home.ready) { ovenHush(); return } if (seen !== home.rev && !decor.on) { seen = home.rev; sync(); (ctx.audio as any).fire = home.items.some(p => furn(p).fire && !p.off) ? 1 : 0 } bedside(); rise(); pump(); piano(dt); mount(dt)
  const h = ctx.clock.hour, m = (h % 1) * 60; for (const b of batches.values()) if (b.g.visible) for (const o of b.live) { if (o.name === 'hand-h') o.rotation.z = -(h % 12) / 12 * Math.PI * 2; else if (o.name === 'hand-m') o.rotation.z = -m / 60 * Math.PI * 2; else if (o.name === 'pendulum') o.rotation.z = Math.sin(ctx.time * 3.14) * 0.1; else if (o.name === 'record') { if (turning) o.rotateY(-dt * 4.6) } else if (o.name === 'piano-stool') { const d = o.userData; d.at ??= o.position.clone(); const want = own && atPiano === d.u ? OUT : 0; d.out = (d.out ?? 0) + (want - (d.out ?? 0)) * Math.min(1, dt * 5); o.position.copy(d.at); o.translateZ(d.out) } else if (o.name === 'globe') { const w = whirl.get(o.userData.u) ?? 0; if (w > 0.02) { o.rotateY(w * dt); whirl.set(o.userData.u, w * Math.exp(-dt * 0.9)) } } }
  if ((songT -= dt) < 0) { songT = 0.5; turning = !!songs.now; if (!decor.on && !ctx.ui.openPanel && lookAgain()) refresh() }
  swimTanks(dt); teaUpdate(dt); ovenUpdate(ctx, dt)
} }
void byU; void ROOMS; void ceilAt; void expand; void _
