/** The nearest mirror gets a real picture of its room, taken now and then rather than every frame. */
import * as THREE from 'three'
import { HU } from './mats.ts'
import { MIR } from './items/things.ts'
import { LIVE } from './home.ts'
import { roomAt } from './plan.ts'
import type { Ctx } from '../core/types.ts'
const cam = new THREE.PerspectiveCamera(94, 1, 0.06, 40), p = new THREE.Vector3(), n = new THREE.Vector3(), best = new THREE.Vector3(), bn = new THREE.Vector3(), eye = new THREE.Vector3(), shot = new THREE.Vector3(1e9, 0, 0)
let rt: THREE.WebGLRenderTarget | null = null, wait = 0, hour = -9; export const taking = { on: false }
/** True when a picture was taken. */
export function mirrors(ctx: Ctx, dt: number): boolean {
  wait -= dt; if (wait > 0 || ctx.quality === 'low') return false; wait = 0.5; eye.copy(ctx.cam.camera.position); let d = 9
  LIVE.traverse(o => { if (o.name !== 'mirror') return; o.getWorldPosition(p); const q = p.distanceTo(eye); if (q > d) return; n.set(0, 0, 1).transformDirection(o.matrixWorld); if ((eye.x - p.x) * n.x + (eye.y - p.y) * n.y + (eye.z - p.z) * n.z < 0) return; d = q; best.copy(p); bn.copy(n) })
  if (d >= 9 || shot.distanceToSquared(best) < 0.01 && Math.abs(ctx.clock.hour - hour) < 0.12) return false
  shot.copy(best); hour = ctx.clock.hour;
  rt ??= new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }); cam.position.copy(best).addScaledVector(bn, 0.08); cam.lookAt(p.copy(cam.position).add(bn)); cam.updateMatrixWorld()
  MIR.uMirK.value = 0; MIR.tMir.value = null; const R = ctx.renderer; taken(ctx, () => { R.setRenderTarget(rt); R.clear(); R.render(ctx.space.scene, cam) })
  MIR.tMir.value = rt.texture; MIR.uMirM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); MIR.uMirK.value = 1; return true
}

/** What shiny things see: a small picture of the room round you, one face a frame, swapped in when all six are done. */
export const probes = () => cc
let cc: THREE.CubeCamera[] = [], face = -1, live = 0, at = '', when = -9; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3()
/** The room has changed a good deal: look again. */
export const reprobe = () => { at = ''; face = -1 }
export function probe(ctx: Ctx): boolean {
  if (ctx.quality === 'low') return false; const e = ctx.player.position, r = roomAt(e.x, e.z), R = ctx.renderer
  if (face < 0) { if (!r || r.ceil === 'open' || r.id === at && Math.abs(ctx.clock.hour - when) < 0.3) return false; at = r.id; when = ctx.clock.hour; face = 0; A.set(r.x0, 0, r.z0); B.set(r.x1, r.h, r.z1); C.set((r.x0 + r.x1) / 2 + (r.round ? 0.5 : 0), r.round ? 2.1 : 1.5, (r.z0 + r.z1) / 2 - (r.round ? 1 : 0)) }
  if (!cc.length) cc = [0, 1].map(() => { const t = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.2, 40, t); c.coordinateSystem = R.coordinateSystem; c.updateCoordinateSystem(); return c })
  const c = cc[1 - live], t = c.renderTarget, v = c.children[face] as THREE.PerspectiveCamera; c.position.copy(C); c.updateMatrixWorld(true)
  t.texture.generateMipmaps = face === 5; taken(ctx, () => { R.setRenderTarget(t as THREE.WebGLCubeRenderTarget, face); R.clear(); R.render(ctx.space.scene, v) }); if (++face > 5) { face = -1; live = 1 - live; HU.tRoom.value = t.texture; HU.uRoomA.value.copy(A); HU.uRoomB.value.copy(B); HU.uRoomC.value.copy(C); HU.uRoomK.value = 1 }
  return true
}
/** Run a private render: no hero, no cut walls, no new shadows, and everything put back afterwards. */
export function taken(ctx: Ctx, f: () => void) {
  const R = ctx.renderer, k = R.shadowMap.autoUpdate, was = R.getRenderTarget(), me = ctx.player.object.visible, cut = HU.uCut.value.map(v => v.w), ceil = HU.uCeil.value, back = HU.uBackK.value
  taking.on = true; R.shadowMap.autoUpdate = false; ctx.player.object.visible = false; HU.uCeil.value = 0; HU.uBackK.value = 0; for (const v of HU.uCut.value) v.w = 0
  try { f() } finally { R.setRenderTarget(was); taking.on = false; R.shadowMap.autoUpdate = k; ctx.player.object.visible = me; HU.uCeil.value = ceil; HU.uBackK.value = back; HU.uCut.value.forEach((v, i) => { v.w = cut[i] }) }
}
