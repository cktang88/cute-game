/** The valley's own sound, mixed from where you stand and what the light is doing. */
import { Engine, pick, rnd } from './engine.ts'
import { BEDS, type Bed } from './library.ts'
import { Loop, type Decks } from './stream.ts'
export interface Place { hour: number; indoors: boolean; gust: number; forest: number; height: number; /** metres and -1..1 pan */ river: number; riverPan: number; lake: number; lakePan: number; falls: number; fallsPan: number; cave: number; fire: number; meadow: number }
const near = (d: number, r: number) => { const k = Math.max(0, 1 - d / r); return k * k }
const bell = (h: number, c: number, w: number) => { const d = Math.min(Math.abs(h - c), 24 - Math.abs(h - c)); return Math.max(0, 1 - (d / w) ** 2) }
type Bird = (e: Engine, t: number, o: AudioNode, k: number) => void
const whistle = (e: Engine, t: number, o: AudioNode, f: number, f1: number, d: number, g: number, vib = 0) => e.tone(t, { f, f1, glide: d, a: Math.min(0.02, d * 0.3), hold: d * 0.5, d: d * 0.6, g, out: o, vib, vr: 28 })
export const BIRDS: Record<string, Bird> = {
  blackbird(e, t, o, k) { const n = 4 + Math.floor(Math.random() * 4); let x = t; for (let i = 0; i < n; i++) { const f = pick([1750, 1960, 2200, 2350, 2620]) * k, d = rnd(0.09, 0.24); whistle(e, x, o, f, f * pick([0.86, 1.12, 1, 1.2]), d, 0.05, i % 3 ? 0 : 30); x += d + rnd(0.02, 0.09) } for (let i = 0; i < 4; i++) whistle(e, x + i * 0.05, o, rnd(3000, 3900) * k, rnd(2800, 4200) * k, 0.035, 0.012) },
  robin(e, t, o, k) { let x = t; const n = 9 + Math.floor(Math.random() * 7); for (let i = 0; i < n; i++) { const f = (i < 3 ? rnd(4200, 4900) : rnd(2700, 4400)) * k, d = i < 3 ? 0.12 : rnd(0.03, 0.09); whistle(e, x, o, f, f * rnd(0.75, 1.2), d, 0.017); x += d + rnd(0.01, 0.05) } },
  tit(e, t, o, k) { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { whistle(e, t + i * 0.34, o, 3500 * k, 3450 * k, 0.11, 0.022); whistle(e, t + i * 0.34 + 0.16, o, 2700 * k, 2680 * k, 0.13, 0.024) } },
  chiffchaff(e, t, o, k) { const n = 5 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) { const f = pick([3300, 3900]) * k; whistle(e, t + i * 0.27, o, f * 1.15, f, 0.09, 0.02) } },
  wren(e, t, o, k) { let x = t; for (let s = 0; s < 3; s++) { const f = rnd(3600, 4700) * k, n = s === 1 ? 14 : 6, d = s === 1 ? 0.038 : 0.075; for (let i = 0; i < n; i++) { whistle(e, x, o, f, f * 0.82, d * 0.7, 0.012); x += d } x += 0.03 } },
  pigeon(e, t, o, k) { for (let r = 0; r < 2; r++) [[0, 0.22], [0.3, 0.52], [0.92, 0.42], [1.5, 0.18], [1.78, 0.26]].forEach(([a, d], i) => { const f = (i === 1 ? 500 : 455) * k * 0.95; e.tone(t + r * 2.5 + a, { f: f * 0.94, f1: f, glide: 0.1, a: 0.06, hold: d * 0.5, d: d * 0.6, g: 0.05, out: o, vib: 5, vr: 22 }) }) },
  cuckoo(e, t, o, k) { const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { e.tone(t + i * 1.15, { f: 660 * k, a: 0.03, hold: 0.09, d: 0.14, g: 0.05, out: o }); e.tone(t + i * 1.15 + 0.32, { f: 524 * k, a: 0.03, hold: 0.16, d: 0.2, g: 0.055, out: o }) } },
  owl(e, t, o, k) { const h = (a: number, d: number, v = 0) => { e.tone(t + a, { f: 395 * k, f1: 425 * k, glide: 0.12, a: 0.09, hold: d, d: 0.22, g: 0.07, out: o, vib: v, vr: 13 }); e.hiss(t + a, { f: 800, q: 3, a: 0.09, hold: d, d: 0.2, g: 0.012, out: o }) }; h(0, 0.55); h(2.5, 0.1); h(2.95, 0.12); h(3.4, 0.85, 14) },
  frog(e, t, o, k) { const n = 2 + Math.floor(Math.random() * 4); for (let c = 0; c < n; c++) for (let i = 0; i < 7; i++) e.tone(t + c * 0.55 + i * 0.032, { f: 760 * k, f1: 900 * k, type: 'triangle', d: 0.022, g: 0.026 + i * 0.002, out: o }) },
}
/** Seconds each recording lasts. */
export const LENGTH: Record<Bed, number> = { dawn: 72, birds: 78, wood: 72, wind: 68, gusts: 72, crickets: 72, frogs: 48, brook: 66, river: 66, falls: 66, spray: 60, fire: 78, wheel: 64 }
export class Ambience {
  /** Recordings. Without players (in tools) everything is made in code, as it also is until a file arrives. */ readonly beds: Partial<Record<Bed, Loop>> = {}; private wall: BiquadFilterNode; /** developer mode: only this one, loud and clear */ solo: Bed | null = null
  private L: Record<'wind' | 'low' | 'grass' | 'leaves' | 'river' | 'brook' | 'lap' | 'falls' | 'roar' | 'fire' | 'hush' | 'air', { g: AudioParam; f: AudioParam }>; private pan: Record<string, StereoPannerNode> = {}; private next: Record<string, number> = {}; private chirps: { at: number; f: number; pan: number; r: number; g: number }[]
  constructor(private e: Engine, decks?: Decks) {
    this.wall = e.ac.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 18000; this.wall.connect(e.ambience); if (decks) for (const b of BEDS) this.beds[b] = new Loop(e, decks, `beds/${b}.mp3`, LENGTH[b], b === 'fire' ? e.ambience : this.wall)
    const P = (n: string) => { const p = e.ac.createStereoPanner(); p.connect(e.ambience); this.pan[n] = p; return p }, c = e.ambience, l = e.loop.bind(e), rv = P('river'), lk = P('lake'), fl = P('falls')
    this.L = { wind: l('pink', 'bandpass', 420, 0.55, c), low: l('brown', 'lowpass', 180, 0.3, c), grass: l('white', 'bandpass', 4200, 0.5, c, 0.7), leaves: l('pink', 'bandpass', 2300, 0.6, c, 0.9), river: l('pink', 'bandpass', 620, 0.4, rv), brook: l('white', 'bandpass', 1700, 0.8, rv, 0.6), lap: l('brown', 'bandpass', 380, 0.5, lk), falls: l('pink', 'lowpass', 900, 0.3, fl), roar: l('brown', 'lowpass', 220, 0.4, fl), fire: l('brown', 'lowpass', 260, 0.4, c), hush: l('pink', 'lowpass', 240, 0.3, c), air: l('white', 'highpass', 6500, 0.3, c, 0.8) }
    this.chirps = [0, 1, 2, 3, 4].map(i => ({ at: 0, f: 3900 + i * 190 + Math.random() * 90, pan: -0.8 + i * 0.4, r: 0.42 + i * 0.11, g: 0.0045 + Math.random() * 0.005 }))
  }
  private due(k: string, t: number, mean: number) { if (this.next[k] === undefined) { this.next[k] = t + Math.random() * mean; return false } if (t < this.next[k]) return false; this.next[k] = t + mean * rnd(0.45, 1.7); return true }
  update(t: number, p: Place, wheel = 0, wheelPan = 0, dt = 0.25) {
    const S = (k: keyof Ambience['L'], g: number, f?: number, tc = 0.5) => { this.L[k].g.setTargetAtTime(g, t, tc); if (f) this.L[k].f.setTargetAtTime(f, t, tc) }, i = p.indoors, e = this.e, o = i ? 0.16 : 1, w = p.gust, up = Math.min(1, Math.max(0, (p.height - 10) / 30))
    const day = 1 - bell(p.hour, 0.5, 6.5), out = (pan: number, g: number) => e.place(pan, g * (i ? 0.14 : 1), 0.5, e.ambience)
    const rv = near(p.river, 34), fa = near(p.falls, 130), fn = near(p.falls, 32), lk = near(Math.max(0, p.lake), 26), dawn = bell(p.hour, 5.8, 2.1), dusk = bell(p.hour, 20, 1.6), q = (1 - p.cave) * (1 - fa * 0.7), night = 1 - day, cr = Math.max(night, dusk * 0.7) * (1 - p.cave) * (1 - up * 0.7)
    // the recordings first: whatever they bring, the sound made in code gives way to
    const sun = Math.min(1, Math.max(0, (p.hour - 5.8) / 1.6)) * Math.min(1, Math.max(0, (20.8 - p.hour) / 1.4)), high = p.height > 14 ? 1 : 0, B = (b: Bed, g: number, pan = 0) => { const l = this.beds[b]; if (!l) return 0; l.set(this.solo ? +(this.solo === b) : Math.min(1.2, g) * (b === 'fire' ? 1 : o), dt, t); l.pan.pan.setTargetAtTime(pan * 0.7, t, 0.3); return l.have }
    this.wall.frequency.setTargetAtTime(i && !this.solo ? 850 : 18000, t, 0.4)
    const hDawn = B('dawn', q * (dawn * 0.9 + dusk * 0.4)), hBirds = B('birds', q * sun * (1 - dawn) * (1 - p.forest * 0.85) * (1 - up * 0.6) * 0.55), hWood = B('wood', q * sun * (1 - dawn) * p.forest * 0.7), sung = Math.max(hDawn * dawn, hBirds, hWood)
    const hWind = B('wind', (0.16 + w * 0.3 + up * 0.5) * (1 - p.cave * 0.8)), hGusts = B('gusts', (w * w * p.forest * 0.55 + up * w * 0.4) * (1 - p.cave)), hCr = B('crickets', cr > 0.12 ? cr * 0.6 : 0), hFrogs = B('frogs', night > 0.35 ? night * Math.min(1, (lk + rv) * 3) * 0.55 : 0, p.lakePan)
    const hRiver = Math.max(B('river', rv * (1 - high) * 1.1, p.riverPan), B('brook', rv * high, p.riverPan)), hFalls = B('falls', fa * 1.2, p.fallsPan * (1 - fn)), hSpray = B('spray', fn * 0.8), hFire = B('fire', p.fire * 0.9, -0.2); B('wheel', wheel * 0.7, wheelPan)
    S('wind', (0.05 + w * 0.13 + up * 0.09) * o * (1 - hWind), 300 + w * 330 + up * 200); S('low', (0.05 + w * 0.05 + up * 0.07) * (i ? 0.5 : 1) * (1 - hWind * 0.7)); S('grass', w * w * 0.017 * p.meadow * o, 3400 + w * 1600, 0.3); S('leaves', (0.008 + w * 0.075) * p.forest * o * (1 - hGusts), 1700 + w * 1300, 0.35); S('air', (0.0025 + near(p.falls, 40) * 0.03 * (1 - hSpray)) * o)
    S('river', rv * 0.15 * o * (1 - hRiver), 480 + rv * 320); S('brook', rv * 0.034 * o * (1 - hRiver)); S('lap', lk * (0.06 + 0.13 * Math.max(0, Math.sin(t * 0.85) * 0.6 + Math.sin(t * 0.53 + 1) * 0.4)) * o, undefined, 0.35)
    S('falls', (fa * 0.34 + near(p.falls, 32) * 0.16) * o * (1 - hFalls), 380 + fa * 3600 + near(p.falls, 32) * 2600); S('roar', fa * fa * 0.6 * o * (1 - hFalls * 0.75)); S('fire', p.fire * 0.12 * (1 - hFire), 200 + rnd(0, 90), 0.2); S('hush', i ? 0.03 : 0)
    this.pan.river.pan.setTargetAtTime(p.riverPan * 0.7, t, 0.3); this.pan.lake.pan.setTargetAtTime(p.lakePan * 0.6, t, 0.3); this.pan.falls.pan.setTargetAtTime(p.fallsPan * 0.6 * (1 - near(p.falls, 30)), t, 0.3)
    // water has a voice: small bubbles
    if (rv > 0.02 && !i && hRiver < 0.5) for (let k = 0; k < 2; k++) if (Math.random() < 0.5) { const f = rnd(380, 1150); e.tone(t + rnd(0, 0.25), { f, f1: f * rnd(1.15, 1.6), glide: 0.05, a: 0.006, d: 0.07, g: rv * rnd(0.004, 0.02), out: this.pan.river }) }
    if (p.fire > 0 && hFire < 0.5) { const n = Math.random() < 0.3 ? 4 : 1; for (let k = 0; k < n; k++) if (Math.random() < 0.6) e.hiss(t + rnd(0, 0.25), { f: rnd(900, 3400), q: rnd(1, 5), a: 0.001, d: rnd(0.008, 0.035), g: p.fire * rnd(0.02, 0.13), out: this.e.place(-0.2, 1, 0.25, e.ambience, e.room) }) }
    if (p.cave > 0 && this.due('drip', t, 1.8)) { const f = rnd(900, 1900); e.tone(t, { f, f1: f * 1.5, glide: 0.04, d: 0.08, g: 0.05 * p.cave, out: e.place(rnd(-0.8, 0.8), 1, 1.4, e.ambience) }) }
    // birds: a proper chorus at dawn, an exchange or two by day, blackbirds at dusk
    const wood = 0.35 + p.forest * 0.65, call = (k: string, mean: number, g: number) => { if (mean < 200 && this.due(k, t, mean)) { const d = rnd(0.35, 1); BIRDS[k](e, t + 0.02, out(rnd(-0.8, 0.8), g * d), rnd(0.95, 1.06)) } }
    if (sung < 0.5 && q > 0.3 && day + dawn > 0.3) { call('blackbird', 9 / (dawn * 2.6 + dusk * 1.6 + 0.12), 1); call('robin', 10 / (dawn * 2.2 + dusk * 0.8 + 0.3), 1); call('wren', 16 / (dawn * 2 + 0.3 * wood), 0.9); call('tit', 14 / (dawn * 1.4 + 0.45 * day), 0.9); call('chiffchaff', 16 / (dawn + 0.5 * day * wood), 0.9); call('pigeon', 24 / (dawn + 0.5 * day * wood), 0.75); if (p.hour > 5 && p.hour < 13) call('cuckoo', 85, 0.4) }
    if (night > 0.35 && !p.cave) { call('owl', 34 / (night * wood + 0.2), 0.8); if (hFrogs < 0.5 && lk + rv > 0.03) call('frog', 7, 0.7 * Math.min(1, (lk + rv) * 4)) }
    if (cr > 0.1 && hCr < 0.5) for (const c of this.chirps) { if (c.at < t) c.at = t + Math.random() * 0.1; while (c.at < t + 0.3) { const pn = out(c.pan, 1); for (let k = 0; k < 3; k++) e.tone(c.at + k * 0.034, { f: c.f, a: 0.006, d: 0.024, g: c.g * cr, out: pn }); c.at += c.r * rnd(0.97, 1.05) + (Math.random() < 0.04 ? rnd(1.5, 5) : 0) } }
  }
}
