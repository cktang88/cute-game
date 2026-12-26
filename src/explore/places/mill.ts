// The mill's head: cap, sails, tail pole and brake. It has stood with its back to the wind for seven years, in rags.
import { deed } from '../kit.ts'
import { forgetSite, site, use } from '../site.ts'
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { uniforms } from '../../core/uniforms.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { soundAt } from '../../ui/audio/works.ts'
import { Batch, type P3, type Place } from '../kit.ts'
import { uber, uberDouble } from '../material.ts'
import { state } from '../state.ts'
import { burst, cloth, countSteps, ease, forget, gaze, later, mending, over, part, thump } from '../mend.ts'

const STEP = Math.PI / 3, RIGHT = 3
/** `cap` is the stone and shingle of the cap, facing +z, on the tower's axis; the hub sits `hub` in front of it at height H. (x,z) is the axis in place coordinates. */
export function millHead(ctx: Ctx, p: Place, x: number, G: number, z: number, H: number, hub: number, cap: Batch) {
  const T = state.tally, w = uniforms.uWind.value
  /** Into the wind, give or take: a little toward the village, so that the green can see it. */
  const into = Math.atan2(-w.x, -w.y) - .26, face = (n: number) => into + (RIGHT - n) * STEP
  const head = new THREE.Group(); head.position.set(x, G, z); p.attach(head)
  // tail pole, with a crossbar to lean on, and the brake rope beside it
  const back = 7.1; cap.use('wood', '#6b503a', { moss: .15 }); for (const e of [-1, 1]) cap.beam([e * 1.7, H + .35, -1.2], [e * .1, 1.15, -back], .13, .15, .03); cap.beam([0, H + .5, -2], [0, .95, -back - .15], .19, .2, .04); cap.beam([-1.7, H - .1, -1.6], [1.7, H - .1, -1.6], .14, .16); cap.use('wood', '#a5825c'); cap.beam([-.85, 1.02, -back], [.85, 1.02, -back], .1, .1, .03); for (const t of [.35, .62]) { const Y = H + .4 - t * (H - .75), Q = -1.4 - t * (back - 1.5); cap.use('wood', '#7a5a42'); cap.beam([-(1.62 * (1 - t) + .1), Y, Q], [1.62 * (1 - t) + .1, Y, Q], .08, .1) }
  cap.use('cloth', '#cbb78c'); cap.tube([[.55, H + .2, -2.2], [.8, H * .55, -4.6], [.62, 1.7, -back + .35], [.6, .75, -back + .2]], .022, 5); cap.use('wood', '#c4472f'); cap.cyl(.045, .045, .3, .6, .55, -back + .2, 8); head.add(cap.mesh(uber))
  // the four arms, bare lattice, with what the weather has left on them
  const sails = new THREE.Group(); sails.position.set(0, H + 1.18, hub); head.add(sails); const s = new Batch(1718), rag = new Batch(1721); s.use('wood', '#6b503a'); s.push(0, 0, 0, 0, Math.PI / 2); s.lathe([[0, -.25], [.3, -.25], [.34, 0], [.26, .22], [0, .34]], 0, 0, 0, 14); s.pop()
  for (let i = 0; i < 4; i++) { s.push(0, 0, .02, 0, 0, i * Math.PI / 2); s.use('wood', '#7a5a42'); s.beam([0, 0, 0], [0, 6.6, 0], .16, .14); for (let k = 0; k < 12; k++) { s.use('wood', '#a08a6c', { v: .1 }); s.beam([-.1, 1.2 + k * .47, .02], [1.45, 1.2 + k * .47, -.16], .04, .05) } for (const X of [.7, 1.45]) s.beam([X, 1.15, X * -.12], [X, 6.45, X * -.12], .045, .055); s.pop()
    rag.m.copy(new THREE.Matrix4().makeRotationZ(i * Math.PI / 2)); for (let k = 0; k < 7; k++) { const y = 1.7 + ((k * 5 + i * 3) % 9) * .52, X = .1 + (k * 7 % 5) * .22, l = .35 + (k * 3 % 4) * .22, W = .16 + (k % 3) * .1; rag.use('cloth', ['#b9ad95', '#a89a80', '#c4b9a2'][k % 3], { v: .1, rough: 1 }); rag.quad([X, y, .05], [X + W, y, .02], [X + W * .7, y - l, .12], [X + W * .2, y - l * .8, .1]) } }
  sails.add(s.mesh(uber)); const rags = rag.mesh(uberDouble); sails.add(rags)
  // new cloth, from curtains that danced once: rose with a gold hem, and cream. Each hangs from its own arm and is hauled out along it.
  const cloths = [0, 1, 2, 3].map(i => { const c = new Batch(1730 + i), N = 11; for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const y0 = k * .475, y1 = y0 + .475, u0 = j / 4, u1 = (j + 1) / 4, P = (u: number, y: number): P3 => [.03 + u * 1.4, y, .07 - u * .17 + .2 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, y / 5.2) * Math.PI)], rose = k % 5 === 1 || k % 5 === 2; c.use('cloth', rose ? '#c2505f' : '#f3e8d0', { v: .03, rough: .9 }); c.quad(P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)); if (k % 5 === 1 || k % 5 === 3) { c.use('cloth', '#d9a441', { v: .04 }); const q = (u: number, y: number): P3 => { const v = P(u, y); return [v[0], v[1], v[2] + .012] }; c.quad(q(u0, y0), q(u1, y0), q(u1, y0 + .06), q(u0, y0 + .06)) } }
    const g = new THREE.Group(), m = c.mesh(uberDouble); m.position.y = 1.2; g.add(m); g.rotation.z = i * Math.PI / 2; sails.add(g); return m })
  // a hamper of folded sails at the foot, and a pole with a ribbon: the wind's own finger
  const bundle = [0, 1, 2, 3].map(i => part(p, 1740 + i, q => { const k = q.b; k.use('cloth', i % 2 ? '#f3e8d0' : '#c2505f', { v: .05 }); for (let j = 0; j < 3; j++) k.box(.5 - j * .02, .055, .36, 0, .22 + i * .17 + j * .056, 0, i * .12, 0, 0, .022); k.use('cloth', '#d9a441'); k.box(.05, .175, .375, .1, .275 + i * .17, 0, i * .12) }, new THREE.Vector3(x, G, z)))
  const hamper = part(p, 1745, q => { const k = q.b; for (let r = 0; r < 5; r++) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; k.use('thatch', ['#b98f55', '#a57d47', '#c79c60'][(i + r) % 3], { v: .1 }); k.push(Math.sin(a) * .47, .05 + r * .085, Math.cos(a) * .36, a); k.box(.17, .075, .035, 0, 0, (i + r) % 2 * .02, 0, 0, 0, .02); k.pop() } k.use('wood', '#8a6240'); k.box(.8, .03, .6, 0, .02, 0) }, new THREE.Vector3(x, G, z))
  p.b.push(x + 5.9, p.h(x + 5.9, z + 7), z + 7); p.b.use('wood', '#8a7a62', { moss: .1 }); p.b.beam([0, -.2, 0], [0, 3.3, 0], .06, .06, .02); p.b.use('metal', '#c9a24a'); p.b.ball(.05, 0, 3.34, 0, 1, 2); p.b.pop(); p.solid(x + 5.9, z + 7, .1)
  const rib = new Batch(1746); for (let k = 0; k < 12; k++) { rib.use('cloth', k % 4 < 2 ? '#c2505f' : '#f3e8d0', { v: .03 }); const W = .13 * (1 - k / 15); rib.quad([0, -W, k * .13], [0, -W * .93, k * .13 + .13], [0, W * .93, k * .13 + .13], [0, W, k * .13]) } const ribbon = new THREE.Group(); ribbon.add(rib.mesh(uberDouble)); ribbon.position.set(x + 5.9, p.h(x + 5.9, z + 7) + 3.12, z + 7); p.attach(ribbon)

  let hung = 0, yaw = 0, spin = .35, speed = 0, busy = false, on = false
  /** Arm i hangs straight down when the wheel stands at this angle. */
  const down = (i: number) => Math.PI - i * Math.PI / 2
  const lay = () => { hung = on ? 4 : T['mi-n'] ?? 0; yaw = face(on ? RIGHT : T['mi-f'] ?? 0); head.rotation.y = yaw; cloths.forEach((m, i) => { m.visible = i < hung; m.scale.set(1, 1, 1) }); rags.visible = hung < 4; bundle.forEach((q, i) => q.show(!on && i < 4 - hung)); hamper.show(!on); if (!on) spin = down(Math.min(3, hung)); sails.rotation.z = spin; seat() }
  const at = (r: number, y: number) => new THREE.Vector3(p.ox + x + Math.sin(yaw) * r, G + y, p.oz + z + Math.cos(yaw) * r), side = (v: THREE.Vector3, s: number) => v.set(v.x + Math.cos(yaw) * s, v.y, v.z - Math.sin(yaw) * s)
  const spots: { pos: THREE.Vector3; use: Interactable }[] = []
  /** Hamper, haul and pole stand where the head points. */
  const seat = () => { const f = face(0), hx = x + Math.sin(f) * 5.6 - Math.cos(f) * 1.5, hz = z + Math.cos(f) * 5.6 + Math.sin(f) * 1.5; for (const q of [...bundle, hamper]) q.grp.position.set(hx, p.h(hx, hz), hz); if (spots[0]) spots[0].pos.set(p.ox + hx, p.h(hx, hz) + .7, p.oz + hz); const e = at(-back, 1); if (spots[1]) spots[1].pos.copy(side(e.clone(), -.2)); if (spots[2]) spots[2].pos.copy(side(e, .6)).setY(G + .9) }
  const spot = (r: number, prompt: () => string | null, go: () => void, pr: number, hold: number) => { const u = p.use(0, 0, 0, r, () => busy ? null : prompt(), go, pr, hold); spots.push({ pos: u.position, use: u }) }
  spot(1.9, () => on || hung > 3 ? null : cloth.ready(ctx) ? `Hang a sail, ${hung + 1} of 4` : 'Look at the bare arms', () => {
    if (!cloth.ready(ctx)) { ctx.ui.toast(cloth.none, { kind: 'info' }); return }
    const i = hung, m = cloths[i], top = at(hub, 7); busy = true; void ctx.player.act(deed('Pull')!); bundle[3 - i].show(false); m.visible = true; m.scale.set(1, .02, 1); ctx.audio.play('rustle', { at: top }); gaze(ctx, side(at(12.5, 2.6), 4), at(hub, 6.9), 4.6, 52)
    over(2.1, k => { const t = Math.floor(k * 5), f = k * 5 - t; m.scale.y = Math.max(.02, (t + ease(Math.min(1, f * 1.6))) / 5) }, () => { ctx.audio.play('set', { at: top }); burst(ctx, top.x, G + 5, top.z, { col: '#e8dcc0', n: 14, up: .6 })
      hung = T['mi-n'] = i + 1; const from = down(i), to = down(Math.min(3, i + 1)); if (i === 3) { rags.visible = false; hamper.show(true) } ctx.audio.play('step-wood', { at: top, pitch: .5 })
      over(1.9, k => { spin = from + (to - from) * thump(k); sails.rotation.z = spin }, () => { busy = false; ctx.ui.toast(['Up it goes, a yard at a pull. The arm swings away, and brings you the next.', 'Two. They still smell a little of floor wax and violets.', 'Three. The whole mill has begun to lean on its toes.', 'Four sails, and not a breath in them. She has her back to the wind. There is a long pole behind, for turning her head.'][i], { kind: i > 2 ? 'info' : 'good' }) }) }) }, 2, .5)
  const facing = () => ((T['mi-f'] ?? 0) % 6 + 6) % 6
  spot(1.7, () => on || hung < 4 ? on || hung ? null : 'Lean on the tail pole. The sails come first' : 'Push the tail pole round', () => {
    if (hung < 4) { ctx.ui.toast('It would turn the whole head of the mill. No use while the arms are bare.', { kind: 'info' }); return }
    const n = facing(), a = face(n); busy = true; void ctx.player.act(deed('Push')!); const v = at(0, H); ctx.audio.play('step-wood', { at: v, pitch: .3 }); for (const t of [.9, 1.7]) later(t, () => { ctx.audio.play('step-wood', { at: v, pitch: .34 + t * .05, volume: .7 }); burst(ctx, v.x, G + H, v.z, { col: '#cbbfa5', n: 18, reach: 3, up: .3 }) })
    // you walk it round: the player goes with the pole
    const P = ctx.player.position, r0 = Math.hypot(P.x - p.ox - x, P.z - p.oz - z), b0 = Math.atan2(P.x - p.ox - x, P.z - p.oz - z)
    over(2.6, k => { yaw = a - STEP * ease(k); head.rotation.y = yaw; const b = b0 - STEP * ease(k), X = p.ox + x + Math.sin(b) * r0, Z = p.oz + z + Math.cos(b) * r0; if (ctx.space.id === 'world') { P.x = X; P.z = Z; P.y = ctx.spaces.world.groundAt(X, Z); ctx.player.yaw = b - Math.PI / 2 } }, () => { busy = false; T['mi-f'] = (n + 1) % 6; yaw = face(n + 1); head.rotation.y = yaw; seat(); ctx.audio.play('land', { at: v, pitch: .7, volume: .5 }); const good = facing() === RIGHT; if (good) ctx.audio.play('rustle', { at: v }); ctx.ui.toast(good ? 'Overhead, all four sails belly out at once and pull at the brake like dogs that have seen a field.' : ['The sails hang like washing. Which way is the grass leaning? She wants it full in the face.', 'A flutter along one edge. The wind is catching her on the ear.'][Math.abs(facing() - RIGHT) === 1 ? 1 : 0], { kind: good ? 'good' : 'info' }) }) }, 1, .4)
  spot(1.3, () => on || hung < 4 ? null : mending.wait.mill?.() ?? 'Let off the brake', () => {
    if (mending.wait.mill?.()) return; if (facing() === RIGHT) { valley.mend('mill'); return }
    busy = true; const v = at(hub, 8), s0 = spin; ctx.audio.play('step-wood', { at: v, pitch: .5 }); over(2.4, k => { sails.rotation.z = s0 - .16 * Math.sin(k * Math.PI) * Math.sin(k * 9) }, () => { busy = false; ctx.audio.play('amiss', { at: v }); ctx.ui.toast('A shiver, half a creak, and nothing. She is not looking at the wind yet. Watch the grass, or the ribbon in the yard.', { kind: 'info' }) }) }, 3, .4)

  Object.assign(spots[2].use, { tells: () => !!mending.wait.mill?.() })
  site({ id: 'mill', x: p.ox + x, z: p.oz + z, r: 15, from: () => side(at(17, 3.4), 5), to: () => at(1, 6.4), fov: 50, done: () => on || !cloth.ready(ctx), key: () => `${T['mi-n'] ?? 0}${T['mi-f'] ?? 0}`, who: 'Tilly', parts: [
    use(spots[0].use, () => !on && !busy && hung < 4 && cloth.ready(ctx), 'The sails are folded in the basket at the foot of the mill. Stand by it and hold the key: each one goes up an arm.', () => bundle[3 - hung]?.grp),
    use(spots[1].use, () => !on && !busy && hung > 3 && facing() !== RIGHT, 'The sails must face the wind. The ribbon in the yard shows where it blows to; turn the mill to look where it comes from. The long pole behind the mill turns it.'),
    use(spots[2].use, () => !on && !busy && hung > 3 && facing() === RIGHT, 'The sails are full of wind. Let off the brake, beside the tail pole.')] })
  let was = false
  valley.watch('mill', (now, fresh) => { if (was && !now) forget('mi-'); was = on = now; busy = false; if (!fresh) { speed = now ? .52 : 0; lay(); return }
    lay(); speed = 0; busy = true; const v = at(0, H); gaze(ctx, side(at(20, 4.6), -3), at(1, 8), 6.5, 50); ctx.audio.play('land', { at: v, pitch: .5 })
    over(5.5, k => { speed = .52 * k * k }, () => { busy = false; ctx.audio.play('solved') }); for (const t of [1.6, 3, 4.1]) later(t, () => ctx.audio.play('step-wood', { at: v, pitch: .4 + t * .04, volume: .6 }))
    later(2.6, () => { burst(ctx, v.x + 3, G + 2.4, v.z + 2.4, { col: '#f4ecd9', n: 40, reach: 2, up: 1.4 }); ctx.ui.toast('She takes one long breath, and goes.', { kind: 'good' }) }) })
  p.movers.push((c, dt) => { ribbon.rotation.set(.1 * Math.sin(c.time * 5.1) + .12, Math.atan2(w.x, w.y) + .22 * Math.sin(c.time * 1.3) + .1 * Math.sin(c.time * 3.7), 0); if (on) { spin -= dt * speed * (1 + .16 * Math.sin(c.time * .31)); sails.rotation.z = spin } else if (!busy && hung > 3 && facing() === RIGHT) sails.rotation.z = spin + .02 * Math.sin(c.time * 5) })
  lay(); let sig = -1; p.movers.push(() => { const q = (T['mi-n'] ?? 0) * 10 + (T['mi-f'] ?? 0); if (q !== sig && !busy) { sig = q; lay() } })
  soundAt('mill', [[p.ox + x, G + H, p.oz + z]], () => on && speed > .1, 3); countSteps('mill', () => on ? 6 : (T['mi-n'] ?? 0) + (hung > 3 && facing() === RIGHT ? 1 : 0))
  dev({ group: 'Valley', label: 'The mill\'s sails, by hand', find: 'windmill vanes cloth cap wind', state: () => on ? 'turning' : `step ${mending.step('mill')} of 6`, actions: { Go: c => { const f = face(0); c.player.teleport(p.ox + x + Math.sin(f) * 7.6 - Math.cos(f) * 1.6, p.oz + z + Math.cos(f) * 7.6 + Math.sin(f) * 1.6, f + Math.PI) }, 'To the pole': c => { valley.undo('mill'); T['mi-n'] = 4; T['mi-f'] = 0; lay(); const e = at(-back - .5, 0); c.player.teleport(e.x, e.z, yaw) }, Reset: () => { valley.undo('mill'); forget('mi-'); forgetSite('mill'); lay() } } })
}
