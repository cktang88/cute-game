/** Keeps the undergrowth out of the view to the Stone Face, but only where it would stand in it: near the road, and on the hill the face rests on. Between the two the line runs high and ferns may stand. */
import { wideMask } from '../flora/api.ts'
import { WIDE_HALF, WIDE_SIZE } from '../lands.ts'
import { RIDE, rideAt } from './districts.ts'
import { wideHeight } from './ground.ts'
export function openRide() {
  const L = Math.hypot(RIDE.tx - RIDE.x, RIDE.tz - RIDE.z), y0 = wideHeight(RIDE.x, RIDE.z) + 2
  for (let z = -275; z < -30; z++) for (let x = -430; x < -280; x++) {
    if (rideAt(x + 0.5, z + 0.5) < 0.5) continue
    const s = Math.hypot(x - RIDE.x, z - RIDE.z), line = y0 + (66 - y0) * s / L; if (line - wideHeight(x + 0.5, z + 0.5) > 11) continue
    // 199: under what bushes ask for (200), above what the grass asks for
    const k = (z + WIDE_HALF) * WIDE_SIZE + x + WIDE_HALF; if (wideMask[k] > 199) wideMask[k] = 199
  }
}
