/** A few held tones the shared effects list does not have: singing stones, crystals. Follows the player's volume settings. */
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
let ac: AudioContext | null = null, out: ConvolverNode | null = null
export function tone(ctx: Ctx, f: number, len: number, vol: number, kind: 'glass' | 'stone' = 'glass') {
  if (vol < .01 || new URLSearchParams(location.search).has('test')) return
  ctx.audio.quiet(9) // the tune in the air steps aside for the notes of a puzzle
  try {
    if (!ac) { if (!navigator.userActivation?.hasBeenActive) return; ac = new AudioContext(); out = ac.createConvolver(); const n = ac.sampleRate * 2.4, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6) * .5 } out.buffer = b; out.connect(ac.destination) }
    const t = ac.currentTime, g = ac.createGain(), v = vol * settings.master * settings.effects * .16; g.connect(ac.destination); g.connect(out!)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (kind === 'stone' ? .06 : .008)); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    for (const [m, a] of kind === 'glass' ? [[1, 1], [2.76, .32], [5.4, .1]] : [[1, 1], [2, .4], [3.01, .16], [.5, .5]]) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = f * m; q.gain.value = a; o.connect(q); q.connect(g); o.start(t); o.stop(t + len) }
  } catch { /* no audio: fine */ }
}
