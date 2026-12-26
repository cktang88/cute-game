/**
 * Seal Rock, in the Saltings: six seals who copy what you do. Jump, and one after another they jump; sit down, and they lie like bananas; turn round, and they roll over.
 * When they have copied two things the smallest one does something itself, and waits. Copy it three times and it lets you have its pebble.
 * `found`: sr-seen, sr-copy, sr-home. `state.tally`: sr-did (bits of what they have copied), sr-n (how often the small one was copied).
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { leads, type Step } from '../../core/leads.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { clearGround } from '../../world/flora/api.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import * as A from '../arch.ts'
import { Batch, type P3, Place, n3 } from '../kit.ts'
import { uber } from '../material.ts'
import { burst, forget } from '../mend.ts'
import { site } from '../site.ts'
import { tone } from '../sound.ts'
import { found, reward, state } from '../state.ts'

const TAU = Math.PI * 2, T = state.tally, ss = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
type Deed = 'hop' | 'lie' | 'roll'
const DEEDS: Deed[] = ['hop', 'roll', 'lie'], MID = .2, L = 1.62, NS = 40

/** One seal at rest, nose towards +z, belly on the ground. Its spine is bent afterwards, corner by corner. */
function rest(coat: string, belly: string, seed: number): THREE.BufferGeometry {
  const b = new Batch(8950 + seed), P: [number, number, number, number][] = [[0, .035, .03, .1], [.05, .075, .05, .1], [.12, .11, .085, .11], [.24, .165, .145, .155], [.38, .225, .2, .2], [.52, .255, .235, .235], [.63, .25, .24, .245], [.72, .205, .205, .25], [.79, .165, .17, .265], [.84, .158, .162, .29], [.89, .155, .155, .305], [.93, .13, .13, .305], [.965, .092, .088, .29], [.99, .062, .055, .28], [1, .004, .004, .278]]
  const at = (t: number, k: number) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], c = P[i + 1], u = (t - a[0]) / (c[0] - a[0]), q = P[Math.max(0, i - 1)][k], r = P[Math.min(P.length - 1, i + 2)][k], v = a[k], w = c[k]; return Math.max(.003, v + .5 * u * (w - q + u * (2 * q - 5 * v + 4 * w - r + u * (3 * (v - w) + r - q)))) }
  const skin = (t: number, a: number): P3 => { const y = Math.sin(a), low = y < 0 ? .86 : 1; return [Math.cos(a) * at(t, 1), at(t, 3) + y * at(t, 2) * low, (t - .5) * L] }, NT = 44, NA = 22
  b.use('plain', '#ffffff', { rough: .34, v: 0 }); const k = b.pos.length / 3; for (let i = 0; i <= NT; i++) for (let j = 0; j <= NA; j++) { const t = i / NT, a = j / NA * TAU, p = skin(t, a), u = skin(Math.min(1, t + .004), a), v = skin(Math.max(0, t - .004), a), w = skin(t, a + .02), X = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], Y = [w[0] - p[0], w[1] - p[1], w[2] - p[2]]; b.vert(p[0], p[1], p[2], Y[1] * X[2] - Y[2] * X[1], Y[2] * X[0] - Y[0] * X[2], Y[0] * X[1] - Y[1] * X[0], a, t * 3) }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NA; j++) { const q = k + i * (NA + 1) + j; b.idx.push(q, q + 1, q + NA + 1, q + 1, q + NA + 2, q + NA + 1) } const end = b.pos.length / 3
  // hind flippers like two hands laid together, fore flippers with nails, a muzzle with whiskers, eyes that take up most of the face
  b.use('plain', '#ffffff', { rough: .4, v: .04 }); for (const e of [-1, 1]) { b.push(e * .045, .1, -L / 2 + .02, e * -.24, .1); b.blob(.05, .022, .15, 0, 0, -.1, { d: 5, amp: .03, fn: v => { if (v.z < 0) v.x *= 1 - v.z * .75 } }); b.pop(); b.push(e * .225, .115, .17, e * .95, .1, e * -.5); b.blob(.062, .024, .15, 0, 0, .06, { d: 5, amp: .03 }); b.pop() } const fin = b.pos.length / 3
  b.use('plain', belly, { rough: .4, v: 0 }); for (const e of [-1, 1]) b.blob(.044, .036, .05, e * .034, .268, .775, { d: 4, amp: .02 }); b.blob(.03, .022, .036, 0, .243, .76, { d: 4, amp: 0 }); const pad = b.pos.length / 3
  b.use('plain', '#17161a', { rough: .08, v: 0 }); for (const e of [-1, 1]) b.blob(.034, .036, .024, e * .083, .338, .692, { d: 5, amp: 0, ry: e * .62 }); b.use('plain', '#2a2628', { rough: .25, v: 0 }); b.blob(.024, .016, .014, 0, .3, .818, { d: 4, amp: 0 }); b.use('plain', '#ffffff', { rough: .1, v: 0 }); for (const e of [-1, 1]) b.ball(.007, e * .089, .352, .712, 1, 1)
  b.use('plain', '#efe6d6', { rough: .4, v: 0 }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.tube([[e * .055, .278 - i * .008, .79 - i * .008], [e * .11, .28 - i * .016, .81 - i * .02], [e * .165, .262 - i * .026, .8 - i * .036]], t => .0022 * (1 - t * .7), 3, false)
  const g = b.mesh(uber).geometry.clone(), C = g.attributes.color, Q = g.attributes.position, c1 = new THREE.Color(coat), c2 = new THREE.Color(belly), c = new THREE.Color(), dark = c1.clone().multiplyScalar(.42)
  for (let i = 0; i < C.count; i++) { if (i >= fin) { if (i >= pad) continue; continue } const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), up = i < end ? ss(.08, .27, y) : .75, s = ss(.16, .34, n3(x * 9 + seed * 7, y * 9, z * 7)) * .75 * up; c.copy(c2).lerp(c1, up).lerp(dark, s); C.setXYZ(i, c.r, c.g, c.b) }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .4, 0), 1.6); return g
}

