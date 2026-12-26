/**
 * Plants of the wide country. The land outside the valley is cut into tiles; those near the player are sown one by one, always the same for the same
 * place, and dropped when far, so the outer lands cost nothing until you are there. Each plant asks landAt() for itself, which is what mixes two lands at their border.
 */
import * as THREE from 'three'
import type { Collider } from '../../core/types.ts'
import { noise, rng } from '../layout.ts'
import { landAt, type LandId, type LandWeights } from '../lands.ts'
import { cardGeometry, cards, shoot, type Shape } from './impostor.ts'
import { Bag, STRIDE, onSlope, Scatter, type Lod, type ScatterOpt, touch } from './scatter.ts'
import { isClear, wideTouches } from './api.ts'
import { forestIn } from '../wide/look.ts'
import { wallDist } from './downs.ts'
import { along, runDist as run } from './runs.ts'
import { elderAt, type Elder } from '../wide/districts.ts'
import { giantAt } from '../wide/giant.ts'
import { CHAIR, runAt, shoreZ, tarnAt } from '../wide/plan.ts'
import { sprinkle } from './picks.ts'
import { duneAt, soil, soilAt } from '../wide/soil.ts'
import type { PackedPlant } from './strand.worker.ts'
/** What the ground tells a plant. World fills one in per question, so nothing is allocated. */
export interface Ground { y: number; /** 0 level .. 1 upright */ slope: number; /** metres above the water's usual line */ up: number; sand: number; shingle: number; mud: number; grass: number; chalk: number; earth: number; snow?: number; /** metres to the nearest road */ road: number; /** built on, or outside this sowing */ shut: boolean; /** 0..1 level ground of a place: nothing with a trunk */ site: number; /** metres to the shore line, below 0 on land */ shore: number; /** 0..1 how thickly trees stand */ wood: number }
export type AskGround = (x: number, z: number, out: Ground) => void
const S = soil()
/** The shelf at Saltings Cross and the ground one stands on before it. */
const SHELF = [[79, 361.5], [76, 352]]
/** Metres to the chalk hare on the hillside, 99 when it is nowhere near. */
const hare = (x: number, z: number) => Math.abs(x - 122) < 48 && Math.abs(z - 313) < 48 ? giantAt(x, z) : 99
/** The wide country's own answer. The valley's square is sown by place.ts and understorey.ts. */
export const askSoil: AskGround = (x, z, g) => { g.shut = Math.max(Math.abs(x), Math.abs(z)) < 256 || isClear(x, z) || hare(x, z) < 1.5 || run(x, z) < 3.2 || Math.hypot(x - 79, z - 361.5) < 1.7; if (g.shut) return
  soilAt(x, z, S); g.y = S.h; g.up = S.above; g.slope = S.slope; g.sand = S.sand; g.shingle = S.shingle; g.mud = S.mud; g.grass = S.grass; g.chalk = S.chalk; g.earth = S.earth; g.snow = S.snow; g.road = S.road; g.site = S.site; g.shore = z - shoreZ(x); g.wood = forestIn(x, z) }
