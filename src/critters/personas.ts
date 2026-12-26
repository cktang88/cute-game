import type { CritterLook } from '../core/types.ts'

/** How somebody holds their face when nothing is happening: what makes a villager themselves and not simply their species. Taken from the portraits in src/ui/faces.ts. */
export interface Persona {
  /** size of the eyes against the species' own */ eye: number
  /** upper lid at rest, 0 open .. 1 shut */ lid: number; /** lower lid */ low: number
  /** 0 a round lid .. 1 one that runs straight across */ flat: number
  /** the outer corner of the lid sinks */ tilt?: number; /** upright pupil */ slit?: number; /** how light the iris is */ glow?: number; pupil?: number; lashes?: number
  /** resting brows: raise, inner end up, strength */ brow: [number, number, number]; /** how much higher one sits than the other */ cock?: number; /** thickness */ thick?: number
  /** added to the mouth's curve; one corner up; width */ curve?: number; smirk?: number; wide?: number; /** how far the mouth opens in a greeting, 1 as everybody */ grin?: number
  /** head: + down, - up; lean to a side */ pitch?: number; roll?: number; /** ears outward */ ear?: number
  /** seconds a blink takes; seconds between glances */ blink?: number; glance?: number
  hat?: string; band?: string
}
const WHO: Record<string, Persona> = {
  // runs everything, kindly: open eyes, level lids, chin up
  'badger#7c7d80': { eye: 1.13, lid: 0.1, low: 0.12, flat: 0.35, grin: 0.5, glow: 1.5, pupil: 0.43, brow: [0.35, 0.16, 0.75], curve: 0.35, pitch: -0.05, roll: 0.03 },
  // reads over the top of the glasses: heavy brows, half a lid, head down
  'owl#8a5f3c': { eye: 1.02, lid: 0.2, low: 0.06, flat: 0, glow: 1.3, pupil: 0.56, brow: [0.5, 0.25, 0.75], pitch: 0.1, glance: 2 },
  // small bright eyes pushed up by the cheeks
  'hedgehog#9a6238': { eye: 1.01, lid: 0.04, low: 0.12, flat: 0, brow: [0.55, 0.24, 0.8], grin: 0, curve: 0.8, roll: 0.09, hat: '#e2ab42', band: '#b03058' },
  // never still: wide eyes, one brow already up, ears forward
  'squirrel#a8502a': { eye: 0.96, glow: 2, pupil: 0.52, lid: 0, low: 0.06, flat: 0, brow: [0.8, 0.14, 0.8], cock: 0.28, grin: 1.4, curve: 0.5, pitch: -0.05, ear: -0.16, glance: 0.45, hat: '#7d5836' },
  // has a price in mind: long flat lids, one brow, one corner of the mouth
  'fox#d2691e': { eye: 1.02, lid: 0.08, low: 0.12, flat: 0.2, slit: 0, glow: 1.35, pupil: 0.54, brow: [0.4, 0.04, 0.85], cock: 0.2, grin: 0, curve: 0.5, smirk: 0.3, pitch: -0.05, roll: -0.08, glance: 1.6, hat: '#6d4f9a', band: '#28202e' },
  // on the way somewhere, eager to please
  'bunny#b9966e': { eye: 1.03, lid: 0.02, low: 0.14, flat: 0, brow: [0.65, 0.34, 0.8], curve: 0.6, pitch: -0.03, roll: 0.07, ear: -0.06, glance: 0.7, hat: '#2f7688' },
  // little steady eyes under big brows
  'otter#6e4a34': { eye: 0.99, lid: 0.16, low: 0.1, flat: 0.1, brow: [0.2, 0.1, 0.95], thick: 1.5, grin: 1.3, curve: 0.5, wide: 1.14, pitch: 0.02, glance: 2.2, blink: 0.24, hat: '#2c3c70', band: '#b03058' },
  // very comfortable here, thank you
  'frog#6a8c3e': { eye: 1.02, lid: 0, low: 0.14, flat: 0, glow: 1.4, pupil: 0.55, brow: [0, 0, 0], curve: 0.8, smirk: 0, wide: 1, pitch: 0.03, glance: 2.6, blink: 0.34 },
  // long heavy lids and lashes, thin high brows, looking down a long nose
  'deer#b5793f': { eye: 1.06, lid: 0.42, low: 0.05, flat: 0.2, tilt: 0.3, lashes: 1, brow: [0.85, 0.2, 0.8], thick: 0.62, grin: 0, curve: 0.45, pitch: -0.12, roll: 0.08, ear: 0.18, glance: 2.4, blink: 0.36 },
  // judges the paperwork: gold slits under a level lid, chin up, slow blinks
  'cat#26262c': { eye: 1.06, lid: 0.1, low: 0.12, flat: 0.2, slit: 0, grin: 0, glow: 1.35, pupil: 0.56, brow: [0.45, 0.06, 0.7], thick: 0.7, cock: 0.2, curve: 0.45, pitch: -0.08, roll: 0.04, glance: 2.8, blink: 0.62 },
  // worried about the time: small eyes, brows up in the middle, head forward
  'mouse#8d9098': { eye: 0.97, lid: 0.03, low: 0.04, flat: 0, glow: 1.2, brow: [0.7, 0.2, 0.5], thick: 0.7, grin: 0.2, curve: 0.6, pitch: -0.03, roll: 0.06, ear: 0.24, glance: 0.55 },
  // Pell: receives everything. Upright, very open eyes, and nothing given away but the brows
  'puffin#33363f': { eye: 1.04, lid: 0, low: 0.06, flat: 0, glow: 1.2, brow: [0.45, 0.2, 0.4], pitch: -0.07, roll: 0, glance: 2.6, blink: 0.22, hat: '#3f6488', band: '#e9dcc0' },
  // Hobday: enormous behind the glasses, half asleep, delighted
  'sloth#94845f': { eye: 1.1, lid: 0.18, low: 0.1, flat: 0, glow: 1.2, brow: [0.5, 0.25, 0], curve: 0.7, pitch: 0.03, roll: 0.1, glance: 3.4, blink: 0.7 },
  // Hatch and Weir: one brow each, and never the same one
  'beaver#8f5a36': { eye: 1, lid: 0.05, low: 0.1, flat: 0.1, brow: [0.35, 0.08, 0.7], cock: 0.18, curve: 0.45, pitch: -0.03, roll: 0.05, glance: 1.4 },
  'beaver#6b4a3a': { eye: 1, lid: 0.05, low: 0.1, flat: 0.1, brow: [0.35, 0.08, 0.7], cock: -0.18, curve: 0.45, pitch: -0.03, roll: -0.05, glance: 1.4 },
  // Tamsin: looks a long way off, and is glad of company
  'cow#b87445': { eye: 1, lid: 0.12, low: 0.12, flat: 0, brow: [0.5, 0.2, 0.3], curve: 0.75, wide: 1.1, grin: 1.2, pitch: -0.04, roll: 0.05, glance: 2.4, blink: 0.34 },
  // Umber: head on one side, listening
  'koala#a3a1a6': { eye: 0.98, lid: 0.06, low: 0.08, flat: 0, brow: [0.4, 0.16, 0.4], curve: 0.5, pitch: 0.04, roll: 0.13, ear: 0.08, glance: 2 },
  // Edda: has not slept, and would not have missed it
  'bear#f1ead9': { eye: 1.1, lid: 0, low: 0, flat: 0, glow: 1.4, brow: [0.85, 0.2, 0.5], curve: 0.6, pitch: -0.08, roll: -0.05, glance: 0.6, blink: 0.12 },
}
const PLAIN: Persona = { eye: 1, lid: 0, low: 0, flat: 0, brow: [0, 0, 0] }
/** Only for the people of the valley. The player's face is their own, whatever coat they pick. */
export const persona = (l: CritterLook, own: boolean): Persona => (!own && WHO[l.species + l.base]) || PLAIN