interface Seal { m: THREE.Mesh; o: THREE.Group; at: Float32Array; nor: Float32Array; x: number; z: number; y: number; yaw: number; size: number; H: number; Tl: number; Y: number; deed: Deed | null; t: number; wait: number; hold: boolean; ph: number }
const tab = Array.from({ length: NS + 1 }, () => new Float32Array(9)) // middle, then sines and cosines of pitch and turn
/** Head up by H, tail up by B, head to the side by Y, all in radians. */
function bend(s: Seal, H: number, B: number, Y: number) {
  const m0 = Math.round(NS * .46), th = (u: number) => H * 1.12 * (ss(.6, .8, u) - .74 * ss(.8, .92, u)) - B * ss(.34, .03, u) /* chest and belly stay on the ground */, ps = (u: number) => Y * ss(.56, .92, u), put = (i: number, x: number, y: number, z: number) => { const u = i / NS, a = th(u), c = ps(u), q = tab[i]; q[0] = x; q[1] = y; q[2] = z; q[3] = Math.sin(a); q[4] = Math.cos(a); q[5] = Math.sin(c); q[6] = Math.cos(c) }, d = L / NS
  let x = 0, y = MID, z = (.46 - .5) * L; put(m0, x, y, z); for (let i = m0 + 1; i <= NS; i++) { const u = (i - .5) / NS, a = th(u), c = ps(u); x += Math.cos(a) * Math.sin(c) * d; y += Math.sin(a) * d; z += Math.cos(a) * Math.cos(c) * d; put(i, x, y, z) } x = 0; y = MID; z = (.46 - .5) * L; for (let i = m0 - 1; i >= 0; i--) { const a = th((i + .5) / NS); y -= Math.sin(a) * d; z -= Math.cos(a) * d; put(i, x, y, z) }
  const P = s.m.geometry.attributes.position.array as Float32Array, N = s.m.geometry.attributes.normal.array as Float32Array, A0 = s.at, N0 = s.nor
  for (let i = 0; i < A0.length; i += 3) { const w = (A0[i + 2] / L + .5) * NS, k = Math.max(0, Math.min(NS - 1, Math.floor(w))), f = w - k, a = tab[k], b = tab[k + 1], e = (j: number) => a[j] + (b[j] - a[j]) * f, sa = e(3), ca = e(4), sy = e(5), cy = e(6), X = A0[i], U = A0[i + 1] - MID, nx = N0[i], ny = N0[i + 1], nz = N0[i + 2], over = 0
    P[i] = e(0) + cy * X - sa * sy * U + over; P[i + 1] = e(1) + ca * U; P[i + 2] = e(2) - sy * X - sa * cy * U; N[i] = cy * nx - sa * sy * ny + ca * sy * nz; N[i + 1] = ca * ny + sa * nz; N[i + 2] = -sy * nx - sa * cy * ny + ca * cy * nz }
  s.m.geometry.attributes.position.needsUpdate = s.m.geometry.attributes.normal.needsUpdate = true
}

