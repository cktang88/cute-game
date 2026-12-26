import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { SPOTS } from './scene.ts'
export interface Baked { /** 0 pale .. 1 dark */ colour: number; name: string; note: string }
export let bakeTest: { readonly phase: string; readonly work: number; readonly round: number[]; readonly colour: number } | null = null
const nameOf = (work: number, c: number): [string, string] => {
  if (c < 0.22) return ['Pale buns', 'Soft as a pillow all the way through. Somebody without teeth will bless you.']
  if (c > 0.8) return ['Dark buns', 'Nearly black on top, sweet underneath. Some people come only for these.']
  if (c > 0.58) return ['Chestnut buns', 'A crust that answers back, and steam inside.']
  return work < 0.55 ? ['Rustic buns', 'Golden, and a bit craggy. They look as if they had been somewhere.'] : ['Golden buns', 'They pull apart in long, soft threads.']
}
/** Buns, from a lump on the board: kneaded, left to rise, rolled, and watched through the oven door. */
export const bake = (c: Counter): Step<Baked> => {
  const b = c.dough, { ctx, hand } = c; let give = (_: Baked) => {}; const done = new Promise<Baked>(r => { give = r })
  let phase: 'knead' | 'rise' | 'roll' | 'oven' | 'done' = 'knead', auto = false, clock = 0, hum = 0, was = true, offered = false, out: Baked | null = null, worked = 0; const to = new THREE.Vector2(0, 0.4), old = new THREE.Vector2(); b.coat(ctx.player.look.base, ctx.player.look.belly)
  const go = (p: typeof phase) => {
    phase = p; clock = 0; offered = false; was = true; c.buttons(); b.on = -1
    if (p === 'rise') { worked = b.work; ctx.audio.play('set') } if (p === 'roll') { b.view = 'buns'; b.rise = 0; ctx.audio.play('place'); b.puff(0, 0, 20) } if (p === 'oven') { b.view = 'oven'; ctx.audio.play('place', { pitch: 0.7 }); if (!auto) c.buttons(['Take them out', () => go('done')]) }
    if (p === 'done') { b.out = true; const [name, note] = nameOf(worked, b.colour); out = { colour: b.colour, name, note }; ctx.audio.play('ting', { volume: 0.7 }); c.words(note, name); c.tools(); c.buttons(['Put them out', () => give(out!)]) }
  }
  const tools = () => c.tools(['Bake them for me', self]), self = () => { auto = true; c.words(''); c.buttons(); c.tools(['By hand', () => { auto = false; offered = false; tools(); if (phase === 'oven') c.buttons(['Take them out', () => go('done')]) }]) }
  b.reset(); tools(); bakeTest = { get phase() { return phase }, get work() { return b.work }, get round() { return b.round }, get colour() { return b.colour } }
  const sound = (s: 'rustle' | 'step-wood', every: number, pitch: number, volume: number) => { if ((hum -= 1) < 0) { hum = every; ctx.audio.play(s, { pitch, volume }) } }
  const fire = ctx.audio.held('oven')
  return { on: 'dough', done, end() { fire.stop() }, tick(dt, w, hh) {
    fire.set(phase === 'oven' ? 0.8 : 0, 0.4)
    clock += dt; const held = hand.down || hand.key; if (!held) was = false; let press = held && !was; b.aim(hand.x, hand.y, to)
    if (auto) { press = phase === 'knead' ? clock % 1.1 < 0.75 : phase === 'roll'; if (phase === 'knead') { const k = clock % 1.1 / 1.1; to.set(Math.sin(clock * 1.3) * 0.25, 0.45 - 0.9 * Math.min(1, k * 1.4)) } else if (phase === 'roll') { const i = b.round.findIndex(q => q < 1), [x, z] = SPOTS[Math.max(0, i)]; to.set(x + Math.cos(clock * 13) * 0.09, z + Math.sin(clock * 13) * 0.09) } }
    // Space alone has no path of its own: the paw rocks back and forth by itself
    if (!auto && hand.key && !hand.down) { to.y += Math.sin(clock * 6) * 0.3; if (phase === 'roll') to.set(to.x + Math.cos(clock * 11) * 0.09, to.y - Math.sin(clock * 6) * 0.3 + Math.sin(clock * 11) * 0.09) }
    to.x = Math.max(-1.7, Math.min(1.7, to.x)); to.y = Math.max(-1.1, Math.min(1.25, to.y)); old.copy(b.at); b.at.lerp(to, 1 - Math.exp(-dt * 18)); const vx = (b.at.x - old.x) / Math.max(1e-4, dt), vz = (b.at.y - old.y) / Math.max(1e-4, dt), v = Math.hypot(vx, vz); b.lean += ((press ? 1 : 0) - b.lean) * (1 - Math.exp(-dt * 14))
    if (phase === 'knead') {
      b.give(dt, press, vx, vz); if (press && b.over && v > 0.25) { b.work = Math.min(1, b.work + dt * Math.min(2.4, v) * 0.075); sound('rustle', 9, 0.55 + b.work * 0.2, 0.13); if (Math.random() < dt * 5 * (1 - b.work)) b.puff(b.at.x, b.at.y, 4) }
      if (!auto) c.words(b.work < 0.03 ? 'Hold, and push the dough away from you. Then again.' : b.work < 0.3 ? 'Keep pushing. It does not believe in itself yet.' : b.work < 0.6 ? 'Keep pushing. It holds together now, and sticks to you a little.' : b.work < 0.88 ? 'A little more. Lean on it, and it leans back.' : 'Smooth as an ear. It comes back when you press it.')
      if (auto ? b.work > 0.92 : false) go('rise'); else if (!auto && b.work > 0.3 && !press && !offered) { offered = true; c.buttons(['Let it rise', () => go('rise')]) }
    } else if (phase === 'rise') { b.give(dt, false, 0, 0); b.rise = THREE.MathUtils.smoothstep(clock, 0.4, 3.6); b.work = Math.max(worked, worked + (1 - worked) * b.rise * 0.6); if (!auto) c.words('A warm corner, and an hour goes by without you.', 'Rising'); if (clock > 4.3) go('roll') }
    else if (phase === 'roll') {
      let i = -1, near = 0.5; SPOTS.forEach(([x, z], k) => { const d = Math.hypot(b.at.x - x, b.at.y - z); if (d < near) { near = d; i = k } }); b.on = press ? i : -1; if (press && i >= 0 && v > 0.2) { b.round[i] = Math.min(1, b.round[i] + dt * Math.min(1.6, v) * (0.75 + 0.13 * b.round.filter(q => q > 0.9).length) /* one gets the knack */); sound('rustle', 8, 0.9, 0.10) }
      const n = b.round.filter(q => q > 0.9).length; if (!auto) c.words(n === 0 ? 'Six pieces. Hold one under your paw and go round in small circles.' : n < 6 ? `${['', 'One', 'Two', 'Three', 'Four', 'Five'][n]} round. The others are watching.` : 'Six of a kind, nearly.'); if (auto && n === 6) go('oven'); else if (!auto && n > 0 && !offered && !press) { offered = true; c.buttons([n === 6 ? 'Into the oven' : 'Into the oven, as they are', () => go('oven')]) } else if (!auto && n === 6 && c.root.querySelector('.cf-btns button')?.textContent !== 'Into the oven') { offered = true; c.buttons(['Into the oven', () => go('oven')]) }
    } else if (phase === 'oven') { b.colour = Math.min(1, b.colour + dt * 0.052); if (!auto) c.words(b.colour < 0.18 ? 'Watch the tops. Nothing yet, but they are growing.' : b.colour < 0.34 ? 'The first gold, on the shoulders.' : b.colour < 0.56 ? 'Golden. The whole green can smell it.' : b.colour < 0.78 ? 'Chestnut, and beginning to crackle.' : 'Dark now. Some like it so.'); if (b.colour >= (auto ? 0.46 : 0.96)) go('done') }
    else if (auto && clock > 1.6 && out) give(out)
    if (w && hh) b.draw(dt, w, hh, (c as { blind?: boolean }).blind)
  } }
}
