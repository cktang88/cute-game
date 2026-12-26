/**
 * The Whale's Bench, in the Saltings: five ribs, a row of vertebrae, and a jawbone that somebody made into a seat. A living one is out in the bay, and sings to the ribs.
 * Each rib has its note. Whatever note comes in from the sea, that rib shivers and lets go of its sand; knock on the same ones, in the same order, and there is an answer.
 * `found`: wb-seen, wb-home, wb-ear. `state.tally`: wb-n (songs answered, 0 to 2).
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { leads, type Step } from '../../core/leads.ts'
import { seaLevelAt, wideReady } from '../../world/wide/ground.ts'
import { clearGround } from '../../world/flora/api.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import { Batch, type P3, Place, spline } from '../kit.ts'
import { uber } from '../material.ts'
import { burst, forget, gaze, later } from '../mend.ts'
import { site } from '../site.ts'
import { tone } from '../sound.ts'
import { found, reward, state } from '../state.ts'

const T = state.tally, NOTE = [98, 123.5, 146.8, 174.6, 220], SONGS = [[0, 2, 1], [4, 2, 3, 0]], cl = THREE.MathUtils.clamp, ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const CX = -135, CZ = 557, SEA = { x: -98, z: 664 }, BONE = ['#ebe4d2', '#ddd3bc', '#e6dcc6', '#d3c8ae']

export function whaleBench(ctx: Ctx) {
  if (!wideReady()) return
  const p = new Place(ctx, 'whalebench', CX, CZ, 8990, 520, 130), b = p.b, is = (k: string) => found.has('wb-' + k), songs = () => T['wb-n'] ?? 0, say = (m: string, good = false) => ctx.ui.toast(m, { kind: good ? 'good' : 'info' }), H = (x: number, z: number) => p.h(x, z); clearGround(CX, CZ, 6.4); removeShrubs(CX, CZ, 7)
  const bone = (i = 0, moss = .06) => b.use('stone', BONE[i % 4], { moss, rough: .7, v: .04 })
  // ---- the spine, half in the sand: a body, a tall blade and two wings to each
  for (let i = 0; i < 12; i++) { const t = i / 11, x = -4.4 + t * 10.4, z = -2.25 + .5 * Math.sin(t * 2.4), s = 1 - t * .55, y = H(x, z) - .1; b.push(x, y, z, -.1 + t * .35 + (b.r() - .5) * .14, (b.r() - .5) * .12, (b.r() - .5) * .16, s); bone(i); b.blob(.27, .3, .3, 0, .2, 0, { d: 9, amp: .05, cuts: 3 }); b.blob(.2, .07, .34, 0, .3, .28, { d: 6, amp: .06 }); b.blob(.2, .07, .34, 0, .3, -.28, { d: 6, amp: .06 }); b.blob(.13, .42, .055, 0, .72, -.02, { d: 7, amp: .05 }); b.pop(); p.solo(x, z, .3 * s, y - 1, y + .9 * s); p.foot(x, z, .5 * s, .55 * s) }
  // ---- the skull at one end, a long wedge with a hollow where the eye was
  { const x = -6.9, z = -1.5, y = H(x, z); b.push(x, y - .2, z, -.35, 0, .05); bone(1, .1); b.blob(2.1, .85, 1.15, 0, .45, 0, { d: 26, amp: .035, f: 1.4, fn: v => { const k = ss(.4, -2, v.x); v.z *= 1 - .74 * k; v.y *= 1 - .5 * k; if (v.x > .9) v.x = .9 + (v.x - .9) * .5; for (const e of [-1, 1]) { const d = Math.hypot((v.x - .35) / .42, (v.y - .1) / .3); if (v.z * e > .2) v.z -= e * .42 * Math.exp(-d * d) } } }); b.blob(1.5, .13, .13, -1.2, .82, 0, { d: 8, amp: .03 }); b.pop(); p.solo(x + .4, z, 1.15, y - 1, y + 1.1); p.solo(x - 1.1, z - .35, .6, y - 1, y + .8); p.foot(x, z, 2, 1.2, -.35) }
  // ---- the other side's ribs, broken off and sunk
  for (const [x, z, a, l] of [[-3.1, 2.7, .3, .9], [-1.4, 3.3, -.1, .55], [2.2, 3.4, .2, .7], [3.9, 2.9, -.3, 1.05], [5.6, 1.6, 1.2, 1.3]] as const) { const y = H(x, z); bone(2, .18); b.push(x, y - .15, z, a); b.tube(spline([[0, 0, 0], [0, l * .6, .05], [0, l, -.14]], 6), t => .115 - .035 * t, 8); b.pop() }
  // ---- the seat: half a lower jaw on two vertebrae
  { const y = H(0, 1), Y = y + .4; for (const x of [-1.15, 1.15]) { b.push(x, y - .08, 1, x * .2); bone(3); b.blob(.3, .26, .3, 0, .2, 0, { d: 9, amp: .06, cuts: 2 }); b.pop() } bone(0, .02); b.tube(spline([[-2.3, Y + .12, 1.24], [-1.2, Y - .01, 1.03], [0, Y - .03, .95], [1.2, Y + .02, 1.05], [2.2, Y + .2, 1.36]], 20), t => .2 - .1 * Math.abs(t - .45), 12); bone(1, .02); b.blob(1.35, .055, .27, 0, Y + .13, .99, { d: 14, amp: .012 }); b.use('cloth', '#7f9fb0', { v: .02 }); b.box(.4, .05, .34, -.5, Y + .185, .99, .12, 0, 0, .02); b.use('cloth', '#e8dcc0', { v: 0 }); for (const q of [-.12, 0, .12]) b.box(.035, .052, .345, -.5 + q, Y + .185, .99 - q * .12, .12, 0, 0, .012); p.wall(0, 1, 1.4, .24, 0, y - 1, Y + .1); p.foot(0, 1, 1.7, .5); p.seat(0, Y + .19, .98, 0, 'Sit on the whale\'s bench') }
  // ---- the five that still stand. Each moves by itself
  const ribs = [4.3, 3.8, 3.35, 2.9, 2.5].map((h, i) => { const x = -2.9 + i * 1.42, z = -1.55 + .05 * i, y = H(x, z) - .25, q = new Batch(8991 + i); q.use('stone', BONE[i % 4], { moss: .04, rough: .62, v: .02 }); const pts = spline([[0, 0, 0], [0, h * .3, -.34], [0, h * .62, -.22], [0, h * .88, .42], [0, h, 1.25]], 26); q.push(0, 0, 0, 0, 0, 0); q.scale(.72, 1, 1); q.tube(pts, t => .185 * (1 - .52 * t) * (1 + .22 * Math.exp(-(((t - .04) / .06) ** 2))), 12); q.pop(); q.use('stone', '#b9ab8c', { moss: .1, v: 0 }); for (const k of [.24, .27, .3]) { const c = pts[Math.round(k * (pts.length - 1))]; q.push(c[0], c[1], c[2]); q.box(.27 - i * .012, .02, .03, 0, 0, .15 - i * .008); q.pop() }
    const g = new THREE.Group(); g.position.set(x, y, z); g.add(q.mesh(uber)); p.attach(g); p.solo(x, z - .1, .2, y - 1, y + h * .8); p.foot(x, z, .4, .4); return { g, x, z, y, h, hum: 0 } })
  const ring = (i: number, k = 1) => { ribs[i].hum = k; const r = ribs[i], v = p.world(r.x, r.y + r.h * .86, r.z + .5); burst(ctx, v.x, v.y, v.z, { n: 7, reach: .35, up: .1, col: '#e9d9b4' }) }
  // ---- the living one
  const whale = new THREE.Group(), tail = new THREE.Group(); { const q = new Batch(8999); q.use('stone', '#44535f', { rough: .3, v: .02, moss: 0 }); q.blob(1.55, 1.25, 6.4, 0, 0, 0, { d: 34, amp: .012, fn: v => { const k = ss(0, -6.4, v.z); v.x *= 1 - .72 * k; v.y *= 1 - .6 * k; if (v.y > 0) v.y += .1 * Math.exp(-((v.x / .3) ** 2)) * ss(4, 0, Math.abs(v.z - 1)) } }); q.blob(.16, .5, .75, 0, 1.02, -2.3, { d: 9, amp: 0, fn: v => { if (v.y > 0) v.z -= v.y * .7 } }); q.use('stone', '#8b98a0', { v: 0 }); for (let i = 0; i < 26; i++) { const a = b.r() * 2.2 - 1.1, z = b.r() * 8 - 3; q.blob(.09 + b.r() * .1, .035, .09 + b.r() * .1, Math.sin(a) * 1.4 * (1 - .3 * Math.abs(z) / 6), Math.cos(a) * 1.18 * (1 - .06 * z * z / 6), z, { d: 4, amp: .1 }) } whale.add(q.mesh(uber))
    const t = new Batch(9000); t.use('stone', '#3d4b57', { rough: .3, v: .02 }); t.blob(.42, .34, 1.5, 0, 0, -.7, { d: 9, amp: .01 }); for (const e of [-1, 1]) t.blob(1.75, .09, .62, e * 1.35, .02, -2.05, { d: 14, amp: .01, fn: v => { const u = cl((v.x * e + 1.75) / 3.5, 0, 1); v.z = v.z * (1.15 - .85 * u) - u * u * .85 + .12 } }); tail.add(t.mesh(uber)); tail.position.set(0, .1, -5.7); whale.add(tail) }
  whale.scale.setScalar(1.5); whale.visible = false; whale.name = 'whale'; ctx.spaces.world.scene.add(whale)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const c = cv.getContext('2d')!, f = c.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,.95)'); f.addColorStop(.5, 'rgba(255,255,255,.4)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(0, 0, 64, 64) } const mist = new THREE.CanvasTexture(cv), puffs = Array.from({ length: 22 }, (_, i) => { const m = new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0 }), s = new THREE.Sprite(m); s.visible = false; ctx.spaces.world.scene.add(s); return { s, m, a: i * 2.4, k: (i * .618) % 1 } })
  let t = -1, big = false, blow = -1; const bx = new THREE.Vector3(), breathe = (great = false) => { if (t >= 0) return; t = 0; big = great; whale.visible = true }
  const swim = (dt: number, night: number) => { if (t >= 0) { t += dt; const end = 11, up = ss(0, 2.4, t) * (1 - ss(end - 5, end - .5, t)), dive = ss(end - 6, end - 2, t), adv = t * 1.25, y = seaLevelAt(SEA.x, SEA.z); whale.position.set(SEA.x - adv * .86, y - 5 + 4.35 * up + .1 * Math.sin(t * 1.4), SEA.z - adv * .5 - (big ? 4 : 0)); whale.rotation.set(.1 * Math.sin(t * .8) + .34 * dive, -2.09, 0, 'YXZ'); tail.rotation.x = -.15 - 1.15 * Math.sin(Math.PI * cl((t - end + 6) / 5.6, 0, 1)); tail.position.y = .1 + 1.5 * Math.sin(Math.PI * cl((t - end + 6) / 5.6, 0, 1)); if (t > 2.2 && t - dt <= 2.2 || big && t > 5 && t - dt <= 5) { blow = 0; ctx.audio.play('splash', { volume: .18, pitch: .5 }) } if (t > end) { t = -1; whale.visible = false } }
    if (blow >= 0) { blow += dt; bx.set(0, 1.2, 3.6).applyMatrix4(whale.matrixWorld); for (const q of puffs) { const u = blow / 2.6 - q.k * .28; q.s.visible = u > 0 && u < 1; if (!q.s.visible) continue; const r = (.15 + q.k * 1.2) * u; q.s.position.set(bx.x + Math.cos(q.a) * r + u * .9, bx.y + 8 * (1 - (1 - u) ** 2) * (.45 + .55 * q.k) - 1.6 * u * u, bx.z + Math.sin(q.a) * r); q.s.scale.setScalar(.8 + 3 * u); q.m.opacity = .75 * Math.sin(Math.PI * Math.min(1, u * 1.05 + .06)) * (1 - .6 * night) } if (blow > 3.6) { blow = -1; for (const q of puffs) q.s.visible = false } } }
  // ---- what it sings, and what you knock
  let wait = 2.5, singing = 0, mine: number[] = [], evening = -1; const song = () => SONGS[Math.min(1, songs())]
  const sing = () => { const s = song(), gap = .95; singing = s.length * gap + .6; mine = []; s.forEach((n, i) => later(.2 + i * gap, () => { tone(ctx, NOTE[n], 1.7, .34, 'hum'); tone(ctx, NOTE[n] * 2, 1.2, .06, 'hum'); ring(n) })); wait = singing + 9 }
  const finish = () => { const v = p.world(1.1, H(1.1, -.3) + .5, -.3); T['wb-n'] = 2; found.add('wb-home'); later(1, () => { breathe(true); gaze(ctx, p.world(1.9, H(0, 0) + 2.7, -4.6), new THREE.Vector3(SEA.x - 6, 1.4, SEA.z - 6), 11.5, 25, { turn: true }) }); [0, 2, 4, 2, 0].forEach((n, i) => later(1.6 + i * 1.1, () => tone(ctx, NOTE[n], 2.6, .3, 'hum'))); later(13, () => { burst(ctx, v.x, v.y, v.z, { n: 14 }); reward(ctx, 'wb-ear', 'ks-ear', v, 'It has been a long time since anything on this beach answered. The sand gives way under one of the ribs.', true) }) }
  const knock = (i: number) => { tone(ctx, NOTE[i] * 2, 1.1, .3, 'stone'); tone(ctx, NOTE[i], 1.4, .2, 'hum'); ring(i, .8); if (is('home')) { if (t < 0) later(1.6, () => tone(ctx, NOTE[i], 1.9, .2, 'hum')); return } if (singing > 0) return
    const s = song(); wait = 7; if (s[mine.length] !== i) { mine = s[0] === i ? [i] : []; if (!mine.length) { wait = 1.8; say('Nothing answers. Then it begins again, from the beginning.') } return } mine.push(i); if (mine.length < s.length) return
    mine = []; if (songs() === 0) { T['wb-n'] = 1; ctx.audio.play('nearer'); later(.8, () => breathe()); wait = 8.5; say('A breath, out in the bay. Something has come up to look.', true) } else finish() }
  ribs.forEach((r, i) => p.use(r.x, r.y + 1.25, r.z, 1.05, 'Knock on the rib', () => knock(i), 1))
  p.movers.push((c, dt, far) => { swim(dt, c.clock.night); if (far > 170) return; const P = c.player.position, near = c.space.id === 'world' ? Math.hypot(P.x - CX, P.z - CZ) : 999
    for (const [i, r] of ribs.entries()) { r.hum *= Math.exp(-dt * 1.5); r.g.rotation.set(r.hum * .02 * Math.sin(c.time * (31 - i)), 0, r.hum * .034 * Math.sin(c.time * (38 - i * 2))) }
    if (near < 11 && !is('seen')) { found.add('wb-seen'); c.audio.play('discover'); wait = 1.6 } singing -= dt; if (near < 13 && !is('home') && !c.ui.openPanel) { wait -= dt; if (wait < 0) sing() }
    if (is('home') && near < 40 && evening !== c.clock.day && c.clock.hour > 17.5 && c.clock.hour < 21) { evening = c.clock.day; later(3, () => { breathe(); tone(c, NOTE[0], 2.6, .25, 'hum') }) } })
  p.finish()
  // ---- in words
  const mid = () => new THREE.Vector3(CX, H(0, -1.5) + 1.4, CZ - 1.5)
  leads.add({ id: 'whale', title: 'Five ribs on the beach', status: () => is('home') ? 'done' : is('seen') ? 'open' : 'hidden', at: () => ({ x: CX, z: CZ }), steps: (): Step[] => [{ text: 'Knock back what the ribs hum', count: `${songs()} of 2`, done: is('home'), at: { x: CX, z: CZ } }] })
  site({ id: 'whalebench', lead: 'whale', x: CX, z: CZ, r: 9, from: () => p.world(1.4, H(0, 5) + 2.4, 6.4), to: () => p.world(0, H(0, -1.5) + 1.6, -1.5), done: () => is('home'), key: () => songs() * 8 + mine.length, parts: [{ at: mid, when: () => true, say: () => mine.length ? 'That was right so far. Knock on the next rib that shivered.' : 'A note comes in from the sea, and one rib shivers and lets go of its sand. Then another. Knock on the same ribs, in the same order.' }] })
  dev({ group: 'Puzzles', label: 'The Whale\'s Bench', find: 'saltings ribs bones song sea', state: () => is('home') ? 'done' : `${songs()} of 2 songs`, actions: { Go: c => c.player.teleport(CX + .3, CZ + 3.4, Math.PI), Sing: sing, 'The whale': () => breathe(true), Solve: () => { found.add('wb-seen'); found.add('wb-home'); found.add('wb-ear'); T['wb-n'] = 2 }, Reset: () => { forget('wb-'); mine = []; wait = 2 } } })
}
