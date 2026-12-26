/** Building parts: walls of real blocks, windows, doors, chimneys, lanterns, fences. Local frame: wall in the xy plane, facing +z. */
import { type Batch, type P3, type Place, mix3, n3, rgb, sag } from './kit.ts'
import { L } from './material.ts'

export const STONE = ['#b9a886', '#c7b48c', '#a99c84', '#b0a48f', '#cbbb95', '#9c948a']
export const GREYSTONE = ['#8f9490', '#9da09a', '#7f8685', '#a8a79c', '#8a8c94']
export const SLATE = ['#4e6470', '#5a7280', '#465a68', '#61707a', '#54707a', '#6b7480']
export const ROSETILE = ['#a8523f', '#b96249', '#944536', '#c07253', '#a35a4c']
export const GREENTILE = ['#4f7a6c', '#5c8a78', '#446b62', '#6b9382', '#577f78']
export const PLUMTILE = ['#6d4f66', '#7b5a70', '#5e455c', '#87677a', '#73526a']
export const OCHRETILE = ['#b0853f', '#bd9450', '#9c7336', '#c7a25f', '#a87c44']
export const LEAFLO = '#2b6038', LEAFHI = '#8fbf4a', IVYLO = '#3a7040', IVYHI = '#94bd58'

/** A cushion of moss, or a few run together, sitting in a joint: along is the half length of the run. */
export function cushion(b: Batch, x: number, y: number, z: number, along = .1, yaw = 0, s = 1) {
  b.push(x, y, z, yaw); const n = 1 + Math.floor(along * 9 + b.r()); for (let i = 0; i < n; i++) { const k = (.055 + b.r() * .06) * s; b.use('stone', '#5f6b34', { moss: 2, v: 0 }); b.blob(k * 1.6, k * .42, k * 1.15, (n > 1 ? i / (n - 1) - .5 : 0) * 2 * along, k * .04, (b.r() - .5) * .06, { d: 2, amp: .38, ry: b.r() * 6 }) } b.pop()
}
const pick = (b: Batch, a: readonly string[]) => a[Math.floor(b.r() * a.length)]

