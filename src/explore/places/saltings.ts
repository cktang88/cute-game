// The Saltings: a white headland with a lighthouse, a ring in the tide flat with a drowned stair in it, and the Makers' Tide Mirror on the shore.
import * as THREE from 'three'
import type { Collider, Ctx, Held } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { wideReady, tide as level } from '../../world/wide/ground.ts'
import { site as place } from '../../world/wide/plan.ts'
import { clearGround } from '../../world/flora/api.ts'
import { bench } from '../bench.ts'
import { Batch, mix3, n3, type P3, Place, land, rgb } from '../kit.ts'
import { L, poolMat, uber } from '../material.ts'
import { tone } from '../sound.ts'
import * as A from '../arch.ts'
import { annulus, bronze, carve, drum, GLASS, guard, horseshoe, PALE, studs } from '../makers.ts'
import { ease, forget, gaze, later, over, part } from '../mend.ts'
import { glows } from '../fx.ts'
import { tideMirror } from './tidemirror.ts'
import { ninthUp } from './water.ts'
import { lowWater, tideTable } from './lowwater.ts'
import { crabCave } from './crabcave.ts'
import { sealRock } from './sealrock.ts'
import { sandYacht } from './sandyacht.ts'
import { whaleBench } from './whalebench.ts'
import { grassBird } from './grassbird.ts'
import { pines } from './pines.ts'
import { northEdge } from './northedge.ts'
import { fingerposts } from './fingerposts.ts'
import { found, reward, state } from '../state.ts'
import { type Part, puzzle, use } from '../site.ts'

/** The middle of the bay's shore line, in the world. The sea lies south. */
export const SALT = { x: 40, z: 390 }
/** Where things stand, from SALT. `head`: top of the headland; `ring`: the drowned stair; `mirror`: the Work. */
export const HEAD = { x: -40, z: -6, y: 24 }, RING = { x: 6, z: 27, y: -.55 }, MIRROR = { x: 52, z: 6, y: 2 }
const T = state.tally, TAU = 6.28318, cl = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a: number, b: number, v: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** The sea stopped seven years ago with the tide out. The Mirror gives it back: two highs a day. */
export const sea = {
  /** stuck here until the Mirror is mended */ low: -1.3, high: 0,
  y: NaN, want: '' as '' | 'in' | 'out', k: 1, secs: 9,
  /** the first tide in seven years */ come(secs: number) { sea.k = 0; sea.secs = secs }, reset() { sea.want = ''; sea.k = 1; sea.y = NaN },
  /** where it would like to be */ aim: (ctx: Ctx) => !found.has('work-tide') || sea.want === 'out' ? sea.low : sea.want === 'in' ? sea.high : (sea.low + sea.high) / 2 * (1 - Math.sin(ctx.clock.hour / 24 * TAU * 2) * .98),
  update(ctx: Ctx, dt: number) { const a = sea.aim(ctx); if (Number.isNaN(sea.y)) { sea.y = a; return } if (sea.k < 1) { sea.k = Math.min(1, sea.k + dt / sea.secs); if (sea.k < .999) { sea.y += (sea.high - sea.y) * Math.min(1, dt * 2.6 / sea.secs * 2); return } } sea.y += Math.max(-.16 * dt, Math.min(.16 * dt, a - sea.y)) },
}
export const tide = (ctx: Ctx) => Number.isNaN(sea.y) ? sea.aim(ctx) : sea.y

/** Stand-in ground until world's is there. */
function ground(x: number, z: number) {
  const n = n3(x * .05, 1, z * .05), f = n3(x * .17, 4, z * .17) * .25; let h = 2.2 - sm(-14, 60, z + n * 7) * 5.75 + sm(-4, -40, z) * (3 + n * 2.6) + f * .5
  h += sm(-40, -120, z) * 10
  const d = Math.hypot((x - HEAD.x + 14) / 1.7, (z - HEAD.z + 16) / 1.25) + n3(x * .09, 2, z * .09) * 4 + n3(x * .3, 9, z * .3) * 1.1, k = 1 - sm(24, 30.5, d); h = h + (HEAD.y + n * .6 + f - h) * k
  const q = Math.hypot(x - HEAD.x, z - HEAD.z); h += (HEAD.y - h) * (1 - sm(8, 13, q)) * (k > .5 ? 1 : 0)
  for (const [c, r] of [[RING, 14], [MIRROR, 15]] as const) h += (c.y - h) * (1 - sm(r, r + 7, Math.hypot(x - c.x, z - c.z)))
  // the way up, round the back of the headland
  return h
}
export function saltings(ctx: Ctx) {
  // on world's own ground (?wide) the three stand where the land has made room for them
  const wide = wideReady(); if (wide) { SALT.x = SALT.z = 0; for (const [at, id] of [[HEAD, 'salt-light'], [RING, 'salt-stair'], [MIRROR, 'salt-mirror']] as const) { const q = place(id); Object.assign(at, { x: q.x, z: q.z, y: land.h(q.x, q.z) }) } }
  const lay = wide ? (c: Ctx) => { level.level = tide(c) } : bench(ctx, { ...SALT, r: 125, ground, sea: () => tide(ctx), col: (h, _x, _z, s) => s > 1.1 ? '#e6e2d3' : h > 4.5 ? s > .7 ? '#c9c79a' : '#7f9a55' : h > 1.6 ? '#cdbb86' : h > -.2 ? '#d9c79c' : '#a8936c' })
  lighthouse(ctx); stair(ctx); tideMirror(ctx); if (wide) { lowWater(ctx); crabCave(ctx); sealRock(ctx); sandYacht(ctx); whaleBench(ctx); grassBird(ctx); pines(ctx); northEdge(ctx); fingerposts(ctx) }
  const p = new Place(ctx, 'saltings', SALT.x, SALT.z, 8600, 1e9); p.movers.push((c, dt) => sea.update(c, dt), lay); p.finish()
  dev({ group: 'Go', label: 'The Saltings', find: 'sea lighthouse tide stair', actions: { Lighthouse: c => c.player.teleport(SALT.x + HEAD.x + 7, SALT.z + HEAD.z + 6, 2.6), Stair: c => c.player.teleport(SALT.x + RING.x, SALT.z + RING.z - 16, 0) } })
}

/**
 * The great light. It turns by clockwork, comes to rest at one bearing on every round for a short sentence, and goes on.
 * yaw: where it looks (radians, atan2(x, z)); gap: the bearing it waits at, over the flats to the fallen mirror; hold = true: it waits there when it comes to it, until let go.
 * found 'sa-light': somebody has stopped it there by hand.
 */
export const light = { yaw: 0, gap: 0, speed: 0, /** resting at the gap */ get waits() { return rest > 0 }, hold: false, /** seconds of a wait */ rests: 4,
  /** a paw or a wing on the wheel: it runs only while pushed */ hand: false, /** where a keeper stands to turn it, and beside the bench (world) */ wheel: new THREE.Vector3(), beside: new THREE.Vector3(), /** where the lamp is */ lamp: new THREE.Vector3(), /** go to the gap now, for a scene */ toGap: () => { light.yaw = light.gap - .5; rest = 0 } }
