/**
 * The small green door between the roots of the Old Mother, and Teasel behind it, who is awake on Tuesdays. Her words are in src/shop/people/teasel.ts.
 * One visit a Tuesday. Each has one small thing to do together: pour the tea; leaf through seven years of Tuesdays; show with a lamp how the light comes in on a Wednesday; keep her awake.
 * The room stands under the tree and is there only while you are in it. The lens stands still.
 */
import * as THREE from 'three'
import type { Carry, Ctx, CritterRig, Interactable } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { leads } from '../core/leads.ts'
import { daysUntil, weekday } from '../core/week.ts'
import { Batch, lamp, type Lamp } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { tuesday as D } from '../explore/places/tree.ts'
import { queue, sent } from '../shop/leads.ts'
import { AGAIN, ASLEEP, gossip, LATER, LETTER, TEASEL, VISITS, WEDNESDAY } from '../shop/people/teasel.ts'
import type { Ask, Say } from '../shop/people/types.ts'
import { S as shop } from '../shop/state.ts'
import { registerPerson } from '../ui/registry.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { heightAt } from '../world/layout.ts'
import { indoorLamps } from '../world/lamps.ts'
import { bar } from './bar.ts'
import { build, H, LAMP0, type Room } from './tuesroom.ts'

type Rig = CritterRig & { sit?(on: boolean): void; hold: Pick<Carry, 'lie' | 'asleep' | 'hands' | 'kick' | 'speed'> | null }
/** visits made, the day of the last one, what she has been told, and whether her Wednesday has been: 0 no, 1 waiting for it, 2 yes */
const S = { n: 0, day: 0, told: [] as string[], wed: 0, /** knocked on another day, before any letter: the card on the door is reason enough */ knock: 0 }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), cl = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep, ease = (dt: number, r: number) => 1 - Math.exp(-dt * r)
let busy = false, room: Room | null = null, rig: Rig | null = null, seat: Carry | null = null, glow: THREE.Mesh | null = null, chair: THREE.Mesh | null = null, sitter: Rig | null = null, lights: Lamp[] = []
const today = (c: Ctx) => Math.floor(c.clock.day), isTue = (c: Ctx) => weekday(c.clock.day) === 'Tuesday', awaited = (c: Ctx) => S.wed === 1 && weekday(c.clock.day) === 'Wednesday' && c.clock.hour >= 6 && c.clock.hour < 12
/** A spot by the door: metres out from the trunk, and to the side. */
const by = (out: number, side = 0) => { const s = Math.sin(D.a), k = Math.cos(D.a), r = D.r + out; const x = D.x + k * r - s * side, z = D.z + s * r + k * side; return V(x, heightAt(x, z), z) }

// ---------------------------------------------------------------- waiting, in game time
let clocks: { t: number; go: () => void }[] = []
const wait = (s: number) => new Promise<void>(go => { clocks.push({ t: s, go }) })
let task: ((dt: number) => boolean) | null = null, tasked: (() => void) | null = null, failed: ((e: unknown) => void) | null = null
/** Between the talking the player is free to go home, or by the map to another place. Then the visit is over, and does not fetch them back. */
const GONE = new Error('gone')
const doing = (f: (dt: number) => boolean) => new Promise<void>((go, no) => { task = f; tasked = go; failed = no })
const fade = async (on: boolean) => { document.getElementById('fade')?.classList.toggle('on', on); await wait(0.45) }

// ---------------------------------------------------------------- talk
async function say(c: Ctx, r: Rig, lines: readonly Say[], ask?: string[]) {
  let pick = 0
  for (let i = 0; i < lines.length; i++) { const m = /^(\w+)\|/.exec(lines[i]), text = m ? lines[i].slice(m[0].length) : lines[i], mood = (m?.[1] ?? 'neutral') as 'neutral'; r.mood(mood === 'neutral' ? 'happy' : mood); r.talk(text !== '...'); if (text === '...') r.mood('sleepy'); const q = c.ui.dialogue([{ who: TEASEL.name, text, mood }], i === lines.length - 1 ? ask : undefined); clocks.push({ t: text.length * 0.032, go: () => r.talk(false) }); pick = await q }
  r.talk(false); return pick
}
async function answer(c: Ctx, r: Rig, lines: readonly Say[], ask: Ask[]) { const a = ask[await say(c, r, lines, ask.map(a => a[0]))]; if (!S.told.includes(a[0])) S.told.push(a[0]); await say(c, r, a[1]) }

