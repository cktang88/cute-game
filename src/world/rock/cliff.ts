/**
 * Raises a cliff in the world from the stone kit.
 *   raise(ctx, group, 'name', hill, { palette, mossy })   stacks blocks along a hill (see Hill in stack.ts), draws them in three levels of detail,
 *                                                         lays turf on the treads, casts shadow and makes every block as solid as it looks
 *   settle(ctx, group, 'name', spots, { palette })        loose stones: spots of [x, z, size, height of the middle above the ground]
 */
import { seeThrough } from '../../critters/veil.ts'
import { paintGrain } from './grain.ts'
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { heightAt, heightGrid, pathDist } from '../layout.ts'
import { clamp, rng } from '../maths.ts'
import { shadowProxy, shadowRule } from '../sun.ts'
import { block, egg, geometry } from './kit.ts'
import { type Detail, type Packed, type Tile, pack, refine } from './detail.ts'
import { type Palette, PALETTES, stoneMaterial, turfMaterial } from './material.ts'
import { type Cut, type Mesh, type V3, hull, mesh } from './solid.ts'
import { mass, past } from './weather.ts'
import { type Block, type Hill, blades, placed, skinSlowly, stacking, topOf, turf } from './stack.ts'

export interface Dress { palette?: Palette; /** 0..1 moss on what faces up */ mossy?: number; /** centre and reach of spray that keeps the stone dark */ wet?: [number, number, number]; /** length of the blades on the turf, 0 for none */ blade?: number; bare?: boolean }
const eye = new THREE.Vector3(), near = new THREE.Vector3()
/** One mesh holding several levels one after another; just before each draw we point at the right one. */
function levels(ctx: Ctx, parts: Mesh[] | Packed, far: number[], mat: THREE.Material, name: string) {
  const { P, N, S, I, from, count, box, sphere } = Array.isArray(parts) ? pack(parts) : parts
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aStone', new THREE.BufferAttribute(S, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere().copy(sphere); g.userData.first = count[0]; g.boundingBox = new THREE.Box3().copy(box); const m = new THREE.Mesh(g, mat), k = ctx.quality === 'high' ? 1.4 : ctx.quality === 'medium' ? 1 : .55; m.name = name; m.userData.lod = false; m.receiveShadow = true; m.matrixAutoUpdate = false
  m.onBeforeRender = (_r, _s, cam) => { const d = g.boundingBox!.clampPoint(eye.setFromMatrixPosition(ctx.cam.camera.matrixWorld), near).distanceTo(eye) * ((cam as unknown) === ctx.cam.camera ? 1 : 3); let i = 0; while (i < far.length && d > far[i] * k) i++; i < from.length ? g.setDrawRange(from[i], count[i]) : g.setDrawRange(0, 0) }
  return m
}
function* draw(ctx: Ctx, grp: THREE.Object3D, name: string, blocks: Block[], tiles: number[][], o: Dress): Generator<void, void> {
  const low = ctx.quality === 'low', mat = seeThrough(stoneMaterial(o.palette ?? PALETTES.valley, o.mossy ?? .55, o.wet)) /* critters: opens between the lens and the hero */, grass = turfMaterial(), leaf = turfMaterial(true)
  const shade = mesh() // the far level drawn in a little casts the shadow
  for (const [i, t] of tiles.entries()) {
    if (!t.length) continue; yield; const only = new Set(t.map(k => blocks[k])), far = mesh(); yield* skinSlowly(blocks, 2, heightAt, far, only); const b0 = shade.P.length / 3; far.P.forEach((v, k) => { shade.P.push(v - far.N[k] * .14); shade.N.push(far.N[k]) }); for (const s of far.S) shade.S.push(s); for (const k of far.I) shade.I.push(k + b0)
    const tile: Tile = { indices: t, low, far: pack([far]) }
    const stone = levels(ctx, tile.far, [], mat, `${name} ${i}`); grp.add(stone)
    const { x, z } = tile.far.box.getCenter(new THREE.Vector3())
    let sod: THREE.Mesh | undefined
    const tufts = (data: Packed) => {
      const b = levels(ctx, data, low ? [30] : [16, 60], leaf, `${name} blades ${i}`)
      b.userData.noReflect = true; grp.add(b)
    }
    later.push({ x, z, blocks, tile, done(data) {
      grp.add(levels(ctx, data.stone, low ? [30] : [20, 62], mat, stone.name))
      grp.remove(stone); stone.geometry.dispose()
      if (sod && data.sod) {
        grp.add(levels(ctx, data.sod, [30, 420], grass, sod.name))
        grp.remove(sod); sod.geometry.dispose()
      }
      if (data.tufts) tufts(data.tufts)
    } })
    if (o.bare) continue; yield
    const T = turf(blocks, 1, heightAt, only); if (!T.I.length) continue; yield
    const coarse = pack([T])
    sod = levels(ctx, coarse, [low ? 160 : 420], grass, `${name} turf ${i}`); grp.add(sod)
    T.roots.forEach(([x, y, z], k) => { if (k % 2 === 0) ledges.push([x, y, z]) })
    if (!low) tile.cover = { coarse, blade: o.blade ?? .34, seed: i + 3 }
    else if (o.blade !== 0) tufts(pack([blades(T.roots.filter((_, k) => k % 2 === 0), 5, .34, i + 3)]))
  }
  const cast = shadowProxy(new THREE.Mesh(geometry(shade), new THREE.MeshBasicMaterial())); cast.name = name + ':shadow'; if (low) shadowRule(cast, { within: 45 }); grp.add(cast)
}
/** One tile in flight at a time. The coarse mesh, solid ground and shadows
 * are already present. Keep the job until installation so a failed worker
 * can finish the very same tile with the time-sliced path. */
