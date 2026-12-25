/** The mixing desk, and everything that is made in code. Recordings come in through stream.ts. Every function takes an explicit time, so tools can render it offline. */
export type AC = BaseAudioContext
export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]
export const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12)
export interface Tone { f: number; /** glide to */ f1?: number; glide?: number; type?: OscillatorType; a?: number; d: number; g: number; hold?: number; out: AudioNode; /** vibrato */ vib?: number; vr?: number }
export interface Hiss { type?: BiquadFilterType; f: number; f1?: number; q?: number; a?: number; d: number; g: number; hold?: number; out: AudioNode; colour?: 'white' | 'pink' | 'brown'; rate?: number }
export class Engine {
  /** what the loudspeaker gets */ out: GainNode; master: GainNode; /** for what is made in code: a little glue, a little less glare. Recordings go past it. */ made: GainNode; music: GainNode; ambience: GainNode; effects: GainNode; voices: GainNode; hall: GainNode; room: GainNode
  noise: Record<'white' | 'pink' | 'brown', AudioBuffer>
  constructor(public ac: AC) {
    const g = (v: number, to?: AudioNode) => { const n = ac.createGain(); n.gain.value = v; if (to) n.connect(to); return n }
    // Gentle glue, then a fast ceiling, so stacked sounds round off instead of clipping.
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12
    const glue = ac.createDynamicsCompressor(); glue.threshold.value = -22; glue.knee.value = 18; glue.ratio.value = 2; glue.attack.value = 0.02; glue.release.value = 0.3
    const soft = ac.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 6500; soft.gain.value = -4
    const out = this.out = g(0.85, ac.destination); lim.connect(out); /* a browser's compressor adds gain of its own, about 4 dB with this setting: measured at `out`, music sits near -24 LUFS, where console games usually do (ITU-R BS.2434) */ soft.connect(glue); this.master = g(0.8, lim); this.made = g(1, soft)
    this.music = g(0.7, this.master); this.ambience = g(0.8, this.master); this.effects = g(0.8, this.made); this.voices = g(0.7, this.made)
    glue.connect(this.master); const verb = (sec: number, bright: number, pre: number, lvl: number) => { const c = ac.createConvolver(); c.buffer = this.impulse(sec, bright, pre); const o = g(lvl, this.made); c.connect(o); return g(1, c) }
    this.hall = verb(3.2, 0.32, 0.025, 0.5); this.room = verb(0.9, 0.5, 0.006, 0.5)
    this.noise = { white: this.mk(3, 'white'), pink: this.mk(6, 'pink'), brown: this.mk(6, 'brown') }
  }
  buffer(sec: number, fill: (d: Float32Array, ch: number, sr: number) => void, ch = 1) { const sr = this.ac.sampleRate, b = this.ac.createBuffer(ch, Math.ceil(sec * sr), sr); for (let c = 0; c < ch; c++) fill(b.getChannelData(c), c, sr); return b }
  private impulse(sec: number, bright: number, pre: number) {
    return this.buffer(sec, (d, _c, sr) => { let lp = 0, e = 0; const p = pre * sr; for (let i = 0; i < d.length; i++) { const t = i / d.length, k = bright * (1 - t) ** 2 + 0.02; lp += k * ((Math.random() * 2 - 1) - lp); const env = i < p ? 0 : (1 - t) ** 2.6 * Math.min(1, (i - p) / (0.012 * sr)); d[i] = lp * env / Math.sqrt(k); e += d[i] ** 2 } const n = 1 / Math.sqrt(e); for (let i = 0; i < d.length; i++) d[i] *= n }, 2)
  }
  private mk(sec: number, c: 'white' | 'pink' | 'brown') {
    return this.buffer(sec, (d, _c, sr) => {
      const n = d.length, fade = Math.floor(sr * 0.25), x = new Float32Array(n + fade); let b0 = 0, b1 = 0, b2 = 0, br = 0
      for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; if (c === 'white') x[i] = w * 0.5; else if (c === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; x[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16 } else { br = (br + 0.02 * w) / 1.02; x[i] = br * 3 } }
      for (let i = 0; i < n; i++) d[i] = i < fade ? x[i] * Math.sqrt(i / fade) + x[n + i] * Math.sqrt(1 - i / fade) : x[i] // seamless loop
    })
  }
  tone(t: number, o: Tone) {
    const s = this.ac.createOscillator(), g = this.ac.createGain(), a = o.a ?? 0.004, h = o.hold ?? 0; s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f1) s.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide ?? a + h + o.d))
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g, t + a); if (h) g.gain.setValueAtTime(o.g, t + a + h); g.gain.setTargetAtTime(0, t + a + h, o.d / 4.5)
    if (o.vib) { const l = this.ac.createOscillator(), k = this.ac.createGain(); l.frequency.value = o.vr ?? 6; k.gain.value = o.vib; l.connect(k).connect(s.frequency); l.start(t); l.stop(t + a + h + o.d * 1.3) }
    s.connect(g).connect(o.out); s.start(t); s.stop(t + a + h + o.d * 1.5); return s
  }
  hiss(t: number, o: Hiss) {
    const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain(), a = o.a ?? 0.003, h = o.hold ?? 0; s.buffer = this.noise[o.colour ?? 'white']; s.loop = true; s.playbackRate.value = o.rate ?? 1
    f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + a + h + o.d)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.g, t + a); if (h) g.gain.setValueAtTime(o.g, t + a + h); g.gain.setTargetAtTime(0, t + a + h, o.d / 4.5)
    s.connect(f).connect(g).connect(o.out); s.start(t, Math.random() * 2.5); s.stop(t + a + h + o.d * 1.5)
  }
  /** A struck object: a few inharmonic partials with their own decays. */
  struck(t: number, f: number, partials: readonly (readonly [number, number, number])[], g: number, out: AudioNode) { for (const [r, a, d] of partials) this.tone(t, { f: f * r * rnd(0.994, 1.006), a: 0.0015, d: d * rnd(0.9, 1.1), g: g * a, out }) }
  /** Stereo place with a send to a reverb. */
  place(pan: number, gain: number, send: number, to: AudioNode, verb: AudioNode = this.hall) { const g = this.ac.createGain(), p = this.ac.createStereoPanner(); g.gain.value = gain; p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); g.connect(p).connect(to); if (send > 0) { const s = this.ac.createGain(); s.gain.value = send; p.connect(s).connect(verb) } return g }
  loop(colour: 'white' | 'pink' | 'brown', type: BiquadFilterType, f: number, q: number, out: AudioNode, rate = 1) { const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = this.noise[colour]; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random() * 2); return { g: g.gain, f: b.frequency } }
}
