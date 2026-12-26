import type { SaveApi } from './types.ts'
import { DEV_SAVE } from './dev.ts'
import { settings } from './settings.ts'
import { store } from './store.ts'
/** Developer mode never writes over the real game. Read once: the mode changes with a reload. */
export const REAL_SAVE = 'mosswick-save-1', SAVE_KEY = settings.dev ? DEV_SAVE : REAL_SAVE
const slices = new Map<string, { save(): any; load(d: any): void }>()
export const save: SaveApi & { loadAll(): void; peek(k: string): any; put(k: string, d: any): void } = {
  /** Developer mode: one slice as it would be saved now, and setting one as if it had been loaded. */
  peek: k => JSON.parse(JSON.stringify(slices.get(k)!.save())), put: (k, d) => slices.get(k)!.load(d),
  /** One name, one owner: a second caller would wipe the first one's part of the save. The error fails the smoke test. */
  slice: (k, s) => { if (slices.has(k)) console.error(`[save] two systems save under '${k}'; the first one's part would be lost`); slices.set(k, s) },
  write() {
    // Never replace a good save with a partial one, even if just one system failed.
    const o: Record<string, unknown> = {}
    for (const [k, s] of slices) {
      try { o[k] = s.save() } catch (e) { console.error('[save]', k, e); return false }
    }
    try { return store.set(SAVE_KEY, JSON.stringify(o)) }
    catch (e) { console.error('[save]', e); return false }
  },
  clear() { store.remove(SAVE_KEY) },
  loadAll() { let o: any = null; try { o = JSON.parse(store.get(SAVE_KEY) ?? 'null') } catch { /* ignore */ } if (!o) return; for (const [k, s] of slices) if (k in o) { try { s.load(o[k]) } catch (e) { console.error('[load]', k, e) } } },
}
