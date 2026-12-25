import type { Ctx } from '../../core/types.ts'
import { type P3, Place, sag, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L } from '../material.ts'
import { smokes } from '../fx.ts'
import { bench } from './home.ts'

/** Mosswick. The square is round, paved, r ~ 9 m, centred a little north of the POI. Player's stall stands at (92,96) facing +z: local (0,-8). */
export function village(ctx: Ctx) {
  const p = new Place(ctx, 'village', 92, 104, 202, 420), b = p.b, G = 5
  // ---- paving: worn flags with moss in the joints, denser near the well
  A.flags(p, -11.5, -11.5, 11.5, 11.5, .66, (x, z) => { const r = Math.hypot(x, z); return r < 9.6 + Math.sin(Math.atan2(z, x) * 7) * .5 && Math.hypot(x - .4, z - 5) > 1.2 && Math.hypot(x + 4.4, z - 2.2) > .75 }, { moss: (x, z) => .02 + Math.max(0, Math.hypot(x, z) - 6) * .09 })
  // ---- the well
  { b.push(.4, G, 5); for (let q = 0; q < 4; q++) for (let k = 0; k < 11; k++) { const a = (k + q % 2 * .5) / 11 * 6.2832; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .3 + (q === 0 ? .2 : 0) }); b.push(0, .12 + q * .24, 0, -a); b.box(.3, .225, .56, .92 + (q === 3 ? .04 : 0), 0, 0, 0, 0, 0, .04, .014); b.pop() }
    const w = p.w; w.push(.4, G + .62, 5); w.use('plain', '#1f5a60'); const c = w.vert(0, 0, 0, 0, 1, 0, 0, 0); for (let i = 0; i <= 16; i++) { w.vert(Math.cos(i / 16 * 6.2832) * .8, 0, -Math.sin(i / 16 * 6.2832) * .8, 0, 1, 0, 0, 0); if (i) w.idx.push(c, c + i, c + i + 1) } w.pop()
    for (const s of [-1, 1]) { b.use('wood', '#6b503a', { moss: .2 }); b.box(.16, 2.3, .16, s * 1.02, 1.3, 0, 0, 0, s * -.04); b.beam([s * .98, 1.7, 0], [s * .55, 2.25, 0], .09, .1) } b.use('wood', '#7d6048'); b.tube([[-1.2, 1.75, 0], [1.25, 1.75, 0]], .07, 8); b.use('cloth', '#cbb78c'); for (let i = 0; i < 6; i++) b.tube(ring(.095, .08 * i - .2, 1.75), .022, 5, false); b.tube([[0, 1.7, .09], [0, 1.15, .09]], .018, 5)
    b.use('metal', '#4a4d52'); b.tube([[1.25, 1.75, 0], [1.38, 1.75, 0], [1.38, 1.5, 0], [1.52, 1.5, 0]], .025, 6); b.use('wood', '#9a7450'); b.lathe([[0, .82], [.13, .82], [.17, 1.12], [.15, 1.12], [.12, .86]], 0, 0, .09, 12); b.use('metal', '#4a4d52'); b.tube([[-.16, 1.1, .09], [-.1, 1.26, .09], [0, 1.31, .09], [.1, 1.26, .09], [.16, 1.1, .09]], .012, 4)
    A.gable(p, 2.3, 1.9, 2.4, .85, A.GREENTILE, { over: .2, side: .15, moss: .4, sag: .04 }); A.lantern(p, 0, 1.95, .7, .7, { hang: true }); b.pop(); p.solid(.4, 5, 1.25)
    p.use(.4, G + .7, 5, 2.2, 'Look down the well', () => { ctx.audio.play('splash', { at: p.world(.4, G, 5), volume: .4 }); ctx.ui.toast(['A long way down, somebody has drawn a small face looking up.', 'You drop a pebble. The well considers it, then answers.', 'Wishes: 1 petal. Refunds: none.'][Math.floor(ctx.time) % 3], { kind: 'info' }) }) }
  function ring(r: number, x: number, y: number): P3[] { return Array.from({ length: 9 }, (_, i) => [x, y + Math.sin(i / 8 * 6.2832) * r, Math.cos(i / 8 * 6.2832) * r] as P3) }

  // ---- six neighbours. Each builder works in a frame whose +z looks at the square.
  const at = (x: number, z: number, yaw: number, f: () => void) => { b.push(x, G, z, yaw); f(); b.pop() }
  const shell = (w: number, d: number, h: number, col: string, stone = 1.1, cols: readonly string[] = A.STONE, door = 0, dw = 1.3) => {
    b.use('plaster', col, { v: 0 }); b.box(w - .12, h + .4, d - .12, 0, h / 2 - .2, 0, 0, 0, 0, .05)
    const hole = (x: number) => Math.abs(x - w / 2 - door) > dw * .5 + .1
    b.push(-w / 2, -.35, d / 2); A.blocks(b, w, stone + .35, { cols, moss: .3, keep: hole }); b.pop(); b.push(w / 2, -.35, d / 2 - .02, Math.PI / 2); A.blocks(b, d, stone + .35, { cols, moss: .32 }); b.pop(); b.push(-w / 2, -.35, -d / 2, -Math.PI / 2); A.blocks(b, d, stone + .35, { cols, moss: .36 }); b.pop(); b.push(w / 2, -.35, -d / 2 - .02, Math.PI); A.blocks(b, w, stone + .35, { cols, moss: .4 }); b.pop()
    p.wall(0, 0, w / 2 + .05, d / 2 + .05)
  }
  const gab = (d: number, y: number, pitch: number, col: string, z = 0) => { b.push(0, y, z); b.use('plaster', col, { v: 0 }); b.prism([[-d / 2, -.02], [d / 2, -.02], [0, d / 2 * pitch]], .2); b.pop() }

  // 1. Teapot House: round, limewashed, a domed roof with a lid knob and a spout for a chimney
  at(-10.5, -6.5, 1.03, () => {
    b.use('plaster', '#f3dfc0', { v: 0 }); b.lathe([[2.7, -.4], [2.95, 1.2], [2.85, 2.5], [2.5, 3.3]], 0, 0, 0, 36)
    for (let q = 0; q < 3; q++) for (let k = 0; k < 24; k++) { const a = (k + q % 2 * .5) / 24 * 6.2832; if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < .3) continue; b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .35 }); b.push(0, q * .34 - .02, 0, -a); b.box(.24, .32, .72, 2.86 + q * .03, 0, 0, 0, 0, 0, .04, .012); b.pop() }
    A.cone(b, 0, 3.15, 0, 3.35, 3.1, A.ROSETILE, 'knob')
    b.push(0, 0, 2.83); A.door(p, 0, 0, 1.25, 2.05, '#3f7f86'); b.pop(); for (const a of [.85, -.85]) { b.push(Math.sin(a) * 2.88, 1.05, Math.cos(a) * 2.88, a); A.win(p, 0, 0, .95, 0, { round: true }); A.flowerBox(p, 0, -.2, .28, 1, '#f0a04a'); b.pop() } for (const a of [2.2, -2.2, 3.1]) { b.push(Math.sin(a) * 2.85, 1.2, Math.cos(a) * 2.85, a); A.win(p, 0, 0, .85, 0, { round: true }); b.pop() }
    b.use('plain', '#b5694a', { moss: .15 }); b.tube(spline([[2.2, 3.4, -.9], [3, 3.7, -1.2], [3.35, 4.4, -1.35], [3.7, 5, -1.5]], 12), t => .32 - .1 * t, 12); const e = p.world(3.75, 5.1, -1.5); smokes.push([e.x, e.y, e.z, .8]); p.solid(0, 0, 2.95)
    A.pot(p, 1.35, 0, 3.15, .45, '#5f8f95', '#e8638c'); A.lantern(p, -1.15, 1.75, 3, .7, { hang: true }); A.climb(p, 0, 0, 0, 0, 0, () => 0)
  })
  // 2. The Bakery: tall and narrow with a stepped gable, big oven chimney
  at(-3.3, -12.6, .28, () => {
    shell(4.6, 4.6, 5.2, '#e8b98a', .8, A.STONE, -.9); b.push(0, 0, 2.32)
    A.door(p, -.9, 0, 1.15, 2.05, '#7a4a32'); A.win(p, 1, .75, 1.6, 1.3, { cols: 3, frame: '#f4ead6' }); A.win(p, -1, 3.1, .95, 1.4, { arch: true, shutter: '#8a3f3a' }); A.win(p, 1, 3.1, .95, 1.4, { arch: true, shutter: '#8a3f3a', flowers: '#f4efe0' }); b.pop()
    for (const s of [1, -1]) { b.push(0, 5.2, s * 2.32 - (s < 0 ? 0 : 0), s > 0 ? 0 : Math.PI); for (let i = 0; i < 5; i++) { const w = 4.7 - i * .92; b.push(-w / 2, i * .62, .06); A.blocks(b, w, .64, { cols: ['#e0ab7c', '#d59f70', '#e8b98a', '#cf9a72'], course: .31, len: .62, depth: .3, moss: .2 }); b.pop(); for (const e of [-1, 1]) { b.use('stone', '#cbbb95', { moss: .45 }); b.box(.56, .1, .42, e * (w / 2 - .22), i * .62 + .69, -.08, 0, 0, 0, .03) } } A.win(p, 0, .75, .8, 0, { round: true }); b.pop() }
    b.push(0, 0, 0, Math.PI / 2); A.gable(p, 4.2, 4.6, 5.15, 1.16, A.OCHRETILE, { over: .3, side: -.02, moss: .25 }); b.pop(); const c = A.chimney(p, 1.7, 4.4, -1.4, 4.6, 1, .8, 3); smokes.push([c.x, c.y, c.z])
    awning(1, 2.35, 2.45, 2, '#c9574a'); A.crate(b, 2.5, 0, 3, .55, .2, '#d9a55a'); for (let i = 0; i < 5; i++) { b.use('plain', '#c98a48', { rough: .6 }); b.push(1.8, .05, 3 + (i - 2) * .02, 0); b.tube([[-.05 + i * .06, .1, 0], [-.1 + i * .08, .85, .04]], t => .05 * Math.sin(.3 + t * 2.6), 6); b.pop() } A.sign(p, -2.1, 3, 2.35, 'loaf')
  })
  function awning(x: number, y: number, z: number, w: number, col: string) { const d = p.d, n = Math.round(w / .25); for (let i = 0; i < n; i++) { const x0 = x - w / 2 + i * w / n, x1 = x0 + w / n; const e = b.m; d.m.copy(e); d.push(0, 0, 0); d.use('cloth', i % 2 ? '#f0e6d0' : col, { v: .04, moss: -.004 }); d.quad([x0, y - .48, z + 1.05], [x1, y - .48, z + 1.05], [x1, y, z], [x0, y, z]); d.quad([x0, y - .68, z + 1.06], [x1, y - .68, z + 1.06], [x1, y - .48, z + 1.05], [x0, y - .48, z + 1.05]); d.pop() } d.m.identity(); b.use('metal', '#34363c'); for (const s of [-1, 1]) b.beam([x + s * w / 2, y - .5, z + 1.03], [x + s * w / 2, y - .75, z], .025, .025) }
  // 3. The Post Office: green tiled gambrel, clock gable, a red pillar box
  at(9.8, -9.6, -.72, () => {
    shell(6, 4.8, 2.7, '#cfdcd0', 1); b.push(0, 0, 2.42); A.door(p, 0, 0, 1.3, 2.15, '#c2473c'); for (const s of [-1, 1]) A.win(p, s * 1.95, .75, 1.25, 1.45, { cols: 3, shutter: '#3f6f74', flowers: s > 0 ? '#e8638c' : '#f3c04e' }); b.pop()
    b.push(3, .3, 0, Math.PI / 2); A.win(p, 0, .5, 1.1, 1.4, { arch: true }); b.pop(); b.push(-3, .3, 0, -Math.PI / 2); A.win(p, 0, .5, 1.1, 1.4, { arch: true }); b.pop()
    for (const s of [1, -1]) { b.push(s * 2.98, 0, 0, s * Math.PI / 2); gab(4.8, 2.7, 1.15, '#cfdcd0'); A.win(p, 0, 3.1, .8, 0, { round: true }); b.pop() } A.gable(p, 6, 4.8, 2.7, 1.15, A.GREENTILE, { over: .5, side: .4, moss: .25, round: true })
    b.push(0, 2.6, 1.2); b.use('plaster', '#e4ecdf', { v: 0 }); b.box(2.3, 1.7, 1.6, 0, .8, .4); b.push(0, 0, 1.21); b.use('plaster', '#e4ecdf', { v: 0 }); b.prism([[-1.15, 1.6], [1.15, 1.6], [0, 3]], .2); b.push(0, 1.35, .06); clock(.58); b.pop(); b.pop(); b.push(0, 0, 0, Math.PI / 2); A.gable(p, 2.6, 2.3, 1.62, 1.22, A.GREENTILE, { over: .28, side: .25, moss: .2, sag: 0, round: true }); b.pop(); b.pop()
    b.push(1.35, 0, 3.1); b.use('metal', '#b8322f', { rough: .35, v: 0 }); b.lathe([[.27, 0], [.27, .12], [.23, .16], [.23, 1.05], [.29, 1.1], [.29, 1.16], [.2, 1.25], [0, 1.3]], 0, 0, 0, 20); b.use('plain', '#1c1a1a'); b.box(.24, .04, .04, 0, .92, .215); b.use('plain', '#efe6d2'); b.box(.15, .2, .02, 0, .68, .228); b.pop(); p.solid(1.35, 3.1, .3); const c = A.chimney(p, -2.1, 3.6, -1, 2.6, .8, .6, 2, A.GREYSTONE); smokes.push([c.x, c.y, c.z, .8]); A.sign(p, 2.7, 2.35, 2.45, 'letter')
  })
  function clock(r: number) { b.use('plain', '#f6efdc', { rough: .5 }); b.push(0, 0, 0, 0, Math.PI / 2); b.lathe([[0, 0], [r, 0], [r, .03], [0, .035]], 0, 0, 0, 28); b.use('metal', '#b98b45', { rough: .3 }); b.lathe([[r, -.02], [r + .09, 0], [r + .07, .07], [r - .01, .07]], 0, 0, 0, 28); b.pop(); b.use('metal', '#2f3338'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; b.box(.03, i % 3 ? .08 : .14, .02, Math.sin(a) * r * .82, Math.cos(a) * r * .82, .05, 0, 0, -a) } b.beam([0, 0, .06], [r * .42, r * .3, .06], .03, .05); b.beam([0, 0, .075], [-.1, r * .72, .075], .02, .035); b.ball(.05, 0, 0, .07, 1, 1) }
  // 4. The Lantern Inn: the big one, L-shaped, half-timbered, plum tiles, balcony
  at(13.8, -2.2, -1.5, () => {
    shell(7.4, 5.2, 2.75, '#f0dfc2', 2.75, A.STONE, -1.4, 1.5); b.use('plaster', '#f6e9cf', { v: 0 }); b.box(7.5, 2.4, 5.3, 0, 3.95, 0); b.use('wood', '#4f3d33'); b.box(7.8, .26, 5.6, 0, 2.8, 0, 0, 0, 0, .05)
    for (const [x, z, yaw, w, n] of [[-3.75, 2.66, 0, 7.5, 6], [3.75, -2.66, Math.PI, 7.5, 6], [3.76, 2.65, Math.PI / 2, 5.3, 4], [-3.76, -2.65, -Math.PI / 2, 5.3, 4]] as const) { b.push(x, 2.9, z, yaw); A.timber(b, w, 2.3, n, { col: '#4f3d33' }); b.pop() }
    b.push(0, 0, 2.62); A.door(p, -1.4, 0, 1.45, 2.3, '#3f5f4c'); A.win(p, 1.4, .8, 2.1, 1.45, { cols: 5, rows: 3, frame: '#e6d5b0' }); A.win(p, -3, .9, .7, 1.2, { arch: true }); b.pop(); b.push(0, 2.9, 2.68); for (const x of [-2.5, -.05, 2.45]) A.win(p, x, .7, .95, 1.25, { cols: 2, frame: '#e6d5b0', shutter: x ? '#7a3f55' : undefined, flowers: x ? '#f0a04a' : undefined }); b.pop()
    for (const s of [1, -1]) { b.push(s * 3.76, 0, 0, s * Math.PI / 2); gab(5.3, 5.15, 1.2, '#f6e9cf'); b.push(0, 5.15, .02); b.use('wood', '#4f3d33'); b.beam([-1.6, 1.2, .03], [1.6, 1.2, .03], .12, .18); b.beam([0, 0, .03], [0, 3, .03], .12, .18); b.pop(); A.win(p, -1.2, 3.6, .9, 1.2, {}); A.win(p, 1.2, 3.6, .9, 1.2, {}); A.win(p, 1, .9, .9, 1.3, { arch: true }); b.pop() } A.gable(p, 7.5, 5.3, 5.15, 1.2, A.PLUMTILE, { over: .6, side: .5, moss: .28, sag: .2 })
    for (const x of [-1.7, 1.7]) { b.push(x, 5.9, 1.85); b.use('plaster', '#f6e9cf'); b.box(1.25, 1.1, 1.5, 0, .35, -.4); b.push(0, 0, .37); A.win(p, 0, .1, .75, .72, { stone: false }); b.pop(); b.push(0, 0, .35); b.use('plaster', '#f6e9cf', { v: 0 }); b.prism([[-.62, .88], [.62, .88], [0, 1.6]], .15); b.pop(); b.push(0, 0, -.5, Math.PI / 2); A.gable(p, 1.7, 1.25, .9, 1.15, A.PLUMTILE, { over: .2, side: .2, sag: 0 }); b.pop(); b.pop() }
    const c = A.chimney(p, 2.9, 6.6, -.9, 3.2, 1.1, .8, 3); smokes.push([c.x, c.y, c.z]); const c2 = A.chimney(p, -3, 6.8, .4, 2.3, .8, .7, 2); smokes.push([c2.x, c2.y, c2.z, .8])
    A.sign(p, -3.35, 2.6, 2.7, 'lantern'); A.lantern(p, -.35, 1.95, 3, .8, { hang: true }); A.lantern(p, 3.1, 1.95, 3, .8, { hang: true })
    for (const [x, z] of [[.6, 4.4], [2.9, 4.6]] as const) { table(x, z); p.solid(x, z, .55) } A.barrel(b, -2.75, 0, 3.15, .95); A.barrel(b, 3.4, 0, 3.2, .9); A.barrel(b, 3.95, 0, 2.7, .8)
    b.push(-3.8, 0, 2.7); A.climb(p, 0, 0, 2, 5, 28, (u, v) => (1 - u) * 1.1 - v * .3); b.pop()
  })
  function table(x: number, z: number) { b.push(x, 0, z, b.r() * 3); b.use('wood', '#a5825c', { moss: .04 }); b.lathe([[0, .62], [.55, .62], [.58, .66], [.55, .7], [0, .705]], 0, 0, 0, 18); b.lathe([[.22, 0], [.07, .1], [.06, .6], [.16, .62]], 0, 0, 0, 10); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.use('wood', '#8d6b4a'); b.lathe([[0, .36], [.21, .36], [.21, .41], [0, .415]], Math.cos(a) * .95, 0, Math.sin(a) * .95, 12); for (let k = 0; k < 3; k++) { const q = k * 2.1; b.beam([Math.cos(a) * .95 + Math.cos(q) * .19, 0, Math.sin(a) * .95 + Math.sin(q) * .19], [Math.cos(a) * .95 + Math.cos(q) * .12, .37, Math.sin(a) * .95 + Math.sin(q) * .12], .04, .04) } } b.use('plain', '#d8e0d4', { rough: .25 }); b.lathe([[.05, .705], [.07, .8], [.06, .8], [.04, .72]], .15, 0, .1, 10); b.use('plain', '#6f9aa8', { rough: .25 }); b.lathe([[.05, .705], [.11, .76], [.1, .86], [.05, .9], [0, .92]], -.14, 0, -.05, 12); b.use('glow', '#ffb04a', { em: -1.5 }); b.ball(.045, .05, .78, -.2, 1.5, 1); b.pop() }
  // 5. The Seamstress: slim, blue, leaning a little, with an outside stair and a laundry line
  at(7.2, 11.4, -2.6, () => {
    b.push(0, 0, 0, 0, 0, .018); shell(4.2, 4.2, 4.9, '#a9c4cf', 1.2, A.GREYSTONE, .7, 1.2); b.push(0, 0, 2.12); A.door(p, .7, 0, 1.1, 2, '#e2b34c'); A.win(p, -.95, .85, 1.15, 1.2, { cols: 3, flowers: '#c88be0' }); A.win(p, 0, 3, 1.9, 1.25, { cols: 4, shutter: '#f0e6d0' }); b.pop()
    b.push(2.12, 0, 0, Math.PI / 2); A.win(p, 0, 3, .95, 1.2, { shutter: '#f0e6d0' }); b.pop(); b.push(-2.12, 0, 0, -Math.PI / 2); A.win(p, 0, 1.3, .95, 1.2, {}); A.win(p, 0, 3.4, .8, 0, { round: true }); b.pop(); b.push(0, 0, 2.1); gab(4.2, 4.85, 1.5, '#a9c4cf'); A.win(p, 0, 5.5, .8, 0, { round: true }); b.pop(); b.push(0, 0, -2.1, Math.PI); gab(4.2, 4.85, 1.5, '#a9c4cf'); b.pop(); b.push(0, 0, 0, Math.PI / 2); A.gable(p, 4.2, 4.2, 4.85, 1.5, A.SLATE, { over: .45, side: .45, moss: .3 }); b.pop(); const c = A.chimney(p, -1.3, 5.6, -.9, 2.7, .7, .6, 1); smokes.push([c.x, c.y, c.z, .7]); b.pop()
    A.pot(p, 1.65, 0, 2.6, .42, '#b5694a', '#c88be0'); A.pot(p, -.2, 0, 2.5, .34, '#e2b34c', '#f4efe0'); A.sign(p, 1.95, 2.5, 2.1, 'thread')
    b.push(-2.1, 0, 2.16); A.climb(p, 0, 0, 1.3, 5, 20, (u, v) => .9 - u * .8 - v * .3, { cell: L.broad, lo: '#24523a', hi: '#9cc858', size: .4 }); A.climb(p, 0, .5, 1.2, 4.6, 10, (u, v) => .9 - u * .8 - v * .3, { cell: L.rose, lo: '#f0d9a0', hi: '#fff6e0', size: .34, z: .1 }); b.pop()
  })
  // 6. The Greenhouse Library: low, turf-roofed, half in the bank, round door
  at(-8.2, 9.6, 2.45, () => {
    b.use('plaster', '#ead9b8', { v: 0 }); b.push(0, 0, 1.6); b.prism([[-3.4, -.4], [3.4, -.4], [3.4, 1.7], [2.6, 2.7], [1.2, 3.3], [0, 3.45], [-1.2, 3.3], [-2.6, 2.7], [-3.4, 1.7]], 4.2); b.pop()
    b.push(-3.4, -.35, 1.72); A.blocks(b, 6.8, 1.3, { moss: .45, keep: x => Math.abs(x - 3.4) > .95 }); b.pop(); b.push(0, 0, 1.7); A.win(p, 0, 0, 0.01, 0.01, { stone: false }); A.door(p, 0, 0, 1.5, 2.2, '#4f7f5c'); for (const s of [-1, 1]) { A.win(p, s * 2.1, .85, 1.1, 0, { round: true, flowers: undefined }); A.flowerBox(p, s * 2.1, .65, .25, 1.1, s > 0 ? '#f3c04e' : '#e8638c') } A.win(p, 0, 2.45, .6, 0, { round: true }); b.pop()
    // turf roof: a thick mossy shell, tufted
    b.use('stone', '#6b7a3e', { moss: 1.5, v: .02 }); const arc: [number, number][] = [[-3.95, 1.35], [-3.6, 1.95], [-2.75, 2.95], [-1.3, 3.6], [0, 3.78], [1.3, 3.6], [2.75, 2.95], [3.6, 1.95], [3.95, 1.35]], K = b.pos.length / 3, nz = 7; for (let j = 0; j <= nz; j++) for (let i = 0; i < arc.length; i++) { const q = arc[Math.max(0, i - 1)], w = arc[Math.min(arc.length - 1, i + 1)], nx = -(w[1] - q[1]), ny = w[0] - q[0], z = 2.35 - j / nz * 5.2, k = (b.r() - .5) * .16; b.vert(arc[i][0], arc[i][1] + k, z, nx, ny, 0, arc[i][0], z) } for (let j = 0; j < nz; j++) for (let i = 0; i < arc.length - 1; i++) { const a = K + j * arc.length + i; b.idx.push(a, a + 1, a + arc.length, a + 1, a + arc.length + 1, a + arc.length) }
    for (let i = 0; i < arc.length - 1; i++) { b.use('wood', '#6b503a', { moss: .3 }); b.beam([arc[i][0], arc[i][1] - .1, 2.32], [arc[i + 1][0], arc[i + 1][1] - .1, 2.32], .1, .28, .03) }
    for (let i = 0; i < 150; i++) { const t = p.r() * 7.99, k = Math.floor(t), f = t - k, x = arc[k][0] + (arc[k + 1][0] - arc[k][0]) * f, y = arc[k][1] + (arc[k + 1][1] - arc[k][1]) * f, z = 2.25 - p.r() * 5, q = A.tp(p, x, y - .05, z), g = p.r(), n = A.td(p, x * .1, 1, 0); p.l.card(q[0], q[1], q[2], .4 + p.r() * .3, n[0], n[1], n[2], g < .12 ? L.lavender : L.grass, g < .06 ? [.8, .75, .85] : g < .12 ? [.7, .25, .4] : [.13 + g * .25, .3 + g * .22, .05], .14, true) }
    p.wall(0, -.5, 3.5, 2.2); const c = A.chimney(p, 1.8, 2.6, -1.2, 1.7, .7, .6, 1); smokes.push([c.x, c.y, c.z, .7]); A.sign(p, -1.55, 2.2, 1.75, 'book'); A.pot(p, 1.3, 0, 2.3, .4, '#5f8f95', '#f0a04a')
    b.push(2.4, 0, 2.6); bench(p, '#8fae9a', 1.5); b.pop(); p.seat(2.4, .48, 2.65, 0)
  })
  // ---- square furniture
  for (const [x, z, a] of [[-6.4, -3, 0], [5.2, -6.8, 2.4], [8.4, 5.8, 3.3], [-4.8, 6.6, .8], [-8.8, 2.6, 0]] as const) A.lampPost(p, x, p.h(x, z), z, 3.1, a)
  const poles: P3[] = [[-6.8, G + 4.2, -5.6], [-1.6, G + 4.6, -9.9], [6.6, G + 4.1, -7.6], [10.8, G + 4.7, -1.8], [5.6, G + 4.5, 8.9], [-5.8, G + 3.6, 7.4]]
  A.bunting(p, poles[0], poles[2], .9); A.bunting(p, poles[1], poles[3], 1); A.bunting(p, poles[3], poles[5], 1.1); A.bulbs(p, poles[0], poles[4], 1.2); A.bulbs(p, poles[2], poles[5], 1.2); A.bulbs(p, poles[4], poles[3], .5)
  // a crooked old tree with a ring seat
  { const x = -4.4, z = 2.2; b.use('bark', '#6d5842', { moss: .35 }); b.push(x, G, z); b.tube(spline([[0, -.3, 0], [.1, 1, .05], [-.15, 2.1, .1], [.1, 3.1, -.1]], 14), (t, a) => (.42 - .2 * t + .35 * Math.exp(-t * 9)) * (1 + .1 * Math.sin(a * 5 + t * 4)), 14); for (const [a, l, y] of [[.3, 1.9, 1.9], [2.2, 2, 2.3], [4.1, 1.8, 2.1], [5.3, 1.5, 2.8]]) b.tube(spline([[0, y, 0], [Math.cos(a) * l * .5, y + .7, Math.sin(a) * l * .5], [Math.cos(a) * l, y + 1.7, Math.sin(a) * l]], 8), t => .17 * (1 - t * .75), 7); b.pop()
    for (const [dx, y, dz, r] of [[0, 4.6, 0, 1.7], [1.5, 4, .5, 1.2], [-1.2, 4.2, 1.2, 1.25], [-.8, 4, -1.4, 1.2], [.9, 4.5, -1.1, 1.1]]) p.l.clump(x + dx, G + y, z + dz, r, r * .8, r, Math.round(120 * r), .85, L.broad, '#2a5a34', '#b9d560', .22, -.6)
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; b.use('wood', '#a08a6c', { moss: .1 }); b.push(x, G, z, -a); b.box(.42, .06, .72, 1.05, .46, 0); b.box(.08, .46, .08, 1.05, .22, .3); b.pop() } p.solid(x, z, .62); p.seat(x + .75, G + .5, z + .8, .8, 'Sit under the tree'); A.lantern(p, x + 1.1, G + 2.6, z + .5, .7, { hang: true }) }
  // notice board
  { b.push(6.2, G, 5.4, -2.3); b.use('wood', '#7a5a42', { moss: .15 }); for (const s of [-1, 1]) b.box(.12, 2, .12, s * .75, .95, 0); b.use('wood', '#b18f66'); b.box(1.5, .95, .07, 0, 1.25, 0); [['#f6efdc', -.45, 1.4, .3], ['#f3c9cf', -.05, 1.15, .28], ['#cfe0e2', .4, 1.38, .32], ['#f6e2a0', .38, 1, .22], ['#f6efdc', -.42, .98, .24]].forEach(([c, x, y, s]) => { b.use('plain', c as string, { v: 0 }); b.box(s as number, (s as number) * 1.2, .008, x as number, y as number, .045, 0, 0, (b.r() - .5) * .2, .002) }); A.gable(p, 1.7, .5, 1.95, .8, A.GREENTILE, { over: .12, side: .08, sag: 0 }); b.pop(); p.wall(6.2, 5.4, .8, .1, -2.3)
    p.use(6.2, G + 1, 5.4, 2.2, 'Read the notice board', () => { const n = ['Lost: one glove, left. Found: one glove, left. We do not speak of it.', 'Jam tasting on Sixthday. Opinions will be recorded.', 'The Listening Stones are not to be used as a coat rack.', 'For sale: accordion. For sale: earplugs.', 'Whoever is lighting the pier lanterns: thank you.']; ctx.ui.toast(n[ctx.clock.day % n.length], { kind: 'info' }) }) }
  A.crate(b, -2.8, G, -8.9, .6, .3, '#c7463c'); A.crate(b, -3.5, G, -8.5, .55, -.2, '#8fae4a'); A.barrel(b, -5.7, G, -8.2, .9)
  for (const [x, z, f] of [[3.2, 2.9, '#e8638c'], [-2.2, 5.6, '#f3c04e'], [3.6, -2.2, '#c88be0'], [-7.6, -1.6, '#f4efe0'], [8.4, 4.1, '#e8638c'], [6.6, -5.2, '#f0a04a']] as const) A.pot(p, x, p.h(x, z), z, .5, ['#b5694a', '#5f8f95', '#d9b45c'][Math.floor(p.r() * 3)], f)
  for (const [x, z, r, n] of [[-10.5, -6.5, 3.4, 26], [-3.3, -12.6, 3.4, 20], [9.8, -9.6, 4, 26], [13.8, -2.2, 4.6, 28], [7.2, 11.4, 3.1, 20], [-8.2, 9.6, 4, 24]] as const) A.skirt(p, x, z, r, n, { flowers: ['#7a63c8', '#d86aa0', '#f0e6f2'], keep: (X, Z) => Math.hypot(X, Z) > 8.4 })
  p.lamp(.4, G + 2.4, 3.6, '#ffb060', .1, .8)
  p.finish(); void sag; return p
}
