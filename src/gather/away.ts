/** The garden and what stands round it is many small things. From far off, with hills between, none of it can be seen: then none of it is drawn. */
import * as THREE from 'three'
import type { System } from '../core/types.ts'
import { behindHill } from '../world/wide/hills.ts'

const NAMES = ['gather:garden', 'gather:show', 'gather:glasshouse', 'gather:compost'], FAR = 300, GONE = 480 /* there a glasshouse is four dots high */, all: THREE.Object3D[] = []
let turn = 0
export const awaySystem: System = {
  name: 'gather-away',
  update(c) {
    if (c.space.id !== 'world') return; if (!all.length) for (const n of NAMES) { const o = c.spaces.world.scene.getObjectByName(n); if (o) all.push(o) }
    // near at once, whatever takes the camera there; far one at a time, now and then
    const e = c.cam.camera.position, d = Math.hypot(e.x + 24, e.z - 67); if (d < FAR) { for (const o of all) o.visible = true; return }
    if (all.length && ++turn % 6 === 0) { const o = all[turn / 6 % all.length]; o.visible = d < GONE && !behindHill(e, o) }
  },
}
