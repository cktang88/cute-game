import * as THREE from 'three'
import { COUNT, S, paintLayers as paint } from './paint.ts'
export { L } from './paint.ts'
/** Painting starts as soon as this module loads, off the main thread; without workers it happens on demand. */
const start = (): Promise<Uint8Array<ArrayBuffer> | null> => typeof Worker === 'undefined' ? Promise.resolve(null) : new Promise(done => {
  try { const w = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }), end = (d: Uint8Array<ArrayBuffer> | null) => { done(d); w.terminate() }
    w.onmessage = e => end(e.data); w.onerror = () => end(null); setTimeout(() => end(null), 8000) } catch { done(null) } })
function wrap(d: Uint8Array<ArrayBuffer>) {
  const t = new THREE.DataArrayTexture(d, S, S, COUNT)
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true
  return t
}
let painted: ReturnType<typeof start> | null = start()
/** 50 MB: kept only until the card has it, and painted once more should the card lose it. */
export async function layerTexture() {
  const t = wrap(await painted ?? paint()), lean = () => { t.onUpdate = () => { t.onUpdate = null; t.image.data = null } }; painted = null; lean()
  globalThis.addEventListener?.('webglcontextrestored', () => { void start().then(d => { t.image.data = d ?? paint(); lean(); t.needsUpdate = true }) }, true)
  return t
}
/** Paints on the spot, for callers that cannot wait. */
export const paintLayers = () => wrap(paint())
