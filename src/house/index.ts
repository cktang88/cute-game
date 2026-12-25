import type { System } from '../core/types.ts'
// STUB: replaced by the house stream.
/** Interior floor height, or -Infinity outside the walls. */
export const houseGround = (x: number, z: number) => Math.abs(x) < 6 && Math.abs(z) < 5 ? 0 : -Infinity
export const houseSystems: System[] = []
