import { Box3, Vector3, type BufferGeometry, type Frustum, type Matrix4, type Vector4 } from 'three'

/** The terrain LODs use 1, 2 and 4 metre squares. On a line shared by all
 * three grids every possible surface is at least as high as the lowest vertex
 * of the 4 m span. Check the entire fan of sightlines to a tile, never just
 * the centre ray. A gap in a ridge must keep the reflection alive. */
export class ValleyRidges {
  private alongX: Float32Array
  private alongZ: Float32Array
  private n: number
  private half: number
  private heights: Readonly<Float32Array>
  constructor(heights: Readonly<Float32Array>) {
    this.heights = heights
    const side = Math.sqrt(heights.length), n = this.n = (side - 1) / 4
    this.half = (side - 1) / 2
    this.alongX = new Float32Array((n + 1) * n)
    this.alongZ = new Float32Array((n + 1) * n)
    for (let a = 0; a <= n; a++) for (let b = 0; b < n; b++) {
      let x = Infinity, z = Infinity
      for (let k = 0; k <= 4; k++) {
        x = Math.min(x, heights[(b * 4 + k) * side + a * 4])
        z = Math.min(z, heights[a * 4 * side + b * 4 + k])
      }
      this.alongX[a * n + b] = x
      this.alongZ[a * n + b] = z
    }
  }
  // A camera tucked into the ground or beyond the valley gets the full view.
  above(eye: Vector3) {
    const side = 2 * this.half + 1
    if (Math.max(Math.abs(eye.x), Math.abs(eye.z)) >= this.half - 5) return false
    const i = Math.floor(eye.x + this.half), j = Math.floor(eye.z + this.half)
    for (let z = j - 4; z <= j + 5; z++) for (let x = i - 4; x <= i + 5; x++)
      if (this.heights[z * side + x] > eye.y - .5) return false
    return true
  }
  hides(eye: Vector3, box: Box3) {
    const lo = box.min, hi = box.max
    if (eye.y <= hi.y) return false
    const acrossX = Math.abs(lo.x + hi.x - 2 * eye.x) > Math.abs(lo.z + hi.z - 2 * eye.z)
    const a = acrossX ? eye.x : eye.z, b = acrossX ? eye.z : eye.x
    const da = (acrossX ? lo.x : lo.z) - a, db = (acrossX ? hi.x : hi.z) - a
    if (da * db <= 0) return false
    const u = (acrossX ? lo.z : lo.x) - b, v = (acrossX ? hi.z : hi.x) - b
    const dir = da > 0 ? 1 : -1, near = Math.min(Math.abs(da), Math.abs(db)), far = Math.max(Math.abs(da), Math.abs(db))
    const rows = acrossX ? this.alongX : this.alongZ, n = this.n, h = this.half
    const start = Math.floor((dir * a + near - .25) / 4) * 4
    for (let line = Math.min(start, h - 4); line > dir * a + 1; line -= 4) {
      const d = line - dir * a, t0 = d / far, t1 = d / near
      // Bound every ray where it crosses this grid line, including both edges.
      const y = eye.y + (hi.y - eye.y) * t0 + .15
      const i = Math.floor((b + u * (u < 0 ? t1 : t0) + h - .01) / 4)
      const j = Math.floor((b + v * (v > 0 ? t1 : t0) + h + .01) / 4)
      if (i < 0 || j >= n) continue
      const offset = (dir * line + h) / 4 * n
      let k = i
      while (k <= j && rows[offset + k] > y) k++
      if (k > j) return true
    }
    return false
  }
}

/** Only the valley lake and lower river use the planar mirror. Group the
 * actual triangles into boxes once. The full lake bounds can fill the
 * frustum from the middle of the village, even with a hill in the way. */
export class WaterView {
  private tiles: Box3[]
  private seen: Box3[] = []
  private ridges: ValleyRidges
  constructor(geometry: BufferGeometry, heights: Readonly<Float32Array>) {
    this.ridges = new ValleyRidges(heights)
    const pos = geometry.getAttribute('position'), index = geometry.index, groups = new Map<number, Box3>(), p = new Vector3()
    for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
      p.fromBufferAttribute(pos, index ? index.getX(i) : i)
      const key = Math.floor(p.x / 12) * 1024 + Math.floor(p.z / 12)
      let box = groups.get(key)
      if (!box) groups.set(key, box = new Box3())
      box.expandByPoint(p)
      for (let j = 1; j < 3; j++) box.expandByPoint(p.fromBufferAttribute(pos, index ? index.getX(i + j) : i + j))
    }
    this.tiles = [...groups.values()]
  }
  visible(view: Frustum, eye: Vector3) {
    this.seen.length = 0
    const check = this.ridges.above(eye)
    for (const box of this.tiles) if (view.intersectsBox(box) && (!check || !this.ridges.hides(eye, box))) this.seen.push(box)
    return this.seen.length > 0
  }
  /** The water shader can displace a mirror lookup by at most (.05, .16)
   * in UV space. Include that and two texels for filtering and roundoff. */
  scissor(project: Matrix4, w: number, h: number, rect: Vector4) {
    const m = project.elements
    let left = 1, bottom = 1, right = 0, top = 0
    for (const { min, max } of this.seen) {
      for (let i = 0; i < 4; i++) {
        const x = i & 1 ? max.x : min.x, z = i & 2 ? max.z : min.z, y = min.y
        const d = m[3] * x + m[7] * y + m[11] * z + m[15]
        if (d < .01) return rect.set(0, 0, w, h)
        const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) / d
        const v = (m[1] * x + m[5] * y + m[9] * z + m[13]) / d
        left = Math.min(left, u); right = Math.max(right, u)
        bottom = Math.min(bottom, v); top = Math.max(top, v)
      }
    }
    const x = Math.max(0, Math.floor((left - .05) * w) - 2), y = Math.max(0, Math.floor((bottom - .16) * h) - 2)
    return rect.set(x, y, Math.min(w, Math.ceil((right + .05) * w) + 2) - x, Math.min(h, Math.ceil((top + .16) * h) + 2) - y)
  }
}
