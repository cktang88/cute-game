/**
 * The three patches of bright sand. The rake comes into the paws; what it draws stays drawn for the day. Three pieces of glass to a morning, and each patch hides them its own way:
 * the first lets them glint, the second says warm or cold, the third winks once in a while. The first time, the last piece is a pane for the lamp.
 */
import * as THREE from 'three'
import type { Carry, Ctx } from '../core/types.ts'
import { quiet } from '../core/interact.ts'
import { burst } from '../explore/mend.ts'
import { Batch, Place } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { rng } from '../world/layout.ts'
import { tone } from '../explore/sound.ts'
import { bar } from '../play/bar.ts'
import { clearGround } from '../world/flora/api.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { glow } from './glow.ts'

const R = 3.5, V = () => new THREE.Vector3(), MOST = 900, TINES = 5, X = V(), Y = V(), Z = V(), M = new THREE.Matrix4()
const wet = (x: number, z: number) => waterAt(x, z) > heightAt(x, z) + 0.05
/** Furrows: a ribbon for each tine, the oldest given up for the newest. */
function furrows() {
  const n = MOST * TINES, g = new THREE.BufferGeometry(), p = new Float32Array(n * 12), c = new Float32Array(n * 12), ix = new Uint32Array(n * 6); for (let i = 0; i < n; i++) { ix.set([0, 2, 1, 1, 2, 3].map(k => i * 4 + k), i * 6); c.set([0.36, 0.33, 0.28, 0.62, 0.57, 0.48, 0.36, 0.33, 0.28, 0.62, 0.57, 0.48], i * 12) }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.receiveShadow = true; m.userData.lod = false; m.name = 'strand-furrows'; m.visible = false; let at = 0
  return { m, /** from a to b, across which the rake lay along (ax, az) and (bx, bz) */ stamp(a: THREE.Vector3, b: THREE.Vector3, ax: number, az: number, bx: number, bz: number) { for (let k = 0; k < TINES; k++) { const o = (k - (TINES - 1) / 2) * 0.115, q = ((at % MOST) * TINES + k) * 12; let j = 0; for (const e of [a, b]) for (const s of [-0.02, 0.02]) { const x = e.x + (e === a ? ax : bx) * (o + s), z = e.z + (e === a ? az : bz) * (o + s); p[q + j++] = x; p[q + j++] = heightAt(x, z) + 0.012; p[q + j++] = z } } at++; g.setDrawRange(0, Math.min(at, MOST) * TINES * 6); g.attributes.position.needsUpdate = true } }
}
export interface Patch { S: { n: number; i: number; x: number; z: number; on: boolean; readonly left: number }; /** where one takes the rake */ stand: THREE.Vector3; /** what lies there still */ glass: THREE.Vector3[]; head: THREE.Vector3; tick(near: number): void }
/** `last`: the third piece of the morning, true if it was a pane. */
export function rakes(ctx: Ctx, spots: readonly { x: number; z: number }[], colour: readonly string[], o: { /** they know what the glass is for */ knows(): boolean; done(i: number): boolean; last(i: number, at: THREE.Vector3): void }): Patch[] {
  const draw = furrows(); ctx.spaces.world.scene.add(draw.m)
  return spots.map((q, i) => {
    const p = new Place(ctx, 'strand-rake' + i, q.x, q.z, 9220 + i, 240, 70), b = p.b, r = rng(9230 + i), H = (x: number, z: number) => p.h(x, z); p.gestures = false; clearGround(q.x, q.z, 4.4)
    { const e = (k: number) => { const a = i * 2 + k * 0.1; return { p: V().set(q.x + Math.sin(a) * 2.95, 0, q.z + Math.cos(a) * 2.95), a } }; for (let k = 0; k < 26; k++) { const u = e(k), w = e(k + 1); draw.stamp(u.p, w.p, Math.sin(u.a), Math.cos(u.a), Math.sin(w.a), Math.cos(w.a)) } } // somebody has begun
    const y = H(-2.7, -1.6); b.use('wood', '#a8957a'); b.cyl(0.07, 0.055, 1.1, -2.7, y - 0.2, -1.6, 8); p.solo(-2.7, -1.6, 0.09, y - 1, y + 0.9); b.use('cloth', colour[i], { v: 0 }); b.box(0.3, 0.18, 0.012, -2.53, y + 0.76, -1.6)
    for (let k = 0; k < 16; k++) { const a = r() * 6.283, W = 0.6 + r() * 2.2, x = Math.sin(a) * W, z = Math.cos(a) * W; b.use('plain', ['#6fc0a0', '#8fd0c8', '#f0d9a0', '#7fb0d8'][k % 4], { rough: 0.12 }); b.blob(0.035 + r() * 0.03, 0.016, 0.03 + r() * 0.03, x, H(x, z) + 0.014, z, { d: 3, amp: 0.1 }) }
    p.finish()
    const t = new Batch(9240 + i); t.use('wood', '#c49a62'); t.cyl(0.02, 0.018, 1.14, 0, 0, 0, 8); t.use('wood', '#c8492f'); t.box(0.62, 0.05, 0.06, 0, 0, 0); for (let k = 0; k < TINES; k++) t.box(0.025, 0.025, 0.14, (k - 2) * 0.115, 0, 0.08); const tool = t.mesh(uber); tool.name = 'strand-rake-tool'; tool.castShadow = true; tool.userData.lod = false; ctx.spaces.world.scene.add(tool)
    /** the head at `a`, the handle running towards `d`, the bar along `x` */
    const lay = (a: THREE.Vector3, d: THREE.Vector3, x: THREE.Vector3) => { Y.copy(d).normalize(); X.copy(x).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); tool.position.copy(a); tool.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)) }, d0 = V()
    const rest = () => lay(d0.set(q.x - 2.7, y + 1.16, q.z - 1.5), new THREE.Vector3(0.1, -1.1, 0.5), new THREE.Vector3(1, 0, 0)); rest()
    const spark = glow(colour[i], 0.36), dot = glow('#ffffff', 0.16); dot.glass.opacity = 0.9; for (const m of [spark, dot]) { m.visible = false; ctx.spaces.world.scene.add(m) }
    const glass: THREE.Vector3[] = [], head = V(), stand = V().set(q.x - 1.9, y + 0.6, q.z - 1), S = { n: 0, i, x: q.x, z: q.z, on: false, get left() { return glass.length } }; let day = -1
    const hide = () => { glass.length = 0; S.n = 0; if (o.done(i)) return; const g = rng(ctx.clock.day * 31 + i * 7 + 5); for (let k = 0; k < 3; k++) { const a = i * 1.3 + k * 2.1 + g() * 0.9, W = 1.1 + g() * 1.5, x = q.x + Math.sin(a) * W, z = q.z + Math.cos(a) * W; glass.push(V().set(x, heightAt(x, z), z)) } }
    const found = (k: number) => { const at = glass.splice(k, 1)[0]; S.n++; tone(ctx, [523.3, 659.3, 784][Math.min(2, S.n - 1)], 1.4, 0.2); burst(ctx, at.x, at.y + 0.1, at.z, { n: 12, col: colour[i] }); if (glass.length) { if (S.n === 1) ctx.ui.toast(!o.knows() ? 'A splinter of coloured glass, thick as a lamp\'s. Whoever lives under the upturned boat may know whose.' : ['A splinter of glass, too small to keep. There are two more glints.', 'A splinter. There is more here; the sand says when you are near.', 'A splinter. The others show themselves only now and then.'][i], { kind: 'info' }) } else o.last(i, at) }
    const take = () => {
      const P = V(), hl = V(), hr = V(), last = V(), was = V(), D = V(), side = V(); let yaw = ctx.player.yaw, low = 0, v = 0, t = 0, have = false, beep = 0; { const dx = q.x - 1.2 - q.x, dz = -0.4; P.set(q.x + dx, 0, q.z + dz); yaw = Math.atan2(-dx, -dz) } quiet.hides = () => true; S.on = true
      const c: Carry = { sit: false, speed: 0, hands: [hl, hr], bars: [D, D], eye: { at: V().set(q.x + Math.sin(ctx.cam.yaw) * 1.5, heightAt(q.x, q.z) + 0.3, q.z + Math.cos(ctx.cam.yaw) * 1.5), dist: 6.1 * Math.max(1, Math.min(1.75, 0.95 / ctx.cam.camera.aspect)), pitch: 0.58, yaw: ctx.cam.yaw, always: true }, off() { S.on = false; rest(); bar(ctx, null); quiet.hides = null }, at(dt, out) {
        t += dt; const I = ctx.input, free = !I.locked && !ctx.ui.openPanel, down = free && I.down('jump') && t > 0.3; low += ((down ? 1 : 0) - low) * (1 - Math.exp(-dt * 11)); const mx = free ? I.move.x : 0, my = free ? I.move.y : 0, L = Math.min(1, Math.hypot(mx, my))
        if (L > 0.1) { const f = ctx.cam.yaw + Math.PI, want = Math.atan2(Math.sin(f) * my - Math.cos(f) * mx, Math.cos(f) * my + Math.sin(f) * mx); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-dt * (down ? 5 : 8))) } v += (L * (down ? 1.25 : 1.9) - v) * (1 - Math.exp(-dt * 7)); const fx = Math.sin(yaw), fz = Math.cos(yaw); P.x += fx * v * dt; P.z += fz * v * dt
        { const dx = P.x - q.x, dz = P.z - q.z, e = Math.hypot(dx, dz); if (e > R - 0.6) { P.x = q.x + dx / e * (R - 0.6); P.z = q.z + dz / e * (R - 0.6) } const ex = P.x - q.x + 2.7, ez = P.z - q.z + 1.6, w = Math.hypot(ex, ez); if (w < 0.5) { P.x += ex / w * (0.5 - w); P.z += ez / w * (0.5 - w) } } P.y = ctx.spaces.world.groundAt(P.x, P.z, P.y + 2); out.copy(P); c.speed = v
        side.set(-fz, 0, fx); head.set(P.x + fx * 1.12 + side.x * 0.1, 0, P.z + fz * 1.12 + side.z * 0.1); const hy = heightAt(head.x, head.z); head.y = hy + 0.1 + 0.2 * (1 - low); D.set(P.x + fx * 0.27 + side.x * 0.1, P.y + 0.42, P.z + fz * 0.27 + side.z * 0.1).sub(head); const grip = D.length() /* the paws hold it here, in front of the chest */; D.normalize(); lay(head, D, side); hr.copy(head).addScaledVector(D, grip + 0.07); hl.copy(head).addScaledVector(D, grip - 0.07)
        if (low > 0.8) { if (!have) { last.copy(head); was.copy(side); have = true } const m = Math.hypot(head.x - last.x, head.z - last.z); if (m > 0.09) { draw.stamp(last, head, was.x, was.z, side.x, side.z); last.copy(head); was.copy(side); if ((beep -= m) < 0) { beep = 0.42; ctx.audio.play('dig', { at: head, volume: 0.16, pitch: 1.7 }) } for (let k = glass.length; k-- > 0;) if (Math.hypot(glass[k].x - head.x, glass[k].z - head.z) < 0.62) { found(k); break } } } else have = false
        const near = glass.reduce((a, g) => Math.min(a, Math.hypot(g.x - head.x, g.z - head.z)), 9), say = !glass.length ? 'walk. No more glass today, but the sand is yours' : i === 1 ? `walk. The sand is ${near < 0.95 ? 'hot under the rake' : near < 1.6 ? 'warm' : near < 2.4 ? 'nearly warm' : 'cold'}` : i === 2 ? 'walk. Watch for a wink' : 'walk. Rake where it glints'
        bar(ctx, [{ a: 'jump', label: 'Rake', hold: true }, { a: 'interact', label: 'Put the rake back' }], say + (glass.length ? `. ${glass.length} left` : '')); if (free && t > 0.5 && I.pressed('interact')) ctx.player.carry(null); return yaw
      } }; ctx.player.carry(c) }
    const under = () => wet(q.x, q.z)
    ctx.interactables.add({ space: 'world', position: stand, radius: 3.6, prompt: () => S.on ? null : under() ? 'Under water until the tide goes out' : 'Take the rake', tells: under, interact: () => { if (!under() && !S.on) take() } })
    return { S, stand, glass, head, tick(near: number) {
      tool.visible = near < 90; if (!i) draw.m.visible = near < 160; if (day !== ctx.clock.day) { day = ctx.clock.day; hide() } const g = near < 60 && !under() ? glass.reduce<THREE.Vector3 | null>((a, v) => !a || S.on && v.distanceToSquared(head) < a.distanceToSquared(head) ? v : a, null) : null, wink = i === 0 || i === 1 && !S.on || i === 2 && ctx.time % 3.6 < 0.75, on = !!g && wink; spark.visible = dot.visible = on
      if (on) { const k = i === 2 ? Math.sin(Math.PI * (ctx.time % 3.6) / 0.75) : 0.5 + 0.5 * Math.sin(ctx.time * 3.1 + i), hint = i === 1; for (const m of [spark, dot]) { if (hint) m.position.set(q.x, heightAt(q.x, q.z) + 0.34, q.z); else m.position.set(g!.x, g!.y + 0.3, g!.z); m.scale.setScalar(0.6 + k * 0.7) } } } }
  })
}
