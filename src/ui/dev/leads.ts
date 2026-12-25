/** Developer mode, group "Leads": two invented things to do, so that letters, the line on screen and the maps can be tried at any time, and every real lead as it is registered. */
import type { DevEntry } from '../../core/dev.ts'
import { leads, type LeadStatus } from '../../core/leads.ts'
import { save } from '../../core/save.ts'
import { journal } from '../journal.ts'

const at: Record<string, { s: LeadStatus; n: number }> = { 'try-bridge': { s: 'hidden', n: 0 }, 'try-spoon': { s: 'hidden', n: 0 } }
const NAME: Record<string, string> = { 'try-bridge': 'Invented: the wobbly plank', 'try-spoon': 'Invented: the lost spoon' }
export function leadEntries(add: (...e: DevEntry[]) => void, clear: () => void) {
  const A = at['try-bridge'], B = at['try-spoon']
  leads.add({ id: 'try-bridge', title: 'The wobbly plank', who: 'Marlow', main: true, letter: 'The third plank of the footbridge has started to have opinions.\nCome and stand by it, above the ferry. Bring something heavy, and do not stand on the *third* one.', status: () => A.s, at: () => ({ x: 60.5, z: 12.5 }),
    steps: () => [{ text: 'Go to the footbridge', done: A.n > 0 }, { text: 'Knock the pegs back in', done: A.n > 3, count: `${Math.max(0, A.n - 1)} of 3` }, { text: 'Tell Marlow it holds', done: A.n > 4, at: { x: 74, z: 48 } }] })
  leads.add({ id: 'try-spoon', title: 'Bettony’s good spoon', who: 'Bettony', letter: 'I had it at the picnic, pet, and I had it on the way back, and then I did not have it.\nLook in the long grass south of the house. It is the one that is not bent.', status: () => B.s, at: () => ({ x: -30, z: 130, r: 22 }), steps: () => [{ text: 'Look for the spoon in the long grass', done: B.n > 0 }, { text: 'Take it to Bettony', done: B.n > 1, at: { x: 96, z: 104 } }] })
  const entry = (id: string, mine: boolean) => { const q = () => leads.get(id)!, set = (s: LeadStatus, n: number) => { at[id].s = s; at[id].n = n; leads.refresh() }
    add({ group: 'Leads', label: mine ? NAME[id] : q().title, find: `letter quest task follow ${q().who ?? ''} ${id}`, state: () => `${{ hidden: 'not begun', new: q().unread ? 'new, unopened' : 'new', open: 'under way', done: 'done' }[q().state]}${q().step ? `: ${q().step!.text}` : ''}${leads.now?.id === id ? ' (followed)' : ''}`,
      actions: { ...(mine ? { 'Make new': () => { const r = save.peek('leads'); r.r = r.r.filter((x: string) => x !== id); save.put('leads', r); set('hidden', 0); set('new', 0) }, 'Next step': () => { const m = id === 'try-bridge' ? 5 : 2, n = at[id].n + (at[id].s === 'open' ? 1 : 0); set(n >= m ? 'done' : 'open', n) }, Finish: () => set('done', 9) } : {}),
        Letter: () => { clear(); journal.open('letters', id) }, Follow: () => leads.follow(id), Go: c => { const s = q().spot ?? q().at(); if (s && (s.space ?? 'world') === 'world') { clear(); c.player.teleport(s.x + 3, s.z + 3, Math.PI * 1.25) } } } }) }
  add({ group: 'Leads', label: 'All of them', find: 'letters quests tasks inbox', state: () => `${leads.list('new').length} new, ${leads.list('open').length} under way, ${leads.list('done').length} done`,
    actions: { 'Letters page': () => { clear(); journal.open('letters') }, 'Follow the next': () => { const l = leads.list().filter(q => q.state !== 'done'); if (l.length) leads.follow(l[(l.findIndex(q => q === leads.now) + 1) % l.length].id) }, 'Follow nothing': () => leads.follow(null), 'All unopened again': () => { save.put('leads', { r: [], f: null, n: false }); leads.refresh() } } })
  const known = new Set<string>(); entry('try-bridge', true); entry('try-spoon', true); known.add('try-bridge'); known.add('try-spoon')
  // the real ones come in as their streams set up, and are hidden until the story reaches them
  return () => { for (const id of leadIds()) if (!known.has(id)) { known.add(id); entry(id, false) } }
}
const leadIds = () => leads.list().map(l => l.id)
