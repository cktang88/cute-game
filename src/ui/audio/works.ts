/**
 * What the mended valley sounds like. The streams that build a thing say where it is and when it runs; it is then heard from wherever the player stands.
 *   soundAt('wheel', [[x, y, z]], () => valley.has('wheel'), 0.9)     the last number: seconds between two paddles (or sails), to keep step with the model
 *   soundAt('channel', points along the water, () => valley.has('wheel'))
 * The six great Works, awake: 'tide-mirror', 'root-loom', 'heron-lock', 'wind-harp', 'great-kiln', 'orrery', one point each; the last number is the seconds of one turn, breath or stroke.
 */
import { Engine, rnd } from './engine.ts'
export type GreatWork = 'tide-mirror' | 'root-loom' | 'heron-lock' | 'wind-harp' | 'great-kiln' | 'orrery'
export type WorkSound = 'wheel' | 'channel' | 'mill' | 'fountain' | GreatWork
interface Source { kind: WorkSound; at: readonly (readonly [number, number, number])[]; on(): boolean; beat: number }
const sources: Source[] = []
/** How far it carries, in metres, before it is gone. */
const REACH: Record<WorkSound, number> = { wheel: 46, channel: 15, mill: 60, fountain: 26, 'tide-mirror': 130, 'root-loom': 110, 'heron-lock': 110, 'wind-harp': 320, 'great-kiln': 110, orrery: 110 }
export const BEAT: Partial<Record<WorkSound, number>> = { mill: 1.5, 'tide-mirror': 7, 'root-loom': 3.2, 'heron-lock': 2.4, 'wind-harp': 3.6, 'great-kiln': 5, orrery: 1 }
/** The valley's own notes: D, E, F sharp, A, B. */ const NOTES = [0, 2, 4, 7, 9], note = (oct: number, i = Math.floor(Math.random() * 5)) => 146.83 * 2 ** (oct + NOTES[i] / 12)
export function soundAt(kind: WorkSound, at: Source['at'], on: () => boolean, beat = BEAT[kind] ?? 0.9) { const s = { kind, at, on, beat }; sources.push(s); return () => { sources.splice(sources.indexOf(s), 1) } }
/** What is heard of each kind just now: 0..1 and which side. */
export interface Heard { k: number; pan: number; beat: number }
export function listen(x: number, z: number, pan: (x: number, z: number) => number): Partial<Record<WorkSound, Heard>> {
  const out: Partial<Record<WorkSound, Heard>> = {}
  for (const s of sources) { if (!s.on()) continue; let d = 1e9, X = 0, Z = 0; for (const q of s.at) { const e = Math.hypot(q[0] - x, q[2] - z); if (e < d) { d = e; X = q[0]; Z = q[2] } } const k = Math.max(0, 1 - d / REACH[s.kind]) ** 2; if (k > (out[s.kind]?.k ?? 0.002)) out[s.kind] = { k, pan: pan(X, Z), beat: s.beat } }
  return out
}
export class Works {
  private pan: Record<WorkSound, StereoPannerNode>; private L: Record<string, { g: AudioParam; f: AudioParam }>; private at: Partial<Record<WorkSound, number>> = {}; private n = 0
  constructor(private e: Engine) {
    const P = () => { const p = e.ac.createStereoPanner(); p.connect(e.ambience); return p }; this.pan = { wheel: P(), channel: P(), mill: P(), fountain: P(), 'tide-mirror': P(), 'root-loom': P(), 'heron-lock': P(), 'wind-harp': P(), 'great-kiln': P(), orrery: P() }
    const l = e.loop.bind(e); this.L = { wheel: l('pink', 'lowpass', 520, 0.4, this.pan.wheel), low: l('brown', 'lowpass', 130, 0.5, this.pan.wheel, 0.8), channel: l('white', 'bandpass', 2300, 0.9, this.pan.channel, 0.7), run: l('pink', 'bandpass', 900, 0.7, this.pan.channel, 0.9), mill: l('brown', 'bandpass', 210, 0.6, this.pan.mill), fountain: l('white', 'bandpass', 3100, 0.6, this.pan.fountain, 0.85),
      mirror: l('brown', 'lowpass', 420, 0.4, this.pan['tide-mirror']), loom: l('brown', 'bandpass', 150, 0.8, this.pan['root-loom']), lock: l('pink', 'bandpass', 700, 0.4, this.pan['heron-lock']), harp: l('pink', 'bandpass', 480, 1.2, this.pan['wind-harp']), kiln: l('brown', 'lowpass', 300, 0.5, this.pan['great-kiln']) }
  }
  update(t: number, h: Partial<Record<WorkSound, Heard>>, indoors: boolean) {
    const e = this.e, o = indoors ? 0.12 : 1, S = (k: string, g: number) => this.L[k].g.setTargetAtTime(g * o, t, 0.5), K = (k: WorkSound) => h[k]?.k ?? 0
    for (const k in h) this.pan[k as WorkSound].pan.setTargetAtTime(h[k as WorkSound]!.pan * 0.7, t, 0.3)
    S('wheel', K('wheel') * 0.17); S('low', K('wheel') * 0.12); S('channel', K('channel') * 0.07); S('run', K('channel') * 0.17); S('mill', K('mill') * 0.16); S('fountain', K('fountain') * 0.13)
    const breath = (sec: number) => 0.5 + 0.5 * Math.sin(t * 2 * Math.PI / sec); S('mirror', K('tide-mirror') * (0.08 + 0.22 * breath(7) ** 2)); S('loom', K('root-loom') * 0.22); S('lock', K('heron-lock') * 0.12); S('harp', K('wind-harp') * (0.03 + 0.07 * breath(11))); S('kiln', K('great-kiln') * (0.12 + 0.3 * breath(5) ** 2))
    /** Things that go round, a little ahead of time. */
    const turns = (k: WorkSound, f: (at: number, g: number, out: AudioNode) => void) => { const q = h[k]; if (!q) { delete this.at[k]; return } let a = this.at[k] ?? t + 0.1; if (a < t) a = t + 0.05; while (a < t + 0.4) { f(a, q.k * o, this.pan[k]); this.n++; a += q.beat * rnd(0.97, 1.03) } this.at[k] = a }
    turns('wheel', (a, g, out) => { // a paddle goes in, lifts, and lets go
      e.hiss(a, { type: 'lowpass', f: 1500, f1: 500, q: 0.4, a: 0.05, hold: 0.06, d: 0.32, g: g * rnd(0.17, 0.24), out, colour: 'pink' }); for (let i = 0; i < 4; i++) { const f = rnd(420, 1100); e.tone(a + rnd(0.18, 0.6), { f, f1: f * 1.5, glide: 0.04, a: 0.004, d: 0.05, g: g * rnd(0.01, 0.028), out }) }
      e.struck(a + 0.03, rnd(96, 108), [[1, 1, 0.16], [2.57, 0.3, 0.07]], g * 0.06, out)
      if (this.n % 8 === 0) for (const [d, f] of [[0.1, 232], [0.42, 205]] as const) e.tone(a + d, { f: f * rnd(0.97, 1.03), f1: f * 1.12, glide: 0.2, type: 'triangle', a: 0.05, hold: 0.08, d: 0.14, g: g * 0.022, vib: 9, vr: 31, out }) // the axle has a word
    })
    turns('mill', (a, g, out) => { e.hiss(a, { f: 260, f1: 520, q: 0.7, a: 0.35, hold: 0.05, d: 0.5, g: g * 0.3, out, colour: 'pink' }); e.hiss(a + 0.36, { f: 1500, q: 0.9, a: 0.02, d: 0.09, g: g * rnd(0.01, 0.035), out }); if (this.n % 2 === 0) e.struck(a + 0.2, rnd(176, 188), [[1, 1, 0.09], [2.6, 0.4, 0.05]], g * 0.05, out) })
    const T = (a: number, f: number, g: number, a1: number, hold: number, d: number, out: AudioNode, type: OscillatorType = 'sine') => e.tone(a, { f, a: a1, hold, d, g, type, out })
    turns('tide-mirror', (a, g, out) => { const i = this.n % 3; T(a, note(0, [0, 3, 0][i]), g * 0.05, 1.8, 0.8, 3.4, out); T(a + 0.4, note(1, [3, 0, 4][i]), g * 0.022, 1.6, 0.6, 3, out); e.struck(a + 1.9, note(2, [0, 3, 2][i]), [[1, 1, 2.2], [2.01, 0.2, 1.2]], g * 0.03, out) }) // the glass comes round and takes the moon with it
    turns('root-loom', (a, g, out) => { // the shuttle goes, the frame leans after it, and somewhere above water climbs
      e.struck(a, rnd(84, 92), [[1, 1, 0.3], [2.57, 0.4, 0.12]], g * 0.14, out); e.struck(a + 0.19, rnd(118, 126), [[1, 1, 0.2], [2.57, 0.4, 0.08]], g * 0.08, out); e.hiss(a + 0.3, { type: 'bandpass', f: 500, f1: 1100, q: 0.7, a: 0.4, d: 0.8, g: g * 0.05, out, colour: 'pink' })
      for (let i = 0; i < 7; i++) e.tone(a + 1.5 + i * rnd(0.05, 0.075), { f: 96 + i * 5, f1: 82, glide: 0.03, type: 'triangle', a: 0.004, d: 0.045, g: g * 0.05 * Math.sin((i + 1) / 8 * Math.PI), out }); for (let i = 0; i < 4; i++) { const f = rnd(500, 700) * (1 + i * 0.25); e.tone(a + 2.1 + i * 0.13, { f, f1: f * 1.4, glide: 0.04, a: 0.004, d: 0.06, g: g * 0.022, out }) } })
    turns('heron-lock', (a, g, out) => { e.struck(a, 210, [[1, 1, 0.12], [2.3, 0.6, 0.09], [4.1, 0.3, 0.05]], g * 0.09, out); e.struck(a + 0.16, 176, [[1, 1, 0.16], [2.3, 0.5, 0.1]], g * 0.07, out); if (this.n % 4 === 0) { e.hiss(a + 0.4, { type: 'lowpass', f: 1800, f1: 500, a: 0.15, hold: 0.2, d: 0.9, g: g * 0.17, out, colour: 'pink' }); T(a + 0.5, 73.4, g * 0.07, 0.3, 0.2, 1.1, out, 'triangle') } }) // iron and stone, a tooth at a time, and then the water
    turns('wind-harp', (a, g, out) => { const f = note(this.n % 3 ? 1 : 0); T(a, f, g * 0.045, 1.5, 0.7, 3.2, out); T(a + 0.02, f * 1.0035, g * 0.03, 1.8, 0.5, 3, out); if (this.n % 2) T(a + 0.7, f * 2, g * 0.012, 1.4, 0.3, 2.4, out) }) // two strings that very nearly agree
    turns('great-kiln', (a, g, out) => { e.hiss(a, { type: 'lowpass', f: 260, f1: 900, q: 0.5, a: 1.3, hold: 0.3, d: 1.8, g: g * 0.3, out, colour: 'brown' }); T(a + 0.3, 55, g * 0.07, 1.2, 0.3, 1.8, out, 'triangle'); for (let i = 0; i < 5; i++) e.hiss(a + rnd(0.5, 4), { f: rnd(900, 2600), q: rnd(1, 4), a: 0.001, d: rnd(0.01, 0.04), g: g * rnd(0.03, 0.1), out }) })
    turns('orrery', (a, g, out) => { e.struck(a, this.n % 2 ? 1320 : 1180, [[1, 1, 0.03], [2.7, 0.4, 0.02]], g * 0.05, out); if (this.n % 6 === 0) e.struck(a + 0.5, note(3), [[1, 1, 1.6], [2.76, 0.2, 0.7]], g * 0.035, out); if (this.n % 16 === 0) T(a, note(0, 0), g * 0.05, 1.5, 1, 3, out) }) // small wheels every second, a planet now and then, and the great ring under all of it
    for (const [k, lo, hi, g] of [['channel', 700, 1900, 0.035], ['fountain', 1100, 2900, 0.03]] as const) { const q = h[k]; if (q && !indoors) for (let i = 0; i < 3; i++) if (Math.random() < 0.6) { const f = rnd(lo, hi); e.tone(t + rnd(0, 0.25), { f, f1: f * rnd(1.2, 1.6), glide: 0.03, a: 0.003, d: 0.045, g: q.k * rnd(0.3, 1) * g, out: this.pan[k] }) } }
  }
}
