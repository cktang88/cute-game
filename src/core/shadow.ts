/** three gives every shadow map a colour picture as large as its depth, four bytes a point, and with these shadows (PCF, not VSM) nobody ever looks at it: only the depth is read. One byte a point will do. Import once, before any light is made. */
import * as THREE from 'three'
const maps = new WeakMap<object, THREE.WebGLRenderTarget | null>()
Object.defineProperty(THREE.LightShadow.prototype, 'map', { configurable: true, get() { return maps.get(this) ?? null }, set(m: THREE.WebGLRenderTarget | null) {
  if (m && m.texture.format === THREE.RGBAFormat && m.texture.type === THREE.UnsignedByteType) m.texture.format = THREE.RedFormat; maps.set(this, m) } })
