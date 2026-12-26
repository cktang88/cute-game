/** Grain to flour at Tilly's Mill, flour to bread in your own oven, and what a loaf does for you. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { valley } from '../core/valley.ts'
import { heightAt, poi } from '../world/layout.ts'
import { registerItemAction } from '../ui/registry.ts'
import { at, C, hash1, mix, n3, Sculpt, ss } from './geo.ts'
import { plantMat } from './materials.ts'
import { sack } from './grain.ts'
import { did } from './guide.ts'
import { after, burst, owe, chain, collect, contact, fed, sound, tween } from './fx.ts'
let ctx: Ctx, busyMill = false
const now = () => ctx.clock.day * 24 + ctx.clock.hour
/** Beside the mill door: a hopper on the wall, a chute, and an open sack under it. */
export const HOP = (() => { const m = poi('windmill'), a = 0.75 + 0.98, r = 3.62, x = m.x - 6 + Math.sin(a) * r, z = m.z + 3 + Math.cos(a) * r; return { x, z, yaw: a, y: heightAt(x, z) } })()
function hopper() {
  const s = new Sculpt(0.8), A = C('#7a5a3c'), B = C('#b58d5e'), grain = (_u: number, v: number, p: readonly number[]) => mix(A, B, n3(p[0] * 4, p[1] * 26, p[2] * 4) * 0.8 + v * 0.1)
  const plank = (m: THREE.Matrix4, w: number, h: number, t: number) => s.surface({ nu: 20, nv: 5, close: true, m, s: [0.12, 0, 0, 0], c: grain, p: (u, v) => { const q = (u + 0.125) * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), r = (Math.abs(c) ** 9 + Math.abs(d) ** 9) ** (-1 / 9), k = v < 0.1 || v > 0.9 ? 0.02 : 1; return [c * r * w / 2 * k, (v - 0.5) * h, d * r * t / 2 * k] } })
  // a funnel of four leaning boards, iron-bound, on two brackets
  for (let i = 0; i < 4; i++) s.with(at(0, 1.18, 0, 0, i * Math.PI / 2, 0), () => { for (let k = 0; k < 2; k++) plank(at(0, k * 0.19 - 0.1, 0.17 + k * 0.085, 0.42, 0, 0), 0.4 + k * 0.17, 0.2, 0.035) })
  for (const q of [-1, 1]) { plank(at(q * 0.27, 1.06, -0.3, 1.5708, 0, 0), 0.06, 0.6, 0.07); plank(at(q * 0.27, 0.86, -0.42, 0.7, 0, 0), 0.05, 0.5, 0.06) }
  for (const [y, r] of [[1.075, 0.2], [1.3, 0.29]]) for (let i = 0; i < 4; i++) s.with(at(0, y, 0, 0, i * Math.PI / 2, 0), () => s.surface({ nu: 8, nv: 3, close: true, m: at(0, 0, r, 0.42, 0, 0), s: [0.6, 0, 0, 0.6], c: () => C('#4b4a4e'), p: (u, v) => { const q = (u + 0.125) * Math.PI * 2, c = Math.sign(Math.cos(q)), d = Math.sign(Math.sin(q)); return [c * (r + 0.015), (v - 0.5) * 0.035, d * 0.012] } }))
  s.lathe([[0.13, 1.03], [0.1, 0.92], [0.085, 0.8], [0.07, 0.8], [0.085, 0.92], [0.11, 1.03]], grain, { nu: 14, nv: 10, s: [0.12, 0, 0, 0] })
  // the open sack it fills
  s.lathe([[0, 0], [0.2, 0], [0.26, 0.06], [0.275, 0.22], [0.25, 0.4], [0.25, 0.47], [0.285, 0.5], [0.29, 0.45], [0.27, 0.44]], (_u, v, p) => mix(mix(C('#c0a273'), C('#ecd9b4'), n3(p[0] * 6, p[1] * 6, p[2] * 6)), C('#fffaf0'), ss(0.6, 0.9, v) * 0.5), { nu: 36, nv: 26, s: [0.05, 0.1, 0, 0], bump: (a, t) => 1 + 0.03 * Math.sin(a * 5 + t * 6) + 0.025 * Math.sin(a * 11) * t })
  s.ball(0.24, (_u, _v, p) => mix(C('#e9dcc0'), C('#fffdf6'), n3(p[0] * 12, p[1] * 12, p[2] * 12)), { nu: 20, nv: 10, m: at(0, 0.39, 0, 0, 0, 0, [1, 0.32, 1]), s: [0, 0.1, 0, 0] })
  s.with(at(0.52, 0, 0.06, 0, -0.5, 0, 0.62), () => sack(false)(s))
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + hash1(i) * 0.32; s.leaf({ m: at(Math.sin(a) * r, 0.012, Math.cos(a) * r, 1.5, i, 0), len: 0.1, w: 0.006, bend: 0.1, c: C('#c79a44'), c2: C('#f0d88c'), veins: 0, nu: 2, nv: 2, s: [0.2, 0.3, 0, 0] }) }
  return s.geometry()
}
/** Two of wheat make one of flour; perfect wheat makes silk flour. */
const batches = () => [['perfect-wheat', 'flour-fine'], ['wheat', 'flour']].map(([from, to]) => ({ from, to, n: Math.floor(ctx.inventory.count(from) / 2) })).filter(b => b.n > 0)
const has = () => ctx.inventory.count('wheat') + ctx.inventory.count('perfect-wheat') > 0
function mill() {
  if (busyMill) return; if (!valley.has('mill')) { ctx.ui.toast(has() ? 'The stones are standing still. Wheat goes in, wheat stays in' : 'Quite empty, apart from a little flour and an echo'); return }
  const l = batches(); if (!l.length) { ctx.ui.toast(has() ? 'One is not enough to interest the stones. They like two' : 'It wants wheat. There is some gone wild round the mill, and it will grow in your beds'); return }
  busyMill = true; const top = new THREE.Vector3(HOP.x, HOP.y + 1.55, HOP.z), low = new THREE.Vector3(HOP.x, HOP.y + 0.5, HOP.z); let total = 0
  for (const b of l) { ctx.inventory.remove(b.from, b.n * 2); total += b.n } const here = l.map(b => owe(b.to, b.n))
  contact('pluck', top, () => {
    sound('step-grass', top, 1.3, 0.7); burst('leaf', top, { n: 22, speed: 0.8, up: 1.6, size: 0.07, life: 0.7, colors: ['#f3cf74', '#c08a2e', '#ecd58a'] })
    // the stones: a low turning that quickens, flour smoking out below
    let beat = -1; tween(1.7, k => { const n = Math.floor(k * k * 9 + k * 5); if (n > beat) { beat = n; hop.rotation.z = (n % 2 ? 1 : -1) * 0.014; sound('dig', low, 0.55 + k * 0.25, 0.4); burst('dust', low, { n: 2 + Math.round(k * 4), speed: 0.45, up: 0.55, size: 0.24, life: 0.9, colors: ['#fffaf0', '#f0e4c8'] }) } }, () => {
      hop.rotation.z = 0; burst('dust', low, { n: 16, speed: 1.2, up: 1.4, size: 0.34, life: 1.1, colors: ['#fffaf0', '#f0e4c8'] }); sound('place', low, 0.9, 0.6)
      here.forEach(f => f()); let k = 0; for (const b of l) { const m = Math.min(8, b.n); for (let i = 0; i < m; i++) collect(b.to, low, { n: Math.floor(b.n / m) + (i < b.n % m ? 1 : 0), delay: k++ * 0.13, size: 0.42, up: 0.85 }) }
      after(k * 0.13 + 0.7, () => { busyMill = false; ctx.ui.toast(`${total === 1 ? 'One sack' : `${total} sacks`} of flour, still warm from the stones`, { icon: ctx.items.icon(l[0].to), kind: 'good' }) })
    })
  })
}
let hop: THREE.Mesh
// ---------------------------------------------------------------- for the house: the kitchen range
/** What one loaf takes. */
export const LOAF = 2
const which = () => ctx.inventory.count('flour-fine') >= LOAF ? 'flour-fine' : ctx.inventory.count('flour') >= LOAF ? 'flour' : null
/** Is there flour enough for a loaf. */
export const canBake = () => !!ctx && !!which()
/** Takes the flour now; a moment later the loaf comes out at `p`, in whatever space the player is in. Returns false without flour. */
export function bake(p: THREE.Vector3) { const at = p.clone(), id = knead(at); if (id) { const here = owe(id); after(1.5, () => { here(); takeLoaf(id, at) }) } return !!id }
/** The same in two steps, for an oven that takes its time. First the flour goes in; the answer is what will come out. */
export function knead(p: THREE.Vector3) {
  const f = which(); if (!f) return null; did('kneaded'); ctx.inventory.remove(f, LOAF); const from = p.clone()
  burst('dust', from, { n: 10, speed: 0.8, up: 0.9, size: 0.24, life: 0.8, colors: ['#fffaf0', '#f0e4c8'] }); sound('place', from, 0.8, 0.6)
  return f === 'flour-fine' ? 'bread-fine' : 'bread'
}
/** Then the loaf comes out at `p`. */
export function takeLoaf(id: string, p: THREE.Vector3) {
  const from = p.clone(), fine = id === 'bread-fine'; burst('dust', from, { n: 12, speed: 0.4, up: 1.5, size: 0.3, life: 1.3, gravity: -0.6, colors: ['#ffffff', '#fdeed2'] }); sound('discover', from, 1, 0.45); collect(id, from, { size: 0.5, up: 0.6, hang: 0.7 }); after(1.1, () => ctx.ui.toast(fine ? 'It sings while it cools. Put your ear to it' : 'It crackles while it cools. That is it talking', { icon: ctx.items.icon(id), kind: 'good' }))
}
const CRUST = ['Crust first. Then the middle. Then the crumbs, one by one.', 'You meant to save half.', 'Still warm. You burn your tongue and regret nothing.']
export const breadSystem: System = {
  name: 'gather-bread',
  setup(c) {
    ctx = c; hop = new THREE.Mesh(hopper(), plantMat); hop.name = 'gather:hopper'; hop.position.set(HOP.x, HOP.y, HOP.z); hop.rotation.y = HOP.yaw; hop.castShadow = hop.receiveShadow = true; c.spaces.world.scene.add(hop); c.spaces.world.colliders.add({ kind: 'circle', x: HOP.x, z: HOP.z, r: 0.34, y0: HOP.y - 1, y1: HOP.y + 1.5 })
    c.interactables.add({ space: 'world', position: new THREE.Vector3(HOP.x, HOP.y + 0.8, HOP.z), radius: 1.9, prompt: () => busyMill ? null : valley.has('mill') ? has() ? 'Mill the wheat' : 'Look in the hopper' : 'Look in the hopper', interact: mill })
    registerItemAction({ id: 'bread', label: 'Eat', icon: 'eat', when: d => d.id === 'bread' || d.id === 'bread-fine', run(id) {
      if (!c.inventory.remove(id)) return; c.ui.close('bag'); void c.player.act('eat').then(() => { const fine = id === 'bread-fine'; fed.until = Math.max(fed.until, now()) + (fine ? 14 : 7); fed.every = fine ? 3 : fed.until > now() + 7.1 ? fed.every : 4; chain.n = 0; c.audio.play('pluck', { pitch: 0.8 }); burst('spark', c.player.position.clone().setY(c.player.position.y + 0.9), { n: 14, speed: 0.9, up: 1.2, size: 0.1, colors: ['#ffe2a0', '#fff6d8'] })
        c.ui.toast(CRUST[Math.floor(Math.random() * CRUST.length)], { icon: c.items.icon(id) }); after(1.4, () => c.ui.toast(`Well fed: until ${fine ? 'tomorrow' : 'later'}, every ${fed.every === 3 ? 'third' : 'fourth'} thing you gather in a run brings one more`, { kind: 'good' })) }) } })
    c.save.slice('bread', { save: () => ({ until: fed.until, every: fed.every }), load: d => { fed.until = d.until ?? 0; fed.every = d.every ?? 4 } })
  },
}
export const breadDev = { hop: HOP, fed: () => fed.until > now() ? `well fed for ${(fed.until - now()).toFixed(1)} h` : 'hungry', hungry() { fed.until = 0 } }
