/** Arriving: a box, a letter, a stone. And, a long while later, another letter. */
import { keep } from './cost.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { style, openBench } from './jewelry/bench.ts'
import { buildBox } from './props.ts'
import { h, S } from './state.ts'
import { invite, STALL } from './trade.ts'
import { specials, speak } from './talk.ts'
import { PEOPLE } from './people/index.ts'
const CSS = `.shop-letter { background: #f8f1de; color: #22302f; padding: 26px 30px 24px; border-radius: 3px; font: 500 18.5px/1.46 var(--font); display: flex; flex-direction: column; gap: 12px; box-shadow: 0 10px 24px -14px #0a1c1b90; text-wrap: pretty } .shop-letter .sig { font: 400 20px/1.2 var(--font-display); margin-top: 4px } .shop-letter .soft { color: #55625a } .shop-letter ol { padding-left: 1.3em; display: flex; flex-direction: column; gap: 8px } .shop-letter + .btn { margin-top: 16px }`
let styled = false
function letter(ctx: Ctx, id: string, title: string, parts: (string | string[])[], sig: string, button: string, done: () => void) {
  if (!styled) { style(CSS); styled = true } const l = h('div', 'shop-letter'), root = h('div', '', '', [l]); for (const p of parts) if (typeof p === 'string') l.append(h('p', '', p)); else { const o = h('ol'); for (const i of p) o.append(h('li', '', i)); l.append(o) } l.append(h('div', 'sig', sig))
  const b = h('button', 'btn main', button); b.onclick = () => ctx.ui.close(id); root.append(b); ctx.audio.play('ui-open'); ctx.ui.open({ id, title, element: root, width: 'narrow', side: 'center', onClose: done })
}
export const BOX = { x: -4.7, z: 72.4, yaw: 0.35 }
export function setupOpening(ctx: Ctx) {
  const y = heightAt(BOX.x, BOX.z), g = buildBox(); g.position.set(BOX.x, y, BOX.z); g.rotation.y = BOX.yaw; g.traverse(o => { o.userData.noReflect = true }); ctx.spaces.world.scene.add(g); keep('box', g); ctx.spaces.world.colliders.add({ kind: 'box', x: BOX.x, z: BOX.z, hx: 0.36, hz: 0.26, yaw: BOX.yaw, y1: y + 0.5 })
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(BOX.x, y, BOX.z), radius: 2.4, priority: 0.8, prompt: () => S.opening ? 'Open the workbox' : 'Read the letter', interact: () => S.opening ? openBench(ctx) : letter(ctx, 'letter', 'To whoever has the key', [
    'You will be the new occupant. I am the magistrate. I am told this should be a warm letter, so please imagine that it is.',
    ['The roof is sound. The kettle whistles flat. It came with the house.', 'The last tenant, Ansel Fenn, was a jeweller. He left us this box, and a note that says "I\'m sorry. A.F." and does not say to whom. We have each drawn our own conclusions.', 'In the box are his tools, one rose quartz he never got round to, and some driftwood. The box does not care who you are. I tried it. I made a sort of ring.', 'His stall is still standing on the green, across the bridge. It is yours, in the sense that nobody has been able to walk past it.', 'You will be offered jam.'],
    'The village clock is seven minutes slow. We have adjusted.'], 'Sable, Magistrate', 'Open the box', () => { if (S.opening) return; S.opening = 1; ctx.inventory.add('quartz', 1, g.position.clone()); ctx.inventory.add('driftwood', 1, g.position.clone()); setTimeout(() => { if (!ctx.ui.openPanel) openBench(ctx) }, 420) }) })
  ctx.events.on('craft', d => { if (S.opening === 1 && d.id.startsWith('jw_')) S.opening = 2 }); ctx.events.on('sale', () => { if (S.opening < 3) S.opening = 3 })
  // The other letter: when most of the valley has told you its half of the story.
  specials.push((c, b) => {
    if (S.ansel || b.v.id !== 'dorrit' || PEOPLE.filter(v => (S.people[v.id]?.story ?? 0) >= v.story.length).length < 8) return null
    return async () => {
      await speak(c, b, ['I have got one for you.', 'I have had it since this morning, and I went round the green twice with it, because I know the handwriting.', 'I did not read the envelope. I want you to know that. I looked at it, and I *did not* read it.']); S.ansel = 1; c.ui.close()
      setTimeout(() => letter(c, 'ansel', 'Bramble House, Mosswick', [
        'You do not know me. I had your house before you, and I believe I left it in something of a hurry. My sister was ill. She is better now, and extremely rude.',
        'I have had eleven letters this season, all from Mosswick, and I must tell you I had to sit down. One of them forgives me. One of them asks my forgiveness. One is a ruling. The miller\'s simply says "Mm," with my name at the top.',
        'I have read them all several times. I had no idea that anybody was carrying anything about. I would have written. I would have written to every one of them, if I had thought that I was a person somebody might be waiting to hear from.',
        'The note was about the kettle. It whistles flat. I dropped it in the spring, and I never got the dent out, and I thought that whoever came next should know that somebody was sorry about it.',
        'I should leave that between us, if I were you. Or I should not. You live there, and you will know which of them needs it to have been for them.',
        'I hear that you have opened the stall. I am so glad. Do the thing where you turn the stone a little toward the door.'], 'Ansel Fenn', 'Fold it up again', () => { c.inventory.petals += 200; c.ui.banner('The kettle', 'It whistles flat. You have decided to leave it.') }), 500)
    }
  })
}
let t = 0
export function openingTick(ctx: Ctx, dt: number) {
  if (S.opening >= 3 || S.opening < 1 || !S.stock.some(Boolean) || ctx.ui.openPanel) return; const p = ctx.player.position
  if (ctx.space.id === 'world' && Math.hypot(p.x - STALL.x, p.z - STALL.z) < 24 && (t += dt) > 3.5) { t = -45; invite(ctx, 'bettony', true) || invite(ctx, undefined, true) }
}
