/**
 * Over the mountains on foot. The roads out of the valley are not the only ways: whoever goes up to the rock finds a line of lighter, worn stones, and it does go on.
 * The goat's path: from behind Blossom Walk through the notch in the skyline (a small red pennant stands in it) and down to the Saltings. At the top a seat, the sea, and a tin with a book.
 * Where the steps lie is worked out from the rock itself by tools/over/plan.py (overdata.ts); tools/over.mjs walks them both ways.
 * `found`: ow-goat.
 */
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround } from '../../world/flora/api.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { type P3, Place, sag } from '../kit.ts'
import { gaze, later, part } from '../mend.ts'
import { tone } from '../sound.ts'
import { found, reward } from '../state.ts'
import { OVER, type Way } from './overdata.ts'

/** Worn slabs, small heaps of stones beside them, a rope where it is steep. All in one place, drawn from near by. */
function lay(ctx: Ctx, id: string, w: Way, seed: number, far: number, rough = 0) {
  const mid = w.line[w.line.length >> 1], p = new Place(ctx, 'over-' + id, mid[0], mid[1], seed, far, 70), b = p.b, r = b.r, X = (x: number) => x - p.ox, Z = (z: number) => z - p.oz
  for (const [x, z, y, th, dp, a] of w.steps) {
    if (!th) { b.push(X(x), y, Z(z), a + (r() - .5) * .06); b.use('wood', ['#a98a63', '#9b7d58', '#b5966e'][r() * 3 | 0], { moss: .1, v: .1 }); b.box(1.42 + r() * .16, .07, dp - .12, (r() - .5) * .08, -.035, 0, 0, 0, (r() - .5) * .03, .012, .008); b.pop(); continue }
    // the tread is pale from feet, what carries it is the colour of the mountain
    b.push(X(x), y, Z(z), a + (r() - .5) * .12); b.use('stone', ['#cfc5ae', '#c6bca6', '#d6ccb6'][r() * 3 | 0], { moss: .06 + .12 * rough, v: .05 }); b.box(1.16 + r() * (.3 + .5 * rough), .2 + .1 * rough, dp + .04 + .1 * rough, (r() - .5) * .1, -.1 - .05 * rough, 0, (r() - .5) * .3 * rough, (r() - .5) * .03, (r() - .5) * .03, .045 + .03 * rough, .03 + .035 * rough)
    let y0 = -.2; while (y0 > -th) { const h = Math.min(th > 1.6 ? .62 : .42, th + y0 + .05), k = 1 - .04 * r(); b.use('stone', ['#9d9788', '#a8a192', '#928d80'][r() * 3 | 0], { moss: .28, v: .08 }); b.box((1.1 + r() * .16) * k, h, dp * .96, (r() - .5) * .1, y0 - h / 2, -.02, (r() - .5) * .08, 0, 0, .05, .035); y0 -= h } b.pop() }
  // two logs under the planks
  for (let i = 0; i < w.steps.length; i++) if (!w.steps[i][3]) { let j = i; while (w.steps[j + 1] && !w.steps[j + 1][3]) j++; const A = w.steps[i], B = w.steps[j], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; for (const s of [-.42, .42]) { b.use('bark', '#7a6450', { moss: .3 }); b.tube([[X(A[0]) - ux * .7 - uz * s, A[2] - .2, Z(A[1]) - uz * .7 + ux * s], [X((A[0] + B[0]) / 2) - uz * s, (A[2] + B[2]) / 2 - .24, Z((A[1] + B[1]) / 2) + ux * s], [X(B[0]) + ux * .7 - uz * s, B[2] - .2, Z(B[1]) + uz * .7 + ux * s]], .13, 8) } i = j }
  // one floor for all of them, looked up by squares of two metres
  const cells = new Map<number, number[][]>(), key = (i: number, j: number) => i * 8192 + j; for (const s of w.steps) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(Math.floor(s[0] / 2) + i, Math.floor(s[1] / 2) + j), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]) }
  ctx.spaces.world.platforms.add((x, z) => { const l = cells.get(key(Math.floor(x / 2), Math.floor(z / 2))); let h = -Infinity; if (l) for (const s of l) { if (s[2] <= h) continue; const c = Math.cos(s[5]), q = Math.sin(s[5]), dx = x - s[0], dz = z - s[1]; if (Math.abs(dx * c - dz * q) < .6 && Math.abs(dx * q + dz * c) < s[4] / 2) h = s[2] } return h })
  for (const [x, z, y] of w.line) if (Math.abs(p.h(X(x), Z(z)) - y) < .6) clearGround(x, z, 1.25)
  w.cairns.forEach(([x, z, y], i) => cairn(p, X(x), y, Z(z), .62 + .12 * (i % 3)))
  // ropes on posts where it goes down beside the path: they hold, and whoever means to leaves over them with the umbrella
  for (const l of w.ropes) { const n = Math.max(1, Math.round((l.length - 1) / 5)), at = Array.from({ length: n + 1 }, (_, i): P3 => { const [x, z, foot, path] = l[Math.round(i / n * (l.length - 1))], y = path + .8; b.use('wood', '#8a7358', { moss: .15 }); b.beam([X(x), Math.max(foot - .2, path - 1.4), Z(z)], [X(x) + .02 * (i % 3), y + .09, Z(z)], .085, .085); return [X(x), y, Z(z)] })
    b.use('cloth', '#d9c49a', { v: .03 }); for (let i = 1; i < at.length; i++) b.tube(sag(at[i - 1], at[i], .07, 5), .026, 5, false); for (const q of at) b.ball(.055, ...q, .8, 1)
    p.rail(l.filter((_, i) => i % 2 === 0 || i === l.length - 1).map(([x, z, , path]): P3 => [X(x), path, Z(z)]), { hop: true, h: .85 }) }
  p.finish(); return p
}
/** Flat stones laid on one another by whoever came past. */
function cairn(p: Place, x: number, y: number, z: number, h: number) { const b = p.b, r = b.r; clearGround(p.ox + x, p.oz + z, .7); let u = y - h * .12
  for (const [i, k] of [.34, .27, .21, .15, .09].entries()) { const t = h * k * .92, R = h * (.46 - .075 * i) * (.92 + .16 * r()); b.use('stone', ['#d8cfba', '#b3aa98', '#cbbfa8', '#a39c8c', '#ded6c3'][(i + (r() * 2 | 0)) % 5], { moss: i < 2 ? .16 : .05, v: .07 }); b.blob(R, t * .62, R * (.72 + .2 * r()), x + (r() - .5) * .1 * h, u + t * .5, z + (r() - .5) * .1 * h, { d: 5, amp: .07, cuts: 6, ry: r() * 6 }); u += t * .93 }
  p.solo(x, z, h * .4, y - .5, y + h) }

