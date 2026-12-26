/**
 * The Grass Bird, on the plains between the valley and the coast: a swallow thirty metres across, combed into the standing grass, with one wing. On foot it is a few pale lanes and some stones;
 * from a kite, or from the crest, it is a bird. A wide grass comb stands where the wing should begin. Drag it from stone to stone as the other wing goes, and the grass stays down;
 * two of the stones belong to no wing. When it is whole the wind gets under it: a bird of seeds rises and combs a road from its beak to the bells of Kite Down (../windroad.ts; play's kite steps go three times as far on it).
 * `found`: gb-done. `state.tally`: gb-w, a bit for each of the four lanes of the wing.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { clearGround, restoreGround } from '../../world/flora/api.ts'
import { tramplers } from '../../world/trample.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { Batch, type P3, Place, spline } from '../kit.ts'
import { burst, ease, forget, gaze, job, later, part } from '../mend.ts'
import { puzzle } from '../site.ts'
import { tone } from '../sound.ts'
import { found, state } from '../state.ts'
import { windroad } from '../windroad.ts'

type V2 = [number, number]
const T = state.tally, CX = 269, CZ = 368, F: V2 = [-.65, .76], L: V2 = [.76, .65], HALF = .8
/** The bird's own measure (forward, left) in metres to the place's. */
const at = (u: number, v: number): V2 => [F[0] * u + L[0] * v, F[1] * u + L[1] * v]
/** Along one wing: shoulder, elbow, tip, crook, rump; and two stones that lie about. */
const NODES: V2[] = [[4.5, 2.2], [5.6, 8.2], [-4.5, 15], [-1.2, 7.8], [-3.6, 2.1]], STRAY: V2[] = [[11.5, 9.5], [-10, 9.5]], MID: V2[] = [[6, 5], [2.4, 12.2], [-1.7, 11.2], [-1.5, 4.7]]
const NOTE = [293.7, 370, 440, 554.4, 587.3], ALL = 15
const HUE = ['#e8daa0', '#dfce8a', '#eee2b2', '#d3c079', '#e4d6a4']

