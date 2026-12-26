/** Wild gathering: what grows where, when it comes back, and what happens when you take it. */
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { asItWas, cleared, forestAt, heightAt, HALF, inBounds, lakeDistAt, meadowAt, normalAt, pathCurves, pathDist, poi, POIS, riverDistAt, rng, slopeAt, smooth, waterAt } from '../world/layout.ts'
import { stampContact } from '../world/contact.ts'
import { clearGround, treeList } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { isDark, nightFlowers } from './dusk.ts'
import { halo, haloBegin, haloEnd, haloFor } from './halo.ts'
import { wear } from './wear.ts'
import { Batch } from './batch.ts'
import { at, hash1 } from './geo.ts'
import { buildItem, hungParts, itemParts } from './models.ts'
import { fruitDefs } from '../bake/fruit.ts'
import { bushFruit, bushModel, stageModel, type Woody } from './plants.ts'
import { bunch, eyeDist, eyeMoved, grove, hangAt, replant, seedOf, setupOrchard, TREES, treeMatrix, treeShape, type Standing } from './orchard.ts'
import { after, burst, busy, chipBurst, collect, contact, ease, glint, note, owe, sound, tween } from './fx.ts'
type Kind = 'item' | 'patch' | 'lily' | 'bush' | 'tree'
export interface Spawn { key: string; id: string; kind: Kind; x: number; y: number; z: number; yaw: number; s: number; v: number; days: number; night: boolean; luck: number; rare: number; back: number; r: number
  /** squash 0..1, wobble */ sq: number; wob: number; amp: number; dir: number; grow: number; fruit?: number[]; it?: Interactable; on: boolean }
