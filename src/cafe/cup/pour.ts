import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { C, h } from '../state.ts'
import { handAt, lengthOf, type Pattern } from './hands.ts'
import type { Pour } from './sim.ts'
import { CupStage } from './stage.ts'

const CSS = `.cf{position:relative;height:min(640px,100%);min-height:430px;border-radius:var(--radius);overflow:hidden;background:#1c120c}.cf-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:none;transition:opacity .6s}.cf.done .cf-canvas{cursor:default}.cf.wait .cf-canvas{opacity:0}
.cf-say{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:14px;padding:60px 22px 18px;color:#f6ecdc;background:linear-gradient(#1c120c00,#1c120cd9);pointer-events:none;font-size:var(--t-l);line-height:1.25}.cf-say .grow{max-width:34em}.cf-say .h1{color:#fff6e6;font-size:26px;margin-bottom:3px}.cf-say button,.cf-top button{pointer-events:auto}.cf-say .btn:not(.main){color:var(--ink)}
.cf-top{position:absolute;top:14px;right:14px;display:flex;gap:8px}.cf-lift{display:none}@media (pointer:coarse){.cf-lift{display:block}}`
let styled = false, stage: CupStage | null = null, tick: ((dt: number) => void) | null = null, warm = false
export const pourTick = (dt: number) => tick?.(dt)
/** What came before: how the shot was pulled and the milk steamed. Perfect unless somebody made them by hand. */
export interface Made { /** -0.4 pale .. 0.4 dark crema */ dark: number; /** 0 thin .. 0.5 silk .. 1 stiff */ foam: number; matcha?: boolean }
export interface Poured { name: string; img: string }