/** Courses of individual blocks over a w x h rectangle, bottom-left at origin, front at z=0. keep(x,y) false leaves a hole or a broken edge. */
export function blocks(b: Batch, w: number, h: number, o: { cols?: readonly string[]; course?: number; len?: number; depth?: number; moss?: number; keep?: (x: number, y: number) => boolean; both?: boolean } = {}) {
  const ch = o.course ?? .42, D = o.depth ?? .3; let y = 0
  while (y < h - .06) {
    let c = Math.min(h - y, ch * (.8 + b.r() * .45)); if (h - y - c < .12) c = h - y
    let x = 0
    while (x < w - .04) {
      let l = (o.len ?? .72) * (.6 + b.r() * .9); if (w - x - l < .22) l = w - x
      if (!o.keep || o.keep(x + l / 2, y + c / 2)) {
        b.use('stone', pick(b, o.cols ?? STONE), { moss: (o.moss ?? .25) * (.5 + b.r()) + (y < .5 ? .12 : 0), v: .1 })
        const out = (b.r() - .4) * .05; b.box(l - .025, c - .022, D + out, x + l / 2, y + c / 2, o.both ? 0 : -D / 2 + out / 2, 0, 0, (b.r() - .5) * .02, .03 + b.r() * .035, .014)
      }
      x += l
    }
    y += c
  }
}
/** Alternating long and short corner stones up an edge at x, turning the corner. sx = which way the wall runs. */
export function quoins(b: Batch, x: number, z: number, y0: number, h: number, sx: number, sz: number, cols: readonly string[] = STONE) {
  let y = y0, i = 0; while (y < y0 + h - .1) { const c = Math.min(.36 + b.r() * .08, y0 + h - y), a = i++ % 2 ? .62 : .36, d = i % 2 ? .62 : .36; b.use('stone', pick(b, cols), { moss: .22 }); b.box(a, c - .02, d, x + sx * (a / 2 - .06), y + c / 2, z + sz * (d / 2 - .06), 0, 0, 0, .035, .008); y += c }
}
export interface WinO { arch?: boolean; round?: boolean; frame?: string; shutter?: string; flowers?: string; cols?: number; rows?: number; stone?: boolean; seed?: number }
/** Window centred on x with sill at y. Glass glows at night. */
export function win(p: Place, x: number, y: number, w: number, h: number, o: WinO = {}) {
  const b = p.b, fr = o.frame ?? '#efe6d2'; let s = o.seed ?? b.r() * 9
  if (w > 1.3) while (s * 7.31 % 1 < .25) s += .02 // a small window may be dark at night (material.ts, under .18); a room this big has somebody in it
  b.push(x, y, 0)
  if (o.round) {
    const R = w / 2; b.push(0, R, .03)
    b.use('window', '#ffffff', { v: 0 }); const c = b.vert(0, 0, .02, 0, 0, 1, s, 0); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832; b.vert(Math.cos(a) * R * .95, Math.sin(a) * R * .95, .02, 0, 0, 1, s, 0); if (i) b.idx.push(c, c + i, c + i + 1) }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; b.use('stone', pick(b, STONE), { moss: .15 }); b.push(0, 0, 0, 0, 0, a); b.box(.24 * Math.min(1, w), R * .54, .2 * Math.min(1, w), R + .13 * Math.min(1, w), 0, .03, 0, 0, 0, .035, .008); b.pop() }
    b.use('wood', fr, { v: .04 }); const ring: P3[] = []; for (let i = 0; i <= 28; i++) ring.push([Math.cos(i / 28 * 6.2832) * R * .96, Math.sin(i / 28 * 6.2832) * R * .96, .07]); b.tube(ring, .055, 6, false)
    b.box(R * 1.9, .055, .06, 0, 0, .06); b.box(.055, R * 1.9, .06, 0, 0, .06)
    const mid: P3[] = []; for (let i = 0; i <= 20; i++) mid.push([Math.cos(i / 20 * 6.2832) * R * .5, Math.sin(i / 20 * 6.2832) * R * .5, .06]); b.tube(mid, .026, 5, false)
    b.pop()
  } else {
    const ah = o.arch ? w * .5 : 0, sh = h - ah
    b.use('window', '#ffffff', { v: 0 }); { const c = b.vert(0, sh * .5, .02, 0, 0, 1, s, 0), P: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, sh]]; if (ah) for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; P.push([Math.cos(a) * w / 2, sh + Math.sin(a) * ah]) } P.push([-w / 2, sh], [-w / 2, 0]); P.forEach((q, i) => { b.vert(q[0], q[1], .02, 0, 0, 1, s, 0); if (i) b.idx.push(c, c + i, c + i + 1) }) }
    const f = .085, z = .06
    b.use('wood', fr, { v: .05 }); b.box(f, sh, .13, -w / 2, sh / 2, z); b.box(f, sh, .13, w / 2, sh / 2, z)
    if (ah) { const a: P3[] = []; for (let i = 0; i <= 14; i++) a.push([Math.cos(i / 14 * Math.PI) * w / 2, sh + Math.sin(i / 14 * Math.PI) * ah, z]); b.tube(a, .055, 6, false); b.box(w, .06, .08, 0, sh, z) } else b.box(w + f, f, .13, 0, h, z)
    const C = o.cols ?? 2, R = o.rows ?? Math.max(2, Math.round(sh / .45)); for (let i = 1; i < C; i++) b.box(i * 2 === C ? .06 : .032, h - (ah ? Math.abs(i / C - .5) * ah : 0), .07, -w / 2 + w * i / C, h / 2, z); for (let i = 1; i < R; i++) b.box(w, .032, .06, 0, sh * i / R, z)
    // sill and lintel
    if (o.stone !== false) { b.use('stone', '#c8b995', { moss: .3 }); b.box(w + .42, .13, .34, 0, -.09, .1, 0, 0, 0, .035, .006)
      if (ah) { const n = Math.max(7, Math.round(w * 5) | 1); for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI, R0 = w / 2 + .19; b.use('stone', pick(b, STONE), { moss: .2 }); b.push(Math.cos(a) * R0, sh + Math.sin(a) * R0 * (ah * 2 / w), .02, 0, 0, a); b.box(.27, Math.PI * R0 / n - .02, i === n >> 1 ? .26 : .18, 0, 0, 0, 0, 0, 0, .03, .008); b.pop() } } else { b.use('wood', '#6b503a', { moss: .12 }); b.box(w + .5, .2, .22, 0, h + .16, .06, 0, 0, (b.r() - .5) * .02, .04, .012) } }
    if (o.shutter) for (const e of [-1, 1]) { const W = w * .5; b.push(e * (w / 2 + .06), 0, .07, 0); b.push(e * W / 2, 0, 0, -e * (.16 + b.r() * .2)); for (let i = 0; i < 4; i++) { b.use('wood', o.shutter, { moss: .06, v: .1 }); b.box(W / 4 - .012, sh - .02, .05, -W / 2 + (i + .5) * W / 4, sh / 2, .03) } b.use('wood', o.shutter, { v: .05 }); for (const q of [.16, .84]) b.box(W - .04, .09, .035, 0, sh * q, .07); b.use('metal', '#3b3d42'); for (const q of [.16, .84]) b.box(W * .5, .03, .02, -e * W * .22, sh * q, .095); b.pop(); b.pop() }
    if (o.flowers) flowerBox(p, 0, -.12, .3, w + .1, o.flowers)
  }
  b.pop()
}
/** Transform a local point / direction of batch b to place coordinates, for the leaves batch. */
export const tp = (p: Place, x: number, y: number, z: number): P3 => { const e = p.b.m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] }
export const td = (p: Place, x: number, y: number, z: number): P3 => { const e = p.b.m.elements; return [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z] }
export function clump(p: Place, x: number, y: number, z: number, rx: number, ry: number, n: number, size: number, cell: number, lo = LEAFLO, hi = LEAFHI, sway = .15, bottom = -.4) { const q = tp(p, x, y, z); p.l.clump(q[0], q[1], q[2], rx, ry, rx, n, size, cell, lo, hi, sway, bottom) }
/** Vines over a rectangle of the current wall frame. */
export function climb(p: Place, x: number, y: number, w: number, h: number, dens: number, mask: (u: number, v: number) => number, o: { cell?: number; lo?: string; hi?: string; size?: number; z?: number } = {}) { p.l.climb(tp(p, x, y, o.z ?? 0), td(p, w, 0, 0), td(p, 0, h, 0), td(p, 0, 0, 1), dens, o.size ?? .5, o.cell ?? L.ivy, o.lo ?? IVYLO, o.hi ?? IVYHI, mask) }
export function flowerBox(p: Place, x: number, y: number, z: number, w: number, col: string) {
  const b = p.b; b.use('wood', '#7a5a42', { moss: .15 }); b.box(w, .2, .24, x, y - .02, z, 0, 0, 0, .025, .006); b.use('metal', '#3b3d42'); for (const s of [-1, 1]) b.beam([x + s * w * .36, y - .1, z], [x + s * w * .36, y - .32, z - .2], .03, .03)
  const n = Math.max(3, Math.round(w / .3)); for (let i = 0; i < n; i++) { const X = x + (i + .5) / n * w - w / 2; clump(p, X, y + .16, z, .2, .17, 7, .24, L.broad, '#24523a', '#8cbb52', .06, -.2); clump(p, X + (b.r() - .5) * .1, y + .26, z + .05, .18, .13, 4, .22, L.rose, col, col, .06, .1); if (b.r() < .5) clump(p, X, y - .1, z + .13, .11, .2, 5, .2, L.ivy, IVYLO, IVYHI, .05, -1) }
}
/** Panelled or planked door with a rounded head; sill at y. */
export function door(p: Place, x: number, y: number, w: number, h: number, col: string, o: { round?: boolean; stone?: readonly string[]; glass?: boolean; /** build the leaf in here instead, its hinge at the origin, so that it can swing */ leaf?: Batch } = {}) {
  const b = p.b, r = w / 2; b.push(x, y, 0); const sh = h - r
  if (o.leaf) b.use('plain', '#3b2517', { v: 0, rough: 1 }); else b.use('wood', '#2d2520', { v: 0 }); b.box(w + .1, h - .1, .06, 0, h / 2 - .05, -.02)
  { const frame = b; { const b = o.leaf ?? frame; if (o.leaf) b.push(r, 0, 0)
  const n = Math.round(w / .19); for (let i = 0; i < n; i++) { const X = -r + (i + .5) * w / n, top = sh + Math.sqrt(Math.max(0, r * r - X * X)); b.use('wood', col, { v: .07, moss: .03 }); b.box(w / n - .012, top - .03, .07, X, top / 2, .03, 0, 0, 0, .014) }
  b.use('metal', '#34363c'); for (const q of [.2, .72]) { b.box(w * .74, .06, .025, -w * .1, sh * q + .1, .075); b.ball(.05, w * .28, sh * q + .1, .08, 1, 1) }
  b.use('metal', '#d2a24a', { rough: .3 }); b.ball(.055, w * .32, h * .46, .12, 1, 2); b.lathe([[.0, 0], [.07, 0], [.07, .015], [0, .02]], w * .32, h * .46 - .01, .07, 10)
  if (o.glass !== false) { b.use('window', '#fff', { v: 0 }); const s = b.r() * 9; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832; b.vert(Math.cos(a) * w * .17, h * .72 + Math.sin(a) * w * .17, .072, 0, 0, 1, s, 0); if (i > 1) b.idx.push(b.pos.length / 3 - 1 - i, b.pos.length / 3 - 2, b.pos.length / 3 - 1) } b.use('metal', '#34363c'); const q: P3[] = []; for (let i = 0; i <= 16; i++) q.push([Math.cos(i / 16 * 6.2832) * w * .17, h * .72 + Math.sin(i / 16 * 6.2832) * w * .17, .08]); b.tube(q, .022, 5, false); b.box(w * .34, .02, .02, 0, h * .72, .085); b.box(.02, w * .34, .02, 0, h * .72, .085) }
  if (o.leaf) b.pop() } }
  // jambs and arch
  const cs = o.stone ?? STONE; for (const e of [-1, 1]) { let yy = 0; while (yy < sh - .05) { const c = Math.min(.36 + b.r() * .1, sh - yy); b.use('stone', pick(b, cs), { moss: .18 }); b.box(.28 + b.r() * .1, c - .02, .3, e * (r + .16), yy + c / 2, .06, 0, 0, 0, .035, .008); yy += c } }
  const k = Math.round(r * 9) | 1; for (let i = 0; i < k; i++) { const a = (i + .5) / k * Math.PI; b.use('stone', pick(b, cs), { moss: .2 }); b.push(0, sh, .06, 0, 0, a); b.box(i === k >> 1 ? .42 : .32, Math.PI * (r + .16) / k - .02, i === k >> 1 ? .36 : .3, r + .17, 0, 0, 0, 0, 0, .035, .008); b.pop() }
  b.use('stone', '#a69b86', { moss: .3 }); b.box(w + .8, .16, .7, 0, -.02, .3, 0, 0, 0, .04, .01); b.pop()
}
/** Hanging or standing iron lantern. Returns its lamp. */
export function lantern(p: Place, x: number, y: number, z: number, s = 1, o: { hang?: boolean; col?: string; power?: number; near?: boolean; /** number of a lamp that can be out (lanes.ts) */ k?: number } = {}) {
  const b = p.b; b.push(x, y, z, 0, 0, 0, s)
  b.use('metal', '#2f3338'); b.lathe([[0, 0], [.13, 0], [.15, .03], [.11, .06]], 0, -.06, 0, 6); b.lathe([[.17, .34], [.17, .37], [.05, .47], [.03, .53], [0, .54]], 0, 0, 0, 6)
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; b.beam([Math.cos(a) * .115, 0, Math.sin(a) * .115], [Math.cos(a) * .15, .35, Math.sin(a) * .15], .018, .018) }
  b.use('glow', o.col ?? '#ffb04a', { em: -1.7 - (o.k ?? 0) * 10, v: 0 }); b.lathe([[0, .01], [.1, .01], [.135, .34], [0, .345]], 0, 0, 0, 6)
  if (o.hang) { b.use('metal', '#2f3338'); const q: P3[] = []; for (let i = 0; i <= 10; i++) q.push([Math.cos(i / 10 * 6.2832) * .05, .58 + Math.sin(i / 10 * 6.2832) * .05, 0]); b.tube(q, .012, 4, false) }
  const l = p.lamp(0, .18, 0, o.col ?? '#ffa646', 1 * s, o.power ?? 1); b.pop(); return l
}
/** Iron lamp post, slightly crooked. */
export function lampPost(p: Place, x: number, y: number, z: number, h = 2.9, yaw = 0, k?: number) {
  const b = p.b; b.push(x, y, z, yaw, 0, (b.r() - .5) * .05); b.use('stone', '#8f8b80', { moss: .5 }); b.lathe([[0, -.3], [.27, -.3], [.27, .14], [.2, .2], [0, .2]], 0, 0, 0, 8, .06)
  b.use('metal', '#2f3a3a'); b.lathe([[.1, .2], [.06, .5], [.05, h * .6], [.065, h * .61], [.065, h * .64], [.04, h * .66], [.035, h], [0, h + .03]], 0, 0, 0, 8)
  const c: P3[] = [[0, h - .1, 0], [.18, h + .16, 0], [.44, h + .2, 0], [.58, h + .03, 0]]; b.tube(c, t => .026 - t * .008, 6); b.pop(); b.push(x, y, z, yaw); const l = lantern(p, .58, h - .6, 0, 1.1, { hang: true, k }); b.pop(); p.solid(x, z, .25); return l
}
export function chimney(p: Place, x: number, y: number, z: number, h: number, w = .9, d = .7, pots = 2, cols: readonly string[] = STONE) {
  const b = p.b; b.push(x, y, z); let yy = 0; while (yy < h) { const c = Math.min(.24 + b.r() * .06, h - yy); for (const s of [-1, 1]) { const k = (yy * 10 | 0) % 2 ? .56 : .44; b.use('stone', pick(b, cols), { moss: .18 }); b.box(w * (s < 0 ? k : 1 - k) - .015, c - .015, d, s < 0 ? -w / 2 + w * k / 2 : w / 2 - w * (1 - k) / 2, yy + c / 2, 0, 0, 0, 0, .03, .01) } yy += c }
  b.use('stone', '#a99c84', { moss: .4 }); b.box(w + .22, .13, d + .22, 0, h + .05, 0, 0, 0, 0, .04, .01); b.box(w + .08, .1, d + .08, 0, h + .16, 0)
  for (let i = 0; i < pots; i++) { b.use('plain', '#b06a4a', { moss: .15 }); b.lathe([[.15, 0], [.13, .06], [.115, .4], [.15, .44], [.14, .5], [.09, .5], [.08, .3]], (i - (pots - 1) / 2) * .38, h + .2, 0, 12) }
  b.pop(); return p.world(x, y + h + .75, z)
}
/** Half-timber frame on a wall w x h at the origin. */
export function timber(b: Batch, w: number, h: number, bays: number, o: { col?: string; cross?: boolean; z?: number } = {}) {
  const c = o.col ?? '#5e4634', z = o.z ?? .04, B = (x0: number, y0: number, x1: number, y1: number, t = .19) => { b.use('wood', c, { moss: .06 }); b.beam([x0, y0, z], [x1, y1, z], .12, t * (.85 + b.r() * .3), .03) }
  B(0, .1, w, .1, .24); B(0, h - .1, w, h - .1, .24); for (let i = 0; i <= bays; i++) B(w * i / bays, 0, w * i / bays + (b.r() - .5) * .06, h)
  if (o.cross !== false) for (const i of [0, bays - 1]) { const x0 = w * i / bays, x1 = w * (i + 1) / bays; if (i) B(x0, .15, x1, h * .62, .14); else B(x0, h * .62, x1, .15, .14) }
}
/** Gable roof over a box w (x) by d (z), ridge along x. Eaves at y. Sags a little in the middle. Returns ridge height. */
export function gable(p: Place, w: number, d: number, y: number, pitch: number, cols: string[], o: { over?: number; side?: number; moss?: number; barge?: string; round?: boolean; w?: number; sag?: number; gableFill?: (h: number) => void } = {}) {
  const b = p.b, ov = o.over ?? .5, sd = o.side ?? .45, H = d / 2 * pitch, X = w / 2 + sd, e = d / 2 + ov, ey = y - ov * pitch, ry = y + H, sg = o.sag ?? .1
  const N = 2; for (const s of [1, -1]) for (let i = 0; i < N; i++) { // two halves meet at a sagging middle
    const x0 = -X + 2 * X * i / N, x1 = -X + 2 * X * (i + 1) / N, r0 = i ? ry - sg : ry, r1 = i ? ry : ry - sg, e0 = i ? ey - sg * .6 : ey, e1 = i ? ey : ey - sg * .6
    if (s > 0) b.shingles([x0, e0, e], [x1, e1, e], [x1, r1, 0], [x0, r0, 0], { cols, moss: o.moss ?? .28, round: o.round, w: o.w }); else b.shingles([x1, e1, -e], [x0, e0, -e], [x0, r0, 0], [x1, r1, 0], { cols, moss: (o.moss ?? .28) + .12, round: o.round, w: o.w })
  }
  const n = Math.max(2, Math.round(2 * X / .46)); for (let i = 0; i < n; i++) { const x0 = -X + 2 * X * i / n, x1 = -X + 2 * X * (i + 1.12) / n, Y = (x: number) => ry + .045 - sg * (1 - Math.min(1, Math.abs(x / X))); b.use('stone', cols[Math.floor(b.r() * cols.length)], { moss: .1 + b.r() * .22, v: .1 }); b.tube([[x0, Y(x0), 0], [Math.min(X, x1), Y(x1), 0]], t => .125 + .022 * (1 - t), 8) }
  for (const s of [1, -1]) for (const q of [1, -1]) { b.use('wood', o.barge ?? '#5a4536', { moss: .15 }); b.beam([s * (X + .02), ey - .06, q * (e + .02)], [s * (X + .02), ry - .02, 0], .09, .26, .03) }
  for (const s of [1, -1]) { b.use('wood', o.barge ?? '#5a4536'); b.box(.1, .5, .1, s * (X + .05), ry + .1, 0, 0, 0, 0, .03); b.ball(.09, s * (X + .05), ry + .4, 0, 1, 1) }
  return ry
}
export function barrel(b: Batch, x: number, y: number, z: number, h = .85, c = '#8a6240') { b.note('barrel', x, y + h, z); b.push(x, y, z, b.r() * 6); for (let i = 0; i < 12; i++) { b.use('wood', c, { moss: .1 }); b.push(0, 0, 0, i / 12 * 6.2832); const r = h * .36; b.beam([r * .84, 0, 0], [r, h * .5, 0], .19 * h * 1.15, .04); b.beam([r, h * .5, 0], [r * .84, h, 0], .19 * h * 1.15, .04); b.pop() } b.use('wood', c); b.lathe([[0, h * .92], [h * .3, h * .92]], 0, 0, 0, 12); b.use('metal', '#4a4d52'); for (const [q, r] of [[.12, .335], [.35, .378], [.65, .378], [.88, .335]]) b.lathe([[r * h, q * h - .025], [r * h + .012, q * h - .02], [r * h + .012, q * h + .02], [r * h, q * h + .025]], 0, 0, 0, 14); b.pop() }
export function crate(b: Batch, x: number, y: number, z: number, s = .6, yaw = 0, fill?: string) {
  b.note(fill ? 'fruit' : 'crate', x, y + s, z); b.push(x, y, z, yaw); for (const q of [0, 1, 2]) for (const [dx, dz, r] of [[0, .5, 0], [0, -.5, 0], [.5, 0, 1.5708], [-.5, 0, 1.5708]] as const) { b.use('wood', '#a87f55', { v: .12, moss: .04 }); b.box(s, s * .2, .035, dx * s, s * (.12 + q * .235), dz * s, r) } b.use('wood', '#6b4d35'); b.box(s, .03, s, 0, .03, 0)
  if (fill) for (let i = 0; i < 14; i++) { b.use('plain', fill, { rough: .4, v: .16 }); const a = i * 2.4, r = Math.sqrt(i / 14) * s * .4; b.ball(s * .13, Math.cos(a) * r, s * .62 + .03 * Math.sin(i * 3), Math.sin(a) * r, .92, 1) } b.pop()
}
export function pot(p: Place, x: number, y: number, z: number, s = .4, col = '#b5694a', plant = '#e6749a', cell: number = L.rose) { const b = p.b; b.use('plain', col, { moss: .2 }); b.lathe([[0, 0], [s * .34, 0], [s * .5, s * .8], [s * .56, s * .82], [s * .56, s * .95], [s * .46, s * .96], [s * .42, s * .84], [0, s * .82]], x, y, z, 14); clump(p, x, y + s * 1.35, z, s * .62, s * .55, 14, s * .75, L.broad, '#24523a', '#8cbb52', .08, -.5); clump(p, x, y + s * 1.5, z, s * .62, s * .5, 9, s * .55, cell, plant, plant, .08, -.1) }
/** Rustic post-and-rail or picket fence along points (ground-following). */
export function fence(p: Place, pts: readonly (readonly [number, number])[], o: { h?: number; col?: string; picket?: boolean; solid?: boolean } = {}) {
  const b = p.b, h = o.h ?? .95, c = o.col ?? '#8d7a62'
  for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), y0 = p.h(x0, z0), y1 = p.h(x1, z1)
    for (const [x, z, y] of i === pts.length - 2 ? [[x0, z0, y0], [x1, z1, y1]] : [[x0, z0, y0]]) { b.use('wood', c, { moss: .25 }); b.box(.13, h + .4, .13, x, y + h / 2 - .1, z, b.r(), (b.r() - .5) * .07, (b.r() - .5) * .07, .03) }
    for (const q of [.38, .78]) { b.use('wood', c, { moss: .22 }); b.beam([x0, y0 + h * q + (b.r() - .5) * .05, z0], [x1, y1 + h * q + (b.r() - .5) * .05, z1], .05, .11, .02) }
    if (o.picket) { const n = Math.round(l / .24), a = Math.atan2(-(z1 - z0), x1 - x0); for (let k = 1; k < n; k++) { const t = k / n; b.use('wood', c, { moss: .15, v: .1 }); b.box(.1, h * (.85 + b.r() * .12), .035, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + h * .46, z0 + (z1 - z0) * t, a, 0, (b.r() - .5) * .05) } }
    if (o.solid !== false) p.wall((x0 + x1) / 2, (z0 + z1) / 2, l / 2, .1, Math.atan2(-(z1 - z0), x1 - x0))
  }
}
/** Dry-stone wall along points. */
export function dryWall(p: Place, pts: readonly (readonly [number, number])[], h = .75, o: { cols?: readonly string[]; solid?: boolean; broken?: number } = {}) {
  const b = p.b; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L0 = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); let s = 0
    while (s < L0) { const l = .32 + b.r() * .34, t = (s + l / 2) / L0, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, g = p.h(x, z), H = h * (1 - (o.broken ?? 0) * Math.max(0, n3(x * .5, 3, z * .5) + .3)); let y = -.15; while (y < H) { const c = .16 + b.r() * .12; b.use('stone', pick(b, o.cols ?? GREYSTONE), { moss: .3 + (y + c >= H ? .35 : 0) }); b.box(l * (.9 + b.r() * .2), c, .42 - y * .12, x + (b.r() - .5) * .06, g + y + c / 2, z + (b.r() - .5) * .06, a + (b.r() - .5) * .14, 0, (b.r() - .5) * .09, .045, .02); y += c * .96 } s += l * .95 }
    if (o.solid !== false) p.wall((x0 + x1) / 2, (z0 + z1) / 2, L0 / 2, .24, a) }
}
export function rock(p: Place, x: number, z: number, s: number, o: { cols?: readonly string[]; moss?: number; h?: number; sink?: number; solid?: boolean; d?: number; y?: number } = {}) { const b = p.b, h = s * (o.h ?? .8), y = o.y ?? p.h(x, z); b.use('stone', pick(b, o.cols ?? GREYSTONE), { moss: o.moss ?? .42, v: .07 }); b.blob(s * (.85 + b.r() * .35), h, s * (.75 + b.r() * .35), x, y + h * (.5 - (o.sink ?? .22)), z, { d: o.d ?? (s > 1.2 ? 14 : s > .5 ? 9 : 4), amp: .16, f: 1.3, cuts: 13, ry: b.r() * 6 }); if (o.solid !== false && s > .45) p.solid(x, z, s * .82, -99, y + h * 1.2) }
/** Rope or string with bunting flags. */
export function bunting(p: Place, a: P3, c: P3, sg = .6, cols = ['#d9536b', '#f0b840', '#5fa9a0', '#e9e2cf', '#7a86c8']) { const pts = sag(a, c, sg, 14); p.b.use('cloth', '#d8cfb8'); p.b.tube(pts, .012, 4, false); const d = Math.hypot(c[0] - a[0], c[2] - a[2]), ux = (c[0] - a[0]) / d, uz = (c[2] - a[2]) / d, n = Math.round(d / .5); for (let i = 0; i < n; i++) { const t = (i + .5) / n, k = 4 * t * (1 - t) * sg, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t - k, z = a[2] + (c[2] - a[2]) * t, w = .17, q = p.d; const col = rgb(cols[i % cols.length]); q.use('cloth', col, { v: .1, moss: -.03 }); const e = q.pos.length / 3; q.vert(x - ux * w, y, z - uz * w, -uz, 0, ux, 0, 0); q.vert(x + ux * w, y, z + uz * w, -uz, 0, ux, .34, 0); q.use('cloth', mix3(col, [col[0] * .8, col[1] * .8, col[2] * .8], .5), { moss: -.35, v: 0 }); q.vert(x, y - .4, z, -uz, 0, ux, .17, .4); q.idx.push(e, e + 1, e + 2) } }
/** Fairy lights: small warm bulbs on a sagging string. */
export function bulbs(p: Place, a: P3, c: P3, sg = .6, step = .6) { const n = 16, pts = sag(a, c, sg, n); p.b.use('cloth', '#2c2f2c'); p.b.tube(pts, .012, 4, false); const d = Math.hypot(c[0] - a[0], c[2] - a[2]), m = Math.round(d / step); for (let i = 0; i < m; i++) { const t = (i + .5) / m, y = a[1] + (c[1] - a[1]) * t - sg * 4 * t * (1 - t); const x = a[0] + (c[0] - a[0]) * t, z = a[2] + (c[2] - a[2]) * t; p.b.use('glow', '#ffc068', { em: -2.2, v: .05 }); p.b.ball(.05, x, y - .07, z, 1.25, 1); if (i % 2) p.lamp(x, y - .07, z, '#ffb860', .32, 0) } }
/** Skirt of plants that settles a structure into the ground. */
export function skirt(p: Place, x: number, z: number, r: number, n: number, o: { fern?: number; flowers?: string[]; size?: number; keep?: (x: number, z: number) => boolean } = {}) {
  const q = p.r, e = p.b.m.elements
  for (let i = 0; i < n; i++) { const a = (i + q()) / n * 6.2832, d = r * (.92 + q() * .3), lx = x + Math.cos(a) * d, lz = z + Math.sin(a) * d; if (o.keep && !o.keep(lx, lz)) continue; const X = e[0] * lx + e[8] * lz + e[12], Z = e[2] * lx + e[10] * lz + e[14], y = p.h(X, Z) - .04, s = (o.size ?? .8) * (.7 + q() * .6), f = q() < (o.fern ?? .4), v = .8 + q() * .35
    const c = mix3(rgb(f ? '#2f6b3a' : '#4a7f35'), rgb(f ? '#74ab4a' : '#a5c653'), q()); for (let k = 0; k < 3; k++) p.l.card(X + (q() - .5) * .2, y, Z + (q() - .5) * .2, s, Math.cos(a) * .35, .9, Math.sin(a) * .35, f ? L.fern : L.grass, [c[0] * v, c[1] * v, c[2] * v], .16, true)
    if (o.flowers && q() < .4) { const fl = rgb(o.flowers[Math.floor(q() * o.flowers.length)]); p.l.card(X, y + s * .1, Z, s * .95, 0, 1, 0, L.flower, fl, .2, true) } }
}
/** Witch's-hat roof with real shingles and a weathervane. */
export function cone(b: Batch, x: number, y: number, z: number, r: number, h: number, cols: string[], top: 'vane' | 'knob' = 'vane') {
    const rows = Math.round(Math.hypot(r, h) / .28); b.use('wood', '#4c4038', { v: 0 }); const prof = (t: number) => r * (1 - t) * (1 - .32 * Math.sin(t * Math.PI)) + .03
    b.lathe([[0, y], ...Array.from({ length: 9 }, (_, i) => [Math.max(0, prof(i / 8) - .06), y + i / 8 * h] as const)], x, 0, z, 24)
    for (let i = 0; i < rows; i++) { const t0 = i / rows, t1 = Math.min(1, (i + 1.4) / rows), r0 = prof(t0) + .05, r1 = prof(t1) + .015, y0 = y + t0 * h, y1 = y + t1 * h, n = Math.max(5, Math.round(6.28 * r0 / .3)); for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5) / n * 6.2832, w = 3.1416 / n * .95; b.use('stone', cols[Math.floor(b.r() * cols.length)], { moss: .2 + b.r() * .2, rough: .78, v: .1 }); const P = (an: number, R: number, Y: number): P3 => [x + Math.cos(an) * R, Y, z + Math.sin(an) * R], j = (b.r() - .5) * .04; b.quad(P(a + w, r0, y0 + j), P(a - w, r0, y0 + j), P(a - w, r1, y1), P(a + w, r1, y1)); b.quad(P(a + w, r0 - .06, y0 + j), P(a - w, r0 - .06, y0 + j), P(a - w, r0, y0 + j), P(a + w, r0, y0 + j), undefined, .7) } }
    if (top === 'knob') { b.use('plain', '#d9b45c', { rough: .35 }); b.lathe([[.34, -.1], [.3, .05], [.1, .12], [.1, .22], [.26, .34], [.3, .5], [.2, .68], [0, .74]], x, y + h - .3, z, 16) } else {
    b.use('metal', '#b98b45', { rough: .35 }); b.lathe([[.09, 0], [.04, .12], [.03, .5], [.09, .58], [.09, .66], [.025, .74], [.015, 1.25], [0, 1.27]], x, y + h - .08, z, 10); b.box(.7, .06, .03, x + .1, y + h + .85, z, .6); b.box(.18, .2, .03, x + .42, y + h + .88, z - .22, .6) }
  }