// ---------------------------------------------------------------- the small things
const free = (c: Ctx) => !c.input.locked && !c.ui.openPanel, key = (c: Ctx) => free(c) && c.input.down('jump')
/** The whole room; or, near by, the table, so that one sees the tea. */
function lens(c: Ctx, R: Room, near = false) { const tall = c.cam.camera.aspect < 1; if (near) c.cam.focus({ position: R.world(0.06, 1.42, tall ? 3 : 1.95, V(0, 0, 0)), target: R.world(0, 0.6, 0.1, V(0, 0, 0)), fov: 40, soft: 0 }); else c.cam.focus({ position: R.world(0.1, 1.42, R.lens.z = tall ? 5.2 : 3.35, V(0, 0, 0)), target: R.world(0, 0.72, -0.2, V(0, 0, 0)), fov: 42, soft: 0 }) }
/** Two cups. Hold to pour, let go when it is enough; too much goes into the saucer, and that is how she likes it. */
function pour(c: Ctx) {
  const R = room!, held = c.audio.held('pour'); let i = 0, tilt = 0, over = false, rest = 0, sip = 0; const lv = [0, 0], P = R.pot
  const stop = () => held.stop(); undo.push(stop); lens(c, R, true)
  return doing(dt => {
    if (sip) { sip += dt; const k = sm(sip, 0, 0.9) * (1 - sm(sip, 2.6, 3.4)); R.lift(k); P.position.lerp(R.potAt, ease(dt, 4)); P.rotation.z *= Math.exp(-dt * 6); if (sip > 0.5 && sip - dt <= 0.5) lens(c, R); if (sip > 1.3 && sip - dt <= 1.3) c.audio.play('sip'); return sip > 3.6 }
    const cup = R.cups[i], on = key(c) && lv[i] < 1.25 && rest <= 0, side = i ? 1 : -1; rest -= dt
    P.position.lerp(V(cup.x - side * 0.2, cup.y + 0.36, cup.z), ease(dt, 5)); P.rotation.y += ((side > 0 ? 0 : Math.PI) - P.rotation.y) * ease(dt, 6); tilt += ((on ? 0.75 : 0) - tilt) * ease(dt, 7); P.rotation.z = -tilt
    const run = on && tilt > 0.5; held.set(run ? 0.7 : 0, cl(lv[i], 0, 1)); R.stream(run ? i : -1); if (run) lv[i] += dt * 0.38; R.fill(i, lv[i])
    if (lv[i] > 1.08 && !over) { over = true; c.ui.toast('It goes into the saucer. "That is the best part of it," says Teasel.', { kind: 'info' }) }
    bar(c, [{ a: 'jump', label: i ? 'Pour yours' : 'Pour hers', hold: true }]); if (!on && lv[i] > 0.45) { held.set(0); rest = 0.5; if (i++) { i = 1; stop(); bar(c, []); R.stream(-1); sip = 0.01; c.audio.play('cup') } }
    return false
  })
}
/** Seven years of the calendar that has only Tuesdays in it. They make one year. */
function leaf(c: Ctx) {
  const R = room!; let n = 0, speed = 0, last = 0, end = 0
  return doing(dt => { if (end) { end += dt; R.leaves(dt, 0); return end > 1.6 } speed += ((key(c) ? 62 : 0) - speed) * ease(dt, 1.6); n = Math.min(365, n + speed * dt); R.page(Math.floor(n)); R.leaves(dt, speed); if (n - last > 5) { last = n; c.audio.play('rustle', { pitch: 1.5, volume: 0.35 }) } bar(c, [{ a: 'jump', label: 'Leaf through seven years', hold: true }]); if (n >= 365) { end = 0.01; bar(c, []); c.audio.play('done') } return false })
}
/** The lamp is the sun, the quilt is the water. You carry it. */
function light(c: Ctx, what: string) {
  const R = room!, L = R.lamp, at = V(0.75, 0.9, -0.62), lamps = lights; let moved = 0, vx = 0, x = 0.95, low = false; const hl = V(0, 0, 0), hr = V(0, 0, 0); L.visible = true; const was = seat!.at
  const back = () => { L.visible = false; if (lamps[1]) lamps[1].on = 0; R.dim(0) }; undo.push(back); Object.assign(seat!, { sit: false, hands: [null, hr] }); rig!.lookAt(L.getWorldPosition(hl.clone()))
  seat!.at = (dt, p) => { const I = c.input.move, ok = free(c); vx += ((ok ? I.x : 0) * 0.95 - vx) * ease(dt, 6); x = cl(x + vx * dt, -0.05, 1.15); if (x <= -0.05 || x >= 1.15) vx = 0; at.y = cl(at.y + (ok ? I.y : 0) * dt * 0.75, 0.6, 1.55); seat!.speed = Math.abs(vx); moved += Math.abs(vx) * dt + Math.abs(ok ? I.y : 0) * dt * 0.75; at.x = x
    R.world(x, 0, -0.66, p); L.position.set(x - 0.46, at.y, -0.5); R.world(x - 0.42, at.y + 0.18, -0.5, hr); return R.yaw - 0.25 }
  return doing(() => {
    R.dim(1); const w = R.world(L.position.x, L.position.y, L.position.z, V(0, 0, 0)); rig!.lookAt(w); if (lamps[1]) { lamps[1].x = w.x; lamps[1].y = w.y; lamps[1].z = w.z; lamps[1].on = 1 } R.dawn(sm(at.y, 0.7, 1.45)); if (at.y < 0.8 && x < 0.3) low = true
    bar(c, moved > 0.8 ? [{ a: 'interact', label: low && at.y > 1.1 ? 'That is a ' + what : 'Something like that' }] : [], 'carry the lamp, low or high'); if (moved > 0.8 && free(c) && c.input.pressed('interact')) { bar(c, []); back(); seat!.at = was; Object.assign(seat!, { sit: true, hands: null, speed: 0 }); c.audio.play('lamp'); return true } return false
  })
}
/** She has never been up this late on a Tuesday. A spoon against a cup does it. */
function awake(c: Ctx) {
  const R = room!; let d = 0, taps = 0, gone = false; const W = ['"I am awake," says Teasel.', '"I was only looking at the inside," says Teasel.', '"Yes. Wednesdays. Go on," says Teasel.', '"There," says Teasel. "I felt it go past. I do believe that is me through the worst."']
  return doing(dt => {
    d = Math.min(1.15, d + dt * 0.17); R.nod = sm(d, 0.2, 1); rig!.mood(d > 0.45 ? 'sleepy' : 'happy'); if (d > 1.1 && !gone) { gone = true; c.ui.toast('She is asleep, sitting up.', { kind: 'info' }) }
    bar(c, [{ a: 'jump', label: 'Tap the cup with a spoon' }]); R.tap = Math.max(0, R.tap - dt * 4); if (free(c) && c.input.pressed('jump')) { R.tap = 1; c.audio.play('ting', { volume: 0.7 }); if (d > 0.4) { rig!.mood('surprised'); c.ui.toast(W[Math.min(3, taps++)], { kind: 'info' }); d = 0; gone = false } }
    if (taps > 3) { R.nod = 0; bar(c, []); return true } return false
  })
}

