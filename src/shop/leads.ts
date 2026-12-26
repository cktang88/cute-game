/** What there is to do, where it starts and what comes next, for everything the shop stream tells (docs/refs/guidance.md). Steps and places are read off the story itself; all that is kept is the day each letter came. */
import { nestAt } from '../explore/state.ts'
import type { Ctx } from '../core/types.ts'
import { leads, type LeadStatus, type Spot, type Step } from '../core/leads.ts'
import { valley, type Work } from '../core/valley.ts'
import { found, state as explored } from '../explore/state.ts'
import { mending } from '../explore/mend.ts'
import { lanes, posts } from '../explore/lanes.ts'
import { helping } from '../explore/site.ts'
import { wheelSpot } from '../explore/places/wheel.ts'
import { seamList } from '../gather/seams.ts'
import { heightAt, POIS } from '../world/layout.ts'
import { CALLS } from './after.ts'
import { tinAt, fits, forIsolde, isRing, ready, where } from './ansel.ts'
import { body } from './folk.ts'
import { decode } from './jewelry/spec.ts'
import { BOX } from './opening.ts'
import { PEOPLE } from './people/index.ts'
import { did, rolling, S } from './state.ts'
import { FIRST, firstRoom } from '../house/rooms.ts'
import { room, SPOTS, type RoomId } from '../house/plan.ts'
import { STALL } from './trade.ts'
import { BOARD, WANTS } from './wants.ts'
import { talking } from './talk.ts'
import { eveningOn } from './evening.ts'
import { DANCE } from '../explore/places/village.ts'
import { left, lostDue, SHEETS, TREE } from './lost.ts'
import { LETTER } from './people/lost.ts'
import { BEARING, BELL, FOUNT, hear, MILL, WHEEL } from './works.ts'

let c: Ctx
/** In front of a neighbour who is indoors: from when they are out again. */
const HOUR = (h: number) => `${Math.floor(h)}:${h % 1 ? String(Math.round(h % 1 * 60)).padStart(2, '0') : '00'}`
const out = (id: string): string | undefined => { const b = body(id); if (!b.inside) return; const h = c.clock.hour, s = b.v.day.filter(q => q.do !== 'home' && q.at !== 'home'), n = s.find(q => q.h > h) ?? s[0]; return n && n.h > 0 ? `after ${HOUR(n.h)}` : undefined }
/** A room of the house, for a mark that leads right into it. */
const inside = (id: RoomId, r = 0): Spot => { const q = room(id); return { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, space: 'house', ...(r ? { r } : {}) } }
/** What the next room at home still wants, while it cannot be paid for. */
const lacking = () => { const n = FIRST - c.inventory.petals; return firstRoom() && n > 0 ? `${n} petals short. The stall, a notice, or Nettle.` : undefined }
const poi = (id: string, r = 0): Spot => { const p = POIS.find(q => q.id === id)!; return r ? { x: p.x, z: p.z, r } : { x: p.x, z: p.z } }
const BRIDGE = { x: 60.5, z: 12.5 }, NEST = nestAt, HOME = { x: -8, z: 62 }, bench = { x: BOX.x, z: BOX.z }, board = { x: BOARD.x, z: BOARD.z }, stall = { x: STALL.x, z: STALL.z }
/** Where the river left the planks, as explore numbers them. */
/** The pages of the poem, each where it lies. */
const SHEET = ['White paper under a cup, by the kettle', 'White paper in the rope of the little bridge', 'White paper stuck to a reed, by the water', 'White paper lying in the grass']
const PLANKS = [{ x: 53.2, z: 39.6 }, { x: 34.2, z: 68 }, { x: 37.3, z: 87.4 }]
/** Somebody who walks about: to the nearest two metres, so that the maps are not redrawn all day. Indoors, their door. */
const at = (id: string): Spot => { const b = body(id), p = b.inside ? b.v.home : b.pos; return { x: Math.round(p.x / 2) * 2, z: Math.round(p.z / 2) * 2 } }
const gone = (k: typeof S.tale.done[number]) => S.tale.done.includes(k), has = (id: string) => c.inventory.count(id) > 0, made = (ok: (id: string) => boolean) => c.inventory.all().some(i => ok(i.id)), silver = (id: string) => fits(decode(id))
const nearest = (gem: string, to: { x: number; z: number }): Spot => { let b = poi('pier', 30), d = 1e9; for (const s of seamList) if (s.gem === gem) { const q = Math.hypot(s.x - to.x, s.z - to.z); if (q < d) { d = q; b = { x: s.x, z: s.z, r: 14, look: { item: gem, say: 'Its colour shows in the clefts of a grey rock, knee high' } } } } return b }

