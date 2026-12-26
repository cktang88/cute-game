import { Matrix4, type Camera } from 'three'

/** Check the existing lake draw against opaque depth. No extra draw or
 * synchronous result fetch. Reuse the last complete mirror only while the
 * same view is occluded, and keep drawing the water itself to test again. */
export class MirrorQuery {
  private gl: WebGL2RenderingContext
  private world = new Matrix4()
  private projection = new Matrix4()
  private jump = -1
  private pending: WebGLQuery | null = null
  private active = false
  private hidden = false
  private wait = 0
  private held = 0
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    gl.canvas.addEventListener('webglcontextlost', () => {
      this.pending = null; this.active = false; this.invalidate()
    })
  }
  invalidate() {
    this.jump = -1; this.hidden = false; this.held = 0
    if (this.pending) this.gl.deleteQuery(this.pending)
    this.pending = null
  }
  private same(view: Camera) {
    if (!this.projection.equals(view.projectionMatrix)) return false
    // Allow subpixel camera settling. Compare against the original view,
    // never the preceding frame, so small movements cannot accumulate.
    const a = this.world.elements, b = view.matrixWorld.elements
    for (let i = 0; i < 15; i++) if (Math.abs(a[i] - b[i]) > (i < 12 ? .00001 : .001)) return false
    return true
  }
  reuse(view: Camera, jump: number) {
    if (this.jump !== jump || !this.same(view)) {
      this.invalidate()
      this.jump = jump; this.world.copy(view.matrixWorld); this.projection.copy(view.projectionMatrix)
      this.wait = 1
      return false
    }
    const gl = this.gl, query = this.pending
    if (query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      const result = gl.getQueryParameter(query, gl.QUERY_RESULT)
      this.hidden = result === 0 || result === false
      gl.deleteQuery(query); this.pending = null
      this.wait = this.hidden ? 0 : 30
    }
    if (this.wait > 0) this.wait--
    // An actor could uncover water before a query returns. Bound the age
    // of the retained texture even when every sample has failed so far.
    if (this.hidden && ++this.held < 16) return true
    this.held = 0
    return false
  }
  begin() {
    if (this.wait || this.pending) return
    const gl = this.gl, query = gl.createQuery()
    if (!query) return
    this.active = true; this.pending = query
    gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
  }
  end() {
    if (!this.active) return
    this.gl.endQuery(this.gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
    this.active = false
  }
}
