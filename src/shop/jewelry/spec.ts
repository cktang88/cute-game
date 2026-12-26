import { WIDE } from '../../world/lands.ts'
import { DESIGNS, SIZE_INFO, designOf } from './designs.ts'
/** A piece of jewelry is fully described by its item id: jw_<form>_<metal>_<gem.gem.gem>_<detail>_<quality>[_<cut.cut.cut>_<setting>_<finish>].
 *  A piece in one of the named designs ends in _d-<design>_<size>.
 *  A circlet with white lavender in it ends in _sprig. The three before that are the player's own design. Ids without them are older pieces: each stone takes its usual cut. */
export const FORMS = ['ring', 'pendant', 'earrings', 'brooch', 'circlet', 'bracelet', 'hairpin', 'lock', 'cuff', 'clasp', 'belt', 'anklet', 'tail'] as const
/** Where on a body a piece goes. One piece to a place: a cuff goes over the ear an earring hangs from, and a pin needs the hair a circlet lies on. */
export const PLACES = ['ears', 'head', 'neck', 'chest', 'waist', 'wrist', 'paw', 'ankle', 'tail'] as const
export type Place = typeof PLACES[number]
export const PLACE_OF: Record<typeof FORMS[number], Place> = { earrings: 'ears', circlet: 'head', hairpin: 'head', pendant: 'neck', lock: 'neck', clasp: 'neck', brooch: 'chest', belt: 'waist', bracelet: 'wrist', cuff: 'ears', ring: 'paw', anklet: 'ankle', tail: 'tail' }
export const METALS = ['grass', 'silver', 'gold'] as const
export const DETAILS = ['plain', 'leaf', 'wave', 'filigree', 'bamboo', 'cloud', 'ginkgo', 'knot', 'crystal', 'moons'] as const
/** The valley's own stones. */
export const VALLEY_GEMS = ['quartz', 'amber', 'amethyst', 'aquamarine', 'emerald', 'moonstone', 'sunopal', 'jade'] as const
/** Stones of the outer lands. The bench names them only once one is in the bag, so that nothing points at a land before its pass is open. */
export const FAR_GEMS = ['pearl', 'seaglass', 'carnelian', 'malachite'] as const
const EVERY_GEM = [...VALLEY_GEMS, ...FAR_GEMS] as const
/** What can be picked up in this game. A piece in a save may hold any of them, all the same. */
export const GEMS: readonly Gem[] = WIDE ? EVERY_GEM : VALLEY_GEMS
/** Never cut with corners. */
export const SMOOTH = new Set<string>(['pearl', 'seaglass', 'malachite'])
export const CUTS = ['round', 'oval', 'cushion', 'step', 'pear', 'marquise', 'dome', 'bead', 'peace', 'gourd'] as const
export const SETTINGS = ['claw', 'rim', 'pearls', 'lotus', 'ruyi', 'moongate', 'unseen'] as const
export const FINISHES = ['bright', 'old', 'kingfisher'] as const
export const QUALITY = ['Honest', 'Fine', 'Exquisite'] as const
export type Form = typeof FORMS[number]; export type Metal = typeof METALS[number]; export type Detail = typeof DETAILS[number]; export type Gem = typeof EVERY_GEM[number]
export type Cut = typeof CUTS[number]; export type Setting = typeof SETTINGS[number]; export type Finish = typeof FINISHES[number]
export const SIZES = ['s', 'm', 'l', 'xl'] as const
/** Ways of making a chain. Every one of them really links. */
export const CHAINS = ['cable', 'curb', 'figaro', 'box', 'loop', 'bar', 'rope', 'snake'] as const
export type Chain = typeof CHAINS[number]
export type Size = typeof SIZES[number]
export interface Piece { /** which build of its form; none is the first one ever made, and older pieces */ design?: string; size?: Size; /** what a necklace hangs on; none is cable */ chain?: Chain; form: Form; metal: Metal; stones: Gem[]; detail: Detail; quality: 0 | 1 | 2; cuts?: Cut[]; setting?: Setting; finish?: Finish; /** white lavender woven round a circlet */ sprig?: boolean }
/** How each stone is cut when nobody says otherwise. */
export const USUAL: Record<Gem, Cut> = { quartz: 'round', amber: 'dome', amethyst: 'oval', aquamarine: 'step', emerald: 'step', moonstone: 'dome', sunopal: 'dome', jade: 'dome', pearl: 'bead', seaglass: 'dome', carnelian: 'dome', malachite: 'dome' }
/** designs that are one shape of stone and no other */
export const ONE_CUT: Record<string, Cut> = { 'pendant.pingan': 'peace' }
export const cutOf = (p: Piece, i: number): Cut => ONE_CUT[`${p.form}.${p.design}`] ?? p.cuts?.[i] ?? USUAL[p.stones[i]]

