/** What lives in the water: outline, colours, where and when, and how it behaves on the line. */
import type { Fin, Shape, Skin } from './model.ts'
export type Water = 'river' | 'lake' | 'falls'
export interface Kind {
  id: string; name: string; latin: string; /** shown before it has been found */ hint: string; desc: string; value: number; rarity: 0 | 1 | 2 | 3
  /** centimetres: small, usual, very large */ cm: [number, number, number]
  /** how common in each water */ water: Partial<Record<Water, number>>; /** hours when it feeds; others count for little. May run over midnight */ hours: [number, number]
  /** how the float tells you */ bite: 'bob' | 'dip' | 'lift' | 'slide' | 'run'
  /** strength 0..1, how long it keeps on 0..1, how often it runs 0..1 */ fight: [number, number, number]
  shape: Shape; skin: Skin
}
const fin = (a: number, b: number, h: [number, number, number], rake = 0.5, x: Partial<Fin> = {}): Fin => ({ a, b, h, rake, ...x })
const carpish = (x: Partial<Shape>): Shape => ({ deep: 0.29, at: 0.4, up: 0.53, wide: 0.5, root: 0.36, blunt: 1, mouth: [-0.1, 0.045], eye: { t: 0.095, v: 0.36, r: 0.0224, iris: '#d8b04a' }, gill: 0.235, tail: { len: 0.21, high: 0.26, fork: 0.48 }, dorsal: [fin(0.44, 0.6, [0.13, 0.1, 0.055], 0.55)], anal: fin(0.7, 0.82, [0.1, 0.07, 0.035], 0.6), pelvic: fin(0.46, 0.52, [0.1, 0.095, 0.05], 0.4, { down: 58, out: 24 }), pectoral: fin(0.235, 0.275, [0.12, 0.1, 0.045], 0.3, { down: 24, out: 30 }), scales: 34, relief: 1, ...x })
const troutish = (x: Partial<Shape>): Shape => ({ deep: 0.22, at: 0.4, up: 0.51, wide: 0.6, root: 0.42, blunt: 1.02, mouth: [-0.05, 0.1], eye: { t: 0.085, v: 0.36, r: 0.0218, iris: '#c9a24a' }, gill: 0.225, tail: { len: 0.17, high: 0.23, fork: 0.2 }, dorsal: [fin(0.44, 0.58, [0.095, 0.08, 0.045], 0.5)], adipose: 0.79, anal: fin(0.7, 0.79, [0.09, 0.065, 0.03], 0.6), pelvic: fin(0.52, 0.57, [0.085, 0.08, 0.04], 0.4, { down: 60, out: 22 }), pectoral: fin(0.225, 0.265, [0.115, 0.095, 0.045], 0.3, { down: 30, out: 26 }), scales: 0, relief: 0.4, ...x })
const spots = (n: number, m: number, r: number, seed: number) => (u: number, v: number, ns: (x: number, y: number) => number) => { const x = u * n, y = v * m + (Math.floor(x) & 1) * 0.5, i = Math.floor(x), j = Math.floor(y), a = ns(i * 3.7 + seed, j * 5.1), b = ns(i * 9.1, j * 2.3 + seed), d = Math.hypot(x - i - 0.25 - a * 0.5, y - j - 0.25 - b * 0.5); return b > 0.26 ? Math.max(0, Math.min(1, (r * (0.65 + a * 0.6) - d) / 0.07)) : 0 }
const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const big = spots(17, 7, 0.27, 3), red = spots(11, 5, 0.17, 41)

