/** Recorded music and sound made by others. Shown on the Credits page (Settings), and what a CC BY licence asks for: title, author, licence, link, and whether it was changed. */
import { NATURE, PIECES, SCENES, type Piece, type PieceId } from './library.ts'
export interface Credit { /** heading it stands under */ group: string; what: string; by: string; licence: string; link?: string; /** e.g. "Shortened and looped" */ changed?: string }
const FULL: Record<string, string> = { 'CC BY 4.0': 'CC BY 4.0, creativecommons.org/licenses/by/4.0', 'CC BY 3.0': 'CC BY 3.0, creativecommons.org/licenses/by/3.0', 'CC BY 3.0 US': 'CC BY 3.0 US, creativecommons.org/licenses/by/3.0/us', CC0: 'CC0, given to everybody', 'Public domain': 'public domain' }, cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const credit = (p: Piece): Credit => ({ group: 'Music', what: p.title, by: p.by, licence: FULL[p.licence], link: p.page, changed: cap(p.changes) })
const heard = [...new Set<PieceId>(Object.values(SCENES).flatMap(s => s.play))], more = [...new Set<PieceId>(Object.values(SCENES).flatMap(s => s.more))].filter(id => !heard.includes(id))
export const CREDITS: Credit[] = [...heard.map(id => credit(PIECES[id])), { group: 'The valley', what: 'BigSoundBank', by: NATURE.by, licence: FULL[NATURE.licence], link: NATURE.page, changed: `${NATURE.what}. Shortened` },
  ...more.map(id => ({ ...credit(PIECES[id]), group: 'Music that comes with the game, not yet heard in it' }))]
