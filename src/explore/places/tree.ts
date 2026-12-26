import type * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { Batch, type P3, Place, mix3, n3, rgb, spline } from '../kit.ts'
import * as A from '../arch.ts'
import { L, uber } from '../material.ts'
import { oakSkin, woodMesh } from '../oakwood.ts'
import { hex } from '../../world/flora/geo.ts'
import { clearGround, plantMushroom } from '../../world/flora/api.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import { petals, shafts } from '../fx.ts'
import { found, reward } from '../state.ts'

/** Bracket fungus shelf stuck to a surface facing yaw. */
export function shelf(p: Place, x: number, y: number, z: number, yaw: number, s: number, c = '#d98a4a') { const b = p.b; b.push(x, y, z, yaw); b.use('plain', c, { rough: .6, v: .12 }); b.lathe([[0, -s * .12], [s * .7, -s * .02], [s, s * .06], [s * .85, s * .16], [0, s * .22]], 0, 0, 0, 12, .08, Math.PI); b.pop() }
export function toadstool(p: Place, x: number, y: number, z: number, s: number, cap = '#c7402f', o: { spots?: boolean; glow?: string; /** grows on open ground: flora's, to be picked, and it comes back */ wild?: boolean } = {}) {
  if (o.wild) { for (let i = o.spots === false ? 3 : 12; i--;) p.r() /* the same dice as when it was drawn here */; return plantMushroom(p.ox + x, p.oz + z, s, cap, o) }
  const b = p.b; b.push(x, y, z, p.r() * 6, (p.r() - .5) * .25, (p.r() - .5) * .25); b.use('plain', '#efe6d0', { rough: .7 }); b.lathe([[s * .17, -.05 * s], [s * .12, s * .3], [s * .1, s * .8], [s * .2, s * .74], [s * .18, s * .7]], 0, 0, 0, 10)
  if (o.glow) b.use('glow', o.glow, { em: -1.1 }); else b.use('plain', '#f1e3c8'); b.lathe([[s * .1, s * .84], [s * .5, s * .74]], 0, 0, 0, 16); b.use('plain', cap, { rough: .35, v: .1 }); b.lathe([[s * .5, s * .74], [s * .53, s * .79], [s * .45, s * .96], [s * .26, s * 1.1], [0, s * 1.15]], 0, 0, 0, 16, .05)
  if (o.spots !== false) { b.use('plain', '#f7efdc'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + .3 * (i / 9); b.ball(s * (.05 + p.r() * .03), Math.cos(a) * s * r, s * (1.13 - r * r * 1.55), Math.sin(a) * s * r, .5, 1) } } b.pop()
}
/** Paper lantern on a cord. */
export function paperLantern(p: Place, x: number, y: number, z: number, drop: number, s: number, c: string, power = .7) { const b = p.b; b.use('cloth', '#3a332c'); b.tube([[x, y, z], [x, y - drop, z]], .012, 4, false); b.use('glow', c, { em: -1.25, v: .05 }); b.lathe([[.1, -.46], [.26, -.4], [.36, -.2], [.36, -.02], [.27, .16], [.1, .22]].map(q => [q[0] * s, q[1] * s] as const), x, y - drop - .2 * s, z, 14); b.use('wood', '#4f3d33'); b.lathe([[0, .2 * s], [.13 * s, .2 * s], [.11 * s, .27 * s], [0, .28 * s]], x, y - drop - .2 * s, z, 10); b.lathe([[0, -.5 * s], [.12 * s, -.5 * s], [.12 * s, -.45 * s], [0, -.45 * s]], x, y - drop - .2 * s, z, 10); p.lamp(x, y - drop - .3 * s, z, c, 1.5 * s, power) }