type W = (x: number, z: number, f: number, h: number) => number
const near = (id: string, r0: number, r1: number) => { const q = poi(id); return (x: number, z: number) => 1 - smooth(r0, r1, Math.hypot(x - q.x, z - q.z)) }
const N = { lav: near('lavender', 18, 46), hollow: near('mushrooms', 16, 42), grove: near('grove', 18, 50), mother: near('greattree', 16, 44), stones: near('stones', 14, 36), grotto: near('grotto', 10, 30), mill: near('windmill', 12, 34), farm: near('windmill', 26, 64), village: near('village', 24, 50), springs: near('springs', 12, 34), blossom: near('blossom', 14, 44), log: near('log', 10, 28), home: near('home', 22, 48), falls: near('falls', 16, 40) }
const mead: W = (x, z, f) => meadowAt(x, z) * (1 - f), shoreH = (h: number) => h > 0.12 && h < 1.5 ? 1 : 0
const edge = (f: number) => smooth(0.05, 0.3, f) * smooth(0.8, 0.45, f)
/** The hedge that closes the old orchard on its far side, one bush every 2.7 m: blackthorn, rose, blackthorn, elder. */
const hedge = (which: number): [number, number][] => Array.from({ length: 13 }, (_, i) => i).filter(i => [0, 1, 0, 2][i % 4] === which).map(i => { const t = i / 12; return [-77 + 7 * (2 * t - 1) ** 2 + Math.sin(i * 2.3) * 0.4, 101 + t * 33] })
interface Rule { id: string; n: number; per: [number, number]; rad: number; w: W; s: number; days: number; kind?: Kind; night?: boolean; luck?: number; sink?: number; /** set out by hand: these places first, x and z */ at?: [number, number][] }
const RULES: Rule[] = [
  { id: 'daisy', n: 30, per: [3, 6], rad: 2.4, w: mead, s: 0.72, days: 1 },
  { id: 'poppy', n: 22, per: [3, 6], rad: 2.2, w: (x, z, f, h) => mead(x, z, f, h) * smooth(-60, 40, z), s: 0.52, days: 1, sink: -0.16 },
  { id: 'lavender', n: 20, per: [3, 6], rad: 2.2, w: (x, z, f) => (1 - f) * (N.lav(x, z) + 0.025), s: 0.72, days: 1 },
  { id: 'foxglove', n: 16, per: [2, 4], rad: 1.8, w: (_x, _z, f) => smooth(0.12, 0.35, f) * smooth(0.95, 0.6, f), s: 1.25, days: 2 },
  { id: 'bluebell', n: 22, per: [4, 7], rad: 2.4, w: (x, z, f) => smooth(0.35, 0.8, f) * (0.35 + N.grove(x, z) + N.blossom(x, z) * 0.5), s: 0.7, days: 1 },
  { id: 'sunflower', n: 8, per: [2, 4], rad: 1.8, w: (x, z, f) => (1 - f) * (N.mill(x, z) + N.village(x, z) * 0.3 + N.home(x, z) * 0.12), s: 1.45, days: 2, sink: 0.16 },
  { id: 'moonbell', n: 14, per: [1, 3], rad: 1.4, w: (x, z) => N.stones(x, z) + N.mother(x, z) + N.springs(x, z) * 0.7 + N.falls(x, z) * 0.6, s: 0.85, days: 3, night: true, luck: 0.7 },
  { id: 'chanterelle', n: 18, per: [2, 4], rad: 1.4, w: (_x, _z, f) => smooth(0.4, 0.8, f), s: 0.58, days: 2 },
  { id: 'porcini', n: 16, per: [1, 3], rad: 1.6, w: (_x, _z, f) => smooth(0.3, 0.7, f), s: 0.6, days: 2 },
  { id: 'flyagaric', n: 18, per: [2, 4], rad: 1.7, w: (_x, z, f) => smooth(0.3, 0.7, f) * (z < 40 ? 1 : 0.4), s: 0.66, days: 1 },
  { id: 'morel', n: 12, per: [1, 2], rad: 1.0, w: (x, z, f) => f * (N.mother(x, z) + N.log(x, z)) + N.log(x, z) * 0.4 + f * 0.03, s: 0.56, days: 3, luck: 0.55 },
  { id: 'glowcap', n: 22, per: [2, 4], rad: 1.3, w: (x, z, f) => (N.hollow(x, z) + N.grotto(x, z) * 0.5 + N.grove(x, z)) * f, s: 0.86, days: 2, night: true },
  { id: 'acorn', n: 14, per: [1, 3], rad: 1.8, w: (_x, z, f) => f * (z > -60 ? 1 : 0.3), s: 0.32, days: 1 },
  { id: 'pinecone', n: 16, per: [1, 3], rad: 2.0, w: (_x, _z, f, h) => f * smooth(6, 14, h), s: 0.36, days: 1 },
  { id: 'strawberry', n: 18, per: [2, 4], rad: 1.5, w: (x, z, f, h) => mead(x, z, f, h) * 0.6 + smooth(0.05, 0.2, f) * smooth(0.5, 0.3, f) * 0.6, s: 1, days: 1, kind: 'patch' },
  { id: 'cloudberry', n: 10, per: [2, 3], rad: 1.4, w: (_x, _z, f, h) => (1 - f) * smooth(14, 26, h), s: 0.56, days: 3, luck: 0.6 },
  { id: 'carrot', n: 7, per: [2, 4], rad: 1.4, w: (x, z, f) => (1 - f) * (N.village(x, z) + N.mill(x, z) + N.home(x, z) * 0.5), s: 1, days: 2, kind: 'patch' },
  { id: 'cabbage', n: 5, per: [1, 3], rad: 1.4, w: (x, z, f) => (1 - f) * (N.village(x, z) + N.mill(x, z)), s: 1, days: 3, kind: 'patch' },
  { id: 'pumpkin', n: 4, per: [1, 2], rad: 1.6, w: (x, z, f) => (1 - f) * (N.mill(x, z) + N.village(x, z) * 0.4), s: 1, days: 4, kind: 'patch' },
  { id: 'tomato', n: 4, per: [1, 2], rad: 1.4, w: (x, z, f) => (1 - f) * (N.village(x, z) + N.springs(x, z) * 0.6), s: 1, days: 2, kind: 'patch' },
  { id: 'feather', n: 24, per: [1, 1], rad: 0, w: (x, z, f) => 0.25 + f * 0.4 + N.mother(x, z), s: 0.55, days: 2 },
  { id: 'driftwood', n: 22, per: [1, 2], rad: 1.8, w: (_x, _z, _f, h) => shoreH(h), s: 0.95, days: 2 },
  { id: 'riverstone', n: 30, per: [1, 3], rad: 1.6, w: (_x, _z, _f, h) => shoreH(h), s: 0.46, days: 1 },
  { id: 'waterlily', n: 16, per: [2, 4], rad: 2.6, w: () => 1, s: 0.85, days: 2, kind: 'lily' },
  { id: 'blackberry', n: 22, per: [1, 1], rad: 0, w: (_x, _z, f) => 0.25 + smooth(0.05, 0.3, f) * smooth(0.9, 0.5, f), s: 1, days: 1, kind: 'bush' },
  { id: 'blueberry', n: 20, per: [1, 1], rad: 0, w: (_x, _z, f, h) => 0.1 + smooth(0.1, 0.4, f) * smooth(4, 10, h), s: 1, days: 1, kind: 'bush' },
  { id: 'apple', n: 10, per: [1, 1], rad: 0, w: (x, z, f) => (1 - f) * (N.home(x, z) + N.village(x, z) + N.blossom(x, z) + 0.15), s: 1, days: 1, kind: 'tree' },
  { id: 'plum', n: 8, per: [1, 1], rad: 0, w: (x, z, f) => (1 - f) * (N.blossom(x, z) * 1.5 + N.log(x, z) + 0.1), s: 1, days: 1, kind: 'tree' },
  { id: 'pear', n: 8, per: [1, 1], rad: 0, w: (x, z, f) => (1 - f) * (N.lav(x, z) * 0.6 + N.mill(x, z) + N.village(x, z) + 0.1), s: 1, days: 1, kind: 'tree' },
  { id: 'hazelnut', n: 10, per: [1, 1], rad: 0, w: (_x, _z, f) => 0.1 + smooth(0.05, 0.3, f), s: 1, days: 1, kind: 'tree' },
  { id: 'chestnut', n: 7, per: [1, 1], rad: 0, w: (x, z, f) => 0.1 + f * 0.4 + N.springs(x, z) + N.stones(x, z) * 0.6, s: 1, days: 1, kind: 'tree' },
  { id: 'acorn', n: 7, per: [1, 1], rad: 0, w: (x, z, f) => 0.12 + f * 0.6 + N.mother(x, z) * 0.6, s: 1, days: 1, kind: 'tree' },
  { id: 'wheat', n: 7, per: [3, 5], rad: 1.5, w: (x, z, f) => (1 - f) * (N.farm(x, z) + N.home(x, z) * 0.12), s: 1, days: 2, kind: 'patch' },
  { id: 'oats', n: 6, per: [3, 5], rad: 1.5, w: (x, z, f) => (1 - f) * (N.farm(x, z) * 0.6 + N.village(x, z) * 0.4), s: 1, days: 2, kind: 'patch' },
  { id: 'evening-primrose', n: 18, per: [2, 4], rad: 1.6, w: (x, z, f) => (1 - f) * (N.home(x, z) + N.village(x, z) * 0.35 + 0.03), s: 1.15, days: 1, night: true },
  { id: 'moon-melon', n: 4, per: [1, 1], rad: 1.6, w: (x, z, f) => (1 - f) * N.home(x, z), s: 1, days: 2, kind: 'patch', night: true },
  // Fruit the kitchen asks for. The old orchard lies west of home on the way to Blossom Walk; the hedge closes it on the far side.
  ...(([
    ['russet', 5, [12, 16], (x, z, f) => (1 - f) * (N.home(x, z) + N.farm(x, z))], ['quince', 4, [1, 10], (x, z, f) => (1 - f) * (N.village(x, z) + N.springs(x, z))], ['medlar', 4, [4, 9], (x, z, f) => (1 - f) * (N.log(x, z) + N.village(x, z))], ['cherry', 7, [2, 5], (x, z, f) => (1 - f) * (N.home(x, z) + N.blossom(x, z) * 0.6 + N.village(x, z))],
    ['plum', 1, [6], null], ['pear', 1, [3], null], ['damson', 4, [8], (x, z, f) => (1 - f) * (N.farm(x, z) + 0.08)], ['apricot', 4, [11], (x, z, f) => (1 - f) * (N.village(x, z) + N.springs(x, z) + N.home(x, z) * 0.4 + 0.12)], ['fig', 4, [], (x, z, f) => (1 - f) * (N.springs(x, z) + N.village(x, z) + N.home(x, z) * 0.5 + 0.12)],
    ['walnut', 4, [], (x, z, f) => (1 - f) * (N.farm(x, z) + N.lav(x, z) * 0.5 + 0.06)], ['mulberry', 3, [], (x, z, f) => (1 - f) * (N.village(x, z) + N.home(x, z))],
  ] as [string, number, number[], W | null][]).map(([id, n, spots, w]): Rule => ({ id, n, per: [1, 1], rad: 0, w: w ?? (() => 0), s: 1, days: 1, kind: 'tree', at: spots.map(i => i === 12 ? [-60, 134] : i === 16 ? [-71, 119] : [-67 + (i % 4) * 8.6 + Math.sin(i * 5.1) * 0.8, 109.5 + Math.floor(i / 4) * 8.4 + Math.cos(i * 3.7) * 0.8]) }))),
  ...(([
    ['sloe', 9, 0, (x, z, f) => 0.05 + edge(f) * 0.5], ['rosehip', 9, 1, (x, z, f) => 0.05 + (1 - f) * N.farm(x, z)], ['elderberry', 7, 2, (x, z, f) => 0.03 + edge(f) * 0.5], ['raspberry', 8, 3, (_x, _z, f) => edge(f)], ['redcurrant', 5, 3, (x, z, f) => (1 - f) * (N.home(x, z) + N.village(x, z))], ['gooseberry', 5, 3, (x, z, f) => (1 - f) * (N.home(x, z) + N.farm(x, z))],
  ] as [string, number, number, W][]).map(([id, n, k, w]): Rule => ({ id, n, per: [1, k > 2 ? 3 : 2], rad: 3, w, s: 1, days: 1, kind: 'tree', at: k > 2 ? [] : hedge(k) }))),
]
/** River stones in twos to fours on the bank between home and the bridge, where the path looks over it: x, z, how many. The water's edge itself is under the bank, out of sight. */
const BANK: [number, number, number][] = [[34, 74, 3], [36.2, 82, 2], [34, 90.2, 3], [32.4, 98, 2], [30, 102, 2], [51, 97, 2], [47.4, 104, 2], [44.6, 109, 2]]
const VERB: Record<string, string> = { feather: 'Pick up', driftwood: 'Pick up', riverstone: 'Pick up', acorn: 'Pick up', pinecone: 'Pick up', carrot: 'Pull', wheat: 'Cut', oats: 'Cut' }
const CELL = 16, key = (x: number, z: number) => Math.floor((x + HALF) / CELL) * 64 + Math.floor((z + HALF) / CELL)
export const GARDEN = { x0: -39.5, x1: -16, z0: 55.5, z1: 77 }
const spawns: Spawn[] = [], grid = new Map<number, Spawn[]>(), big: Spawn[] = []; let ctx: Ctx, dirty = true
const near2 = new THREE.Vector3(1e9, 0, 0), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3()
let plants: Batch, woods: Batch
const isNight = () => isDark(ctx.clock.hour)
const available = (s: Spawn) => ctx.clock.day >= s.back && (!s.night || isNight()) && (s.luck >= 1 || hash1(s.v * 977 + ctx.clock.day * 31) < s.luck)

