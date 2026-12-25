/** What there is to do, where it starts and what comes next, for everything the shop stream tells (docs/refs/guidance.md). Steps and places are read off the story itself; all that is kept is the day each letter came. */
import type { Ctx } from '../core/types.ts'
import { leads, type LeadStatus, type Spot, type Step } from '../core/leads.ts'
import { valley, type Work } from '../core/valley.ts'
import { found, state as explored } from '../explore/state.ts'
import { mending } from '../explore/mend.ts'
import { seamList } from '../gather/seams.ts'
import { POIS } from '../world/layout.ts'
import { CALLS } from './after.ts'
import { fits, forIsolde, isRing, ready, where } from './ansel.ts'
import { body } from './folk.ts'
import { decode } from './jewelry/spec.ts'
import { BOX } from './opening.ts'
import { PEOPLE } from './people/index.ts'
import { S } from './state.ts'
import { STALL } from './trade.ts'
import { BOARD, WANTS } from './wants.ts'
import { BEARING, FOUNT, hear, WHEEL } from './works.ts'

let c: Ctx
const poi = (id: string, r = 0): Spot => { const p = POIS.find(q => q.id === id)!; return r ? { x: p.x, z: p.z, r } : { x: p.x, z: p.z } }
const BRIDGE = { x: 60.5, z: 12.5 }, NEST = { x: 32.5, z: 88.6 }, HOME = { x: -8, z: 62 }, bench = { x: BOX.x, z: BOX.z }, board = { x: BOARD.x, z: BOARD.z }, stall = { x: STALL.x, z: STALL.z }
/** Where the river left the planks, as explore numbers them. */
const PLANKS = [{ x: 53.2, z: 39.6 }, { x: 34.2, z: 68 }, { x: 37.3, z: 87.4 }]
/** Somebody who walks about: to the nearest two metres, so that the maps are not redrawn all day. Indoors, their door. */
const at = (id: string): Spot => { const b = body(id), p = b.inside ? b.v.home : b.pos; return { x: Math.round(p.x / 2) * 2, z: Math.round(p.z / 2) * 2 } }
const gone = (k: typeof S.tale.done[number]) => S.tale.done.includes(k), has = (id: string) => c.inventory.count(id) > 0, made = (ok: (id: string) => boolean) => c.inventory.all().some(i => ok(i.id)), silver = (id: string) => fits(decode(id))
const nearest = (gem: string, to: { x: number; z: number }): Spot => { let b = poi('pier', 30), d = 1e9; for (const s of seamList) if (s.gem === gem) { const q = Math.hypot(s.x - to.x, s.z - to.z); if (q < d) { d = q; b = { x: s.x, z: s.z, r: 14 } } } return b }

