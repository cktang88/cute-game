/**
 * Where things are kept between visits: localStorage, or, in a page that may not use it (a sandboxed frame), the window's own name,
 * which at least lives through a reload. Never throws.
 */
const MARK = 'mosswick:'
let real: Storage | null = null
try {
  // A full store may reject a probe but still hold a readable game.
  if (!localStorage.length) { localStorage.setItem('mosswick-try', '1'); localStorage.removeItem('mosswick-try') }
  real = localStorage
} catch { /* not allowed here */ }
let held: Record<string, string> = {}
if (!real) try { if (window.name.startsWith(MARK)) held = JSON.parse(window.name.slice(MARK.length)) } catch { /* somebody else's name */ }
const keep = (next: Record<string, string>) => {
  try { window.name = MARK + JSON.stringify(next); held = next; return true } catch { return false }
}
export const store = {
  /** False when only this tab remembers. */ lasting: !!real,
  get(k: string): string | null { if (!real) return held[k] ?? null; try { return real.getItem(k) } catch { return null } },
  set(k: string, v: string) { if (!real) return keep({ ...held, [k]: v }); try { real.setItem(k, v); return true } catch { return false } },
  remove(k: string) { if (!real) { const next = { ...held }; delete next[k]; keep(next); return } try { real.removeItem(k) } catch { /* ignore */ } },
}
