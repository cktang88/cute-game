/** Grows the plants of one outer land off the main thread. Send it the land's name. */
import type * as THREE from 'three'
import { ELDER_TREES, dressElder, elderPlants } from './elder.ts'
import type { Plant } from './plants.ts'
import { downPlants, hawthorn } from './downs.ts'
import { SNOW_TREES } from './snow.ts'
import { marshPlants } from './marsh.ts'
import { STRAND_TREES, own, strandPlants, type LandTree } from './strand.ts'
import { KINDS, SPEC, buildTree } from './trees.ts'
type Geo = { attrs: [string, Float32Array, number][]; index: Uint32Array }
export interface PackedPlant { id: string; radius: number; bend: number; lods: (Geo & { near: number; far: number })[]; shadow?: Geo; /** what the picture for far away is taken of */ shot?: Geo; kind?: number }
const pack = (g: THREE.BufferGeometry): Geo => ({ attrs: Object.entries(g.attributes).map(([k, a]) => [k, new Float32Array(a.array), a.itemSize]), index: new Uint32Array(g.index!.array) })
const send = (p: PackedPlant) => (self as unknown as Worker).postMessage(p, [...p.lods, ...(p.shadow ? [p.shadow] : []), ...(p.shot ? [p.shot] : [])].flatMap(q => [q.index.buffer, ...q.attrs.map(a => a[1].buffer)]) as ArrayBuffer[])
/** The picture for far away knows leaf and wood only, and would show blossom as dark wood: leave it out. */
const plain = (g: THREE.BufferGeometry) => { const d = g.attributes.aData, o = g.clone(); o.setIndex(Array.from(g.index!.array).filter((_, i, a) => { const m = d.getW(a[i - i % 3]); return m < 2.5 || m > 4.9 || Math.abs(m - 4.2) < 0.05 })); return o }
const LANDS: Record<string, [Record<string, LandTree>, typeof dressElder, () => Record<string, Plant>]> = { saltings: [{ ...STRAND_TREES, hawthorn: own('oak', [1, 1, 1], 4.2, hawthorn, 12) }, (_, l) => l, () => ({ ...strandPlants(), ...marshPlants(), ...downPlants() })], elderwood: [ELDER_TREES, dressElder, elderPlants], whitecap: [SNOW_TREES, (_, l) => l, () => ({})] }
self.onmessage = (e: MessageEvent<string>) => { const [trees, deck, plants] = LANDS[e.data]
  for (const id in trees) { const t = trees[id], own = SPEC[t.like]; SPEC[t.like] = t.spec; const q = t.grow ? t.grow() : buildTree(t.like, 0); SPEC[t.like] = own
    // A tower keeps its real shape for longer, or its picture would fill the screen.
    const l = deck(id, q.lods).slice(0, 2), h = t.spec.h, at = h > 20 ? [0, 16, 82] : h < 2 ? [0, 9, 50] : t.grow ? [0, 24, 50] : [0, 16, 50]; send({ id, radius: h * 0.62, bend: 0, lods: l.map((g, i) => ({ ...pack(g), near: at[i], far: at[i + 1] })), shadow: pack(q.shadow), shot: pack(t.grow ? plain(l[0]) : l[0]), kind: t.pal ?? KINDS.indexOf(t.like) }) }
  const P = plants(); for (const id in P) send({ id, radius: P[id].radius, bend: P[id].bend, lods: P[id].lods.map(l => ({ ...pack(l.geo), near: l.near, far: l.far })), shadow: P[id].shadow ? pack(P[id].shadow!.geo) : undefined }) }
