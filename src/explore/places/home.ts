import type { Ctx } from '../../core/types.ts'
import { type P3, Place, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L } from '../material.ts'
import { smokes } from '../fx.ts'
import type { Batch } from '../kit.ts'
import type { StyleId } from '../../house/styles.ts'

/** The four houses of src/house/styles.ts, seen from the garden. One footprint, one porch; walls, roof, windows and the west corner differ. */
interface Dress { wall: string; up: string; kind: 'plaster' | 'wood'; T: string; roof: string[]; moss: number; pitch: number; wing: number; over: number; stone: readonly string[]; frame: string; door: string; door2: string; bloom: [string, string] | null; bush: string[] | null; skirt: string[] }
const DRESS: Record<StyleId, Dress> = {
  bramble: { wall: '#efe3c8', up: '#f2e8d2', kind: 'plaster', T: '#5b4535', roof: A.SLATE, moss: .3, pitch: 1.12, wing: 1.42, over: .55, stone: A.STONE, frame: '#f0e8d6', door: '#b8433f', door2: '#5f8577', bloom: ['#d83a68', '#ff9db4'], bush: null, skirt: ['#7a63c8', '#d86aa0', '#f0e6f2'] },
  fernery: { wall: '#a88258', up: '#b08b60', kind: 'wood', T: '#8d6637', roof: ['#5e6a55', '#6c7860', '#535f4c', '#7a8468', '#64705a'], moss: .42, pitch: 1.12, wing: 1.42, over: .6, stone: ['#b4ad98', '#c4bca4', '#a29c88', '#cfc7b0'], frame: '#e6d2a6', door: '#4f7a4c', door2: '#6f8f5c', bloom: null, bush: ['#eef0e2', '#dfe8c2', '#c9dcae'], skirt: ['#f2f0e4', '#cfe0a0', '#8fa4ea'] },
  stillwater: { wall: '#94683f', up: '#94683f', kind: 'wood', T: '#523824', roof: ['#4b5053', '#565c60', '#42474a', '#62686a', '#4f5659'], moss: .14, pitch: .66, wing: .8, over: 1.05, stone: A.GREYSTONE, frame: '#2f2622', door: '#a35a34', door2: '#7d8a80', bloom: null, bush: ['#c8543c', '#e9e2ea', '#d87a4a'], skirt: ['#f0e6f2', '#8a6cc8'] },
  hollow: { wall: '#c9b48c', up: '#d6c39c', kind: 'plaster', T: '#7a5836', roof: ['#6d7440', '#7c7a46', '#5f6a3a', '#87784a', '#6a6238'], moss: .8, pitch: 1.12, wing: 1.42, over: .7, stone: ['#a59a80', '#93907c', '#b3a588', '#8b8570'], frame: '#8a6540', door: '#5f7a34', door2: '#8a5a34', bloom: ['#f0a63a', '#ffdc8a'], bush: ['#f3c04e', '#e98a4a', '#f2ead0'], skirt: ['#f3c04e', '#e98a4a', '#7a63c8'] },
}
/** Boards over a wall w x h at the origin, upright or lying, face at z. keep() leaves holes, as in A.blocks. */
function boards(b: Batch, w: number, h: number, col: string, col2: string, lying: boolean, y0 = 0, z = 0, keep?: (x: number, y: number) => boolean) {
  const L0 = lying ? h : w, M = lying ? w : h, st = lying ? .2 : .235, lo = lying ? y0 : 0
  for (let u = lo; u < L0 - .04; u += st) { const W = Math.min(st, L0 - u), at = u + W / 2; let a = lying ? 0 : y0
    const put = (e: number) => { if (e - a > .1) { b.use('wood', b.r() < .16 ? col2 : col, { v: .16, moss: at < .6 && lying ? .1 : .04 }); const c = (a + e) / 2, l = e - a - .008, d = .045 + b.r() * .014; if (lying) b.box(l, W - .012, d, c, at, z - .02, 0, -.05, 0, .01); else { b.box(W - .014, l, d, at, c, z - .02, 0, 0, 0, .012); if (b.r() < .8) b.box(.045, l, .03, at + W / 2, c, z + .012, 0, 0, 0, .01) } } }
    if (keep) for (let v = a; v <= M; v += .1) { if (!(lying ? keep(v, at) : keep(at, v))) { put(v); a = v + .1 } } put(M) }
}

