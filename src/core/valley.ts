/**
 * What has been mended in the valley. One list for everybody: explore builds the broken and the working state of each thing,
 * shop writes who needed it and why, flora/world/audio/gather may answer to it. The plot is docs/refs/valley-mends.md.
 *   valley.has('wheel')                     is it mended
 *   valley.mend('wheel')                    mend it (once; saved; tells everybody)
 *   valley.watch('wheel', on => ...)        runs now and after every change, also after loading and after a developer reset
 */
import type { Emitter } from './events.ts'
import type { SaveApi } from './types.ts'
export const WORKS = {
  footbridge: 'The footbridge', wheel: 'The waterwheel', mill: 'Tilly\'s Mill', fountain: 'The aqueduct and the fountain',
  lost: 'Finding Barnaby', lamps: 'The lamps along the lanes', bell: 'The clock and the bell', evening: 'The Long Evening',
} as const
export type Work = keyof typeof WORKS
const done = new Map<Work, number>(), subs = new Map<Work, Set<(on: boolean, fresh: boolean) => void>>()
let events: Emitter | null = null, today = () => 1
const tell = (w: Work, on: boolean, fresh: boolean) => subs.get(w)?.forEach(f => { try { f(on, fresh) } catch (e) { console.error('[valley]', w, e) } })
export const valley = {
  has: (w: Work) => done.has(w),
  /** Day it was mended, 0 if it is not. */ since: (w: Work) => done.get(w) ?? 0,
  get count() { return done.size },
  mend(w: Work) { if (done.has(w)) return false; done.set(w, today()); tell(w, true, true); events?.emit('valley:mend', { id: w, on: true }); return true },
  /** Developer mode only: broken again. */
  undo(w: Work) { if (!done.delete(w)) return; tell(w, false, false); events?.emit('valley:mend', { id: w, on: false }) },
  /** `fresh` is true only at the moment of mending: play the ceremony then, otherwise just be in that state. */
  watch(w: Work, f: (on: boolean, fresh: boolean) => void) { if (!subs.has(w)) subs.set(w, new Set()); subs.get(w)!.add(f); f(done.has(w), false); return () => { subs.get(w)!.delete(f) } },
  setup(e: Emitter, save: SaveApi, day: () => number) {
    events = e; today = day
    save.slice<Record<string, number>>('valley', { save: () => Object.fromEntries(done), load: d => { done.clear(); for (const k in d) if (k in WORKS) done.set(k as Work, d[k]); for (const w of Object.keys(WORKS) as Work[]) tell(w, done.has(w), false) } })
  },
}
