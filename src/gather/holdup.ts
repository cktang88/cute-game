/** The first of a kind out of the rock, the oyster or the flint: up on both paws, turning in the light, with its name. Any key ends it. Later ones only leave a note in the corner. The card with the name serves the rare finds too. */
import * as THREE from 'three'
import { settings } from '../core/settings.ts'
import type { Ctx } from '../core/types.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { burst, ease, owe, sound, take, tween } from './fx.ts'

let ctx: Ctx, card: HTMLElement | null = null, on = false; const known = new Set<string>()
/** Its name, while you hold it up: a banner would wait until your paws are free again. */
export function caption(c: Ctx, name = '', desc = '') {
  if (!card) { card = document.createElement('div'); card.className = 'rarecard'; card.setAttribute('role', 'status'); card.append(document.createElement('h2'), document.createElement('p')); c.ui.root.append(card) }
  card.classList.toggle('on', !!name); if (name) { card.children[0].textContent = name; card.children[1].textContent = desc; (card.children[1] as HTMLElement).hidden = !desc }
}
export const holdup = {
  setup(c: Ctx) { ctx = c; c.save.slice<string[]>('firsts', { save: () => [...known], load: l => { known.clear(); l.forEach(k => known.add(k)) } }) },
  get on() { return on }, known,
  /** Takes the thing over if it is the first of its kind and nothing else is going on; false if it should come the ordinary way. The model is one unit high. */
  first(id: string, m: THREE.Object3D, from: THREE.Vector3, size: number): boolean {
    if (known.has(id)) return false; if (ctx.inventory.count(id)) { known.add(id); return false } if (on || ctx.input.locked || ctx.space.id !== 'world' || ctx.player.state === 'swim') return false
    known.add(id); on = true; const free = ctx.input.lock('holdup'), here = owe(id), pl = ctx.player, p = pl.position, it = ctx.items.get(id), calm = settings.reducedMotion, cam = ctx.cam.camera.position, foot = p.clone(), v = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3()
    const dx = cam.x - p.x, dz = cam.z - p.z, a = Math.atan2(dx, dz) + 0.35, eye = new THREE.Vector3(foot.x + Math.sin(a) * 2.9, 0, foot.z + Math.cos(a) * 2.9); eye.y = Math.max(heightAt(eye.x, eye.z), waterAt(eye.x, eye.z), foot.y - 0.4) + 1.15
    if (!calm) ctx.cam.focus({ position: eye, target: new THREE.Vector3(foot.x, foot.y + 0.95, foot.z), fov: 40 })
    const yaw0 = pl.yaw, turn = Math.atan2(Math.sin((calm ? yaw0 : a) - yaw0), Math.cos((calm ? yaw0 : a) - yaw0)), s1 = m.scale.clone(); m.scale.setScalar(1); m.updateMatrixWorld(true); const base = new THREE.Box3().setFromObject(m).min.y - m.position.y /* models stand on their middle */, top = 1.06 - base * size; m.scale.copy(s1); let u = 0, over = false
    pl.carry({ at(dt, q) { u = Math.min(1, u + dt / 0.35); q.copy(foot); return yaw0 + turn * ease.io(u) }, hands: [L, R] })
    const grip = () => { const y = pl.yaw, w = 0.2, h = Math.min(m.position.y + base * size + 0.05, foot.y + 1.1); L.set(foot.x + Math.cos(y) * w + Math.sin(y) * 0.22, h, foot.z - Math.sin(y) * w + Math.cos(y) * 0.22); R.set(foot.x - Math.cos(y) * w + Math.sin(y) * 0.22, h, foot.z + Math.sin(y) * w + Math.cos(y) * 0.22) }
    const spot = () => v.set(foot.x + Math.sin(pl.yaw) * 0.06, foot.y + top, foot.z + Math.cos(pl.yaw) * 0.06), spin = m.rotation.y, a0 = from.clone(); caption(ctx, it.name, it.desc)
    const end = () => {
      if (over) return; over = true; if (!calm) ctx.cam.focus(null); pl.carry(null); caption(ctx); const s0 = m.position.clone()
      tween(0.28, k => { m.position.lerpVectors(s0, v.set(p.x, p.y + 0.45, p.z), k * k); m.scale.setScalar(size * (1 - k * 0.8)) }, () => { m.removeFromParent(); on = false; free(); here(); take(id, 1, p.clone().setY(p.y + 0.6)) })
    }
    tween(0.42, k => { m.position.lerpVectors(a0, spot(), ease.out(k)); m.position.y += Math.sin(k * Math.PI) * 0.4; m.scale.setScalar(size); grip() }, () => {
      sound('discover', foot, 1.15, 0.8); sound('gem', foot, 1.3, 0.6); burst('spark', m.position.clone(), { n: 18, speed: 1.6, up: 1.4, size: 0.13, life: 0.8, colors: ['#ffffff', it.color] }); let glint = 0
      const stop = tween(2.5, k => {
        if (over) return; m.position.copy(spot()); m.position.y += Math.sin(k * 9) * 0.02; m.rotation.y = spin + ease.io(k) * Math.PI * (calm ? 1 : 3.2); m.rotation.z = 0.16 * Math.sin(k * 7); const w = Math.exp(-k * 10) * Math.cos(k * 40) * 0.12; m.scale.set(size * (1 + w), size * (1 - w), size * (1 + w)); grip()
        if (k * 9 > glint) { glint++; burst('spark', v.copy(m.position).setY(m.position.y + size * (0.3 + 0.5 * Math.random())), { n: 1, speed: 0.3, up: 0.2, size: 0.16, radius: size * 0.4, life: 0.45, colors: ['#ffffff'] }) }
        if (k > 0.12 && (['interact', 'cancel', 'jump', 'secondary'] as const).some(b => ctx.input.pressed(b))) { stop(); end() }
      }, end)
    }); return true
  },
}
