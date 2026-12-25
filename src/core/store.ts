/**
 * Where things are kept between visits: localStorage, or, in a page that may not use it (a sandboxed frame), the window's own name,
 * which at least lives through a reload. Never throws.
 */
const MARK = 'mosswick:'
let real: Storage | null = null
try { localStorage.setItem('mosswick-try', '1'); localStorage.removeItem('mosswick-try'); real = localStorage } catch { /* not allowed here */ }
let held: Record<string, string> = {}
if (!real) try { if (window.name.startsWith(MARK)) held = JSON.parse(window.name.slice(MARK.length)) } catch { /* somebody else's name */ }
const keep = () => { try { window.name = MARK + JSON.stringify(held) } catch { /* play on */ } }
export const store = {
  /** False when only this tab remembers. */ lasting: !!real,
  get(k: string): string | null { if (!real) return held[k] ?? null; try { return real.getItem(k) } catch { return null } },
  set(k: string, v: string) { if (!real) { held[k] = v; keep(); return true } try { real.setItem(k, v); return true } catch { return false } },
  remove(k: string) { if (!real) { delete held[k]; keep(); return } try { real.removeItem(k) } catch { /* ignore */ } },
}
