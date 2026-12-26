/** Lavender Steps: cut seven stems in the rows, tie them at the table under the wisteria, and they hang from the beam. After two days what hangs there is dry, and goes into a scent bag. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { Batch, type P3 } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { pergola } from '../explore/places/farm.ts'
import { bar } from './bar.ts'
import { still } from './still.ts'
const NEED = 7, DRY = 2
const S = { hung: [] as { day: number; turns: number; ribbon: number }[], n: 0, on: false, t: 9, turns: 0 }, COL = ['#c0344f', '#e2a53c', '#3f7f86', '#f2ede0'], hl = new THREE.Vector3(), hr = new THREE.Vector3()
let meshes: THREE.Mesh[] = [], shown = '', work: THREE.Group | null = null, ring: THREE.Mesh[] = [], top = 0
/** A bundle lying along +z or hanging heads down: stems, heads, and so many turns of twine. */
function bundle(b: Batch, dry: number, ribbon = -1, turns = 0) {
  const r = b.r, ga = dry > 0.5 ? '#9a9a6c' : '#7f9a5c'
  for (let i = 0; i < 26; i++) { const a = i * 2.4, k = Math.sqrt(i / 26), x = Math.cos(a) * k * 0.022, y = Math.sin(a) * k * 0.022, X = Math.cos(a) * k * 0.075 + (r() - 0.5) * 0.012, Y = Math.sin(a) * k * 0.055 + (r() - 0.5) * 0.012, l = 0.2 + r() * 0.05; b.use('plain', ga, { v: 0.1 }); b.beam([x * 1.7, y * 1.7, -0.17 - r() * 0.03], [x, y, 0], 0.005, 0.005); b.beam([x, y, 0], [X, Y, l], 0.005, 0.004); const c = dry > 0.5 ? ['#7a6a9c', '#85739f'] : ['#8b6fd0', '#a48ee0', '#7a5fc4']; for (let q = 0; q < 6; q++) { b.use('plain', c[(q + i) % c.length], { v: 0.09, rough: 0.9 }); const w = l + q * 0.021, s = 0.0125 * (1 - q * 0.1); b.blob(s, s, 0.0125, X * (1 + q * 0.07), Y * (1 + q * 0.07), w, { d: 1, amp: 0.2 }) } }
  for (let i = 0; i < turns; i++) { b.use('cloth', ribbon < 0 ? '#d8c08a' : COL[ribbon]); b.tube(Array.from({ length: 17 }, (_, k) => { const a = k / 16 * 6.283; return [Math.cos(a) * 0.029, Math.sin(a) * 0.029, -0.018 + i * 0.0085] as P3 }), 0.0052, 5, false) }
  if (ribbon >= 0) for (const e of [-1, 1]) { b.use('cloth', COL[ribbon]); b.tube([[0, 0.03, 0], [e * 0.045, 0.055, 0.012], [e * 0.055, 0.035, 0.004], [0, 0.03, 0]], 0.006, 5); b.tube([[0, 0.03, 0], [e * 0.03, 0.02, 0.04], [e * 0.04, 0.012, 0.075]], 0.0045, 5) }
}
const age = (ctx: Ctx, q: { day: number }) => ctx.clock.day - q.day
function rehang(ctx: Ctx) { const key = JSON.stringify(S.hung.map(q => [q.ribbon, q.turns, age(ctx, q) >= DRY])); if (key === shown) return; shown = key; for (const m of meshes) { m.removeFromParent(); m.geometry.dispose() } meshes = S.hung.map((q, i) => { const b = new Batch(900 + i), at = pergola.hang[i % pergola.hang.length]; b.push(0, 0, 0, pergola.yaw, Math.PI / 2); bundle(b, age(ctx, q) >= DRY ? 1 : 0, q.ribbon, Math.min(6, q.turns)); b.pop(); b.use('cloth', '#d8c08a'); b.beam([0, 0.02, 0], [0, 0.34, 0], 0.005, 0.005); const m = b.mesh(uber); m.name = 'play:lavender'; m.position.copy(at); m.position.y -= 0.12; m.scale.setScalar(1.5); ctx.spaces.world.scene.add(m); return m }) }
function start(ctx: Ctx) {
  if (ctx.inventory.count('lavender') < NEED) { ctx.ui.toast(`Seven stems make a bundle, and there ${ctx.inventory.count('lavender') === 1 ? 'is one' : `are ${['none', '', 'two', 'three', 'four', 'five', 'six'][ctx.inventory.count('lavender')]}`} in your bag. The rows are full of it: cut what you like.`, { kind: 'info' }); return }
  if (S.hung.length >= pergola.hang.length) { ctx.ui.toast('The beams are full. Take down what is dry first.', { kind: 'info' }); return }
  const at = pergola.at!, st = pergola.stand, yaw = Math.atan2(at.x - st.x, at.z - st.z); S.on = true; S.t = 0; S.turns = 0; quiet.hides = () => true; let a = 0, tied = false, tieT = 0; const ribbon = S.n % COL.length
  work = new THREE.Group(); const lay = (n: number, bow: boolean) => { work!.clear(); const b = new Batch(890); bundle(b, 0, bow ? ribbon : -1, n); const m = b.mesh(uber); m.scale.setScalar(1.9); work!.add(m) }; lay(0, false); let laid = 0; work.position.set(at.x, top + 0.075, at.z); work.rotation.y = yaw + Math.PI / 2; ctx.spaces.world.scene.add(work)
  const lens = pergola.eye; ctx.cam.focus({ position: lens.clone(), target: new THREE.Vector3((at.x + st.x) / 2, top + 0.12, (at.z + st.z) / 2), fov: 38, soft: 0.3 })
  ctx.player.carry({ speed: 0, hands: [hl, hr], off() { S.on = false; S.t = 0; bar(ctx, null); quiet.hides = null; work?.removeFromParent(); work = null; ctx.cam.focus(null); ctx.cam.yaw = Math.atan2(lens.x - st.x, lens.z - st.z) /* stay on the side where the posts are not in the way */; (ctx.cam as unknown as { snap?(): void }).snap?.() }, at(dt, p) {
    S.t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel; p.copy(st); p.y = ctx.spaces.world.groundAt(st.x, st.z, at.y + 1)
    const wind = free && !tied && I.down('jump') && S.t > 0.4; if (wind) { const was = Math.floor(a); a += dt * 1.15; if (Math.floor(a) !== was) ctx.audio.play('rustle', { at, pitch: 1.4 + a * 0.05, volume: 0.35 }) } S.turns = Math.floor(a); if (!tied && S.turns !== laid) { laid = S.turns; lay(Math.min(9, laid), false) }
    const an = a * 6.283, sx = Math.sin(yaw), cz = Math.cos(yaw); hr.set(at.x - sx * (0.1 + 0.07 * Math.cos(an)) - cz * 0.09, top + 0.1 + 0.07 * Math.sin(an), at.z - cz * (0.1 + 0.07 * Math.cos(an)) + sx * 0.09); hl.set(at.x - sx * 0.12 + cz * 0.13, top + 0.09, at.z - cz * 0.12 - sx * 0.13); work!.rotation.x = wind ? Math.sin(an) * 0.04 : 0
    if (free && S.t > 0.4 && I.pressed('interact') && !tied) { if (S.turns < 3) { ctx.player.carry(null); return yaw } tied = true; tieT = 0; lay(Math.min(9, S.turns), true); ctx.inventory.remove('lavender', NEED); ctx.audio.play('set') }
    if (tied) { tieT += dt; if (tieT > 1.3) { S.hung.push({ day: ctx.clock.day, turns: S.turns, ribbon }); S.n++; rehang(ctx); ctx.audio.play('done'); ctx.save.write(); ctx.player.carry(null); hangs(ctx, S.turns, ribbon); return yaw } }
    bar(ctx, tied ? [] : [{ a: 'jump', label: 'Wind the twine', hold: true }, { a: 'interact', label: S.turns < 3 ? 'Leave it' : 'Tie it off' }]); return yaw
  } })
}
const RIB = ['a red', 'a yellow', 'a blue', 'a white']
/** It goes up to the others: a look at the beam from below. */
function hangs(ctx: Ctx, turns: number, ribbon: number) {
  const m = meshes[meshes.length - 1]; if (!m) return; const p = m.position, st = pergola.stand, lens = pergola.eye, dx = lens.x - p.x, dz = lens.z - p.z, l = Math.hypot(dx, dz) || 1, left = pergola.hang.length - S.hung.length
  still(ctx, { from: new THREE.Vector3(p.x + dx / l * 1.9, p.y - 0.42, p.z + dz / l * 1.9), to: new THREE.Vector3(p.x, p.y - 0.12, p.z), fov: 44, secs: 5, kind: 'good', yaw: Math.atan2(lens.x - st.x, lens.z - st.z),
    say: `${turns > 8 ? 'Rather more twine than lavender, and' : 'Seven stems and'} ${RIB[ribbon]} ribbon, heads down on the beam. In two days it is dry, and fits into a scent bag.${left ? ` There is room for ${left === 1 ? 'one' : left > 9 ? 'many' : ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][left]} more.` : ' The beam is full.'}` })
}
export function lavender(ctx: Ctx) {
  const at = pergola.at; if (!at) return; const gy = ctx.spaces.world.groundAt(at.x, at.z, at.y + 0.5); top = gy + 0.66
  { const b = new Batch(889), W = 0.36, D = 0.55; b.push(0, 0, 0, pergola.yaw); b.use('wood', '#a88a66', { moss: 0.05, v: 0.08 }); for (let i = 0; i < 4; i++) b.box(W * 0.49, 0.045, D * 2, -W * 0.735 + i * W * 0.49, 0.637, 0, 0, 0, 0, 0.012); b.use('wood', '#8d7a62', { moss: 0.12 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam([x * W * 0.8, -0.05, z * D * 0.86], [x * W * 0.62, 0.62, z * D * 0.8], 0.06, 0.06); b.box(W * 1.3, 0.05, 0.05, 0, 0.55, -D * 0.8); b.box(W * 1.3, 0.05, 0.05, 0, 0.55, D * 0.8); b.use('cloth', '#d8c08a'); for (let k = 0; k < 6; k++) b.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.283; return [0.18 + Math.cos(a) * 0.05, 0.675 + k * 0.012, 0.43 + Math.sin(a) * 0.05] as P3 }), 0.0075, 5, false); b.use('metal', '#7a7f86'); b.box(0.016, 0.006, 0.14, -0.1, 0.664, 0.42, 0.5); b.use('wood', '#6b3f2e'); b.box(0.024, 0.018, 0.09, -0.155, 0.668, 0.325, 0.5, 0, 0, 0.004); b.pop(); const m = b.mesh(uber); m.name = 'play:table'; m.position.set(at.x, gy, at.z); ctx.spaces.world.scene.add(m); ctx.spaces.world.colliders.add({ kind: 'circle', x: at.x, z: at.z, r: 0.36, y1: gy + 0.7 }) }
  ctx.interactables.add({ space: 'world', position: at.clone().setY(top), radius: 1.7, priority: 1, prompt: () => S.on || S.t < 0.6 ? null : S.hung.some(q => age(ctx, q) >= DRY) ? 'Take down the dry lavender' : ctx.inventory.count('lavender') >= NEED ? 'Tie a bundle of lavender' : 'See what the lavender table wants', interact: () => { const dry = S.hung.filter(q => age(ctx, q) >= DRY); if (dry.length) { S.hung = S.hung.filter(q => age(ctx, q) < DRY); rehang(ctx); void ctx.player.act('pick', at.clone().setY(top)); ctx.inventory.add('scent-bag', dry.length, pergola.hang[0]); ctx.audio.play('rustle'); ctx.ui.toast(dry.length === 1 ? 'You rub it off the stems into a little bag. The bag is no longer little in any way that counts.' : `${dry.length} bags. You will smell of it for days.`, { kind: 'good' }); ctx.save.write() } else start(ctx) } })
  ctx.save.slice('lavender', { save: () => ({ hung: S.hung, n: S.n }), load: (d: Partial<typeof S>) => { S.hung = d.hung ?? []; S.n = d.n ?? 0; shown = ''; rehang(ctx) } })
  dev({ group: 'Activities', label: 'Lavender, tied and hung', find: 'lavender bundle scent bag', state: () => `${S.hung.length} hanging`, actions: { Go: c => { c.inventory.add('lavender', Math.max(0, 14 - c.inventory.count('lavender'))); c.player.teleport(pergola.stand.x, pergola.stand.z, Math.atan2(at.x - pergola.stand.x, at.z - pergola.stand.z)) }, 'Two days later': c => { for (const q of S.hung) q.day -= DRY; rehang(c) } } })
}
export function lavenderTick(ctx: Ctx, dt: number) { if (!S.on) S.t += dt; if (S.hung.length && Math.floor(ctx.time) !== Math.floor(ctx.time - dt)) rehang(ctx) }
export const lavenderTest = { S, pergola }
