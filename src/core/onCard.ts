/**
 * NUMBERS THAT LIVE ON THE CARD ONLY. Once a shape that stands still has been sent to the card, the page's own copy of its arrays is let go. Nobody has to
 * know: whoever reads `attribute.array` all the same (a ray, a copy, a merge, three itself when it has to send it again) gets it fetched back from the card
 * at that moment, and then it stays. That takes a moment's wait for the card, so it is for shapes nobody reads in every frame. A lost card starts the page anew (lost.ts).
 */
import * as THREE from 'three'

type Numbers = Float32Array<ArrayBuffer>
interface Held { buf: WebGLBuffer; /** attributes that would fetch from it */ users: number; /** three is done with it */ over: boolean }
interface From { held: Held; /** bytes */ at: number; /** as it lies there, `step` numbers for every `size` of ours */ Type: Float32ArrayConstructor; step: number; size: number; count: number; /** as it was here */ Was: Float32ArrayConstructor }
export const onCard = { /** bytes let go, fetched back, and how often */ gone: 0, back: 0, times: 0, /** for tools: who asked */ who: null as null | ((a: object, bytes: number) => void), /** for tools: what was there, to compare */ trial: null as null | Map<THREE.BufferAttribute, ArrayLike<number>>, pictures: new Map<THREE.Texture, ArrayLike<number> | null>() }
let gl: WebGL2RenderingContext | null = null, main: THREE.WebGLRenderer | null = null, last: unknown = null
const holds = new WeakMap<WebGLBuffer, Held>(), away = new WeakSet<object>()
/** Before anything is drawn. A buffer somebody may still want to fetch from is kept when three throws it away; once nobody can, the browser clears it up with the attribute. */
export function setupOnCard(r: THREE.WebGLRenderer) {
  main = r; gl = r.getContext() as WebGL2RenderingContext; const g = gl, fill = g.bufferData.bind(g) as (...a: unknown[]) => void; g.bufferData = ((...a: unknown[]) => { last = a[1]; fill(...a) }) as typeof g.bufferData
  const old = g.deleteBuffer.bind(g); g.deleteBuffer = b => { const h = b && holds.get(b); if (h && h.users > 0) h.over = true; else old(b) }
}
/** Is its array on the card only? Ask this before looking at `.array` just to see what kind it is. */
export const isAway = (a: object) => away.has(a)
/** Call inside an upload callback, with the array that is being sent: the buffer it went to; null if it was a small second renderer that sent it (icons, the viewer, the cup), for that is another card. */
export const filling = (array: unknown, index = false) => { const mine = last === array; last = null; return mine ? gl!.getParameter(index ? gl!.ELEMENT_ARRAY_BUFFER_BINDING : gl!.ARRAY_BUFFER_BINDING) as WebGLBuffer | null : null }
const hold = (buf: WebGLBuffer) => { let h = holds.get(buf); if (!h) holds.set(buf, h = { buf, users: 0, over: false }); h.users++; return h }
function fetchBack(f: From): Numbers {
  const g = gl!, raw = new f.Type(f.count * f.step); g.bindBuffer(g.COPY_READ_BUFFER, f.held.buf); g.getBufferSubData(g.COPY_READ_BUFFER, f.at, raw); g.bindBuffer(g.COPY_READ_BUFFER, null)
  if (--f.held.users === 0 && f.held.over) g.deleteBuffer(f.held.buf)
  if (f.step === f.size) return f.Type === f.Was ? raw : new f.Was(raw)
  const out = new f.Was(f.count * f.size); for (let i = 0; i < f.count; i++) for (let k = 0; k < f.size; k++) out[i * f.size + k] = raw[i * f.step + k]; return out
}
const kept = () => {}
/** From now on `a` has its numbers on the card only, `count` items at `at` bytes of `buf`. */
export function letGo(a: THREE.BufferAttribute, buf: WebGLBuffer, at = 0, Type?: Float32ArrayConstructor, step = a.itemSize) {
  if (away.has(a) || !gl) return; const Was = a.array.constructor as Float32ArrayConstructor, n = a.array.byteLength, f: From = { held: hold(buf), at, Type: Type ?? Was, step, size: a.itemSize, count: a.count, Was }
  onCard.trial?.set(a, a.array.slice()); a.onUploadCallback = kept; away.add(a); onCard.gone += n
  const set = (v: THREE.TypedArray) => { away.delete(a); Object.defineProperty(a, 'array', { value: v, writable: true, enumerable: true, configurable: true }) }
  Object.defineProperty(a, 'array', { configurable: true, enumerable: true, get() { onCard.gone -= n; onCard.back += n; onCard.times++; onCard.who?.(a, n); const v = fetchBack(f); set(v); return v }, set(v: THREE.TypedArray) { onCard.gone -= n; if (--f.held.users === 0 && f.held.over) gl!.deleteBuffer(f.held.buf); set(v) } })
}
function sentIndex(this: THREE.BufferAttribute) { const b = filling(this.array, true); if (b) letGo(this, b) }
function sent(this: THREE.BufferAttribute) { const b = filling(this.array); if (b) letGo(this, b) }
/** Lets its array go as soon as it has been sent. Its geometry must not be on the card yet (dispose it first). */
export const goOnceSent = (a: THREE.BufferAttribute, index = false) => { a.onUploadCallback = index ? sentIndex : sent }
/**
 * For a texture made once from numbers and never changed: they go once the game's own card has them. The small second renderers (icons, the viewer, the cup) may
 * want the same texture later: then `image.data` is read off the card, as RGBA whatever it was, and put back in its own kind.
 */
