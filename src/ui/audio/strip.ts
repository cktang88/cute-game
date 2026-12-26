/** Recorded single sounds, all on one strip: footfalls, drops, coins, a spade, birds that sing near by. Fetched after the first click; until then, and if it cannot be had, the recipes in sfx.ts play. */
import { rnd, type Engine } from './engine.ts'
import type { Sound } from './sfx.ts'
import STRIP from './strip.json'
import { fileUrl } from './stream.ts'
export type Shot = keyof typeof STRIP.at
/** What is made of recordings: which, how loud, and what the recipe still adds. Loudness was set against the recipes by measurement (tools/audio.mjs strip). */
export const FROM: Partial<Record<Sound, { shot: Shot; g: number; synth?: number; /** softened above so many Hz: what is heard a thousand times must not hiss */ lp?: number; rate?: number; vary?: number; /** and with it: which, seconds later, how loud */ also?: [Shot, number, number][] }>> = {
  'step-grass': { shot: 'step-grass', g: 0.42, lp: 2600 }, 'step-dirt': { shot: 'step-dirt', g: 0.4, lp: 4200 }, 'step-stone': { shot: 'step-stone', g: 0.33 }, 'step-wood': { shot: 'step-wood', g: 0.45 },
  splash: { shot: 'splash', g: 0.85 }, dig: { shot: 'dig', g: 1, lp: 6500 }, plant: { shot: 'dig', g: 0.5, synth: 0.5, lp: 5000 }, gust: { shot: 'flap', g: 0.7, synth: 0.8, also: [['flap', 0.34, 0.45]] }, scramble: { shot: 'step-dirt', g: 0.5, lp: 4200, also: [['cloth', 0.05, 0.22], ['step-dirt', 0.17, 0.4], ['leaves', 0.2, 0.2], ['cloth', 0.27, 0.15]] },
  letter: { shot: 'mailbox', g: 0.5, lp: 6000, vary: 0.02, also: [['paper', 0.72, 0.35], ['paper', 1.05, 0.25]] }, pin: { shot: 'paper', g: 0.25, synth: 1 }, lamp: { shot: 'match', g: 0.4, lp: 8000, synth: 0.6 },
  cast: { shot: 'click', g: 0.32, synth: 2.6, lp: 5000, also: [0.09, 0.13, 0.17, 0.215, 0.265, 0.32, 0.385, 0.46, 0.55, 0.66].map((d, i): [Shot, number, number] => ['click', d, 0.34 - i * 0.02]) }, plop: { shot: 'drip', g: 0.3, synth: 1, lp: 3500 }, nibble: { shot: 'drip', g: 0.14, synth: 1, lp: 4000 },
  bite: { shot: 'splash', g: 0.2, synth: 1, lp: 900 }, 'fish-out': { shot: 'splash', g: 0.55, lp: 5000, also: [['drip', 0.5, 0.3], ['drip', 0.74, 0.24], ['drip', 1.05, 0.16], ['drip', 1.5, 0.1]] }, 'fish-in': { shot: 'splash', g: 0.28, synth: 1, lp: 1800 },
  /** a small brass bell, set to the valley's A */ 'wagon-bell': { shot: 'post-bell', g: 1, rate: 880 / 934, vary: 0, synth: 0.8, lp: 2600, also: [['post-bell', 0.42, 0.35]] }, harness: { shot: 'jingle', g: 0.35, lp: 5000 },
  'ice-drop': { shot: 'ice', g: 0.32, lp: 5500 }, 'ice-crack': { shot: 'crack', g: 0.35, lp: 7000, also: [['ice', 0.42, 0.1], ['ice', 0.8, 0.06]] }, 'glass-set': { shot: 'glass', g: 0.5, lp: 6000 }, 'glass-slide': { shot: 'glass', g: 0.03, synth: 1.8, lp: 3000, also: [['glass', 0.76, 0.1]] },
  /** rice into a steel pan, slowed until the grains are the size of beans */ beans: { shot: 'beans', g: 0.85, rate: 0.72, vary: 0.05, lp: 3200 },
  /** slowed: twelve metres of rope as thick as a wrist */ rope: { shot: 'rope', g: 0.24, rate: 0.72, lp: 3200 },
  'step-snow': { shot: 'step-snow', g: 0.42, lp: 5000 }, 'step-sand': { shot: 'step-dirt', g: 0.2, synth: 1, lp: 1300, rate: 0.8 },
  /** one wave at Biarritz or thereabouts, slowed until it is a whole tide */ 'sea-in': { shot: 'wave', g: 0.6, rate: 0.55, vary: 0, synth: 1, lp: 3800, also: [['wave', 5.2, 0.34]] },
  /** the post bell's clapper, a tritone lower; the ring is made: E, which sits in the valley's scale */ handbell: { shot: 'post-bell', g: 0.3, rate: 659.3 / 934, vary: 0.01, lp: 1900, synth: 1 },
  /** roots giving way, then the earth under them */ turf: { shot: 'leaves', g: 0.5, rate: 0.62, lp: 3400, also: [['dig', 0.05, 0.4], ['cloth', 0.02, 0.3]] }, 'turf-land': { shot: 'step-grass', g: 0.5, rate: 0.5, lp: 1500, synth: 0.9 },
  'sand-scoop': { shot: 'dig', g: 0.4, rate: 0.85, lp: 2200, synth: 0.8 }, 'sand-pat': { shot: 'step-dirt', g: 0.3, rate: 0.65, lp: 1100, synth: 0.9 }, 'snow-spray': { shot: 'step-snow', g: 0.22, lp: 3600, synth: 0.9 }, 'snow-land': { shot: 'step-snow', g: 0.4, rate: 0.7, lp: 2200, synth: 0.8 },
  bleat: { shot: 'bleat', g: 0.5, rate: 0.92, vary: 0.03, lp: 2300 },
  ting: { shot: 'ting', g: 0.45, lp: 9000 }, cup: { shot: 'cup', g: 0.35, lp: 8000 },
  /** a church bell, slowed to the G that the belfry's bell is tuned to by hand */ bell: { shot: 'bell', g: 1, rate: 196 / 301, vary: 0 },
  /** a real one on a real stove; slowed until it holds the C of the tune at home, half a semitone short */ kettle: { shot: 'kettle', g: 0.7, rate: 2033 / 2960, vary: 0 }, coin: { shot: 'coin', g: 0.4, synth: 0.7, lp: 9000 }, rustle: { shot: 'leaves', g: 0.5, lp: 6000 }, pluck: { shot: 'leaves', g: 0.25, synth: 0.85, lp: 6000 },
}
export class Strip {
  private buf: AudioBuffer | null = null; private off = 0; private last = new Map<Shot, number>()
  constructor(private e: Engine) {}
  get ready() { return !!this.buf }
  async load() {
    try {
      const r = await fetch(fileUrl('fx/strip.mp3')); if (!r.ok) return; const b = await this.e.ac.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); let k = 0, m = 0
      for (let i = 0; i < b.sampleRate * 0.35; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); k = i } // the tick: decoders disagree about where a file begins
      if (m > 0.2) { this.off = k / b.sampleRate; this.buf = b }
    } catch { /* the recipes, then */ }
  }
  /** One that goes round until stopped, not yet started. */
  loop(s: keyof typeof STRIP.loops) { if (!this.buf) return null; const n = this.e.ac.createBufferSource(), [at, len] = STRIP.loops[s]; n.buffer = this.buf; n.loop = true; n.loopStart = this.off + at; n.loopEnd = n.loopStart + len; return n }
  /** Never the same one twice running; each a little higher or lower, a little louder or softer. */
  play(s: Shot, t: number, out: AudioNode, g = 1, rate = 1, vary = 0.06, lp = 0) {
    if (!this.buf) return 0; const l = STRIP.at[s] as number[][]; let i = Math.floor(Math.random() * l.length); if (i === this.last.get(s)) i = (i + 1) % l.length; this.last.set(s, i)
    const n = this.e.ac.createBufferSource(), a = this.e.ac.createGain(), [at, len] = l[i]; n.buffer = this.buf; n.playbackRate.value = Math.min(2, Math.max(0.5, rate * rnd(1 - vary, 1 + vary))); a.gain.value = vary ? g * rnd(0.82, 1.08) : g; n.connect(a); if (lp) { const f = this.e.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; a.connect(f).connect(out) } else a.connect(out); n.start(t, this.off + at, len); return len
  }
}
