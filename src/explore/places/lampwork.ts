// Lighting the lanes: glass from the grotto, fireflies from the hollow, and then a walk. Each lamp you pass takes one.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { heightAt, pathDist } from '../../world/layout.ts'
import { clearGround } from '../../world/flora/api.ts'
import { Batch, Place, rgb } from '../kit.ts'
import { uber } from '../material.ts'
import { glows } from '../fx.ts'
import { type LaneId, LANE_OF, lanes, type Post, posts, setPost } from '../lanes.ts'
import { found, state } from '../state.ts'
import { helping, site, use } from '../site.ts'
import { burst, countSteps, forget, later, mending, over, part } from '../mend.ts'

const IDS = Object.values(LANE_OF), FLY = rgb('#ffe48a'), NF = 26
export function lampwork(ctx: Ctx) {
  const T = state.tally, has = (k: string) => !!T['lm-' + k], at = (q: Post) => 'lm-p' + q.k, eve = () => ctx.clock.hour >= 18 || ctx.clock.hour < 5, whole = () => valley.has('lamps')
  /** Level, free ground near a point. */
  const spot = (X: number, Z: number, r0: number, off: number) => { const cs = [...ctx.spaces.world.colliders]; for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = r0 + Math.sqrt(i) * .45, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, h = heightAt(x, z); if (pathDist(x, z) < off || Math.abs(ctx.spaces.world.groundAt(x, z, h + 1.2) - h) > .12 || Math.abs(heightAt(x + .5, z) - h) > .14 || Math.abs(heightAt(x, z + .5) - h) > .14 || cs.some(c => { const d = Math.hypot(c.x - x, c.z - z); return d < 1 + (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) })) continue; return [x, z] as const } return [X + r0, Z] as const }
  const drum = helping.sites.find(s => s.id === 'frogs')!, [gx, gz] = spot(-150, -146, 3, 1.5), [jx, jz] = spot(drum.x, drum.z, 2.2, 1.6)

  // ---- a box of lamp glass, packed in straw, at the singing crystals
  const g = new Place(ctx, 'lampglass', gx, gz, 8301, 120), Gy = g.h(0, 0); clearGround(gx, gz, 1)
  { const b = g.b; b.push(0, Gy, 0, .5); for (const [x, z, r, w] of [[0, .27, 0, .8], [0, -.27, 0, .8], [.4, 0, 1.5708, .54], [-.4, 0, 1.5708, .54]] as const) for (const y of [.09, .24]) { b.use('wood', '#a87f55', { v: .1 }); b.box(w, .13, .035, x, y, z, r) } b.use('wood', '#6b4d35'); b.box(.8, .03, .54, 0, .03, 0); for (let i = 0; i < 60; i++) { b.use('thatch', '#e0bc62', { v: .14 }); const x = (b.r() - .5) * .7, z = (b.r() - .5) * .44; b.beam([x, .24, z], [x + (b.r() - .5) * .4, .3 + b.r() * .08, z + (b.r() - .5) * .3], .018, .018) } b.pop() }
  const box = part(g, 8302, q => { const b = q.b; b.push(0, Gy, 0, .5); for (let i = 0; i < 6; i++) { b.use('plain', '#cfe3e6', { rough: .08, em: .08, v: .05 }); b.push((i % 3 - 1) * .24, .24, (i > 2 ? 1 : -1) * .12, i, .12); b.lathe([[0, .01], [.075, .01], [.1, .26], [0, .265]], 0, 0, 0, 6); b.pop() } b.pop() })
  g.solid(0, 0, .42)
  const glass = g.use(0, Gy + .4, 0, 1.7, () => has('glass') || whole() ? null : found.has('grotto') ? 'Take the box of lamp glass' : 'Look into the box', () => {
    if (!found.has('grotto')) { ctx.ui.toast('Lamp glass, packed in straw. Every piece has gone dull, as if it were holding its breath. It wants to hear the right notes first.', { kind: 'info' }); return }
    T['lm-glass'] = 1; box.show(false); ctx.audio.play('ting'); ctx.ui.toast(has('flies') ? 'Clear as water, all of it. Glass and fireflies: now the lanes, after dusk.' : 'The chord has cleared it: every piece as bright as water. A lamp needs something to burn, too. In Lamplight Hollow there is plenty of it, and it flies.', { kind: 'good' }) }, 1)
  g.finish()

  // ---- a jar on a stump, where the frogs keep time
  const jarMesh = () => { const q = new Batch(8305); q.use('glow', '#bfe6d8', { em: .06, v: 0 }); q.lathe([[0, 0], [.1, 0], [.125, .04], [.125, .2], [.085, .25], [.085, .28], [0, .28]], 0, 0, 0, 16); q.use('metal', '#c99a4a', { rough: .35 }); q.lathe([[.095, .27], [.095, .31], [.06, .325], [0, .33]], 0, 0, 0, 16); q.use('cloth', '#b8483c'); q.lathe([[.09, .245], [.1, .255], [.09, .265]], 0, 0, 0, 14); return q.mesh(uber) }
  const h = new Place(ctx, 'fireflyjar', jx, jz, 8303, 120), Hy = h.h(0, 0); clearGround(jx, jz, .9); { const b = h.b; b.use('bark', '#7d6750', { moss: .3 }); b.lathe([[.42, -.2], [.34, .1], [.3, .5]], 0, Hy, 0, 14, .06); b.use('wood', '#c9a878', { v: .05 }); b.lathe([[.3, .5], [.18, .505], [0, .505]], 0, Hy, 0, 14); h.solid(0, 0, .34, -9, Hy + .5) }
  const still = new THREE.Group(); still.add(jarMesh()); still.position.set(0, Hy + .5, 0); h.attach(still, true); let filling = 0
  const jar = h.use(0, Hy + .7, 0, 1.7, () => has('flies') || whole() || filling ? null : !found.has('frogs') ? 'Look into the jar' : eve() ? 'Hold out the jar' : 'Look into the jar', () => {
    if (!found.has('frogs')) { ctx.ui.toast('A jar, with holes in its lid. Osric\'s hand on the label: "FOR LAMPS. They only come when the hollow keeps time."', { kind: 'info' }); return }
    if (!eve()) { ctx.ui.toast('An empty jar, with holes in its lid. Fireflies sleep until six.', { kind: 'info' }); return }
    void ctx.player.act('place'); filling = .001; ctx.audio.play('set'); later(2.6, () => { filling = 0; T['lm-flies'] = 1; still.visible = false; ctx.audio.play('solved'); ctx.ui.toast(has('glass') ? 'They walk in by themselves, in good order. Glass and fireflies: now the lanes, while it is dark.' : 'They walk in by themselves, in good order. Now they want a lamp to live in, and there is no glass left in any of them. It used to come from the Glimmer Grotto.', { kind: 'good' }) }) }, 1)
  h.finish()

  // ---- the walk
  const ready = () => has('glass') && has('flies') && !whole(), dark = (q: Post) => !!q.lane && !lanes[q.lane].lit && !found.has(at(q))
  const w = new Place(ctx, 'lamplanes', 0, 0, 8306, 9999), carried = new THREE.Group(); carried.add(jarMesh()); carried.scale.setScalar(.8); carried.visible = false; ctx.spaces.world.scene.add(carried)
  const open = w.use(0, -99, 0, 3, () => !ready() || has('open') || !nearest ? null : !eve() ? 'Fireflies sleep until six' : mending.wait.lamps?.() ?? 'Open the jar', () => { if (!eve() || mending.wait.lamps?.()) return; T['lm-open'] = 1; ctx.audio.play('ting', { pitch: .8 }); ctx.ui.toast(`${lanes[nearest!.lane!].name}. Just walk along it: every lamp you pass takes one.`, { kind: 'good' }) }, 1); Object.assign(open, { tells: () => !eve() || !!mending.wait.lamps?.() })
  let nearest: Post | null = null, wait = 0, n = 0, size = -1, wave = 0; const gl = glows(NF + 8), seen = { v: 0 }; ctx.spaces.world.scene.add(gl.mesh); const flights: { q: Post; t: number; x: number; y: number; z: number }[] = [], F = Array.from({ length: NF }, (_, i) => ({ x: 0, y: -99, z: 0, a: i * 2.4, r: .35 + (i * .618 % 1) * .9, h: .5 + (i * .382 % 1) * 1.5, s: .7 + (i * .27 % 1) }))
  const count = () => { for (const id of IDS) { const l = posts.filter(q => q.lane === id), L = lanes[id]; L.of = l.length; L.done = l.filter(q => found.has(at(q))).length; L.lit = whole() || L.of > 0 && L.done === L.of } }
  const glow = (q: Post, secs: number) => over(secs, k => setPost(q, k < .5 ? k * 2.6 : 1 + (1 - k) * .6))
  const light = (q: Post) => { found.add(at(q)); count(); flights.push({ q, t: 0, x: carried.position.x, y: carried.position.y + .3, z: carried.position.z }) }
  const landed = (q: Post) => { glow(q, .9); ctx.audio.play('lamp', { at: new THREE.Vector3(q.x, q.y, q.z), pitch: Math.pow(2, [0, 2, 4, 7, 9][n++ % 5] / 12) }); burst(ctx, q.x, q.y - .1, q.z, { n: 12, col: '#ffd27a', up: .5, reach: .6 }); const id = q.lane!, L = lanes[id]
    if (L.lit && !flights.some(f => f.q.lane === id)) { delete T['lm-open']; n = 0; later(.8, () => { ctx.audio.play('solved'); ctx.events.emit('lane:lit', { id }); const left = IDS.filter(i => !lanes[i].lit); if (left.length) ctx.ui.toast(`${L.name} is lit, from one end to the other, and it will be every night. ${left.length === 1 ? `Only ${lanes[left[0]].name.toLowerCase()} is left.` : 'Two lanes are left.'}`, { kind: 'good' }); else valley.mend('lamps') }) } }
  w.movers.push((_, dt) => {
    const P = ctx.player.position, out = ctx.space.id === 'world', on = out && ready() ? 1 : 0; seen.v += (on - seen.v) * Math.min(1, dt * 3)
    wave -= dt; if (found.size !== size && !flights.length && wave <= 0) { size = found.size; count(); settle() } // also after a save has been read
    if ((wait -= dt) <= 0) { wait = .2; nearest = null; let bd = 9; if (on) for (const q of posts) if (dark(q)) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; nearest = q } } if (nearest) open.position.set(nearest.x, P.y + 1, nearest.z); else open.position.y = -99 }
    if (on && has('open') && eve() && nearest && dark(nearest) && Math.hypot(nearest.x - P.x, nearest.z - P.z) < 4.2 && Math.abs(nearest.y - P.y) < 4) { light(nearest); nearest = null; wait = 0 }
    // the jar goes along at your side; the fireflies stay in it until it is opened
    carried.visible = on > 0 && ctx.player.state !== 'swim'; const a = ctx.player.object.rotation.y, sz = ctx.player.look.size; carried.position.set(P.x + Math.cos(a) * .42 * sz, P.y + .42 * sz + Math.sin(ctx.time * 9) * .012 * Math.min(1, ctx.player.velocity.length()), P.z - Math.sin(a) * .42 * sz); carried.rotation.y = a
    const fill = filling > 0; if (fill) filling = Math.min(1, filling + dt / 2.4); gl.mesh.visible = seen.v > .01 || fill || flights.length > 0; if (!gl.mesh.visible) return
    const free = has('open') && eve(), night = .35 + .65 * Math.min(1, ctx.clock.night * 1.5)
    for (let i = 0; i < NF; i++) { const f = F[i]; f.a += dt * f.s * (free ? 1.3 : 2.4); let x, y, z; if (fill) { const k = Math.min(1, Math.max(0, filling * 1.5 - i / NF * .5)), r = (1 - k) * 4 + .05; x = jx + Math.cos(f.a + k * 5) * r; z = jz + Math.sin(f.a + k * 5) * r; y = Hy + .62 + (1 - k) * f.h * 1.6 } else if (free) { x = P.x - Math.sin(a) * .5 + Math.cos(f.a) * f.r; z = P.z - Math.cos(a) * .5 + Math.sin(f.a) * f.r; y = P.y + f.h + Math.sin(ctx.time * 1.7 + i) * .15 } else { x = carried.position.x + Math.cos(f.a) * .07; z = carried.position.z + Math.sin(f.a) * .07; y = carried.position.y + .06 + (i % 5) * .03 }
      const k = fill || !free ? 1 : Math.min(1, dt * (2.2 + f.s * 2)); if (Math.hypot(f.x - x, f.z - z) > 12) { f.x = x; f.y = y; f.z = z } f.x += (x - f.x) * k; f.y += (y - f.y) * k; f.z += (z - f.z) * k; const tw = .55 + .45 * Math.sin(ctx.time * (2 + f.s * 2) + i * 2.1); gl.set(i, f.x, f.y, f.z, free || fill ? .2 : .11, FLY, tw * night * (fill ? 1 : seen.v) * (free || fill ? 1 : .6)) }
    for (let i = 0; i < 8; i++) { const f = flights[i]; if (!f) { gl.set(NF + i, 0, -99, 0, 0, FLY, 0); continue } f.t += dt / .75; const k = Math.min(1, f.t), e = k * k * (3 - 2 * k); gl.set(NF + i, f.x + (f.q.x - f.x) * e + Math.sin(k * 9) * .25 * (1 - k), f.y + (f.q.y - f.y) * e + Math.sin(k * Math.PI) * .7, f.z + (f.q.z - f.z) * e, .34, FLY, 1.3) }
    gl.flush(); for (let i = flights.length - 1; i >= 0; i--) if (flights[i].t >= 1) landed(flights.splice(i, 1)[0].q)
  })
  countSteps('lamps', () => whole() ? 5 : +has('glass') + +has('flies') + IDS.filter(i => lanes[i].lit).length)
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  site({ id: 'lampglass', lead: 'lamps', x: gx, z: gz, r: 6, from: () => V(gx + 1.6, Gy + 1.9, gz + 2.2), to: () => V(gx, Gy + .2, gz), done: () => has('glass') || whole() || !found.has('grotto'), key: () => +has('glass'), parts: [use(glass, () => found.has('grotto'), 'The box by the crystals holds the glass for the lamps. Pick it up.', () => box.grp)] })
  site({ id: 'lampjar', lead: 'lamps', x: jx, z: jz, r: 6, from: () => V(jx + 1.6, Hy + 1.9, jz + 2.2), to: () => V(jx, Hy + .5, jz), done: () => has('flies') || whole() || !found.has('frogs') || !eve(), key: () => +has('flies'), parts: [use(jar, () => found.has('frogs') && eve(), 'There is a jar on the stump. Hold it out, and the fireflies come to you.', () => still)] })
  function settle() { for (const q of posts) { const v = whole() || q.lane && lanes[q.lane].lit || found.has(at(q)) ? 1 : 0; if (q.lamp.on !== v) setPost(q, v) } }
  dev({ group: 'Valley', label: 'The lamps, by hand', find: 'lanes fireflies jar glass night', state: () => whole() ? 'all lit' : `${has('glass') ? 'glass, ' : ''}${has('flies') ? 'fireflies, ' : ''}${IDS.map(i => `${i} ${lanes[i].done} of ${lanes[i].of}`).join(', ')}`, actions: { 'To the glass': c => { found.add('grotto'); c.player.teleport(gx + 1.1, gz + .5, -2) }, 'To the jar': c => { found.add('frogs'); c.clock.hour = 20; c.player.teleport(jx + 1.1, jz + .5, -2) }, 'Glass and fireflies': c => { T['lm-glass'] = T['lm-flies'] = 1; box.show(false); still.visible = false; c.clock.hour = 20.5; c.player.teleport(-8, 76, 1.2) }, 'Light one lane': () => { const id = IDS.find(i => !lanes[i].lit); if (id) for (const q of posts) if (q.lane === id && dark(q)) light(q) }, 'From the start': () => { valley.undo('lamps'); forget('lm-') } } })
  let was = false
  valley.watch('lamps', (on, fresh) => {
    if (was && !on) forget('lm-'); was = on; count(); box.show(!on && !has('glass')); still.visible = !on && !has('flies')
    if (!fresh) { settle(); return }
    wave = 15
    // the rest of the valley follows, outward from where you stand
    const P = ctx.player.position; ctx.ui.toast('Far off, a lamp. Then another. All over the valley people have opened their doors and seen how it is done.', { kind: 'good' }); for (const q of posts) if (q.lamp.on < .5) later(.6 + Math.hypot(q.x - P.x, q.z - P.z) / 38, () => { glow(q, .9); if (Math.hypot(q.x - P.x, q.z - P.z) < 90) ctx.audio.play('lamp', { at: new THREE.Vector3(q.x, q.y, q.z), volume: .5 }) })
  })
}