let rest = 0
/** White on white cliffs, a coral band, a stone stair wound round it, and a mirror that never stops turning: from the valley, a wink on the horizon. */
function lighthouse(ctx: Ctx) {
  const p = new Place(ctx, 'lighthouse', SALT.x + HEAD.x, SALT.z + HEAD.z, 8610, 900, 120), b = p.b, G = HEAD.y, H = 15.5, R0 = 3.1, R1 = 2.05, R = (y: number) => R0 + (R1 - R0) * Math.pow(y / H, .8)
  b.push(0, G, 0)
  clearGround(p.ox, p.oz, 5.6)
  // the Makers were here first: two worn rounds under the whitewash, the sign of Water on the seaward stone
  drum(b, 5.3, -.8, 1.15, { depth: .8, course: .55, len: 1.4, moss: .35 }); annulus(b, 2.6, 5.45, .42, .3, { n: 26, moss: .35 }); drum(b, 4.1, .3, .62, { depth: .8, course: .6, len: 1.2 }); annulus(b, 2.4, 4.2, .98, .26, { n: 20 })
  p.disc(0, 0, 5.4, G + .42); p.disc(0, 0, 4.2, G + .98); b.push(0, -.12, 5.36); b.use('stone', '#c9b98f', { moss: .1 }); b.box(1.5, 1.25, .2, 0, .02, -.03, 0, 0, 0, .05); b.push(0, .02, .09); carve(b, 'water', .5, 'cut', { w: .07 }); b.pop(); b.pop()
  // the tower
  const prof: [number, number][] = Array.from({ length: 13 }, (_, i) => [R(i / 12 * H), .9 + i / 12 * (H - .9)]); const band = (i: number) => i === 4 || i === 5 || i === 9 || i === 10
  for (let i = 0; i < 12; i++) { b.use('plaster', band(i) ? '#de8063' : '#f3eee0', { v: .02, moss: i ? .02 : .2 }); b.lathe([prof[i], prof[i + 1]], 0, 0, 0, 36) }
  p.solid(0, 0, R0 - .1, G - 2, G + H)
  // cornice, gallery and its rail
  b.use('stone', '#e4dcc6', { moss: .06 }); b.lathe([[R1 - .05, H - .9], [R1 + .15, H - .85], [R1 + .3, H - .55], [R1 + 1.1, H - .3], [R1 + 1.2, H - .22], [R1 + 1.2, H], [0, H]], 0, 0, 0, 36); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.push(Math.sin(a) * (R1 + .62), H - .62, Math.cos(a) * (R1 + .62), a); b.use('stone', '#dcd2b8'); b.box(.2, .42, .85, 0, 0, 0, .0, .32, 0, .04); b.pop() }
  const gr = R1 + 1.2; p.disc(0, 0, gr, G + H)
  // the stair: slabs let into the wall, one and a half times round, ending in a gap in the gallery rail
  const N = 52, turns = 1.62, a1 = 2.1, a0 = a1 - turns * TAU, sr = (y: number) => R(cl(y, 0, H)) + .72, at = (t: number): P3 => { const a = a0 + (a1 - a0) * t, y = .98 + (H - .98) * t; const r = sr(y) + sm(.9, 1, t) * (R1 + .72 - sr(y)); return [Math.sin(a) * r, y, Math.cos(a) * r] }
  for (let i = 0; i < N; i++) { const t = (i + .5) / N, q = at(t), a = a0 + (a1 - a0) * t, rr = Math.hypot(q[0], q[2]); b.use('stone', PALE[i % 6], { moss: .12, v: .06 }); b.push(q[0], q[1] - .02, q[2], a); b.box(turns * TAU * rr / N + .16, .2, 1.36, 0, 0, 0, 0, 0, 0, .04, .008); b.use('stone', '#cfc3a6'); b.box(.16, .3, .8, 0, -.2, -.2, 0, .35, 0, .03); b.pop() }
  const path = Array.from({ length: 79 }, (_, i) => { const q = at(i / 78); return [q[0], q[1] + G, q[2]] as P3 }); b.pop(); p.trail(path.map(q => [q[0], q[1] + .08, q[2]] as P3), .72); b.push(0, G, 0)
  const rail = Array.from({ length: 60 }, (_, i) => { const q = at(i / 59 * .965), r = Math.hypot(q[0], q[2]), k = (r + .62) / r; return [q[0] * k, q[1] + .1, q[2] * k] as P3 }); b.pop(); A.handrail(p, rail.map(q => [q[0], q[1] + G, q[2]] as P3), { gap: 1.5, rope: true })
  const end = Math.atan2(at(1)[0], at(1)[2]), galler = Array.from({ length: 40 }, (_, i) => { const a = end + .34 + (TAU - .62) * i / 39; return [Math.sin(a) * (gr - .12), G + H, Math.cos(a) * (gr - .12)] as P3 }); p.rail(galler, { hop: true }); b.push(0, G, 0)
  for (let i = 0; i < 40; i++) { const q = galler[i]; b.use('metal', '#39474a', { rough: .5 }); b.cyl(.022, .022, 1, q[0], H, q[2], 6); if (i) for (const [y, w] of [[.5, .016], [1, .034]]) { const o = galler[i - 1]; b.tube([[o[0], H + y, o[2]], [q[0], H + y, q[2]]], w, 6) } }
  // round the stair head, outside the last steps, from the stair's own rail to the gallery's: nobody runs out over the edge
  { const h0 = rail[59], g0 = galler[0], a2 = Math.atan2(h0[0], h0[2]), a3 = Math.atan2(g0[0], g0[2]), r2 = Math.hypot(h0[0], h0[2]), r3 = Math.hypot(g0[0], g0[2]), head = Array.from({ length: 9 }, (_, i) => { const k = i / 8, a = a2 + (a3 - a2) * k, r = k < 1 ? Math.max(r2, r3 + .24 * (1 - k ** 4)) : r3; return [Math.sin(a) * r, h0[1] + (H - h0[1]) * Math.min(1, k * 2), Math.cos(a) * r] as P3 }); p.rail(head.map(q => [q[0], q[1] + G, q[2]] as P3), { hop: true })
    head.forEach((q, i) => { b.use('metal', '#39474a', { rough: .5 }); b.cyl(.022, .022, 1, q[0], q[1], q[2], 6); if (i) for (const [y, w] of [[.5, .016], [1, .034]]) { const o = head[i - 1]; b.tube([[o[0], o[1] + y, o[2]], [q[0], q[1] + y, q[2]]], w, 6) } }) }
  // lantern room: bronze bars, a dome like a bell, a fish for a vane
  const LR = 1.42, LH = 2.9; b.use('plaster', '#f3eee0', { v: .02 }); b.lathe([[LR + .12, H], [LR + .12, H + .62], [LR + .2, H + .68], [LR + .2, H + .76], [0, H + .76]], 0, 0, 0, 30); p.solid(0, 0, LR + .1, G + H - .1, G + H + 6)
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.sin(a) * LR, z = Math.cos(a) * LR, a2 = a + TAU / 12, x2 = Math.sin(a2) * LR, z2 = Math.cos(a2) * LR; bronze(b, .25); b.cyl(.035, .035, LH, x, H + .74, z, 6); for (const y of [.8, 1.75, 2.7, 3.62]) b.tube([[x, H + y, z], [x2, H + y, z2]], .028, 6); p.g.push(0, G, 0); p.g.quad([x, H + .76, z], [x2, H + .76, z2], [x2, H + 3.62, z2], [x, H + 3.62, z]); p.g.pop() }
  for (const [k, c] of ['#3f7f78', '#4b8d84', '#356e69'].entries()) for (let i = k; i < 18; i += 3) { b.use('metal', c, { rough: .5 }); b.push(0, 0, 0, i / 18 * TAU); b.lathe([[LR + .34, H + 3.58], [LR + .3, H + 3.7], [LR + .02, H + 4.05], [LR - .5, H + 4.6], [.3, H + 4.98], [.16, H + 5.1]], 0, 0, 0, 3, 0, TAU / 18); b.pop() }
  b.use('metal', '#2f5f5b'); b.lathe([[LR - .1, H + 3.6], [LR + .36, H + 3.52], [LR + .36, H + 3.6], [LR, H + 3.7]], 0, 0, 0, 30); bronze(b, .8); b.lathe([[.17, H + 5.05], [.22, H + 5.12], [.1, H + 5.24], [.26, H + 5.45], [.3, H + 5.62], [.2, H + 5.82], [.03, H + 5.95], [.025, H + 7], [0, H + 7]], 0, 0, 0, 16); b.push(0, H + 6.75, 0, .7); b.blob(.62, .17, .05, .1, 0, 0, { d: 4, amp: 0 }); b.prism([[-.42, 0], [-.85, .24], [-.72, 0], [-.85, -.24]], .04); b.pop()
  // small windows up the stair, and a door the colour of the sea
  for (const [a, y] of [[-.5, 4.6], [1.9, 8.2], [4.2, 11.4]]) { b.push(Math.sin(a) * (R(y) - .02), y, Math.cos(a) * (R(y) - .02), a, -.07); A.win(p, 0, 0, .55, 1, { arch: true, frame: '#f6f0e2', cols: 2, rows: 3, stone: true }); b.pop() }
  b.push(Math.sin(.35) * (R0 - .06), .98, Math.cos(.35) * (R0 - .06), .35); A.door(p, 0, 0, 1.05, 2.15, '#2f7f8c', { glass: true }); b.pop(); b.push(Math.sin(.78) * (R0 + .05), .98, Math.cos(.78) * (R0 + .05), .78); A.lantern(p, 0, 2.1, .1, .8, { hang: true }); b.pop(); b.push(Math.sin(1.02) * (R0 + .02), 1.55 + .98 * 0, Math.cos(1.02) * (R0 + .02), 1.02); tideTable(p, ctx); b.pop()
  b.pop()
  // the mirror: a clockwork table, a lamp, two dishes back to back with a bull's eye of ringed glass before each
  const q = new Batch(8611); bronze(q, .5); q.lathe([[0, 0], [.62, 0], [.66, .06], [.66, .14], [.3, .2], [.14, .3], [.12, .62], [0, .62]], 0, 0, 0, 28); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; q.box(.09, .1, .07, Math.sin(a) * .68, .07, Math.cos(a) * .68, a) }
  // a bright finger that goes round over the sill with the lamp: where it meets the arrow, the light looks into the gap
  bronze(q, .8); q.tube(Array.from({ length: 41 }, (_, i) => [Math.sin(i / 40 * TAU) * (LR + .17), .7, Math.cos(i / 40 * TAU) * (LR + .17)] as P3), .018, 6, false); q.push(0, .7, LR + .2); q.use('glow', '#ffcf78', { em: -1.1, v: 0 }); q.prism([[0, -.33], [.13, 0], [-.13, 0]], .05); q.pop()
  const table = q.mesh(uber), o = new Batch(8612); table.position.set(0, G + H + .76, 0); p.attach(table)
  o.use('glow', '#ffdf9a', { em: 1.6, v: 0 }); o.blob(.13, .22, .13, 0, 0, 0, { d: 4, amp: 0 })
  for (const s of [0, Math.PI]) { const q = o; q.push(0, 0, 0, s); q.push(0, 0, -.28, 0, Math.PI / 2); q.use('plain', '#f7ecd0', { rough: .12, em: .12, v: 0 }); q.lathe([[.02, -.16], [.3, -.12], [.55, 0], [.78, .2], [.8, .22], [.55, .03], [.3, -.09], [.02, -.13]], 0, 0, 0, 30); q.pop()
    for (const r of [.2, .34, .47, .59, .7]) { q.use('glow', '#a8eadf', { em: .55, rough: .05, v: .02 }); q.tube(Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * TAU) * r, Math.cos(i / 32 * TAU) * r, .62 + r * r * .1] as P3), .042, 5, false) } q.ball(.13, 0, 0, .62, 1, 2); bronze(q, .5); q.tube(Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * TAU) * .79, Math.cos(i / 32 * TAU) * .79, .6] as P3), .035, 6, false); for (const x of [-.79, .79]) q.beam([x, 0, .6], [x * .9, 0, -.3], .05, .05); q.pop() }
  const lens = o.mesh(uber); lens.position.set(0, G + H + 2.04, 0); lens.rotation.order = 'YXZ'; p.attach(lens)
  // its light: two long soft fans at night, and by day a wink whenever a dish looks at you
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } }, vertexShader: 'varying float vL; varying vec3 vN2, vV; void main(){ vL = uv.y; vec4 e = modelViewMatrix*vec4(position,1.); vN2 = normalize(normalMatrix*normal); vV = normalize(-e.xyz); gl_Position = projectionMatrix*e; }', fragmentShader: 'varying float vL; varying vec3 vN2, vV; uniform float uK; void main(){ float f = pow(abs(dot(normalize(vN2), vV)), 1.6); gl_FragColor = vec4(vec3(1.,.86,.6)*f*pow(vL,2.2)*uK, 1.); }' })
  const cone = new THREE.CylinderGeometry(.6, 7.5, 95, 20, 1, true).translate(0, -47.5, 0).rotateX(-Math.PI / 2 + .02), beams = new THREE.Group(); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(cone, beamMat); m.rotation.y = s; m.castShadow = false; beams.add(m) } beams.position.set(0, G + H + 2.04, 0); beams.rotation.order = 'YXZ'; p.attach(beams)
  const wink = glows(2); p.attach(wink.mesh); wink.mesh.visible = true; const W = rgb('#fff3cf')
  // ---- it waits at one bearing, dips its head and looks over the flats at the mirror that fell on its face
  const mx = SALT.x + MIRROR.x - p.ox, mz = SALT.z + MIRROR.z - p.oz, mir = Math.hypot(mx, mz), DIP = Math.atan2(G + H + 2.04 - MIRROR.y - 4, mir), lampAt = p.world(0, G + H + 2.04, 0); light.gap = Math.atan2(mx, mz); light.lamp.copy(lampAt); light.yaw = light.gap - 2
  const toGap = () => ((light.gap - light.yaw) % TAU + TAU) % TAU, off = () => { const d = toGap(); return d > Math.PI ? d - TAU : d }
  // after the Mirror wakes it throws the light on, inland: at every wait a long pale beam stands over the south of the valley
  const inland = beamMat.clone(), far = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 30, 620, 20, 1, true).translate(0, -310, 0).rotateX(-Math.PI / 2), inland); far.position.set(mx, MIRROR.y + 7, mz); far.rotation.order = 'YXZ'; far.rotation.set(-.24, Math.atan2(44 - p.ox - mx, -22 - p.oz - mz), 0); far.frustumCulled = false; p.attach(far); let thrown = 0
  // and what comes back from the ninth lantern at home, over the lowest place in the hills between: one small light, low down
  const reply = new THREE.Vector3(); { const e = lampAt, dx = 60 - e.x, dz = -35 - e.z, D = Math.hypot(dx, dz); let up = -1; for (let t = 60; t < D; t += 6) up = Math.max(up, (land.h(e.x + dx * t / D, e.z + dz * t / D) + 1.5 - e.y) / t); reply.set(e.x + dx * 150 / D, e.y + (up + .012) * 150, e.z + dz * 150 / D) }
  let hum: Held | null = null, push = false, idle = 0, asked = 1, drive = 0, tock = 0
  const near = (d: number) => ctx.space.id === 'world' && ctx.player.position.distanceTo(lampAt) < d
  p.movers.push((c, dt) => {
    const d = toGap(), was = rest
    if (light.hand) { // tons of glass: slow to start, slow to stop, and a worn place it likes to settle in
      if (push && !(c.input.down('interact') && near(5))) push = false
      drive = push ? Math.min(1, drive + dt * 1.1) : 0; const e = off(), well = Math.abs(e) < .3; if (push) light.speed += (.55 * drive * (well ? .55 : 1) - light.speed) * Math.min(1, dt * 1.6); else if (well && Math.abs(light.speed) < .22) light.speed += (e * 2.2 - light.speed) * Math.min(1, dt * 4); else light.speed *= Math.exp(-dt * 2.4)
      light.yaw += light.speed * dt; const k = Math.floor(light.yaw / .16); if (k !== tock) { tock = k; if (!hum) c.audio.play('set', { at: lampAt, pitch: 1.5, volume: .3 }) }
      idle = push || light.hold ? 0 : idle + dt; if (!push && Math.abs(off()) < .02 && Math.abs(light.speed) < .05) { light.yaw = light.gap; light.speed = 0; if (!rest) { rest = 1; settled() } } else if (push) rest = 0
      if (idle > (rest ? 7 : 9) || !near(12)) { light.hand = false; if (rest) rest = .01 }
    } else if (rest > 0) { light.speed = 0; if (!light.hold && (rest -= dt) <= 0) { rest = 0; light.yaw = light.gap + 1e-3 } } else {
      const want = d < .5 ? .06 + .44 * Math.sqrt(d / .5) : .5; light.speed += (want - light.speed) * Math.min(1, dt * (want < light.speed ? 9 : .9)); if (light.speed * dt >= d) { light.yaw = light.gap; rest = light.rests } else light.yaw += light.speed * dt
    }
    if (rest > 0 && !was) { c.audio.play('set', { at: lampAt, pitch: .6, volume: .5 }); if (c.clock.night > .4 && near(110) && --asked <= 0) { asked = 4; c.audio.play('ask', { at: lampAt }) } } if (!near(130)) asked = 1
    if (near(26) !== !!hum) { if (hum) { hum.stop(); hum = null } else hum = c.audio.held('lens') }
    const a = light.yaw, dip = sm(.5, .02, Math.abs(off())) * DIP; table.rotation.y = lens.rotation.y = beams.rotation.y = a; lens.rotation.x = beams.rotation.x = dip; wheel.rotation.z = -a * 5
    beamMat.uniforms.uK.value = c.clock.night * .5; beams.visible = c.clock.night > .03; const cam = c.cam.camera.position, dx = cam.x - p.ox, dz = cam.z - p.oz, D = Math.hypot(dx, dz), k = Math.pow(Math.abs(Math.cos(Math.atan2(dx, dz) - a)), 60); wink.set(0, 0, G + H + 2.04, 0, 1.4 + D * .022 * (.3 + k), W, .25 * c.clock.night + k * (.5 + .5 * c.clock.night)); { const u = ninthUp(); wink.set(1, reply.x - p.ox, reply.y + u * 2.4, reply.z - p.oz, 1.5 + u * 1.2, W, near(60) ? Math.min(1, u * 1.6) * c.clock.night : 0) } wink.flush()
    hum?.set(Math.min(1, light.speed * 1.8), k); const up = found.has('work-tide') && rest > 0 ? 1 : 0; thrown += (up - thrown) * Math.min(1, dt * (up ? 1.6 : 1.1)); inland.uniforms.uK.value = thrown * c.clock.night * .75; far.visible = thrown * c.clock.night > .01
  })
  // ---- on the gallery: a brass wheel on the lantern's sill to turn it by, a worn pointer where it always stops, a bench for two, and the hatch down
  const out = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r], GA = light.gap, wa = GA + .95, sa = Math.atan2(60 - p.ox, -35 - p.oz) /* looks home, at the pier */, ha = GA + 1.9
  b.push(0, G + H, 0); for (let i = 0; i < 48; i++) { const a = GA + i / 48 * TAU, q = out(a, LR + .155); bronze(b, i ? .25 : .95); b.push(q[0], .77, q[1], a); b.box(i % 4 ? .02 : .035, .02, i % 4 ? .07 : .11, 0, 0, 0); b.pop() }
  { const q = out(GA, LR + .16); b.push(q[0], .78, q[1], GA); bronze(b, .95); b.prism([[-.13, 0], [.13, 0], [0, .3]], .05); b.push(0, -.38, .06); carve(b, 'water', .17, 'bronze', { w: .1 }); b.pop(); b.pop() }
  const wq = out(wa, LR + .3); b.push(wq[0], 0, wq[1], wa); bronze(b, .3); b.box(.2, .34, .24, 0, .86, -.05, 0, 0, 0, .03); b.cyl(.045, .045, .26, 0, .98, .08, 12); b.pop(); b.pop()
  const wb = new Batch(8613); bronze(wb, .8); wb.tube(Array.from({ length: 29 }, (_, i) => [Math.sin(i / 28 * TAU) * .36, Math.cos(i / 28 * TAU) * .36, 0] as P3), .028, 7, false); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; wb.beam([0, 0, 0], [Math.sin(a) * .35, Math.cos(a) * .35, 0], .03, .03) } wb.ball(.06, 0, 0, 0, 1, 2); wb.use('wood', '#8a5a34'); wb.tube([[0, .36, .02], [0, .36, .2]], .032, 7)
  const wheel = new THREE.Group(), wm = wb.mesh(uber); wheel.add(wm); const hold = new THREE.Group(); hold.position.set(wq[0] + Math.sin(wa) * .24, G + H + .98, wq[1] + Math.cos(wa) * .24); hold.rotation.y = wa; hold.add(wheel); p.attach(hold); light.wheel.copy(p.world(...((q => [q[0], G + H, q[1]]) (out(wa, gr - .55)) as P3)))
  const settled = () => {
    ctx.audio.play('set', { at: lampAt, pitch: .45 }); idle = 0; if (found.has('sa-light')) { if (!found.has('work-tide')) ctx.ui.toast('It always comes to rest here, and looks over the flats at the round thing in the sand.'); return }
    found.add('sa-light'); ctx.audio.play('done'); light.hold = true; const e = new THREE.Vector3(Math.sin(GA) * -3.4 + Math.cos(GA) * 1.5, 1.3, Math.cos(GA) * -3.4 - Math.sin(GA) * 1.5).add(lampAt); gaze(ctx, e, new THREE.Vector3(SALT.x + MIRROR.x, MIRROR.y + 2, SALT.z + MIRROR.z), 5.5, 38)
    later(.9, () => ctx.ui.toast('It stops here, on every round. Out on the flats, just where it looks, something large and round lies on its face.', { kind: 'good' })); later(7, () => { light.hold = false })
  }
  const push1 = p.use(...((q => [q[0], G + H + .6, q[1]]) (out(wa, LR + .6)) as P3), 1.7, () => light.hand ? (push ? null : rest ? null : 'Push it on (hold)') : 'Turn the great light (hold)', () => { if (!light.hand && !found.has('sa-light')) ctx.ui.toast('It is very heavy, and very willing. A bright finger goes round the sill with it. Let go when the finger meets the brass arrow.'); light.hand = push = true; drive = 0; rest = 0; idle = 0 }, 1); Object.defineProperty(push1, 'priority', { get: () => light.hand ? 3 : 1 }) // with a hand on the wheel nobody's talk comes before it
  // two can sit here, with the flats to the right and the whole way home on the left
  { const q = out(sa, 2.42), BY = G + H; b.push(q[0], BY, q[1], sa); b.use('wood', '#4f8f95', { v: .06, moss: .04 }); for (let i = 0; i < 3; i++) b.box(1.5, .05, .14, 0, .4, -.2 + i * .16, 0, 0, 0, .015); for (let i = 0; i < 2; i++) b.box(1.5, .13, .04, 0, .62 + i * .19, -.32 - i * .03, 0, 0, 0, .015); b.use('metal', '#39474a', { rough: .5 }); for (const x of [-.62, .62]) { b.box(.05, .4, .4, x, .2, -.05, 0, 0, 0, .01); b.beam([x, .4, -.28], [x, .9, -.38], .04, .04) } b.pop(); p.solo(q[0], q[1], .3, BY - .1, BY + .3)
    const side = (s: number): P3 => [q[0] + Math.cos(sa) * s, BY + .42, q[1] - Math.sin(sa) * s]; p.seat(...side(-.36), sa, 'Sit by the great light', 1.35); light.beside.copy(p.world(...side(.36))) }
  // the hatch
  const hq = out(ha, 2.3); b.push(hq[0], G + H, hq[1], ha); b.use('wood', '#7c5f42', { v: .08 }); for (let i = 0; i < 4; i++) b.box(.2, .05, .82, -.31 + i * .207, .02, 0, 0, 0, 0, .012); bronze(b, .6); b.box(.9, .03, .06, 0, .05, -.24); b.box(.9, .03, .06, 0, .05, .24); b.tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI) * .1, .05 + Math.sin(i / 12 * Math.PI) * .09, .1] as P3), .016, 5, false); b.pop()
  { const door = out(.35, R0 + 1.3), gal = out(ha + .35, 2.45), inside = () => { void import('../../house/index.ts').then(h => h.enterLighthouse(ctx, { door: { x: p.ox + door[0], z: p.oz + door[1], yaw: .35 }, gallery: { x: p.ox + gal[0], z: p.oz + gal[1], yaw: ha }, eye: { x: p.ox, y: Math.max(31.5, G + 6), z: p.oz, r: 4.2 } })) }
    p.use(...((q => [q[0], G + 1.9, q[1]]) (out(.35, R0 + .1)) as P3), 1.9, 'Go in', inside, 1); p.use(hq[0], G + H + .3, hq[1], 1.25, 'Go down inside', inside) }
  p.use(...((q => [q[0], G + H + .6, q[1]]) (out(GA - .1, gr - .5)) as P3), 1.1, 'Look out to sea', () => { const h = p.world(0, H + G + 1.6, 0); gaze(ctx, h.clone().add(new THREE.Vector3(3, 1.5, 5)), new THREE.Vector3(SALT.x + RING.x, 2, SALT.z + RING.z), 5, 40) }, -1)
  dev({ group: 'Valley', label: 'The great light', find: 'lighthouse lens gap pell gallery lamp', state: () => `${light.hand ? 'by hand' : 'clockwork'}, ${rest > 0 ? 'waiting' : `${(toGap() * 57.3).toFixed(0)} degrees from the gap`}, ${found.has('sa-light') ? 'stopped by hand once' : 'never stopped by hand'}`, actions: { Go: c => { c.player.teleport(light.wheel.x, light.wheel.z, wa + Math.PI); c.player.position.y = G + H + .05 }, 'To the gap': () => light.toGap(), 'Wait there': () => { light.hold = !light.hold }, Forget: () => { found.delete('sa-light') } } })
  cottage(p, 9.4, -3.6, -.5)
  // thrift and sea kale in the turf, a low wall to keep hats in
  A.dryWall(p, [[-6, 9], [-1, 10.4], [5, 10.2], [10, 7.6]], .7, { cols: PALE }); A.skirt(p, 0, 0, 5.6, 22, { fern: .1, flowers: ['#e87fa5', '#f3b2c8', '#f6f0e6'], size: .8 }); A.skirt(p, 9, -3, 5, 22, { fern: .15, flowers: ['#e87fa5', '#f3d36b', '#f6f0e6'] })
  p.finish()
}
/** The keeper's cottage: one room, one chimney, an upturned boat for a woodshed. */
function cottage(p: Place, x: number, z: number, yaw: number) {
  const b = p.b, G = p.h(x, z), W = 5.6, D = 4.2, H = 2.35; b.push(x, G, z, yaw); b.use('stone', '#c9b98f', { moss: .4 }); b.box(W + .3, .7, D + .3, 0, .02, 0, 0, 0, 0, .06); b.use('plaster', '#f1ebdb', { v: .02, moss: .06 }); b.box(W, H, D, 0, H / 2 + .2, 0, 0, 0, 0, .06); p.wall(0, 0, W / 2, D / 2, 0, -99, G + H + 1)
  A.gable(p, W, D, H + .2, .95, A.SLATE, { over: .4, side: .25, barge: '#e9e2d0', gableFill: undefined }); for (const s of [-1, 1]) { b.use('plaster', '#f1ebdb', { v: .02 }); b.push(s * (W / 2 - .12), H + .1, 0, s * Math.PI / 2); b.prism([[-D / 2, 0], [D / 2, 0], [0, D / 2 * .95 + .1]], .24); b.pop() }
  b.push(0, 0, D / 2 + .02); A.door(p, -.9, .3, .98, 2, '#d9674f', { round: false }); A.win(p, 1.2, .95, 1.05, 1.05, { frame: '#f6f0e2', shutter: '#2f7f8c', flowers: '#e87fa5', stone: true }); A.lantern(p, -1.75, 2, .12, .8, { hang: true }); b.pop()
  // the weather side: limewash worn off the corners, a small window, and a lean-to with the fishing things
  b.push(W / 2 + .02, 0, 0, Math.PI / 2); A.win(p, -.75, 1.15, .75, .8, { frame: '#f6f0e2', cols: 2, rows: 2, shutter: '#2f7f8c', stone: true }); b.use('stone', '#b7ab8d', { moss: .25 }); for (let i = 0; i < 9; i++) b.box(.3 + b.r() * .3, .2, .05, -1.9 + b.r() * .35, .5 + i * .22, .01, 0, 0, 0, .03, .02); A.lantern(p, .1, 2, .12, .7, { hang: true }); b.pop()
  b.push(-W / 2 + 1.4, 0, -D / 2 - .85); b.use('wood', '#8f8068', { moss: .15 }); for (let i = 0; i < 11; i++) { b.fresh(); b.box(.21, 1.75 + b.r() * .05, .05, -1.15 + i * .23, 1.05, -.8, 0, 0, (b.r() - .5) * .03, .01) } for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { b.fresh(); b.box(.05, 1.8 + i * .09, .21, s * 1.25, 1.05 + i * .045, -.72 + i * .24, 0, 0, 0, .01) } b.push(0, 2.32, 0, 0, -.42); for (let i = 0; i < 9; i++) { b.use('wood', i % 3 ? '#6d7f82' : '#5d7276', { moss: .3 }); b.box(.34, .06, 2.1, -1.3 + i * .325, (i % 2) * .03, 0, 0, 0, 0, .015) } b.pop(); b.pop(); p.wall(-W / 2 + 1.4, -D / 2 - .85, 1.3, .85, 0, -99, G + 2.2)
  b.push(0, 0, -D / 2 - .02, Math.PI); A.win(p, -1.5, 1.05, .8, .85, { frame: '#f6f0e2', cols: 2, rows: 2, stone: true }); b.pop(); A.chimney(p, W / 2 - .55, H + .6, 0, 2.1)
  // the boat, keel up, on two trestles against the wall
  b.push(-W / 2 - 1.5, .1, .2, .12); b.use('wood', '#3f8a94', { moss: .15 }); b.blob(.95, .85, 2, 0, .35, 0, { d: 7, amp: .01, fn: v => { if (v.y < 0) v.y *= .05; v.x *= 1 - Math.pow(Math.abs(v.z) / 2, 3) * .5 } }); b.use('wood', '#f0e6d0'); b.tube([[0, 1.16, -1.5], [0, 1.23, 0], [0, 1.16, 1.5]], .045, 6); p.solo(0, 0, 1.1, G - 1, G + 1.2); b.pop(); b.pop()
}

