import type { Ctx } from '../core/types.ts'
import { decode, PLACE_OF, type Detail, type Form, type Gem, type Place } from './jewelry/spec.ts'
import type { Kept } from './collection.ts'
/** Everything the shop stream saves, in one slice. */
export interface PersonState { /** 0..100 */ f: number; /** conversations already had, oldest first */ seen: string[]; story: number; storyDay: number; bought: string[]; gifts: string[]; wearing?: string; flags: string[]; lastTalk: number; met: boolean; /** day you met */ metDay?: number; /** news told on `day`; a story step fills the day */ day?: number; told?: number; /** the day of the newest piece of yours, how many were bought and given by then, and how many before that day */ got?: [number, number, number, number, number]; /** idle lines said, latest last */ idle?: string[]; /** petals put by for jewelry, as of `putDay` */ put?: number; putDay?: number }
export interface Stock { id: string; price: number; /** how many lie there, for bread and bakes; none given is one */ n?: number; /** who has asked you to keep it, and the day they come for it */ kept?: { who: string; day: number } }
export interface Want { key: string; day: number; /** seen on the board, so it is in the field notes */ read?: boolean }
export interface ShopState {
  tier: 0 | 1 | 2; stock: (Stock | null)[]; till: number; tillLog: string[]; prices: Record<string, number>; shopName: string
  forms: Form[]; details: Detail[]; /** designs learnt, as form.design */ designs: string[]; /** forms and patterns learnt but not yet looked at on the bench */ untried: (Form | Detail)[]; people: Record<string, PersonState>; wants: Want[]; done: string[]; opening: number
  /** weekly habits: the last day, and how often, see week.ts */ week: Record<string, { day: number; n: number }>
  /** day of the last letter of the story */ plotDay?: number
  /** everything you ever made, see collection.ts. None: this save is from before that */ trays?: Kept[]
  /** pieces set by hand at the bench, by form; and the forms that are now done for you */ byHand?: Partial<Record<Form, number>>; helped?: Form[]
  /** what you asked to be reminded of, see unlock.ts */ remind?: string
  /** day of the last heel of bread */ loaf?: number
  /** the evening Barnaby did not come home, see lost.ts */ lost: { pages: number[]; found: boolean; home: boolean; walked: number; beat?: number; met?: boolean; x?: number; z?: number }
  /** the day when salt came into the bread */ coast: number; /** the day when a line was written on a sail, see boats.ts */ sail: number; sold: number; poi: string[]; /** how well each piece in the book came out last, by its id there */ deft?: Record<string, 0 | 1 | 2>; /** the piece put on last, '' for none, and the day it was */ worn: string; wornDay?: number; /** all of them, by where they are, the latest last. None: a save from when there was only one */ jewels?: Partial<Record<Place, string>>; seller: { day: number; sold: Record<string, number> }; /** kinds sold today, see market.ts */ market: { day: number; n: Record<string, number> }; /** what Fennimore has left for his table, as of `day` */ table: { day: number; left: number }; /** evening callers, see after.ts: asked and not yet made, made, the day of the last one, the stone of each lantern hung */ after: { open: string[]; done: string[]; day: number; lit: Gem[]; card?: boolean }; /** late things bought, and the day they arrive */ got: Record<string, number>; /** how well the wheel's stone was cut */ bearing: number; /** promised by a line that is still being said: it is given when the line is over, or on the next loading if the page closed on it */ due?: { item?: string; petals?: number; form?: Form; detail?: Detail; design?: string }; /** works somebody has told you about */ known: string[]; /** the day each letter came, by lead */ mail: Record<string, number>; mailDay: number; ansel: number; /** things the player has really done, which lines may then mention */ did: string[]; lastSale: { id: string; buyer: string; day: number; /** how many have remarked on it */ n?: number } | null; lastPoi: { id: string; day: number; n?: number } | null; made: number; /** Ansel's order book, see ansel.ts: steps finished by name, small things already said, the day of the last step, when the first sale was, the day Osric took the lantern piece, the room with the tin */ tale: { done: string[]; told: string[]; day: number; since: number; lamp: number; tin: string; /** the piece for Isolde, and who is minding it */ circlet?: string; keeper?: string; /** the day of the Long Evening */ eve?: number }; /** designs already made, newest first */ book: string[]
}
export const fresh = (): ShopState => ({ tier: 0, stock: Array(14).fill(null), coast: 0, sail: 0, till: 0, tillLog: [], prices: {}, shopName: '', forms: ['ring', 'pendant', 'earrings', 'bracelet'], details: ['plain', 'leaf', 'bamboo', 'cloud'], designs: [], untried: [], people: {}, wants: [], done: [], opening: 0, week: {}, lost: { pages: [], found: false, home: false, walked: 0 }, sold: 0, poi: [], worn: '', seller: { day: 0, sold: {} }, market: { day: 0, n: {} }, table: { day: 0, left: 200 }, after: { open: [], done: [], day: 0, lit: [] }, got: {}, bearing: 0, known: [], mail: {}, mailDay: 0, ansel: 0, did: [], lastSale: null, lastPoi: null, made: 0, tale: { done: [], told: [], day: 0, since: -1, lamp: 0, tin: '' }, book: [] })
export const S: ShopState = fresh()
const blank = (): PersonState => ({ f: 0, seen: [], story: 0, storyDay: 0, bought: [], gifts: [], flags: [], lastTalk: -9, met: false })
export const person = (id: string): PersonState => S.people[id] ??= blank()
type Rec = Record<string, unknown>
const plain = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v)
/** An older save: what a part of it did not have yet is as on the first day, and nothing is of the wrong kind. */
function whole(o: Rec, f: Rec) { for (const k in f) if (plain(f[k])) o[k] = plain(o[k]) ? { ...f[k], ...o[k] } : f[k]; else if (Array.isArray(f[k]) !== Array.isArray(o[k]) || typeof f[k] !== typeof o[k] || Number.isNaN(o[k])) o[k] = f[k] }
export const warm = (id: string, n: number) => { const p = person(id); p.f = Math.max(0, Math.min(100, p.f + n)) }
/** Barnaby is out there somewhere: nothing else begins until he is back. */
export const searching = () => S.mail.lost !== undefined && !S.lost.home
/** The story has begun: something sold, or simply somebody met, or a night slept. It never waits for the workbox. */
let clock = { day: 1 }
export const rolling = () => S.opening >= 3 || clock.day >= 2 || Object.values(S.people).some(p => p.met)
export const did = (what: string) => { if (!S.did.includes(what)) S.did.push(what) }
/** Money leaves the purse here and nowhere else in the shop: never more than there is, however quickly a button is pressed. */
export function afford(ctx: Ctx, n: number) { if (ctx.inventory.petals < n) { ctx.audio.play('ui-close'); return false } ctx.inventory.petals -= n; return true }
/** Days with a fraction, for "since when". */
export const now = (c: Ctx) => c.clock.day + c.clock.hour / 24
/** Everything you have on, the latest last. */
export const wornAll = (): string[] => Object.values(S.jewels ?? {}).filter(Boolean)
/** Puts a piece where it belongs, or with '' takes away what is there. What the look then says of jewelry. */
export function dressIn(at: Place, id: string) { const j = { ...S.jewels }; delete j[at]; if (id) { j[at] = id; S.wornDay = Math.floor(clock.day) } S.jewels = j; const all = wornAll(); S.worn = all.at(-1) ?? ''; return { necklace: S.worn || undefined, jewels: all.length ? all : undefined } }
/** Puts it on; what was in the same place comes off. '' takes everything off. */
export function wear(ctx: Ctx, id: string) { const p = decode(id); if (!p) S.jewels = {}; ctx.player.setLook({ ...ctx.player.look, ...dressIn(p ? PLACE_OF[p.form] : 'neck', p ? id : '') }) }
export function unwear(ctx: Ctx, id: string) { for (const at in S.jewels) if (S.jewels[at as Place] === id) ctx.player.setLook({ ...ctx.player.look, ...dressIn(at as Place, '') }) }
/** After loading: the one piece of an older save goes to its own place, and nothing is worn where it does not belong. */
export function redress(ctx: Ctx) { const was = plain(S.jewels) ? Object.values(S.jewels) as unknown[] : [S.worn], day = S.wornDay; S.jewels = {}; for (const id of was) { const p = typeof id === 'string' ? decode(id) : null; if (p) dressIn(PLACE_OF[p.form], id as string) } S.wornDay = day; const all = wornAll(); if (all.length || ctx.player.look.jewels) ctx.player.setLook({ ...ctx.player.look, necklace: all.at(-1), jewels: all.length ? all : undefined }) }
export function initState(ctx: Ctx, onLoad: () => void) {
  clock = ctx.clock; ctx.save.slice<ShopState>('shop', { save: () => S.worn || S.jewels ? S : { ...S, jewels: {} }, load: d => { const f = fresh(); for (const k of Object.keys(S)) delete (S as unknown as Record<string, unknown>)[k] /* what this save never had must not stay behind from the last one */; Object.assign(S, f, d); whole(S as unknown as Rec, f as unknown as Rec); for (const id in S.people) if (plain(S.people[id])) whole(S.people[id] as unknown as Rec, blank() as unknown as Rec); else delete S.people[id]; S.forms = [...new Set([...fresh().forms, ...S.forms])]; S.details = [...new Set([...fresh().details, ...S.details])]; while (S.stock.length < 14) S.stock.push(null); onLoad() } })
}
/** Tiny element builder. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', kids: (Node | string)[] = []) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; e.append(...kids); return e }
/** A paragraph where *asterisks* lean on a word. */
export function rich(text: string, cls = '', tag: 'p' | 'li' = 'p') { const e = h(tag, cls); text.split('*').forEach((t, i) => { if (t) e.append(i % 2 ? h('em', '', t) : t) }); return e }
/** Fennimore leaves on Thursday, and has for years. On a Thursday that means the next one. (Day 1 is a Monday.) */
export const thursday = (day: number, t: string) => Math.floor(day) % 7 === 4 ? t.replace('I leave Thursday. Keep my table until Friday.', 'I leave next Thursday. Keep my table until then.').replace(/I leave (on )?Thursday/, 'I leave next Thursday') : t
