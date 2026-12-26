/** Who likes what out of the oven, about -0.3 to 0.9, and why: the bread, the crust, and what is inside. */
import { best, filling, plain, type Taste } from './fillings.ts'
import { decodeBake, type Tone } from './goods.ts'
interface Likes { bread: number; bake: number; tone?: Partial<Record<Tone, number>>; taste?: Partial<Record<Taste, number>>; /** a recipe or a fruit they would cross the green for */ most?: string[] }
const LIKES: Record<string, Likes> = {
  tilly: { bread: 0.45, bake: 0.1, tone: { p: -0.1 }, taste: { nutty: 0.2 }, most: ['country', 'knot'] },
  osric: { bread: 0.2, bake: 0.15, tone: { d: 0.5, p: -0.3 }, taste: { dark: 0.2 }, most: ['walnut'] },
  bettony: { bread: 0.1, bake: 0.3, taste: { sweet: 0.15, dark: 0.1 }, most: ['scone', 'pie', 'plum'] },
  nettle: { bread: 0.15, bake: 0.1, taste: { sharp: 0.3 }, most: ['gooseberry', 'sloe'] },
  fennimore: { bread: -0.1, bake: 0.35, taste: { flowery: 0.2 }, most: ['fig', 'quince'] },
  dorrit: { bread: 0.3, bake: 0.2, tone: { p: 0.15 }, taste: { sweet: 0.1 }, most: ['raspberry', 'cong'] },
  marlow: { bread: 0.35, bake: 0.05, tone: { d: 0.15 }, taste: { sharp: 0.1 }, most: ['country', 'gooseberry'] },
  barnaby: { bread: 0.05, bake: 0.3, tone: { p: 0.15, d: -0.2 }, taste: { flowery: 0.25 }, most: ['lotus', 'shengjian', 'sponge', 'elderberry', 'cherry'] },
  isolde: { bread: -0.05, bake: 0.25, tone: { d: -0.2 }, taste: { flowery: 0.3, dark: 0.1 }, most: ['crown', 'mooncake', 'apricot', 'fig'] },
  sable: { bread: 0.2, bake: 0.1, tone: { p: -0.2 }, taste: { sharp: 0.25, sweet: -0.1 }, most: ['redcurrant', 'damson'] },
  wick: { bread: 0.2, bake: 0.25, tone: { g: 0.1 }, taste: { nutty: 0.3 }, most: ['turnover', 'hazelnut', 'apple'] },
}
export function bakeScore(who: string, id: string): number {
  const g = decodeBake(id), l = LIKES[who]; if (!g || !l) return 0; let n = g.r.group === 'bread' ? l.bread : l.bake; n += l.tone?.[g.tone] ?? 0
  if (g.salt) n += who === 'marlow' ? 0.3 : who === 'sable' || who === 'osric' ? 0.1 : 0.03
  for (const f of g.fills) n += ((l.taste?.[filling(f)!.taste] ?? 0) + (l.most?.includes(plain(f)) ? 0.3 : 0) + (best(f) ? 0.1 : 0)) / g.fills.length
  return Math.max(-0.3, Math.min(0.9, n + (l.most?.includes(g.r.id) ? 0.25 : 0)))
}
