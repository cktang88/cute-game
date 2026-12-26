/** Sounds that last as long as the hand does: a grinder, steam, milk being poured. set() as often as you like; stop() when it is over. */
import type { Held, HeldName } from '../../core/types.ts'
import { rnd, type Engine } from './engine.ts'
import type { Strip } from './strip.ts'
const BASE: Record<HeldName, number> = { ski: 0.3, board: 0.28, skate: 0.26, powder: 0.24, rush: 0.26, chair: 0.26, aurora: 0.03, tray: 0.75, lens: 0.62, grind: 0.52, pump: 0.3, drip: 0.45, steam: 0.3, pour: 0.42, whisk: 0.55, oven: 0.75, reel: 1, line: 0.055, wagon: 0.8, stir: 0.22, fizz: 0.22 }, mix = (a: number, b: number, k: number) => a + (b - a) * k, unit = (x: number) => Math.min(1, Math.max(0, x || 0))
/** made of air; and what is cut away below, in Hz */ const AIR: Partial<Record<HeldName, number>> = { ski: 750, board: 320, skate: 1500, powder: 170, rush: 90, chair: 60 }
export const HELD = Object.keys(BASE) as HeldName[]
export function hold(e: Engine, strip: Strip, name: HeldName): Held {
  const ac = e.ac, t0 = () => ac.currentTime; let src: AudioBufferSourceNode | null = null, over = false, next = 0
  const out = ac.createGain(), low = ac.createBiquadFilter(), body = ac.createBiquadFilter(), tear = ac.createGain(), extra: OscillatorNode[] = []; let hum: GainNode | null = null, rip: GainNode | null = null
  out.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 9000; body.type = 'peaking'; body.frequency.value = 800; body.Q.value = 2.5; body.gain.value = 0; low.connect(body).connect(tear).connect(out).connect(e.effects)
  const begin = () => {
    if (name === 'line') { const g = ac.createGain(); g.gain.value = 0.5; for (const [d, type] of [[0, 'triangle'], [7, 'sine']] as const) { const n = ac.createOscillator(); n.type = type; n.detune.value = d; n.frequency.value = 180; n.connect(g); n.start(); extra.push(n) } const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = 5.5; wg.gain.value = 0.12; w.connect(wg).connect(tear.gain); w.start(); extra.push(w); g.connect(low); return }
    if (name === 'aurora') { // pairs that lie a breath apart and drift through each other
      for (const [f, g0, beat] of [[1174.7, 1, 0.13], [1762, 0.7, 0.19], [2349.3, 0.45, 0.31], [2637, 0.3, 0.23], [3520, 0.16, 0.41]]) for (const d of [0, beat]) { const n = ac.createOscillator(), g = ac.createGain(); n.frequency.value = f + d; g.gain.value = g0 * 0.5; n.connect(g).connect(low); n.start(); extra.push(n) } return
    }
    if (AIR[name]) { const thin = ac.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = AIR[name]!; thin.connect(low); src = ac.createBufferSource(); src.buffer = e.noise.pink; src.loop = true; src.connect(thin); src.start(t0(), Math.random() * 5)
      if (name === 'ski' || name === 'skate' || name === 'board') { const n = ac.createOscillator(); n.type = 'triangle'; n.frequency.value = name === 'board' ? 17 : 27; rip = ac.createGain(); rip.gain.value = 0; n.connect(rip).connect(tear.gain); n.start(); extra.push(n) }
      if (name === 'chair') { hum = ac.createGain(); hum.gain.value = 0; for (const f of [58, 87.4, 116.5]) { const n = ac.createOscillator(); n.type = 'triangle'; n.frequency.value = f; n.connect(hum); n.start(); extra.push(n) } hum.connect(out) } return }
    src = strip.loop(name === 'drip' || name === 'reel' ? 'pour' : name === 'wagon' || name === 'lens' ? 'wheels' : name === 'stir' ? 'whisk' : name === 'tray' ? 'steam' : name as Parameters<Strip['loop']>[0]); if (!src) return; src.connect(low); src.start(t0(), src.loopStart + Math.random() * (src.loopEnd - src.loopStart))
    if (name === 'lens') for (const [f, g0] of [[587.3, 0.02], [881.6, 0.012], [1177, 0.007]]) { const n = ac.createOscillator(), g = ac.createGain(); n.frequency.value = f; g.gain.value = g0; hum ??= ac.createGain(); n.connect(g).connect(hum); n.start(); extra.push(n) } if (hum && name === 'lens') { hum.gain.value = 0; hum.connect(out) }
    if (name === 'steam') { const o = (f: number, type: OscillatorType, to: AudioNode | AudioParam) => { const n = ac.createOscillator(), g = ac.createGain(); n.type = type; n.frequency.value = f; g.gain.value = 0; n.connect(g); if (to instanceof AudioParam) g.connect(to); else g.connect(to); n.start(); extra.push(n); return g }; rip = o(41, 'sawtooth', tear.gain); hum = o(118, 'triangle', out) }
  }
  return {
    set(level, tone = 0.5) {
      if (over || !src && !extra.length && level <= 0) return; if (name === 'reel') { const l = unit(level), t = t0(); if (l > 0.02 && t >= next - 0.05) { if (next < t - 0.3) next = t + 0.01; strip.play('click', next, e.effects, 0.8 + 0.5 * l, 0.8 + 0.12 * l, 0.05, 3600); next += (0.42 - 0.36 * Math.sqrt(l)) * rnd(0.94, 1.06) } return }
      if (!src && !extra.length) begin(); if (name === 'line') { const l = unit((level - 0.5) * 2), k = unit(tone), t = t0(); for (const n of extra.slice(0, 2)) n.frequency.setTargetAtTime(mix(165, 420, k), t, 0.08); low.frequency.setTargetAtTime(mix(600, 1700, k), t, 0.1); out.gain.setTargetAtTime(l * BASE.line * mix(0.6, 1, k), t, 0.08); return }
      if (name === 'aurora') { const l = unit(level), t = t0(); low.frequency.setTargetAtTime(mix(2200, 4200, l), t, 2); out.gain.setTargetAtTime(l * BASE.aurora, t, 1.5); return }
      if (!src) return; const l = unit(level), k = unit(tone), t = t0(), to = (p: AudioParam, v: number, s = 0.06) => p.setTargetAtTime(v, t, s); let g = l
      if (name === 'grind') { to(src.playbackRate, mix(0.8, 1.15, k)); to(low.frequency, mix(3200, 7500, k)) }
      else if (name === 'pump') to(low.frequency, mix(700, 2200, k))
      else if (name === 'pour') { to(src.playbackRate, mix(0.85, 1.3, k)); to(body.frequency, mix(420, 1700, k * k)); to(body.gain, 9); to(low.frequency, 6500) }
      else if (name === 'whisk') { to(src.playbackRate, mix(0.8, 1.5, l)); to(low.frequency, mix(3000, 8000, l)) }
      else if (name === 'oven') to(low.frequency, mix(400, 2600, k))
      else if (name === 'fizz') to(low.frequency, 5000)
      else if (name === 'stir') { to(src.playbackRate, mix(0.7, 1.2, l)); to(low.frequency, 2600); if (l > 0.02 && t >= next) { strip.play('spoon', t, e.effects, mix(0.14, 0.3, l), 1.15, 0.05, 6500); if (Math.random() < k) strip.play('ice', t + rnd(0.02, 0.08), e.effects, mix(0.08, 0.2, l) * (0.4 + 0.6 * k), rnd(0.95, 1.1), 0.06, 6500); next = t + mix(0.55, 0.2, l) * rnd(0.85, 1.2) } }
      else if (name === 'wagon') { to(src.playbackRate, mix(0.55, 0.95, k), 0.3); to(low.frequency, mix(1000, 2600, k), 0.3); g = l * mix(0.7, 1, k); if (l > 0.01 && k > 0.04 && t >= next) { strip.play('creak', t, e.effects, 0.3 * l, rnd(0.62, 0.8), 0.06, 1800); next = t + mix(2.6, 0.9, k) * rnd(0.6, 1.5) } }
      else if (name === 'ski') { to(low.frequency, mix(900, 2900, l) * mix(0.8, 1.35, k)); to(body.frequency, mix(800, 2100, k)); to(body.gain, mix(2, 9, k)); if (rip) to(rip.gain, k * k * 0.3); g = Math.sqrt(l) * mix(0.35, 1, k) }
      else if (name === 'board') { to(low.frequency, mix(550, 1900, l) * mix(0.8, 1.35, k)); to(body.frequency, mix(380, 950, k)); to(body.gain, mix(3, 8, k)); if (rip) to(rip.gain, k * k * 0.3); g = Math.sqrt(l) * mix(0.4, 1, k) }
      else if (name === 'skate') { to(low.frequency, mix(2600, 4800, l)); to(body.frequency, mix(1700, 2700, k)); to(body.Q, 4); to(body.gain, 13); if (rip) to(rip.gain, k * k * 0.25); g = Math.sqrt(l) * mix(0.3, 1, k) }
      else if (name === 'powder') { to(low.frequency, mix(320, 1000, l), 0.15); to(body.frequency, 240); to(body.gain, 4); g = Math.sqrt(l) }
      else if (name === 'rush') { g = l ** 1.8; if (t >= next) { next = t + rnd(0.25, 0.7); to(low.frequency, mix(180, 1150, l ** 1.3) * rnd(0.85, 1.18), 0.3); to(body.frequency, mix(260, 520, l) * rnd(0.9, 1.1), 0.4); to(body.gain, 4) } }
      else if (name === 'chair') { to(low.frequency, 420); if (hum) to(hum.gain, 0.05); g = l * 0.8; if (l > 0.02 && t >= next) { strip.play('click', t, e.effects, 0.3 * l * mix(0.25, 1, k), rnd(0.42, 0.5), 0.04, 1500); if (Math.random() < 0.08) strip.play('creak', t + 0.1, e.effects, 0.16 * l, rnd(0.6, 0.75), 0.06, 1500); next = t + mix(1.5, 0.13, k) * rnd(0.9, 1.1) } }
      else if (name === 'tray') { to(src.playbackRate, mix(0.55, 0.95, l)); to(low.frequency, mix(550, 2100, l) * mix(1, 1.35, k)); to(body.frequency, mix(420, 760, l)); to(body.gain, 9); g = Math.sqrt(l) * mix(0.8, 1, k); if (l > 0.04 && t >= next) { strip.play('leaves', t, e.effects, mix(0.06, 0.2, l), rnd(0.75, 1), 0.08, 3200); if (Math.random() < 0.3) strip.play('step-grass', t + 0.03, e.effects, 0.16 * l, 0.6, 0.08, 1400); next = t + mix(0.6, 0.17, l) * rnd(0.7, 1.4) } } // grass under tin, and the tufts it goes over
      else if (name === 'lens') { to(src.playbackRate, mix(0.5, 0.75, l), 0.3); to(low.frequency, mix(170, 420, l), 0.3); to(body.frequency, 110); to(body.gain, 6); g = Math.sqrt(l); if (hum) to(hum.gain, k * k * 1.6, 0.2); if (l > 0.03 && t >= next) { strip.play('click', t, e.effects, 0.16 * mix(0.6, 1, l), 0.5, 0.04, 1300); next = t + mix(0.85, 0.26, l) } } // it floats on quicksilver; what is heard is the clockwork, and the glass when it catches you
      else if (name === 'steam') { const mid = 1 - Math.abs(k * 2 - 1); to(low.frequency, k < 0.5 ? mix(12000, 5000, k * 2) : mix(5000, 420, k * 2 - 1)); if (rip) to(rip.gain, mid * 0.55); if (hum) to(hum.gain, Math.max(0, k - 0.5) * 0.5); g = l * mix(1, 0.75, k) }
      else { g = l * k * k; to(src.playbackRate, 1.25); to(low.frequency, 4200) // the thread; before it, drops that come closer together
        if (l > 0.02 && t >= next && k < 0.9) { strip.play('drip', t, e.effects, 0.45 * l * (1 - k * 0.7), 1.15, 0.12); next = t + mix(0.62, 0.09, k) * rnd(0.75, 1.3) } }
      to(out.gain, g * BASE[name])
    },
    stop() { if (over) return; over = true; const t = t0(); out.gain.setTargetAtTime(0, t, 0.07); for (const n of [src, ...extra]) n?.stop(t + 0.6); setTimeout(() => out.disconnect(), 900) },
  }
}
