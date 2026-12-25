import type { Ctx } from '../core/types.ts'
/** Everything the café remembers. */
export interface CafeState { /** cups poured by hand */ poured: number; /** the last few patterns, newest first, as small pictures */ cups: { img: string; name: string; day: number }[]; glaze: string }
const fresh = (): CafeState => ({ poured: 0, cups: [], glaze: '#f4f0e8' })
export const C = fresh()
export function initCafe(ctx: Ctx, onLoad: () => void) { ctx.save.slice<CafeState>('cafe', { save: () => C, load: d => { Object.assign(C, fresh(), d); onLoad() } }) }
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
