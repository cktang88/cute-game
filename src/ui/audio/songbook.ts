/**
 * The songbook: what has been heard, what is loved, what is never to come back. Kept beside the settings, not in a save: ears do not start again with a new game.
 *   songs.found            pieces heard so far, newest last            songs.all    every piece there is
 *   songs.now              the piece sounding, or null                 songs.play(id) / songs.next()
 *   songs.heart(id) / songs.cross(id)     on and off; a loved piece comes more often, a crossed one never by itself
 *   songs.watch(f)         runs now and after every change; returns the way to stop
 */
import { store } from '../../core/store.ts'
import { PIECES, SCENES, type PieceId, type Scene } from './library.ts'
export interface Song { id: PieceId; title: string; by: string; page: string; licence: string; loved: boolean; crossed: boolean; found: boolean; /** where it is heard: 'Village by day' */ where: string[] }
const KEY = 'mosswick-songs', all = Object.keys(PIECES).filter(id => id !== 'mend') as PieceId[], subs = new Set<() => void>()
interface Kept { h: string[]; x: string[]; /** when each was last heard, in minutes since 1970 */ t: Record<string, number> }
let k: Kept = { h: [], x: [], t: {} }; try { k = { ...k, ...JSON.parse(store.get(KEY) ?? '{}') } } catch { /* a spoiled note is an empty note */ }
const keep = () => { store.set(KEY, JSON.stringify(k)); tell() }, tell = () => subs.forEach(f => f()), minutes = () => Date.now() / 60000
const flip = (l: string[], id: string) => { const i = l.indexOf(id); if (i < 0) l.push(id); else l.splice(i, 1); return i < 0 }
/** Filled in once the first click has started the sound. */
export const player: { play(id: PieceId | null): void; next(): void; now(): PieceId | null } = { play() {}, next() {}, now: () => null }
export const taste = {
  loved: (id: string) => k.h.includes(id), crossed: (id: string) => k.x.includes(id),
  /** Minutes since it was last heard; a very long time if never. */ since: (id: string) => minutes() - (k.t[id] ?? -1e9),
  heard(id: string) { k.t[id] = Math.round(minutes()); keep() },
  changed: tell,
}
export const songs = {
  get all(): Song[] { return all.map(id => ({ id, ...PIECES[id], loved: taste.loved(id), crossed: taste.crossed(id), found: id in k.t, where: (Object.keys(SCENES) as Scene[]).filter(s => SCENES[s].play.includes(id)).map(s => SCENES[s].name) })) },
  get found(): Song[] { return songs.all.filter(s => s.found).sort((a, b) => k.t[a.id] - k.t[b.id]) },
  get now(): Song | null { const id = player.now(); return songs.all.find(s => s.id === id) ?? null },
  play: (id: PieceId) => player.play(id), next: () => player.next(),
  heart(id: PieceId) { if (flip(k.h, id)) k.x = k.x.filter(q => q !== id); keep() },
  cross(id: PieceId) { if (flip(k.x, id)) { k.h = k.h.filter(q => q !== id); if (player.now() === id) player.next() } keep() },
  watch(f: () => void) { subs.add(f); f(); return () => { subs.delete(f) } },
}
