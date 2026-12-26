/** What there is to do on skis, a board and skates (snow.ts is how they go): a rack to choose from, a slalom with nobody's stopwatch in the picture, figures that the ice recognises, and a run whose lanterns one lights by passing. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { leads } from '../core/leads.ts'
import { glows } from '../explore/fx.ts'
import { Batch, rgb, type P3 } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { tone } from '../explore/sound.ts'
import { canGo } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { runCurves, TARN } from '../world/wide/plan.ts'
import { choose, riders, S, model, type Kind } from './snow.ts'
import { seen } from './pair.ts'
import { still } from './still.ts'

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const RACK = { x: -62, z: -412, yaw: 0.6 }
export const DID = { /** best slalom, seconds */ best: 0, runs: 0, /** lanterns, the evening they burn: day number */ lit: 0, evenings: 0, figures: [] as string[] }
/** Nettle's time, on the post in very large figures. It can be beaten, and Nettle knows it. */
const POST = [ // the times on the post at the bottom, slowest first
  { name: 'Barnaby', t: 34, beaten: 'Quicker than Barnaby, who has 34, and beside it in small writing: "Stopped. There was a hare."' },
  { name: 'Dorrit', t: 25, beaten: 'Quicker than Dorrit, who has 25 and says that she had letters with her.' },
  { name: 'Nettle', t: 17, beaten: 'Quicker than Nettle, who has 17, in very large figures. They will have to be written smaller.' },
], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const secs = (t: number) => `${Math.floor(t)} and ${['', 'a bit', 'a quarter', 'a half', 'three quarters'][Math.min(4, Math.floor((t % 1) * 5))] || 'nothing'}`

// ---------------------------------------------------------------- along a run
interface At { x: number; z: number; a: number }
function along(run: number) { const L = runCurves[run], d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const len = d[d.length - 1]; return { len, at(m: number, side = 0): At { let i = 1; while (i < L.length - 1 && d[i] < m) i++; const t = (m - d[i - 1]) / (d[i] - d[i - 1]), a = Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return { x: L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t + Math.cos(a) * side, z: L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t - Math.sin(a) * side, a } } } }

// ---------------------------------------------------------------- the slalom, on the red run
interface Gate extends At { poles: THREE.Object3D[]; hit: number; on: boolean }
const gates: Gate[] = [], slalom = { on: false, t: 0, n: 0, i: 0 }
const HALF = 2.3
function poleMesh(col: string) { const b = new Batch(9720); b.use('wood', '#efe7d4', { v: 0.03 }); b.cyl(0.026, 0.022, 1.75, 0, 0, 0, 9); b.use('cloth', col, { v: 0.02 }); b.cyl(0.031, 0.029, 0.26, 0, 0.5, 0, 9); const N = 6; for (let i = 0; i < N; i++) { const p = (t: number, e: number): P3 => [t * 0.52, 1.52 + e * 0.17 * (1 - t * 0.75), 0.03 * Math.sin(t * 6)], a = i / N, z = (i + 1) / N; b.quad(p(a, -1), p(z, -1), p(z, 1), p(a, 1)) } return b.geometry() }
function buildSlalom(ctx: Ctx) {
  const W = ctx.spaces.world, R = along(1), geo = [poleMesh('#c8402f'), poleMesh('#2f6f9c')]; const n = 10; for (let i = 0; i < n; i++) { const q = R.at(34 + i * (R.len - 74) / (n - 1), i === 0 || i === n - 1 ? 0 : (i % 2 ? 1 : -1) * 1.1), poles: THREE.Object3D[] = []; for (const e of [-1, 1]) { const x = q.x + Math.cos(q.a) * e * HALF, z = q.z - Math.sin(q.a) * e * HALF, m = new THREE.Mesh(geo[i % 2], uberDouble); m.position.set(x, W.groundAt(x, z) - 0.05, z); m.castShadow = true; m.name = 'play:slalom'; W.scene.add(m); poles.push(m) } gates.push({ ...q, poles, hit: -9, on: false }) }
}
function slalomStep(ctx: Ctx, ox: number, oz: number) {
  if (S.kind === 'skates') return
  for (const [i, q] of gates.entries()) { const s = Math.sin(q.a), c = Math.cos(q.a), a = (ox - q.x) * s + (oz - q.z) * c, b = (S.x - q.x) * s + (S.z - q.z) * c, off = Math.abs((S.x - q.x) * c - (S.z - q.z) * s); if (a >= 0 || b < 0 || off > 9) continue
    if (i === 0 && off < HALF + 0.3) { for (const g of gates) g.on = false; Object.assign(slalom, { on: true, t: 0, n: 0, i: 0 }) }
    if (!slalom.on) continue; if (off < HALF + 0.15 && !q.on) { q.on = true; q.hit = ctx.time; slalom.n++; tone(ctx, 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 24][Math.min(9, slalom.n - 1)] / 12), 1.3, 0.24) } else if (off < HALF + 0.6) { q.hit = ctx.time; ctx.audio.play('rustle', { volume: 0.4, pitch: 1.4 }) }
    if (i === gates.length - 1) finish(ctx) }
}
function finish(ctx: Ctx) {
  slalom.on = false; const t = slalom.t, n = slalom.n, N = gates.length; DID.runs++; ctx.audio.play('wagon-bell', { volume: 0.7 })
  if (n < N) { ctx.ui.toast(`Down, and ${NUM[n]} of ${NUM[N]} gates. The others will be there next time as well.`, { kind: 'info' }); return }
  const was = DID.best, better = !was || t < was; if (better) DID.best = t; const now = POST.filter(p => t < p.t && !(was && was < p.t)), first = now[now.length - 1], ahead = [...POST].reverse().find(p => t >= p.t)
  const say = !better ? `Your best is ${secs(was)}.` : first ? first.beaten : was ? `Your best so far was ${secs(was)}.` : ''; ctx.ui.toast(`All ${NUM[N]} gates, in ${secs(t)}. ${say}${better && ahead ? ` Next on the post: ${ahead.name}, ${ahead.t}.` : ''}`.trim(), { kind: 'good' }); ctx.save.write()
}

