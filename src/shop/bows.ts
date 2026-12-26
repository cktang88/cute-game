/** The kite that lost its tail lost it all the way down: from wherever the first piece lay, a strip with two bows hangs on a twig every so often, each in sight of the last, up to Kite Overlook. Nobody has to read a number of metres to find the way. */
import * as THREE from 'three'
import { dev } from '../core/dev.ts'
import type { Ctx } from '../core/types.ts'
import { Batch, type P3 } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { KITE } from '../play/kite.ts'
import { canGo, heightAt, pathCurves, waterAt } from '../world/layout.ts'
import { did, S } from './state.ts'

type V2 = [number, number]
const UP: V2 = [116, -170], EVERY = 20, COL = ['#d9443f', '#e0a83a', '#3f8f8a']
/** Across the meadow west of the lake, from the pier to the arches: the short way, where no road runs. */
const MEADOW: V2[] = [[18, 0], [21, -18], [22, -40], [20, -62], [19, -84], [22, -106], [26, -128]]
let g: THREE.Group | null = null, list: { at: V2; o: THREE.Group; tail: THREE.Object3D }[] = [], slow = 0, from = ''
const mark = () => S.did.find(d => d.startsWith('bow@')) ?? '', live = () => !!mark() && !KITE.mine && !S.did.includes('th-up')
/** The shortest way along roads and the meadow, as points two metres apart. */
export function route(a: V2): V2[] {
  const P: V2[] = [], next: [number, number][][] = [], add = (p: V2) => { P.push(p); next.push([]); return P.length - 1 }, join = (i: number, j: number) => { const l = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); next[i].push([j, l]); next[j].push([i, l]) }
  for (const c of [...pathCurves, MEADOW]) { let last = -1; for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const j = add([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); if (last >= 0) join(last, j); last = j } } }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(P[i][0] - P[j][0]) < 2 && Math.abs(P[i][1] - P[j][1]) < 2) join(i, j)
  const near = (q: V2) => P.reduce((b, p, i) => Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(P[b][0] - q[0], P[b][1] - q[1]) ? i : b, 0), s = near(UP), e = near(a), d = P.map(() => 1e9), via = P.map(() => -1), open = new Set([s]); d[s] = 0
  while (open.size) { let i = -1; for (const q of open) if (i < 0 || d[q] < d[i]) i = q; open.delete(i); if (i === e) break; for (const [j, l] of next[i]) if (d[i] + l < d[j]) { d[j] = d[i] + l; via[j] = i; open.add(j) } }
  const out: V2[] = []; for (let i = e; i >= 0; i = via[i]) out.push(P[i]); return out
}
const dry = (x: number, z: number) => canGo(x, z) && waterAt(x, z) < heightAt(x, z) - 0.05
/** Where the twigs stand: beside the way, on dry ground, turn and turn about. */
export function spots(a: V2): V2[] {
  const w = route(a), out: V2[] = []; let s = EVERY - 11
  for (let i = 1; i < w.length; i++) { s += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); if (s < EVERY || Math.hypot(w[i][0] - UP[0], w[i][1] - UP[1]) < 14) continue
    const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]) || 1, nx = -(w[i][1] - w[i - 1][1]) / l, nz = (w[i][0] - w[i - 1][0]) / l, side = out.length % 2 ? 1 : -1
    const q = [2.1, -2.1, 3.2, -3.2, 1.2].map(o => [w[i][0] + nx * o * side, w[i][1] + nz * o * side] as V2).find(([x, z]) => dry(x, z) && ![...ctx.spaces.world.colliders].some(c => { const o = c as { x?: number; z?: number; r?: number; hx?: number; hz?: number }; return o.x !== undefined && Math.hypot(o.x - x, o.z! - z) < (o.r ?? Math.max(o.hx ?? 0, o.hz ?? 0)) + 0.5 })); if (!q) continue
    s = 0; out.push(q) }
  return out
}
let ctx: Ctx, twig: THREE.BufferGeometry | null = null, tails: THREE.BufferGeometry[] = []
const TOP = 2.75
function shapes() {
  const b = new Batch(6200); b.use('bark', '#a5835a'); b.tube([[0, -0.25, 0], [0.04, 0.9, 0.02], [-0.03, 1.9, 0], [0.02, TOP + 0.12, -0.02]], t => 0.042 * (1 - t * 0.45), 8); b.use('cloth', '#f2e3bd'); b.cyl(0.045, 0.045, 0.09, 0.018, TOP - 0.05, -0.02, 10); twig = b.mesh(uber).geometry
  // a string with four bows, each of two wings pinched in the middle, as one ties them out of rag
  tails = [0, 1, 2].map(n => { const q = new Batch(6201 + n), at = (k: number): P3 => [k * 0.46, -k * k * 0.05, Math.sin(k * 1.9 + n) * 0.1]; q.use('cloth', '#f2e3bd'); q.tube([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.3].map(at), 0.014, 6)
    for (const k of [1, 2, 3, 4]) { const [x, y, z] = at(k), w = 0.36 - k * 0.025; q.use('cloth', COL[(k + n) % 3], { v: 0.03 }); q.push(x, y, z, Math.sin(k * 2 + n) * 0.5, 0, (k % 2 ? 1 : -1) * 0.16 - k * 0.09); for (const s of [-1, 1]) { q.push(0, 0, 0, 0, s * 0.22); q.prism(([[-0.035, 0], [-0.17, w * 0.93], [-0.05, w * 0.84], [0.06, w], [0.17, w * 0.9], [0.035, 0]] as [number, number][]).map(([a, c]) => [a, c * s] as [number, number]), 0.022); q.pop() } q.ball(0.05, 0, 0, 0); q.pop() } return q.mesh(uber).geometry })
}
function lay() {
  const m = mark(); if (from === m && g) return; from = m; g ??= Object.assign(new THREE.Group(), { name: 'shop:bows' }); if (!g.parent) ctx.spaces.world.scene.add(g); for (const q of list) g.remove(q.o); list = []; if (!m) return; if (!twig) shapes()
  const [x, z] = m.slice(4).split(',').map(Number)
  spots([x, z]).forEach((at, i) => { const o = new THREE.Group(), t = new THREE.Mesh(twig!, uber), f = new THREE.Mesh(tails[i % 3], uber); t.rotation.y = i * 2.1; t.castShadow = f.castShadow = true; f.position.set(0.04, TOP, -0.02); o.add(t, f); o.position.set(at[0], heightAt(at[0], at[1]), at[1]); g!.add(o); list.push({ at, o, tail: f }) })
}
/** The first piece has been picked up here, or somebody has told of it here. */
export function bowsAt(c: Ctx) { if (!mark()) { const p = c.player.position; did(`bow@${Math.round(p.x)},${Math.round(p.z)}`) } lay() }
/** The next one on the way: the one after the nearest, once one stands by it. Where to look, and no number. */
export function nextBow(end: { x: number; z: number }): { at: { x: number; z: number }; way?: string } {
  if (!live() || !list.length || !ctx) return { at: end }; const p = ctx.player.position; let k = 0; list.forEach((q, i) => { if (Math.hypot(q.at[0] - p.x, q.at[1] - p.z) < Math.hypot(list[k].at[0] - p.x, list[k].at[1] - p.z)) k = i })
  if (Math.hypot(list[k].at[0] - p.x, list[k].at[1] - p.z) < 9) k++; if (k >= list.length) return { at: end, way: 'Just up there' }; return { at: { x: list[k].at[0], z: list[k].at[1] }, way: 'The next bow' }
}
export function setupBows(c: Ctx) {
  ctx = c; dev({ group: 'People', label: 'The kite\'s bows', find: 'kite tail bows trail', state: () => mark() ? `${list.length} twigs from ${mark().slice(4)}` : 'Not begun', actions: { 'From here': x => { S.did = S.did.filter(d => !d.startsWith('bow@') && d !== 'th-up'); bowsAt(x) } } })
}
export function bowsTick(c: Ctx, dt: number) {
  if ((slow -= dt) < 0) { slow = 0.5; const on = live(); if (S.did.some(d => d.startsWith('th-kite@')) && !mark() && on === false && !KITE.mine && !S.did.includes('th-up')) bowsAt(c); if (mark() !== from) lay(); if (g) g.visible = live() }
  if (!g?.visible || c.space.id !== 'world') return; const p = c.player.position
  for (let i = 0; i < list.length; i++) { const q = list[i], d = Math.hypot(q.at[0] - p.x, q.at[1] - p.z); q.o.visible = d < 120; if (d < 60) { q.tail.rotation.y = 0.5 + Math.sin(c.time * 1.7 + i) * 0.28; q.tail.rotation.z = 0.06 + Math.sin(c.time * 4.1 + i * 2) * 0.13 } }
}
export const bowsTest = { spots, route, nextBow, get list() { return list } }
