import type { Ctx } from '../../core/types.ts'
import { type P3, Place, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L } from '../material.ts'
import { smokes } from '../fx.ts'

/** Bramble House. World origin (-8, 60). Front wall z = +5.4 (world 65.4), door world x = -8. Footprint about 14 x 11. */
export function home(ctx: Ctx) {
  const p = new Place(ctx, 'home', -8, 60, 101, 420), b = p.b, G = 6, F = G + .34 // floor
  const cream = '#efe3c8', T = '#5b4535'
  const wallBox = (x: number, z: number, w: number, d: number, y0: number, h: number, col = cream) => { b.use('plaster', col, { v: 0 }); b.box(w, h, d, x, y0 + h / 2, z, 0, 0, 0, .05) }
  // ---- main block: ridge along x. x -6.2..3.6, z -3.6..3.4
  const mx = -1.3, mw = 9.8, md = 7, H1 = 3.05, H2 = 2.75
  wallBox(mx, -.1, mw - .3, md - .3, G - .4, H1 + .5)
  wallBox(mx, -.1, mw, md, F + H1, H2, '#f2e8d2')
  // ground floor in real stone, front and sides
  b.push(mx - mw / 2 + .1, G - .3, md / 2 - .16); A.blocks(b, mw - .2, H1 + .55, { moss: .24, keep: (x, y) => !(x > 1.45 && x < 3.15 && y > .7 && y < 2.75) }); b.pop()
  b.push(mx - mw / 2 + .1, G - .3, -md / 2 - .06, -Math.PI / 2); b.push(-md + .15, 0, 0); b.pop(); b.pop()
  b.push(mx - mw / 2 + .12, G - .3, -md / 2, -Math.PI / 2); A.blocks(b, md - .2, H1 + .55, { moss: .35 }); b.pop()
  b.push(mx + mw / 2, G - .3, -md / 2 - .05, Math.PI); A.blocks(b, mw - .1, H1 + .55, { moss: .4, course: .5, len: .95 }); b.pop()
  // upper floor: jettied half timber
  const jy = F + H1
  b.use('wood', T, { moss: .1 }); b.box(mw + .3, .28, md + .3, mx, jy, -.1, 0, 0, 0, .05); for (let i = 0; i < 15; i++) { b.use('wood', T); b.box(.18, .2, .4, mx - mw / 2 + .3 + i * (mw - .6) / 14, jy - .16, md / 2 - .02, 0, 0, 0, .03) }
  b.push(mx - mw / 2, jy + .1, md / 2 - .1); A.timber(b, mw, H2 - .1, 7, { col: T }); b.pop()
  b.push(mx + mw / 2, jy + .1, -md / 2 - .1, Math.PI); A.timber(b, mw, H2 - .1, 7, { col: T }); b.pop()
  b.push(mx - mw / 2, jy + .1, -md / 2 - .1, -Math.PI / 2); A.timber(b, md, H2 - .1, 5, { col: T }); b.pop()
  b.push(mx + mw / 2, jy + .1, md / 2 - .1, Math.PI / 2); A.timber(b, md, H2 - .1, 5, { col: T }); b.pop()
  const ey = jy + H2
  const gableWall = (x: number, z: number, d: number, y: number, pitch: number, yaw: number, col = '#f2e8d2') => { b.push(x, y, z, yaw); b.use('plaster', col, { v: 0 }); b.prism([[-d / 2, -.05], [d / 2, -.05], [0, d / 2 * pitch]], .2); b.use('wood', T, { moss: .08 }); b.beam([-d * .3, d * .2 * pitch - .05, .04], [d * .3, d * .2 * pitch - .05, .04], .12, .18); b.beam([0, 0, .04], [0, d / 2 * pitch - .2, .04], .12, .18); b.beam([-d * .16, .05, .04], [-d * .02, d * .2 * pitch, .04], .1, .14); b.beam([d * .16, .05, .04], [d * .02, d * .2 * pitch, .04], .1, .14); b.pop() }
  gableWall(mx - mw / 2, -.1, md, ey, 1.12, -Math.PI / 2); gableWall(mx + mw / 2, -.1, md, ey, 1.12, Math.PI / 2)
  b.push(mx, 0, -.1); A.gable(p, mw, md, ey, 1.12, A.SLATE, { over: .55, side: .5, moss: .3, sag: .16 }); b.pop()
  // ---- front gabled wing over the door: x -1.9..1.9 (door at 0), z 3.4..5.4
  const ww = 4.1, wz = 5.3, wd = 4.6
  wallBox(0, wz - wd / 2 - .05, ww - .3, wd, G - .4, H1 + .5)
  b.push(-ww / 2, G - .3, wz); A.blocks(b, ww, H1 + .55, { moss: .2, cols: ['#c7b48c', '#cbbb95', '#b9a886', '#d2c29c'], keep: (x, y) => Math.abs(x - ww / 2) > .93 || y > 2.75 }); b.pop()
  b.push(ww / 2, G - .3, wz - .02, Math.PI / 2); A.blocks(b, 2.1, H1 + .55, { moss: .25 }); b.pop(); b.push(-ww / 2, G - .3, wz - 2.1, -Math.PI / 2); A.blocks(b, 2.1, H1 + .55, { moss: .25 }); b.pop()
  wallBox(0, wz - wd / 2 + .12, ww + .1, wd, jy, 2.35, '#f6eeda')
  b.use('wood', T, { moss: .1 }); b.box(ww + .4, .28, .3, 0, jy, wz + .1, 0, 0, 0, .05); for (const s of [-1, 1]) { const c = spline([[s * 1.85, jy - 1, wz + .02], [s * 1.87, jy - .4, wz + .16], [s * 1.88, jy - .1, wz + .42]], 8); b.use('wood', T); b.tube(c, .1, 6) }
  b.push(-ww / 2 - .05, jy + .1, wz + .14); A.timber(b, ww + .1, 2.2, 4, { col: T, cross: false }); b.pop(); for (const s of [1, -1]) { b.push(s > 0 ? ww / 2 + .05 : -ww / 2 - .05, jy + .1, s > 0 ? wz + .1 : wz - 2, s * Math.PI / 2); A.timber(b, 2.1, 2.2, 2, { col: T, cross: false }); b.pop() }
  const wy = jy + 2.35; gableWall(0, wz + .13, ww + .1, wy, 1.42, 0, '#f6eeda')
  b.push(0, 0, wz - wd / 2 + .15, Math.PI / 2); A.gable(p, wd + .2, ww + .1, wy, 1.42, A.SLATE, { over: .42, side: .42, moss: .22, sag: .05 }); b.pop()
  // ---- round stair tower, west corner, with a witch's-hat roof
  const tx = -6.1, tz = 3.1, tr = 1.75, th = 7.5
  b.use('plaster', '#e9dcc0', { v: 0 }); b.lathe([[tr - .1, G - .4], [tr - .16, G + th]], tx, 0, tz, 28)
  for (let y = 0, i = 0; y < th - .1; i++) { const c = .4 + (i % 3) * .03, n = 13; for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5 + (b.r() - .5) * .12) / n * 6.2832; if (Math.cos(a - .5) > .75 && i < 3) continue; const sk = y > 3.4 && b.r() < .42; if (sk) continue; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .28 }); b.push(tx, G - .2 + y + c / 2, tz, -a); b.box(.2, c - .025, 2 * Math.PI * tr / n * (.86 + b.r() * .16), tr - .02, 0, 0, 0, 0, 0, .04, .01); b.pop() } y += c }
  for (const [q, r] of [[th - .3, .16], [3.35, .1]]) { b.use('stone', '#c3b48f', { moss: .3 }); b.lathe([[tr - .1, G + q], [tr + r, G + q + .05], [tr + r, G + q + .18], [tr - .1, G + q + .24]], tx, 0, tz, 28) }
  A.cone(b, tx, G + th, tz, tr + .5, 4.3, A.SLATE)
  for (const [a, y, w] of [[.9, 1.35, 1], [1.5, 4.4, .95], [2.7, 4.4, .95], [-2.5, 1.6, .9], [.2, 5.9, .7]]) { b.push(tx + Math.cos(a) * (tr + .03), G + y, tz + Math.sin(a) * (tr + .03), Math.PI / 2 - a); A.win(p, 0, 0, w, 0, { round: true, frame: '#f0e8d6' }); b.pop() }
  // ---- conservatory, east side: x 3.6..7.2, z -2.6..3
  const cx = 5.45, cw = 3.7, cd = 5.2, cz = .1, ch = 2.5, wt = '#e9efe4'
  { b.push(cx - cw / 2, G - .3, cz + cd / 2); A.blocks(b, cw, 1.05, { course: .34, moss: .3 }); b.pop(); b.push(cx + cw / 2, G - .3, cz + cd / 2, Math.PI / 2); A.blocks(b, cd, 1.05, { course: .34, moss: .3 }); b.pop(); b.push(cx + cw / 2, G - .3, cz - cd / 2, Math.PI); A.blocks(b, cw, 1.05, { course: .34, moss: .3 }); b.pop()
    b.use('stone', '#cbbb95', { moss: .25 }); for (const s of [1, -1]) b.box(cw + .16, .1, .42, cx, G + .8, cz + s * (cd / 2 - .1)); b.box(.42, .1, cd + .16, cx + cw / 2 - .1, G + .8, cz)
    const y0 = G + .85, y1 = y0 + ch - .5, yt = y1 + 1.45, W = (a: P3, c: P3, t = .07) => { b.use('wood', wt, { v: .03, rough: .55 }); b.beam(a, c, t, t, .015) }
    const xe = cx + cw / 2 - .1, xw = cx - cw / 2, zf = cz + cd / 2 - .1, zb = cz - cd / 2 + .1
    for (const z of [zf, zb]) { for (let i = 0; i <= 5; i++) { const x = xw + (xe - xw) * i / 5; W([x, y0, z], [x, y1, z], i % 5 ? .055 : .12) } W([xw, y1, z], [xe, y1, z], .11); W([xw, y0 + 1.35, z], [xe, y0 + 1.35, z], .045)
      for (let i = 0; i < 5; i++) { const x = xw + (xe - xw) * (i + .5) / 5, w = (xe - xw) / 10, q: P3[] = []; for (let k = 0; k <= 8; k++) q.push([x - Math.cos(k / 8 * Math.PI) * w, y0 + 1.36 + Math.sin(k / 8 * Math.PI) * w * 1.5, z]); b.use('wood', wt, { v: 0 }); b.tube(q, .02, 4, false) } }
    for (let i = 0; i <= 7; i++) { const z = zb + (zf - zb) * i / 7; W([xe, y0, z], [xe, y1, z], i % 7 ? .055 : .12); W([xe, y1, z], [xe - 1.5, y1 + 1.05, cz + (z - cz) * .55], .05); W([xe - 1.5, y1 + 1.05, cz + (z - cz) * .55], [xw, yt, cz + (z - cz) * .5], .05) } W([xe, y1, zb], [xe, y1, zf], .11); W([xe, y0 + 1.35, zb], [xe, y0 + 1.35, zf], .045); W([xe - 1.5, y1 + 1.05, cz + (zb - cz) * .55], [xe - 1.5, y1 + 1.05, cz + (zf - cz) * .55], .08)
    for (const s of [1, -1]) { const z = s > 0 ? zf : zb, zi = cz + (z - cz) * .55; for (let i = 1; i < 5; i++) { const x = xw + (xe - xw) * i / 5; W([x, y1, z], [Math.min(x, xe - 1.5), y1 + (x > xe - 1.5 ? 1.05 * (xe - x) / 1.5 : 1.05 + (yt - y1 - 1.05) * (xe - 1.5 - x) / (xe - 1.5 - xw)), zi], .045) } }
    const g = p.g; g.use('plain', '#ffffff', { v: 0 }); g.quad([xw, y0, zf], [xe, y0, zf], [xe, y1, zf], [xw, y1, zf]); g.quad([xe, y0, zf], [xe, y0, zb], [xe, y1, zb], [xe, y1, zf]); g.quad([xe, y0, zb], [xw, y0, zb], [xw, y1, zb], [xe, y1, zb])
    const a = cz + (zf - cz) * .55, c = cz + (zb - cz) * .55; g.quad([xe, y1, zf], [xe, y1, zb], [xe - 1.5, y1 + 1.05, c], [xe - 1.5, y1 + 1.05, a]); g.quad([xw, y1, zf], [xe, y1, zf], [xe - 1.5, y1 + 1.05, a], [xw, yt, cz + (zf - cz) * .5]); g.quad([xe, y1, zb], [xw, y1, zb], [xw, yt, cz + (zb - cz) * .5], [xe - 1.5, y1 + 1.05, c]); g.quad([xe - 1.5, y1 + 1.05, a], [xe - 1.5, y1 + 1.05, c], [xw, yt, cz + (zb - cz) * .5], [xw, yt, cz + (zf - cz) * .5])
    b.use('metal', '#b98b45'); b.lathe([[.06, 0], [.02, .1], [.07, .25], [.02, .4], [0, .7]], xe - 1.5, y1 + 1.05, cz, 8)
    // what grows inside
    b.use('stone', '#a69b86'); b.box(cw - .3, .12, cd - .3, cx, G + .05, cz); for (const [x, z, s, f] of [[4.6, 1.6, .7, '#f08a4a'], [6.4, 1.7, .55, '#f5d04a'], [6.5, .2, .6, '#e77aa8'], [6.4, -1.5, .75, '#f2ede0'], [4.5, -1.7, .6, '#c06ad0']] as const) A.pot(p, x, G + .1, z, s, '#b5694a', f); A.clump(p, 5, G + 2.1, -.8, .8, 1, 40, .8, L.fern, '#1d5a3a', '#7fc25a', .05, -.7); b.use('bark', '#6d5842'); b.tube([[5, G, -.8], [5.05, G + 1, -.75], [5, G + 1.8, -.8]], .07, 6)
    p.lamp(5.3, G + 2, .2, '#ffb560', 1.6, 1.2); p.wall(cx, cz, cw / 2, cd / 2) }
  // ---- back lean-to pantry and big chimneys
  b.use('plaster', '#e9dcc0', { v: 0 }); b.box(4.6, 2.5, 2, -2.6, G + 1, -4.6); b.push(-.3, G - .3, -5.55, Math.PI); A.blocks(b, 4.6, 2.3, { moss: .45 }); b.pop(); for (const s of [0, 1]) { b.push(s ? -.32 : -4.92, G - .3, s ? -3.6 : -5.6, s ? Math.PI / 2 : -Math.PI / 2); A.blocks(b, 2, 2.4, { moss: .4 }); b.pop() }
  b.shingles([-.1, G + 1.95, -5.95], [-5.1, G + 1.95, -5.95], [-5.1, G + 3.5, -3.5], [-.1, G + 3.5, -3.5], { cols: A.SLATE, moss: .5 }); b.push(-2.6, G + .7, -5.56, Math.PI); A.win(p, 1, 0, .9, 1, { shutter: '#5f8577' }); A.door(p, -1, -.7, .95, 2, '#5f8577', { glass: false }); b.pop()
  smokes.push(A.chimney(p, -4.4, ey + 1.2, -1.4, 3.6, 1.05, .75, 3).toArray() as any); A.chimney(p, 2.75, ey + 1.6, -1.6, 2.7, .8, .7, 2)
  // ---- windows
  b.push(0, F, md / 2 + .02); A.win(p, -3.6 - .0, .75, 1.55, 1.75, { cols: 3, rows: 3, flowers: '#e8638c', frame: '#f0e8d6' }); A.win(p, 2.85, .85, 1.05, 1.6, { arch: true, frame: '#f0e8d6' }); b.pop()
  b.push(0, jy, md / 2 - .02); A.win(p, -3.7, .75, 1.35, 1.35, { cols: 3, shutter: '#5f8577', frame: '#f0e8d6', flowers: '#f3a24e' }); A.win(p, 2.95, .75, 1, 1.3, { frame: '#f0e8d6', shutter: '#5f8577' }); b.pop()
  b.push(0, jy, wz + .2); A.win(p, 0, .62, 1.75, 1.45, { cols: 4, rows: 3, frame: '#f0e8d6', flowers: '#e8638c' }); A.win(p, 0, 2.95, .82, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(mx + mw / 2 + .02, jy, 0, Math.PI / 2); A.win(p, -1.6, .75, 1, 1.3, { shutter: '#5f8577', frame: '#f0e8d6' }); A.win(p, 1.6, .75, 1, 1.3, { shutter: '#5f8577', frame: '#f0e8d6' }); A.win(p, 0, 3.45, 1, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(mx - mw / 2 - .08, 0, 0, -Math.PI / 2); A.win(p, .9, F + .8, 1.2, 1.5, { arch: true, frame: '#f0e8d6' }); A.win(p, .8, jy + .75, 1, 1.3, { shutter: '#5f8577', frame: '#f0e8d6', flowers: '#c88be0' }); A.win(p, .1, jy + 3.45, 1, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(0, 0, -md / 2 - .12, Math.PI); A.win(p, -2, F + .8, 1.4, 1.5, { cols: 3 }); for (const x of [-2, 1.2, 4.4]) A.win(p, x, jy + .75, 1.05, 1.3, { shutter: '#5f8577' }); b.pop()
  // dormer on the back and front slopes
  for (const [x, z, yaw] of [[-3.7, 2.15, 0], [1, -2.35, Math.PI]] as const) { b.push(x, ey + .75, z, yaw); b.use('plaster', '#f2e8d2'); b.box(1.5, 1.3, 1.8, 0, .55, -.5); b.push(0, 0, .42); A.win(p, 0, .3, .85, .8, { frame: '#f0e8d6', stone: false }); b.pop(); b.push(0, 0, .4); b.use('plaster', '#f2e8d2', { v: 0 }); b.prism([[-.75, 1.18], [.75, 1.18], [0, 2]], .15); b.pop(); b.push(0, 0, -.6, Math.PI / 2); A.gable(p, 2, 1.5, 1.2, 1.1, A.SLATE, { over: .25, side: .25, moss: .3, sag: 0 }); b.pop(); b.pop() }
  // ---- porch: clear standing room round world (-8, 66.5)
  b.push(0, 0, wz); const pz = 2.3; A.door(p, 0, F, 1.45, 2.45, '#b8433f')
  for (let i = 0; i < 17; i++) { b.use('wood', '#a08a6c', { moss: .1, v: .1 }); b.box(.21, .1, pz, -1.8 + i * .225, F - .05, pz / 2) } b.use('stone', '#a69b86', { moss: .4 }); b.box(3.8, .5, .3, 0, G + .02, pz - .1, 0, 0, 0, .05); b.box(.3, .5, pz, -1.85, G + .02, pz / 2); b.box(.3, .5, pz, 1.85, G + .02, pz / 2)
  b.box(2.3, .2, .5, 0, G + .06, pz + .3, 0, 0, 0, .05, .01)
  for (const s of [-1, 1]) { const c = spline([[s * 1.72, F, pz - .2], [s * 1.68, F + 1.2, pz - .22], [s * 1.74, F + 2.45, pz - .18]], 8); b.use('bark', '#7d6650', { moss: .25 }); b.tube(c, t => .13 - .03 * Math.sin(t * 3), 8); b.use('wood', T); b.tube(spline([[s * 1.72, F + 1.75, pz - .2], [s * 1.5, F + 2.25, pz - .18], [s * 1, F + 2.5, pz - .18]], 6), .07, 6); p.solid(s * 1.72, pz - .2, .16) }
  b.use('wood', T, { moss: .15 }); b.beam([-2.05, F + 2.5, pz - .18], [2.05, F + 2.5, pz - .18], .16, .2); b.push(0, 0, .95, Math.PI / 2); A.gable(p, 2.5, 3.6, F + 2.62, .72, A.SLATE, { over: .3, side: .22, moss: .45, sag: 0 }); b.pop(); b.push(0, F + 2.6, pz - .1); b.use('wood', '#6b503a'); b.prism([[-1.75, 0], [1.75, 0], [0, 1.25]], .08); b.use('metal', '#c99a4a', { rough: .3 }); b.push(0, .5, .05); b.tube(Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * 6.2832) * .24, Math.sin(i / 20 * 6.2832) * .24, 0] as P3), .025, 6, false); for (let i = 0; i < 5; i++) { b.push(0, 0, 0, 0, 0, i * 1.2566); b.blob(.055, .1, .025, 0, .1, 0, { d: 1, amp: 0 }); b.pop() } b.ball(.045, 0, 0, .02, 1, 1); b.pop(); b.pop()
  A.lantern(p, 0, F + 1.85, pz - .45, .95, { hang: true, power: 1.3 })
  for (const s of [-1, 1]) { b.push(s * 1.4, 0, .65); b.use('wood', '#7d6248'); b.pop() } A.pot(p, -1.35, F, 1.55, .42, '#5f8f95', '#f4efe0'); A.pot(p, 1.4, F, 1.7, .34, '#b5694a', '#e8638c')
  // boots and an umbrella, somebody lives here
  for (const x of [1.12, 1.32]) { b.use('plain', '#c8a33c', { rough: .35 }); b.lathe([[0, 0], [.085, 0], [.08, .3], [.06, .3], [.06, .1]], x, F, .3, 10); b.blob(.08, .06, .13, x, F + .05, .4, { amp: 0 }) } b.use('cloth', '#4e6f9c'); b.tube([[-1.55, F + .02, .25], [-1.6, F + .65, .12]], t => .02 + .06 * t, 7); b.use('wood', '#8a5b36'); b.tube(spline([[-1.6, F + .65, .12], [-1.61, F + .85, .09], [-1.55, F + .93, .1], [-1.5, F + .86, .11]], 8), .016, 5)
  b.pop()
  p.deck(0, wz + 1.15, 1.95, 1.2, F); p.deck(0, wz + pz + .3, 1.15, .28, G + .16)
  // ---- climbing roses, wisteria and ivy
  b.push(-ww / 2, G, wz + .12); A.climb(p, -.1, 0, 1.15, 6.4, 34, (u, v) => (1 - u * .9) * (1 - v * .4) + .25, { cell: L.broad, lo: '#1d4a2e', hi: '#8cbb4e', size: .42 }); A.climb(p, -.1, .4, 1.2, 6.2, 13, (u, v) => (1 - u * .8) * .9, { cell: L.rose, lo: '#d83a68', hi: '#ff9db4', size: .36, z: .12 }); A.climb(p, 0, 5, 4.1, 1, 34, (u, v) => .35 + .6 * Math.sin(u * 3.1) * (1 - v), { cell: L.broad, lo: '#1d4a2e', hi: '#8cbb4e', size: .42 }); A.climb(p, 0, 5, 4.1, .9, 12, u => .8 - u * .5, { cell: L.rose, lo: '#d83a68', hi: '#ff9db4', size: .34, z: .12 }); b.pop()
  b.push(-3, G, md / 2 + .1); A.climb(p, -1.8, 2.4, 3, 1.2, 30, (u, v) => .9 - Math.abs(v - .5) * 1.4, { cell: L.broad, lo: '#24523a', hi: '#a0c85a', size: .4 }); A.climb(p, -1.8, 2, 3.2, 1.2, 20, (u, v) => .9 - Math.abs(v - .5), { cell: L.lavender, lo: '#8a6cc8', hi: '#d3b8f2', size: .5, z: .12 }); b.pop()
  b.push(mx - mw / 2 - .1, G - .2, -md / 2, -Math.PI / 2); A.climb(p, 0, 0, 4, 6.5, 32, (u, v) => 1.15 - u * 1.1 - v * .55, { size: .45 }); b.pop(); b.push(mx + mw / 2, G - .2, -md / 2 - .12, Math.PI); A.climb(p, 5.5, 0, 4.4, 7, 28, (u, v) => u * 1.3 - v * .6, { size: .46 }); b.pop()
  b.push(tx, 0, tz); for (let i = 0; i < 170; i++) { const y = p.r() * p.r() * 6.5, a = 2.6 + (p.r() - .5) * (2.6 - y * .25), c = p.r(); p.l.card(tx + Math.cos(a) * (tr + .14), G + y, tz + Math.sin(a) * (tr + .14), .45, Math.cos(a), .3, Math.sin(a), L.ivy, [.03 + c * .12, .1 + c * .22, .045 + c * .04], .05, false, .5) } b.pop()
  // ---- garden edge: hydrangeas, bench, lamp, path stones, water butt
  const bush = (x: number, z: number, r: number, f: string) => { const y = p.h(x, z); A.clump(p, x, y + r * .55, z, r, r * .8, 46, r * .7, L.broad, '#1f5236', '#8fc054', .07, -.45); A.clump(p, x, y + r * .72, z, r * 1.02, r * .78, 20, r * .52, L.blossom, f, f, .07, -.05) }
  for (const [x, z, r, f] of [[-3, 5.1, .8, '#7f9be6'], [-4, 5.6, .62, '#a58ae0'], [2.95, 4.7, .75, '#e88bb4'], [3.8, 4.4, .62, '#f1d9e4'], [-8.4, 2.2, .75, '#8fa4ea'], [7.9, 2.6, .7, '#f3e9ef'], [7.9, -1.8, .8, '#e88bb4'], [-7.4, -3, .9, '#7f9be6'], [3.3, -4.6, .8, '#b79be6']] as const) bush(x, z, r, f)
  b.push(-3.4, G, 6.9, .25); bench(p, '#6d8f86'); b.pop(); p.seat(-3.4, G + .48, 6.95, .25, 'Sit in the sun')
  A.barrel(b, 4.1, G, 3.9, 1.05); b.use('metal', '#4c5a5e'); b.tube(spline([[3.75, ey - .6, 3.62], [3.75, jy - .2, 3.6], [3.95, G + 1.7, 3.75], [4.1, G + 1.15, 3.9]], 14), .05, 7)
  A.lampPost(p, 2.9, G, 9.6, 2.8, Math.PI); A.lampPost(p, -3.6, G, 10.6, 2.8, 0)
  A.flags(p, -2.4, 7.8, 2.6, 13.6, .62, (x, z) => Math.abs(x - Math.sin((z - 8) * .55) * .35) < 1.05 + (z > 12 ? .5 : 0) && z > 8, { moss: (x, z) => .12 + Math.abs(x) * .18, up: .04 })
  A.fence(p, [[2.2, 12.2], [4.6, 11.6], [7.2, 10.2], [9.4, 8], [10.8, 5], [11.4, 2], [11.3, -1.5]], { picket: true, col: '#ddd6c4', h: .85 }); 
  A.dryWall(p, [[11, -3], [10, -6.4], [7, -8.6], [3, -9.6], [-2, -9.8], [-6.5, -9]], .8, { broken: .3 })
  for (const [x, z, r] of [[0, 0, 8.4]] as const) A.skirt(p, x, z, r, 90, { flowers: ['#7a63c8', '#d86aa0', '#f0e6f2'], size: .75, keep: (X, Z) => Math.abs(X) > 2.6 || Z < 0 })
  // washing line, because a house needs one
  { const y = p.h(8, -5); for (const [x, z] of [[4.8, -7], [10, -4]]) { b.use('wood', '#8d7a62', { moss: .2 }); b.box(.1, 2.3, .1, x, y + 1, z, .4, 0, .04); b.box(.8, .08, .08, x, y + 2, z, .4 + 1.57); p.solid(x, z, .15) } const q: P3[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; q.push([4.8 + 5.2 * t, y + 2 - .25 * 4 * t * (1 - t), -7 + 3 * t]) } b.use('cloth', '#efe9da'); b.tube(q, .012, 4, false); const an = Math.atan2(-3, 5.2); [['#f2ede0', .9, 1.05, .14], ['#8fb7c9', .55, .7, .34], ['#e9b7a0', .55, .75, .5], ['#f2ede0', .9, .95, .7], ['#c9b45e', .3, .4, .87]].forEach(([c, w, h, t]) => { const T0 = t as number, d = p.d; d.push(4.8 + 5.2 * T0, y + 2 - .25 * 4 * T0 * (1 - T0), -7 + 3 * T0, an); d.use('cloth', c as string, { moss: -.02, v: .03 }); const n = 5, k = d.pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { if (i) d.use('cloth', c as string, { moss: -.05 - i * .07, v: 0 }); else d.use('cloth', c as string, { moss: -.001, v: 0 }); d.vert(((j / 4) - .5) * (w as number), -i / n * (h as number), Math.sin(j * 1.9 + i * .4) * .04, 0, .1, 1, j / 4 * (w as number), i / n * (h as number)) } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const e = k + i * 5 + j; d.idx.push(e, e + 5, e + 1, e + 1, e + 5, e + 6) } d.pop() }) }
  // ---- solids
  p.wall(mx, -.1, mw / 2 + .1, md / 2 + .05); p.wall(0, 4.2, ww / 2 + .1, 1.15); p.solid(tx, tz, tr + .1); p.wall(-2.6, -4.6, 2.4, 1.05)
  p.lamp(0, F + 1.3, wz + 1.2, '#ffb060', .1, .9)
  p.finish(); return p
}
export function bench(p: Place, col = '#7d8f6f', w = 1.7) {
  const b = p.b; for (const s of [-1, 1]) { b.use('wood', col, { moss: .1 }); b.box(.1, .5, .1, s * (w / 2 - .12), .22, .2); b.beam([s * (w / 2 - .12), 0, -.2], [s * (w / 2 - .12), 1, -.32], .1, .1); b.beam([s * (w / 2 - .12), .66, -.26], [s * (w / 2 - .12), .66, .24], .09, .06) }
  for (let i = 0; i < 4; i++) { b.use('wood', col, { moss: .12, v: .1 }); b.box(w, .045, .115, 0, .46, -.17 + i * .13) } for (let i = 0; i < 3; i++) { b.use('wood', col, { moss: .1, v: .1 }); b.box(w, .115, .04, 0, .62 + i * .15, -.255 - i * .02, 0, -.12) }
  p.wall(0, -.12, w / 2, .24)
}
