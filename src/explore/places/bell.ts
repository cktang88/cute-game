// The bell that was let down. The right hour from the sundial, the right note from the stones; then up with it, tune it, and set it going.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { leads } from '../../core/leads.ts'
import { Batch, type Place, rgb } from '../kit.ts'
import { uber } from '../material.ts'
import { glows } from '../fx.ts'
import { found, state } from '../state.ts'
import { type Part, site, use } from '../site.ts'
import { burst, countSteps, ease, forget, gaze, later, mending, over, part } from '../mend.ts'
import { tone } from '../sound.ts'

const T = state.tally, F0 = 196, has = (k: string) => !!T['be-' + k], whole = () => valley.has('bell')
/** Has anybody asked for this yet? Until then the places far from the bell say nothing about it. */
const asked = () => { const l = leads.get('bell'); return !!l && l.state !== 'hidden' || mending.step('bell') > 0 || (T['be-up'] ?? 0) > 2 /* it hangs, and has just said what it wants */ }
const strikeAt = (ctx: Ctx, k: number, vol: number, at?: THREE.Vector3) => { const loud = at ? vol * Math.max(.05, 1 - ctx.player.position.distanceTo(at) / 140) : vol; for (const [m, v, len] of [[1, .8, 5], [2, .35, 5], [2.378, .25, 4], [3, .18, 3.4]]) tone(ctx, F0 * k * m, len, v * loud) }

/** At the sundial, once it is solved. */
export function trueHour(ctx: Ctx, p: Place, x: number, y: number, z: number) {
  const sun = () => ctx.clock.hour > 6.5 && ctx.clock.hour < 19.5, name = () => { const h = Math.round(ctx.clock.hour) % 12 || 12; return ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][h] }
  const u = p.use(x, y, z, 1.4, () => !found.has('sundial') || has('hour') || whole() ? null : sun() ? 'Take the hour from the sundial' : 'No shadow, no hour: come by day', () => { if (!sun()) return; T['be-hour'] = 1; ctx.audio.play('done'); ctx.ui.toast(`Nearly ${name()}, says the shadow, and the sun has no reason to lie. You put it down on the back of your paw. The bell can be told.`, { kind: 'good' }) }, 1)
  const W = p.world(x, y, z); site({ id: 'bell-hour', lead: 'bell', x: W.x, z: W.z, r: 5, from: () => p.world(x + 1.8, y + 2, z + 2), to: () => p.world(x, y, z), done: () => !found.has('sundial') || has('hour') || whole() || !asked() || !sun(), key: () => +has('hour'), parts: [use(u, sun, 'The shadow on the sundial shows the true hour. Take it down for the bell.')] })
}
/** In the altar's dish at the Listening Stones. */
export function trueNote(ctx: Ctx, p: Place, x: number, y: number, z: number) {
  const f = part(p, 8402, q => { q.b.push(x, y, z, .7, 0, 1.35); forkShape(q.b); q.b.pop() })
  const u = p.use(x, y, z, 1.7, () => has('note') || whole() ? null : found.has('stones') ? 'Take the tuning fork' : 'Try the tuning fork', () => {
    if (!found.has('stones')) { tone(ctx, 185, 1, .2); tone(ctx, 208, 1, .2); ctx.ui.toast('It buzzes like two wasps with different opinions. The stones it was made for have not settled on a note yet.', { kind: 'info' }); return }
    T['be-note'] = 1; f.show(false); tone(ctx, F0, 4, .5); tone(ctx, F0 * 2, 3, .2); ctx.ui.toast('One clear low note. All nine stones lean in and hum it back. This is the note the big bell should have.', { kind: 'good' }) }, 1)
  const W = p.world(x, y, z); site({ id: 'bell-note', lead: 'bell', x: W.x, z: W.z, r: 6, from: () => p.world(x + 2, y + 1.6, z + 2.2), to: () => p.world(x, y, z), done: () => !found.has('stones') || has('note') || whole() || !asked(), key: () => +has('note'), parts: [use(u, () => found.has('stones'), 'In the dish on the altar lies a tuning fork. It has the bell\'s true note.', () => f.grp)] })
  valley.watch('bell', on => f.show(!on && !has('note'))); let s = -1; p.movers.push(() => { if (found.size !== s) { s = found.size; f.show(!whole() && !has('note')) } })
}
const forkShape = (b: Batch) => { b.use('metal', '#cfd6dc', { rough: .25, moss: 0 }); b.cyl(.018, .018, .2, 0, 0, 0, 8); b.ball(.028, 0, 0, 0, 1, 1); b.tube([[-.05, .52, 0], [-.05, .27, 0], [-.03, .21, 0], [0, .195, 0], [.03, .21, 0], [.05, .27, 0], [.05, .52, 0]], .017, 7) }

