/** The letterbox at your gate. Its flag is up while a letter lies in it unread, and an envelope looks out of the slot. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { leads } from '../../core/leads.ts'
import { journal } from '../../ui/journal.ts'
import { clearGround } from '../../world/flora/api.ts'
import * as A from '../arch.ts'
import { Batch, Place } from '../kit.ts'
import { uber } from '../material.ts'

export function letterbox(ctx: Ctx) {
  const X = -6.4, Z = 73.95, p = new Place(ctx, 'letterbox', X, Z, 7301, 150), b = p.b, G = p.h(0, 0), yaw = -Math.PI / 2 - .35; clearGround(X, Z, .7)
  b.push(0, G, 0, yaw)
  // post: a branch with its bark on, wedged with three stones
  b.use('bark', '#7a624c', { moss: .25 }); b.tube([[.02, -.3, 0], [0, .3, .01], [-.02, .7, 0], [0, 1, 0]], t => .085 - t * .015, 10); b.beam([0, .62, 0], [0, .93, .26], .06, .07)
  for (const [x, z, s] of [[.16, .08, .13], [-.12, .13, .11], [-.02, -.17, .14]]) { b.use('stone', A.STONE[Math.round(s * 100) % 6], { moss: .4 }); b.blob(s, s * .7, s * .9, x, .03, z, { d: 4, cuts: 5, amp: .1 }) }
  b.use('wood', '#8a6a48', { moss: .08 }); b.box(.4, .05, .62, 0, 1.02, .02, 0, 0, 0, .015)
  // the box: a loaf of painted tin, door to the path
  const W = .17, H0 = 1.05, L = .27, arch = (z: number, k = 1, o = 0): [number, number, number][] => { const q: [number, number, number][] = [[W * k + o, H0, z]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; q.push([Math.cos(a) * (W * k + o), H0 + .15 + Math.sin(a) * (W * k + o), z]) } q.push([-W * k - o, H0, z]); return q }
  const shell = (z0: number, z1: number, col: string, o = 0) => { b.use('plain', col, { rough: .38, v: .03 }); const u = arch(z0, 1, o), v = arch(z1, 1, o); for (let i = 0; i < u.length - 1; i++) b.quad(v[i], u[i], u[i + 1], v[i + 1]) }, cap = (z: number, col: string, s: number, k = 1) => { b.use('plain', col, { rough: .38, v: .02 }); const u = arch(z, k); u.push(u[0]); const m: [number, number, number] = [0, H0 + .13, z]; for (let i = 0; i < u.length - 1; i++) s > 0 ? b.tri(m, u[i], u[i + 1]) : b.tri(m, u[i + 1], u[i]) }
  shell(-L, L, '#2f7f78'); shell(L - .035, L + .025, '#f1e6cc', .014); shell(-L - .01, -L + .03, '#f1e6cc', .012); cap(-L - .01, '#2f7f78', -1); cap(L + .012, '#2f7f78', 1)
  b.use('plain', '#1e2a2c', { v: 0 }); b.box(.2, .026, .012, 0, H0 + .2, L + .014, 0, 0, 0, .004); b.use('metal', '#d2a24a', { rough: .3 }); b.box(.23, .014, .018, 0, H0 + .221, L + .018, 0, 0, 0, .004); b.ball(.018, 0, H0 + .07, L + .03, 1, 2)
  // a sunflower somebody painted on the side, and a small tin roof edge of moss
  b.use('plain', '#f0b429', { rough: .5, v: .04 }); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.push(s * (W + .003), H0 + .1, -.06, 0, a); b.blob(.006, .034, .016, 0, .042, 0, { d: 1, amp: 0 }); b.pop() } b.use('plain', '#6b3f22'); b.blob(.01, .026, .026, s * (W + .003), H0 + .1, -.06, { d: 1, amp: 0 }); b.use('plain', '#f0b429', { rough: .5, v: .04 }) }
  A.cushion(b, .02, H0 + .31, -.1, .16, 0, .5)
  const bits = (f: (q: Batch) => void, x: number, y: number, z: number) => { const q = new Batch(7302); f(q); const g = new THREE.Group(), v = A.tp(p, x, y, z); g.add(q.mesh(uber)); g.position.set(v[0], v[1], v[2]); g.rotation.order = 'YXZ'; g.rotation.y = yaw; p.attach(g); return g }
  const flag = bits(q => { q.use('metal', '#d2a24a', { rough: .3 }); q.ball(.022, 0, 0, 0, 1, 2); q.beam([.012, 0, 0], [.012, .34, 0], .014, .02); q.use('plain', '#d63a2f', { rough: .45, em: .08 }); q.prism([[0, .2], [.17, .2], [.13, .27], [.17, .34], [0, .34]], .012) }, W + .03, H0 + .12, .1)
  flag.children[0].rotation.y = -Math.PI / 2
  const post = bits(q => { q.use('plain', '#fbf4e2', { rough: .8, v: 0 }); q.box(.17, .008, .13, 0, 0, 0, .06, .12); q.use('plain', '#c0265a', { v: 0 }); q.box(.03, .003, .03, .03, .013, .035, .06, .12) }, 0, H0 + .2, L + .03)
  const glow = p.lamp(0, 1.42, .25, '#ffcf7a', .34, 0, true)
  b.pop(); p.solid(0, 0, .2, undefined, G + 1.36)
  const unread = () => leads.list().filter(l => l.unread)
  p.use(Math.sin(yaw) * .3, G + .9, Math.cos(yaw) * .3, 1.7, () => { const n = unread(); return n.length > 1 ? `Take out ${n.length} letters` : n.length ? 'Take out the letter' : 'Look in the letterbox' }, () => { const n = unread(); ctx.audio.play('place'); if (n.length) journal.open('letters', n[0].id); else if (leads.list().some(l => l.letter)) journal.open('letters'); else ctx.ui.toast('Empty, apart from a very small snail, who would rather you closed the door.', { kind: 'info' }) }, .3)
  let up = 0, vel = 0; p.movers.push((_, dt) => { const n = unread().length > 0, want = n ? 1 : 0; vel += ((want - up) * 90 - vel * 9) * Math.min(dt, .033); up += vel * Math.min(dt, .033); flag.rotation.x = Math.PI / 2 * (1 - up); post.visible = n; glow.on = n ? .25 + .75 * ctx.clock.night : 0 })
  p.finish()
}
