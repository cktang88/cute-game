/**
 * The lamps along the lanes (docs/refs/valley-mends.md, `lamps`): which one stands on which lane, and which of them burn.
 * All are dark until somebody walks a lane with a jar of fireflies; when three lanes are done the rest of the valley follows. Built in places/lights.ts, walked in places/lampwork.ts.
 */
import * as THREE from 'three'
import type { Lamp } from './kit.ts'

export type LaneId = 'village' | 'pier' | 'mill'
export interface Post { /** its number in the shader, from 1 */ k: number; x: number; y: number; z: number; lane: LaneId | null; lamp: Lamp }
export const posts: Post[] = []
/** One number per post for the glass, four to a vector; read in material.ts. */
export const LIT = 44, uLit = { value: Array.from({ length: LIT }, () => new THREE.Vector4()) }
/** The lanes of the work by the number of their path in world/layout.ts. */
export const LANE_OF: Record<number, LaneId> = { 0: 'village', 1: 'pier', 8: 'mill' }
export const lanes: Record<LaneId, { name: string; from: readonly [number, number]; to: readonly [number, number]; lit: boolean; done: number; of: number }> = {
  village: { name: 'The village lane', from: [-8, 74], to: [92, 104], lit: false, done: 0, of: 0 },
  pier: { name: 'The pier lane', from: [-8, 74], to: [44, -22], lit: false, done: 0, of: 0 },
  mill: { name: 'The mill lane', from: [92, 104], to: [104, 174], lit: false, done: 0, of: 0 },
}
export const laneOn = (id: LaneId) => lanes[id].lit
const heard = new Set<() => void>()
/** Told when any lamp goes on or off (the halos keep their sizes in a buffer). */
export const onLamps = (f: () => void) => { heard.add(f) }
export const lampsChanged = () => heard.forEach(f => f())
export function setPost(q: Post, v: number) { q.lamp.on = v; uLit.value[q.k >> 2].setComponent(q.k & 3, v); lampsChanged() }
