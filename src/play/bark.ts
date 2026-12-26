/** Bark boats down the old channel at the aqueduct. Pick a sail, set it on the water, walk beside it; when a stone holds it, give it a nudge. It goes round in the basin afterwards with the others, and the oldest one leaves in the night for the village. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { glance } from './still.ts'
import { dev } from '../core/dev.ts'
import type { Player } from '../critters/player.ts'
import { Batch, type P3 } from '../explore/kit.ts'
import { uber, uberDouble } from '../explore/material.ts'
import { FOUNTAIN } from '../explore/places/fountain.ts'
import { basin, channels } from '../explore/places/stone.ts'
import { running } from '../explore/places/fountain.ts'
import { heightAt } from '../world/layout.ts'
interface Boat { sail: number; m: THREE.Object3D; mode: 'run' | 'round' | 'village'; way: number; d: number; v: number; a: number; r: number; stuck: number; next: number }
const SAILS = ['A leaf', 'A petal', 'A page from an old letter', 'A feather'], MAX = 5
const S = { kept: [] as { sail: number; day: number }[], gone: [] as number[], n: 0, busy: false, nudges: 0 }
let boats: Boat[] = [], paths: THREE.CatmullRomCurve3[] = [], shown = ''; const v = new THREE.Vector3(), t = new THREE.Vector3(), nudge = new THREE.Vector3(0, -99, 0)
function build(sail: number) {
  const g = new THREE.Group(), b = new Batch(870 + sail), s = new Batch(880 + sail); b.use('bark', '#8a6548', { v: 0.08 }); b.blob(0.075, 0.03, 0.17, 0, 0.02, 0, { d: 3, amp: 0.06, fn: q => { if (q.y > 0.005) q.y = 0.005 + (q.y - 0.005) * 0.15; q.x *= 1 - Math.max(0, q.z * 4) ** 2 * 0.5 } }); b.use('wood', '#d9b98a'); b.blob(0.058, 0.008, 0.14, 0, 0.032, -0.006, { d: 2, amp: 0.04 }); b.beam([0, 0.03, 0.03], [0.004, 0.3, 0.02], 0.011, 0.011)
  const sheet = (w: number, h: number, c: string, tip: number, c2 = c) => { const N = 8; for (let i = 0; i < N; i++) { const a = i / N, z = (i + 1) / N, W = (q: number) => tip ? w * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.06 + q * 0.94)), tip) : w, Z = (q: number) => -0.055 * Math.sin(Math.PI * q); s.use('cloth', i % 2 ? c : c2, { v: 0.02 }); s.quad([-W(a), 0.06 + a * h, Z(a) + 0.03], [W(a), 0.06 + a * h, Z(a) + 0.03], [W(z), 0.06 + z * h, Z(z) + 0.03], [-W(z), 0.06 + z * h, Z(z) + 0.03]) } }
  if (sail === 0) { sheet(0.085, 0.25, '#7fa548', 0.7, '#769c42'); s.use('plain', '#c8d58a'); s.beam([0, 0.06, 0.03], [0, 0.31, 0.03], 0.005, 0.004) } else if (sail === 1) sheet(0.09, 0.19, '#f3b5cb', 0.45, '#f0abc3'); else if (sail === 2) { sheet(0.085, 0.21, '#f3ead2', 0); s.use('plain', '#6a5a78'); for (let i = 0; i < 5; i++) s.box(0.11 - (i === 4 ? 0.05 : 0), 0.005, 0.003, i === 4 ? -0.02 : 0, 0.23 - i * 0.032, 0.03 - 0.055 * Math.sin(Math.PI * (0.17 - i * 0.032) / 0.21) + 0.004) } else { sheet(0.045, 0.28, '#5f7f9a', 0.5, '#e9e6de'); s.use('plain', '#efe9da'); s.beam([0, 0.05, 0.03], [0, 0.34, 0.03], 0.006, 0.005) }
  const hull = b.mesh(uber), cloth = s.mesh(uberDouble); g.add(hull, cloth); g.name = 'play:bark boat'; g.scale.setScalar(1.35); return g
}
function put(ctx: Ctx, sail: number, mode: Boat['mode'], way = 0): Boat { const m = build(sail), q: Boat = { sail, m, mode, way, d: 0, v: 0, a: boats.length * 1.7 + sail, r: 1.6 + (boats.length % 3) * 0.12, stuck: 0, next: 0.3 + Math.random() * 0.15 }; ctx.spaces.world.scene.add(m); boats.push(q); return q }
async function launch(ctx: Ctx, way: number) {
  S.busy = true; try {
    const k = await ctx.ui.dialogue([{ who: '', text: 'A curl of bark, and a twig for a mast. What shall it have for a sail?' }], SAILS); if (k < 0 || k >= SAILS.length) return
    paths[way].getPointAt(0.03, v); void ctx.player.act('place', v.clone()); await new Promise(r => setTimeout(r, 450)); const q = put(ctx, k, 'run', way); q.d = 0.03 * paths[way].getLength(); q.v = 0.2; S.n++; ctx.audio.play('splash', { at: v, volume: 0.25, pitch: 1.6 })
  } finally { S.busy = false }
}
/** boats at rest follow what is saved: those in the basin here, and those that have reached the village */
function settle(ctx: Ctx) { const day = ctx.clock.day; while (S.kept.length && (S.kept.length > MAX || S.kept[0].day < day - 1)) { S.gone.push(S.kept.shift()!.sail); if (S.gone.length > 3) S.gone.shift() } const key = JSON.stringify([S.kept.map(k => k.sail), S.gone]); if (key === shown) return; shown = key; for (const q of boats) if (q.mode !== 'run') q.m.removeFromParent(); boats = boats.filter(q => q.mode === 'run'); for (const k of S.kept) put(ctx, k.sail, 'round'); for (const k of S.gone) put(ctx, k, 'village') }
export function bark(ctx: Ctx) {
  if (channels.length < 2) return; paths = channels.slice(0, 2).map(q => new THREE.CatmullRomCurve3(q.map((p: P3) => new THREE.Vector3(...p))))
  paths.forEach((p, i) => { const at = p.getPointAt(0.04); at.y += 0.3; ctx.interactables.add({ space: 'world', position: at, radius: 1.5, priority: 0.5, prompt: () => S.busy || !running() || boats.some(q => q.mode === 'run') ? null : 'Set a bark boat on the water', interact: () => void launch(ctx, i) }) })
  ctx.interactables.add({ space: 'world', position: nudge, radius: 1.7, priority: 2, prompt: () => boats.some(q => q.stuck > 0.4) ? 'Give it a nudge' : null, interact: () => { const q = boats.find(b => b.stuck > 0); if (!q) return; void ctx.player.act('water', nudge.clone()); q.stuck = 0; q.v = 0.75; q.next = q.next + 0.22 + Math.random() * 0.3; S.nudges++; ctx.audio.play('splash', { at: nudge, volume: 0.2, pitch: 1.7 }) } })
  ctx.save.slice('bark', { save: () => ({ kept: [...S.kept, ...boats.filter(q => q.mode === 'run').map(q => ({ sail: q.sail, day: ctx.clock.day }))] /* one on its way has arrived by the time you are back */, gone: S.gone, n: S.n }), load: (d: Partial<typeof S>) => { S.kept = d.kept ?? []; S.gone = d.gone ?? []; S.n = d.n ?? 0; for (const q of boats) if (q.mode === 'run') q.m.removeFromParent(); boats = boats.filter(q => q.mode !== 'run'); shown = ''; settle(ctx) } })
  dev({ group: 'Activities', label: 'Bark boats at the aqueduct', find: 'bark boat aqueduct channel', state: () => running() ? `${S.kept.length} in the basin, ${S.gone.length} in the village` : 'dry: the sluices first', actions: { Go: c => { const p = paths[0].getPointAt(0.05); c.player.teleport(p.x + 0.9, p.z + 0.5, -2) }, 'A day later': c => { for (const k of S.kept) k.day -= 2; settle(c) } } })
}
let day = 0, seen = 0 // the day on which the basin was last looked at from above: once a day is enough
export function barkTick(ctx: Ctx, dt: number) {
  if (!paths.length) return; const on = running(), P = ctx.player.position, by = Math.hypot(P.x - basin.x, P.z - basin.z) < 70, vil = Math.hypot(P.x - FOUNTAIN.x, P.z - FOUNTAIN.z) < 70; if (!by && !vil && !boats.some(b => b.mode === 'run')) { for (const q of boats) q.m.visible = false; if (Math.floor(ctx.time) % 5 === 0) settle(ctx); return } if (day !== ctx.clock.day) { day = ctx.clock.day; settle(ctx) } /* somebody who stays in the village past midnight finds the boat too */
  nudge.y = -99; for (const q of [...boats]) {
    const m = q.m, bob = Math.sin(ctx.time * 2.3 + q.a * 3)
    if (q.mode === 'run') { const p = paths[q.way], L = p.getLength(); m.visible = on
      if (q.stuck > 15 && Math.hypot(P.x - m.position.x, P.z - m.position.z) > 9) { q.stuck = 0; q.v = 0.6; q.next += 0.3 } /* nobody is coming: the water sees to it, or no other boat could ever be set */
      if (q.stuck > 0) { q.stuck += dt; q.v = 0 } else { q.v += (0.42 + 0.14 * Math.sin(q.d * 3) - q.v) * (1 - Math.exp(-dt * 1.5)); q.d += q.v * dt; if (q.next < 0.93 && q.d / L > q.next) { q.stuck = 0.01; ctx.audio.play('step-wood', { at: m.position, pitch: 1.8, volume: 0.4 }) } }
      const u = Math.min(1, q.d / L); p.getPointAt(u, v); p.getTangentAt(u, t); m.position.copy(v); m.position.y += 0.005 * bob; m.rotation.set(0.05 * bob, Math.atan2(t.x, t.z) + Math.sin(q.d * 2.4) * 0.25 + (q.stuck > 0 ? 0.7 * Math.min(1, q.stuck * 3) : 0), 0.07 * Math.sin(ctx.time * 1.7)); if (q.stuck > 0) nudge.copy(m.position)
      if (u >= 1) { q.mode = 'round'; q.a = Math.atan2(v.z - basin.z, v.x - basin.x); q.r = 1.6; q.v = 0; S.kept.push({ sail: q.sail, day: ctx.clock.day }); (ctx.player as Player).fx.drops(v, 8, 0.7); ctx.audio.play('splash', { at: v, volume: 0.35 }); if (by) ctx.audio.play('done', { volume: 0.5 }); if (by) ctx.ui.toast(S.n < 2 ? 'Over the rim and in. It has joined the others, or it will, when there are others.' : ['It goes in backwards, and pretends that it meant to.', 'Over the rim, and round.', 'The one that was here first makes room.'][S.n % 3], { kind: 'info' }); boats.splice(boats.indexOf(q), 1); boats.push(q); shown = ''; settle(ctx); ctx.save.write(); if (seen !== ctx.clock.day && Math.hypot(P.x - basin.x, P.z - basin.z) < 14 && !ctx.player.carried) { seen = ctx.clock.day; const n = boats.filter(b => b.mode === 'round').at(-1)!, c = Math.cos(n.a + 0.25), s = Math.sin(n.a + 0.25); glance(ctx, { from: new THREE.Vector3(basin.x + c * 3.3, basin.y + 1.25, basin.z + s * 3.3), to: new THREE.Vector3(basin.x + c * 1.3, basin.y + 0.15, basin.z + s * 1.3), fov: 50, secs: 6 }) } break }
      continue }
    const here = q.mode === 'round', c = here ? basin : { x: FOUNTAIN.x, y: heightAt(FOUNTAIN.x, FOUNTAIN.z) + 0.51, z: FOUNTAIN.z }, R = here ? q.r : 0.78; m.visible = on && (here ? by : vil); q.a += dt * (0.13 + 0.05 * Math.sin(ctx.time * 0.5 + q.r * 9)) / R; m.scale.setScalar(here ? 1.35 : 0.85); m.position.set(c.x + Math.cos(q.a) * R, c.y + 0.012 + 0.008 * bob, c.z + Math.sin(q.a) * R); m.rotation.set(0.05 * bob, -q.a + 0.25 * Math.sin(ctx.time * 0.4 + q.r * 5), 0.06 * Math.sin(ctx.time * 1.6 + q.a))
  }
}
export const barkTest = { S, get boats() { return boats.map(b => ({ mode: b.mode, sail: b.sail, stuck: b.stuck > 0, d: +b.d.toFixed(2), at: b.m.position.toArray().map(x => +x.toFixed(2)), on: b.m.visible })) }, get paths() { return paths } }