/** a pole in a heap of stones, and a rag that has been out in all weathers */
function pennant(ctx: Ctx, p: Place, x: number, z: number, h: number) { const b = p.b, y = ctx.spaces.world.groundAt(p.ox + x, p.oz + z, 200); cairn(p, x, y, z, .95); b.use('wood', '#a58a68'); b.beam([x, y, z], [x + .06, y + h, z], .07, .07); const f = part(p, 9612 + (x * 10 | 0), q => { const d = q.b, e = (s: number) => .44 * (1 - s / 1.9), at = (s: number, k: number): P3 => [s, e(s) * k, .07 * Math.sin(s * 4)]; for (const [u, v, c] of [[0, .55, '#d2493a'], [.55, 1.15, '#e0604c'], [1.15, 1.75, '#c93f33']] as const) { d.use('cloth', c, { v: 0, em: .06 }); d.quad(at(u, -1), at(v, -1), at(v, 1), at(u, 1)); d.quad(at(v, -1), at(u, -1), at(u, 1), at(v, 1)) } }, p.world(x + .06, y + h - .5, z).sub(p.group.position)); p.movers.push(c => { const q = c.uniforms.uWind.value; f.grp.rotation.set(0, Math.atan2(-q.y, q.x) + .22 * Math.sin(c.time * 2.3 + x), .07 * Math.sin(c.time * 3.7 + x)) }) }