export function sealRock(ctx: Ctx) {
  if (!wideReady()) return
  const CX = -194, CZ = 615.5, p = new Place(ctx, 'sealrock', CX, CZ, 8940, 420, 110), b = p.b, is = (k: string) => found.has('sr-' + k), say = (m: string, good = false) => ctx.ui.toast(m, { kind: good ? 'good' : 'info' }); clearGround(CX, CZ, 7.5); removeShrubs(CX, CZ, 7.5)
  // ---- the rock, worn flat on top by generations of stomachs; a tree trunk that came with some tide to sit on
  const ROCK: [number, number, number, number, number][] = [[-1.2, 2.6, 2.1, .62, 1.5], [2.6, 3.3, 1.5, .46, 1.2], [-4.3, 2.9, 1.3, .5, 1]]; for (const [x, z, w, h, d] of ROCK) { const y = p.h(x, z); b.use('stone', '#8f8a80', { moss: .12 }); b.blob(w, h, d, x, y + .04, z, { d: 11, amp: .13, cuts: 10, fn: v => { if (v.y > .62) v.y = .62 + (v.y - .62) * .22 } }); p.disc(x, z, Math.min(w, d) * .92, () => y + .04 + h * .67) }
  for (let i = 0; i < 9; i++) { const a = i * .9 + .3, r = 5.4 + (i * .618 % 1) * 2; A.rock(p, Math.cos(a) * r, 1.8 + Math.sin(a) * r * .6, .2 + (i * .382 % 1) * .32, { cols: ['#8f8a80', '#a39c8e', '#777670'], moss: .2, solid: false }) }
  const sx = -.3, sz = -3.2, sy = p.h(sx, sz), s0 = p.h(sx - 1.2, sz + .14), s1 = p.h(sx + 1.3, sz - .16); b.push(sx, (s0 + s1) / 2 - .05, sz, .12, 0, Math.atan2(s1 - s0, 2.5)); b.use('wood', '#a89d8a', { moss: .05 }); b.tube([[-1.35, .16, .05], [-.5, .23, 0], [.5, .23, .03], [1.5, .15, -.08]], t => .2 - .05 * t, 11); b.beam([.9, .2, 0], [1.35, .66, -.3], .08, .08); b.pop(); for (const e of [-.8, 0, .8]) p.solo(sx + e, sz, .24, sy - 1, sy + .4)
  p.seat(sx, sy + .42, sz, 0, 'Sit down with the seals')
  // ---- the seals themselves
  const WHO: [number, number, number, number, string, string][] = [[-2.5, .1, -.35, 1, '#8b8a88', '#d8d2c4'], [.4, .5, .1, 1.12, '#6d6a68', '#c5beb0'], [3, .2, .5, .95, '#b09f83', '#e4d9c2'], [-4.6, -1, -.8, .92, '#9a958c', '#dcd5c6'], [4.7, -1.2, 1, 1.05, '#7d7365', '#cfc3ad'], [-1.2, 2.45, .12, .62, '#d9d4c8', '#f3eee2']]
  const seals: Seal[] = WHO.map(([x, z, yaw, size, coat, belly], i) => { const g = rest(coat, belly, i), m = new THREE.Mesh(g, uber), o = new THREE.Group(), y = i === 5 ? p.h(x, z) - .02 + .62 * .69 : p.h(x, z) - .1; m.name = 'seal'; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = undefined as never; o.add(m); o.position.set(x, y, z); o.rotation.y = Math.PI + yaw; o.scale.setScalar(size); p.group.add(o); if (i < 5) p.foot(x, z, .34 * size, .62 * size, .16); if (i < 5) p.solo(x, z, .42 * size, y - 1, y + .5); return { m, o, at: (g.attributes.position.array as Float32Array).slice(), nor: (g.attributes.normal.array as Float32Array).slice(), x, z, y, yaw: Math.PI + yaw, size, H: .2, Tl: .1, Y: 0, deed: null, t: 0, wait: 0, hold: false, ph: i * 1.7 } }), pup = seals[5]
  const pq = new Batch(8949); pq.use('stone', '#34363c', { moss: 0 }); pq.blob(.06, .022, .06, 0, 0, 0, { d: 5, amp: .02 }); const pebble = pq.mesh(uber); pebble.position.set(0, .4, .8); pup.o.add(pebble)
  const give = (s: Seal, d: Deed, wait = 0) => { if (s.deed) return; s.deed = d; s.t = 0; s.wait = wait; s.hold = d === 'lie' }, bark = (s: Seal, k = 1) => tone(ctx, (s === pup ? 330 : 150 + 14 * (s.ph % 3)) * k, .28, .1)
  const kinds = () => DEEDS.filter((_, i) => (T['sr-did'] ?? 0) & 1 << i).length, leading = () => kinds() >= 2 && !is('home'); let next = 3, was = 'idle', turn = 0, half = 0, last = 0, shake = 0
  const did = (d: Deed) => {
    if (leading()) { const n = T['sr-n'] ?? 0
      if (d !== DEEDS[n]) { if (d === 'roll' /* nobody walks in a straight line */ || pup.deed || shake > 0) return; shake = 1.2; bark(pup, .8); say('The small one shakes its head, and gets ready to show you again.'); next = 1.6; return }
      T['sr-n'] = n + 1; ctx.audio.play('nearer'); bark(pup, 1.3); seals.forEach((s, i) => give(s, d, .35 + i * .16)); next = 4.5
      if (n + 1 === DEEDS.length) { found.add('sr-home'); T['sr-give'] = 1 } else say(n ? 'Yes! One more, and this one is difficult.' : 'The small one claps, falls over, and thinks of something else.', true); return }
    const bit = 1 << DEEDS.indexOf(d), fresh = !((T['sr-did'] ?? 0) & bit); T['sr-did'] = (T['sr-did'] ?? 0) | bit; seals.forEach((s, i) => give(s, d, .45 + i * .3)); bark(seals[1])
    if (!fresh || is('home')) return; found.add('sr-copy')
    if (kinds() === 1) say({ hop: 'You jump. There is a pause, and then the nearest seal jumps as well. Then the next.', lie: 'You sit down. One after another, they lie like bananas: it is how seals sit.', roll: 'You turn once round. One after another they roll over, very seriously.' }[d]); else if (leading()) { next = 5; say('Now the smallest one pushes forward. It is going to do something, and you are to copy it.', true) } }
  let gift = 0
  p.movers.push((c, dt, far) => { if (far > 90) return; const P = c.player.position, near = c.space.id === 'world' ? Math.hypot(P.x - CX, P.z - CZ) : 999, st = c.player.state
    if (near < 14 && !is('seen')) { found.add('sr-seen'); c.audio.play('discover'); say('Six seals. They look at you as if you were about to do something.') }
    // ---- what does the player do?
    const yaw = c.player.object.rotation.y, dy = Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last)); last = yaw
    if (near < 12 && !c.player.carried) { if (st === 'jump' && was !== 'jump' && was !== 'glide') did('hop'); if (st === 'sit' && was !== 'sit') did('lie'); if (Math.sign(dy) !== Math.sign(turn) && Math.abs(dy) > .02) turn *= .6; if (st !== 'sit' && st !== 'jump') turn += dy; turn *= Math.exp(-dt * .1); if (Math.abs(turn) > 4.4) { turn = 0; half = 0; did('roll') } else if (half <= 0 && Math.abs(turn) > 2.4 && leading() && DEEDS[T['sr-n'] ?? 0] === 'roll') { half = 9; bark(pup, 1.15); say('Half way round. The small one leans the same way, to help.') } half -= dt } else turn = 0
    was = st; shake = Math.max(0, shake - dt)
    if (leading() && near < 14 && !pup.deed) { next -= dt; if (next < 0) { give(pup, DEEDS[T['sr-n'] ?? 0]); bark(pup); next = 6.5 } }
    if (T['sr-give']) { gift += dt; if (gift > 2.6) { delete T['sr-give']; const v = p.world(-1.2, pup.y + .7, 1.6); burst(c, v.x, v.y, v.z, { n: 14 }); reward(c, 'sr-pebble', 'ks-seal', v, 'It lets the pebble slide off its nose, and pushes it over to you. Then it looks for another one.', true) } }
    pebble.visible = !is('home') || !!T['sr-give']
    // ---- and they
    for (const s of seals) { const o = s.o, wx = CX + s.x, wz = CZ + s.z, d = Math.hypot(P.x - wx, P.z - wz), heed = near < 17, to = Math.atan2(Math.sin(Math.atan2(P.x - wx, P.z - wz) - s.yaw), Math.cos(Math.atan2(P.x - wx, P.z - wz) - s.yaw)), breath = Math.sin(c.time * 1.1 + s.ph)
      let H = heed ? .78 : .12 + .08 * Math.sin(c.time * .13 + s.ph), B = .06, Y = heed ? THREE.MathUtils.clamp(to, -1.15, 1.15) : .5 * Math.sin(c.time * .1 + s.ph * 2), y = 0, tip = 0, roll = 0
      if (s === pup && shake > 0) Y += Math.sin(shake * 17) * .5; if (heed && c.player.state === 'glide') H = 1.15
      if (s.deed && (s.wait -= dt) <= 0) { s.t += dt; const u = s.t
        if (s.deed === 'hop') { const k = u / .85; if (k > 1) s.deed = null; else { const a = Math.sin(k * Math.PI); y = .42 * a; H = .5 + .5 * a; B = .7 * a; tip = -.5 * Math.cos(k * Math.PI) * a } if (k > .98) ctx.audio.play('land', { at: p.world(s.x, s.y, s.z), volume: .3, pitch: 1.3 }) }
        else if (s.deed === 'roll') { const k = Math.min(1, u / 1.7); roll = TAU * ss(0, 1, k); H = .1; B = .25 * Math.sin(k * Math.PI); y = .05 * Math.sin(k * Math.PI); if (k === 1) s.deed = null }
        else { H = 1.3; B = 1.2 + .06 * Math.sin(u * 2); Y *= .4; if (u > 3.2 && st !== 'sit' || u > 40) s.deed = null } }
      const f = 1 - Math.exp(-dt * (s.deed ? 9 : 4)); s.H += (H - s.H) * f; s.Tl += (B - s.Tl) * f; s.Y += (Y - s.Y) * (1 - Math.exp(-dt * 3.2)); o.position.y = s.y + y * s.size
      const R = .21; s.m.rotation.set(tip, 0, roll); s.m.position.set(Math.sin(roll) * R, R - Math.cos(roll) * R + (roll ? .05 * Math.abs(Math.sin(roll)) : 0), 0); s.m.scale.set(1 + .012 * breath, 1 + .016 * breath, 1)
      if (d < 45) bend(s, s.H, s.Tl, s.Y) }
    if (pebble.visible) { const q = tab[NS]; pebble.position.set(q[0] - q[5] * q[3] * .11 + .02 * q[5], q[1] + q[4] * .115, q[2] - q[3] * q[6] * .11 - .02); pebble.rotation.set(-Math.asin(q[3]), 0, .04 * Math.sin(c.time * 3)); pebble.scale.setScalar(pup.deed === 'roll' ? .001 : 1) } })
  p.finish()
  // ---- in words
  leads.add({ id: 'seals', title: 'Six who copy', status: () => is('home') ? 'done' : is('seen') ? 'open' : 'hidden', at: () => ({ x: CX, z: CZ }), steps: (): Step[] => [{ text: 'Do something for the seals: jump, say', done: kinds() >= 1, at: { x: CX, z: CZ } }, { text: 'Now something else: sit on the trunk, or walk once round in a small circle', done: kinds() >= 2, at: { x: CX, z: CZ } }, { text: 'Copy the smallest one: ' + { hop: 'it hops, so jump', roll: 'it rolls over, so walk once round in a small circle', lie: 'it lies down, so sit on the trunk' }[DEEDS[Math.min(2, T['sr-n'] ?? 0)]], count: `${T['sr-n'] ?? 0} of 3`, done: is('home'), at: { x: CX, z: CZ } }] })
  const head = () => new THREE.Vector3(CX + pup.x, pup.y + .75, CZ + pup.z)
  site({ id: 'sealrock', lead: 'seals', x: CX, z: CZ, r: 11, from: () => p.world(1.8, p.h(0, -3) + 2.6, -7.5), to: () => p.world(-.8, .9, 1.6), done: () => is('home'), key: () => kinds() * 4 + (T['sr-n'] ?? 0), parts: [
    { at: head, when: () => !leading(), say: () => kinds() ? 'They copied that. Do something else: jump, sit down on the trunk, or walk once round in a small circle.' : 'They are waiting for you to do something. Jump, and see.' },
    { at: head, when: leading, say: () => ({ hop: 'The small one hops. Jump, near the seals.', roll: 'The small one rolls right over. You cannot do that, but you can turn once round: walk in a small circle.', lie: 'The small one lies like a banana, which is how seals sit. Sit down on the trunk.' }[DEEDS[Math.min(2, T['sr-n'] ?? 0)]]) }] })
  dev({ group: 'Puzzles', label: 'Seal Rock', find: 'saltings seals copy pebble', state: () => is('home') ? 'done' : `copied ${kinds()}, copying ${T['sr-n'] ?? 0} of 3`, actions: { Go: c => c.player.teleport(CX - .5, CZ - 5, 0), 'The small one leads': () => { T['sr-did'] = 3; next = 1 }, Solve: () => { found.add('sr-seen'); found.add('sr-copy'); found.add('sr-home'); T['sr-did'] = 7; T['sr-n'] = 3 }, Reset: () => { forget('sr-'); for (const k of ['sr-did', 'sr-n', 'sr-give']) delete T[k]; gift = 0 } } })
}
