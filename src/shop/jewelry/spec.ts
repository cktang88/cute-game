/** A piece of jewelry is fully described by its item id: jw_<form>_<metal>_<gem.gem.gem>_<detail>_<quality>. */
export const FORMS = ['ring', 'pendant', 'earrings', 'brooch', 'circlet', 'bracelet'] as const
export const METALS = ['grass', 'silver', 'gold'] as const
export const DETAILS = ['plain', 'leaf', 'wave', 'filigree'] as const
export const GEMS = ['quartz', 'amber', 'amethyst', 'aquamarine', 'emerald', 'moonstone', 'sunopal'] as const
export const QUALITY = ['Honest', 'Fine', 'Exquisite'] as const
export type Form = typeof FORMS[number]; export type Metal = typeof METALS[number]; export type Detail = typeof DETAILS[number]; export type Gem = typeof GEMS[number]
export interface Piece { form: Form; metal: Metal; stones: Gem[]; detail: Detail; quality: 0 | 1 | 2 }

export const FORM_INFO: Record<Form, { label: string; note: string; base: number }> = {
  ring: { label: 'Ring', note: 'A small circle with ideas above its station.', base: 12 },
  pendant: { label: 'Pendant', note: 'Hangs where people look when they are avoiding your eye.', base: 16 },
  earrings: { label: 'Earrings', note: 'Two of them. That is the whole difficulty.', base: 18 },
  brooch: { label: 'Brooch', note: 'For coats, and for having the last word.', base: 20 },
  circlet: { label: 'Circlet', note: 'Not a crown. Nobody will believe you.', base: 34 },
  bracelet: { label: 'Bracelet', note: 'Taps on the table when you are losing at cards.', base: 18 },
}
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
}
export const GEM_INFO: Record<Gem, { label: string; value: number; color: string; hue: Hue }> = {
  quartz: { label: 'rose quartz', value: 18, color: '#f0a9bd', hue: 'pink' }, amber: { label: 'amber', value: 24, color: '#e99a2c', hue: 'orange' },
  amethyst: { label: 'amethyst', value: 32, color: '#9a63d6', hue: 'purple' }, aquamarine: { label: 'aquamarine', value: 40, color: '#79d0dc', hue: 'blue' },
  emerald: { label: 'emerald', value: 64, color: '#2fa56e', hue: 'green' }, moonstone: { label: 'moonstone', value: 80, color: '#dfe8f7', hue: 'white' },
  sunopal: { label: 'sun opal', value: 130, color: '#ffb27a', hue: 'orange' },
}
export type Hue = 'pink' | 'orange' | 'purple' | 'blue' | 'green' | 'white' | 'red' | 'yellow' | 'brown'

export const encode = (p: Piece) => `jw_${p.form}_${p.metal}_${p.stones.join('.')}_${p.detail}_${p.quality}`
export function decode(id: string): Piece | null {
  const [k, form, metal, st, detail, q] = id.split('_'), stones = (st ?? '').split('.')
  if (k !== 'jw' || !FORMS.includes(form as Form) || !METALS.includes(metal as Metal) || !DETAILS.includes(detail as Detail) || !/^[012]$/.test(q ?? '')) return null
  if (stones.length < 1 || stones.length > 3 || stones.some(s => !GEMS.includes(s as Gem))) return null
  return { form: form as Form, metal: metal as Metal, stones: stones as Gem[], detail: detail as Detail, quality: +q as 0 | 1 | 2 }
}
export const QUALITY_MUL = [1, 1.35, 1.85]
export function valueOf(p: Piece) {
  const s = p.stones.reduce((a, g) => a + GEM_INFO[g].value, 0) * 1.35
  return Math.round((FORM_INFO[p.form].base + METAL_INFO[p.metal].value + s) * DETAIL_INFO[p.detail].mul * QUALITY_MUL[p.quality])
}
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0 }
