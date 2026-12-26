import { Frustum, Matrix4, Vector3, type Camera } from 'three'

/** Visible surfaces that may sample a directional shadow. A tree behind the viewer
 * can cast onto the path ahead, so testing its bounds against the view is not enough.
 * Follow the whole bounding sphere away from the light. Only discard it if no point
 * along that ray could intersect all six planes of this slice of the view. */
export class Receivers {
  private frustum = new Frustum()
  private clip = new Matrix4()
  private eye = new Vector3()
  private speed = new Float64Array(6)

  set(view: Camera, toSun: Vector3, from: number, to: number) {
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse))
    const planes = this.frustum.planes, eye = this.eye.setFromMatrixPosition(view.matrixWorld)
    // Split distances are measured down the view axis, including the overlap of the cascades.
    // Use that axis even for the reflection camera, whose near plane is the lake.
    const back = planes[4].normal.setFromMatrixColumn(view.matrixWorld, 2).normalize()
    planes[4].constant = to - back.dot(eye)
    planes[5].normal.copy(back).negate()
    planes[5].constant = back.dot(eye) - from
    for (let i = 0; i < 6; i++) this.speed[i] = -planes[i].normal.dot(toSun)
  }

  sees(x: number, y: number, z: number, radius: number) {
    const planes = this.frustum.planes
    let enter = 0, leave = Infinity
    for (let i = 0; i < 6; i++) {
      const p = planes[i], n = p.normal, d = n.x * x + n.y * y + n.z * z + p.constant + radius, v = this.speed[i]
      if (d < 0) {
        if (v <= 0) return false
        enter = Math.max(enter, -d / v)
      } else if (v < 0) leave = Math.min(leave, -d / v)
      if (leave < enter) return false
    }
    return true
  }
}

// The planar reflection also samples the sun atlas. It has no camera on low quality.
export const reflectedView: { camera: Camera | null } = { camera: null }
