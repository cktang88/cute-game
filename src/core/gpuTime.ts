/** WebGL2 timers are optional (notably on Safari). Keep at most one query
 * in flight. Never ask for its value until the browser says it is ready. */
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
export class GpuTime {
  private gl: WebGL2RenderingContext
  private timer: Timer | null
  private pending: WebGLQuery | null = null
  private active = false
  private wait = 0
  ms?: number
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    const extension = () => gl.getExtension('EXT_disjoint_timer_query_webgl2')
    this.timer = extension()
    gl.canvas?.addEventListener('webglcontextlost', () => {
      this.timer = this.pending = null
      this.active = false; this.wait = 0; this.ms = undefined
    })
    gl.canvas?.addEventListener('webglcontextrestored', () => { this.timer = extension() })
  }
  begin(measure: boolean) {
    const { gl, timer, pending } = this
    if (!timer || this.wait-- > 0) return
    if (pending) {
      if (!gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) { this.wait = 3; return }
      const ns = gl.getParameter(timer.GPU_DISJOINT_EXT) ? 0 : gl.getQueryParameter(pending, gl.QUERY_RESULT)
      this.ms = ns > 0 && ns < 250e6 ? ns / 1e6 : undefined
      gl.deleteQuery(pending); this.pending = null
      this.wait = 20
      return
    }
    if (!measure) { this.ms = undefined; return }
    const query = gl.createQuery()
    if (!query) return
    gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    this.pending = query; this.active = true
  }
  end() {
    if (!this.active) return
    this.gl.endQuery(this.timer!.TIME_ELAPSED_EXT)
    this.active = false; this.wait = 4
  }
}