/** The bell hangs 25 m up: from below the way is the foot of the stair, not the wall. */
const loft = (): Spot => { const g = heightAt(BELL.x, BELL.z); return c.player.position.y > g + 1.6 ? { x: BELL.x, z: BELL.z, y: g + 25 } : { x: BELL.x + 1.4, z: BELL.z + 3.1 } }
/** The moonstones about the place the order book names. */
const pale = (): Spot => { const p = POIS.find(p => p.name === where()) ?? HOME; let b: (typeof seamList)[number] | null = null, d = 1e9; for (const s of seamList) if (s.gem === 'moonstone' && c.clock.day >= s.back) { const q = Math.hypot(s.x - p.x, s.z - p.z); if (q < d) { d = q; b = s } } const on = b && d < 60 /* round the rock itself: the middle of the place lies inside the hill */; return { x: on ? b!.x : p.x, z: on ? b!.z : p.z, r: on ? 16 : 40, look: { item: 'moonstone', say: 'Milky pebbles, white and blue, in a grey rock knee high', at: b ? { x: b.x, z: b.z } : undefined } } }
/** Where explore put something, or near enough. */
const site = (id: string, or: Spot): Spot => { const s = helping.sites.find(q => q.id === id); return s ? { x: s.x, z: s.z } : or }
const tally = (k: string) => explored.tally[k] ?? 0
/** The nearest end of the nearest lane that is still dark. */
/** The nearest lamp still dark along the lanes. */
const darkLane = (): Spot => { const P = c.player.position; let b: Spot = HOME, d = 1e9; for (const p of posts) if (p.lane && !lanes[p.lane].lit && !p.lamp.on) { const q = Math.hypot(P.x - p.x, P.z - p.z); if (q < d) { d = q; b = { x: p.x, z: p.z } } } return b }

