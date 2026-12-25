import type { SaveApi } from './types.ts'
const KEY = 'mosswick-save-1'
const slices = new Map<string, { save(): any; load(d: any): void }>()
export const save: SaveApi & { loadAll(): void } = {
  slice: (k, s) => { slices.set(k, s) },
  write() { const o: Record<string, unknown> = {}; for (const [k, s] of slices) { try { o[k] = s.save() } catch (e) { console.error('[save]', k, e) } } try { localStorage.setItem(KEY, JSON.stringify(o)) } catch { /* storage blocked: play on */ } },
  clear() { try { localStorage.removeItem(KEY) } catch { /* ignore */ } },
  loadAll() { let o: any = null; try { o = JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { /* ignore */ } if (!o) return; for (const [k, s] of slices) if (k in o) { try { s.load(o[k]) } catch (e) { console.error('[load]', k, e) } } },
}
