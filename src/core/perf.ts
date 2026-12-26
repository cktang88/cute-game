/** Performance readout for real devices: press ` (the key above Tab) or F3. Click it to copy the numbers. */
import { GpuTime } from './gpuTime.ts'
import { settings } from './settings.ts'
import type { Ctx } from './types.ts'
export function createPerf(ctx: Ctx, loadMs: number) {
  const el = document.createElement('button'); el.id = 'perf'; el.hidden = true; el.tabIndex = -1
  el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;text-align:left;white-space:pre;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#f1f5ec;background:#12302ce6;border:0;border-radius:4px;padding:10px 12px;cursor:copy'
  document.body.append(el)
  const small = document.createElement('button'); small.id = 'fps'; small.tabIndex = -1; small.title = 'Frames per second. Click for more (F3)'; small.hidden = true
  small.style.cssText = 'position:fixed;left:6px;bottom:5px;z-index:9998;min-width:0;min-height:0;font:600 11px/1 ui-monospace,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;color:#f1f5ec;background:#12302c99;border:0;border-radius:3px;padding:3px 5px;cursor:pointer'
  small.onclick = () => { el.hidden = false; clear(); small.blur() }
  document.body.append(small); let count = 0, since = performance.now()
  const gl = ctx.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  const timer = new GpuTime(gl as WebGL2RenderingContext)
  const N = 240, ms = new Float32Array(N), cpu = new Float32Array(N), update = new Float32Array(N); let i = 0, n = 0, shown = 0, text = ''
  const clear = () => { i = n = 0 }
  addEventListener('keydown', e => { if ((e.code === 'Backquote' || e.code === 'F3') && !e.repeat && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); el.hidden = !el.hidden; clear() } })
  document.addEventListener('visibilitychange', clear)
  el.onclick = async () => { try { await navigator.clipboard.writeText(text); el.textContent = text + '\nCopied. F3 closes this' } catch { getSelection()?.selectAllChildren(el) } shown = performance.now() + 1200 }
  const show = (frame: number, work: number, step: number) => {
    const now = performance.now(), on = settings.fps && el.hidden; count++; if (small.hidden === on) small.hidden = !on
    if (now - since > 1000) { if (on) small.textContent = Math.round(count * 1000 / (now - since)) + ' fps'; count = 0; since = now }
    if (el.hidden) return
    ms[i] = frame; cpu[i] = work; update[i] = step; i = (i + 1) % N; n = Math.min(N, n + 1); const t = performance.now(); if (t < shown || n < 10) return; shown = t + 500
    const a = ms.slice(0, n).sort(), mean = a.reduce((s, v) => s + v, 0) / n, slow = a[Math.min(n - 1, Math.floor(n * 0.99))], w = cpu.slice(0, n).reduce((s, v) => s + v, 0) / n, r = ctx.renderer.info.render, c = ctx.renderer.domElement, p = ctx.player.position
    const sim = update.slice(0, n).reduce((s, v) => s + v, 0) / n
    const timing = timer.ms === undefined ? 'GPU time unavailable' : `${timer.ms.toFixed(1)} ms GPU sample`
    text = `${(1000 / mean).toFixed(0)} fps average, ${(1000 / slow).toFixed(0)} in the slowest moments\n${mean.toFixed(1)} ms a frame, ${timing}\n${sim.toFixed(1)} ms update, ${(w - sim).toFixed(1)} ms render submission\nloaded in ${(loadMs / 1000).toFixed(1)} s\n${ctx.quality} quality, ${c.width} x ${c.height} at ${ctx.renderer.getPixelRatio().toFixed(2)}x\n${(r.triangles / 1e6).toFixed(2)}M triangles, ${r.calls} draws\n${ctx.space.id} ${p.x.toFixed(0)}, ${p.z.toFixed(0)} at ${ctx.clock.hour.toFixed(1)} h\n${gpu}`
    el.textContent = text
  }
  return { timer, show, get open() { return !el.hidden } }
}