interface Job { x: number; z: number; blocks: Block[]; tile: Tile; done(data: Detail): void }
const later: Job[] = []
let worker: Worker | null = null, groups: Block[][] = [], active: Job | undefined
let ready: Detail | undefined, fallback: Generator<void, Detail> | undefined, timer = 0
function stopWorker() {
  clearTimeout(timer); worker?.terminate(); worker = null; groups = []
}
// Keep the Float32 crown samples used for the coarse turf and collision
// surface. Newly evaluating a cold sample gives a slightly different height.
function topsOf(groups: Block[][]) {
  const tops = new Map<Cut[], Float32Array>()
  for (const blocks of groups) for (const b of blocks) for (const cuts of b.solids) tops.set(cuts, mass(cuts).map)
  return tops
}
/** Stones settled after the start: the worker has to know them too. */
function tellWorker() {
  if (!worker) return
  const more = [...new Set(later.map(job => job.blocks))].filter(l => !groups.includes(l)); if (!more.length) return
  try { groups.push(...more); worker.postMessage({ more, tops: topsOf(more) }) } catch { stopWorker() }
}
function startWorker() {
  if (!later.length || typeof Worker === 'undefined') return
  try {
    worker = new Worker(new URL('./detail.worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = e => { e.preventDefault(); stopWorker() }
    worker.onmessageerror = stopWorker
    worker.onmessage = ({ data }: MessageEvent<Detail>) => { clearTimeout(timer); ready = data }
    groups = [...new Set(later.map(job => job.blocks))]
    worker.postMessage({ heights: heightGrid, groups, tops: topsOf(groups) })
  } catch { stopWorker() }
}
/** The baked tile every stone wears, painted a few milliseconds a frame before anything else. */
let painting: Generator<void, void> | null = paintGrain()
export function tendRock(ctx: Ctx) {
  if (painting) { const t0 = performance.now(), most = /[?&]test=1/.test(location.search) ? 60 : 3; do if (painting.next().done) { painting = null; break } while (performance.now() - t0 < most) }
  if (!later.length) return
  if (!active) {
    const p = ctx.player.position
    let best = Infinity
    for (const job of later) {
      const d = Math.hypot(job.x - p.x, job.z - p.z)
      if (d < best - .1) { best = d; active = job }
    }
    if (worker && active) {
      try {
        timer = window.setTimeout(stopWorker, 30000)
        worker.postMessage({ group: groups.indexOf(active.blocks), tile: active.tile })
      } catch { stopWorker() }
    }
  }
  if (!active || (worker && !ready)) return
  if (!ready) {
    fallback ??= refine(active.blocks, active.tile, heightAt)
    const start = performance.now(), most = /[?&]test=1/.test(location.search) ? 60 : 3
    do {
      const step = fallback.next()
      if (step.done) { ready = step.value; break }
    } while (performance.now() - start < most)
    if (!ready) return
    fallback = undefined; took.local++
  } else took.background++
  active.done(ready); later.splice(later.indexOf(active), 1)
  active = ready = undefined
  if (!later.length) stopWorker()
}
/** Spots on open treads, for anything that wants to grow there. */
export const ledges: [number, number, number][] = []

const hard = new Map<string, Block[]>()
/** Boxes only come near a leaning stone. Whoever got past them is put out again through the nearest side, exactly. */
const safe = new THREE.Vector3()
/** The player asks the space after every move where it may be, so nobody is ever drawn inside the stone. */
function guard(ctx: Ctx) { if (guarded) return; guarded = true; const W = ctx.spaces.world, was = W.clamp; W.clamp = p => { was.call(W, p); keepOut(p) } }
let guarded = false
function keepOut(p: THREE.Vector3) {
  const l = hard.get(Math.floor(p.x / 6) + ',' + Math.floor(p.z / 6)); if (!l) { safe.copy(p); return }
  const stuck = () => l.some(b => p.y + .45 >= b.y0 && p.y <= b.y1 && b.solids.some(k => past(mass(k), p.x, p.y + .45, p.z) < -.03))
  const x0 = p.x, z0 = p.z; pushOut(p, l); if (stuck()) pushOut(p, l); const way = Math.hypot(p.x - x0, p.z - z0), free = !stuck()
  if (free && way < .3) { safe.copy(p); return }
  // a long way out is no push but a throw: back to where there was room, and if there is none left at this height, out by small steps
  if (safe.distanceTo(p) < 3) { const X = p.x, Z = p.z; p.x = safe.x; p.z = safe.z; if (!stuck() && Math.hypot(safe.x - x0, safe.z - z0) < .6) return; p.x = X; p.z = Z }
  if (free) { const k = Math.min(1, .12 / way); p.x = x0 + (p.x - x0) * k; p.z = z0 + (p.z - z0) * k; return }
  p.x = x0; p.z = z0; const d = Math.hypot(safe.x - x0, safe.z - z0); if (d < 3 && d > 0) { const k = Math.min(1, .12 / d); p.x += (safe.x - x0) * k; p.z += (safe.z - z0) * k } // a nook too narrow to stand in: back to where there was room
}
function pushOut(p: THREE.Vector3, l: Block[]) {
  for (const b of l) { if (p.y + .45 < b.y0 || p.y > b.y1) continue
    for (const k of b.solids) { let best = 1.6, nx = 0, nz = 0
      const m = mass(k); if (past(m, p.x, p.y + .45, p.z) > 0) continue
      { const dx = p.x - m.c[0], dz = p.z - m.c[2], l = Math.hypot(dx, dz) || 1; nx = dx / l; nz = dz / l; for (let u = .08; u < 1.6; u += .08) if (past(m, p.x + nx * u, p.y + .45, p.z + nz * u) > 0) { best = u; break } }
      if (best < 1.6) { p.x += nx * (best + .01); p.z += nz * (best + .01) } } }
}
/** Solid exactly where it is seen: walls up to where the top begins, and a floor on the top. */
function* firm(ctx: Ctx, blocks: Block[]): Generator<void, void> {
  guard(ctx); const W = ctx.spaces.world, cells = new Map<string, Block[]>(), C = 6
  for (const b of blocks) { yield
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw); let big = false
    for (const k of b.solids) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of mass(k).at) { const dx = p[0] - b.x, dz = p[2] - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c; x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); z0 = Math.min(z0, lz); z1 = Math.max(z1, lz) }
      const hx = (x1 - x0) * .47, hz = (z1 - z0) * .47, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, X = b.x + mx * c + mz * s, Z = b.z - mx * s + mz * c, r = Math.max(hx, hz)
      let rim = 1e9; for (const [u, v] of [[0, 0], [.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75]]) { const t = topOf([k], X + u * hx * c + v * hz * s, Z - u * hx * s + v * hz * c); if (t > -1e8) rim = Math.min(rim, t) }
      if (rim > 1e8 || r < .3 || rim < heightAt(X, Z) - 1.5 && b.y1 < heightAt(X, Z) - 1) continue; big = true
      W.colliders.add(b.loose && r < 1.6 ? { kind: 'circle', x: X, z: Z, r: Math.min(hx, hz) * 1.02, y0: b.y0 - 1, y1: b.y1, top: (x, z) => topOf([k], x, z) } : { kind: 'box', x: X, z: Z, hx, hz, yaw: b.yaw, y0: b.y0 - .4, y1: rim, top: (x, z) => topOf([k], x, z) })
    }
    if (big && (!b.loose || Math.min(b.w, b.d) > 1.6)) { const R = (b.w + b.d) * .6; for (let i = Math.floor((b.x - R) / C); i <= Math.floor((b.x + R) / C); i++) for (let j = Math.floor((b.z - R) / C); j <= Math.floor((b.z + R) / C); j++) { const q = i + ',' + j; let l = cells.get(q); if (!l) cells.set(q, l = []); l.push(b) } }
  }
  for (const b of blocks) { const R = (b.w + b.d) * .6, y = 6; for (let i = Math.floor((b.x - R) / y); i <= Math.floor((b.x + R) / y); i++) for (let j = Math.floor((b.z - R) / y); j <= Math.floor((b.z + R) / y); j++) { const q = i + ',' + j; let l = hard.get(q); if (!l) hard.set(q, l = []); l.push(b) } }
  took.blocks.push(...blocks); let ax = 1e9, bx = -1e9, az = 1e9, bz = -1e9; for (const b of blocks) { ax = Math.min(ax, b.x - b.w - b.d); bx = Math.max(bx, b.x + b.w + b.d); az = Math.min(az, b.z - b.w - b.d); bz = Math.max(bz, b.z + b.w + b.d) }
  W.platforms.add((x, z) => { if (x < ax || x > bx || z < az || z > bz) return -Infinity; const l = cells.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!l) return -Infinity; let h = -Infinity; for (const b of l) { const t = topOf(b.solids, x, z); if (t > h) h = b.tread ? t + .08 : t } return h })
}