function place() {
  const cols = [...ctx.spaces.world.colliders], cg = new Map<number, typeof cols>(); for (const c of cols) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(c.x + i * CELL, c.z + j * CELL); (cg.get(k) ?? cg.set(k, []).get(k)!).push(c) }
  const tg = new Map<number, { x: number; z: number; r: number }[]>(); for (const t of treeList()) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(t.x + i * CELL, t.z + j * CELL); (tg.get(k) ?? tg.set(k, []).get(k)!).push({ x: t.x, z: t.z, r: t.trunk }) }
  const free = (x: number, z: number, r: number, solid = r) => { for (const t of tg.get(key(x, z)) ?? []) if (Math.hypot(t.x - x, t.z - z) < (r > 3 ? 6 : t.r + r + 0.3)) return false;  for (const c of cg.get(key(x, z)) ?? []) { const cr = c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz); if (Math.hypot(c.x - x, c.z - z) < cr + solid) return false } return true }
  const taken: { x: number; z: number; r: number }[] = []; let uid = 0
  RULES.forEach((R, ri) => {
    const rnd = rng(9001 + ri * 77), kind = R.kind ?? 'item', tree = kind === 'tree', low = tree && !!TREES[R.id].bush, bush = kind === 'bush', grain = R.id === 'wheat' || R.id === 'oats', pad = low ? 3.6 : tree ? 4.2 : grain ? 4 : bush ? 2.7 : 1.5, shore = R.id === 'driftwood' || R.id === 'riverstone'
    for (let c = 0, tries = 0; c < R.n && tries < R.n * (grain ? 2400 : 260); tries++) {
      let x: number, z: number; const set = R.at?.[tries]
      if (set) [x, z] = set
      else if (kind === 'lily') { const a = rnd() * 6.283; x = 96 + Math.cos(a) * 62; z = -56 + Math.sin(a) * 50; const l = lakeDistAt(x, z); if (l > -3 || l < -16) { const k = 0.72 + rnd() * 0.2; x = 96 + Math.cos(a) * 62 * k; z = -56 + Math.sin(a) * 50 * k } if (waterAt(x, z) !== 0 || heightAt(x, z) > -0.7) continue }
      else if (shore) { const a = rnd() * 6.283, k = 0.92 + rnd() * 0.3; if (rnd() < 0.6) { x = 96 + Math.cos(a) * 62 * k; z = -56 + Math.sin(a) * 50 * k } else { x = 20 + rnd() * 60; z = -20 + rnd() * 220; if (riverDistAt(x, z) > 11) continue } }
      else if (rnd() < 0.62) { const p = pathCurves[Math.floor(rnd() * pathCurves.length)], q = p[Math.floor(rnd() * p.length)], a = rnd() * 6.283, r = (tree ? 5 : 2.5) + rnd() * rnd() * 18; x = q[0] + Math.cos(a) * r; z = q[1] + Math.sin(a) * r }
      else { x = (rnd() - 0.5) * 440; z = (rnd() - 0.5) * 440 }
      if (!inBounds(x, z)) continue; const h = heightAt(x, z), f = forestAt(x, z); if (kind !== 'lily' && (h < 0.12 || !set && rnd() > R.w(x, z, f, h))) continue
      const m = set ? 1 : R.per[0] + Math.floor(rnd() * (R.per[1] - R.per[0] + 1)); let got = 0, a0 = rnd() * 6.283
      for (let i = 0; i < m * 3 && got < m; i++) {
        const rr = i ? R.rad * (0.45 + 0.55 * rnd()) : 0, a = a0 + i * 2.4 + rnd() * 0.6, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, py = heightAt(px, pz)
        if (kind === 'lily' ? py > -0.5 : waterAt(px, pz) > -Infinity || slopeAt(px, pz) > (shore ? 0.3 : 0.24)) continue
        if (pathDist(px, pz) < pad || !free(px, pz, low ? 1.6 : tree ? 4.6 : grain ? 0.9 : bush ? 1.6 : 0.35, grain ? 3 : R.at ? low ? 1.1 : 1.7 : undefined)) continue
        if (px > GARDEN.x0 && px < GARDEN.x1 && pz > GARDEN.z0 && pz < GARDEN.z1) continue
        if (grain && POIS.some(q => Math.hypot(px - q.x, pz - q.z) < (q.flatR ?? 0) + 3)) continue // as tall as you are: fields and field edges, never paving, greens, doors or seats
        if (tree || bush) { let ok = true; for (const q of POIS) if (q.flatR && Math.hypot(px - q.x, pz - q.z) < q.flatR * (q.id === 'greattree' ? 0.75 : 0.95)) ok = false; if (!ok) continue }
        else if (Math.hypot(px + 8, pz - 62) < 11) continue
        const sep = low ? 2.4 : tree ? 7.5 : bush ? 4 : 0.62; if (taken.some(t => Math.hypot(t.x - px, t.z - pz) < (R.at ? t.r > 2.3 ? Math.min(sep, t.r) < 3 ? 2.4 : 7 : 1.4 : Math.max(sep * (t.r > 2 && (tree || bush) ? 1 : 0.6), (tree ? 1.2 : bush ? 1 : 0.62), t.r > 2 ? 1.1 : t.r > 1 ? 1.0 : 0)))) continue
        taken.push({ x: px, z: pz, r: sep }); got++
        const s: Spawn = { key: `${R.id}${ri}-${c}-${got}`, id: R.id, kind, x: px, z: pz, y: kind === 'lily' ? 0.02 : py - (tree ? 0.04 : bush ? 0.06 : 0.02) - (R.sink ?? 0), yaw: rnd() * 6.283, s: R.s * (0.82 + rnd() * 0.4), v: uid++, days: R.days, night: !!R.night, luck: R.luck ?? 1, rare: ctx.items.get(R.id).rarity, back: 0, r: 0, sq: 0, wob: 9, amp: 0, dir: 0, grow: 1, on: true }
        if (shore) s.y = py - 0.04
        spawns.push(s); if (tree || bush) { big.push(s); const w = tree ? treeShape(s.id, s.v % 2) : bushModel(s.id, 1, s.v % 3); s.fruit = w.anchors.map(() => 1); s.r = w.r; s.s = 0.9 + rnd() * 0.25; removeShrubs(px, pz, tree && !low ? 3.6 : 1.7); if (R.id === 'tea-leaves') clearGround(px, pz, 1.7); if (tree) for (let q = 0; q < 5; q++) { const a = q * 1.9 + px, e = 0.5 + hash1(q + uid) * 0.9; clearGround(px + Math.sin(a) * e, pz + Math.cos(a) * e, 0.45 + hash1(q * 3 + uid) * 0.5) } if (tree) { stampContact(px, pz, w.r * s.s * 2.2, { litter: 0.9, moss: 0.5, shade: 0.6, spread: 1.1 }); ctx.spaces.world.colliders.add({ kind: 'circle', x: px, z: pz, r: w.r * s.s })
          if (!low) for (let q = 0; q < 3; q++) { const b = s.yaw + q * 2.2, br = 0.95 + hash1(s.v * 5 + q) * 1.1, wx = px + Math.sin(b) * br, wz = pz + Math.cos(b) * br, k = key(wx, wz), fall: Spawn = { ...s, key: `${s.key}w${q}`, kind: 'item', x: wx, z: wz, y: heightAt(wx, wz) - 0.02, yaw: b * 3, s: TREES[s.id].fruit * 1.6, v: uid++, r: 0, fruit: undefined, it: undefined, luck: q ? 0.6 : 1 }; spawns.push(fall); (grid.get(k) ?? grid.set(k, []).get(k)!).push(fall) } } }
        else { const k = key(px, pz); (grid.get(k) ?? grid.set(k, []).get(k)!).push(s) }
      }
      if (got) c++
    }
  })
  // the tea garden: rows that follow the hill, wide enough apart to walk between
  { const q = poi('springs'), fits = (x: number, z: number) => heightAt(x, z) > 0.2 && waterAt(x, z) === -Infinity && slopeAt(x, z) < 0.3 && pathDist(x, z) > 1.9 && Math.hypot(x - q.x, z - q.z) > (q.flatR ?? 0) + 1.5 && free(x, z, 0.9) && !big.some(t => t.kind === 'tree' && Math.hypot(t.x - x, t.z - z) < 3.2); let best = -1; const row: [number, number][] = []
    const lay = (cx: number, cz: number, out: [number, number][] | null) => { const n = normalAt(cx, cz, 3), l = Math.hypot(n[0], n[2]) || 1, ux = n[0] / l, uz = n[2] / l; let k = 0; for (let r = -2; r <= 2; r++) for (let i = -4; i <= 4; i++) { const b = (i + (r & 1) * 0.5) * 1.22, d = r * 2.15 + Math.sin(b * 0.35 + 1) * 0.55, x = cx + ux * d - uz * b, z = cz + uz * d + ux * b; if (fits(x, z)) { k++; out?.push([x, z]) } } return k + Math.min(1.5, l * 8) }
    const SUN = [[0.56, 0.59, 0.58], [0.11, 0.73, 0.68], [-0.45, 0.64, 0.62], [-0.9, 0.43, 0.11]] /* at 10, 12, 14 and 16 */, sunny = (x: number, z: number) => { const y = heightAt(x, z) + 0.5; let k = 0; for (const [a, b, c] of SUN) { let lit = 1; for (let d = 4; d < 60 && lit; d += 4) if (heightAt(x + a * d, z + c * d) > y + b * d) lit = 0; k += lit } return k }
    for (let a = 0; a < 48; a++) for (const r of [19, 23, 27, 31, 35, 39]) { const x = q.x + Math.cos(a * 0.131) * r, z = q.z + Math.sin(a * 0.131) * r, k = lay(x, z, null) - pathDist(x, z) * 0.25 + sunny(x, z) * 5; if (k > best) { best = k; row[0] = [x, z] } }
    const l: [number, number][] = []; lay(...row[0], l); const rt = rng(5202); l.forEach(([x, z], i) => { const w = bushModel('tea-leaves', 1, i % 3), s: Spawn = { key: `tea${i}`, id: 'tea-leaves', kind: 'bush', x, z, y: heightAt(x, z) - 0.05, yaw: rt() * 6.283, s: 0.98 + rt() * 0.14, v: Math.floor(uid / 3) * 3 + 3 + i % 3, days: 2, night: false, luck: 1, rare: ctx.items.get('tea-leaves').rarity, back: 0, r: w.r, sq: 0, wob: 9, amp: 0, dir: 0, grow: 1, on: true, fruit: w.anchors.map(() => 1) }; uid = s.v + 1; spawns.push(s); big.push(s); removeShrubs(x, z, 2); clearGround(x, z, 1.05); stampContact(x, z, 0.85, { litter: 0.8, moss: 0.2, shade: 0.25, spread: 1.5 }) }) }
  const rnd = rng(4711); BANK.forEach(([x, z, n], c) => {
    const a0 = rnd() * 6.283; clearGround(x, z, 1.5)
    for (let i = 0, got = 0; i < 24 && got < n; i++) {
      const rr = i ? 0.75 + 0.03 * i + rnd() * 0.3 : 0, a = a0 + i * 2.4, px = x + Math.cos(a) * rr * 0.8, pz = z + Math.sin(a) * rr * 1.3, py = heightAt(px, pz)
      if (py < 0.1 || waterAt(px, pz) > -Infinity || slopeAt(px, pz) > 0.42 || pathDist(px, pz) < 1.5 || cols.some(c => { const dx = px - c.x, dz = pz - c.z; if (c.kind === 'circle') return Math.hypot(dx, dz) < c.r + 0.4; const cs = Math.cos(c.yaw ?? 0), sn = Math.sin(c.yaw ?? 0); return Math.abs(dx * cs - dz * sn) < c.hx + 0.4 && Math.abs(dx * sn + dz * cs) < c.hz + 0.4 }) || taken.some(t => Math.hypot(t.x - px, t.z - pz) < 0.8)) continue
      taken.push({ x: px, z: pz, r: 0.62 }); got++
      const s: Spawn = { key: `bank${c}-${got}`, id: 'riverstone', kind: 'item', x: px, z: pz, y: py - 0.04, yaw: rnd() * 6.283, s: 0.5 + rnd() * 0.12, v: uid++, days: 2, night: false, luck: 1, rare: ctx.items.get('riverstone').rarity, back: 0, r: 0, sq: 0, wob: 9, amp: 0, dir: 0, grow: 1, on: true }, k = key(px, pz); spawns.push(s); (grid.get(k) ?? grid.set(k, []).get(k)!).push(s)
    }
  })
}
const pos = (s: Spawn, dy = 0.25) => new THREE.Vector3(s.x, s.y + dy, s.z)
const plantColors = ['#7fb545', '#a9cf5a', '#5c8f3a']
function pick(s: Spawn, quick = false) {
  if (busy() && !quick) return; const p = pos(s), base = ctx.items.get(s.id), patch = s.kind === 'patch', soft = base.category === 'flower' || base.category === 'fruit', pull = s.id === 'carrot'
  tween(0.16, k => { s.sq = ease.out(k); dirty = true })
  const act = (f: () => void) => quick ? f() : contact(pull ? 'pluck' : base.category === 'material' || base.category === 'nut' ? 'pick' : 'pluck', p, f, 0.42)
  act(() => {
    s.sq = 0; s.back = ctx.clock.day + s.days; s.on = false; dirty = true; const n = patch ? (s.id === 'strawberry' || s.id === 'tomato' ? 3 : 1) : 1
    sound(base.category === 'mushroom' || pull ? 'pluck' : base.category === 'material' ? 'pick' : 'pluck', p, 0.95 + Math.random() * 0.12, 0.8)
    for (let i = 0; i < n; i++) collect(s.id, pos(s, s.kind === 'item' ? 0.05 : 0.12), { delay: i * 0.08, size: s.kind === 'item' || s.kind === 'lily' ? Math.min(0.75, s.s) : undefined, up: pull ? 1.05 : 0.7 })
    if (s.kind === 'lily') { burst('drop', pos(s, 0.05), { n: 14, speed: 1.6, up: 2.4, size: 0.09, colors: ['#bfe6ea', '#e6f8f8'] }); sound('splash', p, 1.4, 0.4) }
    else if (base.category === 'material') burst('dust', p, { n: 4, speed: 0.8, up: 0.5, size: 0.24, colors: ['#cbbd9a'] })
    else { burst(soft ? 'petal' : 'leaf', p, { n: 6, speed: 1.5, up: 1.8, size: 0.09, life: 0.8, colors: soft ? [base.color, '#a9cf5a', base.color] : plantColors }); chipBurst(pos(s, 0.05), '#6a4a30', { n: pull ? 7 : 3, speed: 1.4, up: 2, size: 0.05 }) }
  })
}
// ---------------------------------------------------------------- shaking, and fruit that rolls
interface Drop { id: string; m: THREE.Object3D; v: THREE.Vector3; t: number; r: number; spin: THREE.Vector3; sq: number; still: number }
const drops = new Set<Drop>()
export function dropFruit(id: string, p: THREE.Vector3, size: number, v = new THREE.Vector3()) { const m = buildItem(id, 1), g = new THREE.Group(); m.position.y = -0.42; g.add(m); g.position.copy(p); g.scale.setScalar(size); ctx.spaces.world.scene.add(g); drops.add({ id, m: g, v, t: 0, r: size * 0.4, spin: new THREE.Vector3(Math.random() * 8 - 4, 0, Math.random() * 8 - 4), sq: 0, still: 0 }) }
const axis = new THREE.Vector3()
function stepDrops(dt: number) {
  const pl = ctx.player.position
  for (const d of drops) {
    d.t += dt; const p = d.m.position; d.v.y -= 15 * dt; p.addScaledVector(d.v, dt); const wet = waterAt(p.x, p.z), g = Math.max(heightAt(p.x, p.z), wet) + d.r
    if (p.y < g) { p.y = g; const hit = -d.v.y; if (hit > 1.1) { d.sq = Math.min(0.4, hit * 0.06); d.v.y = hit * 0.42; sound(wet > -Infinity ? 'splash' : 'step-grass', p, 1.2 + Math.random() * 0.5, Math.min(0.6, hit * 0.09)); burst(wet > -Infinity ? 'drop' : 'leaf', p, { n: 3, speed: 0.9, up: 1, size: 0.06, life: 0.4, colors: ['#8ab84e'] }) } else d.v.y = 0
      const n = normalAt(p.x, p.z), fr = Math.exp(-1.5 * dt); d.v.x = (d.v.x + n[0] * 9 * dt) * fr; d.v.z = (d.v.z + n[2] * 9 * dt) * fr }
    const sp = Math.hypot(d.v.x, d.v.z); if (sp > 0.05) { axis.set(d.v.z, 0, -d.v.x).normalize(); Q.setFromAxisAngle(axis, sp * dt / d.r); d.m.quaternion.premultiply(Q) }
    d.sq *= Math.exp(-14 * dt); d.m.children[0].scale.set(1 + d.sq * 0.5, 1 - d.sq, 1 + d.sq * 0.5); d.still = sp < 0.25 ? d.still + dt : 0
    const dist = Math.hypot(p.x - pl.x, p.z - pl.z)
    if (ctx.space.id === 'world' && d.t > 0.75 && dist < 1.5 && Math.abs(p.y - pl.y) < 2.4) { drops.delete(d); const s = d.m.scale.x; d.m.removeFromParent(); collect(d.id, p, { up: 0.3, hang: 0.12, size: s }) }
  }
}
const woody = (s: Spawn, lod: 0 | 1 | 2 | 3): Woody => bushModel(s.id, lod, s.v % 3), shape = (s: Spawn) => s.kind === 'tree' ? treeShape(s.id, s.v % 2) : woody(s, 1)
const wild: Standing[] = grove('wild'), stood = new Map<Spawn, Standing>()
function standing(s: Spawn): Standing { let t = stood.get(s); if (!t) { stood.set(s, t = { id: s.id, age: 'full', v: s.v % 2, x: s.x, y: s.y, z: s.z, s: s.s, yaw: s.yaw, lean: 0, seed: seedOf(s.v) }); wild.push(t) } return t }
function woodMatrix(s: Spawn, out: THREE.Matrix4) { const w = s.wob < 1.4 ? Math.sin(s.wob * 22) * Math.exp(-s.wob * 4.2) * s.amp : 0; if (s.kind === 'tree') { const t = standing(s); t.lean = w; return treeMatrix(t, out) } E.set(Math.cos(s.dir) * w, s.yaw, Math.sin(s.dir) * w, 'XZY'); return out.compose(P.set(s.x, s.y, s.z), Q.setFromEuler(E), S.setScalar(s.s)) }
function anchor(s: Spawn, i: number, out: THREE.Vector3) { const a = shape(s).anchors[i]; return out.set(a[0], a[1], a[2]).applyMatrix4(woodMatrix(s, M2)) }
function shake(s: Spawn) {
  if (busy()) return; const tree = s.kind === 'tree', low = tree && !!TREES[s.id].bush, p = pos(s, tree ? 1.2 : 0.5); s.dir = Math.atan2(s.z - ctx.player.position.z, s.x - ctx.player.position.x)
  contact('shake', p, () => {
    s.wob = 0; s.amp = tree ? 0.17 : 0.2; dirty = true; sound('rustle', p, tree ? 0.85 : 1.15); const left = s.fruit!.map((f, i) => f ? i : -1).filter(i => i >= 0), take = left.sort((a, b) => hash1(a + s.v) - hash1(b + s.v)).slice(0, tree ? 10 : 5), H = shape(s).h * s.s
    burst('leaf', pos(s, H * 0.7), { n: tree ? 34 : 10, speed: tree ? 1.6 : 1.2, up: 0.5, radius: tree ? 1.3 : 0.5, size: 0.13, life: tree ? 1.8 : 0.8, gravity: 1.3, colors: plantColors })
    const all = left.length <= take.length; take.forEach((i, n) => { const here = all ? owe(s.id) : null; after(0.05 + n * (tree ? 0.09 : 0.07) + Math.random() * 0.04, () => {
      here?.(); s.fruit![i] = 0; dirty = true; const q = anchor(s, i, new THREE.Vector3()), size = (tree ? TREES[s.id].fruit : bushFruit(s.id)) * s.s
      if (tree && !low) { const dx = ctx.player.position.x - q.x, dz = ctx.player.position.z - q.z; q.y -= size * 0.5; dropFruit(s.id, q, size * 1.4 /* easier to spot in the grass */, new THREE.Vector3(dx * 0.12 + Math.random() - 0.5, 0.6, dz * 0.12 + Math.random() - 0.5)); sound('pick', q, 0.7 * note(n), 0.35) }
      else collect(s.id === 'tea-leaves' && ctx.clock.hour >= 5 && ctx.clock.hour < 10 /* with the dew on */ ? 'perfect-tea-leaves' : s.id, q, { size: 0.34, up: 0.5, hang: 0.2 })
    }) })
    if (all) { s.back = ctx.clock.day + s.days; s.on = false }
  }, 0.42)
}
/** One, by hand: the fruit you point at, if it hangs low enough to reach on your toes. The rest stays for the shake. */
function pickOne(s: Spawn, i: number) {
  if (busy() || !s.fruit![i]) return; const q = anchor(s, i, new THREE.Vector3()); contact('pick', q, () => {
    s.fruit![i] = 0; s.wob = 0; s.amp = 0.04; s.dir = Math.atan2(s.z - ctx.player.position.z, s.x - ctx.player.position.x); dirty = true; sound('pick', q, 1, 0.8); burst('leaf', q, { n: 3, speed: 0.6, up: 0.4, size: 0.1, life: 0.9, gravity: 1.3, colors: plantColors })
    collect(s.id === 'tea-leaves' && ctx.clock.hour >= 5 && ctx.clock.hour < 10 ? 'perfect-tea-leaves' : s.id, q, { size: 0.4, up: 0.15, hang: 0.3 }); if (!s.fruit!.some(Boolean)) { s.back = ctx.clock.day + s.days; s.on = false }
  }, 0.42)
}
/** The hanging fruit a ray touches, or -1. */
function fruitAlong(s: Spawn, ray: THREE.Ray): number { const p = ctx.player.position; let b = -1, bd = 0.3; for (let i = 0; i < s.fruit!.length; i++) if (s.fruit![i]) { anchor(s, i, REST); if (REST.y - p.y > 2.7 || Math.hypot(REST.x - p.x, REST.z - p.z) > 2.6) continue; const d = ray.distanceToPoint(REST); if (d < bd) { bd = d; b = i } } return b }
/** For the tests: one that can be reached from here. */
export function lowFruit(s: Spawn) { const p = ctx.player.position; for (let i = 0; i < s.fruit!.length; i++) if (s.fruit![i]) { const q = anchor(s, i, new THREE.Vector3()); if (q.y - p.y < 2.5 && Math.hypot(q.x - p.x, q.z - p.z) < 2.2) return q } return null }
function makeInteract(s: Spawn): Interactable {
  const nm = ctx.items.get(s.id).name.toLowerCase(), big1 = s.kind === 'tree' || s.kind === 'bush', label = s.kind === 'tree' && TREES[s.id].bush ? `Pick ${/s$/.test(nm) ? nm : nm.replace(/y$/, 'ie') + 's'}` : s.kind === 'tree' ? `Shake the ${TREES[s.id].name}` : s.kind === 'bush' ? `Pick ${nm.replace(/y$/, 'ies')}` : `${VERB[s.id] ?? 'Pick'} ${nm}`
  return { wild: true, space: 'world', position: pos(s, big1 ? 0.6 : 0.2), get radius() { return aim.s === s && !big1 ? 4 : s.kind === 'tree' ? s.r * s.s + 1.5 : s.kind === 'bush' ? 1.7 : s.kind === 'lily' ? 2.2 : 1.55 }, get priority() { return aim.s === s ? aim.near : s.kind === 'tree' ? -0.05 : 0 }, prompt: () => s.on && !s.sq && (big1 ? s.fruit!.some(Boolean) : true) ? big1 && aim.s === s && aim.fruit >= 0 ? `Pick ${/s$/.test(nm) ? 'some' : /^[aeiou]/.test(nm) ? 'an' : 'a'} ${nm}` : label : null, interact: () => big1 ? aim.s === s && s.fruit![aim.fruit] ? pickOne(s, aim.fruit) : shake(s) : aim.use(s, () => pick(s)) }
}
/** The find being pointed at, how strongly it asks, and what a press on one does: meadow.ts sets these. */
export const aim = { s: null as Spawn | null, /** which fruit of a tree or bush, or -1 */ fruit: -1, near: 0, use: (_s: Spawn, pick: () => void) => pick() }
const REST = new THREE.Vector3()
function* around(x: number, z: number) { const cx = Math.floor((x + HALF) / CELL), cz = Math.floor((z + HALF) / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) yield* grid.get((cx + i) * 64 + cz + j) ?? [] }
/** The find a ray passes closest to, trees and bushes by their middle, as far as each can be reached. */
export function spawnAlong(ray: THREE.Ray, reach: number): { s: Spawn; t: number } | null {
  const p = ctx.player.position; let best: { s: Spawn; t: number } | null = null
  const test = (s: Spawn) => { if (!s.on || s.sq) return; const large = s.kind === 'tree' || s.kind === 'bush', d = Math.hypot(s.x - p.x, s.z - p.z); if (d > (large ? s.r * s.s + 1.5 : reach) || large && !s.fruit!.some(Boolean)) return; REST.set(s.x, s.y + (s.kind === 'tree' ? 1.2 : s.kind === 'bush' ? 0.6 : 0.3 * s.s), s.z); const t = REST.sub(ray.origin).dot(ray.direction); REST.set(s.x, s.y + (s.kind === 'tree' ? 1.2 : s.kind === 'bush' ? 0.6 : 0.3 * s.s), s.z); if (t > 0 && ray.distanceToPoint(REST) < (large ? 0.6 : 0.36) && (!best || t < best.t)) best = { s, t } }
  for (const s of around(p.x, p.z)) test(s); for (const s of big) test(s); const hit = best as { s: Spawn; t: number } | null; aim.fruit = -1
  if (!hit || hit.s.fruit) for (const s of big) if (s.on && s.kind === 'tree' && !TREES[s.id].bush /* berries come by the handful */ && Math.hypot(s.x - p.x, s.z - p.z) < s.r * s.s + 3) { const i = fruitAlong(s, ray); if (i >= 0) { aim.fruit = i; anchor(s, i, REST); return { s, t: REST.sub(ray.origin).dot(ray.direction) } } }
  return best
}
export function spawnNear(x: number, z: number, r: number, id: string): Spawn | null { let best: Spawn | null = null, bd = r; for (const s of around(x, z)) { const d = Math.hypot(s.x - x, s.z - z); if (s.on && !s.sq && s.id === id && d < bd) { bd = d; best = s } } return best }
export const pickSpawn = (s: Spawn, quick: boolean) => pick(s, quick)
function refresh() {
  const p = ctx.player.position, q = ctx.quality === 'low' ? 0.5 : ctx.quality === 'medium' ? 0.75 : 1, R = 50 * q, near = (d: number) => (d < 5.5 * q ? 1 : d < 14 * q ? 2 : 3) as 1 | 2 | 3, casts = q > 0.5 ? 12 : 0, cells = Math.ceil(R / CELL); plants.begin(); woods.begin(); glint.begin(); haloBegin()
  const use = (s: Spawn, d: number, r: number) => { const want = d < r && s.on; if (want && !s.it) ctx.interactables.add(s.it = makeInteract(s)); else if (!want && s.it) { ctx.interactables.delete(s.it); s.it = undefined } }
  const cx = Math.floor((p.x + HALF) / CELL), cz = Math.floor((p.z + HALF) / CELL)
  for (let i = -cells - 1; i <= cells + 1; i++) for (let j = -cells - 1; j <= cells + 1; j++) for (const s of grid.get((cx + i) * 64 + cz + j) ?? []) {
    const d = Math.hypot(s.x - p.x, s.z - p.z), av = available(s); if (av && !s.on) { s.on = true; s.grow = 0 } else if (!av) s.on = false; use(s, d, 14); if (d > R) continue
    const k = s.s * (1 - smooth(R - 9, R, d)) * (0.15 + 0.85 * ease.back(Math.min(1, s.grow))), sq = s.sq * 0.28, gy = s.yaw
    if (s.kind === 'patch') { M.compose(P.set(s.x, s.y, s.z), Q.setFromEuler(E.set(0, gy, 0)), S.set(k * (1 + sq), k * (1 - sq), k * (1 + sq))); for (const q2 of stageModel(s.id, s.on ? 4 : 1, s.v % 2, (near(d) - 1) as 0)) { plants.add(q2.parts, M2.multiplyMatrices(M, q2.m)); if (d < casts) plants.shade(q2.parts[0].geo, M2) } }
    else if (s.on) { const lay = s.id === 'feather' ? 1.15 : 0; M.compose(P.set(s.x, s.y + (s.kind === 'lily' ? Math.sin(s.v) * 0.01 : 0), s.z), Q.setFromEuler(E.set(lay || (s.kind === 'item' ? (hash1(s.v + 3) - 0.5) * 0.42 : 0), gy, 0, 'YXZ')), S.set(k * (1 + sq), k * (1 - sq), k * (1 + sq))); plants.add(itemParts(s.id, near(Math.min(d, eyeDist(s.x, s.y, s.z)))), M); if (d < casts) plants.shade(itemParts(s.id, 3)[0].geo, M) }
    if (s.on) haloFor(s.id, s.x, s.y + s.s * 0.4, s.z, k / s.s)
    if (s.on && d < 42 && !hush.near(s.x, s.z)) glint.add(s.x, s.y + (s.kind === 'item' ? s.s * 0.75 : 0.35), s.z, hash1(s.v), s.rare)
  }
  for (const s of big) {
    const d = Math.hypot(s.x - p.x, s.z - p.z), av = ctx.clock.day >= s.back; if (av && !s.on) { s.on = true; s.fruit!.fill(1); s.grow = 0 } use(s, d, 16); if (d > (s.kind === 'tree' ? 210 : 80) * q) continue
    woodMatrix(s, M); if (s.kind === 'bush') { const t = s.id === 'tea-leaves' /* forty in rows, not three in a hedge */, e = t ? 0.55 * q : q, w = woody(s, d < 8 * e && !(t && q <= 0.5) ? 0 : d < (t ? (q > 0.5 ? 9 : 4.6) * q : 20 * q) ? 1 : d < (t ? (q > 0.5 ? 30 : 16) : 52) * q ? 2 : 3); woods.add(w.parts, M); if (d < 60 * q) woods.shade(w.shade, M) } if (d > (s.kind === 'tree' ? 60 : 30) * q) continue; const size = (s.kind === 'tree' ? TREES[s.id].fruit : bushFruit(s.id)) * (0.1 + 0.9 * ease.back(Math.min(1, s.grow))), an = s.kind === 'tree' ? treeShape(s.id, s.v % 2).bunches : shape(s).anchors
    const close = eyeDist(s.x, s.y + 2, s.z) < 8, fl = near(s.kind === 'tree' ? d * 1.5 + 2 : d + 2); for (let i = 0; i < an.length; i++) if (s.fruit![i % s.fruit!.length]) { const a = an[i], tree = s.kind === 'tree'; for (let b = 0, n = tree ? bunch(s.id, i) : 1; b < n; b++) {
      const m = tree ? hangAt(a, i, b, size, M2).premultiply(M) : M2.multiplyMatrices(M, at(a[0], a[1] - size * 0.92, a[2], 0, i * 1.9, 0, size)), e = close ? eyeDist(m.elements[12], m.elements[13], m.elements[14]) : 99; plants.add((tree ? hungParts : itemParts)(s.id, s.id === 'tea-leaves' /* a hundred at a time */ ? (e < 1.6 && q > 0.5 ? 0 : e < 4 * q ? 1 : e < 8 * q ? 2 : 3) : e < (tree ? 2.2 : 3.2) ? 0 : e < (tree ? 4.5 : 6) ? 1 : fl), m) } }
    if (s.on && d < 42) glint.add(s.x, s.y + (s.kind === 'tree' ? 1.7 : 0.8), s.z, hash1(s.v), s.rare)
  }
  extraGlints.forEach(f => f()); replant(); plants.end(); woods.end(); glint.end(); haloEnd(); near2.copy(p); dirty = false
}
export const extraGlints = new Set<() => void>()
/** Ordinary things do not sparkle next to something rare. */
export const hush = { near: (_x: number, _z: number) => false }
export const wildDirty = () => { dirty = true }
export const wildSpawns = spawns
/** For developer mode. */
export const wildDev = {
  out: (id: string) => spawns.filter(s => s.id === id && available(s)), count: (id: string) => wildDev.out(id).length,
  refresh() { for (const s of spawns) { s.back = 0; s.fruit?.fill(1) } dirty = true },
}
let hourSeen = -1, growing = false
export const wildSystem: System = {
  name: 'gather-wild',
  async setup(c) {
    nightFlowers((x, z, r, add) => { const cx = Math.floor((x + HALF) / CELL), cz = Math.floor((z + HALF) / CELL); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of grid.get((cx + i) * 64 + cz + j) ?? []) if (q.on && (q.id === 'evening-primrose' || q.id === 'moonbell' || q.id === 'moon-melon') && Math.hypot(q.x - x, q.z - z) < r) add(q.x, q.y + 0.55, q.z) })
    ctx = c; await setupOrchard(c); c.items.register(fruitDefs()); plants = new Batch('gather:finds', true); woods = new Batch('gather:trees', true, true); halo.name = 'gather:halo'; c.spaces.world.scene.add(plants.group, woods.group, halo); asItWas(place); for (const l of [spawns, big, ...grid.values()]) for (let i = l.length; i--;) if (cleared(l[i].x, l[i].z)) l.splice(i, 1); for (const s of big) if (s.kind === 'tree') standing(s); for (const s of spawns) if (s.kind === 'item' || s.kind === 'patch') wear(s.x, s.z, 1.5, s.id === 'daisy' || s.id === 'poppy' ? 0.6 : 0.42, 0.03)
    c.save.slice<{ back: [string, number][]; half?: [string, number[]][]; drops?: [string, number, number, number][] }>('wild', { save: () => ({ back: spawns.filter(s => s.back > c.clock.day).map(s => [s.key, s.back]), half: big.filter(s => s.on && s.fruit!.includes(0)).map(s => [s.key, s.fruit!]), drops: [...drops].map(d => [d.id, +d.m.position.x.toFixed(2), +d.m.position.z.toFixed(2), d.m.scale.x]) }), load: d => {
      const by = new Map(spawns.map(s => [s.key, s])); for (const [k, b] of d.back) { const s = by.get(k); if (s) { s.back = b; s.on = false; s.fruit?.fill(0) } } for (const [k, f] of d.half ?? []) { const s = by.get(k); if (s?.fruit?.length === f.length) s.fruit = f }
      for (const [id, x, z, s] of d.drops ?? []) if (c.items.has(id)) dropFruit(id, new THREE.Vector3(x, heightAt(x, z) + 0.4, z), s); dirty = true } })
    c.events.on('day', () => { dirty = true })
  },
  update(c, dt) {
    if (c.space.id !== 'world') return; stepDrops(dt); const h = Math.floor(c.clock.hour * 2); if (h !== hourSeen) { hourSeen = h; dirty = true }
    let anim = false; if (growing || dirty) { growing = false; for (const s of spawns) if (s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 1.8); growing = anim = true } }
    for (const s of big) if (s.wob < 1.4) { s.wob += dt; anim = true }
    if (dirty || anim || near2.distanceToSquared(c.player.position) > 6 || eyeMoved()) refresh()
  },
}
