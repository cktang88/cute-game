/** Where a finished land meets one that is not: a trestle across the road, a heap of what the mending needs, and a notice that says so honestly. canGo() keeps the same line. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { canGo } from '../layout.ts'
import { type LandId, landAt, OPEN, SNOW_OPEN } from '../lands.ts'
import { rng } from '../maths.ts'
import { addTimber, part, timber, type V3 } from './drift.ts'
import { wideHeight } from './ground.ts'
import { crossAt, ROADS, roadCurves } from './plan.ts'

/** Placeholders until shop has written them. */
const SAYS: Partial<Record<LandId, string>> = {
  saltings: 'Closed while the path is mended. The sea has been asked to wait.',
  drowned: 'Closed for mending. The path beyond is under water. This is normal, but not all of it is meant to be.',
  elderwood: 'Closed for mending. A tree has fallen across the way. Another tree. The first one is being discussed.',
  whitecap: 'Closed for mending. The snow is as deep as the last person who measured it.',
  heath: 'Closed for mending. The wind took the bridge, then the notice about the bridge. This is the second notice.',
  amber: 'Closed for mending. Mind the edge, which is not where it was.',
}
/** Round Snow Cross the snow itself is the reason. */
const DRIFT = ['Beyond this the drifts are deeper than the poles are long. Longer poles have been asked for.', 'Not trodden yet. Whoever goes first is asked to come back and say so.', 'The next house is an hour on, and it is not at home. Soup is the other way.']
const w = landAt(0, 0), shut = (x: number, z: number) => { landAt(x, z, w); let id: LandId = 'valley', m = 0; for (const k of Object.keys(w) as LandId[]) if (!OPEN.has(k) && w[k] > m) { m = w[k]; id = k } return id }
export function createBars(ctx: Ctx) {
  const W = ctx.spaces.world, p = part(), R = rng(90210); let any = false
  roadCurves.forEach((c, r) => { for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i], A = canGo(ax, az); if (A === canGo(bx, bz)) continue
    const l = Math.hypot(bx - ax, bz - az) || 1, s = A ? 1 : -1, dx = (bx - ax) / l * s, dz = (bz - az) / l * s, x = (A ? ax : bx) - dx * 1.4, z = (A ? az : bz) - dz * 1.4, g = (u: number, v: number): [number, number] => [x + dx * v - dz * u, z + dz * v + dx * u], id = shut(x + dx * 8, z + dz * 8); if (Math.hypot(x, z) < 200) continue; any = true
    const at = (u: number, y: number, v: number): V3 => { const [X, Z] = g(u, v); return [X, wideHeight(X, Z) + y, Z] }
    // two trestles and two poles, the lower one lashed on in a hurry
    for (const u of [-1.7, 1.7]) for (const v of [-0.36, 0.36]) timber(p, at(u, -0.15, v), at(u * 0.97, 1.05, -v * 0.12), 0.06, 0.05, { sides: 8, segs: 4, rough: 0.14, seed: R() })
    timber(p, at(-2.5, 0.98, 0), at(2.45, 1.02, 0.04), 0.085, 0.07, { sides: 10, segs: 8, rough: 0.12, seed: R(), bend: -0.05 }); timber(p, at(-2.1, 0.42, -0.2), at(2.2, 0.62, -0.18), 0.055, 0.045, { sides: 8, segs: 6, rough: 0.16, seed: R() })
    // boards waiting to be used, stacked beside the road
    for (let k = 0; k < 7; k++) timber(p, at(2.7 + (k % 3) * 0.24, 0.06 + Math.floor(k / 3) * 0.09, 0.5 + R() * 0.12), at(2.9 + (k % 3) * 0.24 + (R() - 0.5) * 0.2, 0.06 + Math.floor(k / 3) * 0.09, 2.7 + R() * 0.3), 0.11, 0.11, { sides: 8, segs: 3, flat: 0.32, rough: 0.12, seed: R(), square: true })
    // the notice
    timber(p, at(-2.7, -0.3, -0.5), at(-2.66, 1.42, -0.5), 0.06, 0.05, { sides: 8, segs: 4, rough: 0.14, seed: R(), square: true }); for (const y of [0.92, 1.1, 1.28]) timber(p, at(-3.14, y, -0.58), at(-2.2, y + 0.02 * (R() - 0.5), -0.58), 0.09, 0.09, { sides: 8, segs: 3, flat: 0.22, rough: 0.06, seed: R(), square: true })
    for (let u = -2.4; u <= 2.5; u += 0.8) { const [X, Z] = g(u, 0), h = wideHeight(X, Z); W.colliders.add({ kind: 'circle', x: X, z: Z, r: 0.42, y0: h - 1, y1: h + 1.1, noClimb: true }) }
    const [sx, sz] = g(-2.68, -0.9); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(sx, wideHeight(sx, sz) + 1, sz), radius: 1.9, prompt: () => 'Read the notice', interact: () => ctx.ui.toast(SNOW_OPEN && Math.abs(crossAt(x, z)) < 12 && z < -300 ? DRIFT[r % DRIFT.length] : SAYS[id] ?? 'Closed for mending.', { title: ROADS[r].pass ? 'Road closed' : 'No way through yet', kind: 'info' }) }) } })
  if (any) addTimber(ctx, p, 'bars')
}
