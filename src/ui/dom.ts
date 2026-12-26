/** Small DOM helpers shared by the interface files. */
import { weekday } from '../core/week.ts'
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e }
export function btn(html: string, on: () => void, cls = 'btn') { const b = el('button', cls, html); b.type = 'button'; b.onclick = on; return b }
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const seedOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
export const touch = matchMedia('(pointer: coarse)').matches
export const TEST = new URLSearchParams(location.search).has('test')
/** Set by eye against the sky in world/daylight.ts: golden from 17, blue hour from 19:15, night from 20:45. */
const PARTS: [number, string][] = [[4.5, 'the small hours'], [6.5, 'first light'], [9, 'early morning'], [11.5, 'late morning'], [13, 'noon'], [15.5, 'afternoon'], [17, 'late afternoon'], [19.25, 'golden hour'], [20.75, 'dusk'], [24, 'night']]
export const partOfDay = (h: number) => (PARTS.find(p => h < p[0]) ?? PARTS[PARTS.length - 1])[1] // an hour of 24, just before midnight, is night
/** "Tuesday, day 2": how a date is written wherever one is shown. */
export const dated = (day: number) => `${weekday(day)}, day ${day}`
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const word = (n: number) => WORDS[n] ?? String(n)
