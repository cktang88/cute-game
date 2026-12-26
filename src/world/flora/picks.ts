/** What looks as if you could pick it can be picked: small plants, mushrooms, cones and twigs, one instance at a time. api.ts shows it to the other streams. */
import type { Ctx } from '../../core/types.ts'
import { hex } from './geo.ts'
import { all, touch, type Scatter } from './scatter.ts'

export type PickKind = 'daisy' | 'cornflower' | 'buttercup' | 'poppy' | 'bluebell' | 'lavender' | 'foxglove' | 'lupin' | 'umbel' | 'sorrel' | 'iris' | 'lilium' | 'waterlily' | 'moonflower' | 'toadstool' | 'browncap' | 'glowcap' | 'reeds' | 'fern' | 'dock' | 'clover' | 'bramble' | 'cone' | 'twig' | 'husk'
export interface PlantSpot { id: number; kind: PickKind; x: number; y: number; z: number; /** metres above y */ height: number; /** stems, caps or cones in one pick */ count: number; /** the name given by dressPlant, or null */ rare: string | null }
/** How a rare plant differs: size, petal colour (any colour: white lupins, golden daisies), and a glow. Leaves and stems keep theirs. */
export interface RareLook { name: string; scale?: number; petals?: string; glow?: boolean; /** heads full of petals: daisy, poppy and buttercup only, at most 12 of each at a time */ double?: boolean }
/** What is left after a pick: nothing, a stump that grows, or the green of it without flowers or berries. */
type Leaves = 'none' | 'stump' | 'green'
const K = (kind: PickKind, height: number, count: number, petals: string[], leaves: Leaves = 'none') => ({ kind, height, count, petals, leaves })
/** Plant names (plants.ts) in the wood; a name with a colon is a part of a patch or a guest of another stream. */
const PICKS: Record<string, ReturnType<typeof K>> = {
  daisy: K('daisy', 0.7, 5, ['#fffaf0', '#ffffff']), daisy1: K('daisy', 0.7, 6, ['#fffaf0', '#ffffff']), cornflower: K('cornflower', 0.7, 4, ['#4c6fe0', '#6d8cf0']), buttercup: K('buttercup', 0.45, 6, ['#ffd24a']), poppy: K('poppy', 0.75, 4, ['#ee4a26', '#ff6a3c']), poppy1: K('poppy', 0.75, 4, ['#ee4a26', '#ff6a3c']),
  bluebell: K('bluebell', 0.42, 5, ['#6f7de6']), lavender: K('lavender', 0.7, 16, ['#a48ee0'], 'stump'), foxglove: K('foxglove', 1.3, 2, ['#d98abb', '#f0b8d8']), lupin: K('lupin', 1.25, 3, ['#8a74e0', '#b7a4f4']), umbel: K('umbel', 1.25, 3, ['#f3f1ea']), sorrel: K('sorrel', 0.8, 3, ['#b0563c']),
  iris: K('iris', 0.8, 3, ['#6d5fd0', '#a99cf0'], 'green'), lilium: K('lilium', 0.85, 3, ['#f2a23c'], 'green'), lily0: K('waterlily', 0.12, 1, ['#f7d3e0', '#fff6ec'], 'green'), moonflower: K('moonflower', 0.28, 6, ['#cdbcff', '#ffd27a']),
  toadstool: K('toadstool', 0.3, 6, []), browncap: K('browncap', 0.26, 6, []), glowcap: K('glowcap', 0.23, 6, []), capspot: K('toadstool', 1.15, 1, []), capplain: K('browncap', 1.15, 1, []), capglow: K('glowcap', 1.15, 1, []), clover: K('clover', 0.22, 4, ['#f7eef0'], 'green'),
  reeds: K('reeds', 1.6, 4, ['#d2c878'], 'stump'), fern0: K('fern', 0.5, 4, [], 'stump'), fern1: K('fern', 0.5, 4, [], 'stump'), fern2: K('fern', 0.5, 4, [], 'stump'), fern3: K('fern', 0.5, 4, [], 'stump'),
  dock1: K('dock', 0.65, 3, ['#a8764e']), bramble: K('bramble', 0.8, 5, [], 'green'), cones: K('cone', 0.09, 1, []), twigs: K('twig', 0.05, 3, []), husks: K('husk', 0.07, 3, []),
}
const DAYS = 2, CAP = 1500, C = 2, SIDE = 256
interface Taken { i: number; day: number; /** seconds since the pick, only for its shake */ t: number; g: number }
/** One entry per pickable plant: its scatter, its row there, where to reach for it. Linked by 2 m squares. */
let head: Int32Array | null = null, next = new Int32Array(0), from = new Uint16Array(0), row = new Int32Array(0), at = new Float32Array(0), gone = new Uint8Array(0)
let owners: { s: Scatter; k: ReturnType<typeof K> }[] = [], fresh: Taken[] = [], due = 0, last = 0, wait: number[] | null = null
const SEATS = 12, doubles = new Map<string, { s: Scatter; held: (number | null)[] }>()
/** index.ts hands over one scatter per double flower, with a cell for each of its rows. */
export function addDouble(kind: PickKind, s: Scatter) { const held = Array<number | null>(s.total).fill(null); held.forEach((_, i) => s.seat(i, null)); doubles.set(kind, { s, held }) }
export { SEATS }
const seatOf = (id: number) => { const d = doubles.get(owners[from[id]].k.kind), n = d ? d.held.indexOf(id) : -1; return n < 0 ? null : { d: d!, n } }
/** The double form follows the plant it stands for: its sway, size and colour. */
function follow(id: number) { const q = dressed.has(id) ? seatOf(id) : null; if (q) { q.d.s.seat(q.n, owners[from[id]].s, row[id]); touch(q.d.s) } }
const dressed = new Map<number, RareLook>(), taken = new Map<number, Taken>(), spot: PlantSpot = { id: 0, kind: 'daisy', x: 0, y: 0, z: 0, height: 0, count: 0, rare: null }
let clock: Ctx['clock'], puff = (_x: number, _y: number, _z: number, _h: string, _size?: number) => {}
/** One light crumb that falls from here: a petal, or snow. */
export const sprinkle = (x: number, y: number, z: number, colour: string, size?: number) => puff(x, y, z, colour, size)
export const _setPuff = (f: typeof puff) => { puff = f }
const today = () => clock.day + clock.hour / 24, cell = (v: number) => Math.min(SIDE - 1, Math.max(0, Math.floor((v + 256) / C)))
/** Where a plant stands, to an eighth of a metre: the same in every session, whatever order the plants were made in. */
const place = (i: number) => Math.round((at[i * 3] + 256) * 8) * 4096 + Math.round((at[i * 3 + 2] + 256) * 8)

