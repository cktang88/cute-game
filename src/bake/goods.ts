/** A baked thing is an item whose id says how it was made: `bk_tart.plum.g`, `bk_pie.apple.blackberry.d`. */
import type { ItemDef } from '../core/types.ts'
import { best, called, filling, plain } from './fillings.ts'
import { recipe, type Recipe } from './recipes.ts'
/** pale, golden, dark */
export type Tone = 'p' | 'g' | 'd'
export interface Good { r: Recipe; fills: string[]; tone: Tone }
export const encode = (r: string, fills: string[], tone: Tone) => 'bk_' + [r, ...[...fills].sort((a, b) => plain(a).localeCompare(plain(b))), tone].join('.')
export function decodeBake(id: string): Good | null {
  if (!id.startsWith('bk_')) return null
  const p = id.slice(3).split('.'), r = recipe(p[0]), tone = p[p.length - 1], fills = p.slice(1, -1)
  if (!r || p.length < 2 || !'pgd'.includes(tone) || tone.length !== 1 || fills.length > (r.fill?.kinds ?? 0) || fills.some(f => !filling(f))) return null
  return { r, fills, tone: tone as Tone }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export function nameOf(g: Good) {
  const fruit = called(g.fills), n = fruit ? `${fruit} ${g.r.name}` : g.r.name, dark = g.tone === 'd' ? 'dark ' : g.tone === 'p' ? 'pale ' : ''
  return cap(g.fills.some(best) ? `finest ${dark}${n.toLowerCase()}` : dark ? dark + n.toLowerCase() : n)
}
const TONE: Record<Tone, string> = { p: 'Taken out early. Soft all the way through.', g: '', d: 'A dark one, for Osric, who likes it so.' }
/** What went in, at its own price, and a little for the work. Dark and pale cost nothing: somebody likes them. */
export function makeDef(id: string, price: (id: string) => ItemDef): ItemDef | null {
  const g = decodeBake(id); if (!g) return null
  const each = g.fills.length ? Math.ceil(g.r.fill!.each / g.fills.length) : 0
  const went = Object.entries(g.r.needs).reduce((n, [k, c]) => n + price(k).value * c, 0) + g.fills.reduce((n, k) => n + price(k).value * each, 0)
  const rarity = Math.max(0, ...g.fills.map(k => price(k).rarity)) as ItemDef['rarity']
  return {
    id, name: nameOf(g), category: 'baked', rarity, tags: ['baked', g.r.group], value: Math.round(went / g.r.makes + g.r.work + rarity * 6),
    desc: [g.r.desc, TONE[g.tone]].filter(Boolean).join(' '), color: g.fills.length ? filling(g.fills[0])!.jam : g.tone === 'd' ? '#7a3c18' : g.tone === 'p' ? '#dcb270' : '#b8702e',
  }
}
