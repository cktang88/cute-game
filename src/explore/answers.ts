/** Things that look as if one could use them give a small answer. The builders leave a note where such a thing stands; each note becomes a prompt with its own handful of replies. */
import type { Place } from './kit.ts'
import type { Sfx } from '../core/types.ts'

export type Thing = 'barrel' | 'crate' | 'fruit' | 'wood' | 'rick' | 'sacks' | 'cart' | 'line' | 'croquet'
export interface Note { x: number; y: number; z: number; kind: Thing }
const SAY: Record<Thing, [prompt: string, sound: Sfx, pitch: number, lines: string[]]> = {
  barrel: ['Knock on the barrel', 'tamp', .8, ['Tok. Full, right up to the bung.', 'Tonk. Empty. A small cough from inside suggests it is let.', 'Rain water. There is a very small frog in it, doing lengths.', 'Tok, tok. After a moment, politely: tok, tok.', 'Something rolls from one side to the other, and settles.']],
  crate: ['Look into the crate', 'place', .9, ['Straw, and the shape of whatever it was packed round.', 'Empty, but it smells of oranges.', 'Other, smaller crates.', 'One mitten, waiting for the other to come and find it.', 'Somebody has written "THIS WAY UP" on every side.']],
  fruit: ['Try one', 'pick', 1.1, ['Crisp, and a little sour. Exactly right.', 'You pick the worst looking one. It is always the sweetest.', 'Still warm from the sun.', 'You put the first one back and take the one under it, like everybody.', 'There is a leaf in with them, for luck.']],
  wood: ['Knock on wood', 'tamp', .95, ['Dry right through. It will burn well this winter.', 'It smells of resin. A wren looks out, and goes back in.', 'All the ends face the same way. Someone here takes stacking seriously.']],
  rick: ['Shake the hay', 'rustle', .9, ['A mouse says something short, and it is quiet again.', 'Hay in your ears now. It will be there until Thursday.', 'It smells of the whole of last June.']],
  sacks: ['Press the sacks', 'dig', .8, ['Flour. You now have one white paw.', 'A soft, well-fed sort of thump.', 'Oats, by the feel. The bottom sack has been nibbled at, very neatly.']],
  cart: ['Push the cart', 'place', .6, ['It rocks, thinks about it, and stays.', 'One wheel says "eek". The other wheel says nothing, and never has.', 'Somebody has chocked it with a scone. An old one.']],
  line: ['Take in the washing', 'rustle', 1.1, ['Still a little damp. It can have another hour.', 'It smells of soap and wind.', 'A peg has gone. The magpie has a good eye for pegs.']],
  croquet: ['Tap a ball', 'cup', .9, ['Clack. Through the hoop. There is nobody here to have seen it.', 'Clack. It hits the hoop, thinks, and goes round the outside.', 'Clack. It was somebody\'s turn for eleven years, and now it is over.']],
}
let n = 0
export function answer(p: Place, notes: Note[]) {
  const done: Note[] = []
  for (const q of notes) { if (done.some(o => o.kind === q.kind && Math.hypot(o.x - q.x, o.z - q.z) < 1.6 && Math.abs(o.y - q.y) < 1.5)) continue; done.push(q)
    const [prompt, sound, pitch, lines] = SAY[q.kind]; let i = n++
    p.use(q.x, q.y, q.z, q.kind === 'rick' ? 2.3 : 1.45, prompt, () => { p.ctx.audio.play(sound, { at: p.world(q.x, q.y, q.z), pitch: pitch * (.94 + (i % 3) * .06) }); p.ctx.ui.toast(lines[i++ % lines.length], { kind: 'info' }) }, q.kind === 'croquet' ? 1 : -2) }
}
