// The old tearoom on the green, shut since the last Long Evening. The outside is here; src/cafe has the inside, the prompt at the door and who sits where.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { Batch, type P3, Place } from '../kit.ts'
import { L, uber, uberDouble } from '../material.ts'
import * as A from '../arch.ts'
import { burst, ease, gaze, later, over, part } from '../mend.ts'
import { clearGround } from '../../world/flora/api.ts'
import { dev } from '../../core/dev.ts'

/** Middle of the building. It is 7 m wide (x) and 5.6 m deep (z); its front looks north, at the fountain and the green. */
const X = 91, Z = 123.4, W = 7, D = 5.6, WX = .95, DX = -2.35
export interface Seat { x: number; y: number; z: number; yaw: number }
export interface Table { x: number; y: number; z: number; /** Height of the top. */ top: number; seats: [Seat, Seat] }
const spots: [number, number, number][] = [[88.2, 118.5, .5], [94.35, 118.35, -.35], [94.7, 115.75, 1.2]]
export const tearoom = {
  /** The door sill, and the way somebody faces who walks in. */
  door: { x: X - DX, y: 5, z: Z - D / 2, yaw: 0 }, building: { x: X, z: Z, w: W, d: D },
  terrace: { x: 91.4, z: 117.2, yaw: Math.PI }, tables: [] as Table[],
  open: false,
  /** Open or shut the outside. `show`: do it before the player's eyes, with dust, noise and a look at it; otherwise it simply is so. */
  setOpen(on: boolean, show = false) { this.open = on; void show },
  /** What the board over the window says; null: what is left of the old name. */
  sign(name: string | null) { void name },
}
export function buildTearoom(ctx: Ctx) {
  const p = new Place(ctx, 'tearoom', X, Z, 8401, 300), b = p.b, G = p.h(0, -D / 2), H = 2.85, WALL = '#efcbb2', TRIM = '#f4ead6', ROOF = ['#7fa896', '#8db5a2', '#739a89', '#9cc0ae', '#84ad9b']
  tearoom.door.y = G
  b.push(0, G, 0, Math.PI) // from here +z looks at the green, and +x is west
  b.use('plaster', WALL, { v: 0 }); b.box(W - .12, H + .5, D - .12, 0, H / 2 - .2, 0, 0, 0, 0, .05)
  const hole = (x: number) => Math.abs(x - W / 2 - DX) > .7
  for (const [x, z, a, w, k] of [[-W / 2, D / 2, 0, W, 1], [W / 2, D / 2 - .02, Math.PI / 2, D, 0], [-W / 2, -D / 2, -Math.PI / 2, D, 0], [W / 2, -D / 2 - .02, Math.PI, W, 0]] as const) { b.push(x, -.35, z, a); A.blocks(b, w, .92, { moss: .32, keep: k ? hole : undefined }); b.pop() }
  for (const [x, z, sx, sz] of [[-W / 2, D / 2, 1, 1], [W / 2, D / 2, -1, 1]] as const) A.quoins(b, x, z, .5, H - .55, sx, sz)
  p.wall(0, 0, W / 2 + .05, D / 2 + .05)
  // the main roof, low, so that the mill can be seen over it from the green; and one gable over the window with the name on it
  { b.push(0, H, 0); b.push(0, 0, 0, Math.PI / 2); b.use('plaster', WALL, { v: 0 }); for (const s of [-1, 1]) { b.push(0, 0, s * (W / 2 - .16)); b.prism([[-D / 2, -.02], [D / 2, -.02], [0, D / 2 * .58]], .2); b.pop() } b.pop(); b.pop() }
  A.gable(p, W, D, H, .58, ROOF, { over: .45, side: .32, round: true, moss: .2, barge: TRIM, sag: .07 })
  { b.push(WX, H - .2, D / 2 - .95, Math.PI / 2); A.gable(p, 2.2, 3.7, 0, .74, ROOF, { over: .28, side: .22, round: true, moss: .15, barge: TRIM, sag: .02 }); b.pop(); b.push(WX, H - .2, D / 2 + .02); b.use('plaster', WALL, { v: 0 }); b.prism([[-1.85, -.4], [1.85, -.4], [1.85, 0], [0, 1.37], [-1.85, 0]], .2); b.pop()
    b.use('wood', TRIM, { v: .04 }); b.box(2.96, .5, .07, WX, H + .06, D / 2 + .42, 0, 0, 0, .03); b.use('wood', '#3f6f66', { v: .05 }); for (const [w, h, x, y] of [[3.06, .05, 0, .26], [3.06, .05, 0, -.26], [.05, .54, 1.5, 0], [.05, .54, -1.5, 0]] as const) b.box(w, h, .1, WX + x, H + .06 + y, D / 2 + .43, 0, 0, 0, .015)
    A.win(p, 0, 0, .001, .001, { stone: false })
    b.push(WX, H + .64, D / 2 + .1); A.win(p, 0, 0, .46, 0, { round: true, frame: TRIM }); b.pop() }
  // a teapot for a weathercock
  { b.push(WX, H + 1.62, D / 2 + .2, .5); b.use('metal', '#34363c'); b.beam([0, -.4, 0], [0, .3, 0], .03, .03); b.use('plain', '#c07a4a', { rough: .45, v: .08 }); b.lathe([[0, .3], [.1, .3], [.2, .4], [.22, .52], [.15, .64], [.07, .67], [.06, .69], [.035, .72], [.035, .76], [0, .775]], 0, 0, 0, 18); b.tube([[.18, .42, 0], [.3, .48, 0], [.33, .6, 0], [.4, .64, 0]], t => .045 - .022 * t, 7); b.tube([[-.17, .6, 0], [-.31, .62, 0], [-.33, .48, 0], [-.19, .42, 0]], .02, 6); b.pop() }
  A.chimney(p, 2.3, H + .6, -1.2, 1.35, .8, .6, 2)
  // front: door, and the big window
  b.push(0, 0, D / 2); const leafB = new Batch(8409), wing = new THREE.Group(); A.door(p, DX, 0, 1.12, 2.05, '#3f6f66', { leaf: leafB }); wing.add(leafB.mesh(uber)); wing.position.copy(p.world(DX - .56, 0, 0)).sub(new THREE.Vector3(p.ox, 0, p.oz)); wing.rotation.y = Math.PI; p.attach(wing); A.win(p, WX, .68, 3.1, 1.42, { cols: 6, rows: 3, frame: TRIM, stone: false }); b.use('stone', '#c8b995', { moss: .15 }); b.box(3.5, .12, .36, WX, .6, .12, 0, 0, 0, .035, .006)
  b.use('wood', TRIM, { v: .04 }); for (const e of [-1, 1]) b.box(.13, 1.75, .12, WX + e * 1.65, 1.42, .06, 0, 0, 0, .02); b.pop()
  // the other three sides
  b.push(W / 2, 0, 0, Math.PI / 2); for (const e of [-1, 1]) A.win(p, e * 1.35, .95, .95, 1.25, { arch: true, frame: TRIM, shutter: '#3f6f66' }); b.pop()
  b.push(-W / 2, 0, 0, -Math.PI / 2); A.win(p, 0, .95, 1.1, 0, { round: true, frame: TRIM }); b.push(-2.7, 0, .05); A.climb(p, 0, 0, 2, 3.4, 40, (u, v) => 1.1 - u - v * .3, { size: .4 }); A.climb(p, 0, .5, 1.8, 3, 9, (u, v) => .9 - u * .8 - v * .3, { cell: L.rose, lo: '#e8a0b4', hi: '#fbe3e6', size: .34, z: .1 }); b.pop(); b.pop()
  b.push(0, 0, -D / 2, Math.PI); A.win(p, -1.8, .95, 1, 1.2, { frame: TRIM }); A.door(p, 1.2, 0, 1, 1.95, '#7a5a42'); b.pop(); A.barrel(b, 2.6, 0, -D / 2 - .55, .85); A.crate(b, 1.7, 0, -D / 2 - .5, .5, .3)
  A.lantern(p, DX - .82, 1.72, D / 2 + .22, .72)
  A.pot(p, -3.2, 0, D / 2 + .55, .42, '#5f8f95', '#e8a0b4')
  const F = b.m.clone(); b.pop()
  // ---- the terrace: small flags round the fountain and up to the sill
  A.flags(p, -4, -8.6, 5, -D / 2 - .1, .5, (x, z) => { const wx = X + x, wz = Z + z; return Math.hypot(wx - 91, wz - 116.2) > 1.75 && (x < 3.6 || z > -8.2) && Math.hypot(Math.max(0, Math.abs(x - .45) - 3), Math.max(0, Math.abs(z + 5.4) - 1.6)) < 1.15 }, { moss: .16 })
  // ---- what comes and goes
  const chair = (k: Batch, c: string) => { k.use('wood', c, { v: .05 }); k.lathe([[0, .42], [.2, .42], [.21, .44], [.2, .465], [0, .465]], 0, 0, 0, 16); for (const [x, z] of [[-.13, -.13], [.13, -.13], [-.13, .13], [.13, .13]]) k.beam([x, .43, z], [x * 1.35, 0, z * 1.35], .028, .028, .01); k.tube(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.cos(a) * .18, .45 + Math.sin(a) * .42, -.17 - Math.sin(a) * .06] as P3 }), .017, 6); k.tube([[-.1, .46, -.18], [-.05, .7, -.21], [.05, .7, -.21], [.1, .46, -.18]], .011, 5) }
  const table = (k: Batch) => { k.use('metal', '#34363c'); k.lathe([[0, 0], [.24, 0], [.22, .03], [.04, .06], [.03, .4], [.05, .68], [0, .7]], 0, 0, 0, 14); k.use('stone', '#ded6c4', { v: .03 }); k.lathe([[0, .69], [.42, .69], [.44, .71], [.42, .735], [0, .735]], 0, 0, 0, 28) }
  const sheet = (k: Batch, r: number, h: number) => { k.use('cloth', '#dcd4c2', { v: .05 }); const n = 40, m = 9, k0 = k.pos.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = j / m, f = Math.max(0, (t - .4) / .6), R = r * (t < .4 ? t / .4 * .86 : .86 + .3 * f ** .8) * (1 + f * .09 * Math.sin(a * 7 + 1) + f * .05 * Math.sin(a * 11)), y = h * (1 - f ** 1.15) + (t < .4 ? .06 * Math.cos(a * 2) * (1 - t / .4) : 0) + .015; k.vert(Math.cos(a) * R, y, Math.sin(a) * R, Math.cos(a) * f, 1 - f * .8, Math.sin(a) * f, a, t) } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i; k.idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1) } }
  const COL = ['#d9705f', '#5f8f95', '#e2b34c']
  tearoom.tables = spots.map(([x, z, a]) => { const y = p.h(x - X, z - Z) + .05; p.solid(x - X, z - Z, .46); return { x, y, z, top: y + .735, seats: [0, Math.PI].map(q => { const e = a + q; return { x: x + Math.sin(e) * .74, y: y + .465, z: z + Math.cos(e) * .74, yaw: e + Math.PI } }) as [Seat, Seat] } })
  const shut = part(p, 8402, q => { const k = q.b, r = k.r
    tearoom.tables.forEach((t, i) => { k.push(t.x - X, t.y, t.z - Z, spots[i][2]); if (i === 0) { table(k); for (const e of [-1, 1]) { k.push(e * .16, 1.19, 0, e * 1.3, Math.PI); chair(k, '#8f9c8c'); k.pop() } } else sheet(k, i === 1 ? .62 : .55, i === 1 ? .98 : .8); k.pop() })
    for (let i = 0; i < 120; i++) { const near = i < 70, x = near ? 2.35 + (r() + r() - 1) * 1 : (r() - .5) * 8, z = near ? -D / 2 - .12 - r() * r() * 1.1 : -D / 2 - r() * 5; if (Math.hypot(X + x - 91, Z + z - 116.2) < 1.8) continue; k.use('plain', ['#b0702f', '#8f5a2a', '#c8923e', '#a8472e'][i % 4], { rough: .95, v: .1 }); k.box(.11, .008, .07, x, p.h(x, z) + .07 + (near && z > -D / 2 - .7 ? .07 : 0) + r() * .03, z, r() * 6, (r() - .5) * .6) }
    k.push(0, 0, 0); k.m.copy(F); k.scale(1, 1, 1); k.use('cloth', '#efe6d0', { v: .03 }); k.box(.34, .42, .01, DX - .06, 1.18, D / 2 + .085, 0, 0, .06); k.use('plain', '#6b5a48', { v: 0 }); for (let i = 0; i < 5; i++) k.box(.2 - (i % 3) * .04, .014, .004, DX - .06, 1.3 - i * .055, D / 2 + .094, 0, 0, .06); k.use('metal', '#c9a24a'); k.ball(.014, DX - .07, 1.36, D / 2 + .1, 1, 1); k.pop() })
  const awake = part(p, 8403, q => { const k = q.b
    tearoom.tables.forEach((t, i) => { k.push(t.x - X, t.y, t.z - Z, spots[i][2]); table(k); for (const e of [0, Math.PI]) { k.push(Math.sin(e) * .74, 0, Math.cos(e) * .74, e + Math.PI); chair(k, COL[i]); k.pop() }
      k.use('plain', '#f6f0e2', { rough: .3 }); k.lathe([[0, .735], [.03, .735], [.045, .78], [.035, .84], [.04, .86], [.03, .86]], .05, 0, .02, 12); k.pop(); for (let c = 0; c < 4; c++) q.l.card(t.x - X + .04, t.top + .1, t.z - Z + (c - 1.5) * .02, .17, 0, 1, 0, L.rose, i === 0 ? [.95, .7, .3] : i === 1 ? [.95, .9, .82] : [.9, .5, .6], .04, true)
      if (i !== 2) { k.push(t.x - X, t.y, t.z - Z); k.use('wood', '#8a6b4a'); k.beam([0, .7, 0], [0, 2.32, 0], .035, .035); for (let s = 0; s < 10; s++) { const a0 = s / 10 * 6.2832, a1 = (s + 1) / 10 * 6.2832, R = 1.18, P = (a: number, r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r]; k.use('cloth', s % 2 ? '#f6ecd8' : COL[i], { v: .03 }); const mid = (a: number) => P(a, R * .55, 2.17); for (const [u, v, o, w] of [[P(a0, .02, 2.36), P(a1, .02, 2.36), mid(a1), mid(a0)], [mid(a0), mid(a1), P(a1, R, 1.9), P(a0, R, 1.9)], [P(a0, R, 1.9), P(a1, R, 1.9), P(a1, R * 1.01, 1.76), P(a0, R * 1.01, 1.76)]]) { k.quad(w, o, v, u); k.quad(u, v, o, w) } } k.use('wood', '#c9a24a'); k.ball(.04, 0, 2.4, 0, 1, 1); k.pop() } })
    // for the evening: a small lantern on every table, and bulbs from the eaves to the parasols
    { const T = tearoom.tables.map(t => [t.x - X, t.y, t.z - Z]); T.forEach(([x, y, z], i) => A.lantern(q, x - .13, y + .765, z - .06, .34, { power: .34 + i * .03 }))
      const eave = (x: number): P3 => { const e = F.elements; return [e[0] * x + e[4] * 2.62 + e[8] * (D / 2 + .3) + e[12], e[1] * x + e[5] * 2.62 + e[9] * (D / 2 + .3) + e[13], e[2] * x + e[6] * 2.62 + e[10] * (D / 2 + .3) + e[14]] }, top = (i: number): P3 => [T[i][0], T[i][1] + 2.38, T[i][2]]; const es = [eave(WX - 1.9), eave(WX + 1.9)]
      for (const i of [0, 1]) { const o = top(i), e = es.reduce((a, b) => Math.hypot(a[0] - o[0], a[2] - o[2]) < Math.hypot(b[0] - o[0], b[2] - o[2]) ? a : b); A.bulbs(q, e, o, .28, .5) } A.bulbs(q, top(0), top(1), .35, .5) }
    k.push(0, 0, 0); k.m.copy(F); k.scale(1, 1, 1)
    // the day's board by the door, a bay tree, light behind the panes
    k.push(DX + 1.15, 0, D / 2 + 1.05, -.35); for (const s of [-1, 1]) { k.push(0, 0, s * .15, 0, s * -.17); k.use('wood', '#8a6b4a', { v: .06 }); k.box(.56, .92, .035, 0, .47, 0, 0, 0, 0, .012); k.use('plain', '#2f3b38', { v: .02 }); k.box(.46, .74, .02, 0, .52, s * .014); k.pop() } k.push(0, 0, .15, 0, -.17); k.use('plain', '#f1ecdf', { v: 0 }); for (let i = 0; i < 4; i++) k.box(.3 - (i % 2) * .08, .02, .004, -.02, .62 - i * .09, .027); k.lathe([[.03, .74], [.055, .78], [.06, .83], [.055, .83]], 0, 0, .03, 10); k.pop(); k.pop()
    A.pot(q, DX + .95, 0, D / 2 + .4, .46, '#b5694a', '#f4efe0'); A.flowerBox(q, WX, .42, D / 2 + .3, 3.1, '#e8a0b4')
    q.lamp(WX, 1.4, D / 2 + .5, '#ffc07a', 1.3, 1); q.lamp(DX, 1.6, D / 2 + .4, '#ffc07a', .8, .7); k.pop() })
  // shutters folding in pairs, and the awning on its arms
  const root = new THREE.Group(); root.applyMatrix4(F); p.attach(root)
  const leaf = (seed: number, e: number) => { const k = new Batch(seed); for (let i = 0; i < 4; i++) { k.use('wood', '#3f6f66', { v: .1, moss: .05 }); k.box(.185, 1.5, .035, e * (.1 + i * .193), .75, 0, 0, 0, 0, .01) } k.use('wood', '#4a7d73', { v: .05 }); for (const y of [.2, 1.3]) k.box(.74, .09, .03, e * .39, y, .03); k.use('metal', '#34363c'); for (const y of [.2, 1.3]) k.box(.3, .03, .015, e * .17, y, .05); return k.mesh(uber) }
  const pairs = [-1, 1].map((s, i) => { const o = new THREE.Group(), n = new THREE.Group(); o.position.set(WX + s * 1.6, .66, D / 2 + .15); n.position.set(-s * .79, 0, .005); o.add(leaf(8410 + i * 2, -s), n); n.add(leaf(8411 + i * 2, -s)); root.add(o); return { o, n, s } })
  const aw = new THREE.Group(); aw.position.set(WX, 2.5, D / 2 + .1); { const k = new Batch(8420), N = 13, w = 3.7; for (let i = 0; i < N; i++) { const x0 = -w / 2 + w * i / N, x1 = x0 + w / N, xm = (x0 + x1) / 2; k.use('cloth', i % 2 ? '#d9705f' : '#f6ecd8', { v: .03 }); k.quad([x0, -.46, 1.3], [x1, -.46, 1.3], [x1, -.2, .62], [x0, -.2, .62]); k.quad([x0, -.2, .62], [x1, -.2, .62], [x1, 0, 0], [x0, 0, 0]); k.quad([x0, -.62, 1.31], [x1, -.62, 1.31], [x1, -.46, 1.3], [x0, -.46, 1.3]); k.tri([x0, -.62, 1.31], [xm, -.72, 1.31], [x1, -.62, 1.31]) } aw.add(k.mesh(uberDouble)); const f = new Batch(8421); f.use('metal', '#34363c'); f.beam([-w / 2, -.47, 1.29], [w / 2, -.47, 1.29], .03, .03); for (const e of [-1, 1]) f.beam([e * w / 2, -.3, 0], [e * w / 2, -.47, 1.29], .025, .025); aw.add(f.mesh(uber)) } root.add(aw)
  { const k = new Batch(8422); k.use('wood', TRIM, { v: .04 }); k.box(3.86, .13, .16, WX, 2.53, D / 2 + .16, 0, 0, 0, .03); root.add(k.mesh(uber)) }
  // the name board
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 168; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const face = new THREE.Mesh(new THREE.PlaneGeometry(2.94, .482), new THREE.MeshStandardMaterial({ map: tex, roughness: .75 })); face.position.set(WX, H + .06, D / 2 + .458); face.receiveShadow = true; root.add(face)
  tearoom.sign = name => { const g = cv.getContext('2d')!; g.globalAlpha = 1; g.fillStyle = name ? '#f4ead6' : '#d9d0ba'; g.fillRect(0, 0, 1024, 168); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,95,60,${.02 + (i * 37 % 10) / 260})`; g.fillRect(0, i * 61 % 168, 1024, 1 + i % 3) } g.textAlign = 'center'; g.textBaseline = 'middle'; const s = name ?? 'The Long Spoon'; let px = 112; do g.font = `italic 600 ${px}px "Iowan Old Style", Palatino, Georgia, serif`; while (g.measureText(s).width > 930 && (px -= 4) > 30); g.fillStyle = '#2f5a52'; g.globalAlpha = name ? 1 : .3; g.fillText(s, 512, 88); if (!name) { g.globalAlpha = 1; g.fillStyle = '#d9d0ba'; for (let i = 0; i < 150; i++) { const x = (i * 397) % 1024, y = (i * 211) % 168; g.beginPath(); g.ellipse(x, y, 5 + i % 17, 2 + i % 5, i, 0, 7); g.fill() } } tex.needsUpdate = true }
  tearoom.sign(null)
  let k = 0; const pose = (t: number) => { k = t; wing.rotation.y = Math.PI - .9 * ease(Math.max(0, Math.min(1, (t - .3) / .5))); const s = ease(Math.min(1, t / .6)), a = ease(Math.max(0, Math.min(1, (t - .45) / .55))); for (const q of pairs) { q.o.rotation.y = q.s * s * 3.02; q.n.rotation.y = -q.s * s * 3.0; q.n.position.z = .005 + s * .05 } aw.scale.set(1, .25 + .75 * a, .05 + .95 * a); shut.show(t < .3); awake.show(t > .75) }
  pose(0)
  tearoom.setOpen = function (on, show = false) { if (on === this.open && (k === 1) === on) return; this.open = on; if (!show) { pose(on ? 1 : 0); return } const at = new THREE.Vector3(X, G + 1.5, Z - D / 2); if (on) gaze(ctx, new THREE.Vector3(X + 2.6, G + 2.7, Z - 10.6), at, 4.6, 48); const from = k
    for (const t of [.1, .75]) later(t, () => ctx.audio.play('step-wood', { at, pitch: .7 + t * .2 })); later(1.5, () => { ctx.audio.play('rustle', { at, pitch: .8 }); if (on) for (const e of [-1, 1]) burst(ctx, at.x - WX + e, G + 1.6, at.z - .5, { col: '#d8c9a8', n: 16, reach: 1.4 }) }); over(2.8, u => pose(from + ((on ? 1 : 0) - from) * u), () => ctx.audio.play('set', { at })) }
  for (const [x, z, r] of [[88.6, 118.3, 1.9], [94.2, 117.8, 2], [91.4, 119.4, 1.9], [94.4, 115.7, 1.4], [91, 113.7, 1.2], [90.8, 118.6, 1.5]]) clearGround(x, z, r)
  dev({ group: 'Cafe', label: 'The old tearoom, outside', find: 'cafe terrace green', state: () => tearoom.open ? 'open' : 'shut', actions: { Go: c => c.player.teleport(92.6, 111.6, 0), Open: () => tearoom.setOpen(true, true), Shut: () => tearoom.setOpen(false, true) } })
  p.finish()
}
