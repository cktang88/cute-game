/** Open points for other streams. Import and call from your setup().
 *   registerItemAction({ id: 'wear', label: 'Wear', icon: 'wear', when: d => d.category === 'jewelry', run: (id, ctx) => ... })
 *   registerErrands(() => [{ who: 'Osric', text: 'Something for the shelf.', ok: id => id === 'moonbell' }])   listed in the journal's Intentions
 *   registerWish(() => ({ text: 'A jackdaw would want something *small*.' }))   the one card at the top of Intentions, or null
 *   registerPerson({ name: 'Tilly', role: 'Miller', note: 'Grinds slowly.', look })   fills the journal's People page once met */
import type { CritterLook, Ctx, ItemDef } from '../core/types.ts'
export interface ItemAction { id: string; label: string; icon?: string; when(d: ItemDef, ctx: Ctx): boolean; /** Return false to keep the bag open. */ run(id: string, ctx: Ctx): boolean | void; main?: boolean }
export interface Person { name: string; role?: string; note?: string; look?: CritterLook }
/** Something somebody has asked for. `ok` says whether a thing would do; leave it out for errands that are not about a thing. */
export interface Errand { who: string; text: string; ok?(id: string): boolean }
export const errands: (() => Errand[])[] = []
export function registerErrands(f: () => Errand[]) { errands.push(f) }
/** The slow story: one wish, in the player's own voice, in Intentions, under the leads. What there is to do, with where and how far, is a lead (src/core/leads.ts, docs/refs/guidance.md); the wish is only the thought beside it. `quiet` is for mornings with nothing to wish for, and is set as a note in the margin. Text may use *emphasis*. */
export interface Wish { text: string; quiet?: boolean }
let wishing: (() => Wish | null) | null = null
export function registerWish(f: () => Wish | null) { wishing = f }
export const wish = () => wishing?.() ?? null
export const itemActions: ItemAction[] = []
export const people = new Map<string, Person>()
/** Adding an action with an existing id replaces it. */
export function registerItemAction(a: ItemAction) { const i = itemActions.findIndex(x => x.id === a.id); i < 0 ? itemActions.push(a) : itemActions[i] = a }
export function registerPerson(p: Person) { people.set(p.name, { ...people.get(p.name), ...p }) }
/** One line of Ansel's order book, as the journal's Orders page draws it: an old ledger, never a quest list. Text may use *emphasis*, which is his own later note. */
export interface Order {
  /** e.g. 'Osric' */ who: string
  /** in his words: 'Silver, with a moonstone, and something to hang it by.' */ what: string
  /** 'Paid, in candles.' */ paid: string
  /** written small beside it: where to look. Leave out once it is no use any more */ margin?: string
  /** what it takes, each with a picture (any item id, a finished piece included) and how many of it the player has now */ needs: { item: string; name: string; have: number }[]
  /** a finished piece in the bag that would do: its id, and what the pencil says about it, e.g. 'This would do. He is on the pier from about eight.' */ made?: { item: string; note: string }
  /** ticked, and the piece that was given if it is known */ done: boolean; gave?: string
}
export interface OrderBook { /** the old, finished ones, for the top of the page */ past: string[]; orders: Order[]; /** two pages still wet and stuck together: draw them shut, `orders` then holds only what can be read */ stuck: boolean; sig: string }
let book: (() => OrderBook | null) | null = null
/** null until the player has the book; the tab is not there before that. */
export function registerOrders(f: () => OrderBook | null) { book = f }
export const orderBook = () => book?.() ?? null
/** The page each keeper of the six lands kept for one Thursday. Only those the player has been given; they are drawn together on the journal's Lands page, in the order in which the lands ask each other. */
export interface NightPage { land: 'saltings' | 'drowned' | 'elderwood' | 'whitecap' | 'heath' | 'amber'; /** 'Pell' */ who: string; /** 'Thursday. Asked. No answer. Perhaps tomorrow.' */ text: string }
let nights: (() => NightPage[]) | null = null
export function registerNights(f: () => NightPage[]) { nights = f }
export const nightPages = () => nights?.() ?? []
/** A drawing somebody was given, and what they said when they saw it: shown on their page in the field notes. By name. */
export const givenDrawings = new Map<string, { url: string; said: string }>()