/** Little hanging shop sign on an iron bracket, sticking out of the wall. */
export function sign(p: Place, x: number, y: number, z: number, kind: 'loaf' | 'letter' | 'lantern' | 'thread' | 'book') {
  const b = p.b; b.push(x, y, z, Math.PI / 2); b.use('metal', '#2f3338'); b.beam([-1, .1, 0], [0, .1, 0], .035, .035); b.tube([[-.8, .1, 0], [-.55, -.02, 0], [-.3, -.2, 0], [-.02, -.35, 0]], .018, 5); for (const s of [-.8, -.35]) b.beam([s, .1, 0], [s, -.06, 0], .012, .012)
  b.push(-.58, -.36, 0); b.use('wood', { loaf: '#8a3f3a', letter: '#2f5f66', lantern: '#3f5f4c', thread: '#d9a23c', book: '#6d4f66' }[kind], { v: 0, rough: .6 }); b.push(0, 0, 0, 0, Math.PI / 2); b.lathe([[0, -.04], [.33, -.04], [.36, 0], [.33, .04], [0, .04]], 0, 0, 0, 20); b.pop()
  for (const s of [1, -1]) { b.push(0, 0, s * .05, s > 0 ? 0 : Math.PI); const g = '#f0d9a0'; b.use('plain', g, { rough: .5 })
    if (kind === 'loaf') { b.blob(.21, .11, .04, 0, 0, 0, { amp: .02 }); b.use('plain', '#a8653a'); for (const q of [-.1, 0, .1]) b.box(.02, .13, .02, q, .02, .035, 0, 0, -.4) }
    if (kind === 'letter') { b.box(.4, .26, .03); b.use('plain', '#b8433f'); b.beam([-.19, .12, .02], [0, -.02, .02], .012, .02); b.beam([.19, .12, .02], [0, -.02, .02], .012, .02); b.ball(.04, 0, -.02, .02, 1, 1) }
    if (kind === 'lantern') { b.box(.2, .24, .03, 0, -.02); b.box(.28, .04, .04, 0, .13); b.box(.28, .04, .04, 0, -.16); b.use('glow', '#ffb04a', { em: -1.4 }); b.ball(.06, 0, -.02, .02, 1.3, 1) }
    if (kind === 'thread') { b.use('plain', '#f6efdc'); b.box(.3, .05, .05, 0, .14); b.box(.3, .05, .05, 0, -.14); b.use('plain', '#b8433f'); for (let i = 0; i < 5; i++) b.box(.22, .045, .05, 0, -.09 + i * .045) }
    if (kind === 'book') { for (const e of [-1, 1]) b.box(.2, .26, .03, e * .1, 0, .01, e * -.25) }
    b.pop() }
  b.pop(); b.pop()
}

