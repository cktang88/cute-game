import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { Cut, type Eye } from '../film/cut.ts'
import { C, h, ready } from '../state.ts'
import { IDEAL, Shot, tasteOf, type Puck } from './shot.ts'
export interface Pulled { shot: Shot; taste: string; note: string; dark: number; /** false if it was done for you */ own?: boolean }
type Phase = 'grind' | 'level' | 'tamp' | 'lock' | 'pull' | 'done'
/** the last one made by hand, for "same again" */ let last: { puck: Puck; out: number } | null = null
export let pullTest: { readonly phase: Phase; readonly puck: Puck; readonly shot: Shot | null } | null = null
const GRINDS = ['Like sea salt', 'Like sand', 'Like fine sand', 'Like caster sugar', 'Like flour'], ROASTS = ['Light', 'Medium light', 'Medium', 'Dark', 'Very dark']
const five = (l: string[], k: number) => l[Math.min(4, Math.floor(k * 5))]
/** The drops under the basket as they join; the crema as it closes over. The cup stands at 0, 0.02, -5.15 and its mouth is at 1.07. */
const DROPS: [Eye, Eye][] = [[{ at: [1.2, 2.35, -2.0], to: [0, 1.62, -5.1], fov: 23, soft: 0.10 }, { at: [0.6, 2.6, -2.3], to: [0, 1.22, -5.1], fov: 23, soft: 0.08 }], [{ at: [-1.6, 2.5, -1.9], to: [0, 1.55, -5.1], fov: 21, soft: 0.10 }, { at: [-0.8, 2.5, -2.1], to: [0, 1.18, -5.1], fov: 21, soft: 0.09 }]]
const BLOOM: [Eye, Eye][] = [[{ at: [1.1, 3.3, -2.4], to: [0.05, 0.6, -5.1], fov: 24, soft: 0.07 }, { at: [0.5, 3.1, -3.0], to: [0, 0.6, -5.15], fov: 22, soft: 0.07 }], [{ at: [-1.3, 2.5, -2.2], to: [0, 0.65, -5.1], fov: 21, soft: 0.09 }, { at: [-0.6, 2.8, -2.7], to: [0, 0.6, -5.15], fov: 21, soft: 0.07 }]]
/** Beans to espresso: grind into the basket, level with a finger, lean on the tamper, turn it home, pull the lever and stop when it looks right. */
export const pull = (c: Counter): Step<Pulled> => {
  const b = c.bar, { ctx, hand } = c, look = ctx.player.look, puck: Puck = { ...IDEAL, grind: C.grind, roast: C.roast, tamp: 0, dose: 0, level: 0 }
  let give = (_: Pulled) => {}; const done = new Promise<Pulled>(r => { give = r }); let phase: Phase = 'grind', shot: Shot | null = null, hum = 0, was = false, idle = 0, auto = 0, x0 = 0, after = 0, running = false, out: Pulled | null = null, helped = false; const day = Math.floor(ctx.clock.day), /* not the first today: ground coffee stands ready */ quick = ready.shot === day; let dropped = false; const cut = new Cut(), at = new THREE.Vector2(), was_ = new THREE.Vector2()
  b.coat(look.base, look.belly); b.reset(); Object.assign(b, { view: 'basket', showTamper: false, finger: null, pull: 0, lock: 0, grinding: false, tamperY: 1.6 }); b.roast(puck.roast)
  const slider = (label: string, words: string[], get: number, set: (v: number) => void) => { const w = h('div'), l = h('label', '', label), v = h('span', '', five(words, get)), i = h('input', 'slider'); i.type = 'range'; i.min = '0'; i.max = '1'; i.step = '0.01'; i.value = String(get); const bar = () => i.style.setProperty('--p', `${+i.value * 100}%`); bar(); i.setAttribute('aria-label', label); l.append(v); i.oninput = () => { bar(); const k = +i.value; v.textContent = five(words, k); set(k) }; i.onchange = () => ctx.audio.play('rotate'); w.append(l, i); return w }
  const go = (p: Phase) => {
    phase = p; c.at(p === 'grind' || p === 'level' ? 'Grind' : p === 'tamp' ? 'Press' : 'Pull'); idle = 0; was = hand.down; c.buttons(); c.side(null); b.finger = null; b.grinding = false
    if (p === 'grind') { const s = h('div'); s.append(slider('Beans', ROASTS, puck.roast, k => { puck.roast = C.roast = k; b.roast(k) }), slider('Grind', GRINDS, puck.grind, k => { puck.grind = C.grind = k })); c.side(s) }
    if (p === 'level') { puck.dose = b.dose; c.buttons(['Flat enough', () => go('tamp')]) }
    if (p === 'tamp') { puck.level = Math.min(1, b.level * 1.15 + 0.05); b.showTamper = true; b.tamperY = 1.6 }
    if (p === 'lock') { b.showTamper = false; b.view = 'machine'; ctx.audio.play('place') }
    if (p === 'pull') { ctx.audio.play('set'); shot = new Shot(puck); dropped = false }
    if (p !== 'pull') cut.stop(); if (p === 'done') { if (!auto) last = { puck: { ...puck }, out: shot!.out }; b.pull = 0; running = false; const [t, n] = tasteOf(shot!); c.words(n, t); c.tools(); ready.shot = day; out = { shot: shot!, taste: t, note: n, dark: shot!.dark, own: !auto && !helped }; c.buttons(['Another shot', () => { b.reset(); b.view = 'basket'; b.lock = 0; shot = null; tools(); go('grind') }], [c.want?.milk !== false ? 'On to the milk' : c.want.glass ? 'On to the glass' : c.want.who ? 'Serve it' : 'Set it down', () => give(out!)]) }
  }
  /** the basket as somebody else would have filled it */ const packed = (q: Puck) => { b.finger = null; b.grinding = b.showTamper = false; b.at.set(0, 0); b.reset(); b.fill(q.dose); Object.assign(puck, q); b.pressed = q.tamp; b.shape(); b.view = 'machine'; b.lock = 1; c.side(null) }
  const again = () => { if (!last) return; c.same = true; packed(last.puck); go('pull'); auto = 1; running = true; b.pull = 1; c.words('', 'Same again'); c.tools(['By hand', () => { auto = 0; c.same = false; b.reset(); b.view = 'basket'; b.lock = b.pull = 0; running = false; shot = null; tools(); go('grind') }], ['Skip', skip]) }
  const skip = () => { if (phase === 'done') return; helped = true; const o = c.same && last ? last : { puck: { ...IDEAL, grind: puck.grind, roast: puck.roast }, out: 36 }; if (phase !== 'pull') packed(o.puck); shot ??= new Shot(puck); while (shot.out < o.out && shot.t < 130) shot.step(1 / 30); go('done') }
  const tools = () => c.tools(...(last ? [['Same again', again] as [string, () => void]] : []), ...(quick && phase === 'tamp' ? [['Grind it fresh', () => { b.reset(); b.view = 'basket'; b.lock = b.pull = 0; running = false; shot = null; go('grind'); tools() }] as [string, () => void]] : []), ['Make the whole cup for me', () => { c.all = true; self() }], ['Do this step for me', self]), self = () => { if (!auto && phase !== 'done') { auto = 1; c.words(''); c.side(null); c.tools(['By hand', () => { auto = 0; c.all = false; idle = 0; b.finger = null; tools() }], ['Skip', skip]) } }; if (quick && !c.all && !c.same) { packed({ ...IDEAL, grind: C.grind, roast: C.roast, tamp: 0 }); b.view = 'basket'; b.lock = 0; go('tamp') } else go('grind'); tools(); if (c.all) self(); else if (c.same) again(); pullTest = { get phase() { return phase }, puck, get shot() { return shot } }
  const stop = () => { if (shot && shot.out > 2) { ctx.audio.play('rotate', { pitch: 0.8 }); go('done'); cut.play('bloom', 1.5, BLOOM, undefined, c.same) } }
  const mill = ctx.audio.held('grind'), pump = ctx.audio.held('pump'), drip = ctx.audio.held('drip')
  return { on: 'bar', done, end() { b.eye = null; mill.stop(); pump.stop(); drip.stop() }, tick(dt, w, hh) {
    const looking = cut.on; b.eye = cut.tick(dt, hand); const press = hand.down || hand.key, hit = press && !was && !looking; idle += dt; if ((c.all && idle > 1.0 || c.same && idle > 0.5 || quick && !auto && idle > 1.2 && (c.want?.milk !== false || c.want.glass)) && phase === 'done' && out && !cut.on) give(out); b.aim(hand.x, hand.y, at); const rr = at.length(), sound = (s: 'rustle', every: number, pitch: number, volume: number) => { if ((hum -= dt) < 0) { hum = every; ctx.audio.play(s, { pitch, volume }) } }
    if (auto && phase === 'grind') { auto += dt * 5; at.set(Math.sin(auto) * 0.24, Math.cos(auto * 0.7) * 0.24) }
    if (phase === 'grind') {
      const inside = auto || rr < 1.3; if (rr > 0.5 && !auto) at.multiplyScalar(0.5 / rr); b.at.lerp(at, 1 - Math.exp(-dt * 14)); const on = auto ? b.dose < 18 : press && !!inside && b.dose < 22; b.grinding = on
      if (on) { idle = 0; b.drop(dt * (9 - 3 * puck.grind) * (auto ? 1.7 : 1)); b.shape() }
      if (!auto) c.words(b.dose < 1 ? 'Hold to grind, and move about so it falls evenly.' : b.dose < 15 ? 'Keep holding. The basket likes to be nearly full.' : b.dose < 19.5 ? 'Let go, that is enough. About a basketful.' : 'Let go now. It is heaped, and the water will have to push.')
      if (b.dose > 8 && idle > 0.25 && !on) { if (auto) go('level'); else if (!c.root.querySelector('.cf-btns button')) c.buttons(['Enough', () => go('level')]) }
    } else if (phase === 'level') {
      if (auto) { auto += dt * 9; at.set(Math.sin(auto) * 0.45, Math.cos(auto * 1.31) * 0.45); b.finger = b.finger ?? at.clone() }
      if (auto || press && rr < 1.1) { if (rr > 0.62 && !auto) at.multiplyScalar(0.62 / rr); if (!b.finger) { b.finger = at.clone(); was_.copy(at) } b.sweep(was_.x, was_.y, at.x, at.y); if (was_.distanceTo(at) > 0.01) sound('rustle', 0.16, 1.4, 0.10); was_.copy(at); b.finger.copy(at); b.shape() } else b.finger = null
      if (!auto) c.words(b.level > 0.8 ? 'That will do. Flat as a pond.' : b.level > 0.5 ? 'Keep smoothing. One side still lies lower.' : 'Draw a finger through it until it lies flat. Water always finds the low side.'); else if (idle > 0.6) go('tamp')
    } else if (phase === 'tamp') {
      const rest = b.surfaceY, on = auto ? puck.tamp < 0.65 : press; if (on && b.tamperY <= rest + 0.02) { if (auto ? !puck.tamp : !was) ctx.audio.play('tamp'); puck.tamp = Math.min(1, puck.tamp + dt * (auto ? 1.6 : 0.95)); b.pressed = puck.tamp; b.shape(); }
      b.tamperY += ((on || puck.tamp > 0 && after < 0.15 ? b.surfaceY : 1.0) - b.tamperY) * (1 - Math.exp(-dt * 13)); if ((!on || puck.tamp >= 1) && puck.tamp > 0.04) after += dt; else after = 0
      if (!auto) c.words(puck.tamp < 0.05 ? 'Hold to press the coffee down. Let go when it feels like enough.' : puck.tamp < 0.4 ? 'Keep holding. That is only lightly.' : puck.tamp < 0.75 ? (b.level > 0.6 ? 'Let go. Firm, like a handshake.' : 'Let go. Firm, though it leans a little to one side.') : 'With the whole animal.'); if (after > 0.25) { after = 0; go('lock') }
    } else if (phase === 'lock') {
      if (hit) x0 = hand.x; if (auto) { if (idle > 0.35) b.lock = Math.min(1, b.lock + dt * 3.4) } else if (hand.key) b.lock = Math.min(1, b.lock + dt * 1.6); else if (hand.down) { b.lock = Math.min(1, Math.max(b.lock, (hand.x - x0) * 2.3)) } else if (b.lock < 0.6) b.lock *= Math.exp(-dt * 4)
      c.words(auto ? '' : b.lock > 0.12 ? 'Keep dragging to the right. It clicks home by itself.' : 'Drag to the right to lock it into the machine.'); if (!auto && !hand.down && b.lock >= 0.6) b.lock = Math.min(1, b.lock + dt * 2); if (b.lock >= 0.97) { b.lock = 1; go('pull') }
    } else if (phase === 'pull' && shot) {
      if (!running) { c.words(auto ? '' : 'Tap to start the coffee.'); if (hit || auto && idle > 0.2) { running = true; b.pull = 1; ctx.audio.play('set', { pitch: 0.7 }); c.buttons(['Stop', stop]) } }
      else { if (!dropped && shot.out > 0.05) { dropped = true; cut.play('drops', 1.3, DROPS, undefined, c.same) } shot.step(dt * (c.same ? 2.4 : auto || quick ? 1.6 : 1)); const bl = shot.blond; if (!auto) c.words(shot.out <= 0 ? 'Wait a moment. The coffee is drinking first.' : shot.thread < 0.35 ? 'Wait. Here come the first drops.' : shot.balance < -0.2 && bl < 0.85 ? 'Wait a little. It is dark, and thick as honey.' : bl < 0.6 ? 'Tap to stop, now or a little later. Hazel is the sweet part.' : bl < 0.85 ? 'Tap to stop. It is turning pale.' : 'Tap to stop now. It has nothing more to say.')
        if (hit && shot.out > 2 || auto && shot.out >= (c.same && last ? last.out : 36) || shot.out > 75 || shot.t > 130) stop() }
    }
    if (auto && phase !== 'done') c.words(phase === 'grind' ? 'Grind the beans into the basket.' : phase === 'level' ? 'Smooth it flat.' : phase === 'tamp' ? 'Press it down, firmly.' : phase === 'lock' ? 'Lock it into the machine.' : 'Pull the lever, and wait for two dark threads.', c.same ? 'Same again' : undefined)
    const run = phase === 'pull' && running && shot; mill.set(phase === 'grind' && b.grinding ? 1 : 0, puck.grind); pump.set(run ? 0.8 : 0, 0.5); drip.set(run && run.out > 0 ? 1 : 0, run ? run.thread : 0)
    was = press; if (w && hh) b.draw(dt, w, hh, shot, shot ? shot.out / 42 : 0, (c as { blind?: boolean }).blind)
  } }
}
