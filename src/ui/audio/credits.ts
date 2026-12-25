/** Who made the recordings, for the page in Settings. The licences ask for it, and they have earned it. */
import { NATURE, PIECES, SCENES, type Piece, type PieceId } from './library.ts'
const URL_OF: Record<string, string> = { 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`
export function creditsHtml() {
  // only what is heard in the game; the runners-up are listed with the files
  const heard = new Set<PieceId>(Object.values(SCENES).flatMap(s => s.play)), by = new Map<string, Piece[]>(); for (const id of heard) { const p: Piece = PIECES[id]; by.set(p.by, [...by.get(p.by) ?? [], p]) }
  return `<p>The music and the birds were recorded by people who let others use their work.</p>` + [...by].map(([who, l]) => `<h3 class="h2">${who}</h3><ul>${l.map(p => `<li>${link(p.page, p.title)}<small class="soft"> ${link(URL_OF[p.licence], p.licence)}; ${p.changes}</small></li>`).join('')}</ul>`).join('')
    + `<h3 class="h2">${NATURE.by}</h3><ul><li>${link(NATURE.page, 'BigSoundBank')}<small class="soft"> ${link(URL_OF[NATURE.licence], NATURE.licence)}; ${NATURE.what.toLowerCase()}, shortened</small></li></ul><p class="soft">The theme is a dance tune printed by John Playford in 1651.</p>`
}