export const FORM_INFO: Record<Form, { label: string; note: string; base: number }> = {
  ring: { label: 'Ring', note: 'A small circle with ideas above its station.', base: 12 },
  pendant: { label: 'Necklace', note: 'Hangs where people look when they are avoiding your eye.', base: 16 },
  earrings: { label: 'Earrings', note: 'Two of them. That is the whole difficulty.', base: 18 },
  brooch: { label: 'Brooch', note: 'For coats, and for having the last word.', base: 20 },
  circlet: { label: 'Circlet', note: 'Not a crown. Nobody will believe you.', base: 34 },
  bracelet: { label: 'Bracelet', note: 'Taps on the table when you are losing at cards.', base: 18 },
  hairpin: { label: 'Hairpin', note: 'One long pin, and something that trembles when you change your mind.', base: 24 },
  lock: { label: 'Longevity lock', note: 'To lock a long life in. There is no key. That is the idea.', base: 30 },
  cuff: { label: 'Ear cuff', note: 'Holds on by itself. Nobody has to be brave.', base: 14 },
  clasp: { label: 'Cloak clasp', note: 'Two halves that would rather be together, in wind especially.', base: 24 },
  belt: { label: 'Belt piece', note: 'For the middle of you, which does all the work.', base: 26 },
  anklet: { label: 'Anklet', note: 'People hear it before they see you. Plan around that.', base: 18 },
  tail: { label: 'Tail ring', note: 'Says what you think a moment before you do.', base: 16 },
}
/** forms that never had an older build: every piece of theirs has a design */
export const NEWER = new Set<string>(['cuff', 'clasp', 'belt', 'anklet', 'tail'])
/** `item` is what it costs from the bag. Grass is free; it only asks for the driftwood. */
export const METAL_INFO: Record<Metal, { label: string; note: string; item: string; value: number; color: string }> = {
  grass: { label: 'Grass and driftwood', note: 'For the poor and the stylish, who are often related.', item: 'driftwood', value: 8, color: '#a9b368' },
  silver: { label: 'Silver', note: 'Cool, and knows it.', item: 'silver', value: 30, color: '#d5dbe2' },
  gold: { label: 'Gold', note: 'Never once been subtle.', item: 'gold', value: 64, color: '#ecc04f' },
}
export const DETAIL_INFO: Record<Detail, { label: string; note: string; mul: number }> = {
  plain: { label: 'Plain', note: 'Nothing to hide behind.', mul: 1 },
  leaf: { label: 'Leaf', note: 'Two small leaves, mid-gossip.', mul: 1.1 },
  wave: { label: 'Wave', note: 'A line that could not sit still.', mul: 1.12 },
  filigree: { label: 'Filigree', note: 'Hours of your life, in wire.', mul: 1.25 },
  bamboo: { label: 'Bamboo', note: 'Bends. Has never once broken in front of anybody.', mul: 1.12 },
  cloud: { label: 'Auspicious cloud', note: 'Good news, on its way, in no hurry.', mul: 1.14 },
  ginkgo: { label: 'Ginkgo', note: 'Older than flowers. Does not bring it up.', mul: 1.16 },
  knot: { label: 'Knot and tassel', note: 'Silk cord, no beginning, no end, one tassel.', mul: 1.15 },
  crystal: { label: 'Crystal points', note: 'It grew this way in the dark, with nobody watching.', mul: 1.2 },
  moons: { label: 'Moon phases', note: 'A whole month, in the time it takes to look down.', mul: 1.2 },
}
export const GEM_INFO: Record<Gem, { label: string; value: number; color: string; hue: Hue }> = {
  quartz: { label: 'rose quartz', value: 18, color: '#f0a9bd', hue: 'pink' }, amber: { label: 'amber', value: 24, color: '#e99a2c', hue: 'orange' },
  amethyst: { label: 'amethyst', value: 32, color: '#9a63d6', hue: 'purple' }, aquamarine: { label: 'aquamarine', value: 40, color: '#79d0dc', hue: 'blue' },
  emerald: { label: 'emerald', value: 64, color: '#2fa56e', hue: 'green' }, moonstone: { label: 'moonstone', value: 80, color: '#dfe8f7', hue: 'white' },
  sunopal: { label: 'sun opal', value: 130, color: '#ffb27a', hue: 'orange' }, jade: { label: 'jade', value: 72, color: '#8fc3a0', hue: 'green' },
  pearl: { label: 'pearl', value: 92, color: '#f2e8e4', hue: 'white' }, seaglass: { label: 'sea glass', value: 26, color: '#7fc7b2', hue: 'green' }, carnelian: { label: 'carnelian', value: 58, color: '#cf4a2c', hue: 'orange' },
  malachite: { label: 'malachite', value: 56, color: '#1f9a6a', hue: 'green' },
}
export const CUT_INFO: Record<Cut, { label: string; note: string; word: string }> = {
  round: { label: 'Round', note: 'All the light, all at once.', word: 'round-cut' }, oval: { label: 'Oval', note: 'A round one that has relaxed.', word: 'oval' },
  cushion: { label: 'Cushion', note: 'Square, but you could sleep on it.', word: 'cushion-cut' }, step: { label: 'Step', note: 'Long, clean and slightly judgemental.', word: 'step-cut' },
  pear: { label: 'Pear', note: 'A drop that thought better of it.', word: 'pear-cut' }, marquise: { label: 'Willow leaf', note: 'Two points and a long story between them.', word: 'willow-leaf' },
  dome: { label: 'Cabochon', note: 'Polished, not cut. It glows instead of arguing.', word: 'cabochon' }, bead: { label: 'Bead', note: 'Round from every side. Nothing to hide.', word: 'bead of' },
  peace: { label: 'Peace ring', note: 'Ping an kou: a smooth ring for safe journeys. The hole is the important part.', word: 'peace ring of' }, gourd: { label: 'Gourd', note: 'Hulu: good fortune, and it cannot roll off the table.', word: 'gourd of' },
}
export const SETTING_INFO: Record<Setting, { label: string; note: string; add: number; phrase: string }> = {
  claw: { label: 'Claws', note: 'Holds on, politely.', add: 0, phrase: 'held in claws' }, rim: { label: 'Rim', note: 'A collar of metal, turned up against the weather.', add: 4, phrase: 'in a plain rim' },
  pearls: { label: 'Seed pearls', note: 'A small crowd, all looking inward.', add: 20, phrase: 'among seed pearls' }, lotus: { label: 'Lotus seat', note: 'The stone sits in an open flower, as the calm do.', add: 16, phrase: 'on a lotus seat' },
  ruyi: { label: 'Ruyi clouds', note: 'Four cloud heads. Ruyi means as you wish.', add: 14, phrase: 'between ruyi clouds' }, moongate: { label: 'Moon gate', note: 'A round door in a garden wall, with somebody standing in it.', add: 12, phrase: 'in a moon gate' },
  unseen: { label: 'Unseen', note: 'Four hairs of wire. People will ask what is holding it.', add: 10, phrase: 'held by almost nothing' },
}
export const FINISH_INFO: Record<Finish, { label: string; note: string; mul: number }> = {
  bright: { label: 'Bright', note: 'Polished until it answers back.', mul: 1 }, old: { label: 'Old gold', note: 'Gu fa: a soft hammered skin, the way it was done before mirrors.', mul: 1.06 },
  kingfisher: { label: 'Kingfisher enamel', note: 'Petals, leaves and clouds in glassy blue. No birds were asked.', mul: 1.14 },
}
export type Hue = 'pink' | 'orange' | 'purple' | 'blue' | 'green' | 'white' | 'red' | 'yellow' | 'brown'

