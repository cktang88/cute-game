import type * as THREE from 'three'
import { picto, type Verb, W } from './rail.ts'
import type { Ctx } from '../core/types.ts'
import { lens } from './cup/lens.ts'
import { noise, room } from './cup/kit.ts'
import { CupStage, kitchen } from './cup/stage.ts'
import { Bar } from './bar/scene.ts'
import { Bowl } from './bowl/scene.ts'
import { TartStage } from './tart/scene.ts'
import { DoughStage } from './dough/scene.ts'
import { GlassStage } from './glass/scene.ts'
import { Macro } from './film/macro.ts'
import { h } from './state.ts'
/** One panel, one canvas, one line of words. A drink is a list of steps that take turns with it. */
const CSS = `.cf{position:relative;height:min(660px,100%);min-height:430px;border-radius:var(--radius);overflow:hidden;background:#1c120c}.cf-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;transition:opacity .25s}.cf.hold .cf-canvas{cursor:none}.cf.wait .cf-canvas{opacity:0}
.cf-say{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:14px;padding:60px 22px 18px;color:#f6ecdc;text-shadow:0 1px 5px #1c120ccc;background:linear-gradient(#1c120c00,#1c120c9c);pointer-events:none;font-size:var(--t-l);line-height:1.25}.cf-say .words{flex:1;max-width:34em}.cf-say .h1{color:#fff6e6;font-size:26px;margin-bottom:3px}.cf-say button,.cf-top>*,.cf-side{pointer-events:auto}.cf-say .btn:not(.main){color:var(--ink)}.cf-btns{margin-left:auto;display:flex;gap:10px;align-items:center}
.cf-top{position:absolute;top:14px;right:14px;display:flex;flex-direction:column;align-items:flex-end;gap:8px}.cf-side{position:absolute;left:16px;top:16px;width:236px;padding:14px 16px 15px;border-radius:var(--radius);background:var(--panel);color:var(--ink);display:flex;flex-direction:column;gap:8px}.cf-side label{display:flex;justify-content:space-between;font-weight:700}.cf-side label span{font-weight:500;color:var(--ink-soft)}.cf-side input{width:100%}
.cf-rail{position:absolute;top:12px;left:50%;translate:-50% 0;display:flex;gap:4px;pointer-events:none;color:#f6ecdc;padding:6px 8px 5px;border-radius:var(--radius);background:#1c120ca8}.cf-rail:empty,.cf:not(.railed) .cf-rail{display:none}.cf-rail div{display:grid;justify-items:center;gap:1px;width:52px;opacity:.5;font-size:14px;line-height:1.1}.cf-rail svg{width:30px;height:30px}.cf-rail .past{opacity:.75}.cf-rail .now{opacity:1;color:#33271d;background:#f6ecd6;border-radius:6px;padding:3px 0;margin:-3px 0;font-weight:700}.cf-w{position:absolute;left:50%;bottom:86px;translate:-50% 0;width:150px;height:78px;padding:8px 12px;border-radius:var(--radius);background:#1c120cb0;color:#f6ecdc;opacity:0;transition:opacity .25s;pointer-events:none}.cf-w.on{opacity:1}.cf-w svg{width:100%;height:100%}@media (max-width:640px){.cf.railed .cf-top{top:62px}.cf-rail{top:6px}.cf-rail div{width:44px}.cf-rail svg{width:24px;height:24px}.cf-rail span{font-size:12px}.cf.railed .cf-side,.cf.railed .cf-slip{margin-top:52px}}
.cf{outline:none}.cf-slip{position:absolute;left:18px;top:18px;rotate:.8deg;max-width:min(270px,34%);padding:14px 20px 12px;background:#f6ecd6;color:#33271d;font-size:var(--t-m,17px);line-height:1.25;box-shadow:0 8px 20px -8px #0009;pointer-events:none;text-wrap:balance}.cf-slip b{display:block}
.cf-lift{display:none}@media (pointer:coarse){.cf-lift{display:block}}@media (max-width:640px){.cf-side{width:176px;padding:10px 12px;top:70px;left:10px}.cf-slip{top:70px;left:10px;max-width:75%;padding:9px 13px 8px;font-size:15px}.cf-top{left:8px;right:8px;top:10px;flex-flow:row wrap;justify-content:flex-end;gap:6px}.cf-say{flex-direction:column;align-items:stretch;gap:10px;padding:56px 16px 14px}.cf-say .words{flex:none}.cf-btns{margin-left:0;justify-content:flex-end;flex-wrap:wrap}}@media (pointer:coarse){.cf .btn,.tr .btn{min-height:54px;min-width:64px}}`
let styled = false, stage: CupStage | null = null, bar: Bar | null = null, bowl: Bowl | null = null, dough: DoughStage | null = null, tart: TartStage | null = null, glass: GlassStage | null = null, macro: Macro | null = null, frame: ((dt: number) => void) | null = null
const ready = new Set<Picture>(), asked = new Map<Picture, Promise<void>>()
const picture = (ctx: Ctx, k: Picture): { s: THREE.Scene; cam: THREE.PerspectiveCamera } => { const cup = getCup(ctx); return k === 'cup' ? cup : k === 'bar' ? bar ??= new Bar(cup.r) : k === 'bowl' ? bowl ??= new Bowl(cup.r) : k === 'dough' ? dough ??= new DoughStage(cup.r) : k === 'glass' ? glass ??= new GlassStage(cup.r) : k === 'macro' ? macro ??= new Macro(cup.r) : tart ??= new TartStage(cup.r) }
/** For the tests. */
export const pictures = { prepare: (ctx: Ctx, l: Picture[]) => prepare(ctx, l), cup: (ctx: Ctx) => getCup(ctx), picture: (ctx: Ctx, k: Picture) => picture(ctx, k), warm: (ctx: Ctx, k: Picture) => warm(ctx, k), left: () => queue ? queue.length + +held : -1 }
/** Makes a picture ready to be looked at, once. */
function warm(ctx: Ctx, k: Picture) { let p = asked.get(k); if (!p) { const cup = getCup(ctx), o = picture(ctx, k); if (k === 'cup') cup.pose(); const done = () => { ready.add(k) }; p = Promise.all([lens.ready(cup.r, o.s, o.cam), k === 'cup' ? lens.small(cup.r, cup.sim.materials) : k === 'glass' ? lens.small(cup.r, glass!.flow.materials, glass!.flow.target) : null]).then(done, done); asked.set(k, p) } return p }
const LIVE = !new URLSearchParams(location.search).has('test')
const AHEAD = LIVE || new URLSearchParams(location.search).has('warm')
let queue: { k?: Picture; f: () => unknown }[] | null = null, wait = 0, held = false, mine: Picture[] = []
/** Gets pictures ready before anybody looks at them: one small piece at a time, with a breath between them. Those asked for last come first. */
export function prepare(ctx: Ctx, l: Picture[]) {
  mine = l; if (!AHEAD) return; queue ??= [() => { noise() }, () => { kitchen() }, () => { room(kitchen()) }, () => { room(kitchen(), true) }, () => { getCup(ctx) }].map(f => ({ f }))
  const rest = queue.filter(q => q.k && !l.includes(q.k)); queue = [...queue.filter(q => !q.k), ...l.filter(k => !asked.has(k)).flatMap(k => [{ k, f: () => { picture(ctx, k) } }, { k, f: () => warm(ctx, k) }]), ...rest]
}
const ahead = (dt: number, here = false) => { if (!queue?.length || held || here && queue[0].k && !mine.includes(queue[0].k) || (wait += dt) <= 0.12) return; wait = 0; const p = queue.shift()!.f(); if (p instanceof Promise) { held = true; void p.finally(() => { held = false }) } }
export const counterTick = (dt: number) => { if (frame) frame(dt); else ahead(dt) }
export interface Hand { /** pointer, -1..1 across the picture */ x: number; y: number; down: boolean; second: boolean; /** Space or Shift */ key: boolean; space: boolean; shift: boolean; touch: boolean }
/** An order: whose, in their words, and whether there is milk in it. */
export interface Want { who?: string; say?: string; milk?: boolean }
export type Picture = 'cup' | 'bar' | 'bowl' | 'dough' | 'tart' | 'glass' | 'macro'
export interface Step<T> { /** which picture is up */ on: Picture; tick(dt: number, w: number, h: number): void; keys?(e: KeyboardEvent, down: boolean): boolean; end?(): void; done: Promise<T> }
export interface Counter {
  ctx: Ctx; root: HTMLElement; hand: Hand; readonly cup: CupStage; readonly bar: Bar; readonly bowl: Bowl; readonly dough: DoughStage; readonly tart: TartStage; readonly glass: GlassStage; readonly macro: Macro
  words(t: string, title?: string): void; /** Buttons at the lower right, main one last. */ buttons(...b: [string, () => void][]): void; tools(...b: [string, () => void][]): void; side(e: HTMLElement | null): void; /** the row of small pictures: which steps this drink has, and which one it is now */ rail(l: Verb[]): void; at(v: Verb): void; /** the moving W that says how to whisk */ hint(on: boolean): void
  /** every step makes itself, one after the other */ all: boolean; /** the machine's part again as it was last time, quickly; the pour stays in the player's paws */ same: boolean; /** what was asked for, if it was for somebody */ readonly want: Want | null; run<T>(s: (c: Counter) => Step<T>): Promise<T>; close(): void; readonly closed: boolean
}
export let counterTest: (Counter & { /** simulate without drawing */ blind: boolean; /** seconds of play */ time: number; /** the step that is up */ readonly on: string }) | null = null
export function getCup(ctx: Ctx): CupStage
export function getCup(ctx: Ctx, make: boolean): CupStage | null
/** The one cup there is a renderer for; `make` false only looks whether it has been taken out yet. */
export function getCup(ctx: Ctx, make = true) { if (!stage && !make) return null; return stage ??= new CupStage(+(new URLSearchParams(location.search).get('cup') ?? 0) || (ctx.quality === 'high' ? 896 : ctx.quality === 'medium' ? 704 : 512)) }
/** nobody is at the counter */
export const idle = () => !frame
/** Lays out the counter. `gone` is called when it is put away, however that happens. */
export function openCounter(ctx: Ctx, title: string, gone: () => void, want: Want | null = null): Counter {
  if (!styled) { const s = h('style'); s.textContent = CSS; document.head.append(s); styled = true }
  const cup = getCup(ctx), el = cup.r.domElement, root = Object.assign(h('div', 'cf wait'), { tabIndex: -1 }), say = h('div', 'cf-say'), line = h('div', 'words'), btns = h('div', 'cf-btns'), top = h('div', 'cf-top'), rail = h('div', 'cf-rail'), hint = h('div', 'cf-w'); say.append(line, btns); root.dataset.focus = ''; hint.innerHTML = W; root.append(el, say, top, rail, hint); if (want?.say) { const n = h('div', 'cf-slip'); n.append(h('b', '', want.who ?? ''), h('div', '', want.say)); root.append(n) }
  let step: Step<unknown> | null = null, name = '', turn = 0, told = '', panel: HTMLElement | null = null, shut = false; const hand: Hand = { x: 0.3, y: -0.4, down: false, second: false, key: false, space: false, shift: false, touch: false }; /* a press shorter than a frame is still a press: it is let go only once a frame has seen it */ let seenDown = true, seenKey = true, offDown = false, offKey = false
  const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); hand.x = (e.clientX - r.left) / r.width * 2 - 1; hand.y = 1 - (e.clientY - r.top) / r.height * 2 }
  const down = (e: PointerEvent) => { e.preventDefault(); if (!e.isPrimary) { hand.second = true; return } move(e); hand.touch = e.pointerType === 'touch'; el.setPointerCapture(e.pointerId); if (e.button === 2) hand.second = true; hand.down = true; seenDown = offDown = false }, up = (e: PointerEvent) => { hand.second = false; if (e.isPrimary) { if (seenDown) hand.down = false; else offDown = true } }
  // the second button of a mouse arrives as a move, not as a press, while the first is held
  const moved = (e: PointerEvent) => { if (!e.isPrimary) return; move(e); if (e.pointerType === 'mouse' && hand.down) { hand.second = (e.buttons & 2) > 0; if (!e.buttons && !offDown) hand.down = false } }, menu = (e: Event) => e.preventDefault(), away = () => { hand.down = hand.second = hand.key = hand.space = hand.shift = offDown = offKey = false; seenDown = seenKey = true }
  const on: [string, (e: never) => void][] = [['pointerdown', down], ['pointermove', moved], ['pointerup', up], ['pointercancel', up], ['contextmenu', menu]]; for (const [k, f] of on) el.addEventListener(k, f as EventListener)
  const isKey = (e: KeyboardEvent) => e.code === 'Space' || e.code.startsWith('Shift'), keyed = (e: KeyboardEvent) => { if (step?.keys?.(e, true)) return true; if (!isKey(e) || e.code === 'Space' && root.contains(document.activeElement) && document.activeElement instanceof HTMLButtonElement && (!e.isTrusted || btns.contains(document.activeElement)) /* Space is the paw; only a gamepad presses the small buttons with it */) return false; /* held on from the step before, it does nothing until it is pressed anew */ if (e.repeat && !hand.key) return true; if (e.code !== 'Space') hand.shift = true; else hand.space = true; if (!hand.key) seenKey = false; hand.key = true; offKey = false; return true }, ku = (e: KeyboardEvent) => { step?.keys?.(e, false); if (!isKey(e)) return; if (e.code === 'Space') hand.space = false; else hand.shift = false; if (hand.space || hand.shift) return; if (seenKey) hand.key = false; else offKey = true }; addEventListener('keyup', ku); addEventListener('blur', away)
  const make = (l: [string, () => void][], small: boolean) => l.map(([t, f], i) => { const b = h('button', 'btn' + (small ? ' small' : i === l.length - 1 ? ' main' : ''), t); b.onclick = () => { ctx.audio.play('ui-click'); b.blur(); f() }; return b })
  const C: Counter & { blind: boolean; time: number; readonly on: string } = {
    get on() { return step ? name : '' }, ctx, root, hand, blind: false, time: 0, all: false, same: false, want, cup, get bar() { return picture(ctx, 'bar') as Bar }, get bowl() { return picture(ctx, 'bowl') as Bowl }, get dough() { return picture(ctx, 'dough') as DoughStage }, get tart() { return picture(ctx, 'tart') as TartStage }, get glass() { return picture(ctx, 'glass') as GlassStage }, get macro() { return picture(ctx, 'macro') as Macro }, get closed() { return shut },
    words(t, title) { const k = (title ?? '') + '|' + t; if (k === told) return; told = k; line.replaceChildren(...(title ? [h('div', 'h1', title)] : []), h('div', '', t)) },
    buttons(...b) { btns.replaceChildren(...make(b, false)) }, tools(...b) { top.replaceChildren(...make(b, true)) }, side(e) { panel?.remove(); panel = e; if (e) { e.classList.add('cf-side'); root.append(e); /* below the order, which stays readable */ const n = root.querySelector('.cf-slip') as HTMLElement | null; if (n) e.style.top = n.offsetTop + n.offsetHeight + 12 + 'px' } },
    rail(l) { rail.replaceChildren(...l.map(v => { const e = h('div'); e.dataset.v = v; e.innerHTML = picto(v); e.append(h('span', '', v)); return e })); rail.setAttribute('aria-label', 'Steps: ' + l.join(', ')); root.classList.toggle('railed', l.length > 1) },
    at(v) { let past = true; for (const e of rail.children as unknown as HTMLElement[]) { const now = e.dataset.v === v; if (now) past = false; e.className = now ? 'now' : past ? 'past' : ''; if (now) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current') } },
    hint(v) { hint.classList.toggle('on', v) },
    async run(f) { step?.end?.(); C.words(''); C.buttons(); C.tools(); C.side(null); away(); root.classList.remove('hold'); const s = f(C); name = `${++turn} ${s.on}`; step = s as Step<unknown>; return await s.done },
    close() { ctx.ui.close('cafe') },
  }; counterTest = C; ctx.audio.scene('cafe')
  let seen = performance.now(), quiet = 0; frame = dt => { if (!step || !root.isConnected) return; const k = step.on, ok = ready.has(k); if (!ok) void warm(ctx, k); /* the next pictures of this drink, while nothing moves: under a still clip, or when the paw has rested a moment */ quiet = hand.down || hand.key ? 0 : quiet + dt; if (k === 'macro' || quiet > 0.6) ahead(dt, true); root.classList.toggle('wait', !ok); const now = performance.now(), gone = (now - seen) / 1000; seen = now; if (!ok) return; const w = root.clientWidth, hh = root.clientHeight
    /* frames that come slowly must not make the coffee slow: the time that really went by is played in small steps, and only the last one is drawn */
    let n = !LIVE || C.blind ? 1 : Math.max(1, Math.min(8, Math.round(gone / 0.05))); const was = turn; for (; n > 1 && step && turn === was; n--) { C.blind = true; step.tick(0.05, w, hh); C.blind = false; C.time += 0.05 } if (step && turn === was) { const d = Math.min(dt, 0.05); step.tick(d, w, hh); C.time += d }
    seenDown = seenKey = true; if (offDown) hand.down = offDown = false; if (offKey) hand.key = offKey = false }
  ctx.ui.open({ id: 'cafe', title, element: root, width: 'full', keys: keyed, onClose: () => { shut = true; ctx.audio.scene(null); step?.end?.(); step = null; frame = null; removeEventListener('keyup', ku); removeEventListener('blur', away); for (const [t, f] of on) el.removeEventListener(t, f as EventListener); gone() } })
  return C
}