/** Close-fitting flagstones over a region: Voronoi cells, inset for the joints. keep(x,z) in the current frame; h(x,z) ground height. */
export function flags(p: Place, x0: number, z0: number, x1: number, z1: number, size: number, keep: (x: number, z: number) => boolean, o: { cols?: readonly string[]; moss?: number | ((x: number, z: number) => number); up?: number; gap?: number } = {}) {
  const b = p.b, nx = Math.ceil((x1 - x0) / size), nz = Math.ceil((z1 - z0) / size), S: [number, number][][] = []
  for (let j = -1; j <= nz + 1; j++) { S.push([]); for (let i = -1; i <= nx + 1; i++) S[j + 1].push([x0 + (i + .5 + (j & 1) * .5 + (p.r() - .5) * .62) * size, z0 + (j + .5 + (p.r() - .5) * .62) * size]) }
  for (let j = 1; j < S.length - 1; j++) for (let i = 1; i < S[j].length - 1; i++) { const [cx, cz] = S[j][i]; if (!keep(cx, cz)) continue
    let P: [number, number][] = [[-size, -size], [size, -size], [size, size], [-size, size]]
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const q = S[j + v]?.[i + u]; if (!q || (!u && !v)) continue; const dx = q[0] - cx, dz = q[1] - cz, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, lim = d / 2 - (o.gap ?? .022), out: [number, number][] = []
      P.forEach((a, k) => { const c = P[(k + 1) % P.length], da = a[0] * ux + a[1] * uz - lim, dc = c[0] * ux + c[1] * uz - lim; if (da <= 0) out.push(a); if (da * dc < 0) { const t = da / (da - dc); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]) } }); P = out }
    if (P.length < 3) continue
    // knock the corners off
    const Q: [number, number][] = []; P.forEach((a, k) => { const pv = P[(k + P.length - 1) % P.length], nx = P[(k + 1) % P.length], f = (q: [number, number]) => { const l = Math.hypot(q[0] - a[0], q[1] - a[1]), t = Math.min(.42, .06 / l); return [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t] as [number, number] }; Q.push(f(pv), f(nx)) })
    const m = typeof o.moss === 'function' ? o.moss(cx, cz) : o.moss ?? .1, e = p.b.m.elements, gy = (x: number, z: number) => p.h(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]) - e[13], up = (o.up ?? .055) + p.r() * .025, tx = (p.r() - .5) * .03, tz = (p.r() - .5) * .03
    b.use('stone', pick(b, o.cols ?? ['#c3b79c', '#b3a88f', '#cfc3a6', '#a89f8c', '#bdb4a2', '#b8a99a']), { moss: m, v: .09 }); const n = Q.length, k0 = b.pos.length / 3, c = b.vert(cx, gy(cx, cz) + up + .006, cz, 0, 1, 0, cx, cz)
    for (const [q, dy, ny] of [[.93, 0, 1], [1, -.03, .35], [1.01, -.16, 0]] as const) for (const a of Q) { const X = cx + a[0] * q, Z = cz + a[1] * q, l = Math.hypot(a[0], a[1]) || 1; b.vert(X, gy(X, Z) + up + dy + a[0] * tx + a[1] * tz, Z, a[0] / l * (1 - ny), ny, a[1] / l * (1 - ny), X, Z, ny ? 1 : .6) }
    for (let k = 0; k < n; k++) { const g = (k + 1) % n; b.idx.push(c, k0 + 1 + g, k0 + 1 + k); for (const r of [0, 1]) { const A0 = k0 + 1 + r * n; b.idx.push(A0 + k, A0 + g, A0 + n + k, A0 + g, A0 + n + g, A0 + n + k) } }
  }
}