const slept = () => S.did.includes('slept')
interface Plot { id: string; title: string; who: string; letter?: string; main?: boolean; /** its letter may be sent */ due(): boolean; begun(): boolean; done(): boolean; at(): Spot | null; steps(): Step[]; /** does not wait for a morning */ now?: true }
/** In the order they are sent. */
const PLOT: Plot[] = [
  { id: 'evening', title: 'The Long Evening', who: 'Tilly', main: true, now: true, letter: 'The lanterns go up on the green tonight. Come when they are lit, after half past six. I will be there early. I am always early.', due: () => gone('circlet') && ready(c) === 'evening', begun: () => false, done: () => gone('evening'), at: () => ({ x: DANCE.x, z: DANCE.z }),
    steps: () => [{ text: eveningOn() ? 'Stay for the dance on the green' : 'Go to the green after 18:30', done: false }] },
  { id: 'kettle', title: 'A letter from Ansel', who: 'Dorrit', main: true, now: true, letter: 'I\'ve got a letter for you, and it\'s from *him*, and I haven\'t held it up to the light. I haven\'t. Come and find me and I\'ll put it in your hand.', due: () => gone('evening') && ready(c) === 'kettle', begun: () => !!S.ansel, done: () => gone('kettle'), at: () => HOME,
    steps: () => [{ text: 'Get the letter from Dorrit', count: S.ansel ? undefined : out('dorrit'), done: !!S.ansel, at: at('dorrit') }, { text: 'Put the kettle on at home', done: false, at: inside('kitchen') }] },
  { id: 'lost', title: 'Barnaby has not come home', who: 'Bettony', main: true, now: true, letter: LETTER, due: () => lostDue() && !eveningOn() && ready(c) !== 'evening' && ready(c) !== 'kettle', begun: () => S.mail.lost !== undefined && (S.lost.pages.length > 0 || S.lost.found), done: () => valley.has('lost'), at: () => S.lost.found ? BRIDGE : S.lost.pages.length > 3 ? { ...TREE, r: 30 } : SHEETS[0],
    steps: () => { const l = S.lost, next = SHEETS.findIndex((_, i) => !l.pages.includes(i)); return [{ text: 'Look for Barnaby at the Terraces', done: l.pages.includes(0) || l.pages.length > 1, at: { ...SHEETS[0], r: 8, look: { say: SHEET[0] } } }, { text: 'Follow the pages of his poem', count: `${l.pages.length} of 4`, done: next < 0, at: next < 0 ? null : { ...SHEETS[next], r: 12, look: { say: SHEET[next] } } }, { text: 'Find him at the Fallen Giant', done: l.found, at: { ...TREE, r: 16, look: { say: 'He sits among the roots, low down. Listen for him' } } }, left() ? { text: 'Go back for Barnaby', done: false, at: left()! } : { text: 'Walk him slowly to the bridge', done: false, at: BRIDGE }] } },
  { id: 'home', title: 'Your own front door', who: 'Dorrit', now: true, letter: 'The letterbox by your gate, that\'s yours, and when there\'s something in it I put the flag up, so if you see the flag, that was me.\nHave you been in your house yet? It gets dark, and you\'ve got a bed. You lie down in it and then it\'s morning. I timed it, it takes no time at all.\nAnd if you get in and it isn\'t the one you wanted, there are four, and they\'re all yours, I\'ve got four addresses for you. There\'s a post by the gate that changes them over. I just knock at whichever one it is.', due: () => c.clock.day < 3 && !slept() && S.opening >= 1 && c.clock.hour > 17.5, begun: () => false, done: slept, at: () => HOME,
    steps: () => [{ text: 'Go in at your front door', done: S.did.includes('indoors'), at: HOME }, { text: 'Sleep in your bed', done: false, at: inside('bedroom') }] },
  { id: 'footbridge', title: 'A bridge with no middle', who: 'Dorrit', main: true, letter: 'The little bridge by the lake has lost its middle, so your post goes the long way round, eleven minutes each way.\nThe planks went down the river and got stuck. There\'s one in the willow roots, and one in the reeds, and one right down by the big bridge, I go past them every single day.\nIf you pulled them out and carried them up to the bridge they\'d fit. I\'m nearly sure they\'d fit.', due: () => S.opening >= 2 || rolling(), begun: () => S.known.includes('footbridge') || PLANKS.some((_, i) => found.has('fb-' + i)), done: () => valley.has('footbridge'), at: () => BRIDGE,
    steps: () => { const laid = [0, 1, 2].filter(i => (explored.tally['fb-laid'] ?? 0) >> i & 1).length, P = c.player.position, next = [0, 1, 2].filter(i => !found.has('fb-' + i) && !((explored.tally['fb-laid'] ?? 0) >> i & 1)).sort((a, b) => Math.hypot(PLANKS[a].x - P.x, PLANKS[a].z - P.z) - Math.hypot(PLANKS[b].x - P.x, PLANKS[b].z - P.z))[0] ?? -1 /* the nearest that is left */, n = PLANKS.filter((_, i) => found.has('fb-' + i) || (explored.tally['fb-laid'] ?? 0) >> i & 1).length
      return [{ text: 'Pull planks from the river bank', count: `${n} of 3`, done: n === 3, at: next < 0 ? null : { ...PLANKS[next], r: 9, look: { say: `A long pale plank at the water's edge, ${['among willow roots', 'in the reeds', 'by the big bridge'][next]}` } } }, { text: 'Lay the planks in the bridge', count: `${laid} of 3`, done: laid === 3, at: BRIDGE }, { text: 'Talk to Marlow on the bridge', done: false, at: body('marlow').inside ? BRIDGE : { ...at('marlow'), y: Math.round(body('marlow').pos.y) } }] } },
  { id: 'order-osric', title: 'Ansel\'s order book', who: 'Bettony', main: true, letter: 'There\'s a bit of paper on the notice board with your house on it, pet, underneath the other three. It\'s Ansel\'s writing. Did anybody take it down? They did not.\nGo and have a look, it\'s on the green.', due: () => rolling(), begun: () => gone('paper'), done: () => gone('osric'), at: () => board,
    steps: (): Step[] => [{ text: 'Look under the notices', done: gone('paper'), at: board }, ...(!gone('paper') ? [] : [{ text: 'Take the key from the nest', done: gone('key'), at: NEST },
      ...(!gone('key') ? [] : [S.tale.tin ? { text: 'Try the small key on the old tin', done: gone('tin'), at: tinAt() ?? { ...inside(S.tale.tin as RoomId), r: 3, look: { say: 'A green tin on the floor of the room you opened, by the wall' } } } : { text: 'Find the tin: open one more room', done: gone('tin'), at: { ...SPOTS.cellarDoor, space: 'house', look: { say: 'The key fits a tin, not a door. It is behind the plaster in there' } }, short: lacking() }]),
      ...(!gone('tin') ? [] : [{ text: 'Find a moonstone, milky blue', done: has('moonstone') || made(silver), at: pale() }, { text: 'Make a silver moonstone pendant', done: made(silver), at: bench }, { text: 'Give it to Osric', count: out('osric'), done: false, at: at('osric') }])])] },
  { id: 'order-nettle', title: 'A ring in jade', who: 'Nettle', main: true, letter: 'I hear that book of his has turned up. If there\'s a page in it with my name on, I never ordered anything.\nIt was jade. It\'s in the hill, at Glimmer Grotto, behind the big crystal, and it won\'t come out for being hit. He used to play it the notes.', due: () => gone('osric') && (ready(c) === 'jade' || gone('jade')), begun: () => gone('jade'), done: () => gone('ring'), at: () => poi('grotto'),
    steps: () => [{ text: 'Play the Grotto its own notes', done: gone('jade'), at: poi('grotto') }, ...(!gone('jade') ? [] : [{ text: 'Make a ring with the jade', done: made(isRing), at: bench }, { text: 'Give it to Nettle or Fennimore', done: false, at: at('nettle') }])] },
  { id: 'order-isolde', title: 'A circlet, and a secret', who: 'Bettony', main: true, letter: 'It\'s the last page, pet, the one we all signed. A circlet for Isolde, for the Long Evening, with something white in it, and she\'s not to know.\nHe used white lavender. It comes up white now and then, in a garden bed, if there are daisies next to it. Have you got a bed free?', due: () => gone('ring') && (ready(c) === 'white' || gone('white')), begun: () => gone('white'), done: () => gone('circlet'), at: () => HOME,
    steps: () => [{ text: 'Grow lavender next to daisies', done: has('lavender-white') || gone('white') && made(forIsolde) /* sold or given away: another one grows */, at: HOME }, ...(!gone('white') ? [] : [{ text: 'Weave the white into a circlet', done: made(forIsolde), at: bench }, { text: 'Show anybody but Isolde', done: false, at: at('bettony') }])] },
  { id: 'wheel', title: 'The stopped waterwheel', who: 'Nettle', main: true, letter: 'Nothing stays up in my top bed. It has a look and lies down again. It\'s the soil.\nAll the same, there\'s a waterwheel on the river just above the big bridge that used to water the lot of us, and it\'s stuck. It\'s got half a tree in it.\nSomebody could start by pulling the wood out. I\'ve only the two arms.', due: () => valley.has('footbridge') || rolling() && c.clock.day >= 3, begun: () => S.known.includes('wheel') || mending.step('wheel') > 0, done: () => valley.has('wheel'), at: () => WHEEL,
    steps: () => { const logs = ['wh-log0', 'wh-log1'].filter(k => found.has(k)).length, push = found.has('wh-push'), set = found.has('wh-jewel'), cut = has(BEARING)
      return [{ text: 'Unblock the channel at the wheel', count: `${logs} of 2`, done: logs === 2, at: wheelSpot(c.player.position, 'log') }, { text: 'Push the wheel from the platform', done: push, at: wheelSpot(c.player.position, 'axle') }, ...(!push ? [] : [{ text: 'Find an aquamarine for the wheel', done: has('aquamarine') || cut || set, at: nearest('aquamarine', WHEEL) }, { text: 'Cut it round at the workbox', done: cut || set, at: bench }, { text: 'Set the stone in the wheel', done: set, at: wheelSpot(c.player.position, 'axle') }, { text: 'Wind up the gate', done: false, at: wheelSpot(c.player.position, 'gate') }])] } },
  { id: 'board', title: 'Three notices', who: 'Sable', letter: 'There are three notices on the board on the green. They have been up for some time, and nobody has answered them.\nGo and read them. You need only take one.', due: () => rolling(), begun: () => false, done: () => S.done.length > 0 || S.wants.some(w => w.read), at: () => board,
    steps: () => [{ text: 'Read the notice board', done: false, at: board }] },
  { id: 'fountain', title: 'The dry fountain', who: 'Wick', main: true, letter: 'You\'ve seen the, there\'s a fountain on the green, and it doesn\'t go.\nIt\'s only three sluice gates. They\'re at the Aqueduct, up north, past the lake, and they\'re shut, and it wants somebody to raise the right ones until the water gets all the way along. I\'d come with you, but, sorry.', due: () => valley.has('wheel'), begun: () => S.known.includes('fountain'), done: () => valley.has('fountain'), at: () => FOUNT,
    steps: () => [...(valley.has('wheel') ? [] : [{ text: 'Get the waterwheel turning', done: false, at: WHEEL }]), { text: 'Set the three sluice gates', done: false, at: poi('arches') }] },
  { id: 'mill', title: 'No wind at the mill', who: 'Bettony', main: true, letter: 'Tilly says there\'s no wind again today, pet, and I\'ve had to put a jar on this letter to write it.\nGo up to the mill and look at it, would you, and then talk to her? She might say it to you. You\'re new. The rest of us have been agreeing with her for seven years, and I don\'t think any of us knows how to stop.', due: () => valley.has('fountain'), begun: () => S.known.includes('mill'), done: () => valley.has('mill'), at: () => MILL,
    steps: () => { const n = mending.step('mill'), cloth = S.did.includes('w-mi-cloth') || n > 0, up = Math.min(4, n); return [{ text: 'Talk to Tilly about the wind', count: out('tilly'), done: cloth || S.did.includes('w-mi-t1'), at: at('tilly') }, { text: 'Ask Isolde what is in her trunk', count: out('isolde'), done: cloth, at: at('isolde') }, { text: 'Hang the sails on the mill', count: `${up} of 4`, done: up === 4, at: MILL }, { text: 'Turn the mill to face the wind', done: n > 4, at: MILL }, { text: 'Let off the brake', done: false, at: MILL }] } },
  { id: 'bell', title: 'A bell on a quilt', who: 'Sable', main: true, letter: 'This village has a bell for mist. On the night that Barnaby was out, it did not ring, and I went up the belfry to ask it why.\nIt is on the floor. It has been laid on a quilt, and somebody has tucked in the corners.\nI have asked Wick. He told me that he was mending a hinge. He was not near a hinge. I believe that he would sooner tell you.', due: () => valley.has('lost'), begun: () => S.known.includes('bell') || mending.step('bell') > 0, done: () => valley.has('bell'), at: () => BELL,
    steps: () => { const note = !!tally('be-note'), hour = !!tally('be-hour'), up = Math.min(3, tally('be-up')); return [{ text: 'Talk to Wick about the bell', count: out('wick'), done: S.did.includes('w-be-w1') || mending.step('bell') > 0, at: at('wick') },
      ...(note || found.has('stones') ? [] : [{ text: 'Play the Listening Stones', done: false, at: poi('stones') }]), { text: 'Take the fork from the Stones', done: note, at: site('bell-note', poi('stones')) },
      ...(hour || found.has('sundial') ? [] : [{ text: 'Try the sundial at sunset', done: false, at: site('sundial', poi('overlook')) }]), { text: 'Take the hour from the sundial', done: hour, at: site('bell-hour', poi('overlook')) },
      { text: 'Pull the bell up to its hook', count: `${up} of 3`, done: up === 3, at: loft() }, { text: 'Tune the bell to the fork', done: !!tally('be-tuned'), at: loft() }, { text: 'Set the bell going', done: false, at: loft() }] } },
  { id: 'lamps', title: 'The dark lanes', who: 'Osric', main: true, letter: 'You will forgive a letter. I could tell you this on the pier, but I find that I never do.\nOn the night of the mist I could see from my bench as far as the fourth lantern, and after that nothing whatever, all the way to the mill. There are lamps along the lanes. There is one by your own gate. You will not have noticed, because they are out.\nI should like to tell somebody why. I am on the pier most evenings.', due: () => valley.has('bell'), begun: () => S.known.includes('lamps') || mending.step('lamps') > 0, done: () => valley.has('lamps'), at: () => at('osric'),
    steps: () => { const glass = !!tally('lm-glass'), jar = !!tally('lm-flies'), n = Object.values(lanes).filter(l => l.lit).length; return [{ text: 'Talk to Osric about the lamps', count: out('osric'), done: S.did.includes('w-la-o1'), at: at('osric') },
      ...(glass || found.has('grotto') ? [] : [{ text: 'Play the Grotto its own notes', done: false, at: poi('grotto') }]), { text: 'Take the lamp glass at the Grotto', done: glass, at: site('lampglass', poi('grotto')) },
      ...(jar || found.has('frogs') ? [] : [{ text: 'Drum with the frogs after 18:00', done: false, at: site('frogs', poi('mushrooms')) }]), { text: 'Hold out the jar after 18:00', done: jar, at: site('lampjar', poi('mushrooms')) },
      { text: 'Walk the dark lanes with the jar', count: `${n} of 3`, done: false, at: darkLane(), short: c.clock.hour >= 18 || c.clock.hour < 5 ? undefined : 'Fireflies sleep until 18:00.' }] } },
]
/** For letters that other folders write: they wait their turn in the same post, after ours. The lead itself is theirs to add; it is 'new' once `sent` is true. */
const later: { id: string; due(): boolean }[] = []
export const queue = (id: string, due: () => boolean) => { later.push({ id, due }) }
export const sent = (id: string) => S.mail[id] !== undefined
const status = (p: Plot): LeadStatus => p.done() ? 'done' : p.begun() ? 'open' : S.mail[p.id] ? 'new' : 'hidden'
/** something of the main story under way, apart from the workbox, which nobody has to open */
const active = () => leads.list().some(l => l.main && l.id !== 'workbox' && (l.state === 'new' || l.state === 'open'))
/** Stood in front of it, or heard it from somebody: it needs no letter. */
function known(id: Work) { if (!S.known.includes(id)) S.known.push(id); S.mail[id] ??= Math.floor(c.clock.day); leads.read(id); if (leads.now?.id === 'workbox' && !S.opening) leads.propose(id, true) /* a box nobody opens does not stand in front of it */ }
const SITES: [Work, { x: number; z: number }, number][] = [['footbridge', BRIDGE, 15], ['wheel', WHEEL, 12], ['fountain', FOUNT, 6], ['mill', MILL, 13]]

