/** Five edges to jump from, and five places one only comes to under an umbrella. A red and white ribbon shows where the wind goes; a kite of the same cloth stands over the place it goes to. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { reveal } from './farm.ts'
import { heightAt, pathDist } from '../../world/layout.ts'
import { clearGround } from '../../world/flora/api.ts'
import * as A from '../arch.ts'
import { updrafts } from '../air.ts'
import { Batch, type P3, Place, rgb } from '../kit.ts'
import { gaze } from '../mend.ts'
import { L, uberDouble } from '../material.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { found, reward, state } from '../state.ts'

const RED = '#d6452f', WHITE = '#fbf1dc'
/** A long ribbon, or a kite's tail: lies along +z from the origin. */
const ribbon = (l: number, w: number) => { const q = new Batch(6401), n = 18; for (let i = 0; i < n; i++) { q.use('cloth', i % 4 < 2 ? RED : WHITE, { v: .03 }); const f = (k: number): P3 => [Math.sin(k * .8) * .05 * k * .3, -k * k * .0016 * l, k / n * l]; const a = f(i), b = f(i + 1), W = (k: number) => w * (1 - k / n * .55); q.quad([a[0], a[1] - W(i), a[2]], [b[0], b[1] - W(i + 1), b[2]], [b[0], b[1] + W(i + 1), b[2]], [a[0], a[1] + W(i), a[2]]) } return q.mesh(uberDouble) }
const kite = () => { const q = new Batch(6402); for (const s of [-1, 1]) { q.use('cloth', s > 0 ? RED : WHITE, { v: .02 }); q.tri([0, .95, 0], [s * .72, .25, -.08], [0, .25, .05]); q.use('cloth', s > 0 ? WHITE : RED, { v: .02 }); q.tri([0, -.95, 0], [0, .25, .05], [s * .72, .25, -.08]) } q.use('wood', '#8a6a48'); q.beam([0, .95, -.02], [0, -.95, -.02], .03, .02); q.beam([-.72, .25, -.1], [.72, .25, -.1], .03, .02); return q.mesh(uberDouble) }

