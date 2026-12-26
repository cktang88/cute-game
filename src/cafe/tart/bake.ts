import * as THREE from 'three'
import type { Counter, Step } from '../counter.ts'
import { MORE, STEP, wreath } from './fruit.ts'
export interface Tart { pieces: number[]; name: string; note: string }
export let tartTest: { readonly phase: string; readonly pressed: number; readonly pieces: number[] } | null = null
const FULL = 170, WORD: Record<string, string> = { apple: 'Apple', plum: 'Plum', pear: 'Pear', blackberry: 'Blackberry', strawberry: 'Strawberry', blueberry: 'Bilberry', cloudberry: 'Cloudberry' }
/** What it looks like, from where the pieces lie. */
export function callIt(l: number[], fruit: string): [string, string] {
  const n = l.length / 3, w = WORD[fruit] ?? MORE[fruit]?.name ?? 'Fruit'; if (!n) return ['A cream tart', 'Nothing on it at all. It looks very calm.']; if (n < 7) return [`${w} tart, spare`, n === 1 ? 'One. Whoever gets that slice will feel chosen.' : 'A few, and a lot of sky round them.']
  let ring = 0, mirror = 0; const R: number[] = []; for (let i = 0; i < n; i++) { const x = l[i * 3], z = l[i * 3 + 1]; R.push(Math.hypot(x, z)); if (R[i] > 0.6) ring++; for (let j = 0; j < n; j++) if (Math.hypot(l[j * 3] + x, l[j * 3 + 1] - z) < 0.12) { mirror++; break } }
  /** full is when there is no cream left to see, however big the pieces are */ let bare = 0, all = 0; for (let x = -0.8; x <= 0.8; x += 0.2) for (let z = -0.8; z <= 0.8; z += 0.2) { if (Math.hypot(x, z) > 0.82) continue; all++; let near = false; for (let i = 0; i < n && !near; i++) near = Math.hypot(l[i * 3] - x, l[i * 3 + 1] - z) < 0.17; if (!near) bare++ }
  if (n > 40 && bare / all < 0.15) return [`${w} tart, full`, 'There is cream under there somewhere. It has been told to wait.']; if (ring / n > 0.85) return [`${w} wreath`, 'All round the edge, like people at a dance.']; if (mirror / n > 0.92) return [`${w} tart, in order`, 'The same on both sides. Wick would like this one.']; return [`${w} tart`, 'Nobody else would have put them just there.']
}
/** A tart: pressed into its flutes, baked, filled, and the fruit laid wherever it pleases you. */
export const tart = (fruit: string) => (c: Counter): Step<Tart> => {
  const b = c.tart, { ctx, hand } = c; let give = (_: Tart) => {}; const done = new Promise<Tart>(r => { give = r })
  let phase: 'press' | 'bake' | 'lay' | 'done' = 'press', auto = false, clock = 0, was = true, hum = 0, row = 0, side = 0, out: Tart | null = null, shown = -1; const to = new THREE.Vector2(), last = new THREE.Vector2(9, 9), old = new THREE.Vector2(); b.coat(ctx.player.look.base, ctx.player.look.belly); b.reset()
  const step = STEP[fruit] ?? 0.16, plan = wreath(fruit)
  const go = (p: typeof phase) => { phase = p; clock = 0; was = true; c.buttons(); if (p === 'bake') { b.hot = true; ctx.audio.play('place', { pitch: 0.7 }) } if (p === 'lay') { b.hot = false; b.fruit = fruit; ctx.audio.play('set'); tools() }
    if (p === 'done') { b.showing = true; const [name, note] = callIt(b.pieces, fruit); out = { pieces: b.pieces.map(v => +v.toFixed(3)), name, note }; ctx.audio.play('ting', { volume: 0.7 }); c.words(note, name); c.tools(); c.buttons(['Lay it again', () => { b.showing = false; b.glaze = 0; b.pieces = []; shown = -1; go('lay') }], ['Put it out', () => give(out!)]) } }
  const lay = (x: number, z: number, a: number) => { if (b.pieces.length >= FULL * 3) return; b.pieces.push(x, z, a); b.fall = 0; ctx.audio.play('ui-click', { pitch: 0.7 + Math.random() * 0.2, volume: 0.35 }) }
  const tools = () => c.tools(...(phase === 'lay' ? [['Take one off', () => { b.pieces.splice(-3); b.fall = 1 }] as [string, () => void]] : []), ['Make it for me', self]), self = () => { auto = true; c.words(''); c.buttons(); c.tools(['By hand', () => { auto = false; shown = -1; tools() }]) }; tools()
  tartTest = { get phase() { return phase }, get pressed() { return b.pressed }, get pieces() { return b.pieces } }
  const fire = ctx.audio.held('oven')
  return { on: 'tart', done, end() { fire.stop() }, tick(dt, w, hh) {
    fire.set(phase === 'bake' && b.hot ? 0.8 : 0, 0.4)
    clock += dt; const held = hand.down || hand.key; if (!held) was = false; let press = held && !was; b.aim(hand.x, hand.y, to); if (auto && phase === 'press') { press = true; const a = clock * 4; to.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02) } if (!auto && hand.key && !hand.down && phase === 'press') to.set(Math.cos(clock * 2.5) * 1.02, Math.sin(clock * 2.5) * 1.02)
    const r = to.length(); if (r > 1.35) to.multiplyScalar(1.35 / r); old.copy(b.at); b.at.lerp(to, 1 - Math.exp(-dt * 22)); b.lean += ((press ? 1 : 0) - b.lean) * (1 - Math.exp(-dt * 16)); const v = b.at.distanceTo(old) / Math.max(1e-4, dt)
    if (phase === 'press') {
      const q = b.at.length(); if (press && q > 0.72 && q < 1.34) { b.press(dt, Math.atan2(b.at.y, b.at.x)); if ((hum -= dt) < 0 && v > 0.2) { hum = 0.15; ctx.audio.play('rustle', { pitch: 1.2, volume: 0.09 }) } }
      const p = b.pressed; if (!auto) c.words(p < 0.04 ? 'Hold, and run a paw round the rim, to press the pastry in.' : p < 0.55 ? 'Keep going round. It goes into its folds, one after the other.' : p < 0.8 ? 'On round, all the way to where you began.' : p < 0.95 ? 'Nearly round. There is still a loose bit.' : 'A proper edge.'); if (p > 0.97 && !press || auto && p > 0.97) go('bake')
    } else if (phase === 'bake') { b.baked = THREE.MathUtils.smoothstep(clock, 0.5, 3.2); if (clock > 3.4) { b.hot = false; b.cream = Math.min(1, (clock - 3.4) / 1.1) } if (!auto) c.words(clock < 3.4 ? 'Into the oven on its own, until it is the colour of a good biscuit.' : 'And cream, still warm.', clock < 3.4 ? 'Baking' : undefined); if (clock > 4.8) go('lay') }
    else if (phase === 'lay') {
      // a row turns the way it is drawn; a single piece points away from the middle
      if (auto) { const i = b.pieces.length; if (clock > 0.05 && i < plan.length) { clock = 0; b.at.set(plan[i], plan[i + 1]); b.turn = plan[i + 2]; lay(plan[i], plan[i + 1], plan[i + 2]) } else if (i >= plan.length) go('done') }
      else { if (!press) { last.set(9, 9); b.turn = -Math.PI / 2 - Math.atan2(b.at.y, b.at.x); row = 0 } else if (b.at.length() < 0.9 && b.at.distanceTo(last) > step) { if (last.x < 8) { const t = -Math.atan2(b.at.y - last.y, b.at.x - last.x); /* tips to the middle, like a flower, and the same way for a whole row */ if (!side || !row) side = Math.sin(t) * b.at.x + Math.cos(t) * b.at.y > 0 ? Math.PI : 1e-9; b.turn = t + side; if (row === 1) b.pieces[b.pieces.length - 1] = b.turn; } if (b.at.length() < 0.88 && phase === 'lay') { lay(b.at.x, b.at.y, b.turn); row++; if (row === 1) side = 0 } last.copy(b.at) }
        const n = b.pieces.length / 3; c.words(!n ? 'Tap to lay one. Hold and draw, and they lie down in a row.' : n < 12 ? 'Wherever you like. It is your tart.' : n < FULL ? 'You could stop here, or not.' : 'Not one more will fit.'); if (!press && shown !== (n ? 1 : 0)) { shown = n ? 1 : 0; c.buttons([n ? 'That is it' : 'Leave it plain', () => go('done')]) } }
    } else { b.glaze = Math.min(1, b.glaze + dt * 0.9); if (auto && clock > 2 && out) give(out) }
    if (w && hh) b.draw(dt, w, hh, (c as { blind?: boolean }).blind)
  } }
}