/** The Old Mother: 40 m of oak standing west of where three paths meet, one root arching over the way north. */
/** Where the swing hangs, from the middle of the trunk, and the way it faces: out over the valley, with room for the back swing beside the arching root. */
export const SWING = { x: 11.3, y: 13.5, z: 2.3, yaw: .6, len: 12.72 }
export const swing: { is: THREE.Mesh | null } = { is: null }
/** The small door between the roots: the middle of the trunk, and the way to the door from there. Knocking, and who lives behind it, are in src/play/tuesday.ts. */
export const tuesday = { x: 0, y: 0, z: 0, a: 0, r: 0 }
export function greatTree(ctx: Ctx) {
  const p = new Place(ctx, 'greattree', -122, -84, 505, 900, 130), b = p.b, G = 16, X = -12.5, Z = 1.5
  const R = (y: number) => 2.75 + 2.6 * Math.exp(-y / 1.7) + 1.2 * Math.exp(-y / 7) - Math.max(0, y - 9) * .05
  const lobes = (y: number, a: number) => 1 + (.055 + .2 * Math.exp(-y / 3.2)) * Math.sin(a * 6 + y * .16 + 1) + (.04 + .06 * Math.exp(-y / 4)) * Math.sin(a * 11 - y * .3) + .05 * n3(Math.cos(a) * 2, y * .35, Math.sin(a) * 2)
  b.push(X, 0, Z)
  const wood = new Batch(5051); wood.push(X, 0, Z); wood.use('bark', [1, 1, 1], { v: 0 })
  // trunk
  { const seg = 56, rows = 34, k = wood.pos.length / 3; for (let i = 0; i <= rows; i++) { const y = -1 + Math.pow(i / rows, 1.25) * 17, tw = y * .05; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318, r = R(Math.max(0, y)) * lobes(Math.max(0, y), a), e = .02, r1 = R(Math.max(0, y)) * lobes(Math.max(0, y), a + e), dr = (r1 - r) / e, nx = Math.cos(a) * r + Math.sin(a) * dr, nz = Math.sin(a) * r - Math.cos(a) * dr, l = Math.hypot(nx, nz), sl = (R(Math.max(0, y)) - R(Math.max(0, y) + .3)) / .3; wood.vert(Math.cos(a + tw) * r + Math.sin(y * .22) * .5, G + y, Math.sin(a + tw) * r + Math.cos(y * .19) * .3 - .3, (nx * Math.cos(tw) - nz * Math.sin(tw)) / l, sl, (nz * Math.cos(tw) + nx * Math.sin(tw)) / l, y, j / seg * 22, .62 + .38 * Math.min(1, .35 + (lobes(Math.max(0, y), a) - .8) * 2.2)) } } const w = seg + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = k + i * w + j; wood.idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) } }
  // roots: [angle, length, thickness, hump]. The first is the ramp, the second the arch.
  const root = (pts: P3[], r0: number, n = 26) => { const q = spline(pts, n); wood.tube(q, (t, a) => r0 * Math.pow(1 - t, .75) * (1 + .13 * Math.sin(a * 3 + t * 9) + .06 * Math.sin(a * 8 + t * 13 + Math.sin(t * 21)) + .07 * Math.sin(t * 23 + a)) + .1, 26); return q }
  const gy = (x: number, z: number) => p.h(X + x, Z + z)
  const ramp = root([[-1.6, G + 3.3, 2.6], [.6, G + 3.2, 4.8], [4.4, G + 2.3, 6.8], [8.2, G + 1.05, 8.3], [11.6, G - .25, 8.6], [14.6, G - .9, 7.6]], 1.12)
  p.trail(ramp.slice(0, 23).map(q => [q[0], q[1] + .74 * Math.pow(1 - Math.min(1, Math.max(0, (q[0] + 1.6) / 15)), .75) + .18, q[2]] as P3), .95)
  // the arch: springs from the trunk, over the northern path, and down beyond
  const arch = root([[1, G + 5.4, -3], [4.4, G + 6.8, -5.8], [9, G + 7.3, -9.2], [13.6, G + 5.4, -12.6], [16.2, G + 2, -15.2], [17, G - 1.6, -17]], 1.25, 34); const am = arch[Math.round(arch.length * .85)]; p.solid(16, -15.2, 1.1)
  for (const [a, l, r] of [[3.5, 10, 1.1], [2.6, 12, 1.2], [4.5, 9, 1], [5.2, 8.5, .9], [1.95, 9, 1], [.15, 5.6, .75]] as const) { const c = Math.cos(a), s = Math.sin(a), f = (d: number, w: number): [number, number] => [c * d - s * w, s * d + c * w], w = (p.r() - .5) * 3; const P = [2.2, 4.4, .5 * l + 1.5, .8 * l + 1.2, l + 2].map((d, i) => { const [x, z] = f(d, w * i / 4); return [x, i ? gy(x, z) + [0, 1.1, .45, .12, -.7][i] * r : G + 2.6, z] as P3 }); const q = root(P, r); q.forEach((v, i) => { if (i % 5 === 3 && i < 20) p.solid(v[0], v[2], .55 * r, -99, v[1] + .4) }) }
  for (const [y0, y1, r] of [[-9, 1.6, 4.3], [1.4, 4, 3.6], [3.8, 9, 3.15], [8.8, 30, 2.6]]) p.add({ kind: 'circle', x: p.ox + X, z: p.oz + Z, r, y0: G + y0, y1: G + y1 })
  // limbs and crown
  const tips: P3[] = []; let bough: P3 = [0, 0, 0]
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + (p.r() - .5) * .35, y0 = G + 11.5 + (i % 3) * 2.1, l = 11 + p.r() * 4.5, up = 6 + (i % 3) * 3 + p.r() * 2, c = Math.cos(a), s = Math.sin(a), q = spline([[c * .6, y0 - 1.6, s * .6], [c * 3.6, y0 + .9, s * 3.6], [c * l * .55 + s * 1.3, y0 + up * .42, s * l * .55 - c * 1.3], [c * l, y0 + up, s * l]], 16); wood.tube(q, (t, an) => 1.25 * Math.pow(1 - t, .8) * (1 + .08 * Math.sin(an * 4 + t * 7)) + .14, 11); tips.push(q[16], q[12])
    for (const t of [6, 9, 12]) { const o = q[t], a2 = a + (t % 2 ? 1 : -1) * (.8 + p.r() * .4), m = 4.5 + p.r() * 2.5, e: P3 = [o[0] + Math.cos(a2) * m, o[1] + 2.4 + p.r() * 2, o[2] + Math.sin(a2) * m]; wood.tube(spline([o, [o[0] + Math.cos(a2) * m * .5, o[1] + .7, o[2] + Math.sin(a2) * m * .5], e], 8), t2 => .42 * (1 - t2) + .08, 7); tips.push(e) } }
  { const S = SWING, q = spline([[1, G + 11.4, .2], [4.6, G + 13.7, .9], [S.x, G + S.y + .3, S.z], [S.x + 3.6, G + S.y + 1.3, S.z + 1.3]], 14); wood.tube(q, t => .82 * Math.pow(1 - t, .6) + .1, 12); bough = q[14] } // the bough the swing hangs from
  { const q = spline([[.4, G + 13, 0], [.9, G + 18, .6], [-.4, G + 24, -.5], [.3, G + 30, .3]], 14); wood.tube(q, t => 2 * Math.pow(1 - t, .7) + .2, 12); tips.push(q[14], q[11], [2, G + 27, 2], [-2.5, G + 27, -2]) }
  woodMesh(p, oakSkin(wood, hex('#8a6d55') as [number, number, number], G, (x, y, z, ny) => Math.max(0, ny) * .55 + .5 * Math.exp(-Math.max(0, y) / 5) * (.5 + .5 * Math.cos(Math.atan2(z - Z, x - X) + 2)) + (y < 9 ? .12 : 0)), p.ox, G, p.oz, 'great tree')
  const lo = '#1c5140', hi = '#c3d65a', lf = p.l
  const crown = (x: number, y: number, z: number, r: number) => { const d = Math.hypot(x, z), warm = Math.min(1, Math.max(0, (y - G - 14) / 20)); lf.clump(X + x, y, Z + z, r, r * .72, r, Math.round(15 * r * r * .92), 1.75, L.broad, mix3h(lo, '#2c6638', warm), mix3h('#8fbe4c', hi, warm), .42, -.75); void d }
  const mix3h = (a: string, c: string, t: number) => { const m = mix3(rgb(a), rgb(c), t); const k = '#' + m.map(v => Math.round(Math.pow(Math.min(1, v), 1 / 2.2) * 255).toString(16).padStart(2, '0')).join(''); return k }
  tips.forEach((t, i) => crown(t[0], t[1] + .8, t[2], 3.5 + ((i * .618) % 1) * 1.7))
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * 9; crown(Math.cos(a) * r, G + 33.5 - r * r * .085, Math.sin(a) * r, 4.4) }
  crown(bough[0], bough[1] + 1.4, bough[2], 3.6)
  // hanging moss curtains under the lower limbs
  tips.forEach((t, i) => { if (i % 2) return; for (let k = 0; k < 7; k++) { const x = t[0] * (.65 + p.r() * .3), z = t[2] * (.65 + p.r() * .3), y = t[1] - 1.2 - p.r() * 1.8; for (let j = 0; j < 3; j++) lf.card(X + x, y - j * .55, Z + z, .8, x * .1, .3, z * .1, L.ivy, [.22, .36, .13], .5) } })
  // lanterns in the boughs
  const cols = ['#ffb24d', '#ff9a5c', '#ffd27a', '#ffa96b']; for (let i = 0; i < 20; i++) { const t = tips[(i * 5) % 36], f = .45 + p.r() * .45, x = t[0] * f, z = t[2] * f, y = G + 12.6 + t[1] * 0 + p.r() * 2.5; if (Math.hypot(x, z) < 4.6) continue; const dr = 2 + p.r() * 5.4; paperLantern(p, x, y + 1, z, dr, .95 + p.r() * .5, cols[i % 4], dr > 5 ? .9 : 0) }
  // spiral stair from the ramp root to a lookout in the first fork
  const turns = 1.12, a0 = 2.1, N = 46, top = 11.3, step = (i: number) => { const t = i / N, a = a0 + t * turns * 6.2832, y = 3.75 + t * (top - 3.75), r = R(y) * 1.12 + .72; return { a, y, r, x: Math.cos(a) * r + Math.sin(y * .22) * .5, z: Math.sin(a) * r + Math.cos(y * .19) * .3 - .3 } }
  for (let i = 0; i <= N; i++) { const s = step(i); b.use('wood', ['#a08a6c', '#8f7a5f', '#b39b79'][i % 3], { moss: .16, v: .1 }); b.push(s.x, G + s.y - .05, s.z, -s.a); b.box(1.75, .11, .56, -.05, 0, 0, (b.r() - .5) * .1, 0, 0, .025, .012); b.use('bark', '#6a5a48'); b.beam([-.9, -.7, 0], [.55, -.06, 0], .09, .11); if (i % 4 === 0) { b.use('wood', '#7a6650', { moss: .2 }); b.box(.09, 1.05, .09, .76, .5, 0); const n = step(Math.min(N, i + 4)); b.pop(); b.use('cloth', '#c4b48e'); if (i < N - 3) { const ex = (q: typeof n): P3 => [Math.cos(q.a) * (q.r + .76) + q.x - Math.cos(q.a) * q.r, G + q.y + .92, Math.sin(q.a) * (q.r + .76) + q.z - Math.sin(q.a) * q.r]; const e0 = ex(s), e1 = ex(n), m = ex(step(i + 2)); b.tube(spline([e0, [m[0], m[1] - .12, m[2]], e1], 8), .025, 5, false) } b.push(s.x, G + s.y, s.z, -s.a) } b.pop(); if (i % 9 === 4) A.lantern(p, Math.cos(s.a) * (s.r - .75) + s.x - Math.cos(s.a) * s.r, G + s.y + 1.75, Math.sin(s.a) * (s.r - .75) + s.z - Math.sin(s.a) * s.r, .8, { power: .8 }) }
  for (let k = 0; k < 4; k++) { const pts: P3[] = []; for (let i = Math.floor(k * N / 4); i <= Math.floor((k + 1) * N / 4) + 1; i++) { const s = step(Math.min(N, i)); pts.push([s.x, G + s.y + .02, s.z]) } p.trail(pts, .95) }
  { const e = step(0), q = ramp[0]; p.trail([[q[0] + 1.2, G + 4.05, q[2] + 1.1], [q[0], G + 4.05, q[2] + .7], [e.x, G + 3.8, e.z]], 1.1); b.use('wood', '#a08a6c', { moss: .2 }); for (let i = 0; i < 7; i++) b.box(.3, .1, 1.7, -2.3 + i * .32, G + 3.92, 3.9 + Math.abs(i - 3) * -.05, .1 * (i - 3) * .3) }
  { const e = (i: number): P3 => { const q = step(i); return [q.x + Math.cos(q.a) * .84, G + q.y, q.z + Math.sin(q.a) * .84] }; p.rail(Array.from({ length: N - 3 }, (_, i) => e(i + 2)))
    // and from the lowest step down the ramp root: ropes, as long as there is a drop beside them
    p.rail(Array.from({ length: N - 3 }, (_, i) => { const q = step(i + 2); return [q.x - Math.cos(q.a) * .9, G + q.y, q.z - Math.sin(q.a) * .9] as P3 })) // and towards the trunk, where there is a gap a paw wide
    const q = ramp[0], way: P3[] = [[step(2).x, G + step(2).y, step(2).z], [step(1).x, G + step(1).y, step(1).z], [step(0).x, G + 3.8, step(0).z], [q[0], G + 4.05, q[2] + .7], [q[0] + 1.2, G + 4.05, q[2] + 1.1], ...ramp.slice(4, 23).map(q => [q[0], q[1] + .74 * Math.pow(1 - Math.min(1, Math.max(0, (q[0] + 1.6) / 15)), .75) + .18, q[2]] as P3)]
    for (const d of [-.9, .9]) { const line = A.beside(way, d).map((v, i) => { const r = Math.hypot(v[0], v[2]), near = r < Math.hypot(way[i][0], way[i][2]); return !near && v[0] > -1.5 && v[0] < .25 ? undefined /* straight on from the planks to the root, no corner cut */ : near && r < 4.7 || v[1] - gy(v[0], v[2]) < 1.2 ? null : v }).filter(v => v !== undefined), runs: P3[][] = [[]]; for (const v of line) v ? runs[runs.length - 1].push(v) : runs.push([]); for (const l of runs) if (l.length > 1) A.handrail(p, l, { rope: true, hop: true }) } }
  // lookout ring
  const ly = G + top; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; b.use('wood', ['#a08a6c', '#8f7a5f', '#b39b79'][i % 3], { moss: .1, v: .1 }); b.push(0, ly, 0, -a); b.box(2.9, .1, .76, 4.1, 0, 0, 0, 0, 0, .025, .012); if (i % 4 === 0) { b.box(.1, 1.1, .1, 5.42, .5, 0); b.use('bark', '#6a5a48', { moss: .2 }); b.beam([2.4, -2.1, 0], [5.2, -.08, 0], .16, .18) } b.pop() }
  const sd = step(N), gap = sd.a % 6.2832; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, d = Math.atan2(Math.sin(a - gap + .55), Math.cos(a - gap + .55)); if (Math.abs(d) < .3) continue; const a2 = (i + 1) / 40 * 6.2832; b.use('wood', '#7a6650', { moss: .1 }); p.rail([[Math.cos(a) * 5.46, ly, Math.sin(a) * 5.46], [Math.cos(a2) * 5.46, ly, Math.sin(a2) * 5.46]], { hop: true }); for (const q of [.5, 1.02]) b.beam([Math.cos(a) * 5.42, ly + q, Math.sin(a) * 5.42], [Math.cos(a2) * 5.42, ly + q, Math.sin(a2) * 5.42], .06, .08) }
  { const [wx, wz] = [p.ox + X, p.oz + Z]; ctx.spaces.world.platforms.add((x, z) => { const d = Math.hypot(x - wx, z - wz); return d < 5.55 && d > 2 ? ly + .06 : -Infinity }) }
  b.push(4.4, ly + .05, .6, -Math.PI / 2 + Math.PI); b.use('wood', '#8fa79a'); b.box(1.7, .07, .45, 0, .45, 0); for (const s of [-1, 1]) b.box(.1, .45, .4, s * .7, .22, 0); b.pop(); p.seat(4.4, ly + .52, .6, Math.PI / 2, 'Sit in the boughs'); p.lamp(3, ly + 2, 2, '#ffb560', .2, 1.2)
  // a small round door between the roots, with a light on
  { const a = .62; b.push(Math.cos(a) * 4.62, G + .05, Math.sin(a) * 4.62, Math.PI / 2 - a, -.12); A.door(p, 0, 0, .95, 1.4, '#3f6f5c'); A.lantern(p, .85, 1.35, .25, .55, { hang: true }); A.pot(p, -.85, 0, .5, .3, '#b5694a', '#f3c04e'); b.use('plain', '#c9574a'); b.box(.7, .02, .4, 0, .08, .75); b.pop(); const M = p.world(0, 0, 0); Object.assign(tuesday, { x: M.x, y: G, z: M.z, a, r: 4.62 }) }
  // the swing: ropes and board are one moving part, on a bough of its own. src/play/swing.ts swings it
  { const q = new Batch(5057), S = SWING, L = S.len; q.use('cloth', '#d8c69a'); for (const s of [-.36, .36]) { q.tube([[s, 0, 0], [s, -L * .5, 0], [s, -L + .3, 0], [s * .97, -L - .02, 0]], .026, 6, false); q.ball(.07, s * .97, -L - .06, 0, .8, 1) } q.use('wood', '#a0724a'); q.box(.9, .06, .36, 0, -L, 0, 0, 0, 0, .02, .008); q.use('cloth', '#c9574a'); q.box(.5, .035, .3, 0, -L + .045, 0, 0, 0, 0, .015)
    const m = q.mesh(uber); m.rotation.order = 'YXZ'; m.rotation.y = S.yaw; m.position.set(X + S.x, G + S.y, Z + S.z); swing.is = m; b.use('cloth', '#c4b48e'); for (const s of [-.36, .36]) { const x = S.x + Math.cos(S.yaw) * s, z = S.z - Math.sin(S.yaw) * s; for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10 * 6.2832; return [x + (k - 1.5) * .05, G + S.y + .3 + Math.cos(t) * .36, z + Math.sin(t) * .36] as P3 }), .028, 5, false) } }
  // offerings at the foot: candles, coins, small cairns
  for (let i = 0; i < 16; i++) { const a = .95 + p.r() * .75, r = 5.6 + p.r() * 1.2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = gy(x, z); if (i % 3) { b.use('plain', '#f2e8cf', { rough: .5 }); const h = .1 + p.r() * .2; b.cyl(.045, .042, h, x, y, z, 8, .01); b.use('glow', '#ffc46a', { em: -2.2 }); b.ball(.025, x, y + h + .035, z, 1.8, 1); p.lamp(x, y + h + .04, z, '#ffb050', .35, 0) } else for (let k = 0, yy = y; k < 4; k++) { const s = .16 - k * .03; b.use('stone', A.GREYSTONE[k], { moss: .2 }); b.blob(s, s * .5, s, x, yy + s * .45, z, { d: 2, cuts: 3 }); yy += s * .85 } }
  b.pop()
  for (let i = 0; i < 120; i++) { const a = p.r() * 6.283, r = 5 + p.r() * 11, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (Math.hypot(x, z) < 4 || pd(ctx, p.ox + x, p.oz + z) < 2.4 || toDoor(x, z) < 2) continue; const y = p.h(x, z) - .05, s = .9 + p.r() * .9, c = mix3([.1, .27, .08], [.32, .54, .13], p.r()); for (let k = 0; k < 3; k++) lf.card(x + (p.r() - .5) * .3, y, z + (p.r() - .5) * .3, s, 0, 1, 0, L.fern, c, .16, true) }
  // flat stones from the road to the round door, a lantern at either end of them, and a board with a cup on it
  A.flags(p, -8.6, 4, 4.6, 10.6, .5, (x, z) => { const d = toDoor(x, z); return d < .62 + .12 * Math.sin(x * 3 + z * 2) }, { moss: .2, up: .035, gap: .06 })
  for (const [x, z] of WAY) for (let k = 0; k < 2; k++) { const w = WAY[Math.min(WAY.length - 1, WAY.findIndex(q => q[0] === x) + 1)], X1 = p.ox + (k ? (x + w[0]) / 2 : x), Z1 = p.oz + (k ? (z + w[1]) / 2 : z); removeShrubs(X1, Z1, 2.1); clearGround(X1, Z1, 1.15) }
  { const x = 3.1, z = 8.5, y = p.h(x, z); b.use('wood', '#7a6650', { moss: .2 }); b.box(.11, 1.75, .11, x, y + .75, z, .2, .04, 0, .02); b.beam([x, y + 1.5, z], [x - .5, y + 1.56, z + .1], .06, .06); A.lantern(p, x + .02, y + 1.68, z, .62); b.push(x - .27, y + 1.22, z + .06, .75); b.use('cloth', '#c4b48e'); for (const e of [-.16, .16]) b.beam([e, .18, 0], [e, .32, 0], .014, .014); b.use('wood', '#e8d9b4', { v: .03 }); b.box(.52, .4, .045, 0, 0, 0, 0, 0, 0, .02)
    for (const e of [1, -1]) { b.use('plain', '#3f6f5c', { v: 0 }); b.box(.2, .13, .012, -.02, -.01, e * .026); b.box(.27, .02, .012, -.02, -.1, e * .026); b.box(.05, .02, .012, .1, .03, e * .026); b.box(.05, .02, .012, .1, -.04, e * .026); b.box(.02, .08, .012, .125, -.005, e * .026); b.use('plain', '#c9574a', { v: 0 }); for (const q of [-.07, 0, .06]) b.box(.012, .05, .012, q - .02, .1, e * .026, 0, 0, .25) } b.pop(); p.solo(x, z, .1) }
  petals.push([p.ox + X, G + .1, p.oz + Z, 17, 16, 90, '#b9cf52']); shafts.push([p.ox + X + 1, G, p.oz + Z + 4, 9, 6, 26])
  void am; for (let d = -8; d <= 9; d += 1.6) { const x = p.ox + X + SWING.x + Math.sin(SWING.yaw) * d, z = p.oz + Z + SWING.z + Math.cos(SWING.yaw) * d; if (Math.abs(d) < 5) clearGround(x, z, 1.3); removeShrubs(x, z, 2.2) }
  p.finish(); p.attach(swing.is!); return p
}
/** From the round door to the road, in the tree's own metres. */
const WAY: [number, number][] = [[-8.1, 4.7], [-5.4, 6.4], [-2.2, 8.5], [1.4, 9.6], [4.3, 9.7]]
const toDoor = (x: number, z: number) => { let d = 99; for (let i = 0; i < WAY.length - 1; i++) { const [a, c] = WAY[i], [e, f] = WAY[i + 1], t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (z - c) * (f - c)) / ((e - a) ** 2 + (f - c) ** 2))); d = Math.min(d, Math.hypot(x - a - t * (e - a), z - c - t * (f - c))) } return d }
const pd = (ctx: Ctx, x: number, z: number) => { void ctx; return pathDist(x, z) }
import { pathDist } from '../../world/layout.ts'

