/** Numbers in half the room. A Float16Array reads and writes like any other array, so nobody who looks into it needs to know; the card takes it as it is. Older browsers keep the full size. */
type Floats = Float32Array<ArrayBuffer>
/** Float16Array, where the browser has it. */
export const Half = ((globalThis as { Float16Array?: unknown }).Float16Array ?? Float32Array) as Float32ArrayConstructor
/** The same numbers at half the size, or the array itself if one of them would be off by more than a thousandth. For directions, colours and surface values; not for places, nor for uv, which need every digit. */
export function half(a: Floats): Floats {
  if (!(a instanceof Float32Array) || Half === Float32Array) return a
  const h = new Half(a); for (let i = 0; i < a.length; i++) { const v = a[i]; if ((v > 2 || v < -2) && Math.abs(h[i] - v) > 1e-3) return a } return h
}
/** The attributes this may be done to. */
export const HALVES = new Set(['normal', 'color', 'color2', 'aMat', 'aStone', 'aSurf', 'surf', 'aChalk', 'aWood'])