// ---------------------------------------------------------------- a visit
let undo: (() => void)[] = []
async function visit(c: Ctx) {
  if (busy) return; busy = true; let gone = false; const n = S.n, un0 = c.input.lock('tuesday'); let un: (() => void) | null = un0; const lock = () => { un ??= c.input.lock('tuesday') }, open = () => { un?.(); un = null }
  const act = async (f: () => Promise<void>) => { if (gone) throw GONE; open(); try { await f() } finally { lock() } }
  quiet.hides = () => true; bar(c, [])
  try {
    await wait(0.7); c.audio.play('step-wood', { pitch: 0.6 }); await fade(true)
    const R = room = build(Math.min(n, 4)); R.group.position.set(D.x, D.y + H, D.z); R.group.rotation.y = R.yaw = -D.a; R.group.updateMatrixWorld(true); c.spaces.world.scene.add(R.group)
    rig = c.makeCritter(TEASEL.look) as Rig; rig.root.position.copy(R.world(-0.86, 0.36, 0.12, V(0, 0, 0))); rig.root.rotation.order = 'YXZ'; rig.root.rotation.y = R.yaw + 0.98; rig.sit?.(true); c.spaces.world.scene.add(rig.root)
    seat = { sit: true, air: true, at: (_, p) => { R.world(0.86, 0.36, 0.12, p); return R.yaw - 1.12 }, off() { gone = true; const no = failed; task = tasked = failed = null; no?.(GONE) } }; c.player.carry(seat)
    lights.forEach((l, i) => { const p = R.world(...(i ? [0.9, 0.5, -0.4] as const : LAMP0), V(0, 0, 0)); Object.assign(l, p); l.on = i ? 0 : 1 }); indoorLamps.on = 1
    lens(c, R); await wait(0.5); await fade(false)
    const r = rig, v = VISITS[n]?.(S.told); if (n > 0) registerPerson(TEASEL)
    if (!v) { const k = n - VISITS.length; await say(c, r, LATER[k % LATER.length]); await answer(c, r, ['Now. In order, please.'], gossip(S.told)); if (k % 2) { await say(c, r, ['Do me a Thursday. With the lamp. I have never been shown a Thursday.']); await act(() => light(c, 'Thursday')); await say(c, r, ['happy|Is *that* all it is? I could manage that.']) } else await act(() => pour(c)) }
    else if (n === 1) { await say(c, r, v.say); await act(() => leaf(c)); await answer(c, r, ['That is the last of them. So. What does it come to?'], v.ask); await say(c, r, v.end) }
    else if (n === 2) { await say(c, r, v.say); await act(() => light(c, 'Wednesday')); await answer(c, r, ['Oh. And that is every week? What would you say that it is *like*?'], v.ask); await say(c, r, v.end) }
    else { await answer(c, r, v.say, v.ask); await act(() => n ? awake(c) : pour(c)); await say(c, r, v.end) }
    S.n++; S.day = today(c); if (S.n === 4) S.wed = 1; registerPerson(TEASEL); c.save.write()
  } catch (e) { if (e !== GONE) throw e } finally {
    const left = gone; if (!left) await fade(true); for (const f of undo) f(); undo = []; bar(c, null); task = null; c.cam.focus(null); if (!left) { const o = by(1.1); c.player.carry(null); c.player.teleport(o.x, o.z, Math.PI / 2 - D.a); c.cam.yaw = Math.PI / 2 - D.a + 0.35 }
    rig?.root.removeFromParent(); room?.drop(); room = null; rig = null; seat = null; indoorLamps.on = 0; for (const l of lights) l.on = 0; outside(c); if (!left) { await wait(0.3); await fade(false) } quiet.hides = null; (un as (() => void) | null)?.(); busy = false
  }
}
function knock(c: Ctx) {
  if (busy) return; const at = by(0.1).setY(D.y + 0.8); for (let i = 0; i < 3; i++) clocks.push({ t: i * 0.2, go: () => c.audio.play('step-wood', { at, pitch: 0.75, volume: 1 }) })
  const no = (t: string) => c.ui.toast(t, { kind: 'info' }), d = daysUntil('Tuesday', c.clock.day)
  if (d) { no(ASLEEP(d)); if (!S.n) { S.knock = 1; c.save.write() } } else if (S.n && S.day === today(c)) no(AGAIN); else if (S.n === 3 && c.clock.hour < 15.5) no('A card on the door: "Late in the day, I said. I am having a run at it."'); else void visit(c)
}