/** On the gallery: `g` is the bell itself, hung from its crown. Local y of the floor is H, the ground is at G. */
export function hungBell(ctx: Ctx, p: Place, g: THREE.Group, G: number, H: number) {
  const b = p.b, UP = G + H + 2.72, DOWN = G + H + 1.36, yaw = g.rotation.y, post = (i: number, r = 2.38): [number, number] => { const a = (i + .5) / 8 * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r] }
  let sw = 0, t0 = 0, lift = 0, busy = false, last = -1; const T3 = () => T['be-up'] ?? 0, off = () => T['be-tune'] ?? 3, tuned = () => T3() >= 3 && has('tuned')
  const before = ctx.spaces.world.colliders.size; p.solo(0, 0, .72, G + H - .2, G + H + 1.3); const solid = [...ctx.spaces.world.colliders].slice(before) as { y1?: number }[]
  // what it was laid on, by somebody who minded
  const quilt = part(p, 8403, q => { const b = q.b; b.push(0, H, 0, .3); for (let i = 0; i < 25; i++) { b.use('cloth', ['#a86a68', '#e6d8b8', '#7d9a94', '#cfa75e', '#c9b7a2'][(i * 3 + (i / 5 | 0)) % 5], { v: .05 }); b.box(.37, .09, .37, (i % 5 - 2) * .36, .045, ((i / 5 | 0) - 2) * .36, 0, 0, 0, .03, .01) } b.pop() })
  // rope from the crown over the beam and down to a cleat on a post
  const [cx, cz] = post(0), [fx, fz] = post(7), [wx, wz] = post(4); b.use('wood', '#5a4434'); b.box(.3, .07, .09, cx, H + 1.02, cz, .39); b.use('cloth', '#d8c79c'); b.tube([[cx, H + 1.05, cz], [cx * 1.02, H + 2, cz * 1.02], [cx * .98, H + 2.95, cz * .98], [cx * .5, H + 3.2, cz * .5], [0, H + 3.2, 0]], .022, 6); for (let i = 0; i < 3; i++) b.lathe([[.1 + i * .02, 0], [.125 + i * .02, .02], [.1 + i * .02, .04]], cx * .97, H + .02 + i * .035, cz * .97, 14)
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 6).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#cdbb8e', roughness: 1 })); p.attach(rope, true)
  // the striking works: a box on a post, with a dial of its own and a weight on a chain
  b.push(wx, H, wz, Math.PI + 4.5 / 8 * Math.PI * 2 - Math.PI); b.use('wood', '#6b4a34'); b.box(.5, .62, .2, 0, 1.25, 0, Math.PI, 0, 0, .03); b.use('metal', '#d2a24a', { rough: .3 }); b.push(0, 1.32, -.11, Math.PI); b.lathe([[0, 0], [.17, 0], [.18, .012], [.17, .02], [0, .02]].map(q => [q[0], q[1]] as const), 0, 0, 0, 22); b.pop(); b.use('metal', '#34363c'); b.cyl(.012, .012, .55, .15, .45, -.12, 6); b.use('metal', '#5a5f66'); b.cyl(.07, .07, .26, .15, .22, -.12, 12); b.pop()
  const dial = new THREE.Group(); { const q = new Batch(8404); q.use('plain', '#f6efdc', { rough: .5, v: 0 }); q.push(0, 0, 0, 0, Math.PI / 2); q.cyl(.155, .155, .012, 0, 0, 0, 24, .002); q.pop(); q.use('metal', '#2f3338'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; q.box(.012, i % 3 ? .02 : .04, .01, Math.sin(a) * .128, Math.cos(a) * .128, .014, 0, 0, -a, .001) } dial.add(q.mesh(uber)) }
  const hand = new THREE.Group(); { const q = new Batch(8405); q.use('metal', '#b8483c', { rough: .4 }); q.box(.018, .13, .012, 0, .05, .022, 0, 0, 0, .002); hand.add(q.mesh(uber)); dial.add(hand) } { const a = 4.5 / 8 * Math.PI * 2, r = 2.38 - .135; dial.position.set(Math.sin(a) * r, G + H + 1.32, Math.cos(a) * r); dial.rotation.y = a + Math.PI } p.attach(dial, true)
  // the fork, stuck upright in a block of wood. How hard it shivers tells how far off the bell is
  const fork = new THREE.Group(), tines = new THREE.Group(); { const q = new Batch(8406), k = new Batch(8407); k.use('wood', '#a87f55'); k.box(.24, .14, .24, 0, .07, 0); q.push(0, .1, 0); forkShape(q); q.pop(); tines.add(q.mesh(uber)); fork.add(k.mesh(uber), tines); fork.position.set(fx * .86, G + H + .72, fz * .86); fork.scale.setScalar(1.5) } p.attach(fork, true); b.use('wood', '#7a5a3e', { moss: .1 }); b.cyl(.2, .18, .72, fx * .86, H, fz * .86, 12)
  const ring = glows(12); p.attach(ring.mesh, true); let hum = 0
  const beat = (force: number) => { sw = force; t0 = 0 }
  const speak = () => { beat(.22); const k = 2 ** (off() / 12); tone(ctx, F0 * k, 3.4, .6); tone(ctx, F0 * k * 2, 2.6, .25); if (has('note')) { hum = 1; tone(ctx, F0, 3.2, .4) } }

  const w0 = new THREE.Vector3(p.ox, UP, p.oz)
  p.use(0, H + 1.2, 0, 1.6, () => whole() ? 'Ring the bell' : T3() < 3 && !busy ? 'Knock on the bell' : null, () => { if (whole()) { beat(.55); strikeAt(ctx, 1, 1) } else { ctx.audio.play('tamp', { pitch: .5 }); ctx.ui.toast('Tonk. A bell on the floor has no more to say than a bucket. But it has been set down on a quilt, and somebody has tucked in the corners.', { kind: 'info' }) } }, 0)
  const pull = p.use(cx * .86, H + 1, cz * .86, 1.5, () => whole() || busy || T3() >= 3 ? null : ['Pull the rope', 'Pull again', 'One more pull'][T3()], () => { busy = true; const n = T3(); ctx.audio.play('set', { pitch: .6 }); over(1.25, k => { lift = (n + ease(Math.min(1, k * 1.25)) + Math.sin(k * Math.PI) * .06) / 3 }, () => { T['be-up'] = n + 1; busy = false; lift = (n + 1) / 3; if (n < 2) return; ctx.audio.play('land', { pitch: .6 }); burst(ctx, p.ox, UP + .2, p.oz, { n: 14 }); beat(.3); ctx.ui.toast(has('note') ? 'Up, and on its hook. Now it wants to be in tune with the fork.' : 'Up, and on its hook. It hums a little, off the note. It ought to be tuned, but to what? The Listening Stones would know.', { kind: 'good' }) }) }, 2)
  const turn = (d: number) => { T['be-tune'] = Math.max(-4, Math.min(4, off() + d)); ctx.audio.play('rotate', { pitch: 1 + off() * .04 }); later(.35, () => { speak(); const o = Math.abs(off()); if (!o) { T['be-tuned'] = 1; later(1.1, () => { ctx.audio.play('solved'); ctx.ui.toast('One note, from both of them. The fork stands perfectly still.', { kind: 'good' }) }) } else ctx.ui.toast(o === 1 ? 'Close. The fork only trembles.' : o === 2 ? 'Nearer to it than not. The fork shivers.' : 'Two different notes. The fork rattles in its block.', { kind: 'info' }) }) }
  const can = () => !whole() && T3() >= 3 && !busy && !tuned() && has('note'), [ux, uz] = [Math.cos(yaw), -Math.sin(yaw)]
  const tight = p.use(ux * 1.1, H + 1.2, uz * 1.1, 1.05, () => can() ? 'Turn the bell\'s ring tighter' : null, () => turn(1), 3), slack = p.use(-ux * 1.1, H + 1.2, -uz * 1.1, 1.05, () => can() ? 'Turn the bell\'s ring looser' : null, () => turn(-1), 3)
  const go = p.use(wx * .84, H + 1.1, wz * .84, 1.5, () => whole() || busy ? null : !tuned() ? 'Look at the striking works' : !has('hour') ? 'Look at the striking works' : mending.wait.bell?.() ?? 'Set the bell going', () => {
    if (tuned() && has('hour')) { if (!mending.wait.bell?.()) valley.mend('bell'); else ctx.ui.toast('There are steps on the stair already, two at a time. A moment longer.', { kind: 'info' }); return }
    ctx.ui.toast(!has('hour') ? 'The works that strike the hours. Its little hand has fallen to six. It has to be told the true hour, and only a sundial has that: there is one on Kite Overlook.' : T3() < 3 ? 'The works that strike the hours. The hammer has nothing to strike: the bell sits on the floor.' : 'The works that strike the hours. First the bell should have its note.', { kind: 'info' }) }, 2)

  Object.assign(go, { tells: () => tuned() && has('hour') && !!mending.wait.bell?.() })
  const P = ctx.player.position, V = (x: number, y: number, z: number) => p.world(x, H + y, z), up = () => P.y > G + H - 1.4
  const parts: Part[] = [use(pull, () => T3() < 3, 'The bell hangs on that rope. Pull it, three times, and the bell goes up to its hook.'),
    use(slack, () => can() && off() > 0, 'Turn the ring at the bell\'s lip, and watch the fork: the less it shivers, the closer you are.', () => g), use(tight, () => can() && off() < 0, 'You have gone past it. Turn the ring the other way, from the other side of the bell.', () => g),
    use(go, () => tuned() && has('hour'), 'The box on the post strikes the hours. It knows the time now: set it going.', () => dial)]
  site({ id: 'bell', x: p.ox, z: p.oz, r: 4.4, from: () => V(-2.9, 1.7, 1.6), to: () => V(0, .9, 0), fov: 60, done: () => whole() || !up(), key: () => `${T3()}${off()}${+has('hour')}${+has('note')}${+tuned()}`, parts, wait: () => T3() >= 3 && !has('note') ? 'It hangs. Now it wants its true note: there is a tuning fork at the Listening Stones, to the north.' : tuned() && !has('hour') ? 'It wants the true hour now. The sundial on Kite Overlook has it.' : null })
  countSteps('bell', () => whole() ? 4 : +has('hour') + +has('note') + +tuned())

  p.movers.push((c, dt) => {
    sw *= Math.exp(-dt * .45); t0 += dt; const on = whole(), k = on ? 1 : busy ? lift : (lift = T3() / 3), y = DOWN + (UP - DOWN) * k; g.position.y = y; g.rotation.x = Math.sin(t0 * 2.6) * sw + (k < .02 ? .05 : 0); for (const s of solid) s.y1 = k > .6 ? -99 : G + H + 1.3 + (UP - DOWN) * k
    rope.visible = UP + .45 - y > .06; rope.position.set(0, y - .05, 0); rope.scale.y = Math.max(.01, UP + .5 - y)
    // it strikes the hours, as ui's own bell does for the ear (src/ui/audio/index.ts)
    const h = Math.floor(c.clock.hour); if (h !== last) { if (on && last >= 0 && (h - last + 24) % 24 === 1 && h >= 7 && h <= 21) beat(.4); last = h }
    hand.rotation.z = on || has('hour') && tuned() ? -c.clock.hour / 12 * Math.PI * 2 : Math.PI + Math.sin(c.time * .9) * .03
    fork.visible = !on && has('note'); hum = Math.max(0, hum - dt * .3); const sh = Math.abs(off()) * hum; tines.rotation.z = Math.sin(c.time * 46) * .035 * sh; const calm = has('tuned') ? 1 : 1 - Math.abs(off()) / 4.5
    ring.mesh.visible = hum > .01 && fork.visible; if (ring.mesh.visible) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = .2 + (1 - hum) * .6; ring.set(i, fork.position.x + Math.cos(a) * r + Math.sin(c.time * 40 + i * 2) * .03 * sh, fork.position.y + .75 + Math.sin(c.time * 31 + i * 3) * .05 * sh, fork.position.z + Math.sin(a) * r, .12, calm > .95 ? GOLD : BLUE, hum * (.4 + calm)) } ring.flush() }
  })
  dev({ group: 'Valley', label: 'The bell, by hand', find: 'belfry hoist tune fork sundial hour strike', state: () => whole() ? 'rings the hours' : `step ${mending.step('bell')} of 4, rope ${T3()} of 3, ${off()} off the note`, actions: { 'Go up': c => { c.player.teleport(p.ox + 1.6, p.oz + 1, -2); c.player.position.y = G + H + .1 }, 'Hour and note': () => { T['be-hour'] = T['be-note'] = 1 }, 'Up and in tune': () => { T['be-up'] = 3; T['be-tune'] = 0; T['be-tuned'] = 1 }, 'From the start': () => { valley.undo('bell'); forget('be-') } } })
  let was = false
  valley.watch('bell', (on, fresh) => {
    if (was && !on) forget('be-'); was = on; quilt.show(!on); if (!fresh) return
    gaze(ctx, new THREE.Vector3(p.ox - 13, UP + 2.6, p.oz + 15), w0.clone().setY(UP - 1), 8.5, 40); for (let i = 0; i < 3; i++) later(.7 + i * 2.6, () => { beat(.6); strikeAt(ctx, 1, 1) })
  })
}
const GOLD = rgb('#ffd27a'), BLUE = rgb('#8fc8ff')