const BOOK = [
  '"Came up after the goat. There was no goat. Went down the other side for supper."',
  '"I have told everybody there is nothing behind these mountains. I take it back."',
  '"An umbrella works from here. A sandwich does not."',
  '"Third time. The sea is still there."',
  '"Rang the bell in the fog. Something rang back. Went home."',
]
export function over(ctx: Ctx) {
  if (!wideReady()) return
  const w = OVER.goat; lay(ctx, 'goat', w, 9600, 165)
  // ---- the top of the goat's path
  const [tx, tz, ty] = w.line.reduce((a, q) => q[2] > a[2] ? q : a), p = new Place(ctx, 'goat-top', tx, tz, 9610, 420, 110), b = p.b, floor = (x: number, z: number) => ctx.spaces.world.groundAt(tx + x, tz + z, 200)
  const has = () => found.has('ow-goat'); let page = 0
  const north = w.steps.reduce((a, s) => s[1] < 241 && s[2] > a[2] ? s : a, [0, 0, -9]), south = w.line.find(q => q[1] > tz && q[2] < ty - 2)!
  pennant(ctx, p, north[0] - tx - 1.1, north[1] - tz + .5, 2.9); pennant(ctx, p, south[0] - tx + 1.3, south[1] - tz - 1.5, 2.5)
  // a flat stone to sit on, and the tin beside it
  const sx = -1.5, sz = 1.2, sy = floor(sx, sz); b.use('stone', '#c9bfa9', { moss: .12 }); b.box(1.7, .22, .62, sx, sy + .36, sz, .1, 0, 0, .05, .04); for (const s of [-.55, .55]) { b.use('stone', '#a39c8c', { moss: .25 }); const g = Math.min(floor(sx + s, sz + .25), floor(sx + s, sz - .25), sy) - .1, h = sy + .27 - g; b.box(.4, h, .5, sx + s, g + h / 2, sz - s * .1, .1 + s * .3, 0, 0, .06, .05) } p.wall(sx, sz, .85, .3, .1, sy - .6, sy + .46); p.seat(sx, sy + .48, sz + .05, .1, 'Sit and look at the sea', 1.5)
  const bx = 1.15, bz = .5, by = floor(bx, bz); b.use('stone', '#b8ae9a', { moss: .15 }); b.blob(.42, .3, .36, bx, by + .1, bz, { d: 7, amp: .08, cuts: 5 }); b.use('metal', '#5f8f86', { rough: .5 }); b.box(.36, .13, .26, bx, by + .44, bz, .35, 0, 0, .02); b.use('metal', '#d9b25c', { rough: .35 }); b.box(.05, .05, .02, bx + .045, by + .45, bz + .13, .35); p.solo(bx, bz, .3, by - .4, by + .5)
  const lid = part(p, 9615, q => { q.b.use('metal', '#6d9e94', { rough: .45 }); q.b.box(.38, .035, .28, 0, .017, .14, 0, 0, 0, .012); q.b.use('plain', '#f0e6cf'); q.b.box(.26, .03, .18, 0, -.012, .14, 0, 0, 0, .008) }, p.world(bx, by + .505, bz).sub(p.group.position)); lid.grp.rotation.set(0, .35, 0); let open = 0, want = 0
  p.movers.push((_c, dt) => { if (want > 0) want -= dt; open += ((want > 0 ? 1 : 0) - open) * Math.min(1, dt * 7); lid.grp.rotation.x = -open * 1.5 })
  p.use(bx, by + .55, bz, 1.5, () => has() ? 'Read on in the book' : 'Open the tin', () => { want = 6; const at = p.world(bx, by + .6, bz); ctx.audio.play('place', { at })
    if (!has()) { reward(ctx, 'ow-goat', 'ks-goat', at, 'A book with the names of all who came up here, a pencil, and a bell without a goat. You write yours under the others.'); for (const [i, f] of [1320, 1760].entries()) later(.25 + i * .3, () => tone(ctx, f, 1.1, .12, 'glass')); return }
    ctx.ui.toast(BOOK[page++ % BOOK.length], { kind: 'info' }) }, 1)
  p.finish()
  const go = (i: number) => (c: Ctx) => { const q = w.line.at(i)!, n = w.line.at(i < 0 ? i - 3 : i + 3)!; c.player.teleport(q[0], q[1], Math.atan2(n[0] - q[0], n[1] - q[1])) }
  dev({ group: 'Activities', label: 'Goat path over the mountains', find: 'mountain climb over saltings pass sea tin book', state: () => has() ? 'been up' : 'not yet', actions: { Go: go(0), 'From the sea': go(-1), Top: go(w.line.findIndex(q => q[2] === ty)), Reset: () => { found.delete('ow-goat') } } })
  cleft(ctx)
}
/** East of the road: up the green ramp behind the mill, along a gully between the peaks, through a cleft, and at the top a brass telescope. Down the other side it is all grass. */
function cleft(ctx: Ctx) {
  const w = OVER.cleft; lay(ctx, 'cleft', w, 9620, 150, 1)
  const [tx, tz, ty] = w.line.reduce((a, q) => q[2] > a[2] ? q : a), p = new Place(ctx, 'cleft-top', tx, tz, 9630, 420, 110), b = p.b, floor = (x: number, z: number) => ctx.spaces.world.groundAt(tx + x, tz + z, 200), seen = () => found.has('ow-cleft')
  pennant(ctx, p, -2.4, -2.2, 3.1)
  // ---- the telescope: three legs, a brass tube that turns to what one looks at
  const x = -1.6, z = 1.9, y = floor(x, z), top = y + .92; clearGround(tx + x, tz + z, 1.4); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; b.use('wood', '#8a6242', { moss: .05 }); b.beam([x + Math.cos(a) * .42, floor(x + Math.cos(a) * .42, z + Math.sin(a) * .42) - .04, z + Math.sin(a) * .42], [x + Math.cos(a) * .05, top - .06, z + Math.sin(a) * .05], .05, .05) } b.use('metal', '#b98f45', { rough: .35 }); b.cyl(.075, .06, .1, x, top - .09, z, 12); p.solo(x, z, .3, y - .4, top + .1)
  const tube = part(p, 9631, q => { const k = q.b; k.push(0, 0, 0, 0, Math.PI / 2); k.use('metal', '#d0a04c', { rough: .26, v: .02 }); k.lathe([[0, -.42], [.045, -.42], [.05, -.38], [.035, -.36], [.04, -.1], [.055, -.1], [.055, .2], [.07, .2], [.07, .52], [.084, .53], [.084, .57], [.066, .57], [.062, .54], [0, .54]], 0, 0, 0, 18); k.use('wood', '#6f4630', { rough: .5 }); k.lathe([[.058, -.06], [.063, -.05], [.063, .15], [.058, .16]], 0, 0, 0, 18); k.pop() }, p.world(x, top + .07, z).sub(p.group.position))
  const SIGHTS: [number, number, number, number, string][] = [[177, 34, 556, 13, 'A lighthouse, right at the end of the land. The road goes there, and so does the grass.'], [-64, 51, 241, 11, 'Another red pennant, in the notch over there. So there is a second way over.'], [-8, 9, 66, 15, 'Your own roof, very small. It looks as if somebody lived there.']]
  let n = 0, yaw = 2.2, pit = 0; const aim = { yaw, pit }; p.movers.push((_c, dt) => { const k = Math.min(1, dt * 5); yaw += Math.atan2(Math.sin(aim.yaw - yaw), Math.cos(aim.yaw - yaw)) * k; pit += (aim.pit - pit) * k; tube.grp.rotation.set(-pit, yaw, 0, 'YXZ') })
  p.use(x, top, z, 1.5, 'Look through the telescope', () => { const [X, Y, Z, fov, say] = SIGHTS[n++ % SIGHTS.length], at = p.world(x, top + .16, z), to = at.clone().set(X, Y, Z), d = to.clone().sub(at); aim.yaw = Math.atan2(d.x, d.z); aim.pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); ctx.audio.play('place', { at, pitch: 1.5, volume: .5 })
    gaze(ctx, at.addScaledVector(d.normalize(), .75), to, 4.5, fov); later(.5, () => { ctx.ui.toast(say, { kind: 'info' }); if (!seen()) { found.add('ow-cleft'); ctx.audio.play('discover') } }) }, 1)
  p.finish()
  const go = (i: number) => (c: Ctx) => { const q = w.line.at(i)!, m = w.line.at(i < 0 ? i - 3 : i + 3)!; c.player.teleport(q[0], q[1], Math.atan2(m[0] - q[0], m[1] - q[1])) }
  dev({ group: 'Activities', label: 'Over the mountains by the cleft', find: 'mountain climb over saltings pass telescope', state: () => seen() ? 'been up' : 'not yet', actions: { Go: go(0), 'From the sea': go(-1), Top: go(w.line.findIndex(q => q[2] === ty)), Reset: () => { found.delete('ow-cleft') } } })
}
