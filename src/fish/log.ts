/** What has been caught. Everybody may read it: the notes page, the shop, the aquarium. */
import type { SaveApi } from '../core/types.ts'
import { KINDS } from './kinds.ts'
export interface Catch { n: number; kept: number; freed: number; /** centimetres */ best: number; /** of the first one */ day: number; hour: number; at: string; x: number; z: number; /** of the largest one */ bestDay: number; bestAt: string }
/** Fish that left the game, and who has taken over their page in the notes. */
export const GONE: Record<string, string> = { 'fish-eel': 'fish-zander', 'fish-conger': 'fish-bass' }
interface Data { fish: Record<string, Catch>; finds: Record<string, number>; /** Marlow's old rod is in the bag */ rod: boolean; casts: number; /** with the net: how many in all, and in one lift */ glass?: number; most?: number }
const blank = (): Data => ({ fish: {}, finds: {}, rod: false, casts: 0 }), subs = new Set<() => void>()
let data = blank(); const tell = () => subs.forEach(f => { try { f() } catch (e) { console.error('[fish log]', e) } })
/** All kinds, in the order of the page. cm: small, usual and very large. */
export const FISH = KINDS.map(k => ({ id: k.id, name: k.name, latin: k.latin, hint: k.hint, desc: k.desc, rarity: k.rarity, cm: { min: k.cm[0], usual: k.cm[1], max: k.cm[2] } }))
export const fishLog = {
  of: (id: string): Catch | undefined => data.fish[id],
  /** different kinds so far */ get kinds() { return Object.keys(data.fish).length }, get total() { return Object.values(data.fish).reduce((a, c) => a + c.n, 0) },
  finds: () => data.finds, get casts() { return data.casts }, cast() { data.casts++ },
  get rod() { return data.rod }, set rod(v: boolean) { data.rod = v; tell() },
  /** Written down the moment it is in the paws. Says whether it is the first of its kind, or the largest. */
  add(id: string, cm: number, w: { day: number; hour: number; at: string; x: number; z: number }) {
    const c = data.fish[id], first = !c, best = !c || cm > c.best; if (!c) data.fish[id] = { n: 1, kept: 0, freed: 0, best: cm, ...w, bestDay: w.day, bestAt: w.at }; else { c.n++; if (best) { c.best = cm; c.bestDay = w.day; c.bestAt = w.at } } tell(); return { first, best: best && !first }
  },
  choose(id: string, keep: boolean) { const c = data.fish[id]; if (c) { keep ? c.kept++ : c.freed++; tell() } },
  find(id: string) { data.finds[id] = (data.finds[id] ?? 0) + 1; tell() },
  /** One lift of the net. True when it was the largest so far. */ net(n: number) { data.glass = (data.glass ?? 0) + n; const best = n > (data.most ?? 0); if (best) data.most = n; tell(); return best }, get glass() { return data.glass ?? 0 }, get most() { return data.most ?? 0 },
  watch(f: () => void) { subs.add(f); f(); return () => { subs.delete(f) } },
  /** developer mode */ reset() { data = blank(); tell() },
  setup(s: SaveApi) { s.slice<Data>('fish', { save: () => data, load: d => { data = { ...blank(), ...d }; for (const o in GONE) { const f = { ...data.fish }, was = f[o], to = GONE[o]; if (was) { delete f[o]; f[to] ??= was; data.fish = f } } tell() } }) },
}