// ---------------------------------------------------------------- lanterns, on the blue run, after dusk
interface Lamp extends At { y: number; on: number }
const lamps: Lamp[] = []; let shine: ReturnType<typeof glows> | null = null
const WARM = rgb('#ffbf6b'), dusk = (h: number) => h > 18.6 || h < 5
function buildLanterns(ctx: Ctx) {
  const W = ctx.spaces.world, R = along(0), b = new Batch(9730), n = 14; for (let i = 0; i < n; i++) { const q = R.at(16 + i * (R.len - 34) / (n - 1), (i % 2 ? 1 : -1) * 6.6), y = W.groundAt(q.x, q.z); lamps.push({ ...q, y: y + 1.18, on: 0 })
    b.push(q.x, y, q.z, q.a); b.use('wood', '#7a5f45', { v: 0.05 }); b.beam([0, -0.4, 0], [0.02, 1.5, 0], 0.07, 0.07); b.beam([0, 1.45, 0], [0.26, 1.5, 0], 0.045, 0.045); b.use('metal', '#3f4347', { rough: 0.6 }); b.tube([[0.24, 1.49, 0], [0.24, 1.36, 0]], 0.008, 5); b.lathe([[0, 1.36], [0.05, 1.34], [0.11, 1.28], [0.1, 1.27], [0, 1.28]], 0.24, 0, 0, 12); b.lathe([[0, 1.02], [0.1, 1.02], [0.1, 1.05], [0, 1.05]], 0.24, 0, 0, 12); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785; b.beam([0.24 + Math.cos(a) * 0.088, 1.04, Math.sin(a) * 0.088], [0.24 + Math.cos(a) * 0.088, 1.29, Math.sin(a) * 0.088], 0.014, 0.014) } b.use('window', '#f6dfae'); b.cyl(0.075, 0.075, 0.2, 0.24, 1.055, 0, 10); b.pop(); W.colliders.add({ kind: 'circle', x: q.x, z: q.z, r: 0.08, y0: y - 1, y1: y + 1.5, noClimb: true }) }
  const m = b.mesh(uber); m.name = 'play:lanterns'; W.scene.add(m); shine = glows(n); W.scene.add(shine.mesh)
}
function lanternStep(ctx: Ctx) {
  if (!dusk(ctx.clock.hour)) return; for (const l of lamps) { if (l.on || Math.hypot(S.x - l.x, S.z - l.z) > 12) continue; l.on = 0.01; const k = lamps.filter(q => q.on).length; ctx.audio.play('lamp', { at: V3(l.x, l.y, l.z) }); tone(ctx, [196, 220, 262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175][k - 1], 2.2, 0.22)
    if (k === lamps.length) { DID.lit = ctx.clock.day; DID.evenings++; pending = true; ctx.save.write() } }
}
let pending = false, gallery: { x0: number; x1: number; z0: number; z1: number; name: string } | null = null
/** At the bottom, or wherever they stop: the whole run, from its foot. */
function lookBack(ctx: Ctx) { pending = false; const W = ctx.spaces.world, P = ctx.player.position, a = Math.atan2(-104 - P.x, -520 - P.z), s = Math.sin(a), k = Math.cos(a), from = V3(P.x - s * 6 + k * 1.7, 0, P.z - k * 6 - s * 1.7); from.y = Math.max(P.y + 1.9, W.groundAt(from.x, from.z) + 1.1) // from behind them, a little to the side: they stand in it and look up at the lights
  still(ctx, { from, to: V3(from.x + s * 60, from.y + 1.5, from.z + k * 60), fov: 50, secs: 8, face: a, yaw: a + Math.PI, kind: 'good', say: 'Fourteen lanterns, all the way up. From the valley it must look as if somebody had drawn a line down the mountain. Somebody has.' }) }

