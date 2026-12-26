/** What you dream. No dream comes back within three weeks, and the day before has a say in it. */
import type { Ctx } from '../core/types.ts'
import { furn, home } from './home.ts'
import { room } from './plan.ts'
const PLAIN = ['You dreamt of a very long staircase with excellent carpet.', 'You dreamt the lake was tea. It was fine.', 'No dreams. Just a good, thick dark.', 'You dreamt somebody returned your umbrella.', 'You dreamt you were late, then remembered for what: nothing.', 'You dreamt in the key of F.',
  'You dreamt of a door you had never noticed. Behind it, more towels.', 'You dreamt you could fly, but only at the height of a table.', 'You dreamt the moon asked for directions.', 'You dreamt you were a very respected lamp.', 'You dreamt the wallpaper was growing. It asked to be watered.', 'You dreamt of a train that stopped wherever there was cake.',
  'You dreamt you had a twin who was better at folding.', 'You dreamt the stairs went up on the way down.', 'You dreamt it snowed feathers, and nobody was cross.', 'You dreamt of a letter. It said "Yes, exactly".', 'You dreamt you won a prize for sitting.', 'You dreamt the furniture went for a walk. It came back happier.',
  'You dreamt of the sea, folded up small and kept in a drawer.', 'You dreamt you knew the names of all the clouds. Most were Susan.', 'You dreamt a very small king gave you his seat.', 'You dreamt the rain was reading aloud.', 'You dreamt your shadow took the day off.', 'You dreamt of a shop that sold only Tuesdays.',
  'You dreamt you were a hill. People were kind about it.', 'You dreamt you understood owls. It was mostly complaints.', 'You dreamt of an orchestra of kettles, slightly flat.', 'You dreamt you had forgotten your tail and had to go back for it.']
/** `$` is the thing or the person it was about. */
const ABOUT: Record<string, string[]> = {
  'mend:footbridge': ['You dreamt you crossed a bridge, and it said thank you.'], 'mend:wheel': ['You dreamt of the waterwheel. You were a drop of water, and very busy.'], 'mend:mill': ['You dreamt the mill turned all night and ground out small white clouds.'], 'mend:fountain': ['You dreamt the fountain told a joke. It took a while to come back down.'],
  'mend:lost': ['You dreamt Barnaby was found again, and again, and each time there was soup.'], 'mend:lamps': ['You dreamt the lamps along the lane walked you home.'], 'mend:bell': ['You dreamt the bell struck thirteen and everyone took the extra hour in bed.'], 'mend:evening': ['You dreamt the evening went on, and somebody had saved you a chair.'],
  talk: ['You dreamt $ came to tea and brought a chair.', 'You dreamt you and $ were moving a piano. Neither of you asked why.', 'You dreamt $ was explaining something important in Fish.', 'You dreamt $ had your face, and wore it better.', 'You dreamt of a long table with $ at the far end, waving a spoon.', 'You dreamt $ ran a railway. The trains were all early.'],
  bread: ['You dreamt the loaf rose until you were living in it.', 'You dreamt of crust. That was all. It was enough.', 'You dreamt a loaf knocked at the door and you both apologised.'], tea: ['You dreamt the kettle learned a second note.', 'You dreamt of a cup with no bottom. Very good value.'],
  gem: ['You dreamt a stone blinked first.', 'You dreamt you mined a tooth out of the moon and put it back.', 'You dreamt of a cave with a light left on for you.'], sale: ['You dreamt every customer paid in compliments. Rent was awkward.', 'You dreamt you sold the moon, and had to go up and wrap it.', 'You dreamt of a till that purred.'],
  craft: ['You dreamt you made a ring so small only an ant could be engaged.', 'You dreamt you set a drop of rain in silver, and it stayed.', 'You dreamt your hands went on working. You let them.'], crop: ['You dreamt you were planted, watered and left in peace.', 'You dreamt the carrots pulled you up.', 'You dreamt of rows and rows, all of them asleep.'],
  room: ['You dreamt the $ had another $ inside it.', 'You dreamt you got lost in the $. Somebody had left you sandwiches.'], thing: ['You dreamt the $ had been there first, and you were the new thing.', 'You dreamt you asked the $ how it was settling in.'], place: ['You dreamt of $, but with better chairs.', 'You dreamt you were back at $, and it had been expecting you.'],
}
let ctx: Ctx, had: Record<string, number> = {}, day: [string, string][] = []
/** Something worth dreaming about. Later things push out earlier ones of the same kind. */
const note = (k: string, about = '') => { day = day.filter(d => d[0] !== k); day.push([k, about]) }
export function dreamsSetup(c: Ctx) {
  ctx = c; const E = c.events, low = (s: string) => s.toLowerCase()
  E.on('valley:mend', d => { if (d.on) note('mend:' + d.id) }); E.on('talk', d => note('talk', d.who)); E.on('sale', () => note('sale')); E.on('craft', () => note('craft')); E.on('crop:harvest', () => note('crop')); E.on('item:add', d => { if (d.from && /^bread/.test(d.id)) note('bread'); else if (d.from && c.items.has(d.id) && c.items.get(d.id).category === 'gem') note('gem') })
  E.on('poi:discover', d => note('place', d.name)); E.on('house:expand', d => note('room', low(room(d.room as never).name))); E.on('house:place', d => { const f = home.items.find(p => p.id === d.id); if (f && !f.id.startsWith('photo-frame')) note('thing', low(furn(f).name)) })
  c.save.slice<{ had: typeof had; day: typeof day }>('dreams', { save: () => ({ had, day }), load: d => { had = d.had ?? {}; day = d.day ?? [] } })
}
export const steeped = () => note('tea')
const WEEKS3 = 21, rare = (k: string) => k.startsWith('mend:')
/** Tonight's. What was mended comes first; otherwise most nights are about the day, and some are about nothing. */
export function dream(): string {
  const now = ctx.clock.day, ok = (t: string) => now - (had[t] ?? -99) > WEEKS3, about = day.flatMap(([k, a]) => (ABOUT[k] ?? []).filter(ok).map(t => ({ k, t, a }))), big = about.filter(d => rare(d.k)), pick = <T>(l: T[]) => l[Math.random() * l.length | 0], kinds = [...new Set(about.map(d => d.k))]
  const k = pick(kinds), d = big.length ? pick(big) : about.length && Math.random() < 0.7 ? pick(about.filter(q => q.k === k)) : null, plain = PLAIN.filter(ok), t = d?.t ?? (plain.length ? pick(plain) : [...PLAIN].sort((a, b) => had[a] - had[b])[0])
  had[t] = now; day = []; return t.replaceAll('$', d?.a ?? '')
}
