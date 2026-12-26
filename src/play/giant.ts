/** The Fallen Giant, end to end on her narrow crest, arms out, a pebble on your head. Lean against the tipping; too far, and you step down and that is all. Every crossing puts a pebble on the pile by the roots. */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { quiet } from '../core/interact.ts'
import { settings } from '../core/settings.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { giant as CREST } from '../explore/places/tree.ts'
import { bar } from './bar.ts'
import { still } from './still.ts'
const S = { n: 0, on: false, d: 0, v: 0, tip: 0, w: 0, t: 9, len: 0 }, V = () => new THREE.Vector3(), cl = THREE.MathUtils.clamp
let path: THREE.CatmullRomCurve3 | null = null, pile: THREE.Mesh | null = null, pebble: THREE.Mesh | null = null, home: THREE.Vector3 | null = null
const hl = V(), hr = V(), q = V(), tan = V(), eye = V()
const COL = ['#8d9396', '#b3ab9d', '#6f7a80', '#c2a98a', '#9aa48c']
/** Pebbles in rings that get smaller: a cairn. */
function heap(ctx: Ctx) { const n = Math.min(60, S.n); pile?.removeFromParent(); pile?.geometry.dispose(); pile = null; if (!n || !home) return; const b = new Batch(831); let left = n, y = 0, ring = 14; while (left > 0) { const k = Math.min(left, Math.max(1, ring)), r = ring * 0.026; for (let i = 0; i < k; i++) { const a = i / Math.max(1, ring) * 6.283 + ring; b.use('stone', COL[(i * 3 + ring) % 5], { v: 0.12 }); b.blob(0.085, 0.045, 0.07, Math.cos(a) * r, y + 0.035, Math.sin(a) * r, { d: 1, amp: 0.12, ry: a }) } left -= k; y += 0.075; ring = Math.max(1, ring - 3) } pile = b.mesh(uber); pile.name = 'play:cairn'; pile.position.copy(home); ctx.spaces.world.scene.add(pile) }
function start(ctx: Ctx) {
  if (!path) return; Object.assign(S, { on: true, d: 0.6, v: 0, tip: 0, w: 0, t: 0 }); quiet.hides = () => true; pebble!.visible = true; const P = path, L = S.len, steady = settings.calmCamera || settings.reducedMotion; P.getPointAt(S.d / L, eye); eye.y += 0.8; let yaw = ctx.player.yaw, step = 0
  const stop = () => { S.on = false; S.t = 0; pebble!.visible = false; bar(ctx, null); quiet.hides = null }
  const c: Carry = { speed: 0, hands: [hl, hr], eye: steady ? { at: eye, dist: 5.6, pitch: 0.3 } : undefined, off: stop, at(dt, p) {
    S.t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel, go = free ? cl(I.move.y, -0.6, 1) : 0, on = Math.min(1, S.t / 1.2)
    S.v += (go * 1.55 - S.v) * (1 - Math.exp(-dt * 4)); S.d = cl(S.d + S.v * dt * on, 0.2, L)
    // she tips you, more the faster you go; you lean against it. Standing still, you find your feet
    const push = (Math.sin(S.d * 0.9) * 0.55 + Math.sin(S.d * 2.3 + 1) * 0.35) * Math.abs(S.v) * 0.42 + S.tip * 0.75; for (let l = Math.min(dt, 0.1); l > 0; l -= 1 / 60) { const h = Math.min(l, 1 / 60); S.w += (push + (free ? I.move.x : 0) * 1.7 - S.w * 1.5 - (Math.abs(S.v) < 0.25 ? S.tip * 2.6 : 0)) * h; S.tip += S.w * h }
    P.getPointAt(S.d / L, p); P.getTangentAt(S.d / L, tan); const want = Math.atan2(tan.x, tan.z); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-dt * 6)); const rx = -Math.cos(yaw), rz = Math.sin(yaw)
    { const e = 1 - Math.exp(-dt * 1.6); eye.x += (p.x - eye.x) * e; eye.y += (p.y + 0.8 - eye.y) * e; eye.z += (p.z - eye.z) * e; const d = Math.atan2(Math.sin(want - Math.PI - ctx.cam.yaw), Math.cos(want - Math.PI - ctx.cam.yaw)); if (settings.follow !== 'off') ctx.cam.yaw += cl(d * 0.6, -0.35, 0.35) * dt * on }
    p.x += rx * S.tip * 0.16; p.z += rz * S.tip * 0.16; const s = S.tip; hr.set(p.x + rx * 0.62, p.y + 0.66 - s * 0.55, p.z + rz * 0.62); hl.set(p.x - rx * 0.62, p.y + 0.66 + s * 0.55, p.z - rz * 0.62); c.speed = Math.abs(S.v)
    const o = ctx.player.object; o.rotation.z = 0; q.set(p.x + rx * s * 0.3, p.y + 1.1, p.z + rz * s * 0.3); pebble!.position.copy(q); pebble!.rotation.set(0, yaw, s * 0.6)
    if ((step += Math.abs(S.v) * dt) > 0.62) { step = 0; ctx.audio.play('step-wood', { at: p, pitch: 0.8, volume: 0.6 }) }
    if (Math.abs(s) > 0.72) { const m = Math.sign(s), v = V().set(rx * m * 2.2, 1.6, rz * m * 2.2); ctx.player.carry(null, v); ctx.audio.play('jump', { at: p }); if (S.t > 1) ctx.ui.toast('Down you go, into the ferns. The pebble went first.', { kind: 'info' }); return yaw }
    if (S.d >= L - 0.05) { S.n++; ctx.player.carry(null); heap(ctx); ctx.save.write(); const h = home!; void ctx.player.act('place', h).then(() => { ctx.audio.play('done'); const P = ctx.player.position, x = h.x - P.x, z = h.z - P.z, l = Math.hypot(x, z) || 1; still(ctx, { from: new THREE.Vector3(h.x + x / l * 1.7 - z / l * 0.7, h.y + 0.75, h.z + z / l * 1.7 + x / l * 0.7), to: new THREE.Vector3(h.x - x / l * 0.2, h.y + 0.3, h.z - z / l * 0.2), fov: 40, secs: 4, say: S.n === 1 ? 'The whole length of her, and one pebble to say so.' : S.n === 5 ? 'Five. It is beginning to look like something.' : S.n === 20 ? 'Twenty. Somebody will ask about this one day.' : `Another pebble. That makes ${S.n}.` }) }); return yaw }
    if (free && S.t > 0.4 && I.pressed('interact')) { ctx.player.carry(null); return yaw }
    bar(ctx, [{ a: 'interact', label: 'Stop there' }], 'walk, and lean against the tipping'); return yaw
  } }
  ctx.player.carry(c)
}
export function giant(ctx: Ctx) {
  if (CREST.length < 10) return; const pts = CREST.slice(2, -1).reverse().map(p => new THREE.Vector3(p[0], p[1] + 0.02, p[2])); path = new THREE.CatmullRomCurve3(pts); S.len = path.getLength(); const e = path.getPointAt(0), f = path.getPointAt(1), t = path.getTangentAt(1); home = f.clone().addScaledVector(t, 0.75); home.y = ctx.spaces.world.groundAt(home.x, home.z, f.y + 0.4)
  { const b = new Batch(830); b.use('stone', '#e4ddcc'); b.blob(0.15, 0.065, 0.125, 0, 0, 0, { d: 2, amp: 0.1 }); pebble = b.mesh(uber); pebble.visible = false; ctx.spaces.world.scene.add(pebble) }
  { const b = new Batch(832), r = b.r; for (let i = 0; i < 12; i++) { const a = r() * 6.28, k = Math.sqrt(r()) * 0.26; b.use('stone', COL[i % 5], { v: 0.12 }); b.blob(0.09, 0.04, 0.075, Math.cos(a) * k, 0.03 + (0.26 - k) * 0.2, Math.sin(a) * k, { d: 1, amp: 0.12, ry: a }) } const m = b.mesh(uber), s = path.getTangentAt(0); m.name = 'play:pebbles'; m.position.set(e.x - s.z * 0.5, e.y - 0.02, e.z + s.x * 0.5); ctx.spaces.world.scene.add(m) }
  ctx.interactables.add({ space: 'world', position: e.clone().setY(e.y + 0.4), radius: 1.7, priority: 1, prompt: () => S.on || S.t < 0.6 ? null : 'Walk her length with a pebble on your head', interact: () => start(ctx) })
  ctx.save.slice('giant', { save: () => ({ n: S.n }), load: (d: { n?: number }) => { S.n = d.n ?? 0; heap(ctx) } })
  dev({ group: 'Activities', label: 'The Fallen Giant, end to end', find: 'log balance fallen giant pebble', state: () => `${S.n} pebbles`, actions: { Go: c => { const t = path!.getTangentAt(0); c.player.teleport(e.x + t.x * 0.4, e.z + t.z * 0.4, Math.atan2(t.x, t.z)); c.player.position.y = e.y + 0.1 } } })
}
export function giantTick(_: Ctx, dt: number) { if (!S.on) S.t += dt }
export const giantTest = { S, get path() { return path }, get home() { return home } }