// ---------------------------------------------------------------- what is drawn on the ice
interface Loop { i0: number; i1: number; area: number; len: number; x: number; z: number; r: number; round: number; /** turned the other way, radians */ dent: number }
const path: { x: number; z: number; d: number }[] = [], loops: Loop[] = []; let walked = 0, fresh: string[] = []
const SAY: Record<string, [string, string]> = { circle: ['A circle', 'A circle, and closed. Painters have been given commissions for less.'], eight: ['An eight', 'An eight. Everybody begins with one and hardly anybody finishes it.'], heart: ['A heart', 'A heart. Or a bean, that is for whoever finds it to say.'], flower: ['A flower', 'A flower, with petals. In this cold it will keep.'], snail: ['A snail', 'Round and round, closer and closer: a snail. It is by far the fastest one up here.'] }
function clearPath() { path.length = 0; loops.length = 0; walked = 0 }
function figureStep(ctx: Ctx) {
  if (S.kind !== 'skates' || S.spin > 1 || S.speed < 0.6) return; const p = path[path.length - 1]; if (p) { const d = Math.hypot(S.x - p.x, S.z - p.z); if (d < 0.35) return; if (d > 2) clearPath(); walked += d } path.push({ x: S.x, z: S.z, d: walked }); if (path.length > 700) { clearPath(); return }
  const n = path.length - 1, q = path[n], from = loops.length ? loops[loops.length - 1].i1 - 2 : 0; for (let i = Math.max(0, from); i < n; i++) { const o = path[i]; if (q.d - o.d < 7) break; if (Math.hypot(q.x - o.x, q.z - o.z) < 0.95) { close(ctx, i, n); break } }
}
function close(ctx: Ctx, i0: number, i1: number) {
  let area = 0, x = 0, z = 0, dent = 0, turnSum = 0; const m = i1 - i0; for (let i = i0; i < i1; i++) { x += path[i].x / m; z += path[i].z / m } const r: number[] = []; let was = 0; for (let i = i0; i < i1; i++) { const a = path[i], b = path[i + 1]; area += ((a.x - x) * (b.z - z) - (b.x - x) * (a.z - z)) / 2; r.push(Math.hypot(a.x - x, a.z - z)) }
  const sg = Math.sign(area), K = 3; for (let i = i0 + K; i < i1 - K; i++) { const a = path[i - K], b = path[i], c = path[i + K], t = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x), l = Math.hypot(b.x - a.x, b.z - a.z) * Math.hypot(c.x - b.x, c.z - b.z) || 1, w = Math.asin(Math.max(-1, Math.min(1, t / l))) / K; turnSum += w; if (w * sg < -0.01) dent -= w * sg } void was; was = 0
  const mean = r.reduce((a, b) => a + b, 0) / r.length, L: Loop = { i0, i1, area, len: path[i1].d - path[i0].d, x, z, r: mean, round: Math.sqrt(r.reduce((a, b) => a + (b - mean) ** 2, 0) / r.length) / mean, dent }; loops.push(L)
  const p = loops[loops.length - 2]; let is = ''
  if (loops.length >= 4) { const k = loops.slice(-4), cx = path[k[0].i0], near = k.every(q => Math.hypot(path[q.i0].x - cx.x, path[q.i0].z - cx.z) < 2.6), apart = k.every((q, i) => i === 0 || Math.hypot(q.x - k[i - 1].x, q.z - k[i - 1].z) > q.r * 0.7); if (near && apart) is = 'flower' }
  if (!is && loops.length >= 3) { const k = loops.slice(-3); if (k.every((q, i) => i === 0 || q.r < k[i - 1].r * 0.88 && Math.hypot(q.x - k[i - 1].x, q.z - k[i - 1].z) < k[0].r * 0.6)) is = 'snail' }
  if (!is && p && p.area * area < 0 && Math.min(p.r, L.r) / Math.max(p.r, L.r) > 0.55 && path[i0].d - path[p.i1].d < 6.283 * p.r * 0.75) is = 'eight'
  if (!is && dent > 0.45 && dent < 2.4 && L.round < 0.42) is = 'heart'
  if (!is && L.round < 0.15 && dent < 0.3) is = 'circle'
  if (is) recognised(ctx, is)
}
let lastSaid = '', saidAt = -99
function recognised(ctx: Ctx, is: string) {
  if (is === lastSaid && ctx.time - saidAt < 25) return; lastSaid = is; saidAt = ctx.time; const first = !DID.figures.includes(is); tone(ctx, 1175, 1.6, 0.22); ctx.ui.toast(first ? SAY[is][1] : `${SAY[is][0]}.`, { kind: first ? 'good' : 'info' }); if (first) { DID.figures.push(is); fresh.push(is); ctx.save.write() } seen(ctx, is)
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z) } gallery = { x0, x1, z0, z1, name: SAY[is][0] }
}
/** Skates off: what was new, from above. */
function above(ctx: Ctx) { const g = gallery!, x = (g.x0 + g.x1) / 2, z = (g.z0 + g.z1) / 2, y = ctx.spaces.world.groundAt(x, z), w = Math.max(5, g.x1 - g.x0, g.z1 - g.z0); fresh = []; gallery = null; still(ctx, { from: V3(x + 0.1, y + w * 1.25, z + w * 0.55), to: V3(x, y, z), fov: 50, secs: 6, kind: 'good', say: `${g.name}, seen from where the birds sit. It stays until it snows.` }) }