/** Says what it is from how it was poured, never how good it is. */
function nameIt(g: { white: number; turns: number; drops: number; pulled: boolean }) {
  if (g.white < 0.25) return ['Plain and brown', 'Nothing on top. It tastes the same, and some people prefer not to be drawn at.']
  if (g.turns >= 5) return g.pulled ? ['A fern', 'It was not there a moment ago, and now it has leaves.'] : ['Ripples', 'As if somebody had dropped a very small stone in it.']
  if (g.drops >= 3) return g.pulled ? ['A tulip', 'One petal behind another, all leaning the same way.'] : ['Three moons', 'Stacked, which moons do not usually allow.']
  if (g.pulled) return ['A heart', 'Whoever gets this one may read something into it.']
  return ['A moon', 'Round, and quite sure of itself.']
}
/** Opens the cup for pouring. Resolves with the finished cup, or null when put down. */
export function openPour(ctx: Ctx, made: Made = { dark: 0, foam: 0.5 }): Promise<Poured | null> {
  if (!styled) { const s = h('style'); s.textContent = CSS; document.head.append(s); styled = true }
  stage ??= new CupStage(ctx.quality === 'high' ? 1024 : ctx.quality === 'medium' ? 768 : 512); const st = stage, look = ctx.player.look
  st.look({ glaze: C.glaze, green: made.matcha ? 1 : 0, fur: look.base, tip: look.belly })
  const root = h('div', 'cf'), say = h('div', 'cf-say'), line = h('div', 'grow'), top = h('div', 'cf-top'), again = h('button', 'btn small', 'Start again'), auto = h('button', 'btn small', 'Just make it'), lifter = h('button', 'btn small cf-lift', 'Lift the jug'); say.append(line); top.append(lifter, auto, again); root.append(st.r.domElement, say, top)
  let result: Poured | null = null, close = (_: Poured | null) => {}; const out = new Promise<Poured | null>(r => { close = r })
  let low = false, high = false, latch = false, nx = 0.4, ny = -0.5, over = false, act: { p: Pattern; t: number } | null = null, told = '', still = 0
  const at = new THREE.Vector2(0.3, -0.5), to = new THREE.Vector2(), p: Pour = { x: 0, y: 0, vx: 0, vy: 0, flow: 0, float: 0 }, milk = { foam: made.foam }
  let g = { white: 0, turns: 0, drops: 0, pulled: false }, was = false, side = 0, ext = 0, pull = 0, y0 = 0
  const tell = (t: string) => { if (t !== told) { told = t; line.replaceChildren(h('div', '', t)) } }
  const start = () => { st.begin(C.poured + ctx.clock.day * 7 + 1, made.dark); over = low = high = false; act = null; still = 0; g = { white: 0, turns: 0, drops: 0, pulled: false }; root.classList.remove('done'); say.querySelectorAll('button').forEach(b => b.remove()); told = ''; auto.disabled = false }
  const finish = () => {
    over = true; act = null; root.classList.add('done'); C.poured++; const [name, note] = nameIt(g), img = st.snapshot(256); result = { name, img }; C.cups = [{ img, name, day: ctx.clock.day }, ...C.cups].slice(0, 12); ctx.audio.play('set'); told = ''; say.querySelectorAll('button').forEach(b => b.remove()); line.replaceChildren(h('div', 'h1', name), h('div', '', note))
    const give = h('button', 'btn main', 'Set it down'), more = h('button', 'btn', 'Pour another'); give.onclick = () => ctx.ui.close('cafe-pour'); more.onclick = () => { ctx.audio.play('ui-click'); start() }; say.append(more, give)
  }
  again.onclick = () => { ctx.audio.play('ui-click'); start() }; auto.onclick = () => { if (!over && !act) { ctx.audio.play('ui-click'); act = { p: (['heart', 'tulip', 'rosetta'] as const)[C.poured % 3], t: -(0.6 - st.level) / 0.115 - 0.3 }; auto.disabled = true } }; lifter.onclick = () => { latch = !latch; lifter.classList.toggle('main', latch) }
  const el = st.r.domElement, move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); nx = (e.clientX - r.left) / r.width * 2 - 1; ny = 1 - (e.clientY - r.top) / r.height * 2 }, down = (e: PointerEvent) => { e.preventDefault(); if (!e.isPrimary) { high = true; return } move(e); if (e.pointerType === 'touch') st.aim(nx, ny, at); el.setPointerCapture(e.pointerId); if (e.button === 2) high = true; else low = true }, up = (e: PointerEvent) => { if (!e.isPrimary) high = false; else low = high = false }, menu = (e: Event) => e.preventDefault()
  // the second button of a mouse arrives as a move, not as a press, while the first is held
  const chord = (e: PointerEvent) => { if (e.isPrimary && e.pointerType === 'mouse' && !over) { high = (e.buttons & 2) > 0; low = (e.buttons & 1) > 0 } if (e.isPrimary) move(e) }
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', chord); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', menu)
  let key = false; const keys = (e: KeyboardEvent) => { if (over || (e.code !== 'Space' && !e.code.startsWith('Shift'))) return false; key = true; return true }, ku = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code.startsWith('Shift')) key = false }; addEventListener('keyup', ku)
  const frame = (dt: number) => {
    const deep = 1 - THREE.MathUtils.smoothstep(st.level, 0.47, 0.6); let flow = 0, lift = 1
    if (act && !over) {
      act.t += dt; const T = lengthOf(act.p), q = act.t > 0 ? handAt(act.p, Math.min(act.t, T), dt) : null
      if (act.t <= 0) { const a = act.t * 5; to.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28 - 0.1); p.vx = (to.x - at.x) / dt * 0.3; p.vy = (to.y - at.y) / dt * 0.3; at.lerp(to, 0.3); flow = act.t > -0.25 ? 0 : 0.8 } else if (q) { at.set(q.x, q.y); p.vx = q.vx; p.vy = q.vy; flow = act.t >= T ? 0 : q.flow; lift = 1 - q.float }
      if (act.t > T + 0.5) { if (st.level < 0.9) st.level = Math.min(1, st.level + dt * 0.1); finish() }
    } else {
      st.aim(nx, ny, to); const k = 1 - Math.exp(-dt * 26), ox = at.x, oy = at.y; at.lerp(to, k); p.vx = (at.x - ox) / dt; p.vy = (at.y - oy) / dt
      if (!over && (low || high || key && low)) { lift = high || key || latch ? 1 : 0; flow = lift ? 0.62 : 0.78 }
    }
    p.x = at.x; p.y = at.y; p.flow += (flow - p.flow) * (1 - Math.exp(-dt * 14)); if (flow === 0 && p.flow < 0.03) p.flow = 0; const f = (1 - lift) * (1 - deep); p.float += (f - p.float) * (1 - Math.exp(-dt * 18))
    const pouring = p.flow > 0.05
    if (!over && pouring) {
      st.level = Math.min(1, st.level + dt * p.flow * (st.level < 0.6 ? 0.15 : lift ? 0.05 : 0.062)); st.mixed = Math.max(st.mixed, THREE.MathUtils.smoothstep(st.level, 0.26, 0.6)); if (p.float > 0.6) g.white += dt
      // what the hand did: turns of a wiggle, separate drops, a line drawn through
      if (p.float > 0.6) { if (!was) { g.drops++; ext = at.x } if (side >= 0 && at.x < ext - 0.07) { side = -1; g.turns += 0.5; ext = at.x } else if (side <= 0 && at.x > ext + 0.07) { side = 1; g.turns += 0.5; ext = at.x } else ext = side > 0 ? Math.max(ext, at.x) : side < 0 ? Math.min(ext, at.x) : ext }
      if (p.float < 0.3 && st.level > 0.62 && g.white > 0.2) { if (!pull) y0 = at.y; pull += dt; if (Math.abs(at.y - y0) > 0.45) g.pulled = true } else pull = 0
    }
    was = pouring && p.float > 0.6
    if (!over && !act) { still = pouring ? 0 : still + dt; if (st.level >= 1) finish()
      else tell(st.level < 0.3 ? 'Hold to pour. The cup is deep yet, so the milk will go under.' : st.level < 0.56 ? 'Keep going, round and round. It turns from dark to caramel.' : g.white < 1.8 ? 'Now it lies on top. Stay still and it spreads; wiggle, and it folds into leaves.' : matchMedia('(pointer: coarse)').matches ? 'Lift the jug for a thin stream that draws a line through it all.' : 'Right button, or Space while you pour, lifts the jug: a thin stream that draws a line through it all.')
      if (g.white > 0.3 && still > 1.2 && !say.querySelector('button')) { const b = h('button', 'btn main', 'That is it'); b.onclick = finish; say.append(b) } else if (still === 0 && !over) say.querySelectorAll('button').forEach(b => b.remove()) }
    st.step(dt, pouring ? p : null, milk, over ? { x: 2.6, y: -1.6, rest: true } : { x: at.x, y: at.y })
    if ((hum -= dt) < 0 && pouring) { hum = 0.13; ctx.audio.play('water', { pitch: 0.75 + st.level * 0.7 + p.float * 0.12, volume: 0.10 + 0.08 * (1 - p.float) }) }
  }; let hum = 0, ready = warm, drawn = 0; root.classList.toggle('wait', !warm)
  tick = dt => { if (!ready || !root.isConnected) return; frame(Math.min(dt, 0.05)); const w = root.clientWidth, hh = root.clientHeight; if (w && hh && !(pourTest?.blind)) st.draw(w, hh); if (++drawn === 2) root.classList.remove('wait') }
  pourTest = { st, blind: false, press: (x, y, l, hi = false) => { nx = x; ny = y; low = l; high = hi }, auto: () => auto.click(), get over() { return over }, get name() { return result?.name ?? '' }, get g() { return g } }
  start(); ctx.ui.open({ id: 'cafe-pour', title: made.matcha ? 'Matcha' : 'The cup', element: root, width: 'full', keys, onClose: () => { tick = null; removeEventListener('keyup', ku); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', chord); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('contextmenu', menu); close(result) } })
  if (!warm) { st.pose(); const go = () => { ready = warm = true }; st.r.compileAsync(st.s, st.cam).then(go, go) }
  return out
}
export let pourTest: { st: CupStage; /** simulate without drawing */ blind: boolean; press(x: number, y: number, low: boolean, high?: boolean): void; auto(): void; readonly over: boolean; readonly name: string; readonly g: unknown } | null = null
