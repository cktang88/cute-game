import type { Counter, Step } from '../counter.ts'
import { JugMilk, milkOf } from './milk.ts'
export interface Steamed { milk: JugMilk; name: string; note: string }
/** the last jug steamed by hand */ let last: JugMilk | null = null
export let steamTest: { readonly phase: string; readonly milk: JugMilk; readonly depth: number; readonly over: boolean } | null = null
/** Cold milk to silk: the tip at the surface lets air in, deeper it turns and folds the bubbles away. The milk rises, so the jug has to come down after it. */
export const steam = (c: Counter): Step<Steamed> => {
  const b = c.bar, { ctx, hand } = c; let give = (_: Steamed) => {}; const done = new Promise<Steamed>(r => { give = r })
  let clock = 0, phase: 'fill' | 'steam' = 'fill', m = new JugMilk(), over = false, auto = false, idle = 0, asked = false, was = false; b.coat(ctx.player.look.base, ctx.player.look.belly); Object.assign(b, { eye: null, view: 'steam', showTamper: false, finger: null, pull: 0, grinding: false, jugX: 0.2, jugY: 0.1 })
  const start = () => { phase = 'fill'; clock = 0; b.filled = 0; b.tipping = false; m = b.milk = new JugMilk(); over = asked = auto = false; idle = 0; was = hand.down || hand.key; c.buttons(); const tools = () => c.tools(['Do this step for me', self]), self = () => { auto = true; c.words(''); c.tools(['By hand', () => { auto = c.all = c.same = false; tools() }], ['Skip', skip]) }; tools(); if (c.all || c.same) self() }
  const skip = () => { phase = 'steam'; b.filled = 1; b.tipping = false; while (m.temp < 61) m.step(1 / 30, true, m.air < 0.47 ? 0.03 : 0.25, 0.7); finish() }
  const stage = () => `${m.temp < 18 ? 'Cold' : m.temp < 34 ? 'Lukewarm' : m.temp < 50 ? 'Warm' : m.temp < 66 ? 'Hot' : 'Very hot'}${m.air < 0.08 ? '' : m.air < 0.25 ? ', growing' : m.air < 0.46 ? ', nearly grown' : m.air < 0.78 ? (m.gloss > 0.8 ? ', and silk' : ', well grown') : ', a cloud'}`
  const finish = () => { if (over) return; over = true; if (c.same && last) Object.assign(m, { temp: last.temp, air: last.air, coarse: last.coarse }); else if (!auto) last = m; auto = false; const [name, note] = milkOf(m); ctx.audio.play('set'); c.words(note, name); c.tools(); c.buttons(['Fresh milk', start], ['Pour it', () => give({ milk: m, name, note })]) }
  start(); steamTest = { get phase() { return phase }, get milk() { return m }, get depth() { return b.depth }, get over() { return over } }
  const hiss = ctx.audio.held('steam'), splash = ctx.audio.held('pour')
  return { on: 'bar', done, end() { b.steamOn = b.tipping = false; b.filled = 1; hiss.stop(); splash.stop() }, tick(dt, w, hh) {
    if (phase === 'fill') { /* cold and white, from the bottle, so that nobody has to ask what this is */ clock += dt * (c.same ? 2 : 1); b.steamOn = false; b.jugX = 0.3; b.jugY = -0.05; const go = hand.down || hand.key; if (go && !was && clock > 0.3) clock = 9; if (!go) was = false; b.tipping = clock > 0.35 && b.filled < 1; if (clock > 0.6) b.filled = clock > 8 ? 1 : Math.min(1, b.filled + dt * (c.same ? 2 : 1) / 1.25); splash.set(b.tipping && b.filled > 0 ? 0.8 : 0, b.filled); c.words(auto ? '' : 'Cold milk, into the jug.'); if (b.filled >= 1) { phase = 'steam'; was = false; idle = 0; splash.set(0) } if (w && hh) b.draw(dt, w, hh, b.shot, b.full, (c as { blind?: boolean }).blind); return }
    const press = hand.down || hand.key, on = !over && (auto ? m.temp < 61 : press && !was); if (!press) was = false; if (over && (c.all && idle > 1.0 || c.same && idle > 0.4)) { const [name, note] = milkOf(m); give({ milk: m, name, note }) } idle = on ? 0 : idle + dt
    // up lifts the jug, which puts the tip deeper; sideways moves the tip off the middle
    const x = over ? 0.3 : auto ? 0.3 : Math.max(-0.42, Math.min(0.42, hand.x * 0.6)), /* the paw follows most of the rise by itself */ y = over ? -0.62 - /* two taps on the counter, to knock the last bubbles out */ 0.22 * (Math.exp(-(((idle - 0.45) / 0.07) ** 2)) + Math.exp(-(((idle - 0.8) / 0.07) ** 2))) : auto ? (m.air < 0.47 ? 0 : 0.22) - m.rise : -0.12 + Math.max(-0.75, Math.min(0.9, hand.y)) * 0.42 - (m.rise - 0.02) * 0.7, k = 1 - Math.exp(-dt * 9); b.jugX += (x - b.jugX) * k; b.jugY += (y - b.jugY) * k; b.steamOn = on
    const d = b.depth; for (let i = auto ? c.same ? 3 : 2 : 1; i--;) m.step(dt, on, d, Math.abs(b.jugX) / 0.42)
    if (over && [0.45, 0.8].some(t => idle >= t && idle - dt < t)) ctx.audio.play('set', { pitch: 0.8, volume: 0.6 })
    hiss.set(on ? 1 : 0, (1 - Math.min(1, m.tear) * 0.5) * (1 - Math.min(1, m.spit))) // a low hum down in the milk, paper tearing at its surface, a loud hiss above it
    if (auto && m.temp >= 61 && idle > 0.3) finish(); else if (!over && m.temp >= 80) finish()
    else if (!over && !auto) {
      c.words(!on ? (m.temp < 12 ? 'Hold to steam the milk. Move up or down to raise or lower the jug.' : m.air < 0.10 ? 'Hold again, with the jug a little lower. The milk is warm but has not grown yet.' : m.air < 0.40 ? 'Hold again, and keep the tip near the surface. It is growing.' : m.gloss > 0.8 ? (m.temp < 50 ? 'Hold again if you want it hotter. It is silk already.' : 'It is ready: hot, and smooth as silk.') : 'Hold again and raise the jug, to fold the bubbles away. It has grown enough.') : m.spit > 0.4 ? 'Raise the jug a little: the tip is out of the milk, and it spits.' : m.temp > 66 ? 'Let go now. It is almost too hot to hold.' : m.air > 0.38 ? (d < 0.15 ? 'Raise the jug, so that the tip goes under. The milk has grown enough.' : m.whirl > 0.35 ? (m.gloss > 0.8 ? 'Let go when you like. It hums, and shines like wet paint.' : 'Keep it there. It turns, and the bubbles fold away.') : 'Move the jug a little to one side, so that the milk turns.') : m.tear > 0.4 ? 'Just right, keep it there. The milk grows with a sound like tearing paper.' : 'Lower the jug a little: the tip should just touch the surface. Then it whispers.', stage())
      if (m.temp > 30 && idle > 0.12) { if (!asked) { asked = true; c.buttons(['That is it', finish]) } } else if (asked && on) { asked = false; c.buttons() }
    }
    if (w && hh) b.draw(dt, w, hh, b.shot, b.full, (c as { blind?: boolean }).blind)
  } }
}
