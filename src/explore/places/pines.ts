/**
 * The Whispering Pines, on a sandy knoll behind the dunes: five old pines, none like another. As a boy one of the two ferrymen of the Drowned Wood told them what he could not tell his brother, a piece to each.
 * Put an ear to the right one and the needles say it again, and which pine heard the next: the one with two heads, the one on its elbow. The last says where to dig.
 * The first is the pine that greets its guests with a long arm (Yingke Song, Huangshan: ten metres tall, two level boughs seven and a half metres long from the middle of the trunk).
 * `found`: wp-horse. `state.tally`: wp-n, how many have spoken (0 to 5).
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround } from '../../world/flora/api.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { type P3, Place, rgb, spline } from '../kit.ts'
import { burst, forget, gaze, later, part } from '../mend.ts'
import { puzzle } from '../site.ts'
import { tone } from '../sound.ts'
import { found, reward, state } from '../state.ts'

const T = state.tally, CX = 376, CZ = 446, LIGHT = { x: 174, z: 548 }
const SAY = [
  'We came up here every summer, my brother and I. The tree with its arm out was home. Then we ran, and whoever was first at the one with two heads was king.',
  'He had a wooden horse. I had none. So one evening I put it where the trunk leans on its elbow, and said the wind had taken it.',
  'He looked for it for three days. I helped him look. At night I carried it on, to the tree one can see the sky through.',
  'I meant to give it back when he stopped crying. Then he stopped, and I did not know how to begin. I told the one that has lain down. It is patient.',
  'We live on two banks now and do not speak. The horse is still here: ten steps from my head, straight towards the lighthouse.',
]
const NAME = ['the pine with its arm out', 'the pine with two heads', 'the pine on its elbow', 'the pine one can see through', 'the pine that has lain down']

export function pines(ctx: Ctx) {
  if (!wideReady()) return
  const p = new Place(ctx, 'pines', CX, CZ, 9200, 460, 130), b = p.b, r = b.r, n = () => T['wp-n'] ?? 0, done = () => found.has('wp-horse'), say = (m: string, good = false) => ctx.ui.toast(m, { kind: good ? 'good' : 'info' }), H = (x: number, z: number) => p.h(x, z)
  // grey plates below, orange where the bark is thin
  const wood = (pts: P3[], r0: number, r1: number, y0 = 0, tall = 8, steps = 26) => { const s = spline(pts, steps), cut = 5; for (let k = 0; k < steps; k += cut) { const q = s.slice(Math.max(0, k - 1), k + cut + 1); if (q.length < 2) break; const u = Math.min(1, Math.max(0, (q[0][1] - y0) / tall * 1.7 - .25)), c = rgb('#7a6250'), o = rgb('#b8784c'); b.use('bark', [0, 1, 2].map(i => c[i] + (o[i] - c[i]) * u) as [number, number, number], { moss: .12 * (1 - u), v: .06 }); b.tube(q, (t, a) => { const v = (Math.max(0, k - 1) + t * (q.length - 1)) / steps; return (r0 + (r1 - r0) * v) * (1 + .05 * Math.sin(a * 3 + v * 9) + .04 * Math.sin(a * 7 - v * 21)) }, r0 > .2 ? 14 : 8, k + cut >= steps) } }
  type Pad = [x: number, y: number, z: number, r: number]
  /** Level pads of needles on short twigs: a dark heap below, and on it tufts of real needles, each a small fan that points up and outwards. */
  const N = p.d, dark = rgb('#2c4a30'), pale = rgb('#93ad62'), crown = (_seed: number, _foot: P3, pads: Pad[]) => { for (const [x, y, z, R] of pads) {
      const q = (X: number, Z: number) => { const e = Math.min(1, Math.hypot(X - x, (Z - z) / .9) / R); return y + R * .2 * (1 - e * e) }
      b.use('plain', '#4a6540', { rough: 1, v: .1, em: .05 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + x, d = i ? R * .42 : 0; b.blob(R * (i ? .4 : .5), R * .13, R * (i ? .36 : .46), x + Math.cos(a) * d, y + R * (i ? .03 : .07), z + Math.sin(a) * d * .9, { d: 8, amp: .2, f: 2.4, ry: a }) }
      for (let i = 0; i < 7; i++) { const a = i * .9 + x * 2, l = R * (.7 + .2 * r()); b.use('bark', '#8a6248'); b.tube([[x, y - R * .1, z], [x + Math.cos(a) * l * .5, y - R * .02, z + Math.sin(a) * l * .45], [x + Math.cos(a) * l, y + .02, z + Math.sin(a) * l * .9]], t => .03 - .02 * t, 5) }
      for (let i = 0, m = Math.round(96 * R * R + 40 * R); i < m; i++) { const a = r() * 6.283, kind = i % 5, rim = kind < 2, low = kind === 2, d = (rim ? .8 + .26 * r() : Math.sqrt(r()) * .92) * R * (1 + .16 * Math.sin(a * 3 + x) + .12 * Math.sin(a * 5 + z)), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d * .9, Y = low ? y - R * .05 : q(X, Z) - (rim ? .05 * r() : 0), e = d / R, t = Math.min(1, (low ? .1 : .2) + .5 * (1 - e * .6) * r() + .4 * r()), up = low ? -.25 : 1.1 - .8 * e * e
        N.use('plain', [0, 1, 2].map(j => dark[j] + (pale[j] - dark[j]) * t) as [number, number, number], { rough: .8, v: .1, em: .05 })
        for (let k = 0; k < 9; k++) { const s = k / 9 * 6.283 + r(), ox = Math.cos(a) * e * .9 + Math.cos(s) * .75, oz = Math.sin(a) * e * .9 + Math.sin(s) * .75, l = Math.hypot(ox, up, oz) || 1, L = .2 + .15 * r(), w = .013, px = -oz / l * w, pz = ox / l * w; N.tri([X - px, Y, Z - pz], [X + ox / l * L, Y + up / l * L, Z + oz / l * L], [X + px, Y, Z + pz]) } } }
    return pads.slice(0, 3) }
  const litter = (x: number, z: number, R: number) => { clearGround(x + CX, z + CZ, R * .82); for (let i = 0; i < 150 * R; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, q = r() * 6.283, l = .07 + .1 * r(), dx = Math.cos(q) * l, dz = Math.sin(q) * l; b.use('plain', ['#a9764a', '#8f6240', '#c2935e', '#7d6a4a'][i % 4], { rough: 1 }); b.tri([X - dz * .07, H(X, Z) + .02, Z + dx * .07], [X + dx, H(X + dx, Z + dz) + .035, Z + dz], [X + dz * .07, H(X, Z) + .02, Z - dx * .07]) }
    for (let i = 0; i < R * 3; i++) { const a = r() * 6.283, d = (.5 + .5 * r()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; b.use('wood', '#7a5a3e'); b.blob(.045, .06, .045, X, H(X, Z) + .035, Z, { d: 5, amp: .2, f: 6 }) } }
  const roots = (x: number, z: number, R: number, k = 5) => { for (let i = 0; i < k; i++) { const a = i / k * 6.283 + r(), l = 1 + r() * .9; b.use('bark', '#74604e', { moss: .2 }); b.tube(spline([[x + Math.cos(a) * R * .5, H(x, z) + R * 1.1, z + Math.sin(a) * R * .5], [x + Math.cos(a) * R * 1.4, H(x + Math.cos(a) * R * 1.4, z + Math.sin(a) * R * 1.4) + .1, z + Math.sin(a) * R * 1.4], [x + Math.cos(a + .3) * l, H(x + Math.cos(a + .3) * l, z + Math.sin(a + .3) * l) - .12, z + Math.sin(a + .3) * l]], 9), t => R * .42 * (1 - t * .75), 8) } }
  const twig = (a: P3, c: P3, R = .07) => wood([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - .12, (a[2] + c[2]) / 2], c], R, R * .4, H(0, 0), 5, 10)
  interface Pine { foot: P3; ear: P3; crown: Pad[] }
  const trees: Pine[] = []
  // 1. The one that greets: two level arms, out over the way one comes up
  { const x = 5, z = 6.4, g = H(x, z), dx = .55, dz = .83, at = (f: number, s: number, y: number): P3 => [x + dx * f - dz * s, g + y, z + dz * f + dx * s]; roots(x, z, .42); wood([at(0, 0, -.4), at(-.15, .1, 2), at(-.5, -.1, 4.4), at(-.2, .1, 6.6), at(.3, 0, 8.4)], .4, .15, g, 8.4)
    wood([at(-.4, 0, 3.7), at(1.8, .5, 4.1), at(4.2, .1, 3.8), at(6.9, .7, 4.05)], .2, .05, g, 5, 18); wood([at(-.4, 0, 4.3), at(1.4, -1, 4.8), at(3.6, -1.7, 4.6), at(5.6, -2.7, 4.9)], .16, .045, g, 5, 18); for (const [f, s, y] of [[-2.3, 1.3, 6], [-2, -1.6, 6.8], [.9, 2, 7.2]]) twig(at(-.3, 0, y - .8), at(f, s, y), .09)
    const P = (f: number, s: number, y: number, R: number): Pad => { const q = at(f, s, y); return [q[0], q[1], q[2], R] }; trees.push({ foot: [x, g, z], ear: at(-.1, .1, 1.1), crown: crown(9201, [x, g, z], [P(2.7, .6, 4.35, 1.15), P(4.6, -.1, 4.15, 1.25), P(6.7, .7, 4.3, 1.35), P(3.4, -1.7, 4.95, 1.2), P(5.5, -2.7, 5.15, 1.15), P(-2.3, 1.3, 6.2, 1.35), P(-2, -1.6, 7, 1.3), P(.9, 2, 7.4, 1.25), P(.3, 0, 8.7, 1.9), P(-.6, -.6, 8.1, 1.2)]) }); p.solid(x, z, .42) }
  // 2. Two heads
  { const x = -5.6, z = 5.2, g = H(x, z); roots(x, z, .4); wood([[x, g - .4, z], [x + .1, g + 1.2, z], [x, g + 2.4, z]], .4, .33, g, 7, 10); wood([[x, g + 2.2, z], [x - .9, g + 3.7, z + .3], [x - 1.5, g + 5.3, z], [x - 1.3, g + 6.6, z + .2]], .26, .1, g, 7); wood([[x, g + 2.2, z], [x + .8, g + 3.4, z - .4], [x + 1.7, g + 5.4, z - .3], [x + 2.1, g + 7.6, z - .6]], .27, .1, g, 7)
    twig([x - 1.4, g + 5, z], [x - 3, g + 5.6, z + .8]); twig([x + 1.6, g + 5.4, z - .3], [x + 3.4, g + 6.1, z + .5]); trees.push({ foot: [x, g, z], ear: [x, g + 1.1, z], crown: crown(9202, [x, g, z], [[x - 1.3, g + 6.9, z + .2, 1.75], [x - 3, g + 5.8, z + .8, 1.15], [x - .5, g + 5.9, z - 1, .95], [x + 2.1, g + 7.9, z - .6, 1.85], [x + 3.4, g + 6.3, z + .5, 1.2], [x + 1.6, g + 6.6, z - 1.9, 1.1]]) }); p.solid(x, z, .4) }
  // 3. On its elbow: out along the ground, a bend on a stone, then up
  { const x = -7.4, z = -3, g = H(x, z), ex = x + 2.3, ez = z - 1.2, eg = H(ex, ez); roots(x, z, .38, 4); b.use('stone', '#cfc8b6', { moss: .25 }); b.blob(.5, .3, .42, ex, eg + .12, ez, { d: 9, amp: .12, cuts: 4 }); wood([[x - .2, g - .4, z], [x + .5, g + .75, z - .2], [ex - .3, eg + .72, ez + .1], [ex + .45, eg + 1.05, ez - .2], [ex + .5, eg + 2.8, ez - .3], [ex - .2, eg + 4.6, ez], [ex + .3, eg + 6.4, ez + .2]], .37, .12, g, 7, 32)
    twig([ex, eg + 4.2, ez], [ex - 2, eg + 5, ez + 1]); twig([ex + .4, eg + 3.6, ez - .2], [ex + 2.2, eg + 4.3, ez - .9]); trees.push({ foot: [ex, eg, ez], ear: [ex + .2, eg + 1.1, ez], crown: crown(9203, [ex, eg, ez], [[ex + .3, eg + 6.7, ez + .2, 1.9], [ex - 2, eg + 5.2, ez + 1, 1.3], [ex + 2.2, eg + 4.5, ez - .9, 1.25], [ex - .6, eg + 5.9, ez - 1.6, 1.1]]) }); p.solid(x + .2, z, .35); p.solid(ex + .2, ez, .5); for (const t of [.4, .7]) p.solid(x + (ex - x) * t, z + (ez - z) * t, .32, g - 1, g + .95) }
  // 4. The one with a window: the trunk parts at the hip and closes again over it
  { const x = 1.2, z = -7.6, g = H(x, z); roots(x, z, .45); wood([[x, g - .4, z], [x, g + .3, z], [x, g + .8, z]], .47, .4, g, 8, 5); for (const s of [-1, 1]) wood([[x + s * .12, g + .6, z], [x + s * .5, g + 1.15, z], [x + s * .56, g + 1.8, z], [x + s * .14, g + 2.65, z], [x, g + 3, z]], .27, .25, g, 8, 15); wood([[x, g + 2.6, z], [x + .3, g + 4.4, z + .2], [x - .3, g + 6.2, z], [x, g + 7.8, z + .1]], .32, .12, g, 8)
    twig([x + .2, g + 4.6, z], [x + 2.6, g + 5.2, z + .5], .09); twig([x - .1, g + 5.4, z], [x - 2.4, g + 6, z - .3], .09); trees.push({ foot: [x, g, z], ear: [x, g + 1.2, z], crown: crown(9204, [x, g, z], [[x, g + 8.1, z + .1, 2], [x + 2.6, g + 5.4, z + .5, 1.45], [x - 2.4, g + 6.2, z - .3, 1.4], [x + .9, g + 7, z - 1.3, 1.1], [x + 1.2, g + 6.5, z + 1.5, 1]]) }); p.solid(x, z, .55) }
  // 5. The one that has lain down, and gone on growing at the other end
  const head: [number, number] = [2.6, -.6]
  { const x = 8.6, z = -3.2, g = H(x, z), y = (X: number, Z: number, u: number) => H(X, Z) + u; b.use('bark', '#6d5a48', { moss: .3 }); b.blob(.85, .7, .8, x + .5, g + .3, z - .2, { d: 11, amp: .3, f: 2.2, cuts: 4 }); const pts: P3[] = [[x + .3, g + .35, z - .1], [x - 1.4, y(x - 1.4, z + .5, .4), z + .5], [x - 3.2, y(x - 3.2, z + 1.4, .45), z + 1.4], [head[0] + .9, y(head[0] + .9, head[1] - .3, .75), head[1] - .3], [head[0] + .2, y(...head, 1.7), head[1]], [head[0] + .3, y(...head, 3), head[1] + .1]]; wood(pts, .42, .14, g, 6, 32)
    twig([head[0] + .2, y(...head, 1.9), head[1]], [head[0] - .1, y(...head, 2.7), head[1] + 1.7]); twig([head[0] + .3, y(...head, 2.2), head[1]], [head[0] + 2, y(...head, 3), head[1] - .8]); trees.push({ foot: [head[0], y(...head, 0), head[1]], ear: [head[0] + .4, y(...head, 1), head[1]], crown: crown(9205, [head[0], y(...head, 0), head[1]], [[head[0] + .3, y(...head, 3.3), head[1] + .1, 1.6], [head[0] - .1, y(...head, 2.95), head[1] + 1.7, 1.15], [head[0] + 2, y(...head, 3.2), head[1] - .8, 1.2]]) }); p.solid(...head, .38); p.solid(x + .4, z - .1, .75, g - 1, g + 1.1); for (const [X, Z] of [[7.2, -2.7], [6.2, -2.2], [5.2, -1.7], [4.2, -1.2], [3.4, -.9]]) p.solid(X, Z, .4, g - 1, H(X, Z) + .82) }
  for (const t of trees) litter(t.foot[0], t.foot[2], 2.1)
  // where the horse is: cones laid in a ring by somebody who meant to come back
  const lx = LIGHT.x - CX - head[0], lz = LIGHT.z - CZ - head[1], ll = Math.hypot(lx, lz), spot: [number, number] = [head[0] + lx / ll * 6.6, head[1] + lz / ll * 6.6], sy = H(...spot); clearGround(spot[0] + CX, spot[1] + CZ, 1.7)
  b.use('plain', '#a8875c', { rough: 1, v: .1 }); b.blob(.62, .07, .5, spot[0], sy + .01, spot[1], { d: 12, amp: .12 }); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; b.use('wood', '#6f5038'); b.blob(.06, .085, .06, spot[0] + Math.cos(a) * .72, sy + .05, spot[1] + Math.sin(a) * .6, { d: 6, amp: .22, f: 7 }) }
  const hole = part(p, 9210, k => { k.b.use('plain', '#6f5636', { rough: 1 }); k.b.blob(.42, .05, .34, spot[0], sy + .075, spot[1], { d: 10, amp: .14 }); k.b.use('plain', '#c2a274', { rough: 1, v: .1 }); k.b.blob(.4, .2, .32, spot[0] + .75, sy + .07, spot[1] - .35, { d: 10, amp: .2 }) }); hole.show(false)
  // ---- the wind in them
  /** A breath goes through one of them: needles come down. */
  const stir = (i: number, k = 1) => { for (const [x, y, z, R] of trees[i].crown) { const v = p.world(x, y, z); burst(ctx, v.x, v.y - .1, v.z, { n: Math.round(12 * k), reach: R * .8, up: .15, col: '#a9b86a' }) } }, whisper = (at: THREE.Vector3) => { ctx.audio.play('rustle', { at, pitch: .7, volume: .8 }); later(.35, () => ctx.audio.play('rustle', { at, pitch: .55, volume: .6 })) }
  let busy = false
  trees.forEach((t, i) => p.use(...t.ear, 1.9, 'Put an ear to the pine', () => { if (busy) return; const at = p.world(...t.ear); whisper(at); if (done()) { stir(i, .7); say(i === 0 ? 'Needles, and wind. It holds its arm out, all the same.' : 'Needles, and wind. It has told all it knew.'); return }
    if (i < n()) { stir(i, .6); say(SAY[i]); return } if (i > n()) { stir(i, .25); say(n() ? 'Only wind. This is not the one the last pine spoke of.' : 'Only wind, and the middle of some story. It must begin at another tree.'); return }
    busy = true; stir(i); T['wp-n'] = i + 1; tone(ctx, [220, 247, 262, 294, 330][i], 2.2, .16, 'hum'); later(.7, () => { say(SAY[i], true); busy = false; if (i === 4) ctx.audio.play('nearer') }) }, 1))
  p.use(spot[0], sy + .3, spot[1], 1.7, () => n() === 5 && !done() ? 'Dig inside the ring of cones' : null, () => { if (busy) return; busy = true; void ctx.player.act('dig').then(() => { const v = p.world(spot[0], sy + .2, spot[1]); burst(ctx, v.x, v.y, v.z, { n: 20, col: '#c2a274' }); later(.6, () => { hole.show(true); busy = false; reward(ctx, 'wp-horse', 'ks-horse', v, 'A wooden horse, in oilcloth. One of its legs has been mended. All five pines let go of their breath.', true); trees.forEach((_, i) => later(.25 * i, () => stir(i, 1.2))); gaze(ctx, p.world(9.5, H(9, 14) + 3.6, 15), p.world(-.5, H(0, 0) + 3.6, -1), 5.5, 52, { turn: true }) }) }) }, 2, .6)
  p.movers.push(() => { if (hole.grp.visible !== done()) hole.show(done()) })
  p.finish()
  // ---- in words
  const mid = () => p.world(0, H(0, 0) + 1.2, 0)
  puzzle({ id: 'pines', x: CX, z: CZ, r: 12, from: () => p.world(12, H(12, 17) + 3.4, 18), to: () => p.world(0, H(0, 0) + 3.2, 0), fov: 50, done, over: done, key: () => n(), riddle: 9, look: 'Five old pines', parts: [
    { at: () => n() < 5 ? p.world(...trees[Math.min(4, n())].ear) : p.world(spot[0], sy + .3, spot[1]), when: () => !done(), say: () => n() === 0 ? 'The needles are saying something, very low. Put an ear to a trunk. The story begins at the pine that holds its arm out.' : n() < 5 ? `Each pine heard a piece, and says who heard the next one. Now it is ${NAME[n()]}.` : 'Ten steps from the head of the pine that lies down, towards the lighthouse. There is a small ring of cones.' }] },
    'What the pines were told', () => [{ text: 'Follow the story, pine to pine', count: `${n()} of 5`, done: n() === 5, at: { x: CX, z: CZ } }, ...(n() === 5 ? [{ text: 'Dig where the last pine says', done: done(), at: { x: CX, z: CZ } }] : [])])
  dev({ group: 'Puzzles', label: 'The Whispering Pines', find: 'saltings trees ferryman brother horse', state: () => done() ? 'done' : `${n()} of 5`, actions: { Go: c => c.player.teleport(CX + 11, CZ + 15, Math.PI + .6), Solve: () => { T['wp-n'] = 5; found.add('wp-horse') }, Reset: () => { forget('wp-'); found.delete('kn-pines') } } })
}