/** Fallen Giant: 30 m of hollow trunk lying beside the path. A garden has moved in along the top. */
/** The crest of the Fallen Giant in world metres, from the torn roots to the thin end. src/play/giant.ts walks it. */
export const giant: P3[] = []
export function fallenLog(ctx: Ctx) {
  const p = new Place(ctx, 'log', -66, -8, 606, 330), b = p.b, R0 = 1.95
  const A0: P3 = [16.5, 0, 6.5], B0: P3 = [-3.4, 0, -20.5], n = 40, L0 = Math.hypot(B0[0] - A0[0], B0[2] - A0[2]), ux = (B0[0] - A0[0]) / L0, uz = (B0[2] - A0[2]) / L0
  const cl = (t: number): P3 => { const x = A0[0] + ux * L0 * t + uz * Math.sin(t * 5) * .7, z = A0[2] + uz * L0 * t - ux * Math.sin(t * 5) * .7; return [x, 0, z] }
  const gs = Array.from({ length: n + 1 }, (_, i) => { const q = cl(i / n); return p.h(q[0], q[2]) }); for (let k = 0; k < 9; k++) for (let i = 1; i < n; i++) gs[i] = (gs[i - 1] + gs[i] * 2 + gs[i + 1]) / 4
  const rad = (t: number) => R0 * (1 - .38 * t), axis = Array.from({ length: n + 1 }, (_, i) => { const q = cl(i / n); return [q[0], gs[i] + rad(i / n) * .72, q[2]] as P3 })
  b.use('bark', '#7d6853', { moss: .6 }); b.tube(axis, (t, a) => rad(t) * (1 + .06 * Math.sin(a * 7 + t * 14) + .05 * n3(Math.cos(a) * 2, t * 16, Math.sin(a) * 2)), 26, false)
  // hollow, seen from the thick end
  b.use('bark', '#5a4736', { moss: .1 }); const inner = axis.slice(0, 15); { const k0 = b.idx.length; b.tube(inner, (t, a) => rad(t * .35) * .8 * (1 + .05 * Math.sin(a * 5)) * (1 - Math.max(0, t - .8) * 4.6), 20, false); for (let i = k0; i < b.idx.length; i += 3) { const t = b.idx[i]; b.idx[i] = b.idx[i + 1]; b.idx[i + 1] = t } }
  { b.use('wood', '#b89468', { moss: .12 }); const q = axis[0], k = b.pos.length / 3, sg = 26, fx = -ux, fz = -uz; for (let j = 0; j <= sg; j++) { const a = j / sg * 6.2832, c = Math.cos(a), s = Math.sin(a), j0 = .16 * n3(c * 3, 1, s * 3); for (const r of [rad(0) * .79, rad(0) * 1.02]) b.vert(q[0] + uz * s * r + fx * j0, q[1] + c * r, q[2] - ux * s * r + fz * j0, fx, 0, fz, r * 3, a * 3) } for (let j = 0; j < sg; j++) { const a = k + j * 2; b.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  // torn roots at the thick end
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832 + p.r() * .3, c = Math.cos(a), s = Math.sin(a), q = axis[0], r = rad(0), l = 1.4 + p.r() * 2.2; if (c < -.55) continue; const o: P3 = [q[0] + uz * s * r * .86, q[1] + c * r * .86, q[2] - ux * s * r * .86]; b.use('bark', '#6f5a46', { moss: .35 }); b.tube(spline([[o[0] + ux * 1.6, o[1], o[2] + uz * 1.6], o, [o[0] - ux * l * .4 + uz * s * l * .6, o[1] + c * l * .6, o[2] - uz * l * .4 - ux * s * l * .6], [o[0] - ux * l * .5 + uz * s * l + (p.r() - .5), o[1] + c * l * .8 + (p.r() - .5) * .8, o[2] - uz * l * .5 - ux * s * l]], 14), t => .36 * Math.pow(1 - t, .8) + .03, 8) }
  // a broken limb that props itself against the ground, and the way up
  { const q = axis[31], e: [number, number, number] = [q[0] - uz * 5.6 + ux * 2.4, 0, q[2] + ux * 5.6 + uz * 2.4]; e[1] = p.h(e[0], e[2]) - .2; const pts = spline([[q[0], q[1] + .35, q[2]], [q[0] - uz * 2 + ux, (q[1] + .75 + e[1]) / 2 + .55, q[2] + ux * 2 + uz], e], 12); b.use('bark', '#7d6853', { moss: .5 }); b.tube(pts, t => .62 - t * .16, 12); p.trail(pts.map((v, i) => [v[0], v[1] + .58 - i * .012, v[2]] as P3), .75) }
  const topY = (i: number) => axis[i][1] + rad(i / n) * .97; p.trail(axis.map((q, i) => [q[0], topY(i), q[2]] as P3), 1.15, .5); giant.push(...axis.map((q, i) => [p.ox + q[0], topY(i), p.oz + q[2]] as P3))
  for (let i = 1; i < n; i += 2) p.solid(axis[i][0], axis[i][2], rad(i / n) * .86, -99, axis[i][1] + rad(i / n) * .55)
  { const pts: P3[] = [cl(1.0), cl(1.12)].map((q, i) => [q[0], i ? p.h(q[0], q[2]) : topY(n), q[2]] as P3); p.trail(pts, .8); b.use('wood', '#a08a6c', { moss: .3 }); for (const s of [-.3, 0, .3]) b.beam([pts[0][0] - uz * s, pts[0][1] - .05, pts[0][2] + ux * s], [pts[1][0] - uz * s, pts[1][1], pts[1][2] + ux * s], .27, .08) }
  // the garden on top
  for (let i = 0; i < 150; i++) { const t = .03 + p.r() * .95, k = Math.min(n - 1, Math.floor(t * n)), q = axis[k], w = (p.r() < .5 ? -1 : 1) * (.55 + p.r() * .75) * rad(t) * .8, r = rad(t), y = q[1] + Math.sqrt(Math.max(0, r * r - w * w)) - .08, x = q[0] + uz * w, z = q[2] - ux * w, g = p.r(); const s = .45 + p.r() * .5; if (g < .5) for (let j = 0; j < 3; j++) p.l.card(x, y, z, s, uz * w * .3, 1, -ux * w * .3, L.fern, mix3([.06, .2, .06], [.25, .45, .1], p.r()), .16, true); else if (g < .72) p.l.clump(x, y + .1, z, .32, .22, .32, 9, .4, L.blossom, '#f3c6d6', '#fff3ea', .06, -.1); else if (g < .85) p.l.card(x, y, z, s * 1.1, 0, 1, 0, L.flower, [.55, .4, .8], .2, true); else toadstool(p, x, y, z, .2 + p.r() * .22, ['#d9803f', '#c7402f', '#e0b060'][i % 3]) }
  for (let i = 0; i < 34; i++) { const k = 2 + Math.floor(p.r() * (n - 4)), q = axis[k], s = p.r() < .5 ? 1 : -1, h = (p.r() - .35) * .9, r = rad(k / n), a = Math.asin(Math.min(.9, h)); shelf(p, q[0] + uz * s * Math.cos(a) * r * .98, q[1] + Math.sin(a) * r, q[2] - ux * s * Math.cos(a) * r * .98, Math.atan2(uz * s, -ux * s) + Math.PI, .16 + p.r() * .26, ['#d98a4a', '#e6b070', '#c06a3c'][i % 3]) }
  for (const [t, hgt] of [[.24, 3.2], [.55, 4.4], [.78, 2.8]] as const) { const q = axis[Math.round(t * n)], y = topY(Math.round(t * n)) - .1, sx = uz * .75, sz = -ux * .75; b.use('bark', '#8d7a62', { moss: .2 }); b.tube(spline([[q[0] + sx, y, q[2] + sz], [q[0] + sx + .15, y + hgt * .5, q[2] + sz], [q[0] + sx, y + hgt, q[2] + sz + .2]], 8), k => .1 * (1 - k * .7), 7); for (let j = 0; j < 4; j++) p.l.clump(q[0] + sx + (p.r() - .5) * 1.2, y + hgt * (.75 + j * .1), q[2] + sz + (p.r() - .5) * 1.2, .85, .7, .85, 50, .6, L.broad, '#2a5f38', '#b4d45c', .25, -.6) }
  // lantern, ladder of pegs, bench plank and a reading spot on the crown
  { const q = axis[17], y = topY(17); b.push(q[0], y, q[2], Math.atan2(-uz, ux)); b.use('cloth', '#b8566a'); b.box(1.3, .05, .9, 0, .03, .1, .1, 0, 0, .02); b.use('cloth', '#e9d9b0'); b.blob(.24, .1, .2, -.45, .12, .1, { amp: .06 }); b.use('plain', '#4d6f86'); b.box(.22, .05, .3, .3, .08, 0, .4); b.use('plain', '#c9a04a'); b.box(.22, .04, .3, .32, .125, .01, .2); b.pop(); p.seat(q[0], y + .08, q[2], Math.atan2(-uz, ux) + Math.PI, 'Sit on the giant'); }
  for (const i of [6, 26]) { const q = axis[i], y = topY(i); b.use('wood', '#6b503a', { moss: .2 }); const x = q[0] - uz * .8, z = q[2] + ux * .8; b.box(.09, 1.5, .09, x, y + .5, z, .3); A.lantern(p, x, y + 1.25, z, .8) }
  for (let i = 0; i < 60; i++) { const t = p.r(), k = Math.floor(t * n), q = axis[k], s = p.r() < .5 ? 1 : -1, w = rad(t) + .1 + p.r() * 1.1, x = q[0] + uz * w * s, z = q[2] - ux * w * s; if (pathDist(p.ox + x, p.oz + z) < 2.3) continue; const c = mix3([.1, .27, .08], [.32, .54, .13], p.r()), y = p.h(x, z) - .05; for (let j = 0; j < 3; j++) p.l.card(x, y, z, .9 + p.r() * .7, 0, 1, 0, L.fern, c, .16, true); if (i % 6 === 0) A.rock(p, x + .4 * s, z, .3 + p.r() * .4) }
  p.finish(); return p
}

/** Hushwood: the forest itself is the flora stream's. Ours: the light, a fox in stone, and a clearing worth finding. */
export function grove(ctx: Ctx) {
  const p = new Place(ctx, 'grove', -136, 22, 707, 200), b = p.b
  for (const [x, z, r, n] of [[4, -6, 10, 9], [-8, 10, 9, 7], [14, 9, 7, 5], [-14, -10, 8, 5]]) shafts.push([p.ox + x, p.h(x, z), p.oz + z, r, n, 24])
  petals.push([p.ox, p.h(0, 0), p.oz, 24, 9, 60, '#c9c25a'])
  // stone fox on a plinth, seven metres off the path
  const x = 6.5, z = -7.5, y = p.h(x, z); b.push(x, y, z, 2.45)
  for (const [w, h, yy] of [[2.2, .35, .05], [1.7, .4, .4], [1.35, .55, .85]]) { b.use('stone', '#9a9a8c', { moss: .55 }); b.box(w, h, w * .86, 0, yy, 0, (b.r() - .5) * .04, 0, 0, .06, .02) }
  b.push(0, 1.12, 0); const st = () => b.use('stone', '#a5a598', { moss: .36, v: .02 }); st(); b.blob(.36, .5, .42, 0, .42, -.05, { d: 6, amp: .03, fn: v => { if (v.y > 0) { v.x *= 1 - v.y * .5; v.z = v.z * (1 - v.y * .5) + v.y * .12 } } }); st(); b.blob(.3, .27, .27, 0, 1.06, .1, { d: 6, amp: .02 }); st(); b.blob(.12, .1, .22, 0, 1, .36, { d: 4, amp: 0, fn: v => { v.x *= 1 - Math.max(0, v.z) * 2 } }); for (const s of [-1, 1]) { st(); b.push(s * .17, 1.24, .04, 0, -.1, -s * .22); b.lathe([[.12, 0], [.09, .14], [0, .36]], 0, 0, 0, 8); b.pop(); st(); b.blob(.12, .3, .15, s * .2, .2, .22, { d: 3, amp: 0 }); st(); b.blob(.11, .07, .16, s * .17, .05, .34, { d: 3, amp: 0 }); b.use('stone', '#5c5c52'); b.ball(.026, s * .12, 1.09, .345, 1, 1) } st(); b.tube(spline([[.1, .1, -.35], [.5, .1, -.3], [.62, .15, .1], [.45, .14, .42]], 14), t => .05 + .15 * Math.sin(Math.min(1, t * 1.15) * 2.9), 10); b.pop()
  b.use('stone', '#8f8f84', { moss: .3 }); b.lathe([[0, .1], [.3, .1], [.36, .22], [.33, .24], [.26, .15], [0, .14]], 0, .05, 1.35, 16); b.pop(); p.solid(x, z, 1.2)
  for (let i = 0; i < 6; i++) { const a = 2.45 + (i - 2.5) * .5, X = x + Math.sin(a) * 2.4, Z = z + Math.cos(a) * 2.4; b.use('plain', '#f2e8cf'); const Y = p.h(X, Z), h = .12 + p.r() * .16; b.cyl(.05, .046, h, X, Y, Z, 8, .01); b.use('glow', '#ffc46a', { em: -2.2 }); b.ball(.028, X, Y + h + .035, Z, 1.8, 1); p.lamp(X, Y + h, Z, '#ffb050', .4, i === 2 ? .6 : 0) }
  // the bowl wants one particular thing, and has the stain to prove it
  const eyes = p.lamp(x + .14, y + 2.2, z - .1, '#ffd890', .9, .6, true); eyes.on = 0; p.movers.push(() => { eyes.on = found.has('fox') ? 1 : 0 })
  p.use(x + Math.sin(2.45) * 1.35, y + .5, z + Math.cos(2.45) * 1.35, 1.9, () => found.has('fox') ? 'Nod to the fox' : ctx.inventory.count('foxglove') ? 'Leave a foxglove' : 'Look in the bowl', () => {
    if (found.has('fox')) ctx.ui.toast('The fox does not nod back. It is not that you were expecting it.', { kind: 'info' })
    else if (ctx.inventory.count('foxglove')) { ctx.inventory.remove('foxglove'); reward(ctx, 'fox', 'ks-fox', p.world(x, y + 1.2, z), 'The candles lean in. When they straighten up, there is something in the bowl for you.'); ctx.inventory.add('amber', 1, p.world(x, y + 1, z)) }
    else ctx.ui.toast('Empty, but for a purple stain and one speckled petal, long dry.', { kind: 'info' }) })
  // toppled standing logs, ferns, big boulders with moss: a composed foreground
  for (const [X, Z, s] of [[-7, 4, 1.7], [-8.6, 5.6, 1.1], [9.8, -4.2, 1.3], [-4.6, -9, 1.5], [-13, 11, 1.4]]) if (pathDist(p.ox + X, p.oz + Z) > s + 2.3) A.rock(p, X, Z, s, { moss: .75 })
  // the big one by the path: bedded ledges, a split, moss only where rain sits, its foot well down in the litter. (The ferns here are flora's: see plantBags.)
  const crag = (X: number, Z: number, s: number, ry: number, col: string) => { const Y = p.h(X, Z), h = s * .98, sd = p.r() * 9
    b.use('stone', col, { moss: .3, v: .04 }); b.blob(s * 1.08, h, s * .92, X, Y + h * .22, Z, { d: 24, amp: .2, f: 1.25, cuts: 15, ry, fn: v => {
      const w = v.y + v.x * .26 + v.z * .1 + .07 * n3(v.x * 1.4, v.z * 1.4 + sd, 2), u = w / (s * .27) + sd, f = u - Math.floor(u), st = f < .16 ? 1 - f / .16 : 0, k = 1 - (.05 + .05 * (Math.floor(u) & 1)) * (1 - f) - .15 * st; v.x *= k; v.z *= k
      const c = Math.abs(v.x * .8 - v.z * .5 + .16 * n3(v.y * 2.2, v.z * 1.3, sd) * s - .22 * s) / s, g = Math.max(0, 1 - c / .05); v.y -= g * g * .16 * s * (v.y > 0 ? 1 : 0); v.x *= 1 - g * .06; v.z *= 1 - g * .06 } }); p.solid(X, Z, s * .86, -99, Y + h * 1.15) }
  crag(12, 8, 1.8, .7, '#8d8c80'); crag(10.1, 10.4, 1.05, 2.1, '#99968a')
  // what has split off it over the years
  for (let i = 0; i < 26; i++) { const o = i % 3 ? [12, 8, 1.75] : [10.1, 10.4, 1], a = p.r() * 6.28, d = o[2] * (.9 + p.r() * .5), X = o[0] + Math.cos(a) * d, Z = o[1] + Math.sin(a) * d, s = .07 + p.r() * p.r() * .3; if (pathDist(p.ox + X, p.oz + Z) > 2) A.rock(p, X, Z, s, { moss: .3, sink: .3, solid: false, h: .6 }) }
  for (let i = 0; i < 24; i++) { const a = p.r() * 6.28, r = 4 + p.r() * 13, X = Math.cos(a) * r, Z = Math.sin(a) * r; if (pathDist(p.ox + X, p.oz + Z) < 1.9) continue; toadstool(p, X, p.h(X, Z), Z, .2 + p.r() * .3, ['#d9803f', '#c7402f', '#e6c27a'][i % 3], { wild: true }) }
  p.finish(); return p
}
