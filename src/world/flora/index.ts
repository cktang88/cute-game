import { POSTS } from '../rock/hewn.ts'
import { squeeze } from '../../core/squeeze.ts'
import { topOf } from '../../critters/tops.ts'
import type * as THREE from 'three'
import type { Collider, Ctx, System } from '../../core/types.ts'
import { heightAt, pathDist } from '../layout.ts'
import { _guests, _relist, _stands, clearGround, clearVersion, isClear } from './api.ts'
import { sowCrags } from './crag.ts'
import { createGrass } from './grass.ts'
import { shared } from './material.ts'
import { SEATS, addDouble, indexPicks, repick, savePicks, stepPicks } from './picks.ts'
import { createParticles } from './particles.ts'
import { theStand } from './place.ts'
import { double, makePlants, type Plant, type PlantId } from './plants.ts'
import { Bag, BURIED, Scatter, all, type ScatterOpt, applyClearing, cullAll, scatterStats, yawOn } from './scatter.ts'
import { cardGeometry, cards, shoot, type Shape } from './impostor.ts'
import { layerTexture } from './texture.ts'
import { WIDE } from '../lands.ts'
import type { Sower } from './lands.ts'
import { shapeOf } from './grove.ts'
import { bearers, createBlossoms, type Bearer } from './blossom.ts'
import { KINDS, SPEC, poise, shapesOf, stretch, type Kind } from './trees.ts'
import { plantBags } from './understorey.ts'
export { treeList, shakeables, shakeTree, clearGround, restoreGround } from './api.ts'
/** Tint range per kind: every tree is a slightly different green, and maples run from gold to crimson. */
const TINT: Record<Kind, (r: number, q: number) => [number, number, number]> = {
  oak: (r, q) => [0.86 + r * 0.32, 0.93 + q * 0.16, 0.8 + r * 0.2], birch: (r, q) => [0.8 + r * 0.24, 0.92 + q * 0.12, 0.98], pine: (r, q) => [0.85 + r * 0.25, 0.92 + q * 0.18, 0.95 + r * 0.15], beech: (r, q) => [0.85 + r * 0.3, 0.92 + q * 0.18, 0.9],
  willow: (r, q) => [0.98 + r * 0.16, 1 + q * 0.1, 0.92], cherry: (r, q) => [1 + r * 0.05, 0.9 + q * 0.13, 0.96 + q * 0.08], maple: (r, q) => [0.84 + r * 0.2, 0.95 + q * q * 0.5, 0.85 + r * 0.25], elder: (r, q) => [0.85 + r * 0.2, 0.98 + q * 0.12, 0.92 + r * 0.12],
}
/** One scatter per plant, or one per piece of a patch that is picked piece by piece. */
function sow(name: string, p: Plant, low: boolean, scene: THREE.Scene, bag: Bag, opt: ScatterOpt, far: number) {
  const fit = (l: Plant['lods']) => low && l.length > 1 ? l.slice(p.hero ? 2 : 1).map((q, i) => i ? q : { ...q, near: 0 }) : l
  if (p.parts) p.parts.forEach((q, i) => new Scatter(`${name}:${i}`, scene, fit(q.lods), bag, { ...opt, mid: q.mid, count: q.count }, far)); else new Scatter(name, scene, fit(p.lods), bag, { ...opt, mid: p.mid }, far)
}
let host = (_k: PlantId, _b: Bag) => {}, refresh = () => {}, settled = false, weeded = false, weeding: Generator<void, void, void> | null = null, indexed = false, seen = 0
const mine = new Set<Collider>(), /** World's, built before the plants */ older = new Set<Collider>()
/** Is this spot inside something built, or under its floor? */
function inBuilt(ctx: Ctx, x: number, y: number, z: number, from: Iterable<Collider>) { const W = ctx.spaces.world, top = W.groundAt(x, z, y + 1.6) - y; if (top > 0.3) return true
  for (const c of from) { if ((c.y0 ?? -99) > y + 1.5 || (c.y1 ?? 999) < y + 0.4 || (c.kind === 'circle' && c.r > 12)) continue; const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle') { if (dx * dx + dz * dz < c.r * c.r) return true; continue } const a = c.yaw ?? 0, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) < c.hx && Math.abs(v) < c.hz) return true } return false }
let crags: ReturnType<typeof sowCrags> | null = null
let outer: Sower | null = null, asked = false
function footprint(c: Extract<Collider, { kind: 'box' }>) { const a = c.yaw ?? 0, cs = Math.cos(a), sn = Math.sin(a); if (c.hx > 30 || c.hz > 30) return
  for (let u = -c.hx; u <= c.hx + 0.01; u += Math.min(0.5, c.hx)) for (let v = -c.hz; v <= c.hz + 0.01; v += Math.min(0.5, c.hz)) clearGround(c.x + u * cs + v * sn, c.z - u * sn + v * cs, 0.36, true) }
/** How far the drawn trunk with its root flare stands out at chest height, in trunk radii (measured on every shape at 0.9 m): nobody stands inside one. */
const GIRTH: Record<Kind, number> = { oak: 1.62, birch: 1.14, pine: 1.17, beech: 1.46, willow: 1.42, cherry: 1.17, maple: 1.18, elder: 2.15 }
const step = () => new Promise(r => setTimeout(r))
export const floraSystems: System[] = [{
  name: 'flora:trees',
  async setup(ctx) {
    for (const c of ctx.spaces.world.colliders) older.add(c)
    const scene = ctx.spaces.world.scene, far = ctx.quality === 'high' ? 1 : ctx.quality === 'medium' ? 0.8 : 0.55, fine = ctx.quality !== 'low'
    const tex = layerTexture()
    const st = theStand(), bags = new Map<string, Bag>(), away = new Bag(), shapes: (Shape | undefined)[] = [], mid = fine ? 58 : 66, cherries: (Omit<Bearer, 'geo'> & { v: number })[] = [], leaves = new Map<string, THREE.BufferGeometry>(), frac = (v: number) => v - Math.floor(v)
    const slot = new Map<Kind, number>(); { let n = 0; for (const k of KINDS) { slot.set(k, n); n += shapesOf(k) } } // where a kind's pictures start in the atlas
    for (const t of st.trees) if (inBuilt(ctx, t.x, t.y, t.z, older)) t.gone = true; _relist()
    for (const t of st.trees) { if (t.gone) continue; const r = frac(t.x * 7.13 + t.z * 3.31), q = frac(t.x * 2.77 - t.z * 5.19), tint = TINT[t.kind](r, q), warm = frac(t.x * 4.71 + t.z * 1.17), pose = poise(t.kind, t.x, t.z), deep = 0.66 + 0.54 * frac(t.x * 0.37 + t.z * 5.83); for (let i = 0; i < 3; i++) tint[i] *= (t.kind === 'cherry' ? 1 : [0.86 + 0.34 * warm, 1, 1.12 - 0.3 * warm][i]) * (t.kind === 'cherry' ? 0.9 + deep * 0.1 : deep + (i === 2 ? (1 - deep) * 0.35 : 0)) // neighbours differ in depth, so a wood reads as trees and not as one hedge
      { const k = t.kind + t.variant % shapesOf(t.kind); let b = bags.get(k); if (!b) bags.set(k, b = new Bag()); b.add(t.x, t.y, t.z, t.s, yawOn(t.yaw, t.x, t.z), tint, 100 + pose.tall + pose.lean, r) }
      if (t.kind === 'cherry' && !t.rim) cherries.push({ x: t.x, y: t.y, z: t.z, s: t.s, yaw: t.yaw, tall: stretch(pose.tall), tip: pose.lean * 0.3, seed: r, tint, v: t.variant % shapesOf(t.kind) })
      away.add(t.x, t.y, t.z, t.s, t.yaw, tint, slot.get(t.kind)! + t.variant % shapesOf(t.kind) + 32 * pose.tall + pose.lean, r)
      if (!t.rim) { const D = pathDist(t.x, t.z), r0 = SPEC[t.kind].trunk * t.s, thin = r0 * 1.12 + 0.06, R = Math.max(thin, Math.min(r0 * GIRTH[t.kind] + 0.06, D - 2.2)); if (D > 2.2 + thin) ctx.spaces.world.colliders.add({ kind: 'circle', x: t.x, z: t.z, r: R }) } }
    for (const k of KINDS) { const big = SPEC[k].h
      // Each shape is kept at every distance, so nothing changes outline as you walk up to it.
      for (let v = 0; v < shapesOf(k); v++) { const b = bags.get(k + v); if (!b) continue; const g = await shapeOf(k, v), near = k === 'pine' ? 20 : 27; leaves.set(k + v, fine ? g.near : g.mid); shapes[slot.get(k)! + v] = { geo: g.near, kind: KINDS.indexOf(k) }
        new Scatter(k + v, scene, fine ? [{ geo: g.near, near: 0, far: near }, { geo: g.mid, near, far: mid }] : [{ geo: g.mid, near: 0, far: mid }], b, { radius: big * 0.56, cell: 10 }, far)
        new Scatter(k + v + 'shade', scene, [], b, { radius: big * 0.56, cell: 12, shadow: { geo: g.shadow, far: !fine ? 42 : k === 'elder' ? 70 : 95 } }) } }
    // Cherries flower for real within arm's reach.
    bearers.push((e, r, found) => { for (const q of cherries) if (Math.hypot(q.x - e.x, q.z - e.z) < r) found({ ...q, geo: leaves.get('cherry' + q.v)! }) }); createBlossoms(scene, ctx.quality)
    savePicks(ctx); { const t = await tex; if ((shared.uLayers.value = squeeze(ctx.renderer, t)) !== t) t.dispose() }
    const t0 = performance.now(), atlas = shoot(ctx.renderer, shapes, ctx.quality === 'high' ? 224 : 128); ;(window as any).__bake = performance.now() - t0
    new Scatter('treesfar', scene, [{ geo: cardGeometry(), near: mid, far: 620 }], away, { radius: SPEC.elder.h * 0.56, cell: 12, mat: cards(atlas) }, far)
    for (const t of st.stumps) ctx.spaces.world.colliders.add({ kind: 'circle', x: t.x, z: t.z, r: 0.45, y1: heightAt(t.x, t.z) + 0.7 })
    const prev = scene.onBeforeRender
    scene.onBeforeRender = function (rn, s, cam, ...rest) { prev.call(this, rn, s, cam, ...rest); if ((cam as unknown) === ctx.cam.camera) cullAll(cam) }
    ;(window as any).__flora = scatterStats
  },
}, {
  name: 'flora:understorey',
  async setup(ctx) {
    const scene = ctx.spaces.world.scene, plants = makePlants(), q = ctx.quality, far = q === 'high' ? 1 : q === 'medium' ? 0.8 : 0.6; await step()
    host = (k, bag) => { const p = plants[k]; sow(k + ':guest', p, q === 'low', scene, bag, { radius: p.radius, bend: p.bend, cell: 14 }, far) }
    for (const k of ['daisy', 'poppy', 'buttercup'] as const) { const b = new Bag(); for (let i = 0; i < SEATS; i++) b.add(i * 20 - 120, -900, 0, 1, 0); sow('double:' + k, double(k), q === 'low', scene, b, { radius: 0.8, bend: 1, cell: 14 }, far); addDouble(k, all[all.length - 1]) }
    for (const [k, bag] of plantBags(q === 'high' ? 1 : q === 'medium' ? 0.75 : 0.42)) { const p = plants[k as PlantId]
      if (/^(rock|stone|log|hewn)/.test(k)) for (let i = 0; i < bag.a.length; i += 8) if (Math.abs(bag.a[i + 1] - heightAt(bag.a[i], bag.a[i + 2])) < 0.6 && inBuilt(ctx, bag.a[i], bag.a[i + 1], bag.a[i + 2], older)) { bag.a[i + 1] = BURIED; bag.a[i + 3] = 0.001 }
      sow(k, p, q === 'low', scene, bag, { radius: p.radius, bend: p.bend, cell: 14, soft: !/^(rock|stone|hewn|log|stump|lily)/.test(k), shadow: q === 'low' ? undefined : p.shadow }, far)
      const top = /^(rock|stone|log|hewn)/.test(k) ? topOf(p.lods[0].geo) : null, topAt = (i: number) => top!.at(bag.a[i], bag.a[i + 1], bag.a[i + 2], bag.a[i + 3], bag.a[i + 4], bag.a[i + 6], bag.a[i + 7])
      if (k.startsWith('rock') || k === 'stone') for (let i = 0; i < bag.a.length; i += 8) { const s = bag.a[i + 3]; if (bag.a[i + 1] !== BURIED && s > 0.45 && pathDist(bag.a[i], bag.a[i + 2]) > 2.3 + s) ctx.spaces.world.colliders.add({ kind: 'circle', x: bag.a[i], z: bag.a[i + 2], r: s * 0.85, y1: bag.a[i + 1] + s * 0.75, top: topAt(i) }) }
      if (k.startsWith('hewn')) for (let i = 0; i < bag.a.length; i += 8) { const s = bag.a[i + 3], c = Math.cos(bag.a[i + 4]), n = Math.sin(bag.a[i + 4]); for (const [x, z, r, top] of POSTS[+k.slice(4)]) { if (top > .15) clearGround(bag.a[i] + (c * x + n * z) * s, bag.a[i + 2] + (c * z - n * x) * s, r * s * .8) /* no blade grows through a stone */; ctx.spaces.world.colliders.add({ kind: 'circle', x: bag.a[i] + (c * x + n * z) * s, z: bag.a[i + 2] + (c * z - n * x) * s, r: r * s, y1: bag.a[i + 1] + top * s, top: topAt(i) }) } }
      if (k.startsWith('log')) for (let i = 0; i < bag.a.length; i += 8) { const s = bag.a[i + 3], yaw = bag.a[i + 4], hx = (k === 'log1' ? 3.4 : 2.7) * s; if (bag.a[i + 1] !== BURIED && pathDist(bag.a[i], bag.a[i + 2]) > 2.4 + hx) ctx.spaces.world.colliders.add({ kind: 'box', x: bag.a[i], z: bag.a[i + 2], hx, hz: 0.45 * s, yaw, y1: bag.a[i + 1] + 0.8 * s, top: topAt(i) }) } }
  },
}, {
  name: 'flora:grass', setup(ctx) { refresh = createGrass(ctx, ctx.spaces.world.scene); for (const c of ctx.spaces.world.colliders) mine.add(c) },
  update(ctx) {
    // Whatever the other streams built by now has walls: keep plants out of them.
    if (!settled) { settled = true; for (const [k, l] of _guests) { const b = new Bag(); for (let i = 0; i < l.length; i += 7) b.add(l[i], Number.isNaN(l[i + 1]) ? heightAt(l[i], l[i + 2]) - 0.02 : l[i + 1], l[i + 2], l[i + 3], (l[i] * 7.3 + l[i + 2] * 3.1) % 6.283, [l[i + 4], l[i + 5], l[i + 6]], 0.06, Math.abs(l[i] * 1.7 + l[i + 2]) % 1 + (k.startsWith('cap') ? 4 : 0)); host(k, b) } _guests.clear(); for (const c of ctx.spaces.world.colliders) if (!mine.has(c)) { if (c.kind === 'circle') { if (c.r > 0.3 && c.r < 14) clearGround(c.x, c.z, c.r + 0.1) } else footprint(c) } }
    if (!weeded) { weeded = true; weeding = (function* () { const W = ctx.spaces.world // nothing sown comes up through a floor, a stair, a deck or a wall; plants others placed by hand (guests) stay
      const near = new Map<number, Collider[]>(), at = (v: number) => Math.floor(v / 8) + 64; for (const c of W.colliders) { if (mine.has(c) && !older.has(c)) continue; const R = c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz); if (R > 40 || (c.kind === 'circle' && c.r > 12)) continue; for (let i = at(c.x - R); i <= at(c.x + R); i++) for (let j = at(c.z - R); j <= at(c.z + R); j++) { const k = i * 4096 + j, l = near.get(k); if (l) l.push(c); else near.set(k, [c]) } }
      for (const s of all) if (s.soft && !/:guest$|^double:/.test(s.name)) yield* s.weed((x, y, z, tall) => { const g = heightAt(x, z); if (Math.abs(y - g) > 0.4) return false; const l = near.get(at(x) * 4096 + at(z)), top = W.groundAt(x, z, y + 1.6) - y; if (top > 0.12 && top < tall + 0.1 && top + y - g > 0.12) return true
        return !!l && l.some(c => { if ((c.y0 ?? -99) > y + tall || (c.y1 ?? 999) < y + 0.12) return false; const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle') return dx * dx + dz * dz < c.r * c.r; const a = c.yaw ?? 0, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < c.hx && Math.abs(v) < c.hz }) })
      })() }
    if (weeding) { const t0 = performance.now(); while (performance.now() - t0 < 2) if (weeding.next().done) { weeding = null; (window as any).__weeded = true; break } }
    if (seen !== clearVersion()) { seen = clearVersion(); applyClearing(isClear); refresh(); repick() }
    if (!crags) { crags = sowCrags(ctx.spaces.world.scene, ctx.spaces.world.groundAt, ctx.spaces.world.colliders, ctx.quality); (window as any).__crags = crags } if (ctx.space.id === 'world') crags.step(ctx.player.position.x, ctx.player.position.z)
    if (WIDE) { if (!asked) { asked = true; import('./lands.ts').then(m => { m.fell.play = () => ctx.audio.play('rustle', { pitch: 0.62 }); outer = m.sowLands(ctx.renderer, ctx.spaces.world.scene, ctx.spaces.world.colliders, ctx.quality, m.askSoil); (window as any).__sower = outer; _stands(outer.stands) }) } if (outer && ctx.space.id === 'world') outer.step(ctx.player.position.x, ctx.player.position.z, clearVersion()) }
    if (!indexed) { indexed = true; indexPicks() } stepPicks(ctx)
  },
}, { name: 'flora:particles', setup(ctx) { createParticles(ctx, ctx.spaces.world.scene) } }]
