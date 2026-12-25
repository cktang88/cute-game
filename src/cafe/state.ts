import type { Help } from './help.ts'
import type { Ctx } from '../core/types.ts'
/** Everything the café remembers. */
export interface CafeState { /** cups poured by hand */ poured: number; /** the last few patterns, newest first, as small pictures */ cups: { img: string; name: string; day: number }[]; glaze: string; /** where the grinder and the beans were left */ grind: number; roast: number; /** scoops of tea, and how hot the kettle, 0..4 */ scoops: number; kettle: number; /** the tearoom is yours; the sign is turned to open */ leased: boolean; open: boolean; /** what the tins hold, in cups */ beans: number; tea: number; milk: number; /** cups sold, petals taken today and on which day */ served: number; taken: number; day: number; /** who has been, and how often */ guests: Record<string, number>; /** who helps, and what they draw, once poured */ help: Help | null; drawn: Record<string, string> }
const fresh = (): CafeState => ({ poured: 0, cups: [], glaze: '#fbf8f2', grind: 0.55, roast: 0.5, scoops: 2, kettle: 2, leased: false, open: false, beans: 0, tea: 0, milk: 0, served: 0, taken: 0, day: 0, guests: {}, help: null, drawn: {} })
export const C = fresh()
export function initCafe(ctx: Ctx, onLoad: () => void) { ctx.save.slice<CafeState>('cafe', { save: () => C, load: d => { Object.assign(C, fresh(), d); onLoad() } }) }
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
