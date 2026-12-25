/** Living in it: doors, chairs, bed, fire, music, tea, and the business of arranging flowers. */
import { lazyIcon } from '../ui/journal.ts'
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { openMirror } from '../critters/index.ts'
import type { Engine } from '../ui/audio/engine.ts'
import { type Placed, batches, byU, furn, home, refresh, toWorld, touch } from './home.ts'
import { OPENINGS, SIDES, SPOTS, ROOMS, inRoom, owned, room, roomAt, sideOrigin, toU, type RoomId } from './plan.ts'
import { ceilAt } from './shell.ts'
import { snaps } from './art.ts'
import { decor } from './decorate.ts'
import { expand, openPlan } from './rooms.ts'
import { openCamera } from './photo.ts'
import { boiling, putOn, taken, teaSetup, teaUpdate, warm } from './tea.ts'
export { eveningFalls, guestHere, guestLeft, guestSeat, onKettle, seatGuest, type Seat } from './tea.ts'
import { oven, ovenPrompt, ovenUpdate, useOven } from './oven.ts'
import { openBench } from '../shop/index.ts'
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
let play: { u: number; tune: Tune; t0: number; i: number; out: GainNode; piano: boolean; crackle?: AudioBufferSourceNode; x: number; z: number } | null = null
function music(p: Placed | null, piano = false) {
  const e = engine(); if (play) { const old = play; const t = e!.ac.currentTime; old.out.gain.setTargetAtTime(0, t, 0.15); old.crackle?.stop(t + 1); e!.music.gain.setTargetAtTime(settings.music ** 2 * 1.25, t + 0.5, 1.2); play = null; spin.delete(old.u) } if (!p) return; const tune = pick(TUNES.filter(t => t.name !== lastTune)); lastTune = tune.name; spin.add(p.u); say(piano ? pick(['You play it from memory. Most of it.', 'The left hand is confident. The right hand is trying.']) : `“${tune.name}”`); if (!e) return
  const t = e.ac.currentTime, out = e.ac.createGain(); out.gain.value = 1; let head: AudioNode = out; if (!piano) { const hp = e.ac.createBiquadFilter(), lp = e.ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320; lp.type = 'lowpass'; lp.frequency.value = 3100; lp.Q.value = 0.8; out.connect(hp).connect(lp); head = lp } head.connect(e.effects); const wet = e.ac.createGain(); wet.gain.value = 0.35; head.connect(wet).connect(e.room); e.music.gain.setTargetAtTime(0, t, 0.6)
  let crackle: AudioBufferSourceNode | undefined; if (!piano) { crackle = e.ac.createBufferSource(); crackle.buffer = e.buffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = (Math.random() - 0.5) * 0.012 + (Math.random() < 0.00016 ? (Math.random() - 0.5) * 0.7 : 0) }); crackle.loop = true; const g = e.ac.createGain(); g.gain.value = 0.35; crackle.connect(g).connect(out); crackle.start() } play = { u: p.u, tune, t0: t + (piano ? 0.4 : 1.2), i: 0, out, piano, crackle, x: p.x, z: p.z }
}
let lastTune = ''; const spin = new Set<number>()
function pump() { const e = engine(); if (!play || !e) return; const n = play.tune.notes, now = e.ac.currentTime; const P = ctx.player.position, d = Math.hypot(P.x - play.x, P.z - play.z); play.out.gain.setTargetAtTime(1 / (1 + (d / 6) ** 2), now, 0.2); while (play.i < n.length && play.t0 + n[play.i][0] * play.tune.beat < now + 0.3) { const [b, m, l, g] = n[play.i++], t = play.t0 + b * play.tune.beat + Math.random() * 0.012, dur = l * play.tune.beat, f = hz(m); if (play.piano) { e.tone(t, { f, type: 'triangle', a: 0.003, d: 1.1 + dur, g: g * 0.2, out: play.out }); e.tone(t, { f: f * 2.003, a: 0.002, d: 0.5, g: g * 0.05, out: play.out }) } else { e.tone(t, { f, type: g > 0.6 ? 'sawtooth' : 'triangle', a: g > 0.6 ? 0.04 : 0.008, hold: dur * 0.5, d: dur * 0.6, g: g * (g > 0.6 ? 0.1 : 0.22), vib: g > 0.6 ? f * 0.007 : 0, vr: 5.4, out: play.out }) } } if (play.i >= n.length && now > play.t0 + play.tune.len * play.tune.beat) { if (play.piano) music(null); else { play.i = 0; play.t0 = now + 1 } } }
// ---------------------------------------------------------------- sleeping
const DREAMS = ['You dreamt of a very long staircase with excellent carpet.', 'You dreamt the lake was tea. It was fine.', 'No dreams. Just a good, thick dark.', 'You dreamt somebody returned your umbrella.', 'You dreamt you were late, then remembered for what: nothing.', 'You dreamt in the key of F.']
async function sleep(p: Placed) {
  const b = furn(p), f = document.getElementById('fade'), un = ctx.input.lock('sleep'), [x, z] = toWorld(p, 0, 0.1), h = ctx.clock.hour, nap = h > 6 && h < 17.5; ctx.player.sit(V(x, Math.min(0.66, b.size[1] * 0.62), z), p.r); await wait(1100); f?.classList.add('on'); await wait(1300)
  if (nap) ctx.clock.hour = Math.min(23.9, h + 2); else { if (h > 7) { ctx.clock.day++; ctx.clock.hour = 7; ctx.events.emit('day', { day: ctx.clock.day }) } else ctx.clock.hour = 7 } for (const q of home.items) if (furn(q).fire && !nap && q.id !== 'range') { q.off = true; touch(q) } home.relight = true; refresh(true); ctx.save.write(); await wait(700); f?.classList.remove('on'); un(); say(nap ? 'Two hours, gone. No regrets.' : pick(DREAMS))
}
// ---------------------------------------------------------------- arranging finds
export function arrange(p: Placed) {
  const h = furn(p).hold!, el = document.createElement('div'); el.className = 'col'; const draw = () => { p.fill ??= []; const have = ctx.inventory.all().filter(i => h.accept.includes(ctx.items.get(i.id).category) || h.accept.includes(i.id)), cell = (id: string, n: number, on: () => void, label: string) => { const b = document.createElement('button'); b.className = 'cell'; b.type = 'button'; b.dataset.cat = ctx.items.get(id).category; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = `<img alt="">${n > 1 ? `<span class="n">${n}</span>` : ''}`; lazyIcon(b.querySelector('img')!, id); b.onclick = on; return b }
    const sec = (t: string, cells: HTMLElement[], none: string) => { const s = document.createElement('div'); s.className = 'col'; s.innerHTML = `<div class="h2">${t}</div>`; if (cells.length) { const g = document.createElement('div'); g.className = 'grid'; g.append(...cells); s.append(g) } else s.insertAdjacentHTML('beforeend', `<p class="soft">${none}</p>`); return s }
    const change = () => { touch(p); refresh(true); ctx.audio.play('place', { pitch: 1.5 }); draw() }
    el.replaceChildren(sec(`In it (${p.fill.length} of ${h.spots.length})`, p.fill.map(([id], i) => cell(id, 1, () => { p.fill!.splice(i, 1); ctx.inventory.add(id, 1); change() }, `Take out ${ctx.items.get(id).name}`)), 'Empty, but hopeful.'), sec('From your bag', have.map(i => cell(i.id, i.n, () => { const used = new Set(p.fill!.map(q => q[1])), s = h.spots.findIndex((_, k) => !used.has(k)); if (s < 0) { say('Full. Tastefully so.'); return } if (!ctx.inventory.remove(i.id, 1)) return; p.fill!.push([i.id, s]); change() }, `Add ${ctx.items.get(i.id).name}`)), `No ${h.what} in the bag just now.`)) }
  draw(); ctx.ui.open({ id: 'arrange', title: furn(p).name, element: el, width: 'narrow', side: 'right' })
}
export function frame(p: Placed) { const el = document.createElement('div'); el.className = 'house-homes'; if (!snaps.length) el.innerHTML = '<p class="soft">No photographs yet. Press P anywhere to take one.</p>'; for (const s of [...snaps].reverse()) { const b = document.createElement('button'); b.type = 'button'; b.className = s.id === p.snap ? 'on' : ''; b.innerHTML = `<img alt="Photograph from day ${s.day}" src="${s.url}">`; b.onclick = () => { p.snap = s.id; touch(p); refresh(true); ctx.audio.play('place'); ctx.ui.close('frame'); ctx.save.write() }; el.append(b) } ctx.ui.open({ id: 'frame', title: 'Choose a photograph', element: el, width: 'narrow', side: 'right' }) }
// ---------------------------------------------------------------- everything within reach
const PEEK = ['A cloud shaped like a different cloud.', 'The village, very small and very busy.', 'Somebody across the lake is looking back.', 'The moon has more craters than it admits.', 'A star. Then, on reflection, a moth.']
function sync() {
  mine.forEach(i => ctx.interactables.delete(i)); mine = []; const cap = (s: string) => s[0].toLowerCase() + s.slice(1)
  add(0, 0, 6.2, 1.5, () => 'Go outside', () => { music(null); void ctx.enter('world', -8, 68, 0) }, 1); if (owned.has('attic')) { add(SPOTS.stairFoot.x, 0, SPOTS.stairFoot.z, 1.1, () => 'Up to the attic', () => go(SPOTS.atticIn), 1); add(SPOTS.attic.x - 0.9, 0, SPOTS.attic.z, 1.2, () => 'Down to the hall', () => go({ x: -1.75, z: 1.9, yaw: 0 }), 1) } else add(SPOTS.stairFoot.x, 0, SPOTS.stairFoot.z, 1.1, () => 'Look up the stairs', () => openPlan(ctx, 'attic'))
  if (owned.has('cellar')) { add(SPOTS.cellarDoor.x, 0, SPOTS.cellarDoor.z, 1.0, () => 'Down to the cellar', () => go(SPOTS.cellarIn), 1); add(SPOTS.cellar.x + 0.8, 0, SPOTS.cellar.z, 1.2, () => 'Up to the hall', () => go({ x: -0.3, z: -1.7, yaw: Math.PI / 2 }), 1) } else add(SPOTS.cellarDoor.x, 0, SPOTS.cellarDoor.z, 1.0, () => 'Try the cellar door', () => openPlan(ctx, 'cellar'))
  for (const o of OPENINGS) if (o.b && o.alt && owned.has(o.a) && !owned.has(o.b)) { const r = room(o.a), [ox, oz] = sideOrigin(r, o.side), [x, z] = toWorld({ x: ox, z: oz, r: SIDES[o.side].yaw }, toU(r, o.side, o.c), 0.3), id = o.b; add(x, 0, z, 1.3, () => `Picture a ${cap(room(id).name)} here`, () => openPlan(ctx, id), -1, undefined, o.a) }
  for (const p of home.items) { const f = furn(p), R = (d: number) => Math.max(0.9, Math.hypot(f.size[0], f.size[2]) / 2 + d), at = (pr: () => string | null, on: () => void, k = 0, d = 0.75) => add(p.x, p.y, p.z, f.kind === 'ceiling' ? 1.1 : R(d), pr, on, k, undefined, p.room)
    if (f.bed) at(() => ctx.clock.hour > 6 && ctx.clock.hour < 17.5 ? 'Have a nap' : 'Sleep until morning', () => void sleep(p), 0.1)
    else if (f.use === 'piano') at(() => play?.u === p.u ? 'Stop playing' : 'Play something', () => music(play?.u === p.u ? null : p, true), 0.2)
    else if (f.use === 'bath') at(() => 'Get in', () => { const [x, z] = toWorld(p, -0.1, 0); ctx.player.sit(V(x, 0.36, z), p.r + Math.PI / 2); ctx.audio.play('splash', { volume: 0.5 }); warm.push({ x, y: 0.62, z, t: 40 }); say(pick(['The world can wait. It is good at it.', 'Too hot. Perfect.', 'You have taken off nothing, being mostly fur.'])) }, 0.1)
    else if (f.seats?.length) at(() => taken(p.u) && f.seats!.length < 2 ? null : 'Sit down', () => { let b = f.seats![0], bd = 1e9; const P = ctx.player.position; for (const s of f.seats!) { const [x, z] = toWorld(p, s.x, s.z), d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; b = s } } const [x, z] = toWorld(p, b.x, b.z); ctx.player.sit(V(x, b.y, z), p.r + (b.yaw ?? 0)) }, 0, 0.45)
    if (f.fire) at(() => p.id === 'range' && (oven.loaf || ovenPrompt()) ? null : p.off ? 'Light the fire' : 'Put the fire out', () => { p.off = !p.off || undefined; touch(p); refresh(true); ctx.audio.play(p.off ? 'water' : 'craft', { volume: 0.6 }); if (!p.off) say(pick(['First match. Nobody saw, but still.', 'It catches. The room leans in.', 'Third match. We will say first.'])) }, 0.1, 0.9)
    else if (f.lamp && !f.use) at(() => p.off ? `Light the ${cap(f.name)}` : null, () => { p.off = undefined; touch(p); refresh(true); ctx.audio.play('ui-click') }, -0.05, 0.6), f.kind !== 'ceiling' && at(() => p.off ? null : `Put out the ${cap(f.name)}`, () => { p.off = true; touch(p); refresh(true); ctx.audio.play('ui-click', { pitch: 0.7 }) }, -0.05, 0.4)
    if (f.use === 'gramophone') at(() => play?.u === p.u ? 'Lift the needle' : 'Put a record on', () => music(play?.u === p.u ? null : p), 0.2)
    if (f.use === 'mirror') at(() => 'Look in the mirror', () => openMirror(ctx), 0.1, 0.9)
    if (f.use === 'kettle') at(() => boiling(p.u) ? null : 'Put the kettle on', () => putOn(p), 0.15, 0.8)
    if (p.id === 'range') at(ovenPrompt, () => useOven(p), 0.25, 0.9)
    if (f.use === 'bench') at(() => 'Sit down at the bench', () => openBench(ctx), 0.35)
    if (f.use === 'globe') at(() => 'Spin the globe', () => { whirl.set(p.u, 9); say(pick(['Your finger lands in the sea. Again.', 'Somewhere warm, by the look of it.', 'You are here. Good choice.'])) }, 0.1)
    if (f.use === 'telescope') at(() => 'Look through it', () => say(pick(PEEK)), 0.1); if (f.use === 'clock') at(() => null, () => {}, 0)
    if (f.hold) at(() => f.hold!.verb, () => arrange(p), 0.05, 0.7); if (f.id.startsWith('photo-frame')) at(() => p.snap ? 'Change the photograph' : 'Frame a photograph', () => frame(p), 0.05, 0.9) }
}
const whirl = new Map<number, number>()
export function wire(c: Ctx) {
  ctx = c; teaSetup(c); const door = V(-8, ctx.spaces.world.groundAt(-8, 66.5), 66.5); ctx.interactables.add({ space: 'world', position: door, radius: 2, priority: 1, prompt: () => 'Go inside', interact: () => void ctx.enter('house', SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw) })
  ctx.events.on('space', () => { seen = -1; if (ctx.space.id !== 'house') music(null) })
}
export const useSystem: System = { name: 'house-use', setup() {}, update(_c, dt) {
  if (!decor.on && ctx.input.pressed('photo') && !ctx.input.locked && !ctx.ui.openPanel) openCamera(ctx); if (ctx.space.id !== 'house' || !home.ready) return; if (seen !== home.rev && !decor.on) { seen = home.rev; sync(); (ctx.audio as any).fire = home.items.some(p => furn(p).fire && !p.off) ? 1 : 0 } pump()
  const h = ctx.clock.hour, m = (h % 1) * 60; for (const b of batches.values()) if (b.g.visible) for (const o of b.live) { if (o.name === 'hand-h') o.rotation.z = -(h % 12) / 12 * Math.PI * 2; else if (o.name === 'hand-m') o.rotation.z = -m / 60 * Math.PI * 2; else if (o.name === 'pendulum') o.rotation.z = Math.sin(ctx.time * 3.14) * 0.1; else if (o.name === 'record') { if (spin.has(o.userData.u)) o.rotateY(-dt * 4.6) } else if (o.name === 'globe') { const w = whirl.get(o.userData.u) ?? 0; if (w > 0.02) { o.rotateY(w * dt); whirl.set(o.userData.u, w * Math.exp(-dt * 0.9)) } } }
  teaUpdate(dt); ovenUpdate(ctx, dt)
} }
void byU; void ROOMS; void ceilAt; void expand; void _