export function aloft(ctx: Ctx) {
  const spots = ['rock', 'shelf', 'cap', 'nest', 'roof'] as const; type Id = typeof spots[number]
  const aims = {} as Record<Id, THREE.Vector3>
  /** A landing: `top` is what one stands on. */
  const land = (id: Id, x: number, z: number, top: number, what: string, gem: string, n: number, line: string, build: (p: Place) => void) => {
    const p = new Place(ctx, 'aloft-' + id, x, z, 6410 + spots.indexOf(id), 420), b = p.b; build(p); aims[id] = new THREE.Vector3(x, top + 2, z)
    // the kite, on a line from a peg
    b.use('wood', '#7a5a3e', { moss: .1 }); b.cyl(.045, .035, .5, .9, top - .08, -.7, 7, .01); const kg = new THREE.Group(), body = kite(), tail = ribbon(2.6, .07); tail.position.set(0, -.95, 0); tail.rotation.x = Math.PI / 2 - .35; kg.scale.setScalar(1.5); kg.add(body, tail); p.attach(kg)
    b.use('cloth', '#efe6cf'); b.tube([[.9, top + .4, -.7], [1.05, top + 1.5, -1], [1.3, top + 3.6, -1.7]], .011, 4, false)
    p.movers.push(() => { const t = ctx.time; kg.position.set(1.3 + Math.sin(t * .7) * .12, top + 4.3 + Math.sin(t * 1.1) * .14, -1.8 + Math.cos(t * .6) * .1); kg.rotation.set(-.35 + Math.sin(t * .9) * .08, Math.atan2(ctx.cam.camera.position.x - x, ctx.cam.camera.position.z - z), Math.sin(t * 1.3) * .16) })
    p.lamp(1.3, top + 3.6, -1.8, '#ff9a6a', .7, 0)
    // what somebody with wings keeps up here
    const by = top + .02; b.push(-.55, by, .35, .4); b.use('wood', '#8f6d48', { moss: .06 }); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .3 + (i % 3) * .035; b.beam([Math.cos(a) * r, .03 + (i % 5) * .028, Math.sin(a) * r], [Math.cos(a + .9) * r, .05 + (i * 7 % 5) * .028, Math.sin(a + .9) * r], .022, .022) } b.use('cloth', '#e9dcc0'); b.blob(.24, .05, .24, 0, .05, 0, { d: 3, amp: .1 }); b.use('plain', '#f7f3ea'); b.push(.2, .14, .1, .6, 0, .4); b.blob(.018, .012, .16, 0, 0, 0, { d: 1, amp: 0 }); b.pop(); b.pop()
    const sh = new Batch(6420), col = { amethyst: '#9a6fd8', aquamarine: '#6fd0d8', amber: '#f0a63a', moonstone: '#c3d2f2', sunopal: '#ffb27a' }[gem] ?? '#ffffff'; sh.use('glow', col, { em: -.4 }); for (let i = 0; i < n + 1; i++) sh.blob(.055, .05, .06, -.55 + Math.sin(i * 2.4) * .08, by + .12, .35 + Math.cos(i * 2.4) * .08, { d: 1, amp: 0 }); const shine = sh.mesh(uberDouble), sg = new THREE.Group(); sg.add(shine); p.attach(sg, true)
    const key = 'al-' + id, T = state.tally, ripe = () => ctx.clock.day - (T[key] ?? -9) >= 3
    p.use(-.55, top + .4, .35, 1.7, () => ripe() ? `Take what glitters in the ${what}` : `Look into the ${what}`, () => { if (!ripe()) { ctx.ui.toast('Empty for now. Whoever collects up here will be out looking. Try again in a day or three.', { kind: 'info' }); return } T[key] = ctx.clock.day; ctx.audio.play('gem'); ctx.inventory.add(gem, n, p.world(-.55, top + .6, .35)) }, .3)
    // from below it answers too, as long as nobody has been up: no way to climb, but a way to come
    const [wide, how] = ({ rock: [4.4, 'Too steep to climb, and wet. Somebody with an umbrella could land on it, from the Kite Overlook.'], shelf: [4, 'No steps, nor ever were. One would have to come from above: the bell tower in the wood is higher.'], cap: [3.4, 'Too smooth to climb. From the boat in the treetop one could come down on it.'], nest: [2.6, 'No branch for a foot. From the top of the Old Mother one could sail over.'], roof: [0, ''] } as const)[id]
    if (wide) p.use(0, Math.max(p.h(0, 0), -.4) + .8, 0, wide, () => found.has(key) || ctx.player.position.y > top - 2 ? null : 'Look up', () => { gaze(ctx, p.world(Math.sin(1) * (wide + 5), Math.max(p.h(0, 0), 0) + 2.2, Math.cos(1) * (wide + 5)), p.world(0, top + 1.4, 0), 3.6, 48); ctx.ui.toast(how, { kind: 'info' }) }, .1 /* it reaches all round: a stem to drum on stands inside it, and goes first */)
    p.movers.push(() => { sg.visible = ripe(); const P = ctx.player.position; if (!found.has(key) && ctx.space.id === 'world' && Math.hypot(P.x - x, P.z - z) < 2.6 && Math.abs(P.y - top) < 1.3 && ctx.player.state !== 'glide') { found.add(key); reveal.now?.(150); ctx.audio.play('discover'); ctx.ui.toast(line, { kind: 'good' }); const m = spots.filter(s => found.has('al-' + s)).length; if (m === 5) setTimeout(() => reward(ctx, 'aloft', 'ks-wing', P.clone(), 'Five of five. There is a paper wing in the last nest, folded by somebody who has clearly met you.', true), 2600) } })
    p.finish(); return p
  }
  /** An edge: a pole with the ribbon, and a look along it. `y` is what one stands on there. */
  const from = {} as Record<Id, [string, number, number, number]>
  const edge = (name: string, x: number, y: number, z: number, to: Id, tell: string) => {
    from[to] = [name, x, y, z]; const p = new Place(ctx, 'edge-' + name, x, z, 6430 + spots.indexOf(to), 260), b = p.b, a = aims[to], yaw = Math.atan2(a.x - x, a.z - z)
    b.use('wood', '#8a6a48', { moss: .06 }); b.cyl(.05, .035, 3, 0, y - .3, 0, 8, .012); b.use('metal', '#d2a24a', { rough: .3 }); b.ball(.055, 0, y + 2.74, 0, 1, 2)
    const g = new THREE.Group(), m = ribbon(2.3, .085); g.add(m); g.position.set(0, y + 2.55, 0); p.attach(g); p.movers.push(() => { const t = ctx.time; g.rotation.set(Math.sin(t * 2.1) * .1 - .05, yaw + Math.sin(t * 1.3) * .14, Math.sin(t * 3.1) * .12) }); p.solo(0, 0, .1, y - .3, y + 2.5)
    p.use(-Math.sin(yaw) * .3, y + 1, -Math.cos(yaw) * .3, 1.6, () => ctx.player.state === 'sit' ? null : 'Look where the ribbon points', () => { const from = new THREE.Vector3(x + Math.sin(yaw) * .9, y + 1.9, z + Math.cos(yaw) * .9); ctx.cam.focus({ position: from, target: a, fov: 20 }); setTimeout(() => ctx.cam.focus(null), 3600); ctx.ui.toast(`${tell} ${found.has('al-' + to) ? 'You have been there.' : 'Jump off, and hold jump to open the umbrella.'}`, { kind: 'info' }) }, .1)
    p.finish()
  }

  // ---------------------------------------------------------------- where one lands
  land('rock', 104, -66, 5.6, 'gull\'s nest', 'aquamarine', 2, 'Dry feet, in the middle of the lake. From up here the valley folds open like a letter.', p => {
    const b = p.b; for (const [x, z, r, y, h] of [[0, 0, 2.5, -7.6, 13.2], [1.9, 1, 1.5, -7.6, 10.6], [-1.6, 1.5, 1.3, -7.6, 9.4], [-.9, -2, 1.4, -7.6, 8.7]] as const) { b.use('stone', A.GREYSTONE[Math.round(h) % 5], { moss: .3 }); const w = (a: number, v: number) => 1 + .09 * Math.sin(a * 3 + v * .9 + r) + .06 * Math.sin(a * 5 - v * 1.6) - .05 * Math.max(0, Math.sin(v * 2.1 + a)); const prof: [number, number][] = [[1.28, 0], [1.2, .3], [1.12, .55], [1.06, .75], [1.02, .88], [.98, .955], [.9, .99], [.6, 1], [0, 1]], N = 30, ring = (k: number, i: number): P3 => { const a = i / N * Math.PI * 2, [q, t] = prof[k], R = r * q * (k > 6 ? 1 + (w(a, h) - 1) * .8 : w(a, t * h)); return [x + Math.cos(a) * R, y + t * h, z + Math.sin(a) * R * .94] }; for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < N; i++) k === prof.length - 2 ? b.tri(ring(k, i), ring(k + 1, i), ring(k, i + 1)) : b.quad(ring(k, i), ring(k + 1, i), ring(k + 1, i + 1), ring(k, i + 1)); p.solid(x, z, r * .95, -9, y + h) } p.disc(0, 0, 2.2, 5.6)
    // one bent pine that got here first
    b.use('bark', '#7a5a44', { moss: .1 }); b.tube([[-1.3, 5.4, -.9], [-1.5, 6.2, -1], [-1.95, 7, -.9], [-2.2, 7.9, -.6]], t => .13 - t * .07, 8); for (const [x, y, z, s] of [[-2.2, 8.1, -.6, .8], [-1.75, 7.5, -1.2, .55], [-2.6, 7.4, -.3, .5]] as const) A.clump(p, x, y, z, s, s * .45, 26, .42, L.broad, '#1c4a36', '#5f9a4c')
    A.cushion(b, .8, 5.62, .9, .4); A.cushion(b, 1.7, 3.05, 1.6, .5) })
  land('shelf', 30, -151, 18.32, 'magpie\'s nest', 'amber', 2, 'The top of the aqueduct. Nobody has walked here since the water did.', () => {})
  { const x = -165.6, z = 122.6, top = ctx.spaces.world.groundAt(x, z, 60); land('cap', x, z, top, 'dormouse\'s nest', 'sunopal', 1, 'It gives a little, like a good mattress. All the lamps of the Hollow are under you.', p => { p.disc(0, 0, 2.2, top) }) }
  { const x = -99, z = -61, G = heightAt(x, z), H = 6.2; clearGround(x, z, 2.2); land('nest', x, z, G + H + .35, 'osprey\'s nest', 'moonstone', 2, 'A very large nest, very tidy. The owner is fishing, and would like to be asked next time.', p => {
    const b = p.b; b.use('bark', '#8f8577', { moss: .12 }); b.tube([[0, G - .6, 0], [.06, G + 1.4, .05], [-.05, G + 3.6, 0], [.02, G + H - .1, 0]], t => .62 - t * .2, 14); for (const [a, y, l] of [[.6, 2.6, 1.3], [2.7, 3.7, 1], [4.4, 4.6, 1.2]] as const) b.tube([[0, G + y, 0], [Math.sin(a) * l * .6, G + y + .35, Math.cos(a) * l * .6], [Math.sin(a) * l, G + y + .95, Math.cos(a) * l]], t => .13 - t * .09, 7)
    b.push(0, G + H, 0); for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 1.15 + (i % 6) * .11, y = -.12 + (i * .618 % 1) * .5, l = .5 + (i % 5) * .13; b.use('wood', ['#7d6a52', '#93805f', '#665642'][i % 3], { moss: .05 }); b.beam([Math.cos(a) * r - Math.sin(a) * l, y, Math.sin(a) * r + Math.cos(a) * l], [Math.cos(a + .25) * r + Math.sin(a) * l, y + .08, Math.sin(a + .25) * r - Math.cos(a) * l], .045, .045) } b.use('wood', '#6f5d45', { moss: .1 }); b.lathe([[0, .3], [1.2, .32], [1.45, .1], [1.2, -.2], [0, -.25]], 0, 0, 0, 20, .06); b.pop()
    p.solid(0, 0, .55, -99, G + H - .3); p.disc(0, 0, 1.6, G + H + .32) }) }
  { const x = 107, z = 105, top = ctx.spaces.world.groundAt(x, z, 60) + .35; land('roof', x, z, top, 'cat\'s hat', 'amethyst', 1, 'So this is where the cat goes. It is the warmest place in Mosswick, and you can hear everybody.', p => {
    const b = p.b; for (let i = 0; i < 8; i++) { b.use('wood', ['#a08262', '#8c7052', '#b0906c'][i % 3], { moss: .1, v: .08 }); b.box(.29, .07, 2.4, (i - 3.5) * .305, top - .04, 0, 0, 0, 0, .012) } for (const s of [-1, 1]) for (const t of [-1, 1]) b.beam([s * 1.05, top - .06, t * .95], [s * .7, top - 1.5, t * .7], .09, .09); b.use('cloth', '#c0465a'); b.blob(.42, .1, .34, .45, top + .08, .55, { d: 5, amp: .05 }); A.pot(p, -.95, top, -.95, .3, '#b5694a', '#f3c04e'); p.deck(0, 0, 1.22, 1.2, top) }) }

  // ---------------------------------------------------------------- warm air on the way
  updrafts.push({ x: 160, z: 130, r: 8, y0: 11.5, y1: 42, lift: 3.4 }, { x: -12, z: -122, r: 7, y0: 8.5, y1: 40, lift: 3.6 }, { x: -146, z: 87, r: 7, y0: 5.5, y1: 38, lift: 3.4, seen: rgb('#ffd29a') }, { x: 127, z: -98, r: 8, y0: 1, y1: 40, lift: 4, seen: rgb('#d9f4ff') }, { x: 118, z: 184, r: 6.5, y0: 12, y1: 36, lift: 3.2, on: () => valley.has('mill') })
  // the dry warm places are to be seen from the ground as well: a ring of pale slabs with dandelions
  for (const [x, z] of [[-12, -122], [-146, 87]] as const) { const p = new Place(ctx, 'warm', x, z, 6450 + Math.round(x), 160), b = p.b; for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = .5 + Math.sqrt(i / 26) * 4.4, X = Math.cos(a) * r, Z = Math.sin(a) * r, s = .42 + p.r() * .4; if (pathDist(x + X, z + Z) < 2) continue; clearGround(x + X, z + Z, s + .15); b.use('stone', ['#d9cba6', '#e2d6b4', '#cbbd97'][i % 3], { moss: .04 }); b.blob(s * 1.2, .1, s, X, p.h(X, Z) + .02, Z, { d: 4, cuts: 6, amp: .1, ry: a }) } p.finish() }

  // ---------------------------------------------------------------- edges
  { const x = 114.4, z = -157.4; edge('overlook', x, heightAt(x, z), z, 'rock', 'A rock in the lake, with one crooked pine.') }
  const rim = (name: string, X: number, Z: number, r: number, y: number, to: Id, tell: string) => { const a = Math.atan2(aims[to].x - X, aims[to].z - Z) + .16; edge(name, X + Math.sin(a) * r, y, Z + Math.cos(a) * r, to, tell) }
  rim('belfry', -54, -93, 3.8, heightAt(-54, -93) + 25, 'shelf', 'The top of the old aqueduct. It is too far for one glide: pass over the pale stones in the meadow, where warm air rises.')
  rim('oldmother', -134.5, -82.5, 5.52, 27.3, 'nest', 'A dead tree by the path, with a very large nest on it.')
  rim('boat', -121, 44, 1.72, ctx.spaces.world.groundAt(-121, 44, 32), 'cap', 'The biggest cap in the Hollow. Go by way of the pale stones: warm air rises there.')
  { const x = 178.2, z = 137.4; edge('springs', x, ctx.spaces.world.groundAt(x, z, 26), z, 'roof', 'A roof in Mosswick with a flower pot on it. The steam over the pools will lift you, if you let it.') }
  for (const id of spots) dev({ group: 'Go', label: `Jump-off: ${from[id][0]} to the ${id}`, find: 'umbrella glide ribbon kite warm air updraft', state: () => found.has('al-' + id) ? 'been there' : 'not yet', actions: { 'To the edge': c => { const [, x, y, z] = from[id], a = Math.atan2(x - aims[id].x, z - aims[id].z); c.player.teleport(x + Math.sin(a) * .8, z + Math.cos(a) * .8, a + Math.PI); c.player.position.y = y + .1 }, 'To the kite': c => { const a = aims[id]; c.player.teleport(a.x, a.z, 0); c.player.position.y = a.y - 1.9 } } })
}
