// What broke in the wet spring, and mending it by hand. The plot is docs/refs/valley-mends.md; shop writes the people round it.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { valley } from '../../core/valley.ts'
import { heightAt } from '../../world/layout.ts'
import { clearGround } from '../../world/flora/api.ts'
import { type Batch, n3, type P3, Place, sag, spline } from '../kit.ts'
import { L } from '../material.ts'
import * as A from '../arch.ts'
import { found, state } from '../state.ts'
import { forgetSite, type Part, site, use } from '../site.ts'
import { burst, countSteps, ease, forget, gaze, job, later, mending, over, part, thump } from '../mend.ts'

const WOOD = ['#a8957a', '#96846b', '#b5a283', '#8b7c68']
/** Between the pier and the village, over the river where it leaves the lake. Its three middle spans went in the flood. */
export function footbridge(ctx: Ctx) {
  const p = new Place(ctx, 'footbridge', 60.5, 12.5, 8101, 330), b = p.b, yaw = -.305, HW = .78, T = state.tally, end = 11.5; p.gestures = false
  const Y = (x: number) => 2.28 + .5 * (1 - (x / end) ** 2), tilt = (x0: number, x1: number) => Math.atan2(Y(x1) - Y(x0), x1 - x0)
  b.push(0, 0, 0, yaw) // local +x is east, over the water
  const S = [-5.8, -1.9, 1, 6], GAPS = [0, 1, 2].map(i => ({ x: (S[i] + S[i + 1]) / 2, l: S[i + 1] - S[i] }))
  const F = b.m.clone(), W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(F).add(new THREE.Vector3(p.ox, 0, p.oz)) // the bridge's own frame, for later
  // ---- what still stands: both ends, and the trestles
  const boards = (b: Batch, x0: number, x1: number) => { const n = Math.round((x1 - x0) / .29); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; b.use('wood', WOOD[Math.floor(b.r() * 4)], { moss: .16, v: .1 }); b.box((x1 - x0) / n - .025, .08, HW * 2 + (b.r() - .5) * .14, x, Y(x), (b.r() - .5) * .05, (b.r() - .5) * .03, 0, tilt(x - .1, x + .1) + (b.r() - .5) * .02, .018) } for (const z of [-.52, .52]) { b.use('wood', '#6f5e4b', { moss: .25 }); b.beam([x0, Y(x0) - .15, z], [x1, Y(x1) - .15, z], .13, .2) } }
  boards(b, -end, S[0] + .1); boards(b, S[3] - .1, end)
  const post = (x: number, z: number, top: number, foot: number) => { b.use('bark', '#6a5a48', { moss: .3 }); b.tube(spline([[x, foot, z * 1.25], [x, 0, z * 1.1], [x, top, z]], 6), .115, 9); b.use('cloth', '#c4b48e'); for (let i = 0; i < 3; i++) b.tube(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 8 * 6.283) * .135, top - .22 + i * .045, z + Math.sin(k / 8 * 6.283) * .135] as P3), .02, 4, false) }
  const POSTS = [-end + .3, -8.6, ...S, 8.8, end - .3], R = .95
  for (const x of POSTS) { for (const s of [-1, 1]) { const w = p.world(x, 0, s); post(x, s * (HW + .14), Y(x) + R, Math.min(-.6, heightAt(w.x, w.z) - .8)) } b.use('wood', '#6f5e4b', { moss: .25 }); b.beam([x, Y(x) - .33, -HW - .3], [x, Y(x) - .33, HW + .3], .15, .17); if (Math.abs(x) < 8) { b.beam([x, -.3, -HW * 1.1], [x, Y(x) - .5, HW], .09, .12); b.beam([x, -.3, HW * 1.1], [x, Y(x) - .5, -HW], .09, .12) } }
  p.deck((-end + S[0]) / 2, 0, (S[0] + end) / 2 + .05, HW + .1, x => Y(x + (-end + S[0]) / 2) + .04); p.deck((end + S[3]) / 2, 0, (end - S[3]) / 2 + .05, HW + .1, x => Y(x + (end + S[3]) / 2) + .04)
  // the ropes hold once they are up again (see lay)
  const n0 = ctx.spaces.world.colliders.size; for (const s of [-1, 1]) p.rail(POSTS.map(x => [x, Y(x), s * (HW + .14)] as P3), { hop: true, h: R }); const ropes = [...ctx.spaces.world.colliders].slice(n0) as { y1?: number; up?: number }[]
  // a way worn through the grass to either end
  for (const [n, f] of [[15, (t: number): [number, number] => [-end - .7 - t * 25, 4 * t * t - 9 * t * t * t]], [9, (t: number): [number, number] => [end + .7 + t * 13, 5 * t * t]]] as const) for (let i = 0; i < n; i++) { const [x, z0] = f(i / n), z = z0 + (b.r() - .5) * .5, w = p.world(x, 0, z), s = .34 + b.r() * .16; clearGround(w.x, w.z, .75); b.use('stone', A.STONE[Math.floor(b.r() * 6)], { moss: .3 }); b.blob(s * 1.25, .11, s, x, p.h(w.x - p.ox, w.z - p.oz) + .01, z, { amp: .12, d: 2, ry: b.r() * 6 }) }
  A.skirt(p, -end + .2, 1.5, .5, 8, { fern: .5, flowers: ['#8f6fd0', '#f3c04e'], size: .8 }); A.skirt(p, end - .2, -1.5, .5, 8, { fern: .5, flowers: ['#e8638c'], size: .8 })

  // the river's edge would be one ruled line here: stones in heaps, gaps between them, and reeds with their feet wet
  { const mid = Math.atan2(-Math.sin(yaw), Math.cos(yaw)), ux = Math.cos(mid), uz = Math.sin(mid), shore: [number, number, number][] = []
    for (let i = -34; i <= 34; i++) for (const s of [-1, 1]) { const u = i * .72, X = p.ox - uz * u, Z = p.oz + ux * u; for (let d = 2; d < 17; d += .15) { const x = X + ux * s * d, z = Z + uz * s * d; if (heightAt(x, z) > -.02) { if (Math.abs(u) > 1.9) shore.push([x, z, u + s * 50]); break } } }
    for (const [x, z, k] of shore) { const q = n3(k * .21, 3, 1) + n3(k * .7, 9, 4) * .5, lx = x - p.ox, lz = z - p.oz; clearGround(x, z, .35)
      if (q > -.08) for (let j = 0; j < (q > .25 ? 3 : 2); j++) { const r = (.2 + b.r() * .42) * (j ? .6 : 1), X = lx + (b.r() - .5) * 1.1, Z = lz + (b.r() - .5) * 1.1; b.use('stone', A.GREYSTONE[Math.floor(b.r() * 5)], { moss: .22 }); b.blob(r * 1.25, r * .72, r, X, heightAt(X + p.ox, Z + p.oz) + r * .16, Z, { d: 4, cuts: 7, amp: .1, ry: b.r() * 6 }) }
      else if (q < -.22) for (let j = 0; j < 4; j++) { const X = lx + (p.r() - .5) * 1.3, Z = lz + (p.r() - .5) * 1.3; p.l.card(X, heightAt(X + p.ox, Z + p.oz) - .05, Z, .9 + p.r() * .8, 0, 1, 0, L.grass, [.2 + p.r() * .16, .36 + p.r() * .1, .12], .2, true) } } }

  // ---- before and after
  const broken = part(p, 8102, q => { const b = q.b; for (const [i, s] of [[2, -1], [3, 1], [4, 1], [5, -1]]) { const x = POSTS[i], y = Y(x) + R - .16, z = s * (HW + .14); b.use('cloth', '#b7a67f'); b.tube([[x, y, z], [x + .16, y - .3, z + s * .06], [x + .12, y - .95, z + s * .02], [x + .2, y - 1.5, z]], t => .026 * (1 - t * .3), 5) }
    b.use('wood', '#7d6b55', { moss: .3 }); b.beam([S[0] - .05, Y(S[0]) - .1, .5], [S[0] + .75, Y(S[0]) - .5, .62], .12, .18); b.beam([S[3] + .05, Y(S[3]) - .1, -.5], [S[3] - .9, Y(S[3]) - .75, -.5], .12, .18)
    for (const s of [-1, 1]) { const x = s * (end - 1.1); b.use('wood', '#a5825a', { moss: .1 }); b.beam([x, Y(x) + .62, -HW - .1], [x, Y(x) + .56, HW + .1], .05, .16); b.use('plain', '#e9dfc4'); b.box(.03, .3, .5, x + s * .05, Y(x) + .5, .1, 0, 0, .04) } })
  const whole = part(p, 8103, q => { const b = q.b; for (const s of [-1, 1]) for (let i = 0; i < POSTS.length - 1; i++) { b.use('cloth', '#d8c79c'); b.tube(sag([POSTS[i], Y(POSTS[i]) + R - .13, s * (HW + .14)], [POSTS[i + 1], Y(POSTS[i + 1]) + R - .13, s * (HW + .14)], .1, 8), .03, 6, false) }
    for (const x of [S[1], S[2]]) for (const s of [-1, 1]) { b.use('cloth', '#b8483c'); b.tube([[x, Y(x) + R - .1, s * (HW + .3)], [x + .1, Y(x) + R - .32, s * (HW + .36)], [x + .05, Y(x) + R - .5, s * (HW + .34)]], .02, 4) }
    for (const s of [-1, 1]) { const x = s * (end - .3), z = -s * (HW + .14); A.lantern(q, x, Y(x) + R + .02, z, .8, { power: 1 }) } })

  // ---- the three lost spans. A strip of red rag on each, as on the trestles: somebody once marked what belongs together
  const LOST = [{ gap: 1, x: 53.2, z: 39.6, yaw: 1.9, where: 'the willow roots' }, { gap: 0, x: 34.2, z: 68, yaw: 1.2, where: 'the reeds' }, { gap: 2, x: 37.3, z: 87.4, yaw: 1.75, where: 'the shingle by the big bridge' }]
  const names = ['the short plank', 'the middling plank', 'the long plank'], spans = LOST.map((q, i) => { const { l } = GAPS[q.gap]
    const m = part(p, 8110 + i, k => { const b = k.b; for (let j = 0; j < 4; j++) { b.use('wood', WOOD[j], { moss: .2, v: .1 }); b.box(l - .03 - b.r() * .05, .085, .37, 0, 0, (j - 1.5) * .385, (b.r() - .5) * .008, 0, 0, .02) } for (const x of [-l * .36, l * .36]) { b.use('wood', '#6f5e4b', { moss: .1 }); b.box(.16, .07, 1.5, x, -.075, 0) } b.use('cloth', '#c4463a'); b.tube([[l * .36, .05, .74], [l * .36 + .03, .06, .84], [l * .36 + .08, -.12, .9], [l * .36 + .03, -.34, .88]], .03, 4) }, new THREE.Vector3())
    const y = Math.max(heightAt(q.x, q.z), -.02) + .1; clearGround(q.x, q.z, 1.7); clearGround(q.x + Math.cos(q.yaw) * 1.4, q.z - Math.sin(q.yaw) * 1.4, 1.5); return { ...q, l, o: m.grp, home: new THREE.Vector3(q.x - p.ox, y, q.z - p.oz), busy: false } })
  const key = (i: number) => 'fb-' + i, bit = (i: number) => (T['fb-laid'] ?? 0) >> i & 1, held: number[] = []
  const place = (i: number, dy = 0, dr = 0) => { const s = spans[i], g = GAPS[s.gap], v = W(g.x, 0, 0), a = tilt(S[s.gap], S[s.gap + 1]); s.o.position.set(v.x - p.ox, (Y(S[s.gap]) + Y(S[s.gap + 1])) / 2 + .06 + dy, v.z - p.oz); s.o.rotation.set(0, yaw, a + dr, 'YXZ'); s.o.scale.setScalar(1) }
  const lay = () => { held.length = 0; spans.forEach((s, i) => { if (s.busy) return; s.o.visible = true; if (valley.has('footbridge') || bit(i)) place(i); else if (found.has(key(i))) held.push(i); else { s.o.position.copy(s.home); s.o.position.y += Math.sin(.36) * s.l * .36; s.o.rotation.set(.12, s.yaw, .36, 'YXZ') /* one end stands up out of the bank, with the rag on it */; s.o.scale.setScalar(1) } }); const ok = valley.has('footbridge'); broken.show(!ok); whole.show(ok); for (const c of ropes) { if (c.y1! > -50) c.up = c.y1; c.y1 = ok ? c.up : -99 } }
  const solid = (gap: number) => valley.has('footbridge') || spans.some((s, i) => s.gap === gap && !s.busy && bit(i))
  for (let i = 0; i < 3; i++) { const g = GAPS[i]; p.deck(g.x, 0, g.l / 2 + .02, HW + .1, x => solid(i) ? Y(x + g.x) + .05 : -Infinity) }
  // carried under the right arm: a slim board on its edge for each, with its red rag. They go with the body (critters), so nothing passes through a head, and nothing opens in them
  const load = new THREE.Group(), grain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), red = new THREE.MeshStandardMaterial({ color: '#c4463a', roughness: .95 }), slats = [.92, 1.12, 1.34].map((l, i) => {
    const g = new THREE.BoxGeometry(.028, .115, l, 1, 5, 1), c = new THREE.Color(), v: number[] = [], P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = Math.round((P.getY(k) / .115 + .5) * 5); c.set(['#b98a5a', '#c79a66', '#a97c52'][i]).multiplyScalar([1.02, .84, 1, .9, .8, 1.06][u]); v.push(c.r, c.g, c.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(v, 3))
    const m = new THREE.Mesh(g, grain), band = new THREE.Mesh(new THREE.BoxGeometry(.036, .125, .05), red), tail = new THREE.Mesh(new THREE.BoxGeometry(.008, .1, .045), red); band.position.z = -l * .36; tail.position.set(0, -.095, -l * .36); tail.rotation.x = .25; for (const x of [m, band, tail]) x.castShadow = true; m.add(band, tail); load.add(m); return m })
  load.matrixAutoUpdate = false; load.visible = false; ctx.spaces.world.scene.add(load)
  const bear = (crook: THREE.Matrix4) => { load.matrix.copy(crook); load.matrixWorldNeedsUpdate = true; load.visible = !ctx.cam.framed; slats.forEach((m, i) => { const n = held.indexOf(i); m.visible = n >= 0 && !spans[i].busy; if (n < 0) return; m.position.set(.034 - n * .034, .058 + n * .01, .1 - n * .03); if (!spans[i].busy) spans[i].o.position.set(crook.elements[12] - p.ox, crook.elements[13], crook.elements[14] - p.oz) }) }
  p.movers.push(c => { for (const i of held) if (!spans[i].busy) spans[i].o.visible = false; if (held.length) c.player.underArm = bear; else if (c.player.underArm === bear) { c.player.underArm = null; load.visible = false } })

  const parts: Part[] = [], open = () => !valley.has('footbridge') && !spans.some(q => q.busy)
  spans.forEach((s, i) => { b.push(0, 0, 0, -yaw); const u = p.use(s.home.x, s.home.y + .3, s.home.z, 2.5, () => found.has(key(i)) || valley.has('footbridge') ? null : `Pull the plank out of ${s.where}`, () => { found.add(key(i)); held.push(i); ctx.audio.play('splash', { at: W(0, 0, 0).set(s.x, 0, s.z), volume: .5 }); ctx.audio.play('step-wood', { pitch: .6 }); burst(ctx, s.x, s.home.y + .2, s.z, { col: '#a9d4d8', up: 1.6 }); void ctx.player.act('pick')
      ctx.ui.toast(held.length + [0, 1, 2].filter(bit).length === 3 ? 'That is the last of them. Three gaps, three planks, and only one way they all fit.' : `Under your arm: ${names[i]}, with a red rag nailed to it. The trestles upstream have rags like that.`, { kind: 'good' }) }); b.pop(); const tip = new THREE.Vector3(s.x + Math.cos(s.yaw) * s.l * .36, s.home.y + s.l * .3, s.z - Math.sin(s.yaw) * s.l * .36); parts.push({ ...use(u, () => open() && !held.length, `A plank is stuck in ${s.where}, with a red rag on it. Stand by it and pull.`, () => s.o), at: () => tip }) })
  // ---- laying them. The one on top goes first; if it does not fit, the next one comes to hand
  GAPS.forEach((g, gi) => { for (const s of [-1, 1]) { const x = g.x + s * (g.l / 2 + .5); const u = p.use(x, Y(x) - .5, 0, 2.6, () => valley.has('footbridge') || !held.length || solid(gi) || spans.some(q => q.busy) ? null : `Lay ${names[held[held.length - 1]]} across`, () => {
    const i = held[held.length - 1], q = spans[i], fits = q.gap === gi, from = q.o.position.clone(), v = W(g.x, 0, 0), to = new THREE.Vector3(v.x - p.ox, (Y(S[gi]) + Y(S[gi + 1])) / 2 + .06, v.z - p.oz); q.busy = true; q.o.visible = true; void ctx.player.act('place')
    if (fits) over(.95, k => { const u = thump(k); place(i, (1 - u) * 1.3, (1 - u) * .5 * -s); if (k < .3) q.o.position.lerp(from, 1 - k / .3) }, () => { q.busy = false; T['fb-laid'] = (T['fb-laid'] ?? 0) | 1 << i; lay(); for (const e of [S[gi], S[gi + 1]]) { const w = W(e, Y(e), 0); burst(ctx, w.x, w.y + .1, w.z, { n: 14 }) } ctx.audio.play('set', { at: v, pitch: .7 }); ctx.audio.play('land', { at: v, pitch: .7, volume: .8 })
      if (T['fb-laid'] === 7) { ctx.audio.play('solved'); ctx.ui.toast('It holds. It only wants its ropes, and a good knot in the middle.', { kind: 'good' }) } else ctx.ui.toast('It drops into its old notches and sits as if it had never been away.', { kind: 'good' }) })
    else { const short = q.l < g.l; over(1.3, k => { const u = Math.sin(Math.min(1, k * 1.15) * Math.PI); q.o.scale.setScalar(1); q.o.position.lerpVectors(from, to, Math.min(1, u * 1.3)); q.o.position.y += short ? -.15 * u : .22 * u; q.o.rotation.set(0, yaw, (short ? -s * .5 : s * .16) * Math.max(0, u - .5) * 2, 'YXZ') }, () => { q.busy = false; held.pop(); held.unshift(i); ctx.ui.toast(short ? 'Too short: the far end rests on nothing but air. Back under the arm with it.' : 'Too long: it will not go down between the trestles. Back under the arm with it.', { kind: 'info' }) }); later(.6, () => { ctx.audio.play('amiss', { at: v }); ctx.audio.play('step-wood', { at: v, pitch: .7 }) }) } }, 2); parts.push(use(u, () => open() && held.length > 0 && spans[held[held.length - 1]].gap === gi, `Stand at the edge of the gap and lay ${['the middling plank', 'the short plank', 'the long plank'][gi]} across it. ${gi === 0 ? 'It is the gap nearest your own bank.' : gi === 1 ? 'It is the narrow gap, in the middle.' : 'It is the wide gap, on the village side.'}`)) } })
  const knot = p.use(S[1] + 1.4, Y(0) - .4, 0, 2.6, () => { if (valley.has('footbridge') || T['fb-laid'] !== 7 || spans.some(q => q.busy)) return null; return mending.wait.footbridge?.() ?? 'Pull the ropes tight and tie the last knot' }, () => { if (!mending.wait.footbridge?.()) valley.mend('footbridge') }, 2, .9); Object.assign(knot, { tells: () => !!mending.wait.footbridge?.() })
  parts.push(use(knot, () => open() && T['fb-laid'] === 7, 'All three planks lie in the bridge. Go to the middle of it and pull the ropes tight.'))
  site({ id: 'footbridge', x: p.ox, z: p.oz, r: 16, from: () => W(-9, 5.6, 9.5), to: () => W(.5, 1.6, 0), done: () => valley.has('footbridge'), key: () => `${T['fb-laid'] ?? 0}${held.length}${[0, 1, 2].map(i => +found.has(key(i))).join('')}`, parts, who: 'Marlow', wait: () => 'Three planks went down the river. They are stuck on its banks below here, each with a red rag on it.' })
  p.use(S[1] + 1.4, Y(0) + .5, HW, 1.5, () => valley.has('footbridge') ? 'Look at the edge of the middle plank' : null, () => ctx.ui.toast('Two sets of initials, cut with the same good knife: A.F. and M. The M has been gone over again since.', { kind: 'info' }), -1)
  for (const s of [-1, 1]) p.use(s * (end - .9), Y(end - 1) + .5, 0, 1.4, () => valley.has('footbridge') || held.length ? null : 'Read the notice', () => ctx.ui.toast('"BRIDGE UNWELL. Middle has gone down the river. Please go round, as I do, twice a day. - D., Post"', { kind: 'info' }), 1)
  { const sit = p.seat(-.5, Y(0) + .06, HW - .12, 0, 'Sit with your feet over the water', 1.2), say = sit.prompt; sit.prompt = () => valley.has('footbridge') ? say() : null /* no plank, no seat */ }

  let was = false
  valley.watch('footbridge', (on, fresh) => {
    if (was && !on) forget('fb-'); was = on; lay(); if (!fresh) return
    const c = W(0, 2.6, 0), from = W(-7.5, 6.2, 13.5); gaze(ctx, from, c, 5.2, 44); whole.show(false)
    // the ropes come up hand over hand, then the lanterns
    later(.7, () => { whole.show(true); for (const l of whole.lamps) l.on = 0; over(1.1, k => { const u = ease(k); whole.grp.scale.set(1, .55 + .45 * u + .05 * Math.sin(k * 12) * (1 - k), 1) }, () => whole.grp.scale.setScalar(1)); ctx.audio.play('craft', { at: c }) })
    later(1.8, () => { ctx.audio.play('land', { at: c, pitch: .6 }); for (const x of S) { const w = W(x, Y(x), 0); burst(ctx, w.x, w.y, w.z, { n: 12 }) } })
    later(2.3, () => { ctx.audio.play('solved'); for (const l of whole.lamps) l.on = 1; ctx.ui.toast('The footbridge bears. From here the pier and the village are the same walk.', { kind: 'good' }) })
  })
  let sig = ''; job(() => { const s = `${T['fb-laid'] ?? 0}${[0, 1, 2].map(i => found.has(key(i)) ? 1 : 0).join('')}`; if (s !== sig && !spans.some(q => q.busy)) { sig = s; lay() } return false }) // a loaded save, or a reset
  countSteps('footbridge', () => valley.has('footbridge') ? 4 : [0, 1, 2].filter(bit).length)
  dev({ group: 'Valley', label: 'Footbridge, by hand', find: 'planks', state: () => valley.has('footbridge') ? 'mended' : `${held.length} planks carried, ${[0, 1, 2].filter(bit).length} laid`, actions: {
    Go: c => { const v = W(-end - 2, 0, 0); c.player.teleport(v.x, v.z, yaw + Math.PI / 2) }, 'Carry all three': () => { valley.undo('footbridge'); forget('fb-'); for (const i of [2, 0, 1]) found.add(key(i)) }, Reset: () => { valley.undo('footbridge'); forget('fb-'); forgetSite('footbridge') } } })
  b.pop(); p.finish()
}