/** Called once everything stands, guests of the other streams included. */
export function indexPicks() {
  owners = []; for (const s of all) { const k = PICKS[s.name.split(':')[0]]; if (k && s.draws.length) owners.push({ s, k }) }
  let n = 0; for (const o of owners) n += o.s.total
  head = new Int32Array(SIDE * SIDE).fill(-1); next = new Int32Array(n); from = new Uint16Array(n); row = new Int32Array(n); at = new Float32Array(n * 3); gone = new Uint8Array(n)
  let i = 0; const q = [0, 0, 0]
  owners.forEach(({ s }, w) => { for (let j = 0; j < s.total; j++, i++) { s.foot(j, q); at.set(q, i * 3); from[i] = w; row[i] = j; const c = cell(q[2]) * SIDE + cell(q[0]); next[i] = head![c]; head![c] = i } })
  if (wait) { const w = wait; wait = null; restore(w) }
}
export function pickable(x: number, z: number, r: number, yaw?: number): PlantSpot | null {
  if (!head) return null
  let best = -1, bs = -1e9; const sx = yaw === undefined ? 0 : Math.sin(yaw), sz = yaw === undefined ? 0 : Math.cos(yaw), i0 = cell(x - r), i1 = cell(x + r), j0 = cell(z - r), j1 = cell(z + r)
  for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) for (let i = head[j * SIDE + k]; i >= 0; i = next[i]) {
    const dx = at[i * 3] - x, dz = at[i * 3 + 2] - z, d2 = dx * dx + dz * dz; if (d2 > r * r || gone[i]) continue
    const d = Math.sqrt(d2), v = (d < 0.3 ? 1 : (dx * sx + dz * sz) / d) * 0.9 - d - (owners[from[i]].k.kind === 'clover' ? 0.7 : 0); if (v > bs && owners[from[i]].s.size(row[i]) > 0.05) { bs = v; best = i }
  }
  if (best < 0) return null
  const { s, k } = owners[from[best]]; spot.id = best; spot.kind = k.kind; spot.x = at[best * 3]; spot.y = at[best * 3 + 1]; spot.z = at[best * 3 + 2]; spot.height = k.height * s.size(row[best]); spot.count = s.count || k.count; spot.rare = dressed.get(best)?.name ?? null; return spot
}
/** How much of the plant stands, a days after the pick. */
const grown = (a: number, l: Leaves) => { const u = Math.min(1, Math.max(0, (a - 0.15) / (DAYS - 0.15))), e = u * u * (3 - 2 * u); return l === 'green' ? 1 : l === 'stump' ? 0.38 + 0.62 * e : a < 0.15 ? 0 : 0.2 + 0.8 * e }
function show(t: Taken, g: number, sway = 0) { const { s, k } = owners[from[t.i]]; t.g = g; s.grow(row[t.i], g, sway, k.leaves === 'green' && gone[t.i] === 1); touch(s); follow(t.i) }
export function takePlant(id: number): boolean {
  if (!head || !(id >= 0 && id < gone.length) || gone[id]) return false
  const { s, k } = owners[from[id]], z = s.size(row[id]); if (z <= 0) return false
  if (taken.size >= CAP) back(taken.values().next().value!)
  const t: Taken = { i: id, day: today(), t: 0, g: 1 }; gone[id] = 1; taken.set(id, t); fresh.push(t)
  for (let q = 0; q < (k.petals.length ? 5 : 0); q++) { const a = q * 2.4 + id, d = 0.1 + 0.05 * q; puff(at[id * 3] + Math.sin(a) * d, at[id * 3 + 1] + k.height * z * (0.75 + 0.08 * q), at[id * 3 + 2] + Math.cos(a) * d, k.petals[q % k.petals.length]) }
  return true
}
/** Turns one standing plant into a rare one, or back with null. Not saved: whoever chooses the rare ones does it again after loading. Picked, it grows back as an ordinary plant. False if it is not there. */
export function dressPlant(id: number, look: RareLook | null): boolean {
  if (!head || !(id >= 0 && id < gone.length) || gone[id] || owners[from[id]].s.size(row[id]) <= 0) return false
  if (dressed.has(id)) undress(id); if (!look) return true
  const d = look.double ? doubles.get(owners[from[id]].k.kind) : null, seat = d ? d.held.indexOf(null) : -1; if (look.double && seat < 0) return false
  const s = owners[from[id]].s, c = look.petals ? hex(look.petals) : null, q = (v: number) => Math.min(255, Math.round(v * 127.5))
  dressed.set(id, look); s.dress(row[id], { k: look.scale ?? 1, tint: c && q(c[0]) * 65536 + q(c[1]) * 256 + q(c[2]), glow: !!look.glow }); s.grow(row[id], 1, 0, false); if (d) { d.held[seat] = id; s.veil(row[id], true); follow(id) } touch(s); return true
}
function undress(i: number) { const s = owners[from[i]].s, q = seatOf(i); if (q) { q.d.held[q.n] = null; q.d.s.seat(q.n, null); touch(q.d.s) } dressed.delete(i); s.dress(row[i], null); if (!gone[i]) s.grow(row[i], 1, 0, false); touch(s) }
function back(t: Taken) { gone[t.i] = 0; taken.delete(t.i); show(t, 1) }
export function stepPicks(ctx: Ctx) {
  if (!head) return; const dt = ctx.time - last; last = ctx.time; const p = ctx.player.position
  if (fresh.length) { // a shake that dies out while the plant goes
    let keep = 0; for (const t of fresh) { if (!taken.has(t.i)) continue; t.t += dt; const u = Math.min(1, t.t / 0.28), l = owners[from[t.i]].k.leaves, end = grown(0, l); if (u < 1) { fresh[keep++] = t; show(t, 1 + (end - 1) * u * u * u, Math.sin(u * 15) * 0.32 * (1 - u)) } else { if (dressed.has(t.i)) undress(t.i); show(t, end) } } fresh.length = keep }
  if ((due -= dt) > 0) return; due = 1.5
  const now = today(); for (const t of taken.values()) { const a = now - t.day; if (a >= DAYS || a < -0.01) { if (owners[from[t.i]].k.leaves !== 'green' || Math.hypot(p.x - at[t.i * 3], p.z - at[t.i * 3 + 2]) > 14) back(t) /* flowers do not pop open in front of you */ } else { const g = grown(a, owners[from[t.i]].k.leaves); if (t.t >= 0.28 && Math.abs(g - t.g) > 0.025) show(t, g) } }
}
/** Clearing ground rewrites every size, so what is taken has to be taken again. */
export function repick() { for (const t of taken.values()) show(t, t.g); for (const i of dressed.keys()) follow(i) }
/** Taken, but not standing here at all: a lighter picture sets fewer plants. Kept, so that they are still gone when the full meadow is back. */
let absent: number[] = []
function restore(p: number[]) {
  for (const t of [...taken.values()]) back(t); absent = []
  const want = new Map<number, number>(); for (let i = 0; i + 1 < p.length; i += 2) want.set(p[i], p[i + 1] / 20); if (!want.size) return
  const l: Taken[] = [], here = new Set<number>(); for (let i = 0; i < gone.length; i++) { const day = want.get(place(i)); if (day !== undefined && today() - day < DAYS) { l.push({ i, day, t: 1, g: 1 }); here.add(place(i)) } }
  for (const [k, day] of want) if (!here.has(k) && today() - day < DAYS) absent.push(k, Math.round(day * 20))
  for (const t of l.sort((a, b) => a.day - b.day)) { gone[t.i] = 1; taken.set(t.i, t); show(t, grown(today() - t.day, owners[from[t.i]].k.leaves)) }
}
export function savePicks(ctx: Ctx) {
  clock = ctx.clock
  ctx.save.slice<number[]>('flora:picked', { save: () => { if (!head) return wait ?? []; const o: number[] = []; for (const t of taken.values()) o.push(place(t.i), Math.round(t.day * 20)); for (let i = 0; i < absent.length; i += 2) if (today() - absent[i + 1] / 20 < DAYS) o.push(absent[i], absent[i + 1]); return o }, load: d => { if (!Array.isArray(d)) return; if (head) restore(d); else wait = d } })
}
