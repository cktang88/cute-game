import type { Counter, Step } from '../counter.ts'
import { ready } from '../state.ts'
import { JugMilk, milkOf } from './milk.ts'
export interface Steamed { milk: JugMilk; name: string; note: string; /** false if it was done for you */ own?: boolean }
/** the last jug steamed by hand */ let last: JugMilk | null = null
export let steamTest: { readonly phase: string; readonly milk: JugMilk; readonly depth: number; readonly over: boolean } | null = null
/** hot enough, and nothing but gloss */ const isReady = (m: JugMilk) => m.temp >= 54 && m.gloss > 0.8
/** Cold milk to silk in one gesture: hold, and let go when it shines. The paw knows how to follow the milk up and when to sink the tip; a little lower makes more foam, a little higher less. */
export const steam = (c: Counter): Step<Steamed> => {
  const b = c.bar, { ctx, hand } = c; let give = (_: Steamed) => {}; const done = new Promise<Steamed>(r => { give = r }), day = Math.floor(ctx.clock.day), /* not the first today: the jug stands filled */ at_hand = ready.milk === day
  let clock = 0, phase: 'fill' | 'steam' = 'fill', m = new JugMilk(), over = false, auto = false, own = true, idle = 0, asked = false, was = false, told = false, y0 = 0, dy = 0; b.coat(ctx.player.look.base, ctx.player.look.belly); Object.assign(b, { eye: null, view: 'steam', showTamper: false, finger: null, pull: 0, grinding: false, jugX: 0.2, jugY: 0.1, tell: 0 })
  const start = () => { phase = at_hand ? 'steam' : 'fill'; clock = 0; b.filled = at_hand ? 1 : 0; b.tipping = false; m = b.milk = new JugMilk(); over = asked = auto = told = false; own = true; idle = dy = 0; was = hand.down || hand.key; c.buttons(); const tools = () => c.tools(['Do this step for me', self]), self = () => { auto = true; c.words(''); c.tools(['By hand', () => { auto = c.all = c.same = false; tools() }], ['Skip', skip]) }; tools(); if (c.all || c.same) self() }
  const skip = () => { phase = 'steam'; b.filled = 1; b.tipping = false; own = false; while (m.temp < 61) m.step(1 / 30, true, m.air < 0.47 ? 0.03 : 0.25, 0.7); finish() }
  const pass = () => { const [name, note] = milkOf(m); give({ milk: m, name, note, own }) }
  const finish = () => { if (over) return; over = true; idle = 0; if (auto) own = false; if (c.same && last) Object.assign(m, { temp: last.temp, air: last.air, coarse: last.coarse }); else if (own) last = m; auto = false; ready.milk = day; const [name, note] = milkOf(m); ctx.audio.play('set'); c.words(note, name); c.tools(); c.buttons(['Fresh milk', start], ['Pour it', pass]) }
  start(); steamTest = { get phase() { return phase }, get milk() { return m }, get depth() { return b.depth }, get over() { return over } }
  const hiss = ctx.audio.held('steam'), splash = ctx.audio.held('pour')
  return { on: 'bar', done, end() { b.steamOn = b.tipping = false; b.filled = 1; b.tell = 0; hiss.stop(); splash.stop() }, tick(dt, w, hh) {
    if (phase === 'fill') { /* cold and white, from the bottle, so that nobody has to ask what this is */ clock += dt * (c.same ? 2 : 1.2); b.steamOn = false; b.jugX = 0.3; b.jugY = -0.05; const go = hand.down || hand.key; if (go && !was && clock > 0.3) clock = 9; if (!go) was = false; b.tipping = clock > 0.35 && b.filled < 1; if (clock > 0.6) b.filled = clock > 8 ? 1 : Math.min(1, b.filled + dt * (c.same ? 2 : 1.2) / 1.1); splash.set(b.tipping && b.filled > 0 ? 0.8 : 0, b.filled); c.words(auto ? '' : 'Cold milk, into the jug.'); if (b.filled >= 1) { phase = 'steam'; was = false; idle = 0; splash.set(0) } if (w && hh) b.draw(dt, w, hh, b.shot, b.full, (c as { blind?: boolean }).blind); return }
    const press = hand.down || hand.key, on = !over && (auto ? m.temp < 61 : press && !was); if (!press) was = false; if (over && (c.all && idle > 1.0 || c.same && idle > 0.4 || /* the second time today a good jug goes straight on */ own && at_hand && isReady(m) && idle > 1.2)) pass(); if (on && !b.steamOn) y0 = hand.y - dy; idle = on ? 0 : idle + dt
    if (on && !auto) dy = Math.max(-0.6, Math.min(1, hand.y - y0))
    // the jug comes down with the rising milk by itself, and lifts once it has grown, so that the tip sinks and the milk turns
    const x = over || auto ? 0.3 : 0.3 + Math.max(-1, Math.min(1, hand.x)) * 0.06, y = over ? -0.62 - /* two taps on the counter, to knock the last bubbles out */ 0.22 * (Math.exp(-(((idle - 0.4) / 0.07) ** 2)) + Math.exp(-(((idle - 0.7) / 0.07) ** 2))) : auto ? (m.air < 0.47 ? 0 : 0.22) - m.rise : (m.air < Math.max(0.2, 0.47 - 0.45 * dy) ? 0.02 + dy * 0.05 : 0.22) - m.rise, k = 1 - Math.exp(-dt * 9); b.jugX += (x - b.jugX) * k; b.jugY += (y - b.jugY) * k; b.steamOn = on
    const d = b.depth; for (let i = auto ? c.same ? 3 : 2 : 1; i--;) m.step(auto ? dt : dt * 1.55, on, d, Math.abs(b.jugX) / 0.42)
    if (over && [0.4, 0.7].some(t => idle >= t && idle - dt < t)) ctx.audio.play('set', { pitch: 0.8, volume: 0.6 })
    hiss.set(on ? 1 : 0, (1 - Math.min(1, m.tear) * 0.5) * (1 - Math.min(1, m.spit))) // paper tearing at the surface, a low purr down in the milk
    /* the jug says when: it trembles in the paw and rings once */ const now = !over && on && isReady(m); b.tell += ((now ? 1 : 0) - b.tell) * (1 - Math.exp(-dt * 12)); if (now && !told) { told = true; ctx.audio.play('set', { pitch: 1.7, volume: 0.5 }) }
    if (auto && m.temp >= 61 && idle > 0.3) finish(); else if (!over && (m.temp >= 76 || !auto && !on && m.temp >= 50)) finish()
    else if (!over && !auto) {
      c.words(!on ? (m.temp < 12 ? 'Hold to steam the milk.' : 'Not warm yet. Hold again.') : now ? 'Let go. It is hot, and shines like wet paint.' : m.temp > 66 ? 'Let go now, before it boils.' : m.tear > 0.4 || m.air < 0.2 ? 'Keep holding. The milk grows.' : 'Keep holding. It turns, and the bubbles fold away.')
      if (m.temp > 30 && idle > 0.5) { if (!asked) { asked = true; c.buttons(['Cool is fine', finish]) } } else if (asked && on) { asked = false; c.buttons() }
    }
    if (w && hh) b.draw(dt, w, hh, b.shot, b.full, (c as { blind?: boolean }).blind)
  } }
}