// ---------------------------------------------------------------- outside: a light in the window, a chair, one Wednesday
function outside(c: Ctx) {
  if (glow) glow.visible = isTue(c); if (S.wed && !chair) { const b = new Batch(77), p = by(1.3, -1.25); b.use('wood', '#8a5f3c', { v: 0.1 }); b.box(0.52, 0.06, 0.48, 0, 0.36, 0); for (const x of [-0.21, 0.21]) { b.box(0.06, 0.36, 0.06, x, 0.17, 0.19); b.box(0.06, 0.98, 0.06, x, 0.48, -0.21); } for (const y of [0.62, 0.78, 0.92]) b.box(0.44, 0.08, 0.035, 0, y, -0.21); b.use('cloth', '#b9694f'); b.box(0.5, 0.05, 0.5, 0, 0.41, 0, 0, 0, 0, 0.02); b.box(0.5, 0.4, 0.04, 0, 0.2, 0.265, 0, 0, 0, 0.015); b.use('cloth', '#e7cf9c'); for (const x of [-0.14, 0.02, 0.18]) { b.box(0.06, 0.056, 0.502, x, 0.411, 0, 0, 0, 0, 0.01); b.box(0.06, 0.402, 0.044, x, 0.2, 0.266, 0, 0, 0, 0.01) }
    chair = b.mesh(uber); chair.name = 'play:tuesday chair'; chair.position.copy(p); chair.rotation.y = Math.PI / 2 - D.a; c.spaces.world.scene.add(chair); c.spaces.world.colliders.add({ kind: 'circle', x: p.x, z: p.z, r: 0.32, y1: p.y + 0.9 }) }
}
async function morning(c: Ctx) {
  if (busy || !sitter) return; busy = true; const un = c.input.lock('tuesday'), r = sitter, h = r.root.position, p = by(1.9, -0.05), yaw = Math.PI / 2 - D.a; quiet.hides = () => true
  try { c.player.teleport(p.x, p.z, Math.atan2(h.x - p.x, h.z - p.z)); const q = (x: number, y: number, z: number) => V(h.x + Math.sin(yaw) * z + Math.cos(yaw) * x, h.y + y, h.z + Math.cos(yaw) * z - Math.sin(yaw) * x); c.cam.focus({ position: q(1.1, 0.8, 3), target: q(-0.35, 0.36, 0.1), fov: 34 }); await wait(0.8); await answer(c, r, WEDNESDAY.say, WEDNESDAY.ask); await say(c, r, WEDNESDAY.end); r.mood('sleepy'); S.wed = 2; c.save.write(); await wait(1.2) } finally { c.cam.focus(null); un(); quiet.hides = null; busy = false }
}

