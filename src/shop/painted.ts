/** The shop's own textures. They start plain and fill in once the worker has painted them, which is normally before the first frame. */
import * as THREE from 'three'
import { LOOKS, paintLook, paintStudio, sizeOf, type Look, type LookName } from './looks.ts'
type Maps = { map: THREE.DataTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture }
const looks = new Map<LookName, Look>(), made = new Map<LookName, Maps>(), waiting: (() => void)[] = []
let studio: { a: Uint16Array<ArrayBuffer>; w: number; h: number } | null = null, env: THREE.DataTexture | null = null, over = false
const flat = (n: number, r: number, g: number, b: number) => { const a = new Uint8Array(n * n * 4).fill(255); for (let i = 0; i < a.length; i += 4) { a[i] = r; a[i + 1] = g; a[i + 2] = b } return a }
function fill(n: LookName) { const m = made.get(n), l = looks.get(n); if (!m || !l) return; for (const [t, d] of [[m.map, l.col], [m.normalMap, l.nor], [m.roughnessMap, l.rgh]] as const) { t.image.data!.set(d); t.needsUpdate = true } }
function fillEnv() { if (!env || !studio) return; env.dispose(); env.image = { data: studio.a, width: studio.w, height: studio.h }; env.needsUpdate = true; env.needsPMREMUpdate = true }
function finish() { if (over) return; over = true; for (const f of waiting) f(); waiting.length = 0 }
function byHand() { if (over) return; for (const n of LOOKS) if (!looks.has(n)) { looks.set(n, paintLook(n)); fill(n) } if (!studio) { studio = { a: paintStudio(512, 256), w: 512, h: 256 }; fillEnv() } finish() }
try {
  const w = new Worker(new URL('./looks.worker.ts', import.meta.url), { type: 'module' }), late = setTimeout(() => { w.terminate(); byHand() }, 12000)
  w.onmessage = ({ data: d }) => { if (d[0] === 'studio') { studio = { a: d[1], w: d[2], h: d[3] }; fillEnv(); clearTimeout(late); w.terminate(); finish() } else { looks.set(d[0], d[1]); fill(d[0]) } }
  w.onerror = () => { clearTimeout(late); w.terminate(); byHand() }
} catch { setTimeout(byHand, 0) }
/** Runs f once every picture is in; at once if they already are. For clones, which do not hear about their original. */
export const whenPainted = (f: () => void) => { if (over) f(); else waiting.push(f) }
export function painted(n: LookName): Maps {
  const old = made.get(n); if (old) return old
  const s = sizeOf(n), t = (d: Uint8Array<ArrayBuffer>, srgb = false) => { const x = new THREE.DataTexture(d, s, s); x.flipY = true; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; return x }
  const m = { map: t(flat(s, 214, 200, 184), true), normalMap: t(flat(s, 128, 128, 255)), roughnessMap: t(flat(s, 255, 210, 255)) }; made.set(n, m); fill(n); return m
}
/** What metal, pearl and stones reflect. Equirect, so every renderer can use it. */
export function studioEnv() {
  if (env) return env
  const s = studio ?? { a: paintStudio(128, 64), w: 128, h: 64 }
  env = new THREE.DataTexture(s.a, s.w, s.h, THREE.RGBAFormat, THREE.HalfFloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.wrapS = THREE.RepeatWrapping; env.magFilter = THREE.LinearFilter; env.minFilter = THREE.LinearMipmapLinearFilter; env.generateMipmaps = true; env.needsUpdate = true; return env
}