export function grassBird(ctx: Ctx) {
  if (!wideReady()) return
  const p = new Place(ctx, 'grassbird', CX, CZ, 9100, 420, 130), b = p.b, r = b.r, done = () => found.has('gb-done'), bits = () => T['gb-w'] ?? 0, whole = () => bits() === ALL, say = (m: string, good = false) => ctx.ui.toast(m, { kind: good ? 'good' : 'info' })
  /** A lane of grass combed flat: every blade lies the way the comb went, so it shows its broad pale side. */
  const lane = (q: Batch, pts: V2[], full: number, thick: number, taper = false) => {
    const way = spline(pts.map(([x, z]) => [x, 0, z] as P3), pts.length * 12), y = (x: number, z: number) => p.h(x, z); let last: P3[] | null = null
    for (let i = 1; i < way.length; i++) { const [x0, , z0] = way[i - 1], [x1, , z1] = way[i], l = Math.hypot(x1 - x0, z1 - z0); if (l < .01) continue; const half = taper ? full * Math.min(1, .12 + i / way.length * 6, .15 + (way.length - i) / way.length * 7) : full, fx = (x1 - x0) / l, fz = (z1 - z0) / l, sx = fz, sz = -fx
      q.use('plain', '#cdbd7c', { rough: 1, v: .06 }); const row = [-1, -.5, 0, .5, 1].map(k => { const w = half * k * .84 * (Math.abs(k) === 1 ? .84 + .24 * r() : 1), x = x1 + sx * w, z = z1 + sz * w; return [x, y(x, z) + (Math.abs(k) === 1 ? .015 : .05), z] as P3 }); if (last) for (let k = 0; k < 4; k++) q.quad(last[k], row[k], row[k + 1], last[k + 1]); last = row
      for (let n = Math.ceil(l * half * thick); n > 0; n--) { const t = r(), w = (r() * 2 - 1) * half * (r() < .2 ? 1.24 : 1.04), a = (r() - .5) * .5 + w / half * .16, len = .45 + .5 * r(), wd = .015 + .018 * r(), dx = fx * Math.cos(a) + sx * Math.sin(a), dz = fz * Math.cos(a) + sz * Math.sin(a), x = x0 + fx * l * t + sx * w, z = z0 + fz * l * t + sz * w, g = y(x, z), X = x + dx * len, Z = z + dz * len
        q.use('plain', HUE[Math.floor(r() * 5)], { rough: .75, v: .07 }); q.tri([x - dz * wd, g + .05, z + dx * wd], [X, y(X, Z) + .06 + .05 * r(), Z], [x + dz * wd, g + .05, z - dx * wd]) } } }
  const wingLane = (i: number, side: number): V2[] => [NODES[i], MID[i], NODES[i + 1]].map(([u, v]) => at(u, v * side))
  const sweep = (pts: V2[], f: (x: number, z: number, r: number) => void) => { for (const [x, , z] of spline(pts.map(([x, z]) => [x, 0, z] as P3), Math.ceil(pts.length * 9))) f(x + CX, z + CZ, HALF + .1) }
  // ---- what is there: the body with its forked tail, and the right wing
  const side: V2[] = [[12.4, .5], [11.6, 1.9], [9.4, 2.5], [6.8, 1.9], [4.5, 2.3], [-3.6, 2.2], [-9, 1.3], [-13, 2.6], [-17.5, 5.6]], BODY: V2[][] = [side, side.map(([u, v]) => [u, -v] as V2), [[-17.5, 5.6], [-14, 1.7], [-11.6, 0], [-14, -1.7], [-17.5, -5.6]]]
  part(p, 9109, k => { const b = k.b /* by themselves: the coarse levels would melt blades into sheets */; for (const l of BODY) { const w = l.map(q => at(...q)); lane(b, w, HALF * .8, 60); sweep(w, clearGround) } clearGround(CX + at(2.6, 0)[0], CZ + at(2.6, 0)[1], 1.7); lane(b, [at(11.8, 0), at(15.8, 0)], .55, 80); lane(b, [at(13.8, 0), at(16.6, 0)], .26, 90); sweep([at(11.8, 0), at(16.6, 0)], clearGround); for (let i = 0; i < 4; i++) { lane(b, wingLane(i, -1), HALF, 60); sweep(wingLane(i, -1), clearGround) } })
  // ---- white stones at every bend, on both sides, and two more
  const stone = (u: number, v: number, s: number) => { const [x, z] = at(u, v), y = p.h(x, z); b.push(x, y, z, r() * 6); b.use('stone', '#e9e4d6', { moss: .06, v: .04 }); b.blob(.36 * s, .56 * s, .3 * s, 0, .3 * s, 0, { d: 16, amp: .1, cuts: 5 }); b.use('stone', '#cfc8b6', { moss: .25 }); for (let k = 0; k < 4; k++) b.blob(.12, .08, .1, Math.cos(k * 1.7) * .4, .03, Math.sin(k * 1.7) * .4, { d: 3 }); b.pop(); p.solo(x, z, .32 * s); clearGround(x + CX, z + CZ, .7); return { x, y, z } }
  stone(10, 0, .9); NODES.forEach(([u, v], i) => stone(u, -v, i % 4 ? 1.15 : .8)); const spots = [...NODES, ...STRAY].map(([u, v], i) => stone(u, v, i % 4 || i > 4 ? 1.15 : .8))
  // the heart: a flat stone with a kite cut in it
  { const [x, z] = at(.6, 0), y = p.h(x, z); b.push(x, y, z, Math.atan2(-F[0], -F[1])); b.use('stone', '#ddd6c6', { moss: .08 }); b.blob(.62, .2, .5, 0, .1, 0, { d: 14, amp: .05, cuts: 3 }); b.use('stone', '#5c564c'); const on = (X: number, Z: number): P3 => [X, .115 + .2 * Math.sqrt(Math.max(0, 1 - (X / .62) ** 2 - (Z / .5) ** 2)), Z]; for (const l of [[[0, -.27], [.16, -.1], [0, .13], [-.16, -.1], [0, -.27]], [[0, -.27], [0, .13]], [[-.16, -.1], [.16, -.1]], [[0, .13], [.05, .19], [-.04, .25], [.02, .32]]]) b.tube(l.flatMap((q, i) => i ? [1, 2, 3, 4].map(k => on(l[i - 1][0] + (q[0] - l[i - 1][0]) * k / 4, l[i - 1][1] + (q[1] - l[i - 1][1]) * k / 4)) : [on(q[0], q[1])]), .013, 6); b.pop(); clearGround(x + CX, z + CZ, .8)
    p.use(x, y + .3, z, 1.5, () => done() ? 'Whistle for the bird' : 'Look at the flat stone', () => { if (done()) { if (fly < 0) { tone(ctx, 880, .5, .2); later(.35, () => tone(ctx, 1174.7, .9, .2)); later(1, () => { fly = 0 }) } } else say('A kite is cut in it, small and plain, and under it: Look down from up there.') }, 1) }
  // ---- the wing that is missing, in four lanes
  const wing = NODES.slice(1).map((_, i) => part(p, 9110 + i, k => { lane(k.b, wingLane(i, 1), HALF, 60) }))
  const road = part(p, 9120, k => { lane(k.b, windroad.pts.map(([x, z]) => [x - CX, z - CZ] as V2), windroad.half, 44, true) }), roadMesh = road.grp.children[0] as THREE.Mesh | undefined, blades = (roadMesh?.geometry.index?.count ?? 0) / 3
  const clearRoad = (k0: number, k1: number) => { const w = spline(windroad.pts.map(([x, z]) => [x, 0, z] as P3), 60); for (let i = Math.floor(k0 * 60); i <= Math.min(60, k1 * 60); i++) if (w[i]) clearGround(w[i][0], w[i][2], windroad.half + .3) }
  // ---- the comb: a bar with teeth, a long handle along +z, a red rag at its neck
  const comb = part(p, 9130, k => { const b = k.b; b.use('wood', '#b98a5a', { v: .06 }); b.beam([-.78, .02, 0], [.78, .02, 0], .1, .09); b.use('wood', '#a5764a'); for (let i = 0; i < 13; i++) b.tube([[-.72 + i * .12, .02, 0], [-.72 + i * .12, -.17, -.07]], t => .02 - .009 * t, 6); b.use('wood', '#cfa672', { v: .05 }); b.tube([[0, .03, 0], [0, .05, 1], [0, .03, 2.05]], .027, 8); for (const s of [-1, 1]) b.beam([.42 * s, .03, .02], [0, .045, .5], .035, .03)
    b.use('cloth', '#c4473a', { v: 0 }); b.tube([[-.05, .05, .56], [0, .09, .58], [.05, .05, .6], [0, .01, .58], [-.05, .05, .56]], .03, 7); b.box(.02, .34, .1, .09, -.12, .6, 0, 0, .25) }, new THREE.Vector3()), C = comb.grp, home = at(3.4, 4), head = new THREE.Object3D(), presser = { object: head, radius: .95, weight: 1 }
  p.attach(head); head.visible = false; const crook = new THREE.Vector3(), hx = new THREE.Vector3(), A = new THREE.Vector3(); let held = false, last = -1, touch = -1, away = 0
  const plant = (x: number, z: number) => { held = false; last = -1; tramplers.delete(presser); if (ctx.player.underArm === bear) ctx.player.underArm = null; C.position.set(x, p.h(x, z) + 1.95, z); C.rotation.set(Math.PI / 2 - .05, 0, .3, 'YXZ'); C.updateMatrixWorld(); take.position.set(x + CX, p.h(x, z) + 1, z + CZ); lift() }
  const bear = (m: THREE.Matrix4) => { crook.setFromMatrixPosition(m); if (!held) return; A.set(crook.x - CX, crook.y + .04, crook.z - CZ); C.position.copy(hx); C.rotation.set(0, 0, 0); C.updateMatrixWorld(); const dx = A.x - hx.x, dy = A.y - hx.y, dz = A.z - hx.z; C.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ'); C.updateMatrixWorld() }
  // ---- grass that lies down behind the comb for a while: a ring of single blades
  const CAP = 3600, blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-.024, 0, 0, 0, .05, .85, .024, 0, 0], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  const trail = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), CAP), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), O = new THREE.Vector3(), HC = HUE.map(h => new THREE.Color(h)); trail.count = 0; trail.frustumCulled = false; trail.receiveShadow = true; p.attach(trail); let laid = 0; const mark = new THREE.Vector3(1e9, 0, 0)
  for (let i = 0; i < CAP; i++) trail.setColorAt(i, HC[i % 5])
  const strew = (x: number, z: number, dx: number, dz: number) => { for (let n = 0; n < 16; n++) { const w = (r() * 2 - 1) * .78, t = r() * .35, X = x - dz * w - dx * t, Z = z + dx * w - dz * t, s = .5 + .5 * r(); Q.setFromEuler(E.set(-.02 - .1 * r(), Math.atan2(dx, dz) + (r() - .5) * .5, 0, 'YXZ')); trail.setMatrixAt(laid++ % CAP, M.compose(O.set(X, p.h(X, Z) + .06 + .06 * r(), Z), Q, S.set(s, s, s))) } trail.count = Math.min(CAP, laid); trail.instanceMatrix.needsUpdate = true }
  let rising: (() => void) | null = null
  /** What was drawn and is part of no wing gets up again. */
  const lift = () => { const n = trail.count; if (!n) return; rising?.(); laid = 0; const from = trail.instanceMatrix.array.slice(0, n * 16); let t = 0; rising = job(dt => { t += dt / 1.6; const k = 1 - ease(Math.min(1, t)); if (laid) return true; for (let i = 0; i < n; i++) for (const c of [0, 1, 2, 8, 9, 10]) trail.instanceMatrix.array[i * 16 + c] = from[i * 16 + c] * k; trail.instanceMatrix.needsUpdate = true; if (t < 1) return false; trail.count = 0; return true }) }
  // ---- a stone is passed
  const pass = (n: number) => { if (n === last) return; const was = last; last = n; const q = spots[n], v = new THREE.Vector3(q.x + CX, q.y + .7, q.z + CZ)
    if (n > 4) { tone(ctx, 138, .7, .3, 'stone'); if (was >= 0) { lift(); say('A dull knock. The grass gets up again behind you: this stone has no fellow on the other wing.') } last = -1; return }
    if (was < 0) { tone(ctx, NOTE[n], 1, .22, 'glass'); return }
    if (Math.abs(was - n) !== 1) { tone(ctx, 138, .7, .3, 'stone'); lift(); say('The grass gets up again behind you. On the other wing no lane goes from there to here.'); return }
    const i = Math.min(was, n); tone(ctx, NOTE[n], 1.6, .32, 'glass'); laid = 0; trail.count = 0; if (bits() >> i & 1) return
    T['gb-w'] = bits() | 1 << i; lay(); burst(ctx, v.x, v.y, v.z, { n: 18, col: '#f3e7b0' }); if (!whole()) { ctx.audio.play('nearer'); return } finish() }
  /** The wing is whole. The picture waits until they stand: whoever is still walking would miss it. */
  const finish = () => { plant(...at(-1.5, 0)); NOTE.forEach((f, i) => later(.3 + i * .16, () => tone(ctx, f, 2, .28, 'glass'))); let t = 0; job(dt => { t += dt; if (t < .9 || t < 6 && Math.hypot(ctx.input.move.x, ctx.input.move.y) > .3 || t < 6 && ctx.player.state !== 'idle') return false; if (found.has('gb-done')) return true
    found.add('gb-done'); gaze(ctx, W(-21, 7, 21), W(3, 0, 2), 6.4, 50); later(1.4, () => { fly = 0; ctx.audio.play('solved') }); later(6.4, () => { say('Two wings. The wind has got under it, and combs its way on towards the bells.', true); gaze(ctx, W(-12, 0, 13), W(34, 0, 3), 9, 52, { after: true }) }); return true }) }
  const W = (u: number, v: number, up: number) => { const [x, z] = at(u, v); return new THREE.Vector3(x + CX, p.h(x, z) + up, z + CZ) }
  // ---- the bird that rises: seeds, in the shape of the lanes. When it has gone the same seeds blow along the road
  const N = 560, seeds = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#d9b75a', emissiveIntensity: .5, roughness: .6 }), N), shape: { u: number; v: number; k: number; x: number; y: number; z: number }[] = []; seeds.frustumCulled = false; seeds.visible = false; p.attach(seeds)
  { const lines = [...BODY, ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => [NODES[i], MID[i], NODES[i + 1]].map(([u, v]) => [u, v * s] as V2)))].map(l => spline(l.map(([u, v]) => [u, 0, v] as P3), 40)); for (let i = 0; i < N; i++) { const l = lines[i % lines.length], q = l[Math.floor(r() * l.length)], u = q[0] + (r() - .5) * .9, v = q[2] + (r() - .5) * .9, [x, z] = at(u, v); shape.push({ u, v, k: r(), x, y: p.h(x, z), z }) } }
  const course = spline([[CX, 0, CZ], ...windroad.pts.map(([x, z]) => [x, 0, z] as P3), [198, 0, 449], [180, 0, 458]], 120), len = course.length - 1; let fly = -1, combed = 0
  const UP = 2.6, GO = 11, spot = (k: number, o: THREE.Vector3) => { const f = Math.min(len - .001, Math.max(0, k) * len), i = Math.floor(f), t = f - i, a = course[i], c = course[i + 1]; return o.set(a[0] + (c[0] - a[0]) * t, 0, a[2] + (c[2] - a[2]) * t) }, a0 = new THREE.Vector3(), a1 = new THREE.Vector3(); let seen = 0
  const soar = (dt: number) => { fly += dt; const k = Math.max(0, (fly - UP) / GO), rise = ease(Math.min(1, fly / UP)), kk = k * k * (1.6 - .6 * k); spot(kk, a0); spot(Math.min(1, kk + .02), a1); let fx = a1.x - a0.x, fz = a1.z - a0.z; const l = Math.hypot(fx, fz); if (l < .01) { fx = F[0]; fz = F[1] } else { fx /= l; fz /= l } const turn = Math.min(1, k * 6); fx = F[0] + (fx - F[0]) * turn; fz = F[1] + (fz - F[1]) * turn
      const g = p.h(a0.x - CX, a0.z - CZ), high = 5 + 3 * Math.sin(k * 5) + 22 * Math.max(0, k - .82), beat = Math.sin(fly * 5.2) * (.5 + .5 * Math.cos(fly * 1.1)), sc = 1 - .42 * rise, gone = Math.max(0, 1 - Math.max(0, k - .86) / .14)
      shape.forEach((q, i) => { const wide = Math.max(0, Math.abs(q.v) - 2), up = wide * beat * .32 * sc, e = Math.min(1, Math.max(0, rise * 1.5 - q.k * .5)), X = a0.x - CX + (fx * q.u + fz * q.v) * sc, Z = a0.z - CZ + (fz * q.u - fx * q.v) * sc, s = (.6 + q.k * .9) * gone * Math.min(1, fly * 3); O.set(q.x + (X - q.x) * e, q.y + .2 + (g + high + up - q.y) * e, q.z + (Z - q.z) * e); seeds.setMatrixAt(i, M.compose(O, Q.setFromEuler(E.set(q.k * 6 + fly * 3, q.k * 9, 0)), S.set(s, s, s))) }); seeds.count = N; seeds.instanceMatrix.needsUpdate = true; seeds.visible = true
      const c = Math.min(1, Math.max(0, (kk - .06) / .72)); if (c > combed && blades) { road.show(true); roadMesh!.geometry.setDrawRange(0, Math.floor(c * blades) * 3); clearRoad(combed, c); combed = c } if (kk > .8 && seen < 5) { if (kk > .8 + seen * .03) { tone(ctx, [440, 392, 330, 262, 196][seen], 2.4, Math.max(.05, .3 - Math.hypot(ctx.player.position.x - 206, ctx.player.position.z - 445) / 400), 'glass'); seen++ } }
      if (k >= 1) { fly = -1; seen = 0; seeds.visible = false; lay() } }
  const blow = (t: number) => { const n = 90; for (let i = 0; i < n; i++) { const q = shape[i], k = (q.k + t * .085 * (.8 + .4 * shape[i + 90].k)) % 1; spot(.06 + k * .76, a0); const w = (shape[i + 180].k - .5) * windroad.half * 1.7, x = a0.x - CX + w * .7, z = a0.z - CZ + w * .7, s = .3 * Math.sin(k * Math.PI) ** .5; seeds.setMatrixAt(i, M.compose(O.set(x, p.h(x, z) + .35 + .5 * q.k + .3 * Math.sin(t * 2 + q.k * 20), z), Q.setFromEuler(E.set(t * 3 + q.k * 6, q.k * 9, 0)), S.set(s, s, s * 1.8))) } seeds.count = n; seeds.instanceMatrix.needsUpdate = true; seeds.visible = true }
  // ---- taking and leaving the comb
  const take = p.use(home[0], p.h(...home) + 1, home[1], 2.2, () => done() ? null : held ? 'Stand the comb in the ground' : 'Take the grass comb', () => { if (held) { const f = ctx.player.yaw; plant(ctx.player.position.x - CX + Math.sin(f) * .8, ctx.player.position.z - CZ + Math.cos(f) * .8); ctx.audio.play('step-wood', { pitch: .8 }); return }
    void ctx.player.act('pull'); later(.35, () => { const P = ctx.player.position, f = ctx.player.yaw; held = true; last = -1; touch = -1; away = 0; if (Math.hypot(C.position.x - home[0], C.position.z - home[1]) < 1) pass(0) /* it stands at the shoulder: the wing begins here */; hx.set(P.x - CX - Math.sin(f) * 1.6, 0, P.z - CZ - Math.cos(f) * 1.6); hx.y = p.h(hx.x, hx.z) + .19; mark.copy(hx); tramplers.add(presser); ctx.player.underArm = bear; ctx.audio.play('rustle', { pitch: .8 }); if (!T['gb-took']) { T['gb-took'] = 1; say('Walk: the grass lies down behind the comb, pale as straw. Somebody has drawn with it here before, and did not finish.') } }) }, 1)
  const lay = () => { wing.forEach((w, i) => { const on = done() || !!(bits() >> i & 1); w.show(on); if (on) sweep(wingLane(i, 1), clearGround) }); windroad.open = done() && fly < 0; if (fly < 0) { road.show(done()); combed = done() ? 1 : 0; if (done()) { roadMesh?.geometry.setDrawRange(0, Infinity); clearRoad(0, 1) } } }
  plant(...home); lay(); let sig = ''
  p.movers.push((c, dt, far) => { const s = bits() + (done() ? 'd' : ''); if (s !== sig && fly < 0) { sig = s; lay() } if (fly >= 0) soar(dt); else if (done() && far < 190) blow(c.time); else seeds.visible = false
    if (!held) return; const P = c.player.position, x = P.x - CX, z = P.z - CZ; if (c.space.id !== 'world' || c.player.carried || c.player.state === 'swim' || Math.hypot(x, z) > 60) { if (Math.hypot(x, z) > 60) say('The comb belongs to the bird. You stand it back in its place.'); plant(...home); return }
    if (c.player.underArm !== bear) c.player.underArm = bear
    const dx = x - hx.x, dz = z - hx.z, d = Math.hypot(dx, dz) || 1, R = 1.72; if (d > R) { hx.x += dx / d * (d - R); hx.z += dz / d * (d - R) } const g = p.h(hx.x, hx.z), up = P.y - p.h(x, z); hx.y = g + .19 + Math.max(0, up - .3) * .8; head.position.set(hx.x, up > .8 ? -50 : g, hx.z); take.position.set(hx.x, hx.y + .2, hx.z) /* not in the middle of the picture, where a hand that turns the view would press it */
    const mx = hx.x - mark.x, mz = hx.z - mark.z, m = Math.hypot(mx, mz); if (m > .3 && up < .8) { if (m < 3) strew(hx.x, hx.z, mx / m, mz / m); mark.copy(hx); if ((away += m) > 1.5) { away = 0; c.audio.play('rustle', { at: head.getWorldPosition(A).clone(), volume: .35, pitch: .9 + r() * .2 }) } }
    // a stone counts when any of the long comb goes by it, paws, handle or bar; and once, until one has gone on
    if (up < .8) { const ex = x - hx.x, ez = z - hx.z, ll = ex * ex + ez * ez || 1; let n = -1; spots.forEach((q, i) => { const t = Math.min(1, Math.max(0, ((q.x - hx.x) * ex + (q.z - hx.z) * ez) / ll)); if (Math.hypot(q.x - hx.x - ex * t, q.z - hx.z - ez * t) < 1.6) n = i }); if (n >= 0 && n !== touch) pass(n); touch = n } })
  p.finish()
  // ---- in words
  const next = () => { const i = [0, 1, 2, 3].find(i => !(bits() >> i & 1)) ?? 0; return spots[last >= 0 && last < 5 ? [last + 1, last - 1].find(n => n >= 0 && n < 5 && !(bits() >> Math.min(n, last) & 1)) ?? i : i] }
  puzzle({ id: 'grassbird', x: CX, z: CZ, r: 21, from: () => W(-20, 5, 27), to: () => W(2, 0, 0), fov: 46, done, over: done, key: () => bits() * 2 + (held ? 1 : 0), riddle: 16, look: 'A bird with one wing', parts: [
    { at: () => take.position, when: () => !held && !done(), say: 'Pale lanes in the grass, and a wide comb standing among them. Take the comb.', mesh: () => C },
    { at: () => { const q = next(); return new THREE.Vector3(q.x + CX, q.y + .8, q.z + CZ) }, when: () => held, say: () => bits() ? 'That lane stays down. Go on along the wing, from stone to stone, as it goes on the other side.' : 'From above the lanes are a bird, and it has one wing. Drag the comb from the body out along the white stones and back, so that both wings are alike.' }] },
    'The bird in the grass', () => [{ text: 'Take the grass comb', done: held || done(), at: { x: take.position.x, z: take.position.z } }, { text: 'Comb the bird its other wing', count: `${[0, 1, 2, 3].filter(i => bits() >> i & 1).length} of 4`, done: done(), at: { x: CX, z: CZ } }])
  dev({ group: 'Puzzles', label: 'The Grass Bird', find: 'plains wing comb wind road kite', state: () => done() ? 'flies' : `${bits().toString(2)} of 1111`, actions: { Go: c => { const [x, z] = at(6.5, 5.5); c.player.teleport(x + CX, z + CZ, 2.4) }, 'One lane to go': () => { T['gb-w'] = 7; found.delete('gb-done') }, Solve: () => { T['gb-w'] = ALL; found.add('gb-done') }, 'Fly': () => { found.add('gb-done'); fly = 0; combed = 0 }, Reset: () => { forget('gb-'); found.delete('kn-grassbird'); for (let i = 0; i < 4; i++) sweep(wingLane(i, 1), restoreGround); for (const [x, z] of windroad.pts) restoreGround(x, z, 8); plant(...home); lay() } } })
}