export function tuesday(ctx: Ctx) {
  lights = [lamp(D.x, D.y + H + 1, D.z, '#ffb765', 1, 0.5, true), lamp(D.x, D.y + H + 1, D.z, '#ffc06a', 1, 0.9, true)]; for (const l of lights) { l.on = 0; l.moves = true }
  for (const [o, s, r] of [[1.3, -1.25, 1.1], [2.6, -1, 1.2], [1.6, 0, 0.9]] as const) { const p = by(o, s); removeShrubs(p.x, p.z, r); clearGround(p.x, p.z, r * 0.7) }
  { const b = new Batch(78), p = V(D.x + Math.cos(D.a) * (D.r + 0.1), D.y + 1.06, D.z + Math.sin(D.a) * (D.r + 0.1)); b.use('glow', '#ffc470', { em: 2.4, v: 0 }); b.ball(0.15, 0, 0, 0, 1, 2); glow = b.mesh(uber, false, false); glow.name = 'play:tuesday window'; glow.scale.set(1, 1, 0.12); glow.position.copy(p); glow.rotation.set(-0.12, Math.PI / 2 - D.a, 0, 'YXZ'); glow.visible = false; ctx.spaces.world.scene.add(glow) }
  const at = by(0.75); at.y = D.y + 0.5; const it: Interactable = { space: 'world', position: at, radius: 1.8, priority: 1, prompt: () => busy ? null : 'Knock', interact: () => knock(ctx) }; ctx.interactables.add(it)
  const w = by(1.6, -1.25); ctx.interactables.add({ space: 'world', position: w, radius: 2.2, priority: 3, prompt: () => busy || !sitter ? null : S.wed === 1 ? 'Stand with Teasel a minute' : null, interact: () => { void morning(ctx) } })
  ctx.save.slice('tuesday', { save: () => ({ ...S }), load: (d: Partial<typeof S>) => { Object.assign(S, Object.fromEntries(Object.entries(d).filter(e => e[1] != null))); if (S.n) registerPerson(TEASEL) } })
  const spot = () => { const p = by(1); return { x: p.x, z: p.z } }
  leads.add({ id: LETTER.id, title: LETTER.title, who: LETTER.who, letter: LETTER.letter, at: spot, steps: () => [{ text: isTue(ctx) ? LETTER.step : `${LETTER.step} on Tuesday`, done: S.n > 0 }], status: () => S.n ? 'done' : sent(LETTER.id) ? 'new' : S.knock ? 'open' : 'hidden' })
  leads.add({ id: 'tuesday-again', title: 'Tuesdays with Teasel', who: LETTER.who, at: spot, steps: () => [{ text: awaited(ctx) ? 'Stand by Teasel\'s chair for a minute' : S.n === 3 && ctx.clock.hour < 15.5 ? 'Knock at the door in the big tree, late in the afternoon' : 'Knock at the door in the big tree', done: false }], status: () => awaited(ctx) || S.n > 0 && S.n < 4 && isTue(ctx) && S.day !== today(ctx) ? 'open' : 'hidden' })
  queue(LETTER.id, () => !S.n && (shop.opening >= 3 ? today(ctx) >= 2 : today(ctx) >= 8) && /Mon|Tues/.test(weekday(ctx.clock.day)))
  const go = (c: Ctx, n: number, day: number, hour: number) => { S.n = n; S.day = 0; S.wed = n > 3 ? 1 : 0; c.clock.day = day; c.clock.hour = hour; const p = by(2.2); c.player.teleport(p.x, p.z, -Math.PI / 2 - D.a); outside(c) }
  dev({ group: 'Activities', label: 'Teasel\'s Tuesday door', find: 'tuesday teasel door old mother tree dormouse tea', state: () => `visit ${S.n}`, actions: { Go: c => { const p = by(2.2); c.player.teleport(p.x, p.z, -Math.PI / 2 - D.a) }, 'Tuesday 1': c => go(c, 0, 2, 11), 'Tuesday 2': c => go(c, 1, 9, 11), 'Tuesday 3': c => go(c, 2, 16, 11), 'Tuesday 4': c => go(c, 3, 23, 17), Wednesday: c => go(c, 4, 24, 7.5), 'Later on': c => go(c, 5, 37, 11) } })
}
let slow = 0
export function tuesdayTick(ctx: Ctx, dt: number) {
  for (const k of [...clocks]) if ((k.t -= dt) <= 0) { clocks.splice(clocks.indexOf(k), 1); k.go() }
  if (task && task(dt)) { const go = tasked; task = tasked = failed = null; go?.() }
  if (room && rig) { room.tick(dt, rig); if (seat?.sit) seat.hands = room.hands; if (lights[0]) lights[0].on = 1 - room.low * 0.88; if (!task) rig.lookAt(V(0, 0, 0).copy(ctx.player.position).setY(ctx.player.position.y + 0.6)); rig.update(dt, { speed: 0, grounded: true }) }
  if (sitter) { sitter.lookAt(busy ? V(0, 0, 0).copy(ctx.player.position).setY(ctx.player.position.y + 0.8) : null); sitter.update(dt, { speed: 0, grounded: true }) }
  if ((slow -= dt) > 0) return; slow = 0.5; outside(ctx); const P = ctx.player.position, near = Math.hypot(P.x - D.x, P.z - D.z) < 60 && ctx.space.id === 'world', want = near && chair && (awaited(ctx) || !!sitter && busy)
  if (want && !sitter) { sitter = ctx.makeCritter(TEASEL.look) as Rig; sitter.root.position.copy(chair!.position).y += 0.43; sitter.root.rotation.y = Math.PI / 2 - D.a; sitter.sit?.(true); ctx.spaces.world.scene.add(sitter.root) } else if (!want && sitter && (S.wed !== 2 || !near || ctx.clock.hour >= 12 || weekday(ctx.clock.day) !== 'Wednesday')) { sitter.root.removeFromParent(); sitter = null }
}
export const tuesdayTest = { S, by, get busy() { return busy }, get room() { return room }, get doing() { return !!task }, get sitter() { return !!sitter } }