/** 0..1 the chalk downs behind the lighthouse; the plants of the marsh and the dunes stay off them. */
const down = (g: Ground, x: number, z: number) => g.grass * (x < 130 ? up(g.up, 3.4, 5) : up(g.up, 7, 11)) * up(x, 60, 90) * (1 - up(x, 350, 385)) * up(z, 262, 285), lamp = (x: number, z: number) => Math.hypot(x - 174, z - 548), rim = (x: number, z: number) => { const d = hare(x, z); return d < 6 ? 1 - up(d, 2.6, 6) : 0 }
/** Thickets on the downs, near the path but not on it: something between the ankle and the lighthouse. x, z, reach. */
const KNOTS = [[90, 385, 9], [125, 475, 9], [190, 455, 10], [240, 500, 9], [228, 430, 8], [150, 425, 8], [292, 452, 9]]
const knot = (x: number, z: number) => { let k = 0; for (const [a, b, r] of KNOTS) k = Math.max(k, 1 - up(Math.hypot(x - a, z - b), r * 0.5, r)); return k }
/** Families of gorse: thickets of 4 to 10 m that run together, wide apart. */
const thick = (x: number, z: number) => patch(x, z, 36, 0.14, 42) * up(noise(x / 6 + 13, z / 6), 0.42, 0.52)
/** Drifts of one colour, 15 to 30 m, and one leading flower for each stretch of about 50 m; between them the sheep have been. */
const lead = (x: number, z: number) => up(noise(x / 52 + 8.1, z / 52 + 23), 0.47, 0.53), red = (x: number, z: number) => lead(x, z) * up(noise(x / 27 + 5.3, z / 27 + 61), 0.55, 0.62), lilac = (x: number, z: number) => (1 - lead(x, z)) * up(noise(x / 25 + 33.7, z / 25 + 12), 0.54, 0.62), rough = (x: number, z: number) => up(noise(x / 30 + 71, z / 30), 0.58, 0.72)
/** The foot of a field wall and the verge of a road, where nothing grazes. */
const verge = (g: Ground, x: number, z: number) => Math.max(1 - up(wallDist(x, z), 1, 3.2), 0.75 * (1 - up(g.road, 2.4, 4.4)))
/** Dunes are the Saltings' own wherever they lie, also where the red country begins. */
const landHere = (x: number, z: number, o: LandWeights) => { landAt(x, z, o); o.saltings = Math.max(o.saltings, duneAt(x, z)); return o }
interface Rule { id: string; land: LandId; /** tries per square metre */ per: number; size: [number, number]; /** metres kept to others of the same rule */ gap?: number; /** half width on the ground, for roads and bodies */ wide: number; solid?: number; /** a trunk on the ground: half length, half width, height; it is laid along the contour */ long?: [number, number, number]; /** all lean one way, radians of play */ wind?: number; far?: boolean; /** sown as far out as the trees, though it needs no picture */ reach?: boolean; /** follows the slope instead of standing upright */ lies?: boolean; /** single ones set by hand: x, z, size */ set?: [number, number, number][]; /** taller than 20 m: seen from further off, and its picture is taken larger */ giant?: boolean; tint?: [number, number, number]; /** chance to stand, 0..1 */ at(g: Ground, x: number, z: number): number }
const up = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }, band = (v: number, a: number, b: number, soft: number) => up(v, a - soft, a + soft) * (1 - up(v, b - soft, b + soft))
/** Patches some `size` metres across; `share` of the ground is inside them. */
const patch = (x: number, z: number, size: number, share: number, seed: number) => up(noise(x / size + seed * 17.3, z / size - seed * 9.1), 0.62 - share * 0.5, 0.74 - share * 0.5)
/** The bank just behind the beach, where blown sand gathers. */
const crest = (g: Ground) => (g.sand + g.grass * 0.8 + g.shingle * 0.3) * band(g.shore, -44, -8, 8), dune = (x: number, z: number) => duneAt(x, z)
/** Elderwood's floor: beds of understory some fifteen metres across, and a few places kept quite empty, for the eye to rest. */
const glade = (x: number, z: number) => patch(x, z, 26, -0.05, 61) * up(Math.hypot(x + 335, z + 55), 32, 52) /* not where the road comes in */, bed = (x: number, z: number) => patch(x, z, 16, 0.74, 23) * (1 - glade(x, z)), floor = (g: Ground) => Math.min(1, g.grass + g.earth) * (0.25 + 0.75 * up(g.wood, 0, 0.25)) * up(g.up, 0.25, 0.7) * (1 - 0.85 * g.site) * (1 - up(g.slope, 0.45, 0.6))
const leafy = (g: Ground) => (g.grass + g.earth * 0.4) * (0.35 + 0.65 * up(g.wood, 0, 0.25)) * up(g.up, 0.25, 0.7) * (1 - 0.8 * g.site) * (1 - up(g.slope, 0.35, 0.5))
/** Elderwood's districts here; the last answer is kept, since several rules ask about one spot. */
const E: Elder = { trunks: 0, gorge: 0, city: 0, crowns: 0 }, last = [NaN, NaN], elder = (x: number, z: number) => { if (last[0] !== x || last[1] !== z) { elderAt(x, z, E); last[0] = x; last[1] = z } return E }
/** From the bend at EYE one sees the Stone Face over the forest: in that wedge nothing may stand above the line of sight. */
const EYE = [-324, -37, 22.8], FACE = [-396, -270, 50], hides = (x: number, z: number, top: number) => { const a = FACE[0] - EYE[0], b = FACE[1] - EYE[1], L = Math.hypot(a, b), d = ((x - EYE[0]) * a + (z - EYE[1]) * b) / L, off = Math.abs((x - EYE[0]) * b - (z - EYE[1]) * a) / L; return d > -4 && d < L && off < 5 + d * 0.123 && top > EYE[2] + (FACE[2] - EYE[2]) * d / L - 1 }
/** The flat salt marsh, from the mud up to where it becomes meadow. */
const fen = (g: Ground, x: number, z: number) => ((g.mud + g.sand * 0.35) * up(g.up, 0.16, 0.4) + g.grass * (1 - up(g.up, 2.2, 3.4))) * (1 - dune(x, z)) * (1 - down(g, x, z))
/** Whole fields of sea lavender, 20 to 30 m across; stands of cordgrass keep out of their middle. */
const violet = (x: number, z: number) => up(noise(x / 27 + 51.9, z / 27 - 27.3), 0.38, 0.5), stand = (x: number, z: number) => up(noise(x / 17 + 3.7, z / 17 + 88), 0.55, 0.64) * (1 - 0.75 * violet(x, z)), reds = (x: number, z: number) => patch(x, z, 19, 0.62, 2)
/** Room for a tree on snow: off the runs, the ice, the chair line, and wherever wide country lets its forest grow. */
const chair = (x: number, z: number) => { const dx = CHAIR.top[0] - CHAIR.low[0], dz = CHAIR.top[1] - CHAIR.low[1], t = Math.min(1, Math.max(0, ((x - CHAIR.low[0]) * dx + (z - CHAIR.low[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - CHAIR.low[0] - dx * t, z - CHAIR.low[1] - dz * t) }
const cold = (g: Ground, x: number, z: number) => runAt(x, z) > -4.6 || tarnAt(x, z) > -4.6 || chair(x, z) < 6.5 ? 0 : (g.snow ?? 0) * up(g.wood, 0.02, 0.35) * (1 - up(g.slope, 0.38, 0.55))
/** The strip along a run, in companies of trees with gaps to look through. */
const beside = (x: number, z: number) => { const r = runAt(x, z); return r > -60 ? band(r, -13, -4.6, 1.5) * up(noise(x / 17 + 3, z / 17 + 40), 0.36, 0.5) : 0 }
/** Where the shore's thickets stand: a tall heart in the middle, low ones at its edge. */
const tama = (g: Ground, x: number, z: number) => (g.sand * 0.6 + g.grass + g.mud * 0.3) * up(g.up, 1.3, 2.4) * patch(x, z, 27, 0.2, 9) * (1 - up(g.slope, 0.2, 0.35)) * (1 - 1 * down(g, x, z))
const ALL: Rule[] = [
  { id: 'samphire', land: 'saltings', per: 4.2, size: [0.8, 1.5], wide: 0.3, at: (g, x, z) => (g.mud + g.sand * 0.4) * band(g.up, 0, 0.42, 0.12) * (1 - reds(x, z)) * (0.2 + 0.8 * patch(x, z, 5, 0.6, 1)) },
  { id: 'glasswort', land: 'saltings', per: 5, size: [0.9, 1.6], wide: 0.3, at: (g, x, z) => (g.mud + g.sand * 0.4) * band(g.up, 0.02, 0.55, 0.12) * reds(x, z) * (0.35 + 0.65 * patch(x, z, 5, 0.7, 1)) },
  { id: 'purslane', land: 'saltings', per: 0.9, size: [0.75, 1.35], wide: 0.45, gap: 0.55, at: (g, x, z) => (g.mud + g.sand * 0.4 + g.grass) * band(g.up, 0.42, 0.95, 0.14) * (1 - dune(x, z)) * (0.15 + 0.85 * patch(x, z, 12, 0.62, 21)) },
  { id: 'cordgrass', land: 'saltings', per: 0.85, size: [0.8, 1.3], wide: 0.4, wind: 1.4, at: (g, x, z) => (fen(g, x, z) + g.mud * 0.5) * band(g.up, 0.12, 2.3, 0.12) * stand(x, z) * (0.3 + 0.7 * patch(x, z, 5, 0.6, 22)) },
  { id: 'seaLavender0', land: 'saltings', per: 2, size: [0.85, 1.5], wide: 0.3, at: (g, x, z) => fen(g, x, z) * (0.03 + violet(x, z) * (0.35 + 0.65 * patch(x, z, 4.5, 0.6, 31))) * (1 - 0.8 * stand(x, z)) },
  { id: 'seaLavender1', land: 'saltings', per: 1.4, size: [0.7, 1.3], wide: 0.3, at: (g, x, z) => fen(g, x, z) * (0.05 + violet(x, z) * (0.35 + 0.65 * patch(x, z, 4, 0.6, 32))) * (1 - 0.8 * stand(x, z)) },
  { id: 'marram0', land: 'saltings', per: 1.15, size: [0.9, 1.5], wide: 0.4, wind: 0.9, at: (g, x, z) => (dune(x, z) + crest(g)) * up(g.up, 0.9, 2) * (0.05 + 0.95 * patch(x, z, 9, 0.62, 4)) * (1 - 0.6 * up(g.slope, 0.2, 0.4)) },
  { id: 'marram1', land: 'saltings', per: 0.8, size: [0.6, 1.1], wide: 0.35, wind: 0.9, at: (g, x, z) => (dune(x, z) + crest(g)) * up(g.up, 0.7, 1.6) * (0.12 + 0.6 * patch(x, z, 5, 0.6, 5)) },
  { id: 'fescue', land: 'saltings', per: 1.5, size: [0.7, 1.5], wide: 0.35, at: (g, x, z) => g.grass * up(g.up, 1.8, 3.2) * (1 - 0.7 * dune(x, z)) * (0.2 + 0.8 * patch(x, z, 14, 0.66, 33)) * (1 - 0.7 * g.site) * (1 - 0.45 * down(g, x, z)) },
  { id: 'thrift', land: 'saltings', per: 1.3, size: [0.8, 1.5], wide: 0.25, at: (g, x, z) => (g.grass + g.shingle * 0.4 + g.chalk * 0.7) * up(g.up, 1.6, 3) * (1 - dune(x, z)) * Math.max(up(g.shore, -150, -40) * patch(x, z, 14, 0.42, 11), g.grass * (1 - down(g, x, z)) * patch(x, z, 22, 0.5, 11) * (0.3 + 0.7 * patch(x, z, 5, 0.6, 12))) },
  { id: 'seaHolly', land: 'saltings', per: 0.12, size: [0.8, 1.3], wide: 0.4, gap: 0.8, at: (g, x, z) => (g.sand * 0.7 + g.shingle) * band(g.up, 0.9, 3, 0.3) * patch(x, z, 11, 0.45, 6) },
  { id: 'seaKale0', land: 'saltings', per: 0.1, size: [0.8, 1.5], wide: 0.5, gap: 1.1, at: (g, x, z) => (g.shingle + g.sand * 0.35) * band(g.up, 0.7, 2.2, 0.3) * patch(x, z, 13, 0.5, 7) },
  { id: 'seaKale1', land: 'saltings', per: 0.07, size: [0.9, 1.4], wide: 0.5, gap: 1.1, at: (g, x, z) => (g.shingle + g.sand * 0.35) * band(g.up, 0.7, 2.2, 0.3) * patch(x, z, 13, 0.5, 7) },
  { id: 'duneRose', land: 'saltings', per: 0.07, size: [0.6, 1], wide: 1.5, gap: 2, far: true, at: (g, x, z) => hare(x, z) < 12 ? 0 : (dune(x, z) + g.grass * 0.7) * up(g.up, 1.8, 3.2) * Math.max(0.9 * patch(x, z, 27, 0.32, 9), patch(x, z, 17, 0.36, 8) * dune(x, z)) * (1 - up(g.slope, 0.25, 0.4)) * (1 - down(g, x, z)) },
  { id: 'tamarisk', land: 'saltings', per: 0.02, size: [0.6, 1.1], wide: 2.3, gap: 3, solid: 0.5, far: true, at: (g, x, z) => tama(g, x, z) * patch(x, z, 27, -0.1, 9) },
  { id: 'tamarisk1', land: 'saltings', per: 0.018, size: [0.55, 1.05], wide: 2.1, gap: 2.8, solid: 0.45, far: true, at: (g, x, z) => tama(g, x, z) },
  { id: 'tamarisk2', land: 'saltings', per: 0.03, size: [0.5, 1.05], wide: 1.6, gap: 1.9, solid: 0.35, far: true, at: (g, x, z) => tama(g, x, z) },
  { id: 'shorePine', land: 'saltings', per: 0.012, size: [0.75, 1.2], wide: 2.2, gap: 6.5, solid: 0.36, wind: 0.5, far: true, at: (g, x, z) => hare(x, z) < 12 ? 0 : (g.sand * 0.6 + g.grass) * up(g.up, 2.6, 4.2) * Math.max(0.9 * patch(x, z, 34, 0.26, 10), 0.5 * patch(x, z, 27, 0.24, 9)) * (1 - up(g.slope, 0.07, 0.14)) * (1 - down(g, x, z)) },
  { id: 'hawthorn', land: 'saltings', per: 0.03, size: [0.5, 1.3], wide: 1.4, gap: 5.5, solid: 0.24, wind: 0.7, far: true, set: [[86.5, 371, 1.45]], at: (g, x, z) => { if (hare(x, z) < 12) return 0; const d = down(g, x, z) * up(lamp(x, z), 26, 32) * (1 - up(g.slope, 0.12, 0.2)); if (d <= 0) return 0; const w = wallDist(x, z); return d * (w < 0.9 ? 0 : Math.max((1 - up(w, 1.6, 3)) * patch(x, z, 26, 0.5, 40), 0.75 * knot(x, z), 0.03 * patch(x, z, 44, 0.4, 41))) } },
  { id: 'gorse0', land: 'saltings', per: 0.3, size: [0.8, 1.45], wide: 1.2, gap: 1.6, solid: 0.55, reach: true, lies: true, at: (g, x, z) => hare(x, z) < 12 || wallDist(x, z) < 1.4 ? 0 : down(g, x, z) * up(lamp(x, z), 26, 32) * Math.max(0.35 * knot(x, z), thick(x, z)) },
  { id: 'gorse1', land: 'saltings', per: 0.3, size: [0.6, 1.3], wide: 0.9, gap: 1.35, reach: true, lies: true, at: (g, x, z) => hare(x, z) < 12 || wallDist(x, z) < 1.1 ? 0 : down(g, x, z) * up(lamp(x, z), 16, 22) * Math.max(0.3 * knot(x, z), 0.9 * thick(x, z)) },
  { id: 'longGrass', land: 'saltings', per: 0.7, size: [0.7, 1.25], wide: 0.15, tint: [0.52, 0.5, 0.66], at: (g, x, z) => { const d = down(g, x, z); return d > 0 ? d * Math.max(verge(g, x, z) * (0.1 + 0.7 * up(noise(x / 5, z / 5), 0.35, 0.7)), 0.75 * rough(x, z)) : g.grass * up(g.up, 1.8, 3) * (1 - dune(x, z)) * (1 - 0.8 * g.site) * (0.04 + 0.7 * patch(x, z, 7, 0.4, 51)) } },
  { id: 'redSorrel', land: 'saltings', per: 0.9, size: [0.7, 1.15], wide: 0.15, at: (g, x, z) => g.grass * up(g.up, 1.6, 2.8) * (1 - dune(x, z)) * (1 - 0.8 * g.site) * patch(x, z, 30, 0.2, 52) * (0.1 + 0.9 * patch(x, z, 5, 0.55, 53)) * (1 - 0.92 * down(g, x, z)) },
  { id: 'broadleaf', land: 'saltings', per: 0.5, size: [0.8, 1.5], wide: 0.2, at: (g, x, z) => g.grass * up(g.up, 1.5, 2.6) * (1 - dune(x, z)) * (0.05 + 0.6 * patch(x, z, 5, 0.42, 54) + 0.35 * (1 - up(g.road, 2.4, 5))) },
  { id: 'downPoppy', land: 'saltings', per: 0.95, size: [0.7, 1.1], wide: 0.15, at: (g, x, z) => { const d = down(g, x, z); return d > 0 ? d * Math.max(0.8 * rim(x, z) * lead(x, z), red(x, z) * (0.03 + 0.97 * patch(x, z, 12, 0.3, 44))) : 0 } },
  { id: 'scabious', land: 'saltings', per: 1.2, size: [0.7, 1.2], wide: 0.15, at: (g, x, z) => { const d = down(g, x, z); return d > 0 ? d * Math.max(0.8 * rim(x, z) * (1 - lead(x, z)), lilac(x, z) * (0.3 + 0.7 * patch(x, z, 5, 0.6, 46))) : 0 } },
  { id: 'tower0', land: 'elderwood', per: 0.0085, size: [0.5, 1.25], wide: 3.4, gap: 10, solid: 2.3, far: true, giant: true, at: (g, x, z) => up(g.wood, 0.12, 0.5) * (1 - up(g.slope, 0.3, 0.45)) * patch(x, z, 40, 0.75, 20) },
  { id: 'tower1', land: 'elderwood', per: 0.0035, size: [0.75, 1.15], wide: 3.8, gap: 13, solid: 2.9, far: true, giant: true, at: (g, x, z) => up(g.wood, 0.12, 0.5) * (1 - up(g.slope, 0.3, 0.45)) * (1 - 0.7 * patch(x, z, 40, 0.75, 20)) },
  { id: 'tower2', land: 'elderwood', per: 0.004, size: [0.65, 1.3], wide: 3.8, gap: 13, solid: 2.5, far: true, giant: true, at: (g, x, z) => up(g.wood, 0.12, 0.5) * (1 - up(g.slope, 0.3, 0.45)) * (0.35 + 0.65 * patch(x, z, 30, 0.5, 28)) },
  { id: 'mossMaple', land: 'elderwood', per: 0.012, size: [0.65, 1.1], wide: 2.6, gap: 6, solid: 0.5, far: true, at: (g, x, z) => (0.2 + 0.8 * up(g.wood, 0.02, 0.3)) * patch(x, z, 24, 0.5, 21) * (1 - 0.65 * elder(x, z).trunks) * (1 - 0.8 * elder(x, z).crowns) * (1 - up(g.slope, 0.3, 0.45)) * up(g.up, 0.5, 1) },
  { id: 'treeFern0', land: 'elderwood', per: 0.02, size: [0.6, 1.25], wide: 1.6, gap: 2.4, solid: 0.24, at: (g, x, z) => leafy(g) * patch(x, z, 17, 0.45, 22) * (0.06 + 0.94 * elder(x, z).gorge) },
  { id: 'treeFern1', land: 'elderwood', per: 0.02, size: [0.7, 1.2], wide: 1.6, gap: 2.2, solid: 0.24, at: (g, x, z) => leafy(g) * patch(x, z, 17, 0.45, 22) * (0.06 + 0.94 * elder(x, z).gorge) },
  { id: 'swordFern0', land: 'elderwood', per: 1.1, size: [0.75, 1.6], wide: 0.9, gap: 0.8, at: (g, x, z) => floor(g) * (0.012 + 0.988 * bed(x, z) * (0.3 + 0.7 * patch(x, z, 5, 0.6, 62))) * (1 - 0.6 * elder(x, z).city) },
  { id: 'swordFern1', land: 'elderwood', per: 0.8, size: [0.6, 1.35], wide: 0.9, gap: 0.75, at: (g, x, z) => floor(g) * (0.015 + 0.985 * up(bed(x, z), 0, 0.7) * (0.35 + 0.65 * patch(x, z, 5, 0.6, 63))) * (1 - 0.6 * elder(x, z).city) },
  { id: 'bankFern', land: 'elderwood', per: 1.5, size: [0.8, 2], wide: 0.6, gap: 0.55, at: (g, x, z) => up(g.slope, 0.08, 0.16) * (1 - up(g.slope, 0.95 - 0.27 * elder(x, z).gorge, 1.15 - 0.35 * elder(x, z).gorge)) * up(g.up, 0.4, 0.8) * (0.3 + 0.7 * patch(x, z, 5, 0.7, 29)) * Math.max(0.55 * (1 - glade(x, z)), up(elder(x, z).gorge, 0.12, 0.4)) },
  { id: 'bankMoss', land: 'elderwood', per: 2.4, size: [0.8, 1.6], wide: 0.4, lies: true, at: (g, x, z) => up(g.slope, 0.08, 0.16) * (1 - up(g.slope, 0.95 - 0.27 * elder(x, z).gorge, 1.15 - 0.35 * elder(x, z).gorge)) * up(g.up, 0.4, 0.8) * patch(x, z, 5, 0.5, 31) * Math.max(0.6, up(elder(x, z).gorge, 0.12, 0.4)) },
  { id: 'sorrel', land: 'elderwood', per: 1.9, size: [0.9, 1.9], wide: 0.35, at: (g, x, z) => floor(g) * patch(x, z, 9, 0.44, 25) * (1 - glade(x, z)) },
  { id: 'windfall', land: 'elderwood', per: 0.006, size: [0.7, 1.25], wide: 3, gap: 9, at: (g, x, z) => leafy(g) * up(g.wood, 0.15, 0.45) * (1 - up(g.slope, 0.16, 0.28)) },
  { id: 'litter', land: 'elderwood', per: 0.42, size: [0.8, 1.7], wide: 0.6, at: (g, x, z) => leafy(g) * up(g.wood, 0.12, 0.4) * (0.15 + 0.85 * patch(x, z, 6, 0.6, 27)) },
  { id: 'nurse', land: 'elderwood', per: 0.0045, size: [0.7, 1.15], wide: 6, gap: 24, long: [6, 0.75, 1.25], reach: true, at: (g, x, z) => floor(g) * up(g.wood, 0.12, 0.4) * (1 - up(g.slope, 0.2, 0.32)) * (1 - elder(x, z).city) * (1 - 0.7 * glade(x, z)) },
  { id: 'seedlings', land: 'elderwood', per: 0.1, size: [0.6, 1.5], wide: 1.2, gap: 2.2, at: (g, x, z) => floor(g) * (0.03 + 0.97 * patch(x, z, 13, 0.34, 64)) * (1 - glade(x, z)) * (1 - elder(x, z).city) },
  { id: 'needles', land: 'elderwood', per: 0.75, size: [0.9, 1.8], wide: 0.5, lies: true, at: (g, x, z) => floor(g) * up(g.wood, 0.1, 0.35) * (0.12 + 0.88 * patch(x, z, 9, 0.6, 65)) * (1 - 0.7 * bed(x, z)) },
  { id: 'vine', land: 'elderwood', per: 0.012, size: [0.85, 1.25], wide: 1.5, gap: 5, solid: 0.3, at: (g, x, z) => leafy(g) * Math.max(patch(x, z, 20, 0.2, 26), 1 - up(Math.hypot(x + 404, z - 104), 14, 34)) },
  // Whitecap. At Snow Cross the firs stand in companies between the runs; they line the blue one and press on the red one, but never stand on either.
  { id: 'fir0', land: 'whitecap', per: 0.02, size: [0.7, 1.35], wide: 1.6, gap: 3.4, solid: 0.42, far: true, at: (g, x, z) => cold(g, x, z) * Math.max(patch(x, z, 21, 0.36, 71), beside(x, z)) },
  { id: 'fir2', land: 'whitecap', per: 0.012, size: [0.75, 1.2], wide: 1.3, gap: 3.2, solid: 0.38, far: true, at: (g, x, z) => cold(g, x, z) * Math.max(patch(x, z, 21, 0.3, 71), 0.6 * beside(x, z)) },
  { id: 'fir1', land: 'whitecap', per: 0.014, size: [0.7, 1.2], wide: 1.6, gap: 3.6, solid: 0.4, far: true, at: (g, x, z) => cold(g, x, z) * Math.max(patch(x, z, 21, 0.62, 71), beside(x, z)) },
  { id: 'firling', land: 'whitecap', per: 0.05, size: [0.45, 1.7], wide: 0.7, gap: 1.3, solid: 0.12, far: true, at: (g, x, z) => { const o = patch(x, z, 21, 0.62, 71), i = patch(x, z, 21, 0.36, 71); return cold(g, x, z) * (0.03 + Math.max(0, o - i) * 0.9) * (0.3 + 0.7 * patch(x, z, 9, 0.6, 73)) } },
  { id: 'rowan', land: 'whitecap', per: 0.022, size: [0.75, 1.3], wide: 1, gap: 2.4, solid: 0.2, reach: true, at: (g, x, z) => cold(g, x, z) * patch(x, z, 19, 0.36, 74) * (1 - patch(x, z, 21, 0.6, 71)) * (1 - beside(x, z)) },
]
const TILE = 32
const unpack = (q: NonNullable<PackedPlant['shadow']>) => { const o = new THREE.BufferGeometry(); for (const [k, a, n] of q.attrs) o.setAttribute(k, new THREE.BufferAttribute(a, n)); o.setIndex(new THREE.BufferAttribute(q.index, 1)); return o }
/** A scatter whose plants come and go: fixed buffers, one cell per tile and quarter. */
class Pool extends Scatter {
  tiles = new Map<string, Float32Array>()
  constructor(name: string, scene: THREE.Scene, lods: Lod[], opt: ScatterOpt, detail: number) { super('land:' + name, scene, lods, new Bag(), opt, detail) }
  settle() { this.fill([...this.tiles.values()]); touch(this) }
}
/** The sound of snow sliding off a bough; index.ts knows the ears. */
export const fell = { play: () => {} }
export interface Sower { /** do all giants within r metres stand? For a gate that waits for its forest. True where none belong. */ stands(x: number, z: number, r?: number): boolean; /** once a frame, with the place to grow round */ step(x: number, z: number, cleared?: number): void; /** for tests: everything at once */ all(x: number, z: number): Promise<void>; count(): Record<string, number>; /** for tools: x, y, z and size of every plant whose name begins so */ where(id: string): number[][] }
/** All outer lands, each with its own pools, sown and dropped by itself. */
export function sowLands(...a: [THREE.WebGLRenderer, THREE.Scene, Set<Collider>, string, AskGround, ((x: number, z: number, out: LandWeights) => LandWeights)?]): Sower {
  const each = [...new Set(ALL.map(r => r.land))].map(id => sowLand(id, ...a)); return { stands: (x, z, r) => each.every(s => s.stands(x, z, r)), step: (x, z, c) => { for (const s of each) s.step(x, z, c) }, all: async (x, z) => { for (const s of each) await s.all(x, z) }, where: id => each.flatMap(s => s.where(id)), count: () => Object.assign({}, ...each.map(s => s.count())) } }
function sowLand(land: LandId, gl: THREE.WebGLRenderer, scene: THREE.Scene, colliders: Set<Collider>, quality: string, ask: AskGround, lands: (x: number, z: number, out: LandWeights) => LandWeights = landHere): Sower {
  const RULES = ALL.filter(r => r.land === land), FAR = RULES.filter(r => r.far), low = quality === 'low', thick = quality === 'high' ? 1 : quality === 'medium' ? 0.75 : 0.4, detail = quality === 'high' ? 1 : quality === 'medium' ? 0.8 : 0.6, REACH = { small: 100 * Math.max(0.7, detail), big: 230 * Math.max(0.7, detail) }
  const g: Ground = { y: 0, slope: 0, up: 0, sand: 0, shingle: 0, mud: 0, grass: 0, chalk: 0, earth: 0, road: 99, shut: false, site: 0, shore: -99, wood: 0 }, w = {} as LandWeights, pools = new Map<string, Pool>(), bodies = new Map<string, Collider[]>(), done = new Set<string>(), dirty = new Set<Pool>(), shots = new Map<string, Shape>(); let afar: Pool[] = [], sheets: ReturnType<typeof shoot>[] = [], state: 'idle' | 'growing' | 'ready' = 'idle', wake: (() => void)[] = []
  const grow = () => { state = 'growing'; const k = new Worker(new URL('./strand.worker.ts', import.meta.url), { type: 'module' }), rest = new Set(RULES.map(r => r.id))
    k.onmessage = (e: MessageEvent<PackedPlant>) => { const p = e.data, R = RULES.find(r => r.id === p.id); if (rest.has(p.id)) { let l = p.lods.map(q => ({ geo: unpack(q), near: q.near, far: q.far })); if (low) { l = l.slice(p.id.startsWith('seaLav') ? 2 : 1); l[0].near = 0 }
        pools.set(p.id, new Pool(p.id, scene, l, { radius: p.radius, few: /^fir\d/.test(p.id) ? 3 : undefined, bend: /^fir\d/.test(p.id) ? 1e-4 /* a material of its own */ : p.bend, room: R?.giant ? 700 : p.shot ? 1200 : low ? 8000 : 26000, shadow: !low && p.shadow ? { geo: unpack(p.shadow), far: R?.giant ? 110 : 70 } : undefined }, detail)) } if (p.shot) shots.set(p.id, { geo: unpack(p.shot), kind: p.kind! })
      rest.delete(p.id); if (!rest.size) { afar = [false, true].filter(giant => FAR.some(r => !!r.giant === giant)).map(giant => new Pool(land + (giant ? ':giants' : ':far'), scene, [{ geo: cardGeometry(), near: giant ? 82 : 50, far: REACH.big / detail }], { radius: giant ? 26 : 6, room: 2000, mat: cards(sheets[sheets.push(shoot(gl, FAR.map(r => !!r.giant === giant ? shots.get(r.id) : undefined), giant ? low ? 160 : 320 : low ? 96 : 160, FAR.length)) - 1]) }, detail)); for (const s of shots.values()) s.geo.dispose(); shots.clear(); state = 'ready'; k.terminate(); wake.forEach(f => f()); wake = [] } }; k.onerror = () => { state = 'idle' }; k.postMessage(land) }
  const h2 = { ...g }, lie = (x: number, z: number, y: number) => { ask(x + 0.8, z, h2); const a = h2.shut ? 0 : (h2.y - y) / 0.8; ask(x, z + 0.8, h2); return onSlope(a, h2.shut ? 0 : (h2.y - y) / 0.8) }
  /** One rule in one tile. */
  function* sow(R: Rule, ri: number, i: number, j: number): Generator<void, void, void> {
    const key = ri + ',' + i + ',' + j, r = rng((i * 73856093) ^ (j * 19349663) ^ (ri * 83492791)), n = Math.round(TILE * TILE * R.per * (R.far ? 1 : thick)), b = new Bag(), f = new Bag(), own: Collider[] = []; done.add(key)
    let any = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) any += lands((i + u) * TILE, (j + v) * TILE, w)[R.land]
    const put = (R.set ?? []).filter(q => Math.floor(q[0] / TILE) === i && Math.floor(q[1] / TILE) === j)
    if (any > 0) for (let k = -put.length; k < n; k++) { if (k % 24 === 23) yield; const hand = k < 0 ? put[-1 - k] : null, x = hand ? hand[0] : (i + r()) * TILE, z = hand ? hand[1] : (j + r()) * TILE, chance = hand ? -1 : r(), q = r(), yaw0 = r() * 6.28, t = r(), t2 = r(), L = lands(x, z, w)[R.land]; if (chance >= L) continue
      ask(x, z, g); if (g.shut || g.road < 1.7 + R.wide || (R.far && g.site > 0.05) || ((R.wide >= 0.8 || R.id.startsWith('marram') || R.id === 'longGrass') && Math.hypot(x - 231, z - 582) < 9.5 + R.wide) || (R.wide >= 0.8 && (run(x, z) < 3.4 + R.wide * 1.3 || (Math.abs(x - 78) < 9 && Math.abs(z - 357) < 12 && along(SHELF, x, z) < 1.6 + R.wide))) || (!hand && chance >= L * R.at(g, x, z))) continue
      const s = hand ? hand[2] : R.size[0] + (R.size[1] - R.size[0]) * q; let free = true; if (R.gap) for (let o = 0; o < b.a.length; o += STRIDE) if ((b.a[o] - x) ** 2 + (b.a[o + 2] - z) ** 2 < (R.gap * s) ** 2) { free = false; break } if (!free) continue
      let yaw = yaw0; if (R.long) { let best = 0.6; const y = g.y; for (let a = 0; a < 8; a++) { const q = yaw0 + a * 0.3927; let off = 0; for (const u of [-1, -0.5, 0.5, 1]) { ask(x + Math.cos(q) * u * R.long[0] * s, z - Math.sin(q) * u * R.long[0] * s, h2); off = Math.max(off, h2.shut || h2.road < 2.4 || h2.site > 0.3 ? 9 : Math.abs(h2.y - y)) } if (off < best) { best = off; yaw = q % 6.2831 /* more than a full turn means a slope, material.ts */ } } if (best >= 0.6) continue }
      if (R.id === 'shorePine' || R.id === 'hawthorn') { let low = g.y; const y = g.y; for (let a = 0; a < 6; a++) { ask(x + Math.cos(a * 1.047) * 1.3 * s, z + Math.sin(a * 1.047) * 1.3 * s, h2); if (!h2.shut) low = Math.min(low, h2.y) } if (y - low > 0.42) continue }
      if (land === 'elderwood' && R.solid) { const tall = R.giant ? 44 : R.far ? 13 : 4; if (hides(x, z, g.y + tall * s) || (R.giant && g.road < 2.6 + 5.4 * s)) continue
        if (R.far) { const y = g.y; let low = y, high = y; for (let a = 0; a < (R.giant ? 20 : 8); a++) { const q = R.giant ? (a < 12 ? 5.2 : 2.8) * s : 2, e = a * (a < 12 && R.giant ? 0.5236 : 0.785); ask(x + Math.cos(e) * q, z + Math.sin(e) * q, h2); if (!h2.shut) { low = Math.min(low, h2.y, h2.y - (h2.up < 0.3 ? 2 : 0)); high = Math.max(high, h2.y) } } if (y - low > (R.giant ? 0.9 : 1) || high - y > 2) continue } }
      const c = R.tint ?? [1, 1, 1], k1 = 0.86 + 0.26 * t; b.add(x, g.y - (R.giant ? 0.35 + g.slope * 5 : 0.02 + (R.far ? g.slope * 1.2 : 0)), z, s, R.wind === undefined ? yaw : 0.5 + (t2 - 0.5) * R.wind, R.far ? [c[0] * k1, c[1] * (0.9 + 0.2 * t2), c[2] * k1] : [c[0] * k1 * (0.88 + 0.24 * t2), c[1] * k1, c[2] * k1], R.far ? 100 + Math.floor(20 + t * 20) + t2 * 0.2 : R.lies ? lie(x, z, g.y) : 0.05 * t2, t)
      if (R.far) f.add(x, g.y - (R.giant ? 0.35 + g.slope * 5 : 0.02 + (R.far ? g.slope * 1.2 : 0)), z, s, R.wind === undefined ? yaw : 0.5 + (t2 - 0.5) * R.wind, [c[0] * k1, c[1] * (0.9 + 0.2 * t2), c[2] * k1], FAR.indexOf(R) + 32 * Math.floor(20 + t * 20) + t2 * 0.2, t)
      if (R.long) { const k = (0.86 + 0.28 * ((t % 2 * 5.31) % 1)) * s, o: Collider = { kind: 'box', x, z, hx: R.long[0] * k, hz: R.long[1] * k, yaw, y0: g.y - 1, y1: g.y + R.long[2] * k }; own.push(o); colliders.add(o) }
      if (R.solid) { const o: Collider = { kind: 'circle', x, z, r: R.solid * s }; own.push(o); colliders.add(o) } }
    if (!done.has(key)) { for (const c of own) colliders.delete(c); return } // walked away meanwhile
    if (own.length) bodies.set(key, own); if (b.n) { const p = pools.get(R.id)!; p.tiles.set(key, new Float32Array(b.a)); dirty.add(p); if (f.n) { const q = afar[R.giant ? 1 : 0]; q.tiles.set(key, new Float32Array(f.a)); dirty.add(q) } } }
  const drop = (key: string) => { done.delete(key); const R = RULES[+key.split(',')[0]], q = R.far ? afar[R.giant ? 1 : 0] : null; for (const c of bodies.get(key) ?? []) colliders.delete(c); bodies.delete(key); const p = pools.get(R.id)!; if (p.tiles.delete(key)) dirty.add(p); if (q?.tiles.delete(key)) dirty.add(q) }
  /** What makes the place comes first: giants count as five times nearer than they are, other trees as twice. */
  const RANK = RULES.map(q => q.giant ? 0.2 : q.far ? 0.5 : 1), FIRST = Math.min(...RANK)
  /** Nearest thing still to do, or null. */
  const next = (x: number, z: number): [number, number, number] | null => { let best: [number, number, number] | null = null, bd = 1e9; const I = Math.floor(x / TILE), J = Math.floor(z / TILE), n = Math.ceil(REACH.big / TILE)
    for (let j = J - n; j <= J + n; j++) for (let i = I - n; i <= I + n; i++) { const d = Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - z); if (d > REACH.big || d * FIRST >= bd) continue; for (let ri = 0; ri < RULES.length; ri++) if (d * RANK[ri] < bd && (RULES[ri].far || RULES[ri].reach || d < REACH.small) && !done.has(ri + ',' + i + ',' + j)) { best = [ri, i, j]; bd = d * RANK[ri] } } return best }
  const near = (x: number, z: number, far = 180) => { for (let a = 0; a < 25; a++) { const R = a ? far * (a % 3 + 1) / 3 : 0; if (lands(x + Math.cos(a * 0.262) * R, z + Math.sin(a * 0.262) * R, w)[land] > 0) return true } return false }
  /** Far from this land: its plants leave the graphics card too. */
  const leave = () => { for (const key of done) drop(key); job = null; for (const p of [...pools.values(), ...afar]) p.dispose(); for (const s of sheets) s.dispose(); sheets = []; pools.clear(); dirty.clear(); afar = []; state = 'idle'; idle = 60 }
  /** the ground close by is still empty, as after a journey: then sowing may take a larger share of a frame */ let bare = false
  let idle = 0, lx = 1e9, lz = 1e9, clock = 0, job: Generator<void, void, void> | null = null, seen = -1, read = wideTouches.length
  const keep = (a: Float32Array) => { const o: number[] = []; for (let b = 0; b < a.length; b += STRIDE) if (!isClear(a[b], a[b + 2])) for (let k = 0; k < STRIDE; k++) o.push(a[b + k]); return o.length < a.length ? new Float32Array(o) : a }
  /** Ground was cleared or given back somewhere: only what stands there changes. The rest of the land must never be sown again before the player's eyes. */
  const mend = () => { const at = new Map<string, boolean>(); for (; read < wideTouches.length; read += 4) { const [x, z, r, back] = wideTouches.slice(read, read + 4), f = (v: number) => Math.floor(v / TILE); for (let j = f(z - r - 1); j <= f(z + r + 1); j++) for (let i = f(x - r - 1); i <= f(x + r + 1); i++) { const k = ',' + i + ',' + j; at.set(k, at.get(k) || back > 0) } }
    for (const [k, back] of at) RULES.forEach((R, ri) => { const key = ri + k; if (!done.has(key)) return; if (back && !R.solid) { drop(key); idle = 0; return }
      const far = R.far ? afar[R.giant ? 1 : 0] : null; for (const p of [pools.get(R.id)!, far]) { const a = p?.tiles.get(key); if (!p || !a) continue; const b = keep(a); if (b !== a) { if (b.length) p.tiles.set(key, b); else p.tiles.delete(key); dirty.add(p) } }
      const own = bodies.get(key); if (own) bodies.set(key, own.filter(c => { const gone = isClear(c.x, c.z); if (gone) colliders.delete(c); return !gone })) }) }
  /** Whoever brushes past a loaded fir gets its snow. One in three has frozen hard and keeps it. */
  const falls: number[][] = [], pour = () => { const now = performance.now(); while (falls.length && falls[0][0] <= now) { const f = falls.shift()!; sprinkle(f[1], f[2], f[3], '#eef3fb', f[4]) } }
  let last = [0, 0]; const shed = (x: number, z: number) => { if (Math.hypot(x - last[0], z - last[1]) < 0.25) return; last = [x, z]; const ti = Math.floor(x / TILE), tj = Math.floor(z / TILE)
    for (const [id, p] of pools) if (id.startsWith('fir') || id === 'rowan') { const ri = RULES.findIndex(q => q.id === id); for (let j = tj - 1; j <= tj + 1; j++) for (let i = ti - 1; i <= ti + 1; i++) { const a = p.tiles.get(ri + ',' + i + ',' + j); if (!a) continue
      for (let k = 0; k < a.length; k += STRIDE) { const s = a[k + 3], reach = (id === 'firling' ? 0.9 : id === 'rowan' ? 0.7 : 1.75) * s; if (a[k + 7] >= 2 || a[k + 7] % 0.01 > 0.0067 || Math.hypot(a[k] - x, a[k + 2] - z) > reach) continue
        a[k + 7] += 2; dirty.add(p); const h = (id === 'fir0' ? 9 : id === 'fir2' ? 9.5 : id === 'fir1' ? 6.5 : id === 'rowan' ? 1.6 : 2) * s, now = performance.now()
        // It lets go at the top first, and the rest follows downwards.
        for (let n = 0, N = h > 5 ? 140 : 40; n < N; n++) { const u = 1 - n / N, e = n * 2.4, R = reach * 1.15 * (1.1 - 0.85 * u) * (0.5 + 0.5 * ((n * 0.618) % 1)); falls.push([now + (1 - u) * (h > 5 ? 700 : 250), a[k] + Math.cos(e) * R, a[k + 1] + h * (0.1 + 0.75 * u), a[k + 2] + Math.sin(e) * R, 0.04 + 0.18 * ((n * 0.37) % 1) ** 2]) } fell.play() } } } }
  return {
    stands(x, z, r = 120) { if (!RULES.some(q => q.giant) || !near(x, z, r)) return true; if (state !== 'ready' || dirty.has(afar[1])) return false; for (let j = Math.floor((z - r) / TILE); j * TILE < z + r; j++) for (let i = Math.floor((x - r) / TILE); i * TILE < x + r; i++) if (Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - z) < r) for (let k = 0; k < RULES.length; k++) if (RULES[k].giant && !done.has(k + ',' + i + ',' + j)) return false; return true },
    step(x, z, cleared = 0) {
      if (state !== 'ready') { if (state === 'idle' && --idle < 0) { idle = 60; if (near(x, z)) grow() } return }
      if (Math.hypot(x - lx, z - lz) > 8) { lx = x; lz = z; idle = 0; if (!near(x, z, 330)) { leave(); return } for (const key of done) { const [ri, i, j] = key.split(',').map(Number); if (Math.hypot((i + 0.5) * TILE - x, (j + 0.5) * TILE - z) > (RULES[ri].far || RULES[ri].reach ? REACH.big : REACH.small) + 24) drop(key) } }
      if (seen !== cleared) { seen = cleared; mend() }
      if (land === 'whitecap') shed(x, z); if (falls.length) pour()
      const now = performance.now(), slow = Math.min(120, now - clock); clock = now // a slow machine has few frames, so each does more
      if (idle >= 0) { const t0 = performance.now(), most = bare ? Math.max(4.5, slow * 0.3) : 1.2; while (performance.now() - t0 < most) { if (!job) { const q = next(x, z); if (!q) { idle = -1; bare = false; break } bare = Math.hypot((q[1] + 0.5) * TILE - x, (q[2] + 0.5) * TILE - z) < (RULES[q[0]].far ? 170 : 70); job = sow(RULES[q[0]], ...q) } if (job.next().done) job = null } }
      for (const p of dirty) { p.settle(); dirty.delete(p); break } },
    async all(x, z) { if (!near(x, z, 330)) { if (state === 'ready') leave(); return } if (state === 'idle') grow(); if (state !== 'ready') await new Promise<void>(f => wake.push(f)); for (let q = next(x, z); q; q = next(x, z)) for (const _ of sow(RULES[q[0]], ...q)); for (const p of dirty) p.settle(); dirty.clear() },
    where: id => [...pools].filter(([k]) => k.startsWith(id)).flatMap(([, p]) => [...p.tiles.values()].flatMap(a => Array.from({ length: a.length / STRIDE }, (_, i) => Array.from(a.slice(i * STRIDE, i * STRIDE + 4))))),
    count: () => Object.fromEntries([...pools].map(([k, p]) => [k, p.count2()])),
  }
}
