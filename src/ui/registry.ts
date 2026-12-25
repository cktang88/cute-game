/** Open points for other streams. Import and call from your setup().
 *   registerItemAction({ id: 'wear', label: 'Wear', icon: 'wear', when: d => d.category === 'jewelry', run: (id, ctx) => ... })
 *   registerErrands(() => [{ who: 'Osric', text: 'Something for the shelf.', ok: id => id === 'moonbell' }])   listed in the journal's Intentions
 *   registerPerson({ name: 'Tilly', role: 'Miller', note: 'Grinds slowly.', look })   fills the journal's People page once met */
import type { CritterLook, Ctx, ItemDef } from '../core/types.ts'
export interface ItemAction { id: string; label: string; icon?: string; when(d: ItemDef, ctx: Ctx): boolean; /** Return false to keep the bag open. */ run(id: string, ctx: Ctx): boolean | void; main?: boolean }
export interface Person { name: string; role?: string; note?: string; look?: CritterLook }
/** Something somebody has asked for. `ok` says whether a thing would do; leave it out for errands that are not about a thing. */
export interface Errand { who: string; text: string; ok?(id: string): boolean }
export const errands: (() => Errand[])[] = []
export function registerErrands(f: () => Errand[]) { errands.push(f) }
export const itemActions: ItemAction[] = []
export const people = new Map<string, Person>()
/** Adding an action with an existing id replaces it. */
export function registerItemAction(a: ItemAction) { const i = itemActions.findIndex(x => x.id === a.id); i < 0 ? itemActions.push(a) : itemActions[i] = a }
export function registerPerson(p: Person) { people.set(p.name, { ...people.get(p.name), ...p }) }