export function raise(ctx: Ctx, grp: THREE.Object3D, name: string, f: Hill, o: Dress = {}) { jobs.push(raising(ctx, grp, name, f, o)) }
function* raising(ctx: Ctx, grp: THREE.Object3D, name: string, f: Hill, o: Dress): Generator<void, void> {
  const blocks = yield* stacking({ ...f, free: (x, z, r) => pathDist(x, z) > 2.4 + r && (f.free?.(x, z, r) ?? true) }), n = Math.max(1, Math.round((f.s1 - f.s0) / 20)), tiles: number[][] = Array.from({ length: n }, () => []); f.hew?.(blocks)
  blocks.forEach((b, i) => tiles[clamp(Math.floor((b.s - f.s0) / (f.s1 - f.s0) * n), 0, n - 1)].push(i)); yield* draw(ctx, grp, name, blocks, tiles, o); yield* firm(ctx, blocks)
}
const jobs: Generator<void, void>[] = []
/** Does what raise() and settle() were asked for, 12 ms at a time, so that loading goes on breathing. */
export async function buildRock() { for (let g; (g = jobs.shift());) for (;;) { const t0 = performance.now(); let done = false; do done = !!g.next().done; while (!done && performance.now() - t0 < 12); const ms = performance.now() - t0; took.ms += ms; took.longest = Math.max(took.longest, ms); if (done) break; await breathe() } startWorker() }
const pipe = new MessageChannel(), waiting: (() => void)[] = []; pipe.port1.onmessage = () => waiting.shift()?.(); const breathe = () => new Promise<void>(r => { waiting.push(r); pipe.port2.postMessage(0) })
/** Milliseconds spent stacking, for the budget. */
export const took = { ms: 0, longest: 0, background: 0, local: 0, get pending() { return later.length }, blocks: [] as Block[] }; (globalThis as any).__rock = took
/** How far the ground falls away under a stone: on a slope it sits deeper, on a wall it cannot sit at all. */
const slump = (x: number, z: number, s: number) => { const h = Math.max(heightAt(x, z), -.9); let d = 0; for (let a = 0; a < 6; a++) d = Math.max(d, h - Math.max(heightAt(x + Math.cos(a * 1.047) * s * .8, z + Math.sin(a * 1.047) * s * .8), -.9)); return d }
/** Loose stones, each its own shape: spots of [x, z, half width, metres its middle stands above the ground, 1 if it leans on a wall]. */
export function settle(ctx: Ctx, grp: THREE.Object3D, name: string, spots: readonly (readonly number[])[], seed: number, o: Dress = {}) {
  const r = rng(seed), blocks = spots.filter(([x, z, s, , wall]) => wall || slump(x, z, s) < s * 1.1 && pathDist(x, z) > 1.4 + s * 1.15).map(([x, z, s, dy], i): Block => {
    const v: V3 = [s * (2 + .5 * r()), s * (1.45 + .5 * r()), s * (1.7 + .4 * r())], g = Math.max(heightAt(x, z), -.9) - slump(x, z, s) * .55, y0 = g + dy - v[1] * .5, yaw = r() * 6.283
    return { solids: [placed(r() < .6 ? egg(r, v, 9 + Math.floor(r() * 3)) : block(r, v, { corners: 3, flakes: 2, taper: .1 }), yaw, (r() - .5) * .24, (r() - .5) * .24, [x, y0, z])], x, z, s: 0, w: v[0], d: v[2], yaw, y0, y1: y0 + v[1], bevel: clamp(s * .17, .04, .3), seed: seed + i * 7, tread: false, loose: true } })
  const tiles = new Map<string, number[]>(); blocks.forEach((b, i) => { const k = Math.floor(b.x / 24) + ',' + Math.floor(b.z / 24); let l = tiles.get(k); if (!l) tiles.set(k, l = []); l.push(i) })
  jobs.push((function* () { yield* draw(ctx, grp, name, blocks, [...tiles.values()], { bare: true, palette: PALETTES.boulder, ...o }); yield* firm(ctx, blocks) })())
}
/** The same for whoever builds after the cliffs are done. */
export function settleNow(...a: Parameters<typeof settle>) { settle(...a); for (let g; (g = jobs.shift());) while (!g.next().done); tellWorker() }