interface Plot { id: string; title: string; who: string; letter?: string; main?: boolean; /** its letter may be sent */ due(): boolean; begun(): boolean; done(): boolean; at(): Spot | null; steps(): Step[]; /** does not wait for a morning */ now?: true }
/** In the order they are sent. */
const PLOT: Plot[] = [
  { id: 'evening', title: 'The Long Evening', who: 'Tilly', main: true, now: true, letter: 'The lanterns go up on the green tonight. Come when they are lit, after half past six. I will be there early. I am always early.', due: () => gone('circlet') && ready(c) === 'evening', begun: () => false, done: () => gone('evening'), at: () => FOUNT,
    steps: () => [{ text: 'Go down to the green after half past six in the evening', done: false }] },
  { id: 'kettle', title: 'A letter from Ansel', who: 'Dorrit', main: true, now: true, letter: 'I\'ve got a letter for you, and it\'s from *him*, and I haven\'t held it up to the light. I haven\'t. Come and find me and I\'ll put it in your hand.', due: () => gone('evening') && ready(c) === 'kettle', begun: () => !!S.ansel, done: () => gone('kettle'), at: () => HOME,
    steps: () => [{ text: 'Find Dorrit, who has a letter for you', done: !!S.ansel, at: at('dorrit') }, { text: 'Go home and put the kettle on, in the kitchen', done: false, at: HOME }] },
  { id: 'footbridge', title: 'The bridge with no middle', who: 'Dorrit', main: true, letter: 'The little bridge by the lake has lost its middle, so your post goes the long way round, eleven minutes each way. The planks went down the river and got stuck. There\'s one in the willow roots and one in the reeds, I go past them every single day. If you pulled them out and carried them up to the bridge they\'d fit. I\'m nearly sure they\'d fit.', due: () => S.opening >= 2, begun: () => S.known.includes('footbridge') || PLANKS.some((_, i) => found.has('fb-' + i)), done: () => valley.has('footbridge'), at: () => BRIDGE,
    steps: () => { const laid = [0, 1, 2].filter(i => (explored.tally['fb-laid'] ?? 0) >> i & 1).length, next = PLANKS.findIndex((_, i) => !found.has('fb-' + i) && !((explored.tally['fb-laid'] ?? 0) >> i & 1)), n = PLANKS.filter((_, i) => found.has('fb-' + i) || (explored.tally['fb-laid'] ?? 0) >> i & 1).length
      return [{ text: 'Pull the lost planks out of the river bank', count: `${n} of 3`, done: n === 3, at: next < 0 ? null : { ...PLANKS[next], r: 9 } }, { text: 'Lay the planks in the gaps of the little bridge', count: `${laid} of 3`, done: laid === 3, at: BRIDGE }, { text: 'Talk to Marlow on the bridge, who will tie the ropes', done: false, at: BRIDGE }] } },
  { id: 'order-osric', title: 'Ansel\'s order book', who: 'Bettony', main: true, letter: 'There\'s a bit of paper on the notice board with your house on it, pet, underneath the other three. It\'s Ansel\'s writing. Did anybody take it down? They did not. Go and have a look, it\'s on the green.', due: () => S.opening >= 3, begun: () => gone('paper'), done: () => gone('osric'), at: () => board,
    steps: (): Step[] => [{ text: 'Look under the notices on the board, on the green', done: gone('paper'), at: board }, ...(!gone('paper') ? [] : [{ text: 'Get the key from the jackdaw\'s nest, by the path to the big bridge', done: gone('key'), at: { ...NEST, r: 6 } },
      ...(!gone('key') ? [] : [S.tale.tin ? { text: 'Find what is knocking behind the plaster in your new room', done: gone('tin'), at: HOME } : { text: 'Open one more room in your house: something is knocking behind the plaster', done: gone('tin'), at: HOME }]),
      ...(!gone('tin') ? [] : [{ text: 'Find a moonstone', done: has('moonstone') || made(silver), at: ((p): Spot => ({ x: p.x, z: p.z, r: 40 }))(POIS.find(p => p.name === where()) ?? HOME) }, { text: 'Make something in silver with the moonstone, to hang up: a pendant, earrings, a hairpin or a lock', done: made(silver), at: bench }, { text: 'Give it to Osric. He is on the pier from about eight in the evening', done: false, at: at('osric') }])])] },
  { id: 'order-nettle', title: 'The second order: a ring in jade', who: 'Nettle', main: true, letter: 'I hear that book of his has turned up. If there\'s a page in it with my name on, I never ordered anything. It was jade. It\'s in the hill, at Glimmer Grotto, behind the big crystal, and it won\'t come out for being hit. He used to play it the notes.', due: () => gone('osric') && (ready(c) === 'jade' || gone('jade')), begun: () => gone('jade'), done: () => gone('ring'), at: () => poi('grotto'),
    steps: () => [{ text: 'Play the crystals in Glimmer Grotto back the notes they sing', done: gone('jade'), at: poi('grotto') }, ...(!gone('jade') ? [] : [{ text: 'Make a ring with the jade', done: made(isRing), at: bench }, { text: 'Give the ring to Nettle, or to Fennimore', done: false, at: at('nettle') }])] },
  { id: 'order-isolde', title: 'The third order: a circlet, and a secret', who: 'Bettony', main: true, letter: 'It\'s the last page, pet, the one we all signed. A circlet for Isolde, for the Long Evening, with something white in it, and she\'s not to know. He used white lavender. It comes up white now and then, in a garden bed, if there are daisies next to it. Have you got a bed free?', due: () => gone('ring') && (ready(c) === 'white' || gone('white')), begun: () => gone('white'), done: () => gone('circlet'), at: () => HOME,
    steps: () => [{ text: 'Grow white lavender: plant lavender next to daisies in your garden', done: gone('white') || has('lavender-white'), at: HOME }, ...(!gone('white') ? [] : [{ text: 'Make a circlet with the white lavender woven round it', done: made(forIsolde), at: bench }, { text: 'Show the circlet to any neighbour but Isolde', done: false, at: at('bettony') }])] },
  { id: 'wheel', title: 'The stopped waterwheel', who: 'Nettle', main: true, letter: 'Nothing comes up in my top bed. It\'s the soil. All the same, there\'s a waterwheel on the river just above the big bridge that used to water the lot of us, and it\'s stuck. It\'s got half a tree in it. Somebody could start by pulling the wood out. I\'ve only the two arms.', due: () => valley.has('footbridge') || S.opening >= 3 && c.clock.day >= 3, begun: () => S.known.includes('wheel') || mending.step('wheel') > 0, done: () => valley.has('wheel'), at: () => WHEEL,
    steps: () => { const logs = ['wh-log0', 'wh-log1'].filter(k => found.has(k)).length, push = found.has('wh-push'), set = found.has('wh-jewel'), cut = has(BEARING)
      return [{ text: 'Pull the driftwood out of the channel', count: `${logs} of 2`, done: logs === 2, at: WHEEL }, { text: 'Push the wheel, from the platform beside it', done: push, at: WHEEL }, ...(!push ? [] : [{ text: 'Find an aquamarine: the wheel has no stone to turn on', done: has('aquamarine') || cut || set, at: nearest('aquamarine', WHEEL) }, { text: 'Cut the aquamarine round at your bench, and leave it plain', done: cut || set, at: bench }, { text: 'Set the stone in the middle of the wheel', done: set, at: WHEEL }, { text: 'Wind up the gate to let the river in', done: false, at: WHEEL }])] } },
  { id: 'board', title: 'The notices on the green', who: 'Sable', letter: 'There are three notices on the board on the green. They have been up for some time, and nobody has answered them. Go and read them. You need only take one.', due: () => S.opening >= 3, begun: () => false, done: () => S.done.length > 0 || S.wants.some(w => w.read), at: () => board,
    steps: () => [{ text: 'Read the notice board on the green', done: false, at: board }] },
  { id: 'fountain', title: 'The dry fountain', who: 'Wick', main: true, letter: 'You\'ve seen the, there\'s a fountain on the green, and it doesn\'t go. It\'s only three sluice gates. They\'re at the Aqueduct, up north, past the lake, and they\'re shut, and somebody ought to go and set them right. I\'d come with you, but, sorry.', due: () => valley.has('wheel'), begun: () => S.known.includes('fountain'), done: () => valley.has('fountain'), at: () => FOUNT,
    steps: () => [...(valley.has('wheel') ? [] : [{ text: 'Get the waterwheel turning: it lifts the water', done: false, at: WHEEL }]), { text: 'Set the three sluice gates at the Aqueduct so that the water runs all the way', done: false, at: poi('arches') }] },
]
const status = (p: Plot): LeadStatus => p.done() ? 'done' : p.begun() ? 'open' : S.mail[p.id] ? 'new' : 'hidden'
const active = () => leads.list().some(l => l.state === 'new' || l.state === 'open')
/** Stood in front of it, or heard it from somebody: it needs no letter. */
function known(id: Work) { if (!S.known.includes(id)) S.known.push(id); S.mail[id] ??= Math.floor(c.clock.day); leads.read(id) }
const SITES: [Work, { x: number; z: number }, number][] = [['footbridge', BRIDGE, 15], ['wheel', WHEEL, 12], ['fountain', FOUNT, 6]]

