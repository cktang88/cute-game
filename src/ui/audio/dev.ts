/** Developer mode, group Music: hear any scene, any runner-up, any recording at once, and say which are right. Ears decide; measurements only made the shortlist. */
import { dev } from '../../core/dev.ts'
import STRIP from './strip.json'
import type { Shot } from './strip.ts'
import { store } from '../../core/store.ts'
import { HELD } from './held.ts'
import { MIX, MIX_KEY } from './score.ts'
import type { AudioExtra } from './index.ts'
import { BEDS, PIECES, SCENES, type Bed, type PieceId } from './library.ts'
const KEY = 'mosswick-music-votes', NAMES: Record<Bed, string> = { dawn: 'Dawn chorus', birds: 'Birds by day', wood: 'In the wood', wind: 'Wind', gusts: 'Gusts in leaves', crickets: 'Crickets', frogs: 'Frogs', brook: 'Brook', river: 'River', falls: 'Falls', spray: 'Falls, close', fire: 'Fire', wheel: 'Mill wheel', surf: 'Surf', gulls: 'Gulls', oldwood: 'Old trees', bog: 'The bog', heather: 'Heath grass', cicadas: 'Cicadas', whistle: 'Snow wind' }
export function musicDev(a: AudioExtra) {
  const votes = (): Record<string, 1 | -1> => { try { return JSON.parse(store.get(KEY) ?? '{}') } catch { return {} } }, name = (id: string) => PIECES[id as PieceId]?.title ?? id
  const vote = (v: 1 | -1) => { if (a.piece) store.set(KEY, JSON.stringify({ ...votes(), [a.piece]: v })) }, said = (id: string) => votes()[id] === 1 ? ' (right)' : votes()[id] === -1 ? ' (wrong)' : ''
  let bed: Bed | null = null
  dev({ group: 'Music', label: 'Playing now', find: 'music tune vote thumbs', state: () => a.piece ? `${name(a.piece)}, ${PIECES[a.piece].by}${said(a.piece)}` : a.engine ? 'A rest between pieces' : 'Silent until the first click',
    actions: { 'Right for it': () => vote(1), 'Wrong for it': () => vote(-1), 'Back to the valley': () => { a.hear(null) } } },
  { group: 'Music', label: 'Your verdicts', find: 'votes thumbs', state: () => Object.entries(votes()).map(([id, v]) => `${name(id)}: ${v === 1 ? 'right' : 'wrong'}`).join('. ') || 'None yet', actions: { Forget: () => store.remove(KEY) } },
  ...Object.values(SCENES).map(s => ({ group: 'Music' as const, label: s.name, find: 'music scene tune', state: () => `In the game: ${s.play.map(id => name(id) + said(id)).join(', ')}. Runner-up: ${s.more.map(id => name(id) + said(id)).join(', ')}`,
    actions: Object.fromEntries([...s.play, ...s.more].map(id => [name(id), () => a.hear(id)])) })),
  { group: 'Music', label: 'Something mended', find: 'sting ceremony', state: () => 'The closing bars of the theme', actions: { Play: () => a.hear('mend') } },
  { group: 'Music', label: 'Mix', find: 'loud quiet music balance', state: () => `${store.get(MIX_KEY) ?? 'As it is'}. The music against the valley, 3 dB either way; kept on this device`, actions: Object.fromEntries(Object.keys(MIX).map(k => [k, () => { store.set(MIX_KEY, k); a.remix() }])) },
  { group: 'Music', label: 'Held sounds', find: 'cafe grinder steam whisk oven pour', state: () => 'Three seconds each, tone from low to high', actions: Object.fromEntries(HELD.map(n => [n[0].toUpperCase() + n.slice(1), () => { const h = a.held(n), t = performance.now(); const i = setInterval(() => { const k = (performance.now() - t) / 3000; if (k > 1) { clearInterval(i); h.stop() } else h.set(1, k) }, 30) }])) },
  { group: 'Music', label: 'Single sounds, recorded', find: 'effects steps owl blackbird coin splash', state: () => 'Each press is another take. The rest are under Checks, Sounds', actions: Object.fromEntries((Object.keys(STRIP.at) as Shot[]).map(s => [s[0].toUpperCase() + s.slice(1).replace('-', ', '), () => a.shot(s)])) },
  { group: 'Music', label: 'The valley, one recording at a time', find: 'ambience birds wind water', state: () => bed ? `Only: ${NAMES[bed].toLowerCase()}` : `Heard now: ${a.beds().map(([b, l]) => `${NAMES[b as Bed].toLowerCase()} ${Math.round(l * 100)}`).join(', ') || 'nothing recorded yet'}`,
    actions: { ...Object.fromEntries(BEDS.map(b => [NAMES[b], () => a.solo(bed = b)])), 'All of it': () => a.solo(bed = null) } })
}
