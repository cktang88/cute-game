/** Rods that stand in the world. Places add theirs while they are built; src/fish puts the rod there and makes it work. */
import type * as THREE from 'three'
export interface RodSpot { id: string; /** for the prompt list and developer mode */ at: string; /** top of the seat; without one you stand at the butt */ seat?: THREE.Vector3; /** where you stand to take it up, when that is not beside the seat */ from?: THREE.Vector3; /** end of the handle on the ground, and the point it leans over */ butt: THREE.Vector3; over: THREE.Vector3; /** where the float lies, at the height of the water */ float: THREE.Vector3; /** stands well above the water */ high?: boolean; /** wants a forked stick to lean on; otherwise the place has its own */ rest?: boolean }
export const rodSpots: RodSpot[] = []