/** One to sell, in the bag or on the stall. */
const jewels = () => S.stock.some(s => s?.id.startsWith('jw_')) || c.inventory.all().some(i => i.id.startsWith('jw_'))
export function setupLeads(ctx: Ctx) {
  c = ctx; hear.known = known
  leads.add({ id: 'workbox', title: 'The box by your door', who: 'Sable', main: true, status: () => S.opening >= 3 ? 'done' : 'open', at: () => bench, steps: () => [{ text: 'Open the box and read the letter', done: S.opening > 0, at: bench }, ...(S.opening ? [{ text: 'Make something with the quartz', done: S.opening > 1, at: bench }] : []), ...(S.opening > 1 ? [...(!jewels() ? [{ text: 'Make another piece to sell', done: false, at: bench }] : []), { text: 'Put it out on your stall', done: S.stock.some(s => s?.id.startsWith('jw_')), at: stall }, { text: 'Wait at the stall for a buyer', done: false, at: stall }] : [])] })
  for (const p of PLOT) leads.add({ id: p.id, title: p.title, who: p.who, main: p.main, urgent: p.now, letter: p.letter, status: () => status(p), at: p.at, steps: p.steps })
  const name = (id: string) => PEOPLE.find(p => p.id === id)!.name
  for (const w of WANTS) leads.add({ id: 'want-' + w.key, title: `${name(w.by)}'s notice`, who: name(w.by), letter: w.text, status: () => S.opening >= 3 && S.wants.some(q => q.key === w.key && q.read) ? 'open' : 'hidden', at: () => board, steps: () => [{ text: 'Offer something at the board', done: false, at: board }] })
  for (const [id, k] of Object.entries(CALLS)) leads.add({ id: 'call-' + id, title: `Something for ${name(id)}`, who: name(id), letter: k.note, status: () => S.after.done.includes(id) ? 'done' : S.after.open.includes(id) ? 'open' : 'hidden', at: () => at(id), steps: () => { const ok = made(i => { const p = decode(i); return !!p && k.ok(p) }); return [{ text: 'Make it at the workbox', done: ok, at: bench }, { text: `Give it to ${name(id)}`, count: out(id), done: false, at: at(id) }] } })
  leads.add({ id: 'empty-homes', urgent: true, title: 'Three empty houses', who: 'Sable', letter: 'You have four houses. You live in one. The other three are standing empty, which is not an offence. I looked.\nYou may move into any of them, today or any other day, and back again. It costs nothing. I checked whether it should.\nYour things come along or stay where they are, as you prefer. The button is below. I asked for it to be plain.', status: () => S.did.includes('homes-seen') ? sent('empty-homes') ? 'done' : 'hidden' : sent('empty-homes') ? 'new' : 'hidden', at: () => null, steps: () => [{ text: 'Look at the other three: Move house, at home or by your front door', done: false }], act: { label: 'Move house', run: () => void import('../house/homes.ts').then(m => m.openHomes(c)) } })
  // when every notice you know of has been answered, the board has new ones
  leads.add({ id: 'board-again', title: 'Fresh notices', who: 'Sable', status: () => S.done.length && S.wants.length && !S.wants.some(w => w.read) ? 'open' : 'hidden', at: () => board, steps: () => [{ text: 'Read the notice board', done: false, at: board }] })
}
let slow = 0, sentAt = -1e9, /** the hour when last seen indoors: a jump of several is a night's sleep */ lay = 0
/** The post: one new letter a morning, the main story first, and at once if there is nothing else you could be doing. */
let first = false
/** Somebody's first day is over after the second: it goes back into the drawer by itself, unless you had picked it yourself. (The lead is gather's, src/gather/guide.ts.) */
function firstDay() { const L = leads.get('garden'); if (!L || first) return; first = true; leads.add({ ...L, status: () => { const s = L.status(); return s !== 'done' && c.clock.day >= 3 && !(leads.now?.id === 'garden' && !leads.auto) ? 'hidden' : s } }) }
export function leadsTick(ctx: Ctx, dt: number) {
  firstDay()
  if (ctx.space.id === 'house') { if (!S.did.includes('indoors')) did('indoors'); const T = ctx.clock.day * 24 + ctx.clock.hour; if (!slept() && T - lay > 3 && lay > 0) did('slept'); lay = T } else lay = 0
  if ((slow += dt) < 0.5) return; slow = 0; const P = ctx.player.position, D = Math.floor(ctx.clock.day)
  if (ctx.space.id === 'world') for (const [w, q, r] of SITES) if (!valley.has(w) && !S.known.includes(w) && Math.hypot(P.x - q.x, P.z - q.z) < r) known(w)
  if (leads.now?.id === 'workbox' && leads.auto && (!S.opening || D >= 3 /* opened and left lying */)) { const o = leads.list().find(l => l.main && l.id !== 'workbox' && l.state !== 'done'); if (o) leads.propose(o.id, true) } // you may still choose the box yourself
  if (D >= 3 && ctx.clock.hour >= 10 && slept() && !sent('empty-homes') && !S.did.includes('homes-seen') && !ctx.ui.openPanel && !talking()) S.mail['empty-homes'] = D // beside the morning's post, not instead of it
  const next: { id: string; now?: true } | undefined = PLOT.find(p => !S.mail[p.id] && !p.done() && !p.begun() && p.due()) ?? later.find(q => !sent(q.id) && q.due()); if (!next || ctx.ui.openPanel || talking()) return
  if (next.now || !active() || (PLOT.some(p => p.id === next.id) ? S.plotDay ?? 0 : S.mailDay) < D && ctx.clock.hour >= 7 /* a letter from the café or the bakery does not use up the story's turn */ || ctx.time - sentAt > 300 && !leads.list('new').some(l => l.unread)) { sentAt = ctx.time; S.mail[next.id] = D; S.mailDay = D; if (PLOT.some(p => p.id === next.id)) S.plotDay = D; leads.refresh(); if (!S.opening && leads.now?.id === 'workbox' && PLOT.some(p => p.id === next.id && p.main)) leads.propose(next.id, true) /* a box nobody opens does not stand in front of the story */ }
}
export const leadsTest = { PLOT }