// ---------------------------------------------------------------- the rack
function buildRack(ctx: Ctx) {
  const W = ctx.spaces.world, { x, z, yaw } = RACK, y = W.groundAt(x, z), b = new Batch(9740); b.push(x, y, z, yaw); b.use('wood', '#8a6240', { v: 0.06 }); for (const e of [-1, 1]) { b.beam([e * 1.5, -0.4, 0], [e * 1.5, 1.75, 0], 0.11, 0.1); b.beam([e * 1.5, 0.1, -0.35], [e * 1.5, 1.2, 0], 0.07, 0.07) } b.beam([-1.62, 1.2, 0.04], [1.62, 1.2, 0.04], 0.09, 0.08); b.beam([-1.55, 0.2, 0.12], [1.55, 0.2, 0.12], 0.08, 0.12); b.use('wood', '#a5835a'); for (let i = 0; i < 9; i++) b.beam([-1.75 + i * 0.4375, 1.98, -0.42], [-1.75 + i * 0.4375, 1.78, 0.48], 0.42, 0.035); b.use('plain', '#f4f6fa', { v: 0.02 }); b.blob(1.85, 0.12, 0.5, 0, 1.98, 0.02, { d: 4, amp: 0.05 }); b.use('wood', '#d6c39c'); b.box(0.9, 0.3, 0.035, 0, 1.52, 0.09); b.use('plain', '#6b5237'); b.box(0.62, 0.03, 0.01, 0, 1.57, 0.112); b.box(0.42, 0.03, 0.01, 0, 1.48, 0.112); b.pop(); const m = b.mesh(uber); m.name = 'play:ski rack'; W.scene.add(m)
  const put = (k: Kind, u: number, h: number, s: number) => { const g = model(k); g.position.set(x + Math.cos(yaw) * u + Math.sin(yaw) * 0.16, y + h, z - Math.sin(yaw) * u + Math.cos(yaw) * 0.16); g.rotation.y = yaw; g.scale.setScalar(s); W.scene.add(g) }; put('skis', -1.1, 0.14, 1); put('skis', -0.68, 0.14, 0.95); put('board', -0.12, 0.12, 1); put('board', 0.32, 0.12, 0.92); put('skates', 0.82, 0.27, 0.9); put('skates', 1.22, 0.27, 0.8); W.colliders.add({ kind: 'box', x, z, hx: 1.6, hz: 0.2, yaw, y0: y - 1, y1: y + 2, noClimb: true })
  ctx.interactables.add({ space: 'world', position: V3(x + Math.sin(yaw) * 0.6, y + 1, z + Math.cos(yaw) * 0.6), radius: 2.6, priority: 2, prompt: () => S.on || S.t < 0.6 || ctx.player.carried ? null : 'Choose something to ride', interact: () => { void choose(ctx, true, yaw) } })
}
/** On the way to the first gate, and near enough to steer for it. */
const atStart = () => { const q = gates[0]; if (!q) return false; const s = Math.sin(q.a), c = Math.cos(q.a), b = (S.x - q.x) * s + (S.z - q.z) * c; return b < 0 && b > -34 && Math.abs((S.x - q.x) * c - (S.z - q.z) * s) < 14 }
export function slopes(ctx: Ctx) {
  if (!wideReady() || !canGo(RACK.x, RACK.z)) return; buildRack(ctx); buildSlalom(ctx); buildLanterns(ctx)
  riders.add({ step(c, ox, oz) { slalomStep(c, ox, oz); lanternStep(c); figureStep(c) }, end(c) { slalom.on = false; const pic = fresh.length && gallery; if (pending || pic) setTimeout(() => { if (c.player.carried) return; if (pending) lookBack(c); else above(c) }, 500); else gallery = null; clearPath() }, hint: () => slalom.on ? 'lean. Between the poles, red and blue' : S.kind !== 'skates' && atStart() ? 'lean. In between the first two poles, red, and the slalom has begun' : pending ? 'stop, and look back up' : null })
  ctx.save.slice('slopes', { save: () => ({ ...DID }), load: (d: Partial<typeof DID>) => { Object.assign(DID, { best: 0, runs: 0, lit: 0, evenings: 0, figures: [] }, Object.fromEntries(Object.entries(d).filter(e => e[1] != null))); for (const l of lamps) l.on = 0 } })
  const G = gates[0], B = along(0).at(4); leads.add({ id: 'slopes', title: 'Snow Cross', at: () => RACK, status: () => DID.runs || DID.evenings || DID.figures.length || S.on ? DID.best && DID.evenings && DID.figures.length >= 3 ? 'done' : 'open' : 'hidden', steps: () => [{ text: 'Down the red run, through all ten gates', done: DID.best > 0, at: { x: G.x, z: G.z } }, { text: 'Draw three figures on the ice', done: DID.figures.length >= 3, at: { x: TARN.x, z: TARN.z }, count: `${Math.min(3, DID.figures.length)} of 3` }, { text: 'Light the lanterns down the blue run, after dusk', done: DID.evenings > 0, at: { x: B.x, z: B.z } }] })
  dev({ group: 'Activities', label: 'Slalom, lanterns, figures on the ice', find: 'ski slalom gates lantern run skate figure eight heart rack', state: () => `best ${DID.best.toFixed(1)} s, ${DID.evenings} evenings, ${DID.figures.join(' ') || 'no figures'}`, actions: { 'To the rack': c => c.player.teleport(RACK.x + Math.sin(RACK.yaw) * 1.7, RACK.z + Math.cos(RACK.yaw) * 1.7, RACK.yaw + Math.PI), 'Evening': c => { c.clock.hour = 19.5 }, 'Nothing done yet': () => { Object.assign(DID, { best: 0, runs: 0, lit: 0, evenings: 0, figures: [] }) } } })
}
export function slopesTick(ctx: Ctx, dt: number) {
  if (!gates.length) return; if (slalom.on) { slalom.t += dt; if (slalom.t > 240) slalom.on = false } const P = ctx.player.position, T = ctx.time, w = ctx.uniforms.uWind.value, a = Math.atan2(w.x, w.y); if (ctx.space.id !== 'world' || Math.hypot(P.x + 80, P.z + 510) > 480) { if (shine) shine.mesh.visible = false; return }
  for (const [i, q] of gates.entries()) for (const [e, m] of q.poles.entries()) { const k = Math.exp(-(T - q.hit) * 2.4) * Math.sin((T - q.hit) * 16) * 0.32; m.rotation.set(k * (e ? 1 : -1), a - Math.PI / 2 + 0.2 * Math.sin(T * 1.7 + i + e * 2), k * 0.6, 'YXZ') }
  const h = ctx.clock.hour; let any = false; lamps.forEach((l, i) => { if (l.on && h > 7 && h < 18) l.on = 0; if (l.on) l.on = Math.min(1, l.on + dt * 1.4); const s = Math.sin(l.a), c = Math.cos(l.a), k = l.on ? l.on * (0.9 + 0.1 * Math.sin(T * 5 + i * 2)) : dusk(h) ? 0.16 /* an ember, waiting */ : 0; if (k) any = true; shine!.set(i, l.x + c * 0.24, l.y, l.z - s * 0.24, l.on ? 1.15 : 0.4, WARM, k) }); shine!.mesh.visible = any; if (any) shine!.flush()
}
export const slopesTest = { DID, gates, slalom, lamps, RACK, loops, path }
