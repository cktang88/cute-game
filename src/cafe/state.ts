import type { Ctx } from '../core/types.ts'
/** Everything the café remembers. */
export interface CafeState { /** cups poured by hand */ poured: number; /** the last few patterns, newest first, as small pictures */ cups: { img: string; name: string; day: number }[]; glaze: string; /** where the grinder and the beans were left */ grind: number; roast: number; /** scoops of tea, and how hot the kettle, 0..4 */ scoops: number; kettle: number }
const fresh = (): CafeState => ({ poured: 0, cups: [], glaze: '#fbf8f2', grind: 0.55, roast: 0.5, scoops: 2, kettle: 2 })
export const C = fresh()
export function initCafe(ctx: Ctx, onLoad: () => void) { ctx.save.slice<CafeState>('cafe', { save: () => C, load: d => { Object.assign(C, fresh(), d); onLoad() } }) }
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
