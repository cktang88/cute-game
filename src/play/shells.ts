/**
 * The Long Flats at low tide: shells lie about on the sand, and some live under it. Those spit when somebody walks softly past, and are dug with the paws.
 * Every tide lays out new ones. One of each kind hangs on an arch of driftwood by the path, and the wind goes along them: twelve kinds, twelve notes.
 * Only on the wide ground (?wide).
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { Batch, Place, type P3, spline } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { found } from '../explore/state.ts'
import { tone } from '../explore/sound.ts'
import { rng } from '../world/layout.ts'
import { clearGround } from '../world/flora/api.ts'
import { ripple } from '../world/water.ts'
import { roadDist, wideHeight, wideReady } from '../world/wide/ground.ts'
import { SITES } from '../world/wide/plan.ts'
import { still } from './still.ts'
import { type Kind, kind, KINDS, shellMesh } from './shellkinds.ts'

/** the arch, and which way it faces */ const ARCH = { x: -49, z: 416, yaw: 0.5, y: 0, w: 3.1, h: 2.5 }
const AREA = { x0: -118, x1: 6, z0: 402, z1: 462 } /* both are put in their place by settle() */, COUNT = 15, id = (k: Kind) => 'shell-' + k
interface Lying { i: number; k: Kind; x: number; y: number; z: number; m: THREE.Mesh | null; hill: THREE.Mesh | null; hole: THREE.Mesh | null; spit: number; busy: boolean; gone: boolean }
const S = { tide: -1, got: [] as number[], hung: [] as Kind[], seen: [] as Kind[], n: 0, busy: false }
let list: Lying[] = [], hill: THREE.BufferGeometry | null = null, hole: THREE.BufferGeometry | null = null, drops: THREE.InstancedMesh | null = null, strings: THREE.Group[] = [], held: { m: THREE.Mesh; t: number; to: THREE.Vector3 } | null = null, gust = 3, own: Place | null = null
const D = Array.from({ length: 48 }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), t: 9 })), M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(); let dk = 0
const at = new THREE.Vector3(0, -99, 0); let near: Lying | null = null
export const shellTest = { S, get on() { return !!own }, ARCH, KINDS, get list() { return list }, rehang: () => strings.forEach((_, i) => hang(i)), lay: (c: Ctx) => { S.tide = -1; lay(c, true) } }

