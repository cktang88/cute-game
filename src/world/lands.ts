/**
 * THE LANDS of the wide country (docs/refs/wide-country.md). Pure, no three.js, imports only the store, so anybody may read it from anywhere, layout.ts included.
 * Six lands lie round the valley like slices round a plate. Each border is a wandering line out from the rim, and one land becomes the next over 80 to 110 m.
 * +x east, +z south, metres, same centre as the valley: every place now in the game keeps its coordinates and is all valley.
 */
import { store } from '../core/store.ts'
export const WIDE_SIZE = 1536
export const WIDE_HALF = WIDE_SIZE / 2
/** On 26 December the country grew from 1024 m to 1536 m. The valley's square stayed; round it everything moved outwards, every metre from the square's edge becoming two. outwards() turns an old position into the new one, inwards() back. */
export function outwards(x: number, z: number, out: [number, number] = [0, 0]): [number, number] { const r = Math.max(Math.abs(x), Math.abs(z)), k = r <= 256 ? 1 : (2 * r - 256) / r; out[0] = x * k; out[1] = z * k; return out }
export function inwards(x: number, z: number, out: [number, number] = [0, 0]): [number, number] { const r = Math.max(Math.abs(x), Math.abs(z)), k = r <= 256 ? 1 : (r / 2 + 128) / r; out[0] = x * k; out[1] = z * k; return out }
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search), kept = (() => { if (!asked) return {}; try { return JSON.parse(store.get('mosswick-settings') ?? '{}') ?? {} } catch { return {} } })() as { dev?: boolean; openLands?: boolean }
/** Set for this tab when the ground outside the valley could not be fetched (layout.ts): the game then runs with the valley alone. */
export const NO_WIDE = 'mosswick-no-wide'
const lost = (() => { try { return typeof sessionStorage !== 'undefined' && !!sessionStorage.getItem(NO_WIDE) } catch { return false } })()
/** The country outside the valley. ?wide=0 leaves it out; tools without a page never have it. */
export const WIDE = !!asked && asked.get('wide') !== '0' && !lost
/** Every land may be walked, finished or not: ?wide=all, the switch in developer mode, the test benches (?xp=) and node. */
export const ALL_OPEN = !asked || asked.get('wide') === 'all' || asked.has('xp') || !!(kept.dev && kept.openLands)
/** The lands that are finished. The passes and roads into the others are barred (wide/bars.ts, canGo). */
export const OPEN: ReadonlySet<LandId> = new Set<LandId>(ALL_OPEN ? ['valley', 'saltings', 'drowned', 'elderwood', 'whitecap', 'heath', 'amber'] : ['valley', 'saltings'])
/** Whitecap's first district, Snow Cross (crossAt in wide/plan.ts), open by itself while the rest of the land is still shut. ?wide=snow tries it out. */
export const SNOW_OPEN = ALL_OPEN || asked?.get('wide') === 'snow'
export type LandId = 'valley' | 'saltings' | 'drowned' | 'elderwood' | 'whitecap' | 'heath' | 'amber'
/** Never negative, add up to one. */
export type LandWeights = Record<LandId, number>
export interface LandDef {
  id: LandId; name: string
  /** about its middle */ x: number; z: number
  /** metres round the middle that are surely this land and nothing else */ reach: number
  /** the lands it passes into, the valley aside */ next: readonly LandId[]
}
/** The valley, then the six in the order they lie, from the south round by the west. */
export const LANDS: readonly LandDef[] = [
  { id: 'valley', name: 'The Valley', x: 0, z: 0, reach: 236, next: [] },
  { id: 'saltings', name: 'The Saltings', x: 22, z: 584, reach: 130, next: ['drowned', 'amber'] },
  { id: 'drowned', name: 'The Drowned Wood', x: -408, z: 354, reach: 130, next: ['elderwood', 'saltings'] },
  { id: 'elderwood', name: 'Elderwood', x: -562, z: -194, reach: 130, next: ['whitecap', 'drowned'] },
  { id: 'whitecap', name: 'Whitecap', x: 0, z: -584, reach: 130, next: ['heath', 'elderwood'] },
  { id: 'heath', name: 'Harrow Heath', x: 482, z: -289, reach: 130, next: ['amber', 'whitecap'] },
  { id: 'amber', name: 'The Amberlands', x: 498, z: 276, reach: 130, next: ['saltings', 'heath'] },
]
export const land = (id: LandId) => LANDS.find(l => l.id === id)!

const TAU = Math.PI * 2, RAD = Math.PI / 180
/** Borders by compass angle (0 east, 90 south). Past the border, clockwise as seen from above, lies `b`; before it `a`. */
const BORDERS: readonly { at: number; a: LandId; b: LandId; p: number }[] = [
  { at: 52 * RAD, a: 'amber', b: 'saltings', p: 0.4 },
  { at: 117 * RAD, a: 'saltings', b: 'drowned', p: 2.1 },
  { at: 161 * RAD, a: 'drowned', b: 'elderwood', p: 4.4 },
  { at: 237 * RAD, a: 'elderwood', b: 'whitecap', p: 1.3 },
  { at: 298 * RAD, a: 'whitecap', b: 'heath', p: 3.2 },
  { at: 359 * RAD, a: 'heath', b: 'amber', p: 5.5 },
]
const ease = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const blank = (): LandWeights => ({ valley: 0, saltings: 0, drowned: 0, elderwood: 0, whitecap: 0, heath: 0, amber: 0 })
/** How much of each land is here: seven soft weights. Pass `out` in hot loops and nothing is allocated. */
export function landAt(x: number, z: number, out: LandWeights = blank()): LandWeights {
  out.valley = out.saltings = out.drowned = out.elderwood = out.whitecap = out.heath = out.amber = 0
  const r = Math.hypot(x, z)
  if (r <= 236) { out.valley = 1; return out }
  const a = Math.atan2(z, x)
  // the valley ends on the outer side of its rim
  const v = 1 - ease((r - (280 + 5 * Math.sin(a * 3 + 0.8) + 3 * Math.sin(a * 7 + 2)) + 36) / 72)
  let best = 9, q = BORDERS[0]
  for (const b of BORDERS) { let d = a - b.at; d -= TAU * Math.round(d / TAU); if (Math.abs(d) < Math.abs(best)) { best = d; q = b } }
  const past = r * Math.sin(best) + 16 * Math.sin(r / 58 + q.p) + 7 * Math.sin(r / 23 + q.p * 2)
  const t = ease(past / 100 + 0.5)
  out.valley = v; out[q.b] = (1 - v) * t; out[q.a] = (1 - v) * (1 - t)
  return out
}
const tmp = blank()
/** The land there is most of here. */
export function landIdAt(x: number, z: number): LandId {
  landAt(x, z, tmp); let id: LandId = 'valley'
  for (const l of LANDS) if (tmp[l.id] > tmp[id]) id = l.id
  return id
}