export const KINDS: Kind[] = [
  { id: 'fish-roach', name: 'Roach', latin: 'Rutilus rutilus', hint: 'The river, at almost any hour. Usually the first to come.', desc: 'Silver, with an orange eye, and always in company.', value: 8, rarity: 0, cm: [12, 20, 38], water: { river: 10, lake: 4 }, hours: [5, 21], bite: 'dip', fight: [0.25, 0.25, 0.4],
    shape: carpish({ deep: 0.3 , eye: { t: 0.095, v: 0.36, r: 0.0244, iris: '#e0662c' } }), skin: { back: '#3f5d63', side: '#b9c6c4', belly: '#f1efe4', head: '#a9b7b2', fin: '#8f6a4e', finTip: '#b0573a', lowFin: '#d2542f', edge: 0.34, shine: 0.55, pearl: 0.6, rough: 0.3 } },
  { id: 'fish-perch', name: 'Perch', latin: 'Perca fluviatilis', hint: 'Round posts and piers, by day. Two or three sharp bobs, then under.', desc: 'Striped like a deckchair, and puts its fin up if you stare.', value: 12, rarity: 0, cm: [12, 22, 45], water: { river: 5, lake: 9 }, hours: [6, 20], bite: 'bob', fight: [0.35, 0.3, 0.55],
    shape: { deep: 0.29, at: 0.35, up: 0.56, wide: 0.52, root: 0.3, blunt: 0.94, mouth: [0, 0.085], eye: { t: 0.105, v: 0.33, r: 0.0251, iris: '#d9a63c' }, gill: 0.255, tail: { len: 0.17, high: 0.21, fork: 0.24 }, dorsal: [fin(0.28, 0.54, [0.075, 0.135, 0.045], 0.25, { spiny: 1 }), fin(0.57, 0.72, [0.1, 0.085, 0.035], 0.4)], anal: fin(0.68, 0.78, [0.095, 0.075, 0.035], 0.5), pelvic: fin(0.31, 0.36, [0.115, 0.1, 0.05], 0.4, { down: 58, out: 24 }), pectoral: fin(0.255, 0.295, [0.115, 0.095, 0.05], 0.3, { down: 22, out: 34 }), scales: 46, relief: 0.7 },
    skin: { back: '#38502f', side: '#8f9f4d', belly: '#efe9d2', head: '#6f8443', fin: '#6d7a4e', finTip: '#8a8f5a', lowFin: '#e0492a', edge: 0.3, shine: 0.3, pearl: 0.3, mark: (u, v, n) => { const x = (u - 0.25) * 8.6 + (n(u * 9, v * 5) - 0.5) * 0.35, k = Math.floor(x); if (u < 0.27 || u > 0.94) return null; const w = 0.28 - v * 0.2 - (k & 1) * 0.05, d = Math.abs(x - k - 0.5); return ['#22331f', ss(w + 0.1, w - 0.04, d) * ss(0.78, 0.5, v) * 0.88] } } },
  { id: 'fish-tench', name: 'Tench', latin: 'Tinca tinca', hint: 'The lake, very early. A few small bubbles, and then the float lies down.', desc: 'Olive velvet, and in no hurry. The old books call it the doctor fish. It has never said so itself.', value: 24, rarity: 1, cm: [22, 36, 60], water: { lake: 6, river: 1 }, hours: [4, 9], bite: 'lift', fight: [0.55, 0.65, 0.35],
    shape: carpish({ deep: 0.29, up: 0.52, wide: 0.6, root: 0.52, blunt: 1.12, mouth: [-0.05, 0.05], barbels: [[0.03, 0.026]], eye: { t: 0.1, v: 0.35, r: 0.0165, iris: '#d8431f' }, tail: { len: 0.18, high: 0.25, fork: 0.07 }, dorsal: [fin(0.46, 0.6, [0.1, 0.13, 0.085], 0.35)], anal: fin(0.7, 0.8, [0.085, 0.1, 0.06], 0.4), pelvic: fin(0.44, 0.5, [0.115, 0.13, 0.08], 0.3, { down: 58, out: 24 }), pectoral: fin(0.235, 0.28, [0.115, 0.125, 0.075], 0.3, { down: 26, out: 32 }), scales: 78, relief: 0.35 }),
    skin: { back: '#2f3b1f', side: '#6e7430', belly: '#c9a94e', head: '#5f6a2f', fin: '#39432a', finTip: '#333b26', edge: 0.22, shine: 0.2, pearl: 0.12, rough: 0.26, lip: '#a98a4a' } },
]
export const kindOf = (id: string) => KINDS.find(k => k.id === id)!
void troutish; void big; void red
/** Things that are not fish. */
export interface Find { id: string; weight: number }
