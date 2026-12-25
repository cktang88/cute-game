/** Small written tunes for felt piano, plucked strings and a breath of strings, performed a little differently each time, with long silences between. */
import { Engine, mtof, pick, rnd } from './engine.ts'
interface Tune { bpm: number; beats: number; lead: 'piano' | 'pluck'; comp: 'roll' | 'waltz' | 'arp' | 'held'; swing?: number; A: [string, string]; B: [string, string] }
export type Theme = 'morning' | 'day' | 'golden' | 'night' | 'home' | 'village' | 'woods' | 'evening'
const TUNES: Record<Theme, Tune> = {
  morning: { bpm: 88, beats: 3, lead: 'piano', comp: 'roll',
    A: ['D D/F# G Gmaj7 Bm Em7 Asus A7 D F#m G Em7 Bm G Asus D', 'a4/1 d5/1 e5/1|f#5/2 d5/1|b4/1 d5/1 g5/1|f#5/3|d5/1 f#5/1 b5/1|g5/2 e5/1|d5/1.5 e5/.5 d5/1|c#5/2 a4/1|a4/1 d5/1 e5/1|f#5/1 a5/2|b5/1 a5/1 g5/1|g5/1 f#5/1 e5/1|d5/2 f#5/1|b4/1 e5/1 d5/1|e5/1.5 d5/.5 c#5/1|d5/3'],
    B: ['Bm F#m G D/F# Em7 Bm G Asus', 'f#5/2 e5/1|c#5/2 a4/1|b4/1 d5/1 g5/1|f#5/3|g5/1 b5/1 a5/1|f#5/2 d5/1|e5/1 d5/1 b4/1|d5/3'] },
  day: { bpm: 80, beats: 4, lead: 'piano', comp: 'arp',
    A: ['G Em7 Cmaj7 D G/B C Am7 Dsus', 'd5/1 b4/.5 d5/.5 g5/2|f#5/.5 g5/.5 e5/1 b4/2|c5/1 e5/1 g5/1 b5/1|a5/3 r/1|b5/1 g5/.5 a5/.5 d5/2|e5/1 g5/1 c5/2|c5/.5 d5/.5 e5/1 c5/1 b4/1|a4/3 r/1'],
    B: ['Em Bm7 C G/B Am7 Em C D', 'b4/2 e5/2|d5/3 b4/1|c5/1 e5/1 g5/2|b5/2 d5/2|c5/1 e5/1 a5/2|g5/3 e5/1|e5/1 d5/1 c5/1 b4/1|a4/4'] },
  golden: { bpm: 63, beats: 4, lead: 'piano', comp: 'arp',
    A: ['Ebmaj7 Cm7 Abmaj7 Bb Gm7 Cm Fm7 Bbsus', 'g4/1 bb4/1 eb5/1.5 d5/.5|c5/3 bb4/1|c5/1 eb5/1 g5/2|f5/4|d5/1 f5/1 bb5/1.5 ab5/.5|g5/3 eb5/1|ab4/1 c5/1 f5/1 eb5/1|eb5/2 d5/2'],
    B: ['Ab Abm6 Eb/G C7 Fm7 Bb7 Ebmaj7 Eb', 'c5/2 eb5/2|b4/2 eb5/2|bb4/2 g5/2|e5/3 g5/1|f5/2 ab5/1 g5/1|f5/2 d5/2|eb5/4|r/4'] },
  night: { bpm: 56, beats: 3, lead: 'piano', comp: 'held',
    A: ['Dm9 Bbmaj7 F C Gm7 Dm Bbmaj7 A7', 'a4/3|d5/2 f5/1|e5/1 c5/2|g4/3|bb4/1 d5/1 g5/1|f5/3|d5/1 c5/1 bb4/1|a4/3'],
    B: ['F C/E Dm Am7 Bb F/A Gm7 A7', 'c5/2 a4/1|g5/2 e5/1|f5/1 e5/1 d5/1|c5/3|d5/2 f5/1|a5/2 f5/1|g5/1 f5/1 d5/1|e5/2 c#5/1'] },
  home: { bpm: 84, beats: 3, lead: 'piano', comp: 'waltz', swing: 0.1,
    A: ['Fmaj7 Dm7 Gm7 C7 Am7 D7 Gm7 C7', 'a4/1 c5/1 e5/1|d5/2 c5/1|bb4/1 d5/1 f5/1|e5/3|g5/1 e5/1 c5/1|a4/2 c5/1|bb4/1 a4/1 g4/1|c5/3'],
    B: ['Bbmaj7 Bbm6 Am7 D7 Gm7 C7 Fmaj7 F6', 'd5/2 f5/1|c#5/2 f5/1|c5/2 e5/1|f#5/2 d5/1|g5/1 f5/1 d5/1|e5/1 d5/1 bb4/1|a4/3|r/3'] },
  village: { bpm: 100, beats: 4, lead: 'pluck', comp: 'waltz', swing: 0.12,
    A: ['C Am7 Dm7 G7 Em7 A7 Dm7 G7', 'e5/.5 g5/.5 c5/1 e5/1 d5/1|c5/.5 e5/.5 a4/1 c5/2|f5/.5 a5/.5 d5/1 f5/1 e5/1|d5/3 r/1|g5/1 b5/1 e5/1 g5/1|e5/1 c#5/1 a4/2|a5/1 f5/.5 e5/.5 d5/1 c5/1|b4/2 g4/1 r/1'],
    B: ['F Fm6 C/E A7 D7 G7 C C', 'a5/2 f5/1 c5/1|g#5/2 f5/1 c5/1|g5/3 e5/1|a5/1 g5/1 e5/1 c#5/1|d5/1 f#5/1 a5/1 c6/1|b5/1 a5/1 g5/1 f5/1|e5/1 g5/1 c5/2|r/4'] },
  // the Long Evening: slow enough for people who say they do not dance
  evening: { bpm: 92, beats: 3, lead: 'piano', comp: 'waltz', swing: 0.06,
    A: ['G D/F# Em Bm C G/B Am7 D7 G B7 Em G7 C Cm6 D7 G', 'b4/2 d5/1|a4/3|g4/1 b4/1 e5/1|d5/2 b4/1|c5/1 e5/1 g5/1|d5/2 b4/1|a4/1 b4/1 c5/1|d5/3|b4/2 d5/1|d#5/2 f#5/1|g5/2 e5/1|f5/2 d5/1|e5/1 g5/1 e5/1|eb5/2 c5/1|a4/1 b4/.5 c5/.5 f#4/1|g4/3'],
    B: ['Em Am7 D7 Gmaj7 Cmaj7 Am7 B7 D7', 'g5/2 f#5/1|e5/2 c5/1|f#5/2 e5/1|d5/3|e5/1 g5/1 b5/1|a5/2 e5/1|d#5/2 f#5/1|d5/3'] },
  woods: { bpm: 66, beats: 4, lead: 'pluck', comp: 'roll',
    A: ['Em9 D/F# G Cmaj7 Am7 Em/G C D', 'e5/3 g5/1|f#5/2 d5/2|b4/1 d5/1 g5/2|e5/4|c5/1 e5/1 a5/2|g5/2 b4/2|c5/1 d5/1 e5/1 g5/1|f#5/4'],
    B: ['C G/B Am7 Em C G/B Am7 B7', 'g5/2 e5/2|d5/4|c5/1 b4/1 a4/2|b4/4|g5/2 c6/2|b5/3 g5/1|a5/1 g5/1 e5/2|f#5/2 d#5/2'] },
}
const NN: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const pc = (s: string) => NN[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0)
const midi = (s: string) => pc(s) + 12 * (+s.at(-1)! + 1)
const QUAL: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus: [0, 5, 7], m9: [0, 3, 7, 14], m6: [0, 3, 7, 9], 6: [0, 4, 7, 9] }
/** Bass note plus an upper voicing kept close to the previous one, so the inner voices walk instead of jump. */
function voicing(c: string, prev: number[] | null): { bass: number; up: number[] } {
  const [h, b] = c.split('/'), root = h.match(/^[A-G][#b]?/)![0], q = QUAL[h.slice(root.length)] ?? QUAL[''], r = pc(root); let bass = 36 + (((b ? pc(b) : r) % 12) + 12) % 12; if (bass < 38) bass += 12
  const centre = prev ? prev.reduce((s, x) => s + x, 0) / prev.length : 61, up = q.map(i => { let m = ((r + i) % 12 + 12) % 12 + 48; while (m < centre - 6) m += 12; while (m > centre + 6.5) m -= 12; return m }).sort((x, y) => x - y)
  return { bass, up: [...new Set(up)] }
}
export class Music {
  private bufs = new Map<string, AudioBuffer>(); /** exact pitch correction for strings whose loop is a whole number of samples */ private trim = new Map<string, number>(); private q: (() => void)[] = []; private now: { theme: Theme; out: GainNode; bar: number; t: number; notes: Bar[] } | null = null; nextAt = 0
  constructor(private e: Engine, private to: AudioNode = e.music) { for (let m = 36; m <= 88; m += 4) { this.q.push(() => this.sample('piano', m)); if (m >= 48) this.q.push(() => this.sample('pluck', m)) } }
  /** Makes one instrument sample if any are missing. Call when idle. */
  prepare(all = false) { do { this.q.shift()?.() } while (all && this.q.length) ; return this.q.length }
  private sample(k: 'piano' | 'pluck', m: number) {
    const id = k + m; let b = this.bufs.get(id); if (b) return b; const f = mtof(m), low = 1 - (m - 36) / 60
    if (k === 'piano') b = this.e.buffer(2.6 + low * 2.4, (d, ch, sr) => {
      // Felt: few partials, slow bloom, two strings slightly apart, and the soft knock of the hammer.
      const n = Math.min(9, Math.floor(5200 / f)); for (let p = 1; p <= n; p++) { const amp = 0.9 / p ** 1.75 * (p === 1 ? 1 : 0.8) * Math.abs(Math.sin(Math.PI * p * 0.13)) / 0.4, dec = (1.5 + low * 2.4) / (1 + p * 0.42), ff = f * p * Math.sqrt(1 + 0.00035 * p * p)
        for (const [det, g] of [[ch ? 1.0004 : 0.9996, 0.6], [ch ? 0.9993 : 1.0007, 0.4]]) { const w = 2 * Math.PI * ff * det / sr, c = 2 * Math.cos(w), ph = p * 1.7 + ch * 0.5; let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w), env = amp * g; const kd = Math.exp(-1 / (dec * sr)); for (let i = 0; i < d.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[i] += y * env; env *= kd } } }
      let lp = 0; for (let i = 0; i < d.length; i++) { const a = Math.min(1, i / (sr * 0.007)), z = Math.min(1, (d.length - i) / (sr * 0.4)); lp += 0.045 * (Math.random() * 2 - 1 - lp); d[i] = (d[i] * a * 0.3 + lp * 0.55 * Math.exp(-i / (sr * 0.022))) * z } }, 2)
    else b = this.e.buffer(2.4, (d, ch, sr) => { // Plucked gut string: a delay line that slowly forgets.
      const s = 0.46, n = Math.round(sr / f - s), line = new Float32Array(n), ring = 3.4 - 1.7 * Math.min(1, (m - 48) / 36), loss = 10 ** (-3 / (f * ring)); this.trim.set(id, f * (n + s) / sr)
      let z = 0; for (let i = 0; i < n; i++) { z += 0.34 * (Math.random() * 2 - 1 - z); line[i] = z } let mean = 0; for (const v of line) mean += v / n; for (let i = 0; i < n; i++) line[i] -= mean
      let k = 0, pv = 0; for (let i = 0; i < d.length; i++) { const x = line[k], y = (x * (1 - s) + pv * s) * loss; pv = x; line[k] = y; k = (k + 1) % n; d[i] = x * Math.min(1, i / (sr * 0.002)) * Math.min(1, (d.length - i) / (sr * 0.3)) * (ch ? 0.94 : 1) }
      let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= 0.5 / pk }, 1)
    this.bufs.set(id, b); return b
  }
  private note(k: 'piano' | 'pluck', t: number, m: number, v: number, out: AudioNode, pan = 0) {
    const base = Math.max(k === 'pluck' ? 48 : 36, Math.min(88, 36 + Math.round((m - 36) / 4) * 4)), s = this.e.ac.createBufferSource(), g = this.e.ac.createGain(), f = this.e.ac.createBiquadFilter(); s.buffer = this.sample(k, base); s.playbackRate.value = 2 ** ((m - base) / 12) * (this.trim.get(k + base) ?? 1)
    f.type = 'lowpass'; f.frequency.value = 900 + v * 4600; f.Q.value = 0.2; g.gain.value = v * (k === 'piano' ? 0.62 : 0.95); s.connect(f).connect(g).connect(this.e.place(pan, 1, 0, out)); s.start(Math.max(0, t))
  }
  private pad(t: number, d: number, notes: number[], v: number, out: AudioNode) { notes.forEach((m, i) => { for (const c of [0.9975, 1.0025]) { const f = this.e.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(820, t + d * 0.5); f.frequency.linearRampToValueAtTime(420, t + d); f.connect(this.e.place((i - 1) * 0.35 * (c > 1 ? 1 : -1), 1, 0, out)); this.e.tone(t, { f: mtof(m) * c, type: 'sawtooth', a: d * 0.45, hold: d * 0.15, d: d * 0.7, g: v * 0.022, out: f }) } }) }
  /** Writes out a whole performance as bars. */
  compose(theme: Theme): Bar[] {
    const T = TUNES[theme], out: Bar[] = []; let prev: number[] | null = null
    const sec = (p: [string, string], o: { mel: number; oct?: number; lead?: 'piano' | 'pluck'; pad?: number; thin?: number; comp?: Tune['comp'] }) => { const ch = p[0].split(' '), me = p[1].split('|'); ch.forEach((c, i) => { const v = voicing(c, prev); prev = v.up; const mel: Bar['mel'] = []; let b = 0; for (const n of me[i].split(' ')) { const [x, l] = n.split('/'), L = +l; if (x !== 'r' && o.mel > 0 && !(o.thin && b % 2 && Math.random() < o.thin)) mel.push({ b, l: L, m: midi(x) + 12 * (o.oct ?? 0), v: o.mel * (b === 0 ? 1.06 : 0.92) }); b += L } out.push({ ...v, mel, lead: o.lead ?? T.lead, pad: o.pad ?? 0, comp: o.comp ?? T.comp, beats: T.beats, level: Math.sin(Math.PI * (i + 0.5) / ch.length) * 0.16 + 0.84 }) }) }
    const other = T.lead === 'piano' ? 'pluck' : 'piano', half = (p: [string, string]): [string, string] => [p[0].split(' ').slice(0, 4).join(' '), p[1].split('|').slice(0, 4).join('|')]
    const form = pick([0, 1, 2]); sec(half(T.A), { mel: 0, comp: form === 1 ? 'held' : undefined }); sec(T.A, { mel: 0.62 })
    if (form !== 1) sec(T.B, { mel: 0.7, pad: 1 }); sec(T.A, form === 2 ? { mel: 0.5, lead: other, pad: 0.6 } : { mel: 0.52, oct: form === 0 && theme !== 'village' ? 1 : 0, pad: 0.8, thin: 0.35 })
    if (form === 1) { sec(T.B, { mel: 0.66, pad: 1, lead: other }); sec(half(T.A), { mel: 0.45, thin: 0.5, comp: 'held' }) }
    const v = voicing(T.A[0].split(' ')[0], prev); out.push({ ...v, mel: [{ b: 0, l: T.beats, m: v.up.at(-1)! + 12, v: 0.4 }], lead: 'piano', pad: 0.7, comp: 'held', beats: T.beats, level: 0.8, end: true }); return out
  }
  private play(b: Bar, t: number, spb: number, out: AudioNode, swing: number, slow: number) {
    const human = () => rnd(-0.012, 0.014), L = b.level, at = (x: number) => t + (x + (x % 1 === 0.5 ? swing : 0)) * spb * slow
    for (const n of b.mel) { this.note(b.lead, at(n.b) + human() + 0.012, n.m, n.v * L * rnd(0.92, 1.06), out, 0.12); if (n.l >= 2 && Math.random() < 0.1) this.note(b.lead, at(n.b) - 0.07, n.m + 2, n.v * 0.4 * L, out, 0.12) }
    const c = b.comp, up = b.up, soft = b.mel.length ? 0.3 : 0.38
    this.note('piano', at(0) + human(), b.bass, (c === 'held' ? 0.31 : 0.34) * L, out, -0.2)
    if (c === 'held' || b.end) up.forEach((m, i) => this.note('piano', at(0) + 0.07 + i * 0.075 + human(), m, soft * 0.9 * L, out, -0.1 + i * 0.1))
    else if (c === 'roll') { const seq = [b.bass + 12, ...up, up.at(-1)! + 0]; for (let i = 0; i < Math.min(b.beats * 2 - 1, seq.length + 1); i++) if (i < seq.length - 1) this.note(i % 2 ? 'piano' : b.lead === 'pluck' ? 'piano' : 'pluck', at(0.5 + i * 0.5) + human(), seq[i], soft * (0.95 - i * 0.07) * L, out, -0.25 + i * 0.12) }
    else if (c === 'arp') { const seq = [up[0], up[1], up[2] ?? up[1], up[1], up.at(-1)!, up[1], up[0]]; for (let i = 0; i < b.beats * 2 - 1; i++) if (i !== 3 || Math.random() < 0.6) this.note('piano', at(0.5 + i * 0.5) + human(), seq[i % 7], soft * (i % 2 ? 0.86 : 0.72) * L, out, -0.2 + (i % 3) * 0.13) }
    else for (let k = 1; k < b.beats; k++) { if (b.beats === 4 && k === 2) { this.note('piano', at(2) + human(), b.bass + 7, 0.3 * L, out, -0.2); continue } up.slice(-3).forEach((m, i) => this.note(b.lead === 'pluck' ? 'piano' : 'pluck', at(k) + i * 0.012 + human(), m, soft * 0.74 * L, out, -0.15 + i * 0.12)) }
    if (b.pad) this.pad(t, b.beats * spb * 1.15, [b.bass + 12, ...up.slice(0, 3)], b.pad * L, out)
  }
  start(theme: Theme, t: number) { const out = this.e.place(0, 0.56, 0.34, this.to, theme === 'home' ? this.e.room : this.e.hall); this.now = { theme, out, bar: 0, t, notes: this.compose(theme) }; return this.now.notes.length * TUNES[theme].beats * 60 / TUNES[theme].bpm }
  /** Leave gracefully: an indoor waltz should not follow you up a mountain. */
  stop(t: number, sec = 3) { if (!this.now) return; this.now.out.gain.setTargetAtTime(0, t, sec / 4); this.now = null; this.nextAt = t + sec + rnd(4, 9) }
  get playing() { return this.now?.theme ?? null }
  update(t: number, want: Theme, urgent: boolean) {
    const n = this.now
    if (!n) { if (t >= this.nextAt && !this.q.length) this.start(want, t + 0.2); return }
    if (n.theme !== want && urgent) { this.stop(t); return }
    const T = TUNES[n.theme]; while (this.now && n.t < t + 0.6) { const left = n.notes.length - n.bar, slow = left <= 3 ? 1 + (4 - left) * 0.07 : 1 + Math.sin(n.bar * 0.8) * 0.018; this.play(n.notes[n.bar], n.t, 60 / T.bpm, n.out, T.swing ?? 0, slow); n.t += T.beats * 60 / T.bpm * slow; if (++n.bar >= n.notes.length) { this.now = null; this.nextAt = n.t + rnd(38, 105) } }
  }
}
interface Bar { bass: number; up: number[]; mel: { b: number; l: number; m: number; v: number }[]; lead: 'piano' | 'pluck'; pad: number; comp: Tune['comp']; beats: number; level: number; end?: boolean }