export function pictureOnly<T extends THREE.DataTexture | THREE.DataArrayTexture>(t: T): T {
  t.onUpdate = () => {
    const tex = main && (main.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture, im = t.image as { data: Uint8Array | Uint16Array | null; width: number; height: number; depth?: number }, d = im.data; if (!tex || !d) return // sent by a small renderer, not by the game's own
    t.onUpdate = null; const Kind = d.constructor as Uint8ArrayConstructor, size = d.length, bytes = d.byteLength; onCard.gone += bytes; onCard.pictures.set(t, onCard.trial ? d.slice() : null)
    const set = (v: unknown) => Object.defineProperty(im, 'data', { value: v, writable: true, enumerable: true, configurable: true })
    Object.defineProperty(im, 'data', { configurable: true, enumerable: true, set, get() { onCard.gone -= bytes; onCard.back += bytes; onCard.times++; onCard.who?.(t, bytes); const v = readPicture(tex, im, Kind, size); set(v); return v } })
  }
  return t
}
function readPicture(tex: WebGLTexture, im: { width: number; height: number; depth?: number }, Kind: Uint8ArrayConstructor, size: number) {
  const g = gl!, was = g.getParameter(g.READ_FRAMEBUFFER_BINDING), f = g.createFramebuffer(), W = im.width, H = im.height, D = im.depth ?? 1, out = new Kind(size), ch = size / (W * H * D), small = out instanceof Uint8Array, part = small ? new Uint8Array(W * H * 4) : new Float32Array(W * H * 4), h = THREE.DataUtils.toHalfFloat
  g.bindFramebuffer(g.READ_FRAMEBUFFER, f)
  for (let l = 0; l < D; l++) {
    if ('depth' in im && im.depth !== undefined) g.framebufferTextureLayer(g.READ_FRAMEBUFFER, g.COLOR_ATTACHMENT0, tex, 0, l); else g.framebufferTexture2D(g.READ_FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0)
    g.readPixels(0, 0, W, H, g.RGBA, small ? g.UNSIGNED_BYTE : g.FLOAT, part)
    for (let i = 0, o = l * W * H * ch; i < W * H; i++) for (let k = 0; k < ch; k++, o++) out[o] = small ? part[i * 4 + k] : h(part[i * 4 + k])
  }
  g.bindFramebuffer(g.READ_FRAMEBUFFER, was); g.deleteFramebuffer(f); return out
}
