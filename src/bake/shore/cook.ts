/** Sitting by the beach fire. A stick is turned by hand, nearer or farther; what lies on the stone wants turning over once. Nothing is ever ruined: somebody always likes them dark. */
import * as THREE from 'three'
import type { Carry, Ctx, Held } from '../../core/types.ts'
import { quiet } from '../../core/interact.ts'
import { bar, type Act } from '../../play/bar.ts'
import { fed } from '../../gather/fx.ts'
import { food, N, type Dish, type Food } from './food.ts'
import { at, F, fire, heat, hours, S, STONE } from './fire.ts'
import { company, hungry, name, treat } from './company.ts'
import { verdict } from './words.ts'
const LIST: Dish[] = ['mallow', 'bread', 'apple', 'fish'], WORD: Record<Dish, string> = { mallow: 'Toast a marshmallow', bread: 'Bake a flatbread on the stone', apple: 'Bake an apple on a stick', fish: 'Cook a fish in a leaf' }
const K = { on: false, phase: 'sit' as 'sit' | 'stick' | 'stone' | 'done', pick: 0, spin: 0, vel: 0, low: 0.5, own: false, t: 0, flip: 0, sides: 0, name: '', note: '', good: false, from: 0 }
let f: Food | null = null, hiss: Held | null = null, paid: string | null = null
export const cookTest = { K, get food() { return f } }
/** Small, common, and with nothing to say for itself in the book of catches. */
const catchOf = (c: Ctx) => c.inventory.all().filter(i => i.id.startsWith('fish-') && !/eel|conger/.test(i.id)).map(i => c.items.get(i.id)).filter(d => d.value > 0 && d.rarity === 0).sort((a, b) => a.value - b.value)[0]?.id ?? null
const from = (c: Ctx, d: Dish): string | null | false => d === 'mallow' ? null : d === 'bread' ? c.inventory.count('flour') > 0 && 'flour' : d === 'apple' ? c.inventory.count('apple') > 0 && 'apple' : catchOf(c) ?? false
const can = (c: Ctx) => LIST.filter(d => from(c, d) !== false)
const SEAT = new THREE.Vector3(), hl = new THREE.Vector3(), hr = new THREE.Vector3(), tip = new THREE.Vector3(), dir = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), down = -Math.PI / 2
function begin(c: Ctx, d: Dish) {
  const id = from(c, d); if (id === false) return; if (id) c.inventory.remove(id, 1); paid = id; f = food(d); c.spaces.world.scene.add(f.root); K.phase = d === 'mallow' || d === 'apple' ? 'stick' : 'stone'; K.spin = d === 'mallow' ? 0.4 : 0; K.vel = 0; K.low = 0.5; K.own = false; K.t = 0; K.flip = 0; K.sides = 0; f.paint(); c.audio.play(d === 'bread' ? 'dough' : d === 'fish' ? 'rustle' : 'pluck', { volume: 0.6 }); view(c)
}
/** One steady picture for the work, over the shoulder: no gliding. */
function view(c: Ctx) { const wide = c.cam.camera.aspect > 1; if (K.phase === 'stick' || K.phase === 'done' && f && !flat()) c.cam.focus({ position: at(0.98, 1.12, -1.42, eye), target: at(0.03, 0.5, 0.05, aim), fov: wide ? 38 : 56, soft: 0.25 }); else if (f) c.cam.focus({ position: at(0.5, 1.22, -1.72, eye), target: at(STONE.x - 0.08, 0.26, STONE.z + 0.02, aim), fov: wide ? 42 : 60, soft: 0.2 }); else c.cam.focus(null) }
const flat = () => f?.dish === 'bread' || f?.dish === 'fish'
function off(c: Ctx) { if (!f) return; const [n, w, g] = verdict(f.dish, f.mean(), f.uneven()); K.name = n; K.note = w; K.good = g; K.phase = 'done'; K.t = 0; S.made[f.dish] = (S.made[f.dish] ?? 0) + 1; if (g) S.gold++; hiss?.set(0); c.audio.play(g ? 'done' : 'place', { volume: 0.6 }); c.ui.toast(w, { title: n, kind: 'good' }); c.save.write() }
function clear(c: Ctx) { f?.free(); f = null; paid = null; K.phase = 'sit'; K.t = 0; view(c) }
const EAT: Record<Dish, string[]> = { mallow: ['Too hot. You knew it was too hot. Worth it.', 'It leaves a little on your whiskers for later.'], apple: ['Hot syrup, soft apple, and a paw that will be sticky until Thursday.'], bread: ['Salt, smoke, and a burnt finger. It is the best bread there is, for as long as it is hot.'], fish: ['You eat it out of the leaf with your paws, and look at the sea.'] }
function eat(c: Ctx) { const d = f!.dish, l = EAT[d]; c.ui.toast(l[(S.made[d] - 1) % l.length], { kind: 'info' }); if (d !== 'mallow') fed.until = Math.max(fed.until, hours(c)) + 4; c.audio.play('pluck', { pitch: 0.8 }); clear(c); void c.player.act('eat') }
/** Put back before it has got anywhere, what it was made of goes back into the bag. */
function drop(c: Ctx) { if (!f) return; if (f.mean() < 0.12) { if (paid) c.inventory.add(paid, 1); clear(c) } else off(c) }
export function sitDown(c: Ctx) {
  at(-0.02, 0, -1.86, SEAT); SEAT.y = c.spaces.world.groundAt(SEAT.x, SEAT.z, 60) + 0.27; K.on = true; fire.low = 0; K.phase = 'sit'; K.t = 0; K.from = c.time; quiet.hides = () => true; hiss = c.audio.held('oven'); let was = true
  const free = (I = c.input) => !I.locked && !c.ui.openPanel, look = at(0, 0.75, -1.1), carry: Carry = { sit: true, hands: null, eye: { at: look, dist: 4.6, pitch: 0.3, yaw: F.yaw + Math.PI - 0.62, always: true },
    off() { K.on = false; fire.low = 0; hiss?.stop(); hiss = null; if (f) { if (paid && f.mean() < 0.12) c.inventory.add(paid, 1); f.free(); f = null } K.phase = 'sit'; c.cam.focus(null); quiet.hides = null; bar(c, null) },
    at(dt, p) {
      p.copy(SEAT); K.t += dt; fire.low = f ? 1 : 0; const I = c.input, go = free(), press = (a: 'jump' | 'interact' | 'secondary' | 'cancel') => go && !was && I.pressed(a); if (!I.down('jump') && !I.down('interact')) was = false
      const acts: Act[] = []; let move = ''; carry.hands = null
      if (heat < 0.05 && K.phase === 'sit' && K.t > 2) { c.player.carry(null); return F.yaw }
      if (K.phase === 'sit') { const l = can(c), d = l[K.pick % l.length], n = l[(K.pick + 1) % l.length]; acts.push({ a: 'jump', label: WORD[d] }); if (l.length > 1) acts.push({ a: 'secondary', label: `Or: ${WORD[n].charAt(0).toLowerCase() + WORD[n].slice(1)}` }); acts.push({ a: 'interact', label: 'Get up' })
        if (press('secondary')) { K.pick = (K.pick + 1) % l.length; c.audio.play('ui-hover') } else if (press('jump')) { begin(c, d); was = true } else if (press('interact') && K.t > 0.4) { at(1.5, 0, -2.75, p); p.y = c.spaces.world.groundAt(p.x, p.z, 60); c.player.carry(null); return F.yaw } }
      else if (f && K.phase === 'stick') { // turned by the paw, browned by what glows below
        const I2 = go ? I.move : { x: 0, y: 0 }, m = f.mean(); if (K.own) { K.vel += (2.1 - K.vel) * Math.min(1, dt * 4); K.low += (0.55 - K.low) * dt * 2; if (m > (f.dish === 'mallow' ? 0.64 : 0.68)) { off(c); return F.yaw } } else { K.vel += (I2.x * 3 - K.vel) * Math.min(1, dt * 7); K.low = Math.min(1, Math.max(0, K.low - I2.y * dt * 0.75)) }
        K.spin += K.vel * dt; const near = 0.3 + 1.5 * K.low ** 1.5; for (let i = 0; i < N; i++) { const l = Math.max(0, Math.cos(i / N * Math.PI * 2 + K.spin - down)); f.brown[i] = Math.min(1.35, f.brown[i] + dt * near * (0.018 + (f.dish === 'mallow' ? 0.19 : 0.15) * l ** 1.5)) } f.paint(); hiss?.set(0.22 + 0.25 * K.low, 0.25)
        const top = Math.max(...f.brown); if (!K.own) { acts.push({ a: 'jump', label: 'Take it off' }, { a: 'secondary', label: 'Let it turn by itself' }); move = 'turn, nearer, farther' } else acts.push({ a: 'jump', label: 'Take it off' }, { a: 'secondary', label: 'By hand' })
        hint(c, K.own ? 'It goes round, and you look at the sea.' : m < 0.08 ? 'Turn it slowly. It goes brown where it is lowest.' : top > 0.95 && top - m > 0.3 ? 'That side has had enough. Give it another.' : m > 0.9 ? 'Very dark now. Some like it so.' : m > 0.5 && f.uneven() < 0.2 ? 'That is the colour. Take it off when you like.' : K.low < 0.2 ? 'Too far up to feel much of it.' : '')
        if (press('secondary')) K.own = !K.own; if (press('jump')) { was = true; drop(c) } else if (press('cancel')) drop(c) }
      else if (f && K.phase === 'stone') { // the side that lies down browns; the bread says itself when it is time
        const s = K.sides % 2 ? 0 : 1; if (K.flip > 0) { K.flip = Math.max(0, K.flip - dt / 0.55); if (!K.flip) { c.audio.play('dent', { pitch: 0.8 }); c.audio.play('crust', { pitch: 1.3, volume: 0.4 }) } } else { f.brown[s] = Math.min(1.35, f.brown[s] + dt * 0.088); f.brown[1 - s] = Math.min(1.35, f.brown[1 - s] + dt * 0.004) } f.paint(); const b = f.brown[s], ripe = b > 0.5; hiss?.set(0.3, 0.35)
        if (K.own && !K.flip && b > 0.6) { if (K.sides) { off(c); return F.yaw } turnOver(c) }
        acts.push(K.sides ? { a: 'jump', label: 'Take it off' } : { a: 'jump', label: 'Turn it over' }, { a: 'secondary', label: K.own ? 'By hand' : 'Do it for me' }); hint(c, K.flip ? '' : f.dish === 'bread' ? !K.sides ? ripe ? 'It is all bubbles, and the edge has let go. Over with it.' : 'Wait for the bubbles.' : ripe ? 'Brown below as well. Off with it.' : 'The other side is quicker to say so.' : !K.sides ? ripe ? 'The leaf has gone brown at the edges. Turn it over.' : 'In its leaf, on the hot stone. It cooks in its own steam.' : ripe ? 'It smells done. It is done.' : 'And now the other side.')
        if (press('secondary')) K.own = !K.own; if (!K.flip && press('jump')) { was = true; if (K.sides) off(c); else turnOver(c) } else if (press('cancel')) drop(c) }
      else if (f && K.phase === 'done') { hint(c, ''); const g = hungry(); acts.push({ a: 'jump', label: 'Eat it' }); if (g) acts.push({ a: 'secondary', label: `Give it to ${name(g)}` }); if (K.t > 0.5) { if (press('jump')) { was = true; eat(c) } else if (g && press('secondary')) { const d = f.dish; clear(c); void c.player.act('place'); treat(c, g, d) } } }
      if (f) place(c, dt, carry); bar(c, go || K.phase !== 'sit' ? acts : null, move); if (K.phase === 'sit') hint(c, ''); return F.yaw
    } }
  c.player.carry(carry)
}
function turnOver(c: Ctx) { K.sides++; K.flip = 1; c.audio.play('rustle', { pitch: 1.4, volume: 0.5 }) }
function place(c: Ctx, _dt: number, carry: Carry) {
  if (!f) return; const lift = K.phase === 'done' ? Math.min(1, K.t * 2.2) : 0, e = lift * lift * (3 - 2 * lift)
  if (!flat()) { at(0.03 + 0.1 * e, 0.36 + 0.3 * (1 - K.low) + 0.24 * e, -0.02 - 0.32 * e, tip); at(0.2, 0.62, -1.3, hr); at(0.05, 0.6, -1.42, hl); dir.copy(tip).sub(hr).normalize(); f.root.position.copy(tip); f.root.quaternion.setFromUnitVectors(Z, dir); f.turn.rotation.z = K.spin; carry.hands = [hl, hr] }
  else { const k = K.flip ? 1 - K.flip : 0, up = Math.sin(k * Math.PI) * 0.34; at(STONE.x - 0.02, STONE.y + (f.dish === 'bread' ? 0.035 : 0.075) + up + 0.3 * e, STONE.z - 0.1 * e, f.root.position); f.root.rotation.set(0, F.yaw + 0.35, 0); f.turn.rotation.x = Math.PI * (K.flip ? K.sides - 1 + k * k * (3 - 2 * k) : K.sides); if (K.flip) { hr.copy(f.root.position); carry.hands = [null, hr] } }
}
let box: HTMLElement | null = null, said = ''
function hint(_: Ctx, t: string) { if (t === said) return; said = t; if (!box) { const s = document.createElement('style'); s.textContent = '.fire-say{position:fixed;left:50%;bottom:calc(158px + env(safe-area-inset-bottom));translate:-50% 0;max-width:min(560px,calc(100vw - 40px));padding:8px 16px;border-radius:4px;background:color-mix(in srgb,var(--ink,#1d3533) 86%,transparent);color:var(--paper,#dfe9dc);font:500 var(--t-m,17px)/1.35 var(--font);text-align:center;text-wrap:balance;opacity:0;transition:opacity .25s;pointer-events:none;z-index:5}.fire-say.on{opacity:1}@media (max-width:760px){.fire-say{bottom:auto;top:calc(76px + env(safe-area-inset-top))}}'; document.head.append(s); box = document.createElement('div'); box.className = 'fire-say'; box.setAttribute('role', 'status'); document.body.append(box) } if (t) box.textContent = t; box.classList.toggle('on', !!t) }

