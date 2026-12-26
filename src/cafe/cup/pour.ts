import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { C } from '../state.ts'
import { handAt, lengthOf, type Pattern } from './hands.ts'
import type { Pour } from './sim.ts'
import { BOOK, Guide, openBook, page } from './book.ts'

/** What came before: how the shot was pulled and the milk steamed. Perfect unless somebody made them by hand. */
export interface Made { /** -0.4 pale .. 0.4 dark crema */ dark: number; /** 0 thin .. 0.5 silk .. 1 stiff */ foam: number; froth?: number; matcha?: boolean; /** hot milk in the cup, and honey in the jug */ honey?: boolean }
export interface Poured { name: string; note: string; img: string ; /** false if it was done for you */ own?: boolean }
interface Did { white: number; turns: number; drops: number; pulled: boolean; /** how far the hand backed away while it wiggled */ back: number; /** how far it still drew, lying low, after the line */ after: number }
/** Says what it is from how it was poured, never how good it is. */
function nameIt(g: Did): [string, string] {
  if (g.white < 0.25) return ['Plain and brown', 'Nothing on top. It tastes the same, and some people prefer not to be drawn at.']
  if (g.pulled && g.after > 0.6) return ['A swan', 'Or a question mark that learned to swim.']
  if (g.drops >= 3 && g.pulled) return ['A tulip', 'One petal behind another, all leaning the same way.']
  if (g.turns >= 4 && g.pulled && g.back > 0.3) return ['A fern', 'It was not there a moment ago, and now it has leaves.']
  if (g.turns >= 2.5 && g.pulled && g.drops < 3) return ['A layered heart', 'It has been through a few things, and shows them.']
  if (g.turns >= 4) return g.pulled ? ['A shell', 'Ribs and rings, like something the tide left.'] : ['Ripples', 'As if somebody had dropped a very small stone in it.']
  if (g.drops >= 2) return g.pulled ? ['A tulip', 'One petal behind another, all leaning the same way.'] : ['Three moons', 'Stacked, which moons do not usually allow.']
  if (g.pulled) return ['A heart', ['Whoever gets this one may read something into it.', 'A little to one side, where most hearts are.', 'It will be gone in three mouthfuls. It was there, though.', 'Wide at the top, and it knows where it is going.'][C.poured % 4]]
  return ['A moon', 'Round, and quite sure of itself.']
}
/** Honey on hot milk. */
function honeyed(g: Did): [string, string] {
  if (g.white < 0.2) return ['Hot milk', 'Only milk, and warm. Some nights that is the whole of it.']
  const [n] = nameIt(g); return [n === 'Plain and brown' ? 'Milk and honey' : `${n}, in honey`, g.white < 1.2 ? 'It is going under already. Drink it, or watch it.' : 'By the time it reaches the table, it will mostly be a warm colour.']
}
const nil = (): Did => ({ white: 0, turns: 0, drops: 0, pulled: false, back: 0, after: 0 })
export let pourTest: { readonly over: boolean; readonly g: Did; readonly guide: Guide | null; auto(p?: Pattern): void; readonly flow: number } | null = null
/** Milk into the cup, by hand. */
export const pour = (made: Made) => (c: Counter): Step<Poured> => {
  const st = c.cup, { ctx, hand } = c, look = ctx.player.look; st.look({ glaze: C.glaze, green: made.matcha ? 1 : 0, honey: made.honey ? 1 : 0, fur: look.base, tip: look.belly })
  let give = (_: Poured) => {}; const done = new Promise<Poured>(r => { give = r })
  let hurry = false, latch = false, over = false, act: { p: Pattern; t: number } | null = null, still = 0, asked = false, g: Did = nil(), was = false, side = 0, ext = 0, pull = 0, y0 = 0, /** which way the line went */ way = 0, /** the milk has come up */ up = false, /** the middle of what lies there */ axis = 0, /** the last blob, where a line starts */ blob = 0, line = 0, from = NaN, busy = 0, top = NaN, rest = 0, shift = 0, last: Poured | null = null, guide: Guide | null = null, reading: (() => void) | null = null, ended = 0
  const at = new THREE.Vector2(0.3, -0.5), to = new THREE.Vector2(), p: Pour = { x: 0, y: 0, vx: 0, vy: 0, flow: 0, float: 0 }, milk = { foam: made.foam, froth: made.froth ?? 0 }
  const auto = (q?: Pattern) => { if (!over && !act) { c.words(''); c.tools(['Start again', () => { c.all = false; start() }], ['Skip', () => { hurry = true; c.tools() }]) } if (!over && !act) act = { p: q ?? page(C.lesson)?.id ?? BOOK[C.poured % BOOK.length].id, t: -Math.max(0, 0.6 - st.level) / 0.2 - 0.2 } }
  const book = () => { if (reading) return; c.root.classList.remove('hold'); reading = openBook(c.root, id => { reading = null; if (id) { C.lesson = id; start() } else if (!over) c.root.classList.add('hold') }) }
  const tools = () => { c.tools(['The book', book], ...(!guide && (hand.touch || matchMedia('(pointer: coarse)').matches) ? [[latch ? 'Lower the jug' : 'Lift the jug', () => { latch = !latch; tools() }] as [string, () => void]] : []), ['Do this step for me', () => auto()], ['Start again', start]) }
  /** where the white last fell */ let px = 0, py = 0
  const start = () => { st.begin(C.poured + ctx.clock.day * 7 + 1, made.dark); if (made.honey) { st.level = 0.62; st.mixed = 1 } over = asked = hurry = false; act = null; still = shift = 0; st.brim = false; g = nil(); axis = busy = 0; top = NaN; was = latch = false; side = way = 0; up = false; ended = 0; { const p = made.honey ? undefined : page(C.lesson); guide = p ? new Guide(p) : null; if (guide) guide.middle = () => st.sim.middle() } st.ghost(null); c.root.classList.add('hold'); c.buttons(); tools(); if (c.all) auto() }
  const finish = () => {
    if (over) return; st.flip = !!act || !g.pulled || way > 0; over = true; st.ghost(null); c.root.classList.remove('hold'); C.poured++; const [name, note]: [string, string] = made.honey ? honeyed(g) : !act && guide?.page.id === 'swan' && g.pulled && g.after > 0.2 && guide.i >= 2 && guide.i < 5 ? guide.i < 4 ? ['A swan', 'Its head is under its wing. It does not wish to be spoken to.'] : ['A swan', 'It has its beak shut, for once.'] : nameIt(g), img = st.snapshot(256), out = { name, note, img, own: !act }; last = out; rest = 0; st.brim = true; C.cups = [{ img, name, day: ctx.clock.day }, ...C.cups].slice(0, 12); { const k = made.honey ? undefined : guide || act ? BOOK.find(b => name === `A ${b.name.toLowerCase()}`)?.id : 'free'; if (k) C.book[k] = { img, day: ctx.clock.day, n: (C.book[k]?.n ?? 0) + 1 } } ctx.audio.play('set')
    act = null; c.words(note, name); c.tools(['The book', book]); c.buttons(['Pour another', start], [c.want?.who ? 'Serve it' : 'Set it down', () => give(out)])
  }
  start(); pourTest = { get over() { return over }, get g() { return g }, get guide() { return guide }, get flow() { return p.flow }, auto }
  const milkSound = ctx.audio.held('pour')
  const S_: Step<Poured> = { on: 'cup', done, keys: (e, down) => { if (!reading || !down || e.code !== 'Escape') return false; const shut = reading; reading = null; shut(); if (!over) c.root.classList.add('hold'); return true }, end: () => { reading?.(); st.ghost(null); c.root.classList.remove('hold'); milkSound.stop() }, tick(dt, w, hh) {
    const deep = 1 - THREE.MathUtils.smoothstep(st.level, 0.47, 0.6); let flow = 0, lift = 1
    if (act && !over) {
      act.t += dt; const T = lengthOf(act.p), q = act.t > 0 ? handAt(act.p, Math.min(act.t, T), dt) : null
      if (act.t <= 0) { const a = act.t * 5; to.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28 - 0.1); p.vx = (to.x - at.x) * 0.3 / dt; p.vy = (to.y - at.y) * 0.3 / dt; at.lerp(to, 0.3); flow = act.t > -0.25 ? 0 : 0.8 } else if (q) { at.set(q.x, q.y); p.vx = q.vx; p.vy = q.vy; flow = act.t >= T ? 0 : q.flow; lift = 1 - q.float }
      if (act.t > T + 0.5) finish()
    } else if (guide && up && !over) {
      st.frame(w, hh); st.aim(hand.x, hand.y, to); const held = (hand.down || hand.space) && !reading, ox = at.x, oy = at.y; guide.step(dt, to, held, at, C.steady, busy); /* let go, and the last of it falls where the jug was */ if (guide.half && !held && p.flow === 0) at.lerp(to, 1 - Math.exp(-dt * 12)); /* between two halves of a line the jug is in the paw again */ else if (guide.flow || p.flow < 0.04) at.lerp(guide.at, 1 - Math.exp(-dt * 40)); if (guide.lift && p.flow < 0.05) p.float = 0; p.vx = (at.x - ox) / dt; p.vy = (at.y - oy) / dt
      busy += (Math.min(1, Math.abs(p.vx) / 0.9) - busy) * (1 - Math.exp(-dt * 8)); flow = guide.flow; lift = guide.lift; line = axis; if (guide.done && (ended += dt) > 0.45) finish()
    } else {
      st.frame(w, hh); st.aim(hand.x, hand.y, to); const k = 1 - Math.exp(-dt * 40), ox = at.x, oy = at.y, lifted = !guide && (hand.second || hand.shift || latch), held = (hand.down || hand.space) && !reading;
      // a first drop beside the middle is meant for the middle
      if (held && !lifted && st.level > 0.5 && g.white < 0.12) shift += (Math.max(-0.14, Math.min(0.14, -to.x * 0.7)) - shift) * (1 - Math.exp(-dt * 7)); to.x += shift; /* a wrist travels further than a mouse does */ if (held && !lifted && g.white > 0.12) to.x = axis + (to.x - axis) * 1.4
      // the last line is drawn with a steadier paw than most of us have
      if (held && lifted && g.white > 0.3 && Math.abs(to.x - axis) < 0.36) { if (!(from === from)) from = at.y; line = blob + (axis - blob) * THREE.MathUtils.smoothstep(Math.abs(at.y - from), 0.05, 0.4); to.x += (line - to.x) * 0.9 } else { if (!lifted) from = NaN; line = axis }
      if (held || p.flow === 0) at.lerp(to, k); /* let go, and the last of it falls where the jug was */ p.vx = (at.x - ox) / dt; p.vy = (at.y - oy) / dt
      if (!over && held) { lift = lifted ? 1 : 0; busy += (Math.min(1, Math.abs(p.vx) / 0.9) - busy) * (1 - Math.exp(-dt * 8)); /* a quick wrist lays the milk down thinner, which is what makes leaves */ flow = lift ? 0.45 * (g.white > 0.3 && Math.abs(at.x - line) < 0.4 ? 1 - THREE.MathUtils.smoothstep(Math.abs(at.x - line), 0.04, 0.12) : 1) : THREE.MathUtils.lerp(0.78, 0.38, busy) }
    }
    p.x = at.x; p.y = at.y; p.flow += (flow - p.flow) * (1 - Math.exp(-dt * (flow ? 14 : 24))); if (flow === 0 && p.flow < 0.06) p.flow = 0; /* still going round? then it waits a moment for the paw to settle, and does not draw a snail */ if (deep < 0.6 && (act || st.level > 0.68 || Math.hypot(p.vx, p.vy) < 0.7)) up = true; const f = up ? (1 - lift) * (1 - deep) : 0; if (guide && lift && flow && p.flow < 0.2) p.float = 0; else p.float += (f - p.float) * (1 - Math.exp(-dt * 18))
    const pouring = p.flow > 0.05
    if (!over && pouring) {
      st.level = Math.min(1, st.level + dt * p.flow * (st.level < 0.6 ? 0.26 : lift ? 0.05 : 0.062)); st.mixed = Math.max(st.mixed, THREE.MathUtils.smoothstep(st.level, 0.26, 0.6)); if (p.float > 0.6) { axis += (at.x - axis) * dt / (g.white + dt); blob += (at.x - blob) * (g.white < 0.05 ? 1 : 1 - Math.exp(-dt * 6)); if (g.pulled) g.after += Math.hypot(p.vx, p.vy) * dt; if (g.turns > 0.4) { if (!(top >= at.y)) top = at.y; g.back = Math.max(g.back, top - at.y) } g.white += dt }
      // what the hand did: turns of a wiggle, separate drops, a line drawn through
      if (p.float > 0.6) { if (!was) { /* going on where one stopped is not another petal */ if (!g.drops || Math.hypot(at.x - px, at.y - py) > 0.12) g.drops++; ext = at.x } px = at.x; py = at.y; if (side >= 0 && at.x < ext - 0.07) { side = -1; g.turns += 0.5; ext = at.x } else if (side <= 0 && at.x > ext + 0.07) { side = 1; g.turns += 0.5; ext = at.x } else ext = side > 0 ? Math.max(ext, at.x) : side < 0 ? Math.min(ext, at.x) : ext }
      if (p.float < 0.3 && st.level > 0.62 && g.white > 0.2) { if (!pull) y0 = at.y; pull += dt; way = at.y - y0; if (Math.abs(way) > 0.45 && (guide || Math.abs(at.x - axis) < 0.35)) g.pulled = true } else pull = 0
    }
    was = pouring && p.float > 0.6
    if (!over && !act) {
      still = pouring && (!guide?.lift || guide.going) ? 0 : still + dt; if (st.level >= 1) finish()
      else if (made.honey) c.words(g.white < 0.15 ? 'The milk is in, and hot. Now the honey: hold, and draw with it.' : g.white < 1.6 ? 'Keep drawing. It lies on top for a moment, and then thinks better of it.' : 'That is sweet enough for most people.')
      else c.words(guide && up ? guide.lost ? `Not from here: it begins at the ${guide.now?.kind === 'still' ? 'ring' : 'big dot'}.` : hand.down || hand.space ? guide.half ? guide.now!.kind === 'draw' ? 'Round the bend, along the dots. Slowly is fine.' : 'That is it. On along the dots, and out at the other end.' : guide.now?.say ?? '' : guide.half ? guide.now!.kind === 'draw' ? 'Hold again, and follow the rest of the bend.' : 'Hold again, and finish the line.' : (guide.now?.say ?? '').replace(/^Let go(\. Then|,) (.)/, (_, _a, k: string) => k.toUpperCase()) : st.level < 0.3 ? 'Hold to pour the milk. For now it goes under.' : st.level < (guide ? 0.47 : 0.56) ? 'Keep pouring, round and round, until the cup is half full.' : guide ? `Now to ${C.guide ? 'where the dots begin' : 'the middle'}, and slowly. The milk is about to come up white.` : g.white < 0.15 && !up ? 'Hold still over the middle now. The milk is about to come up white.' : g.white < 1.8 ? 'Stay still for a round shape, or wiggle for leaves.' : hand.touch ? 'Lift the jug for a thin stream that draws a line through it all.' : 'Right button, or Shift while you pour, lifts the jug: a thin stream that draws a line through it all.', guide ? up ? guide.now?.title : guide.page.name : g.white < 1.8 && up ? 'Now it floats' : undefined)
      if (!over) { if (g.white > 0.3 && still > (guide ? 2.5 : 0.5)) { if (!asked) { asked = true; c.root.classList.remove('hold'); c.buttons([guide && !guide.done ? 'Leave it like this' : 'That is it', finish]) } } else if (asked && still === 0) { asked = false; c.root.classList.add('hold'); c.buttons() } }
    }
    st.ghost(guide && !act && !over && !reading && C.guide && st.level > 0.47 ? guide : null); st.aside = guide && up && !act ? 0.42 : 0; if (guide && up && !over && !act) c.root.classList.toggle('hold', pouring || hand.down || hand.space)
    if (over) { st.turn = Math.min(1, st.turn + dt / 1.1); if (c.all && last && (rest += dt) > 1.8) give(last) }
    st.step(dt, pouring ? p : null, milk, over ? { x: 2.6, y: -1.6, rest: true } : { x: at.x, y: at.y })
    milkSound.set(pouring ? 0.9 - 0.35 * p.float : 0, st.level)
    if (w && hh && !(c as { blind?: boolean }).blind) st.draw(w, hh)
  } }
  const once = S_.tick, B = c as { blind?: boolean }; S_.tick = (dt, w, hh) => { if (hurry && act && !over) { const b = B.blind; B.blind = true; for (let i = 0; i < 4 && !over; i++) once(1 / 40, w, hh); B.blind = b } once(dt, w, hh) }
  return S_
}
