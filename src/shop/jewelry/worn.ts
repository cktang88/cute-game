/** The real piece on a real animal. So far the circlet: fitted to the brow of whoever has it on, in place of a hat. */
import * as THREE from 'three'
import type { CritterLook, CritterRig } from '../../core/types.ts'
import { getBody } from '../../critters/body.ts'
import { buildPiece } from './model.ts'
import { decode } from './spec.ts'

const R = 0.47, fits = new Map<string, { x: number; f: number; b: number; y: number }>()
/** Measured on the head itself, so that it follows any change to it: half width, how far the brow and the back stand out, and the height. */
function fit(species: string) {
  let k = fits.get(species); if (k) return k
  const b = getBody(species as Parameters<typeof getBody>[0]), d = b.def, y = d.top - 0.075, z = d.hc[2], ray = (x: number, y0: number, z0: number, dx: number, dz: number) => b.field.ray([x, y0, z0], [dx, 0, dz])?.p
  const front = ray(0, y, z + 0.6, 0, -1), back = ray(0, y, z - 0.6, 0, 1), side = ray(0.6, y - 0.005, z + 0.07, -1, 0)
  k = { x: side?.[0] ?? 0.24, f: front?.[2] ?? 0.2, b: back?.[2] ?? -0.18, y }; fits.set(species, k); return k
}
/** What the critter code should be asked to draw, once the real piece takes care of itself. */
export function lookWith(look: CritterLook, id?: string): CritterLook { return id && decode(id)?.form === 'circlet' ? { ...look, hat: undefined, necklace: undefined } : { ...look, necklace: id ?? look.necklace } }
/** Call after makeCritter and after every setLook: the bones are new each time. */
export function hang(rig: CritterRig, look: CritterLook, id?: string) {
  rig.root.getObjectByName('shop:worn')?.removeFromParent(); const p = id ? decode(id) : null; if (!p || p.form !== 'circlet') return
  const head = rig.root.getObjectByName('head'), rest = getBody(look.species as Parameters<typeof getBody>[0]).def.rest.head; if (!head) return
  const k = fit(look.species), pad = 0.026 + look.fluff * 0.024, o = buildPiece(p), g = new THREE.Group(), sx = (k.x + pad) / R, sz = ((k.f - k.b) / 2 + pad) / R, sy = (sx + sz) / 2 * 0.95
  g.name = 'shop:worn'; g.add(o); g.scale.set(sx, sy, sz); g.position.set(0, k.y - rest[1] - 0.16 * sy, (k.f + k.b) / 2 - rest[2]); g.rotation.x = 0.1; g.traverse(m => { m.castShadow = false }); head.add(g)
}
