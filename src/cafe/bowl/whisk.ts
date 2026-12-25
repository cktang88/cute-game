import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { C, h } from '../state.ts'
import { Tea, teaOf } from './tea.ts'
export interface Whisked { tea: Tea; name: string; note: string; /** goes on to be a cup with milk */ latte: boolean }
type Phase = 'sift' | 'water' | 'whisk' | 'done'
export let whiskTest: { readonly phase: Phase; readonly tea: Tea } | null = null
const HEAT = ['Cool', 'Warm', 'Hot, off the boil', 'Very hot', 'Boiling'], MUCH = ['One scoop', 'Two scoops', 'Three scoops', 'Four scoops']
/** Sift, water, whisk. Quick little strokes make foam; circles only stir. */
export const whisk = (c: Counter): Step<Whisked> => {
  const b = c.bowl, { ctx, hand } = c; let give = (_: Whisked) => {}; const done = new Promise<Whisked>(r => { give = r })
  let tea = new Tea(), phase: Phase = 'sift', auto = false, clock = 0, hum = 0, was = false, idle = 0, total = C.scoops, asked = false, made: ((latte: boolean) => Whisked) | null = null; const to = new THREE.Vector2(), old = new THREE.Vector2(); b.coat(ctx.player.look.base, ctx.player.look.belly)
  const slider = (label: string, words: string[], n: number, get: number, set: (v: number) => void) => { const w = h('div'), l = h('label', '', label), pick = (k: number) => words[Math.round(k)], v = h('span', '', pick(get)), i = h('input', 'slider'); i.type = 'range'; i.min = '0'; i.max = String(n); i.step = '1'; i.value = String(get); const bar = () => i.style.setProperty('--p', `${+i.value / n * 100}%`); bar(); i.setAttribute('aria-label', label); l.append(v); i.oninput = () => { bar(); v.textContent = pick(+i.value); set(+i.value) }; i.onchange = () => ctx.audio.play('rotate'); w.append(l, i); return w }
  const start = () => { tea = new Tea(); tea.heat = [52, 66, 78, 90, 99][C.kettle]; auto = false; b.load = 1; b.at.set(0, 0); go('sift'); const tools = () => c.tools(['Make the whole cup for me', () => { c.all = true; self() }], ['Do this step for me', self]), self = () => { auto = true; c.words(''); c.side(null); c.tools(['By hand', () => { auto = c.all = false; tools() }], ['Skip', skip]) }, skip = () => { tea.powder = total; tea.lumps = 0; b.load = 0; tea.water = total >= 4 ? 40 : 66; for (let i = 0; i < 260; i++) { const x = Math.sin(i * 0.7) * 0.4, y = Math.sin(i * 0.09) * 0.35; tea.whisk(1 / 40, Math.sin((i - 1) * 0.7) * 0.4, y, x, y) } go('done') }; tools(); if (c.all) self() }
  const go = (p: Phase) => {
    phase = p; clock = idle = 0; asked = false; was = hand.down; b.pouring = false; c.buttons(); c.side(null)
    if (p === 'sift') { b.tool = 'sieve'; const s = h('div'); s.append(slider('Tea', MUCH, 3, total - 1, k => { total = C.scoops = k + 1 }), slider('Water', HEAT, 4, C.kettle, k => { C.kettle = k; tea.heat = [52, 66, 78, 90, 99][k] })); c.side(s) }
    if (p === 'water') { b.tool = 'kettle'; tea.lumps = Math.max(0, 1 - tea.powder / total) * 0.9; tea.powder = total; b.load = 0; ctx.audio.play('place', { pitch: 1.4 }) }
    if (p === 'whisk') { b.tool = 'whisk'; ctx.audio.play('place', { pitch: 1.2, volume: 0.6 }) }
    if (p === 'done') { b.tool = null; const [name, note] = teaOf(tea); ctx.audio.play('set'); c.words(note, name); c.tools(); made = latte => ({ tea, name, note, latte }); const m = c.want?.milk, more: [string, () => void][] = []; if (m !== false) more.push([m ? 'On to the milk' : 'With milk', () => give(made!(true))]); if (m !== true) more.push([c.want?.who ? 'Serve it' : 'As it is', () => give(made!(false))]); c.buttons(['Another bowl', start], ...more) }
  }
  start(); whiskTest = { get phase() { return phase }, get tea() { return tea } }
  const offer = (t: string, f: () => void) => { if (!asked) { asked = true; c.buttons([t, f]) } }
  const kettle = ctx.audio.held('pour'), stir = ctx.audio.held('whisk')
  return { on: 'bowl', done, end() { b.pouring = false; kettle.stop(); stir.stop() }, tick(dt, w, hh) {
    clock += dt; if (c.all && phase === 'done' && clock > 1.0 && made) give(made(!!c.want?.milk)); b.frame(w, hh); b.aim(hand.x, hand.y, to); const press = (hand.down || hand.key) && !was; if (!hand.down && !hand.key) was = false; idle = press ? 0 : idle + dt
    const hold = auto || press, reach = phase === 'whisk' ? 0.62 : phase === 'sift' ? 1 : 0.7; if (auto) to.set(phase === 'sift' ? Math.sin(clock * 13) * 0.4 : Math.sin(clock * (phase === 'whisk' ? 17 : 2)) * 0.34, phase === 'whisk' ? Math.sin(clock * 2.1) * 0.3 : 0); const far = to.length(); if (far > reach) to.multiplyScalar(reach / far)
    old.copy(b.at); if (phase !== 'done') b.at.lerp(to, 1 - Math.exp(-dt * (phase === 'whisk' ? 34 : 18))); const v = b.at.distanceTo(old) / Math.max(1e-4, dt), sound = (s: 'rustle', every: number, pitch: number, volume: number) => { if ((hum -= dt) < 0) { hum = every; ctx.audio.play(s, { pitch, volume }) } }
    if (phase === 'sift') {
      b.much = total;      if (hold && b.load > 0) { const g = Math.min(v, 6) * dt * 0.11 * total; tea.powder = Math.min(total, tea.powder + g); b.load = 1 - tea.powder / total; if (v > 0.3) { b.sift(v > 1.5 ? 9 : 3); sound('rustle', 0.13, 1.7, 0.10) } }
      if (!auto) c.words(tea.powder < 0.05 ? 'Hold, and shake the sieve from side to side.' : b.load > 0.4 ? 'It falls like green snow.' : 'Nearly through. The last of it likes to cling.'); if (b.load <= 0.02) { if (clock > 0.5) go('water') } else if (!auto && tea.powder > total * 0.3 && idle > 0.5) offer('Tip the rest in', () => go('water'))
    } else if (phase === 'water') {
      const full = 95, want = total >= 4 ? 40 : 66; b.pouring = hold && b.tool === 'kettle' && clock > 0.35 && tea.water < (auto ? want : full); if (b.pouring) { tea.water += dt * 42; tea.mixed = Math.min(0.3, tea.mixed + dt * 0.12); if (asked) { asked = false; c.buttons() } }
      if (!auto) { c.words(tea.water < 2 ? 'Hold to pour, about a third of the bowl.' : tea.water < 34 ? (total >= 3 ? 'A little water and it stays thick, for kneading.' : 'More yet. The bowl should be about a third full.') : tea.water < 80 ? 'That is about right.' : 'A long, thin tea, then.'); if (tea.water > 14 && idle > 0.3) offer('Take the whisk', () => go('whisk')) } if (auto && tea.water >= want || tea.water >= full) go('whisk')
    } else if (phase === 'whisk') {
      if (hold && clock > 0.4) { tea.whisk(dt, old.x, old.y, b.at.x, b.at.y); } else tea.work *= Math.exp(-dt * 6)
      const cover = tea.cover; if (!auto) { c.words(tea.mixed < 0.3 ? 'Hold, and whisk: quick and small, there and back, like writing the letter M.' : tea.thick > 0.6 ? 'Thick as paint. Slowly now; it is more kneading than whisking.' : cover < 0.16 ? (tea.beat < 0.8 && v > 0.8 ? 'Circles only stir it. There and back, from the wrist.' : 'Dark and glossy. Quicker, and it will start to foam.') : tea.coarse > 0.45 ? 'Here it comes. The big bubbles first.' : 'Paler, and finer. You could stop when you like it.'); if (tea.mixed > 0.35 && idle > 0.5) offer('Lift the whisk', () => go('done')); else if (asked && press) { asked = false; c.buttons() } } else if (clock > 0.4 && (tea.thick > 0.6 ? tea.mixed >= 1 && clock > 3 : cover > 0.6 && tea.coarse < 0.3) || auto && clock > 16) go('done')
    }
    if (phase === 'done') tea.rest(dt)
    kettle.set(b.pouring ? 0.9 : 0, tea.water / 110); stir.set(phase === 'whisk' && hold && clock > 0.4 && v > 0.3 ? Math.min(1, 0.25 + v / 6) : 0)
    if (w && hh) b.draw(dt, w, hh, tea, (c as { blind?: boolean }).blind)
  } }
}