const water = (ctx: Ctx, x: number, z: number) => ctx.spaces.world.waterAt(x, z)
/** Which low tide this is. It turns over at high water; while the sea is stuck, a night does it. */
const tideNo = (ctx: Ctx) => found.has('work-tide') ? 1000 + Math.floor((ctx.clock.day * 24 + ctx.clock.hour - 9) / 12) : ctx.clock.day
const dark = (ctx: Ctx) => ctx.clock.night > 0.35
const open = (k: Kind) => { const q = kind(k); return !q.sea || found.has('work-tide') }
/** What this tide has left. One of them is always a kind that does not hang yet, if there is one that can come. */
function lay(ctx: Ctx, force = false) {
  const n = tideNo(ctx); if (n === S.tide && list.length && !force) return; const fresh = n !== S.tide; if (fresh) { S.tide = n; S.got = [] } for (const l of list) drop(l); list = []
  const r = rng(n * 131 + 77), pool = KINDS.filter(k => open(k.id)), sum = pool.reduce((a, k) => a + k.often, 0), pick = () => { let v = r() * sum; for (const k of pool) if ((v -= k.often) < 0) return k; return pool[0] }, want = pool.filter(k => !S.hung.includes(k.id))
  for (let i = 0; i < COUNT; i++) {
    const k = i === 0 && want.length ? want[Math.floor(r() * want.length)] : i === 1 ? kind('razor') : i === 2 && want.length ? want[0] : pick()
    for (let t = 0; t < 260; t++) { const near = i < 5 && t < 160 && !k.low, a = r() * 6.283, d = 5 + r() * 24, x = near ? ARCH.x + Math.sin(a) * d : AREA.x0 + r() * (AREA.x1 - AREA.x0), z = near ? ARCH.z + Math.cos(a) * d : AREA.z0 + r() * (AREA.z1 - AREA.z0), h = wideHeight(x, z)
      if (h < (k.low ? -1.12 : -0.85) || h > (k.low ? -0.75 : 0.5) || roadDist(x, z) < 1.4 || Math.hypot(x - ARCH.x, z - ARCH.z) < 3.4) continue; if (Math.abs(wideHeight(x + 0.6, z) - h) + Math.abs(wideHeight(x, z + 0.6) - h) > 0.3 || list.some(l => Math.hypot(l.x - x, l.z - z) < 4.5)) continue
      list.push({ i, k: k.id, x, y: ctx.spaces.world.groundAt(x, z, h + 1), z, m: null, hill: null, hole: null, spit: 1 + r() * 4, busy: false, gone: S.got.includes(i) }); break }
  }
}
function drop(l: Lying) { for (const o of [l.m, l.hill, l.hole]) o?.removeFromParent(); l.m?.geometry.dispose(); l.m = l.hill = l.hole = null }
/** Lies where one could pick it up now: above the water, and seen at this hour. */
const there = (ctx: Ctx, l: Lying) => !l.gone && water(ctx, l.x, l.z) < l.y + 0.05 && (!kind(l.k).night || dark(ctx))
function show(ctx: Ctx, l: Lying, on: boolean) {
  const w = ctx.spaces.world.scene, q = kind(l.k); if (!on) { if (l.m || l.hill) { if (!l.busy) drop(l) } return } if (l.m || l.hill || l.busy) return
  const a = l.i * 2.4; if (q.buried) { const m = l.hill = new THREE.Mesh(hill!, uber); m.position.set(l.x, l.y, l.z); m.rotation.y = a; m.receiveShadow = true; w.add(m) } else { const m = l.m = shellMesh(l.k); m.position.set(l.x, l.y - 0.025, l.z); m.rotation.set(0.1 * Math.sin(a * 3), a, 0.12 * Math.cos(a * 2)); m.scale.setScalar(SIZE); w.add(m) }
}
const SIZE = 0.42
/** Water out of the sand, or sand out of a hole. */
function spray(x: number, y: number, z: number, n: number, up: number, out: number) { for (let i = 0; i < n; i++) { const d = D[dk = (dk + 1) % D.length], a = Math.random() * 6.283, o = out * Math.random(); d.p.set(x, y, z); d.v.set(Math.cos(a) * o, up * (0.6 + 0.4 * Math.random()), Math.sin(a) * o); d.t = 0 } }
async function dig(ctx: Ctx, l: Lying) {
  const P = ctx.player, at = new THREE.Vector3(l.x, l.y, l.z); l.busy = true; S.busy = true; const un = ctx.input.lock('shell')
  try {
    if (l.hill) { l.hill.removeFromParent(); l.hill = null; const h = l.hole = new THREE.Mesh(hole!, uber); h.position.copy(at); h.receiveShadow = true; h.scale.set(0.45, 0.6, 0.45); ctx.spaces.world.scene.add(h)
      for (let i = 0; i < 2; i++) { ctx.audio.play('dig', { at, pitch: 1.25 + i * 0.1, volume: 0.6 }); spray(l.x, l.y + 0.06, l.z, 9, 1.7, 0.9); await P.act('dig', at); h.scale.setScalar(0.72 + i * 0.28) } ripple(l.x, l.z, 0.4)
      const m = l.m = shellMesh(l.k); m.scale.setScalar(SIZE); m.position.copy(at).setY(l.y + 0.02); m.rotation.y = l.i; ctx.spaces.world.scene.add(m) }
    await P.act('pick', at)
  } finally { un(); S.busy = false; l.busy = false }
  l.gone = true; if (!S.got.includes(l.i)) S.got.push(l.i); S.n++; const q = kind(l.k), first = !S.seen.includes(l.k); if (l.m) { held?.m.removeFromParent(); held = { m: l.m, t: first ? 0 : 1.1, to: at }; l.m = null } ctx.inventory.add(id(l.k), 1, at); tone(ctx, q.note, 1.2, 0.18)
  if (first) { S.seen.push(l.k); ctx.ui.toast(q.first, { kind: 'good', icon: id(l.k) }); if (S.seen.length === 1) ctx.ui.toast('There is an arch of driftwood on the flats, hung with cords and nothing on them.', { kind: 'info' }) } ctx.save.write()
}
const newOnes = (ctx: Ctx) => KINDS.filter(k => !S.hung.includes(k.id) && ctx.inventory.count(id(k.id)) > 0)
async function arch(ctx: Ctx) {
  const l = newOnes(ctx); S.busy = true; const un = ctx.input.lock('shell-arch')
  try {
    if (l.length) { for (const k of l) { const i = KINDS.indexOf(k); await ctx.player.act('place', string(i, 1.1)); ctx.inventory.remove(id(k.id), 1); S.hung.push(k.id); hang(i); swing[i].v += 1.6; tone(ctx, k.note, 2.4, 0.4) } ctx.save.write()
      const left = KINDS.length - S.hung.length; ctx.ui.toast(!left ? 'Twelve cords, twelve shells. The wind has started at one end, and it knows where it is going.' : left === 1 ? 'One cord is bare.' : `${S.hung.length} hang there, and the wind has found them. ${left} cords are bare.`, { kind: left ? 'info' : 'good' }); if (!left || S.hung.length === 1) { const s = Math.sin(ARCH.yaw), c = Math.cos(ARCH.yaw); still(ctx, { from: new THREE.Vector3(ARCH.x + s * 5.6 + c * 1.2, ARCH.y + 1.1, ARCH.z + c * 5.6 - s * 1.2), to: new THREE.Vector3(ARCH.x, ARCH.y + 1.5, ARCH.z), fov: 40, secs: left ? 4 : 7 }) } } else {
      await ctx.player.act('pluck', string(5, 1.2)); S.hung.map(k => KINDS.findIndex(q => q.id === k)).sort((a, b) => a - b).forEach((i, n) => { swing[i].wait = 0.001 + n * 0.13 }); const miss = KINDS.filter(k => !S.hung.includes(k.id)); if (miss.length) { const m = miss.find(k => open(k.id)) ?? miss[0]; ctx.ui.toast(m.where, { kind: 'info' }) } }
  } finally { un(); S.busy = false }
}
const along = (i: number) => ((i + 0.5) / KINDS.length - 0.5) * (ARCH.w - 0.7), top = (x: number) => ARCH.h - 0.16 * Math.cos(x * 1.6) + 0.05 * Math.sin(x * 4), len = (i: number) => 0.55 + 0.42 * Math.abs(Math.sin(i * 1.9 + 0.4)), swing = KINDS.map((_, i) => ({ a: 0, v: 0, b: 0, wait: 0, last: i }))
/** A point on cord i, so many metres above the sand, in the world. */
const string = (i: number, h: number) => { const x = along(i), c = Math.cos(ARCH.yaw), s = Math.sin(ARCH.yaw); return new THREE.Vector3(ARCH.x + x * c, ARCH.y + h, ARCH.z - x * s) }
function hang(i: number) { const g = strings[i]; if (!g || g.children.length > 1 || !S.hung.includes(KINDS[i].id)) return; const m = shellMesh(KINDS[i].id); m.scale.setScalar(0.34); m.position.y = -len(i) - 0.24; m.rotation.set(0.9, i * 1.3, 0); g.add(m) }
/** On the flats wherever the map has them now: firm, level sand a little above the ebb, some steps from the causeway and in sight of it. */
function settle() {
  const s = SITES.find(q => q.id === 'salt-flats')!; let best = 1e9; Object.assign(AREA, { x0: s.x - 78, x1: s.x + 66, z0: s.z - 26, z1: s.z + 16 })
  for (let a = 0; a < 6.28; a += 0.13) for (let d = 9; d < 46; d += 2) { const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, h = wideHeight(x, z), e = roadDist(x, z); if (h < -0.5 || h > -0.15 || e < 3.5) continue; let v = Math.abs(e - 8) * 0.15 + d * 0.04; for (let k = 0; k < 8; k++) v += Math.abs(wideHeight(x + Math.sin(k * 0.785) * 3, z + Math.cos(k * 0.785) * 3) - h) * 2; if (v < best) { best = v; ARCH.x = x; ARCH.z = z } }
}
function build(ctx: Ctx) {
  settle()
  ARCH.y = wideHeight(ARCH.x, ARCH.z); const p = own = new Place(ctx, 'shell-arch', ARCH.x, ARCH.z, 8800, 260, 90), b = p.b; clearGround(ARCH.x, ARCH.z, 2.6); b.push(0, ARCH.y, 0, ARCH.yaw); const W = ARCH.w / 2, grey = ['#c3b9a8', '#b5aa99', '#d0c7b7']
  // two limbs that were trees, and a third laid across their forks
  for (const s of [-1, 1]) { b.use('wood', grey[s > 0 ? 0 : 1], { moss: 0.04, v: 0.05 }); const pts = spline([[s * (W + 0.18), -0.7, 0.08 * s], [s * (W + 0.05), 0.5, -0.05], [s * (W - 0.08), 1.4, 0.07 * s], [s * (W + 0.03), ARCH.h + 0.05, 0], [s * (W + 0.32), ARCH.h + 0.6, -0.06]], 26); b.tube(pts, (t, a) => (0.15 - 0.095 * t) * (1 + 0.14 * Math.sin(a * 2 + t * 5) + 0.07 * Math.sin(a * 5 + t * 9)), 11); b.tube(spline([[s * (W - 0.02), ARCH.h - 0.45, 0.02], [s * (W - 0.13), ARCH.h - 0.1, 0.17], [s * (W - 0.2), ARCH.h + 0.35, 0.24]], 9), t => 0.062 - 0.045 * t, 7); b.tube(spline([[s * (W + 0.05), 0.75, 0], [s * (W + 0.32), 1.05, 0.1], [s * (W + 0.42), 1.38, 0.05]], 8), t => 0.05 - 0.036 * t, 7); p.solo(s * (W + 0.05), 0, 0.22, ARCH.y - 1, ARCH.y + 2.2) }
  b.use('wood', grey[2], { moss: 0.03, v: 0.05 }); b.tube(spline([-1.32, -0.9, -0.45, 0, 0.45, 0.9, 1.32].map(k => [k * W, top(k * W) + 0.05, 0.05 * Math.sin(k * 3)] as P3), 34), (t, a) => (0.085 - 0.03 * Math.abs(t - 0.4)) * (1 + 0.16 * Math.sin(a * 2 + t * 7) + 0.08 * Math.sin(a * 5)), 10)
  b.use('cloth', '#b79f72'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.283; return [s * (W - 0.02) + Math.cos(a) * 0.115, ARCH.h - 0.06 + k * 0.034 + Math.sin(a) * 0.05, Math.sin(a) * 0.12] as P3 }), 0.016, 5, false)
  b.use('stone', '#b9b3a2', { moss: 0.25 }); for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1; b.blob(0.13 + 0.05 * b.r(), 0.09, 0.12, s * (W + 0.05 + (b.r() - 0.5) * 0.5), 0.02, (b.r() - 0.5) * 0.6, { d: 2, amp: 0.1, cuts: 4 }) } b.pop(); p.finish()
  KINDS.forEach((_, i) => { const g = new THREE.Group(), q = new Batch(8810 + i), w = string(i, top(along(i))), L = len(i); q.use('cloth', '#cdb88a', { v: 0.04 }); q.beam([0, 0.06, 0], [0, -L, 0], 0.011, 0.011); q.tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * 6.283; return [Math.sin(a) * 0.03, -L - 0.035 + Math.cos(a) * 0.035, 0] as P3 }), 0.006, 5, false); const m = q.mesh(uber); m.name = 'shell cord'; g.add(m); g.position.copy(w); g.rotation.order = 'YXZ'; g.rotation.y = ARCH.yaw; ctx.spaces.world.scene.add(g); strings.push(g); hang(i) })
  ctx.interactables.add({ space: 'world', position: string(5, 1), radius: 2.1, priority: 1, prompt: () => S.busy ? null : newOnes(ctx).length ? newOnes(ctx).length === 1 ? `Hang up the ${newOnes(ctx)[0].name.toLowerCase()}` : 'Hang up what you found' : S.hung.length ? 'Run a paw along them' : 'Look at the empty cords', interact: () => { void arch(ctx) } })
  { const h = new Batch(8830); h.use('plain', '#cbb388', { v: 0.03 }); h.lathe([[0.2, 0], [0.13, 0.035], [0.05, 0.05], [0, 0.043]], 0, 0, 0, 16, 0.2); h.use('plain', '#3b3226', { v: 0 }); h.ball(0.014, 0.018, 0.046, 0, 0.5, 1); h.ball(0.014, -0.018, 0.046, 0.004, 0.5, 1); hill = h.geometry() }
  { const h = new Batch(8831); h.use('plain', '#c0a77c', { v: 0.03 }); h.lathe([[0.36, 0], [0.29, 0.05], [0.22, 0.045], [0.16, 0.012]], 0, 0, 0, 20, 0.16); h.use('plain', '#5f6d66', { v: 0, rough: 0.05 }); h.lathe([[0.175, 0.016], [0, 0.017]], 0, 0, 0, 18); hole = h.geometry() }
  drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 1), new THREE.MeshStandardMaterial({ color: '#dff0ee', roughness: 0.1 }), D.length); drops.frustumCulled = false; drops.castShadow = false; ctx.spaces.world.scene.add(drops)
}
export function shells(ctx: Ctx) {
  if (!wideReady()) return
  ctx.items.register(KINDS.map(k => ({ id: id(k.id), name: k.name, category: 'material' as const, desc: k.desc, value: k.value, rarity: k.rarity, color: k.color, tags: ['shell'], build: () => { const g = new THREE.Group(); g.add(shellMesh(k.id)); return g } }))); build(ctx)
  ctx.interactables.add({ space: 'world', position: at, radius: 1.5, priority: 2, prompt: () => { if (!near || S.busy) return null; return near.m || !kind(near.k).buried ? 'Pick up the shell' : 'Dig where it spits' }, interact: () => { if (near) void dig(ctx, near) } })
  ctx.save.slice('shells', { save: () => ({ tide: S.tide, got: S.got, hung: S.hung, seen: S.seen, n: S.n }), load: (d: Partial<typeof S>) => { S.tide = d.tide ?? -1; S.got = d.got ?? []; S.hung = d.hung ?? []; S.seen = d.seen ?? []; S.n = d.n ?? 0; for (const l of list) drop(l); list = []; strings.forEach((g, i) => { while (g.children.length > 1) g.remove(g.children[1]); hang(i) }) } })
  dev({ group: 'Activities', label: 'Shells on the Long Flats', find: 'shell beach low tide arch chime saltings', state: () => `${S.hung.length} of ${KINDS.length} hang`, actions: { Go: c => { const p = string(5, 0), s = Math.sin(ARCH.yaw), q = Math.cos(ARCH.yaw); c.player.teleport(p.x - s * 2.6, p.z - q * 2.6, ARCH.yaw) }, 'New tide': c => shellTest.lay(c), 'All twelve in the bag': c => { for (const k of KINDS) c.inventory.add(id(k.id), 1) }, 'Take them down': () => { S.hung = []; for (const g of strings) while (g.children.length > 1) g.remove(g.children[1]) } } })
}
export function shellsTick(ctx: Ctx, dt: number) {
  if (!own) return; const P = ctx.player.position, d = Math.hypot(P.x - ARCH.x, P.z - ARCH.z); if (ctx.space.id !== 'world' || d > 190) return
  if (!list.length || tideNo(ctx) !== S.tide && !S.busy && !list.some(l => there(ctx, l) && Math.hypot(l.x - P.x, l.z - P.z) < 34)) lay(ctx); { near = null; let b = 1.6; for (const l of list) { const e = Math.hypot(l.x - P.x, l.z - P.z); if (e < b && !l.busy && there(ctx, l)) { b = e; near = l } } if (near) at.set(near.x, near.y + 0.15, near.z); else at.set(0, -99, 0) }
  const v = Math.hypot(ctx.player.velocity.x, ctx.player.velocity.z)
  for (const l of list) { const e = Math.hypot(l.x - P.x, l.z - P.z), on = there(ctx, l); show(ctx, l, on && e < 75); if (l.hole && e > 30) { l.hole.removeFromParent(); l.hole = null }
    // it spits for somebody who walks; it thinks better of it when somebody runs
    if (l.hill && e < 17) { if (v > 4.6 && e < 9) l.spit = Math.max(l.spit, 3); if ((l.spit -= dt) < 0) { l.spit = 2.4 + Math.random() * 3; spray(l.x, l.y + 0.06, l.z, 8, 2.9, 0.22); ctx.audio.play('splash', { at: l.hill.position, volume: 0.11, pitch: 2.1 }) } } }
  if (held) { const h = held; h.t += dt; const s = Math.sin(ctx.player.yaw), c = Math.cos(ctx.player.yaw), k = Math.min(1, h.t * 3), y = P.y + 1.3; h.m.position.set(P.x + s * (0.55 - 0.4 * k), h.to.y + (y - h.to.y) * k * (2 - k), P.z + c * (0.55 - 0.4 * k)); h.m.rotation.y += dt * 2; h.m.scale.setScalar(SIZE * Math.min(1, Math.max(0, (1.9 - h.t) * 4))); if (h.t > 1.9) { h.m.removeFromParent(); h.m.geometry.dispose(); held = null } }
  if (drops) { let any = false; for (let i = 0; i < D.length; i++) { const q = D[i]; if (q.t < 1.4) { any = true; q.t += dt; q.v.y -= 9.5 * dt; q.p.addScaledVector(q.v, dt) } M.compose(q.p, q0, s3.setScalar(q.t < 1.4 ? 1 : 0)); drops.setMatrixAt(i, M) } drops.visible = any; if (any) drops.instanceMatrix.needsUpdate = true }
  if (d > 90) return; const w = ctx.uniforms.uWind.value.length(), T = ctx.time
  if ((gust -= dt) < 0 && S.hung.length) { gust = 3.5 + Math.random() * 7 / Math.max(0.4, w); const back = Math.random() < 0.5; KINDS.forEach((_, i) => { if (Math.random() < 0.55) swing[i].wait = 0.05 + (back ? 11 - i : i) * 0.16 + Math.random() * 0.1 }) }
  strings.forEach((g, i) => { const q = swing[i], full = g.children.length > 1; if (q.wait > 0 && (q.wait -= dt) <= 0) { q.wait = 0; q.v += 0.5 + Math.random() * 0.4; if (full && d < 45) tone(ctx, KINDS[i].note, 2.2, 0.16 * (1 - d / 45)) } const h = Math.min(dt, 0.05), push = (0.05 + 0.05 * Math.sin(T * 0.7 + i * 0.5)) * w; q.v += ((push - q.a) * 14 - q.v * 0.9) * h; q.a += q.v * h; q.b = 0.05 * Math.sin(T * 1.7 + i * 2); g.rotation.set(-q.a, ARCH.yaw + q.b * 0.4, q.b * w); if (g.children[1]) g.children[1].rotation.y = i * 1.3 + Math.sin(T * 0.6 + i) * 0.7 })
}
