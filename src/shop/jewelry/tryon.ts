/** A buyer puts a piece on before deciding. It happens where they stand, whoever is watching; the camera only comes closer if you ask it to. What they think is in the face before it is in the words. */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { bodies, face, type Body } from '../folk.ts'
import { person } from '../state.ts'
import { decode, PLACE_OF, type Place } from './spec.ts'

/** How far up the body the picture has to begin, and how far they turn to show it. It ends above the head, so that the face is always in it. */
const SHOW: Record<Place, [number, number]> = { ears: [0.3, 0], head: [0.36, 0], neck: [0.12, 0], chest: [0.14, 0.15], waist: [0.02, 0], wrist: [0.12, -1], paw: [0.12, -1], ankle: [-0.06, -0.3], tail: [-0.06, -1.9] }
const LONG = 4.6, WATCHED = 4.2, MOST = 12, near = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
export interface Trial { id: string; /** false when it is over */ tick(dt: number): boolean; /** the watching stops; what they have on stays on */ end(): void; /** and off it comes, unless it is theirs by now */ off(): void; watch(): void; readonly watched: boolean }

/** `like` is how well it suits their taste, `ware` the piece on the stall, which is not there while they wear it. */
export function tryOn(ctx: Ctx, b: Body, id: string, like: number, ware: THREE.Object3D | undefined): Trial {
  const p = decode(id)!, place = PLACE_OF[p.form], turn = p.form === 'cuff' || p.form === 'hairpin' ? -0.6 : SHOW[place][1], paw = place === 'paw' || place === 'wrist'
  const look = new THREE.Vector3(), eye = new THREE.Vector3(), to = new THREE.Vector3(); let t = 0, all = 0, on = false, said = 0, unlock: (() => void) | null = null, over = false, bare = false
  const it: Interactable = { space: 'world', position: b.pos, radius: 4.2, priority: 3, turn: false, prompt: () => on && !over && !unlock && t < LONG - 0.3 ? `Watch ${b.v.name} try it on` : null, interact: () => T.watch() }
  const front = () => { const l = ctx.player.position, a = near(l, b.pos) < 9 ? Math.atan2(l.x - b.pos.x, l.z - b.pos.z) : 0; return Math.max(-1.1, Math.min(1.1, a)) } // never with their back to you, and never into the stall
  const T: Trial = {
    id, get watched() { return !!unlock },
    tick(dt) {
      if (over) return false; all += dt; if (all > MOST || near(ctx.player.position, b.pos) > 16 || ctx.space.id !== 'world' || !b.rig) return false
      if (!on) { b.rig.root.traverse(o => { if (o.name === 'shop:worn' && o.userData.id === id) on = true }); if (all > 3) return false; if (!on) return true; if (ware) ware.visible = false; ctx.audio.play('place', { at: b.pos }) }
      if (paw && t < 0.1 && t + dt >= 0.1) void b.rig.act('show'); if (paw && t < 3.1 && t + dt >= 3.1) void b.rig.act('show'); t += dt; const facing = unlock ? Math.atan2(eye.x - b.pos.x, eye.z - b.pos.z) : front(), glad = like > 0.35, no = like <= -0.15, sway = glad && t > 1.9 ? Math.sin((t - 1.9) * 2.6) * 0.38 * Math.min(1, (t - 1.9) * 2) : 0, yaw = facing + turn + sway
      face(b, b.pos.x + Math.sin(yaw), b.pos.z + Math.cos(yaw), dt)
      // first down at themselves; then up, at whoever is looking, or away
      const h = b.rig.height, who = unlock ? eye : near(ctx.player.position, b.pos) < 9 ? look.copy(ctx.player.position).setY(ctx.player.position.y + 0.8) : null, down = t < 1.15 || no && t > 1.9
      if (down || !who) look.set(b.pos.x + Math.sin(yaw + (no && t > 1.9 ? 0.7 : 0)) * 0.7, b.pos.y + h * 0.25, b.pos.z + Math.cos(yaw + (no && t > 1.9 ? 0.7 : 0)) * 0.7); else look.copy(who); b.look = (b.look ?? new THREE.Vector3()).copy(look)
      if (said === 0 && t > 1.15) { said = 1; b.rig.mood(glad ? 'surprised' : no ? 'neutral' : 'happy') }
      if (said === 1 && t > 1.9) { said = 2; b.rig.mood(glad ? 'happy' : no ? 'sad' : 'happy'); if (glad) void b.rig.act('cheer') }
      if (unlock && t > 0.7 && (ctx.input.pressed('cancel') || ctx.input.pressed('interact'))) T.end()
      return t < (unlock ? WATCHED : LONG)
    },
    watch() {
      if (unlock || over || !on || ctx.input.locked) return
      // from a little to one side, wherever nobody stands in the way
      const h = b.rig!.height * (place === 'ears' && b.v.look.species === 'bunny' ? 1.32 : 1.06) + 0.06, low = h * SHOW[place][0], dist = (h - low) / (2 * Math.tan(Math.PI / 10)) + 0.32, mid = b.pos.y + (h + low) / 2, l = ctx.player.position, c = front(); let best = 1e9; for (const a of [0.35, -0.35, 0.7, -0.7, 0, 1.05, -1.05]) { const q = c + a, x = b.pos.x + Math.sin(q) * dist, z = b.pos.z + Math.cos(q) * dist; let bad = Math.abs(a) + Math.max(0, Math.abs(q) - 1.15) * 4
        for (const o of [l, ...bodies.filter(o => o !== b && !o.inside).map(o => o.pos)]) { const k = Math.max(0, Math.min(1.2, ((o.x - b.pos.x) * Math.sin(q) + (o.z - b.pos.z) * Math.cos(q)) / dist)); bad += Math.max(0, 0.75 - Math.hypot(o.x - b.pos.x - Math.sin(q) * dist * k, o.z - b.pos.z - Math.cos(q) * dist * k)) * 6 }
        if (bad < best) { best = bad; eye.set(x, Math.max(ctx.space.groundAt(x, z, b.pos.y + 1) + 0.35, mid + 0.1), z) } }
      to.set(b.pos.x, mid, b.pos.z); unlock = ctx.input.lock('watch'); ctx.cam.focus({ position: eye, target: to, fov: 36, soft: 0.6 }); t = Math.min(t, 0.35); said = 0; b.rig!.mood('neutral')
    },
    end() { over = true; ctx.interactables.delete(it); if (unlock) { unlock(); unlock = null; ctx.cam.focus(null) } },
    off() { T.end(); if (bare) return; bare = true; if (ware) ware.visible = true; const w = person(b.v.id).wearing; if (w !== id) b.rig?.setLook({ ...b.v.look, necklace: w ?? b.v.look.necklace }) },
  }
  b.rig!.setLook({ ...b.v.look, necklace: id }); b.rig!.mood('neutral'); ctx.interactables.add(it); return T
}
