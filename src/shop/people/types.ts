import type { CritterLook, Ctx } from '../../core/types.ts'
import type { Detail, Finish, Form, Gem, Metal, Piece, Setting } from '../jewelry/spec.ts'
export type Weather = 'clear' | 'wind' | 'mist' | 'grey'
/** What a villager can notice. */
export interface Seen {
  hour: number; day: number; night: boolean; golden: boolean; morning: boolean; evening: boolean; weather: Weather
  /** 0..100 */ f: number
  /** Worn by the player, if jewelry. */ worn: Piece | null; wornName: string
  /** Pieces this villager owns that you made, newest last, with names. */ mine: { p: Piece; name: string }[]
  been(poi: string): boolean; places: number; /** Bakes that have come out of your oven */ baked: number
  /** Found for one of the works, by explore's tally: 'lm-glass', 'lm-flies' */ got(k: string): boolean
  /** Story steps finished by anyone. */ story(id: string): number
  has(flag: string): boolean
  tier: number; made: number; sales: number
  /** Things standing on the stall now. */ stock: number
  met(id: string): boolean
  /** What the player is called, safe to put in a line; '' if they have not said. */ you: string
  at: string
  /** Things you have really done, see `S.did`. */ did(what: string): boolean
  /** Whole days since you met this villager. */ known: number
  /** A piece of yours this other villager owns. */ owns(id: string): boolean
  /** Sold since yesterday, to somebody other than this villager. */ lastSale: { what: string; buyer: string } | null
  /** Puzzles of the explore stream you have solved: 'grotto', 'stones', 'fountain', 'chess'. */ solved(k: string): boolean
  /** Works mended in the valley: whole days since, -1 if it is still broken. */ mendedAgo(work: string): number
  /** The work mended last, if in the last three days. */ mended: string; /** how well the wheel's stone was cut, 0 to 2 */ bearing: number
  /** The last place you found, if it was in the last two days. */ found: string
}
/** A line, optionally "mood|text". Moods: happy surprised sad sleepy smug. *Asterisks* lean on a word. */
export type Say = string
export interface Talk { id: string; if?(w: Seen): boolean; /** Said sooner when it applies. */ hot?: number; say: Say[] | ((w: Seen) => Say[]); /** [what you say, what they say back, warmth, flag] */ ask?: Ask[] | ((w: Seen) => Ask[]); gives?: { item?: string; petals?: number; form?: Form; detail?: Detail; /** form.design, see jewelry/designs.ts */ design?: string } }
export type Ask = [string, Say[], number?, string?]
export interface Step extends Talk { /** friendship needed */ need: number; /** whole days since the step before */ days?: number; /** in plain words what `if` waits for, for the hint at the bench */ until?: string }
export interface Stop { /** from this hour */ h: number; at: string; do?: 'work' | 'sit' | 'look' | 'stroll' | 'home' }
export interface Villager {
  id: string; name: string; role: string; note: string; look: CritterLook; voice?: number
  home: { x: number; z: number; yaw: number }; day: Stop[]; speed: number
  taste: { gems: Partial<Record<Gem, number>>; metal: Partial<Record<Metal, number>>; form: Partial<Record<Form, number>>; detail: Partial<Record<Detail, number>>; setting?: Partial<Record<Setting, number>>; finish?: Partial<Record<Finish, number>>; /** other goods they fancy */ goods: string[] }
  /** 0 tight .. 1 careless */ purse: number
  hello: Say[]; /** The same, when things have moved on before you met */ hallo?(w: Seen): Say[] | null; small: Say[]; /** Small talk with your name in it, said now and then. */ named?(w: Seen): Say[]; talks: Talk[]; story: Step[]
  shop: { look: string[]; love: string[]; buy: string[]; dear: string[]; haggle: string[]; pass: string[]; thanks: string[] }
  gift: { love: Say[]; fine: Say[]; goods: Say[] }
}
export type { Ctx }
