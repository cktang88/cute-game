/** Player preferences. Kept apart from the save, so a new game keeps them. Read live: `settings.sensitivity`. The UI stream draws the screen for them. */
import type { Quality } from './types.ts'
import { store } from './store.ts'
export interface Settings {
  /** The small number of frames a second, bottom left. */ fps: boolean
  quality: Quality | 'auto'
  /** 0..1 each */ master: number; music: number; ambience: number; effects: number; voices: number
  /** how long the quiet between two pieces of music is */ musicHow: 'often' | 'sometimes' | 'rarely'
  /** Camera look speed multiplier, 0.3 .. 2.5 */ sensitivity: number
  /** Flip vertical look */ invertY: boolean
  /** The camera comes round behind you as you walk: at once, in its own time, or never */ follow: 'firm' | 'gentle' | 'off'
  /** Against motion sickness: the view never zooms, sways, bounces or leans by itself, and long camera moves become cuts. On by default. */ calmCamera: boolean
  /** Field of view outdoors, degrees from top to bottom, 45 .. 75 */ fov: number
  /** 1 = default. Scales the whole interface. */ textScale: number
  /** No camera drift, shake, springs or big motion. Defaults to the system setting. */ reducedMotion: boolean
  hints: boolean
  /** Fishing asks for one press at the bite and does the rest */ easyFishing: boolean
  /** How much the game says about where to go: everything, the maps and journal only, or nothing unasked. */ guide: 'full' | 'light' | 'off'; /** The one row the player sees, "Help on the map": no icons; one soft hint at a time; every place and job. `guide` follows it: off with none, full otherwise. */ help: 'none' | 'little' | 'exact'
  /** Developer mode: shows the developer panel and plays in a separate save. Takes effect after a reload. */ dev: boolean
  /** Developer mode: the lands that are not finished may be walked too. Takes effect after a reload. */ openLands: boolean
}
const KEY = 'mosswick-settings'
export const DEFAULT_SETTINGS: Settings = { fps: true, quality: 'auto', master: 0.8, music: 0.7, ambience: 0.8, effects: 0.8, voices: 0.7, musicHow: 'often', sensitivity: 1, invertY: false, follow: 'gentle', calmCamera: true, fov: 50, textScale: 1, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, hints: true, easyFishing: false, guide: 'full', help: 'little', dev: false, openLands: false }
let stored: Partial<Settings> = {}; try { stored = JSON.parse(store.get(KEY) ?? '{}') ?? {} } catch { /* unreadable: the defaults will do */ }
if (stored.calmCamera === undefined && stored.follow === 'firm') delete stored.follow // firm was the default when it was written, not a choice, and it made people seasick
if (!stored.help) stored.help = stored.guide === 'off' ? 'none' : 'little' // whoever had turned it all off chose that; everybody else gets the calm map
stored.guide = stored.help === 'none' ? 'off' : 'full'
export const settings: Settings = { ...DEFAULT_SETTINGS, ...stored }
const subs = new Set<(s: Settings) => void>()
/** Runs now and after every change. */
export function onSettings(f: (s: Settings) => void) { subs.add(f); f(settings); return () => { subs.delete(f) } }
export function setSettings(p: Partial<Settings>) { Object.assign(settings, p); if (p.help) settings.guide = p.help === 'none' ? 'off' : 'full'; store.set(KEY, JSON.stringify(settings)); subs.forEach(f => f(settings)) }