export function setupLeads(ctx: Ctx) {
  c = ctx; hear.known = known
  leads.add({ id: 'workbox', title: 'The box outside your house', who: 'Sable', main: true, status: () => S.opening >= 3 ? 'done' : 'open', at: () => bench, steps: () => [{ text: 'Open the box outside Bramble House and read the letter', done: S.opening > 0, at: bench }, ...(S.opening ? [{ text: 'Make something with the rose quartz at the bench in the box', done: S.opening > 1, at: bench }] : []), ...(S.opening > 1 ? [{ text: 'Put it out to sell on your stall, on the green across the big bridge', done: S.stock.some(Boolean), at: stall }, { text: 'Stay by the stall until somebody buys it', done: false, at: stall }] : [])] })
  for (const p of PLOT) leads.add({ id: p.id, title: p.title, who: p.who, main: p.main, letter: p.letter, status: () => status(p), at: p.at, steps: p.steps })
  const name = (id: string) => PEOPLE.find(p => p.id === id)!.name
  for (const w of WANTS) leads.add({ id: 'want-' + w.key, title: `${name(w.by)}'s notice`, who: name(w.by), letter: w.text, status: () => S.wants.some(q => q.key === w.key && q.read) ? 'open' : 'hidden', at: () => board, steps: () => [{ text: 'Find something that would do, and offer it at the notice board', done: false, at: board }] })
  for (const [id, k] of Object.entries(CALLS)) leads.add({ id: 'call-' + id, title: `Something for ${name(id)}`, who: name(id), letter: k.note, status: () => S.after.done.includes(id) ? 'done' : S.after.open.includes(id) ? 'open' : 'hidden', at: () => at(id), steps: () => { const ok = made(i => { const p = decode(i); return !!p && k.ok(p) }); return [{ text: 'Make it at your bench', done: ok, at: bench }, { text: `Give it to ${name(id)}`, done: false, at: at(id) }] } })
  // when every notice you know of has been answered, the board has new ones
  leads.add({ id: 'board-again', title: 'Fresh notices on the green', who: 'Sable', status: () => S.done.length && S.wants.length && !S.wants.some(w => w.read) ? 'open' : 'hidden', at: () => board, steps: () => [{ text: 'Read the new notices on the board', done: false, at: board }] })
}
let slow = 0
/** The post: one new letter a morning, the main story first, and at once if there is nothing else you could be doing. */
export function leadsTick(ctx: Ctx, dt: number) {
  if ((slow += dt) < 0.5) return; slow = 0; const P = ctx.player.position, D = Math.floor(ctx.clock.day)
  if (ctx.space.id === 'world') for (const [w, q, r] of SITES) if (!valley.has(w) && !S.known.includes(w) && Math.hypot(P.x - q.x, P.z - q.z) < r) known(w)
  const next = PLOT.find(p => !S.mail[p.id] && !p.done() && !p.begun() && p.due()); if (!next || ctx.ui.openPanel) return
  if (next.now || !active() || S.mailDay < D && ctx.clock.hour >= 7) { S.mail[next.id] = D; S.mailDay = D; leads.refresh() }
}
export const leadsTest = { PLOT }
