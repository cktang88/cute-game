/** The wide country, as heard. Where one land passes into the next, so do its air, its animals and its music, by the weights the ground is made with. */
export type Land = 'valley' | 'saltings' | 'elderwood' | 'drowned' | 'heath' | 'amber' | 'whitecap'
/** They add up to one. */ export type Lands = Record<Land, number>
export const HOME: Lands = { valley: 1, saltings: 0, elderwood: 0, drowned: 0, heath: 0, amber: 0, whitecap: 0 }
export const LANDS = Object.keys(HOME) as Land[]
/** How much of what the valley has is also there: its songbirds, its crickets, its wind. */
const SONG: Lands = { valley: 1, saltings: 0.1, elderwood: 0.75, drowned: 0.4, heath: 0.25, amber: 0.2, whitecap: 0 }
const CRICKETS: Lands = { valley: 1, saltings: 0.35, elderwood: 0.5, drowned: 0.8, heath: 0.6, amber: 1.4, whitecap: 0 }
const WIND: Lands = { valley: 1, saltings: 1.2, elderwood: 0.6, drowned: 0.45, heath: 1, amber: 0.7, whitecap: 0.9 }
const sum = (w: Lands, a: Lands) => { let s = 0; for (const k of LANDS) s += w[k] * a[k]; return s }
export const share = { song: (w: Lands) => sum(w, SONG), crickets: (w: Lands) => sum(w, CRICKETS), wind: (w: Lands) => sum(w, WIND) }
type Ask = (x: number, z: number) => Readonly<Partial<Lands>>
let ask: Ask | null = null, sea: ((x: number, z: number) => number) | null = null; const now: Lands = { ...HOME }
/** world: useLands(landAt, seaDistAt). Until somebody calls it, everywhere is the valley. Metres to the edge of the sea, if it is known; else the whole land hears it a little. */
export function useLands(f: Ask | null, seaDist?: (x: number, z: number) => number) { ask = f; sea = seaDist ?? null }
/** Read it at once: always the same object. */
export function landsAt(x: number, z: number): Lands { const w = ask?.(x, z); if (!w) return HOME; let s = 0; for (const k of LANDS) s += now[k] = Math.max(0, w[k] ?? 0); if (s < 0.01) return HOME; for (const k of LANDS) now[k] /= s; return now }
/** 0..1: how near the waves are. */
export function surfAt(x: number, z: number, w: Lands) { if (!sea) return w.saltings * 0.55; const k = Math.max(0, 1 - Math.max(0, sea(x, z)) / 150); return k * k }
/** The land you are in, once it is more than half of what is round you. */
export function landOf(w: Lands): Land { for (const k of LANDS) if (w[k] > 0.55) return k; return 'valley' }
