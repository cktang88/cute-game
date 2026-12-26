/** A map may show the whole fog grid or just the valley at its centre.
 * Compare against the last painted cells so a loaded save can also hide
 * ground. Include a margin for the ink spreading beyond a changed cell. */
export interface Patch { x: number; y: number; w: number; h: number }
export class FogChanges {
  private previous: Uint8Array
  private side: number
  constructor(side: number) {
    this.side = side
    this.previous = new Uint8Array(side * side)
  }
  read(fog: Uint8Array, stride: number, padding: number): Patch | null {
    const n = this.side, offset = (stride - n) / 2, old = this.previous
    let x0 = n, y0 = n, x1 = 0, y1 = 0
    for (let y = 0; y < n; y++) {
      const row = (offset + y) * stride + offset
      for (let x = 0; x < n; x++) {
        const value = fog[row + x], k = y * n + x
        if (old[k] === value) continue
        old[k] = value
        x0 = Math.min(x0, x); y0 = Math.min(y0, y)
        x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1)
      }
    }
    if (x0 === n) return null
    const x = Math.max(0, x0 - padding), y = Math.max(0, y0 - padding)
    return { x, y, w: Math.min(n, x1 + padding) - x, h: Math.min(n, y1 + padding) - y }
  }
}
