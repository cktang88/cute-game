import type { CritterLook, CritterRig, System } from '../core/types.ts'
import { creatureSystem } from './creatures/index.ts'
import { critterDev } from './dev.ts'
import { growBodies } from './grow.ts'
import { mirrorSystem } from './mirror.ts'
import { leavesPrints } from './tread.ts'
import { playerSystem } from './player.ts'
import { rescueSystem } from './rescue.ts'
import { createRig } from './rig.ts'

growBodies()

export { createInput } from './input.ts'
export { createCamera } from './camera.ts'
export { createPlayer, DEFAULT_LOOK } from './player.ts'
export { openMirror } from './mirror.ts'
export { adorn, jewelsOf } from './rig.ts'
export { WARDROBE } from './wear.ts'
export { KEEPER_LOOKS, KEEPERS, SPECIES, speciesDef } from './species.ts'
export const makeCritter = (look: CritterLook): CritterRig => { const r = createRig(look); leavesPrints(r, look.size); return r }
export const critterSystems: System[] = [playerSystem, rescueSystem, mirrorSystem, critterDev, creatureSystem]
export { createCrabs, createMossback, type Crabs, type LightKind, type Mossback, type SmallLight } from './creatures/index.ts'
