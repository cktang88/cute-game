/** The hand work of a loaf, in turns with the counter: kneading on the cafe's own board, then shaping, flouring, cutting and the oven. */
import * as THREE from 'three'
import type { Counter, Step } from '../../cafe/counter.ts'
import type { Tone } from '../goods.ts'
import { LoafStage } from './loaf.ts'
let stage: LoafStage | null = null
export let boardTest: { readonly phase: string; readonly stage: LoafStage | null; readonly work: number } | null = null
/** Kneading only; what comes back is how smooth it got. The dough is the same lump the buns come from. */
export const knead = (nuts: string): ((c: Counter) => Step<number>) => c => {
  const b = c.dough, { ctx, hand } = c; let give = (_: number) => {}; const done = new Promise<number>(r => { give = r }); let auto = false, clock = 0, hum = 0, was = true, offered = false, cover = 0; const to = new THREE.Vector2(0, 0.4), old = new THREE.Vector2(); b.coat(ctx.player.look.base, ctx.player.look.belly); b.reset(); boardTest = { phase: 'knead', stage, get work() { return b.work } }
  const end = () => { cover = 1e-3; c.buttons(); c.tools(); ctx.audio.play('set') }, tools = () => c.tools(['Knead it for me', () => { auto = true; c.buttons(); c.words('') ; c.tools(['By hand', () => { auto = false; offered = false; tools() }]) }]); tools()
  return { on: 'dough', done, tick(dt, w, hh) {
    clock += dt; const held = hand.down || hand.key; if (!held) was = false; let press = held && !was; b.aim(hand.x, hand.y, to); if (auto) { const k = clock % 1.1 / 1.1; press = k < 0.68; to.set(Math.sin(clock * 1.3) * 0.25, 0.45 - 0.9 * Math.min(1, k * 1.4)) } if (!auto && hand.key && !hand.down) to.y += Math.sin(clock * 6) * 0.3; if (cover) press = false
    to.x = Math.max(-1.7, Math.min(1.7, to.x)); to.y = Math.max(-1.1, Math.min(1.25, to.y)); old.copy(b.at); b.at.lerp(to, 1 - Math.exp(-dt * 18)); const vx = (b.at.x - old.x) / Math.max(1e-4, dt), vz = (b.at.y - old.y) / Math.max(1e-4, dt), v = Math.hypot(vx, vz); b.lean += ((press ? 1 : 0) - b.lean) * (1 - Math.exp(-dt * 14)); b.give(dt, press, vx, vz)
    if (press && b.over && v > 0.25) { b.work = Math.min(1, b.work + dt * Math.min(2.4, v) * 0.085); if ((hum -= dt) < 0) { hum = 0.15; ctx.audio.play('rustle', { pitch: 0.55 + b.work * 0.2, volume: 0.13 }) } if (Math.random() < dt * 5 * (1 - b.work)) b.puff(b.at.x, b.at.y, 4) }
    if (cover) { cover += dt; b.rise = Math.min(0.35, cover * 0.3); if (cover > 1.5) give(b.work) }
    else if (auto) { if (b.work > 0.92) end() }
    else { c.words(b.work < 0.03 ? 'Hold, and push the dough away from you. Then again.' : b.work < 0.3 ? `Rags and flour${nuts ? `, and ${nuts} that keep falling out` : ''}.` : b.work < 0.6 ? 'It holds together now, and sticks to you a little.' : b.work < 0.88 ? 'Smoother. Lean on it, and it leans back.' : 'Smooth as an ear. It comes back when you press it.'); if (b.work > 0.3 && !press && !offered) { offered = true; c.buttons(['Cover it, and leave it', end]) } }
    if (w && hh) b.draw(dt, w, hh, (c as { blind?: boolean }).blind)
  } }
}
export interface Baked { tone: Tone; note: string }
/** What the cuts look like to somebody who was not told. */
export function read(cuts: number[][]) {
  const l = cuts.filter(c => c.length >= 6), len = (c: number[]) => { let s = 0; for (let i = 2; i < c.length; i += 2) s += Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]); return s }, n = l.length, long = Math.max(0, ...l.map(len)); if (!n) return 'No cuts at all, so it chose its own way out, at the side.'
  const dir = l.map(c => Math.atan2(c.at(-1)! - c[1], c.at(-2)! - c[0])), across = dir.filter(a => Math.abs(Math.sin(a - dir[0])) > 0.8).length
  if (n === 1) return long > 0.9 ? 'One long cut, and it opened like a book.' : 'One small cut. It has a careful look.'; if (n === 2 && across) return 'A cross. The oldest one there is.'; if (n === 4 && across === 2) return 'A square on top, like a parcel.'; if (n > 7) return 'More pattern than loaf. It must have taken nerve.'; if (!across) return 'Side by side, like furrows.'
  return long > 0.9 && across === n - 1 ? 'A stem, and leaves down one side. It is practically a garden.' : 'Nobody has cut one quite like that.'
}
const toneOf = (k: number): Tone => k < 0.4 ? 'p' : k > 0.8 ? 'd' : 'g'
/** From under the cloth to the cooling rack. */
export const loaf = (nuts: boolean): ((c: Counter) => Step<Baked>) => c => {
  const b = stage ??= new LoafStage(c.cup.r), { ctx, hand } = c; let give = (_: Baked) => {}; const done = new Promise<Baked>(r => { give = r }); b.coat(ctx.player.look.base, ctx.player.look.belly); b.reset(nuts)
  let phase: 'shape' | 'flour' | 'score' | 'oven' | 'done' = 'shape', auto = false, clock = 0, was = true, hum = 0, drew = false, shown = '', ok = false, out: Baked | null = null; const to = new THREE.Vector2(), old = new THREE.Vector2(); boardTest = { get phase() { return phase }, stage: b, get work() { return b.round } }
  const compiled = () => { ok = true }; c.cup.r.compileAsync(b.s, b.cam).then(compiled, compiled)
  const offer = (...l: [string, () => void][]) => { const k = l.map(q => q[0]).join('|'); if (k !== shown) { shown = k; c.buttons(...l) } }, ovenOut: [string, () => void] = ['Take it out', () => go('done')]
  const tools = () => { const me: [string, () => void] = ['Do it for me', () => { auto = true; clock = 0; offer(); c.words(''); c.tools(['By hand', () => { auto = false; tools(); if (phase === 'oven') offer(ovenOut) }]) }]; c.tools(...(phase === 'score' ? [['Smooth that cut over', () => { b.undo(); ctx.audio.play('rustle') }] as [string, () => void]] : []), me) }
  const go = (p: typeof phase) => { phase = b.view = p; clock = 0; was = true; offer(); if (!auto) tools(); if (p === 'flour' || p === 'score') ctx.audio.play('set'); if (p === 'oven') { ctx.audio.play('place', { pitch: 0.7 }); if (!auto) offer(ovenOut) }
    if (p === 'done') { const tone = toneOf(b.colour); out = { tone, note: read(b.cuts) + (tone === 'd' ? ' Dark, the way Osric likes it.' : tone === 'p' ? ' Pale, and soft all the way through.' : '') }; ctx.audio.play('ting', { volume: 0.7 }); c.words(out.note, 'Listen. It crackles.'); c.tools(); offer(['Let it cool', () => give(out!)]) } }
  tools(); const fire = ctx.audio.held('oven')
  /** one long curve, for somebody who would rather watch */ const curve = (k: number): [number, number] => [0.10 + 0.24 * Math.sin(k * Math.PI), -0.72 + 1.44 * k]
  return { on: 'dough', done, end() { fire.stop() }, tick(dt, w, hh) {
    if (!ok) { c.root.classList.add('wait'); return } fire.set(phase === 'oven' ? 0.8 : 0, 0.4)
    clock += dt; const held = hand.down || hand.key; if (!held) was = false; let press = held && !was; b.aim(hand.x, hand.y, to)
    if (auto) { if (phase === 'shape') { press = true; to.set(Math.cos(clock * 5) * 0.62, Math.sin(clock * 5) * 0.62) } else if (phase === 'flour') { press = true; to.set(Math.cos(clock * 3.2) * 0.45, Math.sin(clock * 3.2) * 0.45) } else if (phase === 'score') { const k = (clock - 0.5) / 1.2; press = k > 0 && k < 1; to.set(...curve(Math.min(1, Math.max(0, k)))) } }
    else if (hand.key && !hand.down) { /* a key has no path of its own: the paw goes round, or straight across */ if (phase === 'shape' || phase === 'flour') to.set(Math.cos(clock * 4) * 0.55, Math.sin(clock * 4) * 0.55); else if (phase === 'score') { const k = Math.min(1, clock % 2 / 1.4); to.set(...curve(k)); if (clock % 2 > 1.4) press = false } }
    const far = to.length(), lim = phase === 'score' ? 1.6 : 1.5; if (far > lim) to.multiplyScalar(lim / far); old.copy(b.at); b.at.lerp(to, 1 - Math.exp(-dt * (phase === 'score' ? 26 : 18))); const v = b.at.distanceTo(old) / Math.max(1e-4, dt), over = b.at.length() < 1.05; b.lean += ((press ? 1 : 0) - b.lean) * (1 - Math.exp(-dt * 16))
    if (phase === 'shape') { if (press && over && v > 0.2) { b.round = Math.min(1, b.round + dt * Math.min(2, v) * 0.17); if ((hum -= dt) < 0) { hum = 0.17; ctx.audio.play('rustle', { pitch: 0.8 + b.round * 0.2, volume: 0.1 }) } } if (!auto) { c.words(b.round < 0.04 ? 'It has doubled. Hold, and draw it round towards you, in circles.' : b.round < 0.5 ? 'Round, and under. The skin begins to pull tight.' : b.round < 0.92 ? 'Tighter. It is starting to sit up.' : 'Round as a drum.'); if (b.round > 0.45 && !press) offer(['That is round enough', () => go('flour')]) } else if (b.round > 0.97) go('flour') }
    else if (phase === 'flour') { if (press) { b.sift(b.at.x, b.at.y, dt * 420); if (Math.random() < dt * 40) b.puff(b.at.x, b.at.y, 5, b.height(b.at.x, b.at.y) + 0.6, 0.28); if ((hum -= dt) < 0) { hum = 0.12; ctx.audio.play('rustle', { pitch: 1.7, volume: 0.06 }) } } if (!auto) { c.words(b.dusted < 0.05 ? 'Flour, so the cuts will show. Hold, and move over it.' : b.dusted < 0.6 ? 'It settles into the rings the basket left.' : 'Like first snow.'); offer([b.dusted > 0.1 ? 'Now the blade' : 'No flour. The blade', () => go('score')]) } else if (b.dusted > 0.75) go('score') }
    else if (phase === 'score') { const on = press && b.lean > 0.5 && over; if (on && !drew) b.begin(); if (on) { b.draw_(b.at.x, b.at.y); if (v > 0.4 && (hum -= dt) < 0) { hum = 0.14; ctx.audio.play('rustle', { pitch: 2, volume: 0.08 }) } } if (!on && drew && (b.cuts.at(-1)?.length ?? 9) < 6) b.undo(); drew = on; const n = b.cuts.length; if (!auto) { c.words(!n ? 'Hold, and draw a cut. One, or as many as you like. It will open along them.' : n < 3 ? 'Quick and sure is best, but slow works too.' : 'That will be something to look at.'); if (!press) offer([n ? 'Into the oven' : 'Into the oven, uncut', () => go('oven')]) } else if (clock > 2.1) go('oven') }
    else if (phase === 'oven') { b.colour = Math.min(1, b.colour + dt * (b.colour < 0.35 ? 0.075 : 0.052)); if (!auto) c.words(b.colour < 0.12 ? 'Watch the cuts.' : b.colour < 0.34 ? 'There. It is opening.' : b.colour < 0.55 ? 'Gold, and still pale where it tore.' : b.colour < 0.8 ? 'Chestnut. The house smells of it.' : 'Dark now. Osric would say: about time.'); if (b.colour >= (auto ? 0.64 : 0.97)) go('done') }
    else if (auto && clock > 2.2 && out) give(out)
    if (w && hh) b.draw(dt, w, hh, (c as { blind?: boolean }).blind)
  } }
}