/**
 * The drowned stair. A round basin whose water follows a stone moon: push the moon up its rail and the water stands up in the ring, over the wall and all.
 * Six pillars float in it. A pin holds a pillar where it is. Pin each a little higher than the last, let the moon down, and there is a stair to the door in the tower.
 */
export const stairway = { n: 0, level: 0, pins: [] as (number | null)[], good: () => false, /** for tools: the moon and the water at a notch, at once */ set: (_n: number) => {} }
function stair(ctx: Ctx) {
  const p = new Place(ctx, 'tidestair', SALT.x + RING.x, SALT.z + RING.z, 8620, 420, 90), b = p.b, hb = new Batch(8619) /* the rail: too thin to be thinned out */, G = RING.y, RI = 8.5, RO = 10.1, RIM = 2.3, LAND = 1.3, F = .06, GOAL = 5.75, FLOATS = 1.5, STEP = .6, wl = (n: number) => .1 + STEP * n
  const tower = Math.PI + .2 /* where its door looks: at whoever comes from the shore */, off = (a: number) => Math.atan2(Math.sin(a - tower), Math.cos(a - tower)), tq = (x: number, y: number, z: number): P3 => [x * Math.cos(tower) + z * Math.sin(tower), y, z * Math.cos(tower) - x * Math.sin(tower)], PR = 4.75, pa = (i: number) => tower + .1 - (5 - i) * .72 - .62, NP = 6, order = [3, 0, 5, 2, 1, 4]; b.push(0, G, 0)
  const way = Math.PI + .35 // where one comes from the shore, up on to the rim
  // ---- the ring wall: outer face, inner face, coping; broken low on the sea side
  const dip = (a: number) => { const d = Math.abs(Math.atan2(Math.sin(a - .9), Math.cos(a - .9))); return d < .5 ? 0 : 0 }
  drum(b, RO, -1, RIM + .72, { depth: .75, course: .52, len: 1.25, tide: 1.9, moss: .3, keep: (a, y) => y < RIM + 1 - dip(a) }); drum(b, RI, -.3, RIM + .02, { depth: -.6, course: .52, len: 1.15, tide: 3.2, moss: .3 }); annulus(b, RI - .08, RO + .12, RIM, .3, { n: 44, moss: .35 })
  p.disc(0, 0, RI + .1, G + F); { const X = p.ox, Z = p.oz, f = (x: number, z: number) => { const d = Math.hypot(x - X, z - Z); return d > RI + .02 && d < RO + .06 ? G + RIM : -Infinity }; ctx.spaces.world.platforms.add(f) }
  for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * TAU; p.wall(Math.sin(a) * (RI + RO) / 2, Math.cos(a) * (RI + RO) / 2, RO * Math.PI / 40 + .02, (RO - RI) / 2 - .02, a, -99, G + RIM - .05) }
  // floor: rounds of pale and dark, and the sign, seen when the water is out
  for (const [r0, r1, n] of [[6.6, 8.4, 34], [4.4, 6.6, 26], [2, 4.4, 16]]) annulus(b, r0, r1, F, .2, { n, cols: r0 === 4.4 ? ['#8fa39a', '#9aaca2', '#86998f'] : PALE, moss: .4 })
  // outer steps up from the sand, inner steps down to the landing
  const flight = (r0: number, r1: number, a: number, y0: number, y1: number, w: number) => { const n = Math.round(Math.abs(y1 - y0) / .21); b.push(0, 0, 0, a); for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (y1 - y0) * (i + 1) / n, r = r0 + (r1 - r0) * t; b.use('stone', PALE[(i * 5) % 6], { moss: .3 }); b.box(w, .4, Math.abs(r1 - r0) / n + .1, (b.r() - .5) * .05, y - .2, r, (b.r() - .5) * .02, 0, 0, .05, .012) } p.deck(0, (r0 + r1) / 2, w / 2, Math.abs(r1 - r0) / 2 + .1, (_x, z) => G + y0 + (y1 - y0) * cl((z + (r0 + r1) / 2 - r0) / (r1 - r0))); b.pop() }
  flight(RO + 3.6, RO - .1, way, -.1, RIM, 3.2); for (const s of [-1, 1]) { b.push(0, 0, 0, way); b.use('stone', '#cdbf9c', { moss: .35 }); b.box(.55, 1.5, 1, s * 2, .3, RO + 3.1, 0, 0, 0, .07, .02); b.push(s * 2, .62, RO + 3.62); carve(b, 'water', .2, 'cut', { w: .09 }); b.pop(); p.wall(s * 2, RO + 3.1, .28, .5, 0, -99, G + 1.05); b.pop() }
  const la = pa(0) - .66; { b.push(0, 0, 0, la); b.use('stone', '#d3c4a0', { moss: .5 }); b.box(2.3, LAND + .3, 1.9, 0, (LAND - .3) / 2 - .02, RI - .95 + .2, 0, 0, 0, .07, .02); p.deck(0, RI - .75, 1.15, .95, G + LAND); b.pop(); flight(RI - .05, RI - .62, la, RIM, LAND, 1.7) }
  { // from the floor up to the landing, so that nobody is ever down there for good
    const a = la - .29; const pts: P3[] = Array.from({ length: 8 }, (_, i) => { const q = a - (7 - i) * .085; return [Math.sin(q) * (RI - .75), G + F + (LAND - F) * i / 7, Math.cos(q) * (RI - .75)] as P3 }); b.pop(); p.trail(pts, .7); b.push(0, G, 0); for (const [i, q] of pts.entries()) { b.use('stone', PALE[i % 6], { moss: .5 }); b.box(.68, .32, 1.3, q[0], q[1] - G - .16, q[2], a - (7 - i) * .085, 0, 0, .05, .01) } }
  // a kerb along both edges of the rim, open where the steps and the terrace are
  { const gaps: [number, number, number][] = [[1, way, 1.75 / RO], [1, way + .72, 1.6 / RO], [-1, la, .95 / RI]]; for (const e of [1, -1]) { const r = e > 0 ? RO + .04 : RI + .06, n = e > 0 ? 60 : 50, open = (a: number) => gaps.some(g => g[0] === e && Math.abs(Math.atan2(Math.sin(a - g[1]), Math.cos(a - g[1]))) < g[2]); let line: P3[] = []; const end = () => { if (line.length > 1) p.rail(line, { hop: true }); line = [] }
    for (let i = 0; i <= n * 2; i++) { const a = way + (e > 0 ? .3 : 0) + i / n * Math.PI; if (open(a)) { end(); continue } line.push([Math.sin(a) * r, G + RIM, Math.cos(a) * r]); if (i % 2 && !open(a - Math.PI / n) && !open(a + Math.PI / n)) { b.push(Math.sin(a) * r, RIM + .1, Math.cos(a) * r, a); b.use('stone', PALE[i % 6], { moss: .3, v: .06 }); b.box(TAU * r / n - .05, .24 + b.r() * .05, .2, 0, 0, 0, (b.r() - .5) * .04, 0, (b.r() - .5) * .03, .04, .012); b.pop() } } end() } }
  // rope and bronze up the outer steps, down to the landing, and round the terrace
  { const side = (a: number, x: number, q: [number, number][]) => q.map(([r, y]): P3 => [Math.cos(a) * x + Math.sin(a) * r, G + y, Math.cos(a) * r - Math.sin(a) * x]), arc = (r: number, a0: number, a1: number, y: number): P3[] => Array.from({ length: 5 }, (_, i) => { const a = a0 + (a1 - a0) * i / 4; return [Math.sin(a) * r, G + y, Math.cos(a) * r] }), t = way + .72, e = 1.42
    for (const s of [-1, 1]) { guard(p, side(way, s * 1.55, [[RO + 3.05, .28], [RO + .04, RIM]]), { base: G }); p.rail(arc(RO + .04, way + s * 1.5 / RO, way + s * 2.6 / RO, RIM), { hop: true })
      p.rail(arc(RI + .06, la + s * .84 / RI, la + s * 1.7 / RI, RIM), { hop: true }); guard(p, side(la, s * .84, [[RI + .06, RIM], [RI - .6, LAND]]), { base: G, gap: .8 }); p.rail(arc(RO + .04, t + s * e / RO, t + s * 2.6 / RO, RIM), { hop: true }) }
    guard(p, [...side(t, -e, [[RO + .04, RIM], [RO + 1.78, RIM]]), ...side(t, e, [[RO + 1.78, RIM], [RO + .04, RIM]])], { base: G }) }
  // ---- the tower in the middle, its crown long gone
  const TR = 2.15; drum(b, TR, -.3, 9.2, { depth: .55, course: .5, len: .95, tide: 4.4, moss: .3, keep: (a, y) => { const d = Math.abs(off(a)); if (d < .5 && y > GOAL + .3 && y < GOAL + 3) return false; return y < 7.6 + 1.7 * n3(Math.sin(a) * 1.2, 3, Math.cos(a) * 1.2) + (d < .9 ? 1.6 : 0) } }); b.use('ashlar', '#8f8468', { moss: .4 }); b.cyl(1.6, 1.6, GOAL + .3, 0, -.3, 0, 20); p.solo(0, 0, TR, G - 2, G + GOAL - .1); 
  // whoever swims up here at high water could catch the sill with their paws: not before the pillars are a stair
  p.solo(0, 0, TR + .78, G + GOAL - 1.5, G + GOAL - .07); { const c = p.last!, y1 = c.y1; p.movers.push(() => { c.y1 = stairway.good() ? -99 : y1 }) }
  annulus(b, 0, TR + .75, GOAL, .34, { n: 14, a0: tower - .75, a1: tower + .75 }); annulus(b, TR - .1, TR + .2, GOAL, .34, { n: 12, a0: tower + .75, a1: tower - .75 + TAU }); for (const s of [-1, 0, 1]) { const a = tower + s * .5; b.push(Math.sin(a) * (TR + .25), GOAL - .6, Math.cos(a) * (TR + .25), a); b.use('stone', '#bfb08c', { moss: .3 }); b.box(.3, .6, .7, 0, 0, 0, 0, .3, 0, .05); b.pop() }
  { const X = p.ox, Z = p.oz, y = G + GOAL; ctx.spaces.world.platforms.add((x, z) => { const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz); const lx = dx * Math.cos(tower) - dz * Math.sin(tower), lz = dx * Math.sin(tower) + dz * Math.cos(tower); return d < TR + .72 && Math.abs(off(Math.atan2(dx, dz))) < .78 || Math.abs(lx) < 1.5 && lz > -.2 && lz < 1.9 /* the doorway, wall to wall: beside its middle one fell into the tower */ ? y : -Infinity }); b.push(0, 0, 0, tower); for (const s of [-1, 1]) p.wall(s * 1.45, .75, .3, 1.15, 0, y - .2, y + 3.4); p.wall(0, -.35, 1.6, .3, 0, y - .2, y + 3.4) }
  // its sill has a rope as well; where the last pillar comes it is let down once the pillars are a stair
  { const r = TR + .64, y = G + GOAL, S = (a: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r] /* the frame looks where the door looks */, to = (s: number): P3 => [s * 1.5, y, 1.9], arc = (a0: number, a1: number) => Array.from({ length: 6 }, (_, i) => S(a0 + (a1 - a0) * i / 5)); guard(p, [...arc(-.18, .72), to(1)], { base: G }); p.rail([to(-1), S(-.76)], { hop: true })
    const was = new Set(ctx.spaces.world.colliders); p.rail(arc(-.76, -.18), { hop: true }); const gate = [...ctx.spaces.world.colliders].filter(c => !was.has(c)), y1 = gate.map(c => c.y1), rope = part(p, 8623.5, q => guard(p, arc(-.76, -.18), { b: q.b, base: G, solid: false, gap: 1.6 })); let open = false; p.movers.push(() => { const o = stairway.good(); if (o !== open) { open = o; rope.show(!o); gate.forEach((c, i) => { c.y1 = o ? -99 : y1[i] }) } }) }
  b.push(0, GOAL, 1.72); horseshoe(b, 1.75, 2.75, { depth: .75, th: .46, sign: 'water' }); b.pop()
  // in the door: a disc of bronze with the sign. Dull until somebody walks up to it
  b.push(0, GOAL + 1.42, .1); b.use('stone', '#8f8468'); b.box(2.2, 2.9, .3, 0, 0, -.12); bronze(b, .1); b.push(0, 0, .06, 0, Math.PI / 2); b.lathe([[0, 0], [.94, 0], [1, .05], [.98, .1], [.9, .1], [.86, .06], [0, .06]], 0, 0, 0, 40); b.pop(); b.pop()
  const dark = part(p, 8621, q => { q.b.push(0, GOAL + 1.42, .24); carve(q.b, 'water', .74, 'bronze', { w: .06 }); q.b.pop() }), lit = part(p, 8622, q => { q.b.push(0, GOAL + 1.42, .24); carve(q.b, 'water', .74, 'glass', { em: 1.1, w: .066 }); q.b.pop() }); b.pop()
  // ---- the rail for the moon: a quarter of a great hoop that once went all the way over
  const MR = 11.6, mBase = -1.25, ma = (k: number) => .16 + k * 1.33, hoop = (e: number, r = MR): P3 => { const h = Math.cos(e) * r; return [Math.sin(mBase) * h, Math.sin(e) * r + .4, Math.cos(mBase) * h] }
  for (let i = 0; i < 26; i++) { const e = i / 25 * 1.52, e2 = (i + 1) / 25 * 1.52; if (e2 > 1.56) break; bronze(hb, i % 5 ? .05 : .5); for (const s of [-.34, .34]) { const o: P3 = [Math.cos(mBase) * s, 0, -Math.sin(mBase) * s], A0 = hoop(e), B0 = hoop(e2); hb.beam([A0[0] + o[0], A0[1], A0[2] + o[2]], [B0[0] + o[0], B0[1], B0[2] + o[2]], .13, .2) } if (i % 3 === 0) { const q = hoop(e, MR + .02), o = [Math.cos(mBase) * .4, -Math.sin(mBase) * .4]; bronze(hb, .1); hb.beam([q[0] - o[0], q[1], q[2] - o[1]], [q[0] + o[0], q[1], q[2] + o[1]], .1, .1) } }
  { const m = hb.mesh(uber); m.position.y = G; p.attach(m) } p.fine = 2.2
  b.push(Math.sin(mBase) * (MR + .1), 0, Math.cos(mBase) * (MR + .1), mBase); b.use('stone', '#cdbf9c', { moss: .4 }); b.box(2.1, 3.2, 1.7, 0, .7, 0, 0, 0, 0, .1, .02); b.use('stone', '#d8cba9', { moss: .3 }); b.box(2.5, .35, 2.1, 0, 2.35, 0, 0, 0, 0, .06, .01); p.wall(0, 0, 1.2, 1, 0, -99, G + 2.5); b.pop()
  const mb = new Batch(8623); mb.use('glow', '#e9e6d6', { em: .1, v: .02, rough: .9 }); mb.blob(.95, .95, .95, 0, 0, 0, { d: 12, amp: .025, f: 2, fn: v => { for (const [x, y, z, r] of [[.5, .6, .6, .3], [-.4, .3, .85, .22], [.1, -.5, .85, .34], [-.8, -.1, .5, .2], [.9, .1, -.3, .3], [-.3, .8, -.5, .28]]) { const l = Math.hypot(x, y, z), d = Math.hypot(v.x - x / l * .95, v.y - y / l * .95, v.z - z / l * .95); if (d < r) v.multiplyScalar(1 - .07 * (1 - (d / r) ** 2)) } } }); bronze(mb, .5); mb.tube(Array.from({ length: 41 }, (_, i) => [Math.sin(i / 40 * TAU) * 1.03, Math.cos(i / 40 * TAU) * 1.03, 0] as P3), .06, 6, false)
  const moon = mb.mesh(uber); p.attach(moon)
  b.pop()
  // ---- the pillars
  const pil = Array.from({ length: NP }, (_, i) => { const q = new Batch(8630 + i), a = pa(i); drum(q, .78, -6, 5.75, { depth: .5, course: .57, len: 1.2, tide: 5, moss: .25 }); q.use('stone', '#ddd0b0', { moss: .25, v: .04 }); q.lathe([[0, -.28], [.84, -.28], [.9, -.22], [.9, -.05], [.85, 0], [0, 0]], 0, 0, 0, 28); q.push(0, .015, 0, a + Math.PI, -Math.PI / 2); bronze(q, .8); studs(q, i + 1, .2, .06); q.pop(); for (let k = 0; k < 4; k++) { q.push(0, 0, 0, k * Math.PI / 2 + a); bronze(q, .05); q.box(.1, 2.6, .06, 0, -1.6, .8); q.pop() }
    const m = q.mesh(uber); m.position.set(Math.sin(a) * PR, 0, Math.cos(a) * PR); m.rotation.y = 0; p.attach(m); const pt = p.world(Math.sin(a) * PR, 0, Math.cos(a) * PR), c: Collider = { kind: 'circle', x: pt.x, z: pt.z, r: .86, y0: -9, y1: 0 }; (c as any).noClimb = true; p.add(c); return { m, c, y: 0, x: pt.x, z: pt.z, glow: null as null | ReturnType<typeof part> } })
  for (const q of pil) ctx.spaces.world.platforms.add((x, z) => { const dx = x - q.x, dz = z - q.z; return dx * dx + dz * dz < .8 ? G + q.y : -Infinity })
  // ---- the water: a disc, and above the wall a side of its own
  const wt = new Batch(8640); wt.water = true; wt.use('plain', '#2f9ea6', { v: 0 }); { const c = wt.vert(0, 0, 0, 0, 1, 0, 0, 0), n = 56; for (let j = 0; j <= n; j++) { const a = j / n * TAU; for (const [q, f] of [[.86, 0], [1, .4]]) { wt.fl = [0, f]; wt.vert(Math.sin(a) * RI * q, 0, Math.cos(a) * RI * q, 0, 1, 0, 0, 0, 1) } if (j) { const e = c + j * 2; wt.idx.push(c, e - 1, e + 1, e - 1, e, e + 1, e + 1, e, e + 2) } } }
  const top = wt.mesh(poolMat, false, false); top.renderOrder = 2; p.attach(top)
  const sd = new Batch(8641); sd.water = true; sd.use('plain', '#47bfc2', { v: 0 }); { const n = 64, k = 5; for (let j = 0; j <= n; j++) for (let i = 0; i <= k; i++) { const a = j / n * TAU, v = i / k; sd.fl = [0, i === k ? .5 : i === 0 ? .35 : 0]; sd.vert(Math.sin(a) * (RI + .02), v, Math.cos(a) * (RI + .02), Math.sin(a), 0, Math.cos(a), a * 3, v * 2, .85 + v * .3); if (j && i) { const e = j * (k + 1) + i; sd.idx.push(e - k - 2, e - 1, e, e - k - 2, e, e - k - 1) } } }
  const side = sd.mesh(poolMat, false, false); side.renderOrder = 3; p.attach(side)
  { const sp = ctx.spaces.world, w0 = sp.waterAt, g = p.ox, h = p.oz; sp.waterAt = (x, z) => { const dx = x - g, dz = z - h; return dx * dx + dz * dz < RI * RI ? G + level : w0(x, z) } }
  // ---- what the hands do
  let level = wl(Math.min(7, T['sa-moon'] ?? 0)), moving = false; const n = () => Math.min(7, T['sa-moon'] ?? 0), pin = (i: number) => T['sa-p' + i] ? T['sa-p' + i] - 1 : null, topOf = (i: number) => { const k = pin(i); return k === null ? level + FLOATS : wl(k) + FLOATS }
  const rise = () => { let y = LAND; for (let i = 0; i < NP; i++) { const t = topOf(i); if (pin(i) === null || t - y > 1.35) return i; y = t } return GOAL - y > 1.35 ? NP - 1 : NP }
  /** what a pinned pillar is as a step of the stair: too high (1), too low (-1), or right (0); null while it floats */
  const fit = (i: number) => { const k = pin(i); if (k === null) return null; const o = i ? pin(i - 1) : null; if (k > i + 1 || i && o !== null && k > o + 2) return 1; return k < i - 1 || i === NP - 1 && k < i || o !== null && k <= o ? -1 : 0 }
  const right = () => rise() === NP ? NP : Array.from({ length: NP }, (_, i) => fit(i)).filter(q => q === 0).length
  stairway.good = () => rise() === NP; stairway.set = k => { T['sa-moon'] = k; level = wl(k) }
  const place = () => { stairway.level = level; stairway.n = n(); pil.forEach((q, i) => { q.y = topOf(i); q.m.position.y = G + q.y + (pin(i) === null ? Math.sin(ctx.time * 1.3 + i * 1.7) * .03 : 0); q.c.y1 = G + q.y - .05; q.c.y0 = G + q.y - 6 }); top.position.y = G + level; side.visible = level > RIM; side.scale.y = Math.max(.01, level - RIM); side.position.y = G + RIM; const e = ma((level - wl(0)) / (wl(7) - wl(0))), h = hoop(e); moon.position.set(h[0], G + h[1], h[2]); moon.rotation.set(0, mBase, -e * 2) }
  const go = (k: number) => { if (moving) return; moving = true; const a = level, z = wl(k), secs = k ? 1.9 : 3.4; T['sa-moon'] = k; const at = p.world(0, G + 2, 0); ctx.audio.play(k ? 'water' : 'splash', { at, pitch: .6 }); over(secs, t => { level = a + (z - a) * ease(t) }, () => { moving = false; level = z }) }
  /** not through the wall, from the sand */ let hinting = false; const upHere = () => hinting || ctx.player.position.y > G + RIM - .6
  /** the first times: a look at the pool while the moon goes up, so that one sees what follows it; and once more when a pin has been put in */
  const look = (k: number) => { const pinned = pil.some((_, i) => pin(i) !== null), key = pinned ? 'sa-seen-pin' : 'sa-seen', n = T[key] ?? 0; if (n >= (pinned ? 1 : 2) || found.has('sign-water')) return; T[key] = n + 1; gaze(ctx, p.world(Math.sin(ta + .55) * 13.5, G + 8.2, Math.cos(ta + .55) * 13.5), p.world(0, G + 1.8 + k * .3, 0), 2.7, 46); if (pinned) later(1.1, () => ctx.ui.toast('What is pinned stays. The others rise with the water.')) }
  const ta = way + .72, tw = (r: number, a: number, y: number): P3 => [Math.sin(a) * r, G + y, Math.cos(a) * r]
  // the terrace with the wheel, outside the rim
  b.push(0, G, 0, ta); b.use('stone', '#cdbf9c', { moss: .35 }); b.box(3, RIM + .7, 2, 0, (RIM - .7) / 2, RO + .85, 0, 0, 0, .08, .02); p.deck(0, RO + .85, 1.5, 1, G + RIM); p.wall(0, RO + .9, 1.5, .95, 0, -99, G + RIM - .06); b.use('stone', '#d8cba9', { moss: .2 }); b.box(.9, .95, .6, 0, RIM + .46, RO + 1.2, 0, 0, 0, .06, .01); p.wall(0, RO + 1.2, .45, .3, 0, G + RIM, G + RIM + 1); b.push(0, RIM + .5, RO + .89, Math.PI); carve(b, 'water', .27, 'bronze', { w: .08 }); b.pop(); b.pop()
  const wb = new Batch(8642); bronze(wb, .85); wb.tube(Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * TAU) * .46, 0, Math.cos(i / 32 * TAU) * .46] as P3), .045, 7, false); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; wb.beam([0, 0, 0], [Math.sin(a) * .46, 0, Math.cos(a) * .46], .04, .05); wb.ball(.065, Math.sin(a) * .56, .02, Math.cos(a) * .56, 1, 2) } wb.use('glow', '#e9e6d6', { em: .15, v: 0 }); wb.ball(.15, 0, .05, 0, .8, 3)
  const wheel = wb.mesh(uber), wp = tw(RO + 1.2, ta, RIM + 1.02); wheel.position.set(...wp); p.attach(wheel)
  const up = p.use(...tw(RO + 1.05, ta, RIM + .9), 1.7, () => moving || !upHere() ? null : n() < 7 ? 'Wind up the moon' : 'Let the moon go down', () => { const k = n() < 7 ? n() + 1 : 0, r0 = wheel.rotation.y; go(k); if (k) look(k); over(k ? 1.6 : 3.2, t => { wheel.rotation.y = r0 + (k ? 1.5 : -10.5) * ease(t) }) })
  const down = p.use(...tw(RO + .8, ta + .15, RIM + .5), .8, () => moving || !upHere() || !n() || n() === 7 ? null : 'Let the moon go down', () => { const r0 = wheel.rotation.y; go(0); over(3.2, t => { wheel.rotation.y = r0 - 1.5 * 7 * ease(t) }) })
  // the pins, on the rim either side of the wheel, each with its chain and its number
  const pins = order.map((i, k) => { const a = ta + [-.62, -.44, -.27, .27, .44, .62][k]; b.push(0, G, 0, a); b.use('stone', '#c9b98f', { moss: .2 }); b.box(.46, .62, .42, 0, RIM + .3, RO - .28, 0, 0, 0, .05, .01); b.push(0, RIM + .32, RO - .5, Math.PI); bronze(b, .85); studs(b, i + 1, .062, .026); b.pop(); p.solo(0, RO - .28, .26, G + RIM - .1, G + RIM + .6); b.pop()
    const q = new Batch(8650 + i); bronze(q, .7); q.cyl(.05, .05, .62, 0, -.3, 0, 8); q.tube(Array.from({ length: 17 }, (_, j) => [Math.sin(j / 16 * TAU) * .13, .44 + Math.cos(j / 16 * TAU) * .13, 0] as P3), .028, 6, false); const m = q.mesh(uber); m.position.set(...tw(RO - .28, a, RIM + .62)); m.rotation.y = a; p.attach(m)
    const pa0 = pa(i), foot = tw(PR + .8, pa0, F + .05), wallFoot = tw(RI - .1, a, F + .05), run: P3[] = [tw(RO - .5, a, RIM + .05), tw(RI + .02, a, RIM + .05), tw(RI - .1, a, RIM - .06), tw(RI - .1, a, 1.2), wallFoot, ...[.33, .66].map(t => [wallFoot[0] + (foot[0] - wallFoot[0]) * t, foot[1], wallFoot[2] + (foot[2] - wallFoot[2]) * t] as P3), foot]
    for (let s = 1; s < run.length; s++) { const u = run[s - 1], v = run[s], l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]), n = Math.max(1, Math.round(l / .17)); for (let j = 0; j < n; j++) { const t0 = (j - .12) / n, t1 = (j + 1.12) / n, w = j % 2 ? .034 : .016, h = j % 2 ? .016 : .034; b.use('metal', j % 2 ? '#7d8d7e' : '#66766b', { v: .06 }); b.beam([u[0] + (v[0] - u[0]) * t0, u[1] + (v[1] - u[1]) * t0, u[2] + (v[2] - u[2]) * t0], [u[0] + (v[0] - u[0]) * t1, u[1] + (v[1] - u[1]) * t1, u[2] + (v[2] - u[2]) * t1], w * 2, h * 2) } }
    const show = () => { m.position.y = G + RIM + .62 + (pin(i) === null ? .26 : 0) }; show()
    const usable = p.use(...tw(RO - .3, a, RIM + .8), .85, () => moving || !upHere() ? null : pin(i) === null ? `Pin pillar ${i + 1} here` : `Free pillar ${i + 1}`, () => { const was = topOf(i); T['sa-p' + i] = pin(i) === null ? n() + 1 : 0; const y0 = m.position.y, y1 = G + RIM + .62 + (pin(i) === null ? .26 : 0); ctx.audio.play(pin(i) === null ? 'place' : 'set', { at: p.world(...tw(RO, a, RIM)) }); over(.25, t => { m.position.y = y0 + (y1 - y0) * t }); void was
      const f = fit(i), nth = ['first', 'second', 'third', 'fourth', 'fifth', 'last'][i]; if (f === null) ctx.ui.toast(`Pillar ${i + 1} floats again.`); else { later(.3, () => tone(ctx, f ? 147 : 330 + 55 * i, f ? .5 : 1.4, .3)); ctx.ui.toast(f ? `Pillar ${i + 1} is held, but too ${f > 0 ? 'high' : 'low'} to be the ${nth} step.` : `Pillar ${i + 1} is held, and stands right for the ${nth} step.`, { kind: f ? 'info' : 'good' }) } }, 1)
    return { i, use: usable, m, show } })
  const byPillar = (i: number) => pins.find(q => q.i === i)!
  // ---- the disc
  const done = () => found.has('sign-water'); const disc = p.use(...tq(0, G + GOAL + .9, 1.35), 1.6, () => done() ? null : 'Put a paw on the disc', () => {
    if (!stairway.good()) { ctx.audio.play('set', { pitch: .5 }); ctx.ui.toast(`It hums, and the hum runs down the pillars as far as number ${rise() + 1}, and stops.`); return }
    found.add('sign-water'); ctx.audio.play('solved'); lit.show(true); dark.show(false); const at = p.world(...tq(0, G + GOAL + 1.4, 1.2)); reward(ctx, 'sa-stair', 'ks-tide', at, 'The sign of Water. You have seen it before, a long way from here.'); gaze(ctx, p.world(...tq(7, G + GOAL + 5, 12)), p.world(0, G + 4.5, 0), 5, 46) })
  const after = () => { lit.show(done()); dark.show(!done()) }; after(); let was = done()
  p.movers.push(c => { place(); if (was !== done()) { was = done(); after() } void c })
  // the hints know the next step from below as well, where the wheel and the pins have no prompt
  const parts: Part[] = ([
    { ...use(disc, () => rise() === NP && level < 1.4, 'There is a stair now. Go down the steps inside the wall to the landing, then hop from pillar to pillar, up to the disc in the tower.'), go: undefined },
    use(down, () => rise() === NP && n() > 1 && n() < 7, 'All six pillars stand like a stair. Let the moon go down, and the water goes with it.'), use(up, () => rise() === NP && n() === 7, 'All six pillars stand like a stair. Let the moon go down, and the water goes with it.'),
    ...Array.from({ length: NP }, (_, i) => use(byPillar(i).use, () => rise() === i && pin(i) === null && n() === i, () => `The pillars float. Put pin ${i + 1} in now, and pillar ${i + 1} stays at this height when the water moves on.`)),
    use(up, () => rise() < NP && n() < rise(), 'Wind the moon up one notch. The water follows it, and the pillars that are not pinned rise with the water.'),
    { ...use(up, () => rise() < NP && n() > rise(), 'The water is higher than the next pillar should stand. Let the moon go down, and begin with the lowest one.'), go: () => go(0) },
    ...Array.from({ length: NP }, (_, i) => use(byPillar(i).use, () => rise() === i && pin(i) !== null, `Pillar ${i + 1} is pinned too high to be the next step. Free it.`)),
  ] as Part[]).map((q, i) => ({ ...q, when: () => { hinting = true; try { return q.when() } finally { hinting = false } }, say: () => (i && !upHere() ? 'The steps lead up to the rim; the wheel and the pins are there. ' : '') + (typeof q.say === 'function' ? q.say() : q.say) }))
  puzzle({ id: 'tidestair', lead: 'p-tidestair', x: p.ox, z: p.oz, r: 13, from: () => p.world(Math.sin(way) * 17, G + 5.6, Math.cos(way) * 17), to: () => p.world(0, G + GOAL + 1, 0), done, over: done, key: () => rise() * 10 + n(), parts }, 'The drowned stair', () => [{ text: 'Make a stair of the six pillars', count: `${right()} of ${NP}`, done: rise() === NP || done(), at: { x: p.ox, z: p.oz } }, { text: 'Walk up to the disc in the tower', done: done(), at: { x: p.ox, z: p.oz } }])
  dev({ group: 'Puzzles', label: 'The drowned stair', find: 'tide pillars moon water sign saltings', state: () => done() ? 'Solved' : `${rise()} of ${NP} pillars right, moon at ${n()}`, actions: { Go: c => c.player.teleport(p.ox + Math.sin(way) * 16, p.oz + Math.cos(way) * 16, way + Math.PI), Reset: () => { forget('sa-'); found.delete('sign-water'); level = wl(0); pins.forEach(q => q.show()) }, Solve: () => { for (let i = 0; i < NP; i++) T['sa-p' + i] = i + 1; T['sa-moon'] = 0; level = wl(0); pins.forEach(q => q.show()) } } })
  p.finish()
}