/** a form that never had an older build gets its first design when nobody names one */
const whole = (p: Piece): Piece => { const d = DESIGNS[p.form][0]; return { ...p, design: d.id, stones: Array.from({ length: Math.max(d.stones[0], p.stones.length) }, (_, i) => p.stones[i % p.stones.length]), ...(p.cuts ? { cuts: Array.from({ length: Math.max(d.stones[0], p.stones.length) }, (_, i) => p.cuts![i % p.cuts!.length]) } : {}) } }
const plainId = (p: Piece): string => `jw_${p.form}_${p.metal}_${p.stones.join('.')}_${p.detail}_${p.quality}` + (p.cuts || p.setting || p.finish || p.sprig ? `_${p.stones.map((_, i) => cutOf(p, i)).join('.')}_${p.setting ?? 'claw'}_${p.finish ?? 'bright'}${p.sprig ? '_sprig' : ''}` : '')
export const encode = (p: Piece): string => !p.design && NEWER.has(p.form) ? encode(whole(p)) : p.design ? plainId({ ...p, design: undefined, cuts: p.cuts ?? p.stones.map((_, i) => cutOf(p, i)) }) + `_d-${p.design}_${p.size ?? 'm'}${p.chain && p.chain !== 'cable' ? `_${p.chain}` : ''}` : plainId(p)
const has = <T extends string>(l: readonly T[], x: string | undefined): x is T => l.includes(x as T)
export const CHAIN_INFO: Record<Chain, { label: string; note: string }> = {
  cable: { label: 'Cable', note: 'Link through link. It has always worked.' }, curb: { label: 'Curb', note: 'Every link turned, so it lies down when told.' }, figaro: { label: 'Figaro', note: 'Three short and one long, like a good joke.' }, box: { label: 'Box', note: 'Small square links, from Venice, where everything else is wet.' },
  loop: { label: 'Loop in loop', note: 'Pinched links, close together. Slow to make, quick to admire.' }, bar: { label: 'Bar', note: 'A stiff bit, a soft bit, a stiff bit.' }, rope: { label: 'Rope', note: 'Two wires that could not agree to part.' }, snake: { label: 'Snake', note: 'Smooth and cool. Does nothing sudden.' },
}
/** forms that have a chain to choose */
export const CHAINED = new Set<string>(['pendant', 'bracelet', 'lock', 'anklet'])
/** designs with no chain in them, or only one that suits */
export const UNCHAINED = new Set<string>(['pendant.torc', 'pendant.pingan', ...['bangle', 'beads', 'cuff', 'line', 'panel', 'spring', 'ends', 'hinged'].map(d => 'bracelet.' + d), 'anklet.beads', 'anklet.knobs'])
export const chained = (f: string, d?: string) => !!d && CHAINED.has(f) && !UNCHAINED.has(`${f}.${d}`)
export function decode(id: string): Piece | null {
  const own = /^(.*)_d-([a-z]+)_(s|m|l|xl)(?:_([a-z]+))?$/.exec(id); if (own) { if (own[4] && (!has(CHAINS, own[4]) || own[4] === 'cable' || !chained(own[1].split('_')[1], own[2]))) return null; const f = id.split('_')[1] as Form, d = designOf(f, own[2]), p = d && read(own[1], d.stones[1]); return p && p.cuts && p.stones.length >= d.stones[0] ? { ...p, design: d.id, size: own[3] as Size, ...(own[4] ? { chain: own[4] as Chain } : {}) } : null }
  const old = read(id, 3); return old && NEWER.has(old.form) ? null : old
}
function read(id: string, most: number): Piece | null {
  const [k, form, metal, st, detail, q, ct, setting, finish, sprig] = id.split('_'), stones = (st ?? '').split('.')
  if (k !== 'jw' || !has(FORMS, form) || !has(METALS, metal) || !has(DETAILS, detail) || !/^[012]$/.test(q ?? '')) return null
  if (stones.length < 1 || stones.length > most || !stones.every(s => has(EVERY_GEM, s))) return null
  const p: Piece = { form, metal, stones: stones as Gem[], detail, quality: +q as 0 | 1 | 2 }; if (ct === undefined) return p
  const cuts = ct.split('.'); if (cuts.length !== stones.length || !cuts.every(c => has(CUTS, c)) || !has(SETTINGS, setting) || !has(FINISHES, finish) || sprig !== undefined && (sprig !== 'sprig' || form !== 'circlet')) return null
  return { ...p, cuts: cuts as Cut[], setting, finish, ...(sprig ? { sprig: true } : {}) }
}
export const QUALITY_MUL = [1, 1.2, 1.5]
export function valueOf(p: Piece) {
  const s = p.stones.reduce((a, g) => a + GEM_INFO[g].value, 0) * 1.15
  const d = designOf(p.form, p.design), k = d ? SIZE_INFO[p.size ?? 'm'].mul : 1
  return Math.round((FORM_INFO[p.form].base + (d?.add ?? 0) * k + METAL_INFO[p.metal].value * (d ? SIZE_INFO[p.size ?? 'm'].metal : 1) + s + SETTING_INFO[p.setting ?? 'claw'].add + (p.sprig ? 14 : 0)) * DETAIL_INFO[p.detail].mul * FINISH_INFO[p.finish ?? 'bright'].mul * QUALITY_MUL[p.quality])
}
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0 }
/** The i-th piece of an even tour through everything that can be made. For the connection test and the sheets. */
export function sample(i: number, of: <T>(a: readonly T[]) => T, form?: Form, design?: string): Piece {
  const all = (form ? [form] : FORMS).flatMap(f => [...(NEWER.has(f) ? [] : [undefined]), ...DESIGNS[f]].map(d => [f, d] as const)).filter(q => !design || q[1]?.id === design), [f, D] = all[i % all.length], lo = D?.stones[0] ?? 1, hi = D?.stones[1] ?? 3, n = lo + Math.floor(i / all.length) % (hi - lo + 1), stones = Array.from({ length: n }, () => of(GEMS)), metal = of(METALS)
  return { form: f, metal, stones, detail: of(DETAILS), quality: 1, cuts: stones.map(() => of(CUTS)), setting: of(SETTINGS), finish: metal === 'grass' ? 'bright' : of(FINISHES), ...(f === 'circlet' && Math.floor(i / all.length) % 3 === 0 ? { sprig: true } : {}), ...(D ? { design: D.id, size: of(SIZES), ...(chained(f, D.id) ? { chain: of(CHAINS) } : {}) } : {}) }
}