/** A railing you can see and that holds: posts, a top rail and a middle one (or ropes), along points at its foot in the current frame. For steps, piers and lookouts with a drop beside them. */
export function handrail(p: Place, pts: readonly P3[], o: { hop?: boolean; rope?: boolean; h?: number; gap?: number; solid?: boolean } = {}) {
  const b = p.b, h = o.h ?? .95, gap = o.gap ?? 1.15; if (o.solid !== false) p.rail(pts, { hop: o.hop, h }); let run = gap
  const post = (q: P3) => { b.use('wood', '#6b503a', { moss: .12 }); b.cyl(.055, .048, h + .22, q[0], q[1] - .14, q[2], 8, .012) }
  pts.forEach((q, i) => { if (i) run += Math.hypot(q[0] - pts[i - 1][0], q[2] - pts[i - 1][2]); if (run >= gap || i === pts.length - 1) { post(q); run = 0 } })
  for (const k of [.52, 1]) { if (o.rope) { b.use('cloth', '#c4b48e'); b.tube(pts.map((q, i) => [q[0], q[1] + h * k - .05 - (i % 2 ? .035 : 0), q[2]] as P3), .024, 5, false) } else { b.use('wood', '#8a6a48', { moss: .05 }); b.tube(pts.map(q => [q[0], q[1] + h * k, q[2]] as P3), .036, 6) } }
}
/** The same line, moved sideways by `d` metres (to the right of its direction). */
export const beside = (pts: readonly P3[], d: number): P3[] => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; return [q[0] - (c[2] - a[2]) / l * d, q[1], q[2] + (c[0] - a[0]) / l * d] })
