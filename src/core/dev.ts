/**
 * Developer mode: every stream registers the things that let somebody try its work in seconds; the UI stream draws the panel from this list.
 *   dev({ group: 'Puzzles', label: 'Listening Stones', state: () => solved ? 'solved' : 'not solved', actions: { Go, Reset, Solve } })
 * Registering costs nothing when the mode is off. Turned on in Settings; it then plays in a save of its own, so the real game is never touched.
 */
import type { Ctx } from './types.ts'
export const DEV_GROUPS = ['Go', 'Moving', 'Time', 'Bag', 'Farm', 'Jewelry', 'House', 'Shop', 'Cafe', 'Fishing', 'Activities', 'Travel', 'Puzzles', 'Valley', 'Leads', 'Story', 'People', 'Creatures', 'Looks', 'Music', 'Checks'] as const
export interface DevEntry {
  group: typeof DEV_GROUPS[number]
  label: string
  /** Extra words the search box finds it by. */ find?: string
  /** One short line, read when the panel opens and after every action. */ state?: () => string
  /** Button text -> what it does. A rejected promise or a throw is shown in the panel. */ actions: Record<string, (ctx: Ctx) => void | Promise<void>>
}
export const devEntries: DevEntry[] = []
export const dev = (...e: DevEntry[]) => { devEntries.push(...e) }
export const DEV_SAVE = 'mosswick-dev-save'
/** Getting about in developer mode. Read by the player and the map; at rest these change nothing. */
export const devMove = { /** through walls, over hills */ fly: false, /** times walking and running pace */ speed: 1, /** a click on the map goes there */ map: null as ((x: number, z: number) => void) | null }
