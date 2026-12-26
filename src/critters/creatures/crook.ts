/** What the player herds with: an umbrella held open in front of them on foot (F), and a hand bell (R). Only while there are sheep about that are not home yet.
 * The keys show when one of the sheep looks at the player, and say what comes of it; after three uses of each, one word is enough. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { bar } from '../../play/bar.ts'
import type { Player } from '../player.ts'
import { gliderFor, type Charm } from '../props.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const bellMesh = () => { const g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: '#f0b94a', metalness: 0.12, roughness: 0.3, emissive: '#6b3d08', emissiveIntensity: 0.18, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: '#7a4f35', roughness: 0.7 })
  const p = [[0.012, 0], [0.026, -0.006], [0.036, -0.022], [0.04, -0.05], [0.048, -0.074], [0.062, -0.088], [0.058, -0.09], [0.044, -0.076], [0.034, -0.05]].map(q => new THREE.Vector2(q[0], q[1])), m = new THREE.Mesh(new THREE.LatheGeometry(p, 24), brass), h = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.06, 4, 10), wood), c = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), brass)
  h.position.y = 0.04; c.position.y = -0.082; g.add(m, h, c); m.castShadow = h.castShadow = true; g.userData.clapper = c; return g }
/** What the player has learned, saved with the game: times used, and whether a sheep has nodded to the bell yet. */
export const learned = { bell: 0, brolly: 0, nod: false }
export const saveCrook = (ctx: Ctx) => ctx.save.slice('herding', { save: () => ({ ...learned }), load: (d: typeof learned) => { Object.assign(learned, d) } })
export interface Crook { /** the umbrella is up and points forward */ readonly open: boolean; /** `about`: there is somebody to herd; `seen`: one of them is looking this way */ update(dt: number, about: boolean, seen: boolean): void; dispose(): void }
/** `ring`: the bell has rung where the player stands. `busy`: the paws are full. */
export function createCrook(ctx: Ctx, ring: () => void, busy: () => boolean): Crook {
  const P = ctx.player as Player, HR = V(-0.1, 0.47, 0.3), HL = V(0.2, 0.6, 0.27), arms: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null], bars: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null], BL = V(0, 1, 0), BR = V(0, 1, 0); let open = false, k = 0, swing = 0, shown = false, last = -99, canopy: THREE.Object3D | null = null, bell: THREE.Object3D | null = null
  const body = () => P.object.children[0], drop = (o: THREE.Object3D | null) => { o?.removeFromParent(); o?.traverse(q => { const m = q as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const t of [m.material].flat()) t.dispose() } }) }
  const own = () => P.rig.arms === arms, let0 = () => { if (own()) P.rig.arms = P.rig.bars = null }
  const keys = (on: boolean) => { if (on === shown && !on) return; shown = on; bar(ctx, on ? [{ a: 'secondary', label: open ? learned.brolly > 3 ? 'Close' : 'Close the umbrella' : learned.brolly < 3 ? 'Umbrella: they turn away' : 'Umbrella' }, { a: 'rotate', label: learned.bell < 3 ? 'Ring: they follow' : 'Bell' }] : null); document.documentElement.classList.remove('carried') /* E and the jump go on as ever */; document.documentElement.classList.toggle('herding', on) }
  const css = document.createElement('style'); css.textContent = '.herding .hint{visibility:hidden}@media (pointer:coarse){.herding .pl-bar{bottom:calc(200px + env(safe-area-inset-bottom))}}'; document.head.append(css)
  return {
    get open() { return open && k > 0.6 },
    update(dt, about, seen) {
      const foot = ctx.space.id === 'world' && !P.carried && P.state !== 'jump' && P.state !== 'glide' && P.state !== 'swim', free = about && foot && !busy() && !ctx.ui.openPanel && !ctx.input.locked && (P.rig.arms === null || own())
      keys(about && (seen || open) && foot && !busy() && !P.carried)
      if (free && ctx.input.pressed('secondary')) { open = !open; if (open) learned.brolly++; ctx.audio.play('glide', { at: P.position, pitch: open ? 1.15 : 0.9, volume: 0.5 }) }
      if (free && ctx.input.pressed('rotate') && swing <= 0.35) { swing = 1.25; if (ctx.time - last > 4) learned.bell++; last = ctx.time; ring() }
      if (!about || !foot || busy()) open = false
      swing = Math.max(0, swing - dt); k += ((open ? 1 : 0) - k) * (1 - Math.exp(-dt * 10)); const up = k > 0.03
      if (up && !canopy) { canopy = gliderFor(P.look); for (const c of canopy.userData.charms as Charm[]) c.o.visible = false /* the leaves that tell of gusts would hang through the forehead */ } if (!up && canopy) { drop(canopy); canopy = null }
      if (swing > 0 && !bell) bell = bellMesh(); if (swing <= 0 && bell) { drop(bell); bell = null }
      const t = ctx.time, gone = 1.25 - swing, s = swing > 0 ? Math.sin(gone / 0.31 * Math.PI) * Math.max(0, 1 - gone / 1.1) : 0 /* three swings, on the beats of the sound */; HL.set(0.2 + 0.035 * s, 0.6, 0.27)
      if (canopy) { if (canopy.parent !== body()) body().add(canopy); canopy.position.copy(HR); canopy.rotation.set(1.12 + 0.03 * Math.sin(t * 2.1), 0, 0.03 * Math.sin(t * 1.7), 'YXZ'); canopy.scale.set(Math.max(0.12, k), 0.75 + 0.25 * k, Math.max(0.12, k)) }
      if (bell) { if (bell.parent !== body()) body().add(bell); bell.position.copy(HL); bell.position.y -= 0.05; bell.position.z += 0.02; bell.scale.setScalar(1.6); bell.rotation.set(-0.35, 0, 0.85 + 0.6 * s); (bell.userData.clapper as THREE.Object3D).position.x = -0.02 * s }
      const l = swing > 0 ? HL : null, r = open ? HR : null; if (l || r) { if (P.rig.arms === null || own()) { arms[0] = l; arms[1] = r; bars[0] = l && bell ? BL.set(0, 1, 0).applyQuaternion(bell.quaternion) : null; bars[1] = r && canopy ? BR.set(0, 1, 0).applyQuaternion(canopy.quaternion) : null; P.rig.arms = arms; P.rig.bars = bars } } else let0()
    },
    dispose() { let0(); keys(false); drop(canopy); drop(bell); canopy = bell = null; css.remove() },
  }
}
