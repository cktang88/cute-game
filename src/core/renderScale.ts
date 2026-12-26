/** Auto on high-DPI displays. Only trade pixels for a sustained improvement
 * during play. A frame cap or expensive simulation won't benefit from a
 * smaller framebuffer. Keep full resolution in those cases. */
export class RenderScale {
  readonly steps: number[]
  private level = 0
  private warm = 1500
  private elapsed = 0
  private count = 0
  private late = 0
  private simulation = 0
  private previous = 0
  private stable = 0
  private wait = 0
  private recovery = 0

  constructor(ceiling: number) {
    this.steps = [ceiling, ...[1.5, 1.25, 1].filter(r => r < ceiling - .05)]
  }
  get ratio() { return this.steps[this.level] }
  private clear() { this.elapsed = this.count = this.late = this.simulation = 0 }
  pause() {
    this.clear()
    this.stable = 0
    this.warm = Math.max(this.warm, 600)
  }
  sample(ms: number, update: number, gpu?: number) {
    if (this.steps.length === 1) return
    if (!(ms > 0 && ms < 250)) { this.pause(); return }
    if (this.warm > 0) { this.warm -= ms; return }
    this.elapsed += ms; this.count++; this.simulation += update
    if (ms > 20) this.late++
    if (this.elapsed < 1600 || this.count < 16) return

    const frame = this.elapsed / this.count, cpu = this.simulation / this.count
    const slow = frame > 20.5 && this.late > this.count * .22
    const headroom = frame < 17.8 && this.late < this.count * .05 && cpu < 11 && (gpu === undefined || gpu < 12)
    this.stable = headroom ? this.stable + this.elapsed : 0
    this.wait = Math.max(0, this.wait - this.elapsed)
    this.recovery = Math.max(0, this.recovery - this.elapsed)
    this.clear()

    if (this.previous) {
      // Test the change on a second window. Undo it if it just made a
      // capped or CPU-bound game softer, and leave the buffer alone for a while.
      const helped = frame < this.previous * .94 || frame < 18
      this.previous = 0
      if (!helped) { this.level--; this.wait = 45000; this.warm = 800; return }
    }
    if (slow && !this.wait && this.level + 1 < this.steps.length &&
      cpu < Math.min(15, frame * .6) && (gpu === undefined || gpu > 15)) {
      this.previous = frame
      this.level++
      this.stable = 0
      this.warm = 800
    } else if (this.level && this.stable >= 12000 && !this.recovery) {
      this.level--
      this.stable = 0
      this.warm = 800
      this.recovery = 30000
    }
  }
}