/** Bramble House. World origin (-8, 60). Front wall z = +5.4 (world 65.4), door world x = -8. Footprint about 14 x 11. */
export function home(ctx: Ctx, id: StyleId = 'bramble') {
  const V = DRESS[id], own = id === 'bramble'
  const p = new Place(ctx, 'home', -8, 60, 101, 420), b = p.b, G = 6, F = G + .34 // floor
  const cream = V.wall, T = V.T, first = !Place.again
  const wallBox = (x: number, z: number, w: number, d: number, y0: number, h: number, col = cream) => { b.use(V.kind, own ? col : V.wall, { v: 0 }); b.box(w, h, d, x, y0 + h / 2, z, 0, 0, 0, .05) }
  const win = (q: Place, x: number, y: number, w: number, h: number, o: Parameters<typeof A.win>[5] = {}) => {
    const f = { ...o, frame: V.frame }; if (own) return A.win(q, x, y, w, h, o)
    if (id === 'stillwater') { if (!o.round) A.win(q, x, y, w, h, { ...f, arch: false, shutter: undefined, flowers: undefined, stone: false, cols: w > 1.3 ? 3 : 2, rows: 2 }); return }
    if (id === 'hollow' && !o.round) { const D = Math.min(h * 1.02, w * 1.3, 1.75); A.win(q, x, y + (h - D) / 2, D, 0, { ...f, round: true }); if (o.flowers) A.flowerBox(q, x, y - .1, .34, D * .9, V.skirt[0]); return }
    A.win(q, x, y, w, h, { ...f, shutter: undefined, flowers: o.flowers ? '#f2f0e4' : undefined }) }
  const blk = (q: Batch, w: number, h: number, o: Parameters<typeof A.blocks>[3] = {}) => {
    if (own) return A.blocks(q, w, h, o); const k = o.keep, top = h < 2 ? h : id === 'hollow' ? 1.75 : id === 'fernery' ? 1.05 : .75
    A.blocks(q, w, top, { ...o, cols: V.stone, course: id === 'hollow' ? .34 : .4, moss: id === 'hollow' ? .5 : o.moss }); if (h > 2 && id !== 'hollow') boards(q, w, h, V.wall, V.T, id === 'stillwater', top, 0, k) }
  const tim = (q: Batch, w: number, h: number, n: number, o: Parameters<typeof A.timber>[4] = {}) => {
    if (id === 'fernery' || id === 'stillwater') { boards(q, w, h, V.up, V.T, id === 'stillwater', 0, .05); q.use('wood', V.T, { moss: .06 }); for (const x of [.06, w - .06]) q.box(.17, h, .14, x, h / 2, .05, 0, 0, 0, .03); q.box(w, .2, .14, w / 2, h - .1, .05, 0, 0, 0, .03) }
    else A.timber(q, w, h, id === 'hollow' ? Math.max(2, n - 2) : n, { ...o, cross: own ? o.cross : false }) }
  // ---- main block: ridge along x. x -6.2..3.6, z -3.6..3.4
  const mx = -1.3, mw = 9.8, md = 7, H1 = 3.05, H2 = 2.75
  wallBox(mx, -.1, mw - .3, md - .3, G - .4, H1 + .5)
  wallBox(mx, -.1, mw, md, F + H1, H2, '#f2e8d2')
  // ground floor in real stone, front and sides
  b.push(mx - mw / 2 + .1, G - .3, md / 2 - .16); blk(b, mw - .2, H1 + .55, { moss: .24, keep: (x, y) => !(x > 1.45 && x < 3.15 && y > .7 && y < 2.75) }); b.pop()
  b.push(mx - mw / 2 + .1, G - .3, -md / 2 - .06, -Math.PI / 2); b.push(-md + .15, 0, 0); b.pop(); b.pop()
  b.push(mx - mw / 2 + .12, G - .3, -md / 2, -Math.PI / 2); blk(b, md - .2, H1 + .55, { moss: .35 }); b.pop()
  b.push(mx + mw / 2, G - .3, -md / 2 - .05, Math.PI); blk(b, mw - .1, H1 + .55, { moss: .4, course: .5, len: .95 }); b.pop()
  // upper floor: jettied half timber
  const jy = F + H1
  b.use('wood', T, { moss: .1 }); b.box(mw + .3, .28, md + .3, mx, jy, -.1, 0, 0, 0, .05); for (let i = 0; i < 15; i++) { b.use('wood', T); b.box(.18, .2, .4, mx - mw / 2 + .3 + i * (mw - .6) / 14, jy - .16, md / 2 - .02, 0, 0, 0, .03) }
  b.push(mx - mw / 2, jy + .1, md / 2 - .1); tim(b, mw, H2 - .1, 7, { col: T }); b.pop()
  b.push(mx + mw / 2, jy + .1, -md / 2 - .1, Math.PI); tim(b, mw, H2 - .1, 7, { col: T }); b.pop()
  b.push(mx - mw / 2, jy + .1, -md / 2 - .1, -Math.PI / 2); tim(b, md, H2 - .1, 5, { col: T }); b.pop()
  b.push(mx + mw / 2, jy + .1, md / 2 - .1, Math.PI / 2); tim(b, md, H2 - .1, 5, { col: T }); b.pop()
  const ey = jy + H2
  const gableWall = (x: number, z: number, d: number, y: number, pitch: number, yaw: number, col = '#f2e8d2') => { b.push(x, y, z, yaw); b.use(V.kind, own ? col : V.up, { v: 0 }); b.prism([[-d / 2, -.05], [d / 2, -.05], [0, d / 2 * pitch]], .2); b.use('wood', T, { moss: .08 }); b.beam([-d * .3, d * .2 * pitch - .05, .04], [d * .3, d * .2 * pitch - .05, .04], .12, .18); b.beam([0, 0, .04], [0, d / 2 * pitch - .2, .04], .12, .18); b.beam([-d * .16, .05, .04], [-d * .02, d * .2 * pitch, .04], .1, .14); b.beam([d * .16, .05, .04], [d * .02, d * .2 * pitch, .04], .1, .14); b.pop() }
  gableWall(mx - mw / 2, -.1, md, ey, V.pitch, -Math.PI / 2); gableWall(mx + mw / 2, -.1, md, ey, V.pitch, Math.PI / 2)
  b.push(mx, 0, -.1); A.gable(p, mw, md, ey, V.pitch, V.roof, { over: V.over, side: V.over * .9, moss: V.moss, sag: .16, round: id === 'hollow' }); b.pop()
  // ---- front gabled wing over the door: x -1.9..1.9 (door at 0), z 3.4..5.4
  const ww = 4.1, wz = 5.3, wd = 4.6
  wallBox(0, wz - wd / 2 - .05, ww - .3, wd, G - .4, H1 + .5)
  b.push(-ww / 2, G - .3, wz); blk(b, ww, H1 + .55, { moss: .2, cols: own ? ['#c7b48c', '#cbbb95', '#b9a886', '#d2c29c'] : V.stone, keep: (x, y) => Math.abs(x - ww / 2) > .93 || y > 2.75 }); b.pop()
  b.push(ww / 2, G - .3, wz - .02, Math.PI / 2); blk(b, 2.1, H1 + .55, { moss: .25 }); b.pop(); b.push(-ww / 2, G - .3, wz - 2.1, -Math.PI / 2); blk(b, 2.1, H1 + .55, { moss: .25 }); b.pop()
  wallBox(0, wz - wd / 2 + .12, ww + .1, wd, jy, 2.35, '#f6eeda')
  b.use('wood', T, { moss: .1 }); b.box(ww + .4, .28, .3, 0, jy, wz + .1, 0, 0, 0, .05); for (const s of [-1, 1]) { const c = spline([[s * 1.85, jy - 1, wz + .02], [s * 1.87, jy - .4, wz + .16], [s * 1.88, jy - .1, wz + .42]], 8); b.use('wood', T); b.tube(c, .1, 6) }
  b.push(-ww / 2 - .05, jy + .1, wz + .14); tim(b, ww + .1, 2.2, 4, { col: T, cross: false }); b.pop(); for (const s of [1, -1]) { b.push(s > 0 ? ww / 2 + .05 : -ww / 2 - .05, jy + .1, s > 0 ? wz + .1 : wz - 2, s * Math.PI / 2); tim(b, 2.1, 2.2, 2, { col: T, cross: false }); b.pop() }
  const wy = jy + 2.35; gableWall(0, wz + .13, ww + .1, wy, V.wing, 0, '#f6eeda')
  b.push(0, 0, wz - wd / 2 + .15, Math.PI / 2); A.gable(p, wd + .2, ww + .1, wy, V.wing, V.roof, { over: V.over * .76, side: V.over * .76, moss: V.moss * .8, sag: .05, round: id === 'hollow' }); b.pop()
  // ---- round stair tower, west corner, with a witch's-hat roof
  const tx = -6.1, tz = 3.1, tr = 1.75, th = 7.5
  if (own) {
  b.use('plaster', '#e9dcc0', { v: 0 }); b.lathe([[tr - .1, G - .4], [tr - .16, G + th]], tx, 0, tz, 28)
  for (let y = 0, i = 0; y < th - .1; i++) { const c = .4 + (i % 3) * .03, n = 13; for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5 + (b.r() - .5) * .12) / n * 6.2832; if (Math.cos(a - .5) > .75 && i < 3) continue; const sk = y > 3.4 && b.r() < .42; if (sk) continue; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .28 }); b.push(tx, G - .2 + y + c / 2, tz, -a); b.box(.2, c - .025, 2 * Math.PI * tr / n * (.86 + b.r() * .16), tr - .02, 0, 0, 0, 0, 0, .04, .01); b.pop() } y += c }
  for (const [q, r] of [[th - .3, .16], [3.35, .1]]) { b.use('stone', '#c3b48f', { moss: .3 }); b.lathe([[tr - .1, G + q], [tr + r, G + q + .05], [tr + r, G + q + .18], [tr - .1, G + q + .24]], tx, 0, tz, 28) }
  A.cone(b, tx, G + th, tz, tr + .5, 4.3, V.roof)
  for (const [a, y, w] of [[.9, 1.35, 1], [1.5, 4.4, .95], [2.7, 4.4, .95], [-2.5, 1.6, .9], [.2, 5.9, .7]]) { b.push(tx + Math.cos(a) * (tr + .03), G + y, tz + Math.sin(a) * (tr + .03), Math.PI / 2 - a); win(p, 0, 0, w, 0, { round: true, frame: '#f0e8d6' }); b.pop() }
  } else corner(p, id, V, tx, tz, G, F, jy, ey, md / 2)
  // ---- conservatory, east side: x 3.6..7.2, z -2.6..3
  const cx = 5.45, cw = 3.7, cd = 5.2, cz = .1, ch = 2.5, wt = own ? '#e9efe4' : V.frame
  { b.push(cx - cw / 2, G - .3, cz + cd / 2); blk(b, cw, 1.05, { course: .34, moss: .3 }); b.pop(); b.push(cx + cw / 2, G - .3, cz + cd / 2, Math.PI / 2); blk(b, cd, 1.05, { course: .34, moss: .3 }); b.pop(); b.push(cx + cw / 2, G - .3, cz - cd / 2, Math.PI); blk(b, cw, 1.05, { course: .34, moss: .3 }); b.pop()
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
  b.use('plaster', '#e9dcc0', { v: 0 }); b.box(4.6, 2.5, 2, -2.6, G + 1, -4.6); b.push(-.3, G - .3, -5.55, Math.PI); blk(b, 4.6, 2.3, { moss: .45 }); b.pop(); for (const s of [0, 1]) { b.push(s ? -.32 : -4.92, G - .3, s ? -3.6 : -5.6, s ? Math.PI / 2 : -Math.PI / 2); blk(b, 2, 2.4, { moss: .4 }); b.pop() }
  b.shingles([-.1, G + 1.95, -5.95], [-5.1, G + 1.95, -5.95], [-5.1, G + 3.5, -3.5], [-.1, G + 3.5, -3.5], { cols: V.roof, moss: .5 }); b.push(-2.6, G + .7, -5.56, Math.PI); win(p, 1, 0, .9, 1, { shutter: V.door2 }); A.door(p, -1, -.7, .95, 2, V.door2, { glass: false }); b.pop()
  const top = A.chimney(p, -4.4, ey + 1.2, -1.4, 3.6, 1.05, .75, 3, V.stone).toArray() as any; if (first) smokes.push(top); A.chimney(p, 2.75, ey + (own ? 1.6 : 1), -1.6, 2.7, .8, .7, 2, V.stone)
  // ---- windows
  b.push(0, F, md / 2 + .02); if (own) win(p, -3.6, .75, 1.55, 1.75, { cols: 3, rows: 3, flowers: '#e8638c', frame: '#f0e8d6' }); win(p, 2.85, .85, 1.05, 1.6, { arch: true, frame: '#f0e8d6' }); b.pop()
  b.push(0, jy, md / 2 - .02); if (own) win(p, -3.7, .75, 1.35, 1.35, { cols: 3, shutter: V.door2, frame: '#f0e8d6', flowers: '#f3a24e' }); win(p, 2.95, .75, 1, 1.3, { frame: '#f0e8d6', shutter: V.door2 }); b.pop()
  b.push(0, jy, wz + .2); win(p, 0, .62, 1.75, 1.45, { cols: 4, rows: 3, frame: '#f0e8d6', flowers: '#e8638c' }); win(p, 0, 2.95, .82, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(mx + mw / 2 + .02, jy, 0, Math.PI / 2); win(p, -1.6, .75, 1, 1.3, { shutter: V.door2, frame: '#f0e8d6' }); win(p, 1.6, .75, 1, 1.3, { shutter: V.door2, frame: '#f0e8d6' }); win(p, 0, 3.45, 1, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(mx - mw / 2 - .08, 0, 0, -Math.PI / 2); win(p, .9, F + .8, 1.2, 1.5, { arch: true, frame: '#f0e8d6' }); win(p, .8, jy + .75, 1, 1.3, { shutter: V.door2, frame: '#f0e8d6', flowers: '#c88be0' }); win(p, .1, jy + 3.45, 1, 0, { round: true, frame: '#f0e8d6' }); b.pop()
  b.push(0, 0, -md / 2 - .12, Math.PI); win(p, -2, F + .8, 1.4, 1.5, { cols: 3 }); for (const x of [-2, 1.2, 4.4]) win(p, x, jy + .75, 1.05, 1.3, { shutter: V.door2 }); b.pop()
  // dormer on the back and front slopes
  if (id !== 'stillwater') for (const [x, z, yaw] of [[-3.7, 2.15, 0], [1, -2.35, Math.PI]] as const) { if (!own && !yaw) continue; b.push(x, ey + .75, z, yaw); b.use(V.kind, V.up); b.box(1.5, 1.3, 1.8, 0, .55, -.5); b.push(0, 0, .42); win(p, 0, .3, .85, .8, { frame: '#f0e8d6', stone: false }); b.pop(); b.push(0, 0, .4); b.use(V.kind, V.up, { v: 0 }); b.prism([[-.75, 1.18], [.75, 1.18], [0, 2]], .15); b.pop(); b.push(0, 0, -.6, Math.PI / 2); A.gable(p, 2, 1.5, 1.2, 1.1, V.roof, { over: .25, side: .25, moss: .3, sag: 0 }); b.pop(); b.pop() }
  // ---- porch: clear standing room round world (-8, 66.5)
  b.push(0, 0, wz); const pz = 2.3; A.door(p, 0, F, 1.45, 2.45, V.door)
  for (let i = 0; i < 17; i++) { b.use('wood', '#a08a6c', { moss: .1, v: .1 }); b.box(.21, .1, pz, -1.8 + i * .225, F - .05, pz / 2) } b.use('stone', '#a69b86', { moss: .4 }); b.box(3.8, .5, .3, 0, G + .02, pz - .1, 0, 0, 0, .05); b.box(.3, .5, pz, -1.85, G + .02, pz / 2); b.box(.3, .5, pz, 1.85, G + .02, pz / 2)
  b.box(2.3, .2, .5, 0, G + .06, pz + .3, 0, 0, 0, .05, .01)
  for (const s of [-1, 1]) { const c = spline([[s * 1.72, F, pz - .2], [s * 1.68, F + 1.2, pz - .22], [s * 1.74, F + 2.45, pz - .18]], 8); b.use('bark', '#7d6650', { moss: .25 }); b.tube(c, t => .13 - .03 * Math.sin(t * 3), 8); b.use('wood', T); b.tube(spline([[s * 1.72, F + 1.75, pz - .2], [s * 1.5, F + 2.25, pz - .18], [s * 1, F + 2.5, pz - .18]], 6), .07, 6); p.solid(s * 1.72, pz - .2, .16) }
  b.use('wood', T, { moss: .15 }); b.beam([-2.05, F + 2.5, pz - .18], [2.05, F + 2.5, pz - .18], .16, .2); b.push(0, 0, .95, Math.PI / 2); A.gable(p, 2.5, 3.6, F + 2.62, .72, V.roof, { over: .3, side: .22, moss: .45, sag: 0 }); b.pop(); b.push(0, F + 2.6, pz - .1); b.use('wood', '#6b503a'); b.prism([[-1.75, 0], [1.75, 0], [0, 1.25]], .08); b.use('metal', '#c99a4a', { rough: .3 }); b.push(0, .5, .05); b.tube(Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * 6.2832) * .24, Math.sin(i / 20 * 6.2832) * .24, 0] as P3), .025, 6, false); for (let i = 0; i < 5; i++) { b.push(0, 0, 0, 0, 0, i * 1.2566); b.blob(.055, .1, .025, 0, .1, 0, { d: 1, amp: 0 }); b.pop() } b.ball(.045, 0, 0, .02, 1, 1); b.pop(); b.pop()
  A.lantern(p, 0, F + 1.85, pz - .45, .95, { hang: true, power: 1.3 })
  for (const s of [-1, 1]) { b.push(s * 1.4, 0, .65); b.use('wood', '#7d6248'); b.pop() } A.pot(p, -1.35, F, 1.55, .42, '#5f8f95', '#f4efe0'); A.pot(p, 1.4, F, 1.7, .34, '#b5694a', '#e8638c')
  // boots and an umbrella, somebody lives here
  for (const x of [1.12, 1.32]) { b.use('plain', '#c8a33c', { rough: .35 }); b.lathe([[0, 0], [.085, 0], [.08, .3], [.06, .3], [.06, .1]], x, F, .3, 10); b.blob(.08, .06, .13, x, F + .05, .4, { amp: 0 }) } b.use('cloth', '#4e6f9c'); b.tube([[-1.55, F + .02, .25], [-1.6, F + .65, .12]], t => .02 + .06 * t, 7); b.use('wood', '#8a5b36'); b.tube(spline([[-1.6, F + .65, .12], [-1.61, F + .85, .09], [-1.55, F + .93, .1], [-1.5, F + .86, .11]], 8), .016, 5)
  b.pop()
  p.deck(0, wz + 1.15, 1.95, 1.2, F); p.deck(0, wz + pz + .3, 1.15, .28, G + .16)
  // ---- climbing roses, wisteria and ivy
  if (V.bloom) { b.push(-ww / 2, G, wz + .12); A.climb(p, -.1, 0, 1.15, 6.4, 34, (u, v) => (1 - u * .9) * (1 - v * .4) + .25, { cell: L.broad, lo: '#1d4a2e', hi: '#8cbb4e', size: .42 }); A.climb(p, -.1, .4, 1.2, 6.2, 13, (u, v) => (1 - u * .8) * .9, { cell: L.rose, lo: V.bloom[0], hi: V.bloom[1], size: .36, z: .12 }); A.climb(p, 0, 5, 4.1, 1, 34, (u, v) => .35 + .6 * Math.sin(u * 3.1) * (1 - v), { cell: L.broad, lo: '#1d4a2e', hi: '#8cbb4e', size: .42 }); A.climb(p, 0, 5, 4.1, .9, 12, u => .8 - u * .5, { cell: L.rose, lo: V.bloom[0], hi: V.bloom[1], size: .34, z: .12 }); b.pop() }
  if (own) { b.push(-3, G, md / 2 + .1); A.climb(p, -1.8, 2.4, 3, 1.2, 30, (u, v) => .9 - Math.abs(v - .5) * 1.4, { cell: L.broad, lo: '#24523a', hi: '#a0c85a', size: .4 }); A.climb(p, -1.8, 2, 3.2, 1.2, 20, (u, v) => .9 - Math.abs(v - .5), { cell: L.blossom, lo: '#8a6cc8', hi: '#d3b8f2', size: .5, z: .12 }); b.pop() }
  b.push(mx - mw / 2 - .1, G - .2, -md / 2, -Math.PI / 2); A.climb(p, 0, 0, 4, 6.5, 32, (u, v) => 1.15 - u * 1.1 - v * .55, { size: .45 }); b.pop(); b.push(mx + mw / 2, G - .2, -md / 2 - .12, Math.PI); A.climb(p, 5.5, 0, 4.4, 7, 28, (u, v) => u * 1.3 - v * .6, { size: .46 }); b.pop()
  if (own || id === 'hollow') for (let i = 0; i < 170; i++) { const y = p.r() * p.r() * 6.5, a = 2.6 + (p.r() - .5) * (2.6 - y * .25), c = p.r(); p.l.card(tx + Math.cos(a) * (tr + .14), G + y, tz + Math.sin(a) * (tr + .14), .45, Math.cos(a), .3, Math.sin(a), L.ivy, [.03 + c * .12, .1 + c * .22, .045 + c * .04], .05, false, .5) }
  // ---- garden edge: hydrangeas, bench, lamp, path stones, water butt
  const bush = (x: number, z: number, r: number, f: string) => { const y = p.h(x, z); A.clump(p, x, y + r * .55, z, r, r * .8, 46, r * .7, L.broad, '#1f5236', '#8fc054', .07, -.45); A.clump(p, x, y + r * .72, z, r * 1.02, r * .78, 20, r * .52, L.blossom, f, f, .07, -.05) }
  for (const [x, z, r, f] of [[-3, 5.1, .8, '#7f9be6'], [-4, 5.6, .62, '#a58ae0'], [2.95, 4.7, .75, '#e88bb4'], [3.8, 4.4, .62, '#f1d9e4'], [-8.4, 2.2, .75, '#8fa4ea'], [7.9, 2.6, .7, '#f3e9ef'], [7.9, -1.8, .8, '#e88bb4'], [-7.4, -3, .9, '#7f9be6'], [3.3, -4.6, .8, '#b79be6']] as const) bush(x, z, r, V.bush ? V.bush[Math.floor(p.r() * 3)] : f)
  b.push(-3.4, G, 6.9, .25); bench(p, '#6d8f86'); b.pop(); p.seat(-3.4, G + .48, 6.95, .25, 'Sit in the sun')
  A.barrel(b, 4.1, G, 3.9, 1.05); b.use('metal', '#4c5a5e'); b.tube(spline([[3.75, ey - .6, 3.62], [3.75, jy - .2, 3.6], [3.95, G + 1.7, 3.75], [4.1, G + 1.15, 3.9]], 14), .05, 7)
  A.lampPost(p, 2.9, G, 9.6, 2.8, Math.PI); A.lampPost(p, -3.6, G, 10.6, 2.8, 0)
  A.flags(p, -2.4, 7.8, 2.6, 13.6, .62, (x, z) => Math.abs(x - Math.sin((z - 8) * .55) * .35) < 1.05 + (z > 12 ? .5 : 0) && z > 8, { moss: (x, z) => .12 + Math.abs(x) * .18, up: .04 })
  A.fence(p, [[2.2, 12.2], [4.6, 11.6], [7.2, 10.2], [9.4, 8], [10.8, 5], [11.4, 2], [11.3, -1.5]], { picket: true, col: '#ddd6c4', h: .85 }); 
  A.dryWall(p, [[11, -3], [10, -6.4], [7, -8.6], [3, -9.6], [-2, -9.8], [-6.5, -9]], .8, { broken: .3 })
  for (const [x, z, r] of [[0, 0, 8.4]] as const) A.skirt(p, x, z, r, 90, { flowers: V.skirt, fern: id === 'fernery' ? .7 : undefined, size: .75, keep: (X, Z) => Math.abs(X) > 2.6 || Z < 0 })
  // washing line, because a house needs one
  { const y = p.h(8, -5); for (const [x, z] of [[4.8, -7], [10, -4]]) { b.use('wood', '#8d7a62', { moss: .2 }); b.box(.1, 2.3, .1, x, y + 1, z, .4, 0, .04); b.box(.8, .08, .08, x, y + 2, z, .4 + 1.57); p.solid(x, z, .15) } const q: P3[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; q.push([4.8 + 5.2 * t, y + 2 - .25 * 4 * t * (1 - t), -7 + 3 * t]) } b.use('cloth', '#efe9da'); b.tube(q, .012, 4, false); b.note('line', 7.4, y + 1, -5.3); const an = Math.atan2(-3, 5.2); [['#f2ede0', .9, 1.05, .14], ['#8fb7c9', .55, .7, .34], ['#e9b7a0', .55, .75, .5], ['#f2ede0', .9, .95, .7], ['#c9b45e', .3, .4, .87]].forEach(([c, w, h, t]) => { const T0 = t as number, d = p.d; d.push(4.8 + 5.2 * T0, y + 2 - .25 * 4 * T0 * (1 - T0), -7 + 3 * T0, an); d.use('cloth', c as string, { moss: -.02, v: .03 }); const n = 5, k = d.pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { if (i) d.use('cloth', c as string, { moss: -.05 - i * .07, v: 0 }); else d.use('cloth', c as string, { moss: -.001, v: 0 }); d.vert(((j / 4) - .5) * (w as number), -i / n * (h as number), Math.sin(j * 1.9 + i * .4) * .04, 0, .1, 1, j / 4 * (w as number), i / n * (h as number)) } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const e = k + i * 5 + j; d.idx.push(e, e + 5, e + 1, e + 1, e + 5, e + 6) } d.pop() }) }
  // ---- solids
  p.wall(mx, -.1, mw / 2 + .1, md / 2 + .05); p.wall(0, 4.2, ww / 2 + .1, 1.15); if (own) p.solid(tx, tz, tr + .1); p.wall(-2.6, -4.6, 2.4, 1.05)
  p.lamp(0, F + 1.3, wz + 1.2, '#ffb060', .1, .9)
  p.finish(); return p
}
/** What stands in the west corner, where Bramble House has its tower, and the big garden window beside it. */
function corner(p: Place, id: StyleId, V: Dress, tx: number, tz: number, G: number, F: number, jy: number, ey: number, front: number) {
  const b = p.b, r = p.r
  if (id === 'fernery') { // a two-storey gable of glass, and birches leaning in to listen
    const x0 = -5.75, x1 = -2.35, z = front + 1.15, xm = (x0 + x1) / 2, w = x1 - x0, y0 = G + .35, y1 = ey - .75, rise = w / 2 * 1.5, W = (a: P3, c: P3, t = .07) => { b.use('wood', V.frame, { v: .04 }); b.beam(a, c, t, t * 1.3, .015) }
    b.push(x0 - .08, G - .3, z + .1); A.blocks(b, w + .16, .66, { cols: V.stone, moss: .4 }); b.pop(); for (const x of [x0, x1]) { b.use('stone', V.stone[0], { moss: .3 }); b.box(.2, .66, 1.2, x, G, front + .5) }
    const s = b.r() * 9, pane = (q: P3[], nx: number, nz: number) => { b.use('window', '#ffffff', { v: 0 }); const k = b.pos.length / 3; for (const c of q) b.vert(...c, nx, 0, nz, s, 0); for (let i = 1; i < q.length - 1; i++) b.idx.push(k, k + i, k + i + 1) }
    pane([[x0, y0, z], [x1, y0, z], [x1, y1, z], [xm, y1 + rise, z], [x0, y1, z]], 0, 1); pane([[x1, y0, z], [x1, y0, front], [x1, y1, front], [x1, y1, z]], 1, 0); pane([[x0, y0, front], [x0, y0, z], [x0, y1, z], [x0, y1, front]], -1, 0)
    for (let i = 0; i <= 6; i++) { const x = x0 + w * i / 6; W([x, y0, z + .03], [x, y1 + rise * (1 - Math.abs(i / 3 - 1)), z + .03], i % 6 ? i === 3 ? .1 : .055 : .15) } for (let i = 0; i <= 6; i++) W([x0, y0 + (y1 - y0) * i / 6, z + .03], [x1, y0 + (y1 - y0) * i / 6, z + .03], i % 3 ? .05 : .12)
    for (const x of [x0, x1]) { for (let i = 0; i <= 6; i++) W([x, y0 + (y1 - y0) * i / 6, z], [x, y0 + (y1 - y0) * i / 6, front], i % 3 ? .05 : .11); W([x, y0, z - .55], [x, y1, z - .55], .055) } W([x0 + w / 5, y1 + rise * .4, z + .03], [x1 - w / 5, y1 + rise * .4, z + .03], .05)
    b.push(xm, 0, front - .35, Math.PI / 2); A.gable(p, 3.1, w + .1, y1, 1.5, V.roof, { over: .4, side: .2, moss: V.moss, sag: .03, barge: V.T }); b.pop(); p.wall(xm, front + .5, w / 2 + .1, .75)
    for (const [x, z2, h, lx] of [[tx - 1.5, tz + .7, 10.5, 1.3], [tx - 2.2, tz - 1.6, 9, .5], [tx - .9, tz + 2.4, 8.2, .9]] as const) { const y = p.h(x, z2), c = spline([[x, y - .4, z2], [x + lx * .2, y + h * .35, z2 + .1], [x + lx * .7, y + h * .7, z2 - .1], [x + lx, y + h, z2]], 18); b.use('plain', '#e6e2d6', { moss: .06, rough: .8 }); b.tube(c, t => .21 * (1 - t * .8) + .1 * Math.exp(-t * 18), 12)
      for (let i = 0; i < 34; i++) { const q = c[1 + Math.floor(r() * 14)], a = r() * 6.28, R = .2 * (1 - Math.max(0, (q[1] - y) / h) * .8); b.use('plain', '#3a3633', { v: .1 }); b.blob(.07 + r() * .06, .02, .03, q[0] + Math.sin(a) * R, q[1] + r() * .3, q[2] + Math.cos(a) * R, { d: 2, amp: .1, ry: a }) }
      for (let i = 5; i < 18; i++) for (let k = 0; k < 2; k++) { const q = c[i], a = r() * 6.28, l = 1.7 - i * .06, e: P3 = [q[0] + Math.sin(a) * l, q[1] + .5, q[2] + Math.cos(a) * l]; b.use('plain', '#8a8076'); b.beam(q, e, .035, .035); p.l.clump(e[0], e[1] - .1, e[2], .75, .6, .75, 34, .42, L.broad, '#5f8f3a', '#cfdc6a', .22, -.4) } p.solid(x, z2, .3) }
  } else if (id === 'stillwater') { // one long pane, a stone basin and a red maple
    b.push(0, 0, front + .16); const w = 3.1, x = -4; b.use('wood', V.T, { v: .06 }); b.box(w + .5, 5.3, .26, x, F + 2.55, -.12, 0, 0, 0, .04); A.win(p, x, F + .12, w, 4.85, { cols: 3, rows: 4, frame: V.frame, stone: false }); b.pop()
    b.push(x, G, front); for (let i = 0; i < 7; i++) { b.use('wood', '#8d8478', { v: .1, moss: .08 }); b.box(3.9, .08, .2, 0, .3, .28 + i * .215, 0, 0, 0, .015) } b.use('wood', V.T); b.box(3.9, .28, .1, 0, .12, 1.7); b.pop(); p.deck(x, front + .9, 1.95, .8, G + .34)
    const g = p.h(tx - 1.4, tz + 2.6), X = tx - 1.4, Z = tz + 2.6; b.use('stone', '#7f8685', { moss: .25 }); b.lathe([[0, -.2], [.95, -.2], [1.08, .1], [1.12, .5], [1, .56], [.92, .5], [.9, .34], [0, .3]], X, g, Z, 26, .07); p.w.fl = [.3, 0]; p.w.use('plain', '#8fc4c4', { v: 0 }); p.w.lathe([[.93, .44], [0, .445]], X, g, Z, 24); b.use('wood', '#8f9a58', { v: .05 }); b.beam([X - 1.5, g + 1.05, Z - .5], [X - .15, g + .8, Z], .08, .08); b.beam([X - 1.4, g - .1, Z - .47], [X - 1.4, g + 1.2, Z - .47], .09, .09); p.solid(X, Z, 1.1)
    for (let i = 0; i < 6; i++) A.rock(p, X + Math.sin(i * 1.3) * (1.7 + r()), Z + Math.cos(i * 1.3) * (1.7 + r()), .3 + r() * .35, { cols: A.GREYSTONE, moss: .5, solid: false })
    const mx = tx - 1.3, mz = tz - .6, y = p.h(mx, mz), t = spline([[mx, y - .3, mz], [mx - .3, y + 1.4, mz + .3], [mx + .2, y + 2.8, mz], [mx - .1, y + 4.2, mz + .2]], 14); b.use('bark', '#6a5246', { moss: .2 }); b.tube(t, q => .24 - .15 * q + .14 * Math.exp(-q * 14), 12)
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = t[6 + i % 8], l = 1 + r() * 1.3, e: P3 = [q[0] + Math.sin(a) * l, q[1] + .25 + r() * .5, q[2] + Math.cos(a) * l]; b.use('bark', '#6a5246'); b.tube(spline([q, [(q[0] + e[0]) / 2, q[1] + .4, (q[2] + e[2]) / 2], e], 6), k => .07 - .04 * k, 6); p.l.clump(e[0], e[1] + .1, e[2], 1.05, .42, 1.05, 60, .42, L.broad, '#8f2a24', '#ee7a3c', .16, -.35) } p.solid(mx, mz, .3)
  } else { // the oak the house is built round, and a moon window as tall as a door
    const y = p.h(tx, tz), t = spline([[tx, y - .6, tz], [tx + .15, y + 2.6, tz - .1], [tx - .1, y + 5.4, tz - .35], [tx + .35, y + 8.2, tz - .6]], 24); b.use('bark', '#6b5340', { moss: .35 }); b.tube(t, (q, a) => (1.32 - .5 * q + .75 * Math.exp(-q * 13) * (1 + .4 * Math.sin(a * 5 + 1))) * (1 + .07 * Math.sin(a * 9 + q * 7)), 34)
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + .4, q = t[15 + i], l = 2.3 + r() * 1.7, e: P3 = [q[0] + Math.sin(a) * l, q[1] + 1.3 + r() * 1.5, q[2] + Math.cos(a) * l]; b.use('bark', '#6b5340', { moss: .3 }); b.tube(spline([q, [q[0] + Math.sin(a) * l * .5, q[1] + .5, q[2] + Math.cos(a) * l * .5], e], 9), k => .42 - .3 * k, 10); for (let k = 0; k < 3; k++) p.l.clump(e[0] + (r() - .5) * 2.2, e[1] + (r() - .2) * 1.2, e[2] + (r() - .5) * 2.2, 1.7, 1.15, 1.7, 105, .72, L.broad, '#2a5a30', '#9cc24c', .14, -.45) }
    p.solid(tx, tz, 1.5); b.push(0, 0, front + .12); b.use('plaster', V.up, { v: 0 }); A.win(p, -3.55, F + 1.15, 2.75, 0, { round: true, frame: V.frame }); b.pop(); for (const [a, h, w] of [[.35, 3.2, .62], [-.25, 5.2, .5]]) { const q = t[Math.round((h + .6) / 8.8 * 24)]; b.push(q[0] + Math.sin(a) * 1.12, y + h, q[2] + Math.cos(a) * 1.12, a); A.win(p, 0, 0, w, 0, { round: true, frame: V.frame }); b.pop() }
    // the roof has gone to meadow
    for (let i = 0; i < 520; i++) { const f = r() < .5 ? 1 : -1, k = r(), d = k * 3.4, x = -6 + r() * 9.4, yy = ey + (3.5 - d) * V.pitch + .06; p.l.card(x, yy, -.1 + f * d, .3 + r() * .35, 0, 1, f * .4, r() < .1 ? L.fern : L.grass, [.1 + r() * .16, .28 + r() * .18, .07], .16, true) }
  }
}
export function bench(p: Place, col = '#7d8f6f', w = 1.7) {
  const b = p.b; for (const s of [-1, 1]) { b.use('wood', col, { moss: .1 }); b.box(.1, .5, .1, s * (w / 2 - .12), .22, .2); b.beam([s * (w / 2 - .12), 0, -.2], [s * (w / 2 - .12), 1, -.32], .1, .1); b.beam([s * (w / 2 - .12), .66, -.26], [s * (w / 2 - .12), .66, .24], .09, .06) }
  for (let i = 0; i < 4; i++) { b.use('wood', col, { moss: .12, v: .1 }); b.box(w, .045, .115, 0, .46, -.17 + i * .13) } for (let i = 0; i < 3; i++) { b.use('wood', col, { moss: .1, v: .1 }); b.box(w, .115, .04, 0, .62 + i * .15, -.255 - i * .02, 0, -.12) }
  p.wall(0, -.12, w / 2, .24)
}
