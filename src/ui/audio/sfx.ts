/** The tactile layer: soft, woody, a little damp. Every play differs. */
import type { Sfx } from '../../core/types.ts'
import { Engine, mtof, pick, rnd } from './engine.ts'
export type Sound = Sfx | 'collect'
/** Written in D; the game moves them to sit with whatever is playing. Puzzles that sing send the music away instead. */
export const TUNED = new Set<Sound>(['discover', 'solved', 'nearer', 'craft', 'sell', 'grow', 'gem', 'done'])
/** All well? The light asks it upwards. */ const ASK = [[50, 0], [57, 0.62], [54, 1.16], [59, 1.78]] as const
export const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
const WOOD = [[1, 1, 0.11], [2.57, 0.45, 0.06], [4.9, 0.18, 0.03]] as const, STONE = [[1, 1, 0.05], [2.8, 0.6, 0.035], [5.2, 0.35, 0.025]] as const
const GLASS = [[1, 1, 1.1], [2.01, 0.35, 0.8], [2.76, 0.3, 0.55], [5.4, 0.13, 0.3]] as const, KALIMBA = [[1, 1, 0.7], [2, 0.12, 0.35], [5.8, 0.1, 0.07]] as const, COIN = [[1, 1, 0.24], [1.51, 0.6, 0.2], [2.63, 0.3, 0.1]] as const
const leafy = (e: Engine, t: number, out: AudioNode, n: number, span: number, g: number, f = 3200) => { for (let i = 0; i < n; i++) e.hiss(t + Math.random() * span, { f: f * rnd(0.6, 1.5), q: rnd(0.8, 2.4), a: rnd(0.004, 0.02), d: rnd(0.03, 0.09), g: g * rnd(0.4, 1), out }) }
/** p = pitch multiplier. Levels are set so that a peak of about -14 dB is a clear one-off and steps sit near -28. */
export const RECIPES: Record<Sound, (e: Engine, t: number, o: AudioNode, p: number) => void> = {
  'step-grass'(e, t, out, p) { const o = e.place(0, 1.5, 0, out); const k = rnd(0.8, 1.2) * p; e.hiss(t, { f: 900 * k, f1: 500 * k, q: 0.6, a: 0.012, d: 0.09, g: 0.15, out: o, colour: 'pink' }); e.hiss(t + 0.018, { f: 3400 * k, q: 0.9, a: 0.02, d: 0.08, g: 0.045, out: o }); e.tone(t, { f: 105 * k, f1: 65, d: 0.07, g: 0.07, out: o }) },
  'step-dirt'(e, t, o, p) { const k = rnd(0.85, 1.15) * p; e.tone(t, { f: 125 * k, f1: 62, d: 0.08, g: 0.13, out: o }); e.hiss(t, { f: 620 * k, q: 0.7, a: 0.004, d: 0.07, g: 0.14, out: o, colour: 'pink' }); for (let i = 0; i < 3; i++) e.hiss(t + rnd(0.01, 0.06), { f: rnd(1800, 3400), q: 3, d: 0.014, g: 0.05, out: o }) },
  'step-stone'(e, t, o, p) { const k = rnd(0.9, 1.12) * p; e.struck(t, 410 * k, STONE, 0.05, o); e.hiss(t, { f: 1500 * k, q: 0.9, d: 0.035, g: 0.09, out: o, colour: 'pink' }); e.tone(t, { f: 140 * k, f1: 85, d: 0.05, g: 0.08, out: o }) },
  'step-wood'(e, t, o, p) { const k = rnd(0.88, 1.14) * p; e.struck(t, 172 * k, WOOD, 0.11, o); e.hiss(t, { f: 700, q: 0.8, d: 0.04, g: 0.07, out: o, colour: 'pink' }) },
  splash(e, t, o, p) { e.hiss(t, { type: 'lowpass', f: 2600 * p, f1: 420, q: 0.4, a: 0.02, d: 0.5, g: 0.3, out: o, colour: 'pink' }); e.tone(t, { f: 170 * p, f1: 70, d: 0.18, g: 0.16, out: o }); for (let i = 0; i < 9; i++) { const f = rnd(420, 1300) * p; e.tone(t + rnd(0.06, 0.55), { f, f1: f * rnd(1.4, 2), glide: 0.05, a: 0.004, d: 0.06, g: rnd(0.015, 0.05), out: o }) } },
  pick(e, t, o, p) { const k = rnd(0.94, 1.07) * p; e.hiss(t, { f: 2300 * k, q: 1.6, d: 0.022, g: 0.2, out: o }); e.struck(t + 0.004, 520 * k, KALIMBA, 0.09, o); e.tone(t + 0.012, { f: 300 * k, f1: 640 * k, glide: 0.05, d: 0.07, g: 0.12, out: o }); leafy(e, t, o, 4, 0.12, 0.05) },
  pluck(e, t, o, p) { const k = rnd(0.93, 1.08) * p; e.tone(t, { f: 230 * k, f1: 560 * k, glide: 0.045, d: 0.08, g: 0.2, out: o }); e.hiss(t, { f: 1100 * k, f1: 2600, q: 1.2, a: 0.01, d: 0.05, g: 0.13, out: o }); leafy(e, t, o, 3, 0.1, 0.035) },
  dig(e, t, o, p) { const k = rnd(0.9, 1.1) * p; e.tone(t, { f: 118 * k, f1: 52, d: 0.13, g: 0.26, out: o }); e.hiss(t, { f: 480 * k, f1: 900, q: 0.6, a: 0.03, d: 0.17, g: 0.26, out: o, colour: 'pink' }); for (let i = 0; i < 9; i++) e.hiss(t + 0.08 + Math.random() ** 1.6 * 0.3, { f: rnd(900, 2800), q: 3, d: 0.02, g: rnd(0.02, 0.07), out: o }) },
  water(e, t, out, p) { const o = e.place(0, 2.4, 0, out); e.hiss(t, { f: 1900 * p, q: 0.5, a: 0.12, hold: 0.35, d: 0.35, g: 0.075, out: o, colour: 'pink' }); for (let i = 0; i < 22; i++) { const f = rnd(600, 1900) * p; e.tone(t + rnd(0.04, 0.8), { f, f1: f * rnd(1.2, 1.7), glide: 0.03, a: 0.003, d: 0.04, g: rnd(0.008, 0.032), out: o }) } },
  plant(e, t, o, p) { RECIPES.dig(e, t, e.place(0, 0.5, 0, o), p * 1.2); e.tone(t + 0.13, { f: 210 * p, f1: 120, d: 0.09, g: 0.2, out: o }); e.tone(t + 0.21, { f: 260 * p, f1: 160, d: 0.08, g: 0.13, out: o }) },
  grow(e, t, o, p) { [0, 4, 7, 9, 14].forEach((s, i) => e.struck(t + i * 0.075, 293.7 * p * 2 ** (s / 12), KALIMBA, 0.075, o)); e.tone(t, { f: 150 * p, f1: 420 * p, a: 0.15, d: 0.3, g: 0.055, type: 'triangle', out: o }); leafy(e, t, o, 10, 0.45, 0.04, 2600) },
  mine(e, t, o, p) { const k = rnd(0.93, 1.07) * p; e.struck(t, 940 * k, [[1, 1, 0.16], [1.63, 0.6, 0.1], [2.9, 0.3, 0.05]], 0.085, o); e.tone(t, { f: 190 * k, f1: 95, d: 0.09, g: 0.28, out: o }); e.hiss(t, { f: 2000, q: 0.7, d: 0.045, g: 0.2, out: o, colour: 'pink' }); for (let i = 0; i < 6; i++) e.struck(t + rnd(0.07, 0.36), rnd(1100, 2300), STONE, rnd(0.008, 0.026), o) },
  gem(e, t, o, p) { const b = pick([587.3, 587.3, 440]) * p;[0, 7, 12, 16].forEach((s, i) => e.struck(t + i * 0.065, b * 2 ** (s / 12), GLASS, 0.055 / (1 + i * 0.2), o)); for (let i = 0; i < 8; i++) e.struck(t + 0.2 + Math.random() * 0.7, b * 2 ** ((24 + pick(PENTA)) / 12) * 0.5, [[1, 1, 0.35]], rnd(0.004, 0.012), o) },
  coin(e, t, out, p) { const o = e.place(0, 1.3, 0, out); const f = 1050 * p * rnd(0.97, 1.03); e.struck(t, f, COIN, 0.06, o); e.struck(t + 0.065, f * 1.335, COIN, 0.07, o); e.hiss(t, { f: 2600, q: 2, d: 0.015, g: 0.05, out: o }) },
  'ui-hover'(e, t, o, p) { e.struck(t, 620 * p * rnd(0.98, 1.02), [[1, 1, 0.035], [2.6, 0.2, 0.015]], 0.05, o); e.hiss(t, { f: 1800, q: 1, d: 0.012, g: 0.02, out: o }) },
  'ui-click'(e, t, o, p) { const k = p * rnd(0.97, 1.03); e.struck(t, 430 * k, WOOD, 0.12, o); e.hiss(t, { f: 1500, q: 0.8, d: 0.018, g: 0.09, out: o, colour: 'pink' }) },
  // A matchbox: cardboard slides, then taps home.
  'ui-open'(e, t, o, p) { e.hiss(t, { f: 700 * p, f1: 1900 * p, q: 0.8, a: 0.05, hold: 0.05, d: 0.09, g: 0.13, out: o, colour: 'pink' }); e.struck(t + 0.15, 330 * p, WOOD, 0.1, o); e.struck(t + 0.16, 660 * p, KALIMBA, 0.035, o); for (let i = 0; i < 4; i++) e.struck(t + rnd(0.05, 0.2), rnd(700, 1100), WOOD, 0.012, o) },
  'ui-close'(e, t, o, p) { e.hiss(t, { f: 1700 * p, f1: 600 * p, q: 0.8, a: 0.03, hold: 0.03, d: 0.07, g: 0.12, out: o, colour: 'pink' }); e.struck(t + 0.1, 240 * p, WOOD, 0.13, o) },
  place(e, t, o, p) { const k = rnd(0.95, 1.05) * p; e.struck(t, 165 * k, WOOD, 0.22, o); e.tone(t, { f: 95 * k, f1: 60, d: 0.1, g: 0.2, out: o }); e.hiss(t, { f: 900, q: 0.7, d: 0.05, g: 0.12, out: o, colour: 'pink' }) },
  rotate(e, t, o, p) { e.struck(t, 520 * p * rnd(0.97, 1.03), WOOD, 0.09, o); e.struck(t + 0.05, 640 * p, WOOD, 0.06, o) },
  discover(e, t, o, p) { // An open fifth that finds its third late, then climbs away.
    for (const [m, at, g] of [[38, 0, 0.13], [50, 0.02, 0.08], [57, 0.05, 0.07]] as const) { e.tone(t + at, { f: mtof(m) * p, a: 0.5, hold: 1.2, d: 2.6, g, type: 'triangle', out: o }); e.tone(t + at, { f: mtof(m) * p * 1.003, a: 0.7, hold: 1, d: 2.6, g: g * 0.6, out: o }) }
    ;[[62, 0.35], [69, 0.62], [74, 0.89], [78, 1.3], [81, 1.62], [86, 2.02]].forEach(([m, at], i) => { e.struck(t + at, mtof(m) * p, [[1, 1, 1.9], [2, 0.3, 1.1], [3.01, 0.1, 0.5]], 0.085 - i * 0.006, o) }); e.hiss(t, { f: 700, f1: 2600, q: 0.5, a: 1.2, d: 1.8, g: 0.035, out: o, colour: 'pink' }) },
  craft(e, t, o, p) { [0, 0.13, 0.27].forEach((d, i) => { e.struck(t + d, (780 + i * 60) * p, [[1, 1, 0.12], [2.4, 0.4, 0.06]], 0.06, o); e.tone(t + d, { f: 210 * p, f1: 120, d: 0.06, g: 0.14, out: o }) });[0, 5, 9].forEach((s, i) => e.struck(t + 0.42 + i * 0.07, 587 * p * 2 ** (s / 12), GLASS, 0.05, o)) },
  sell(e, t, o, p) { RECIPES.coin(e, t, o, p * 0.94); RECIPES.coin(e, t + 0.12, o, p * 1.05); [0, 4, 7].forEach((s, i) => e.struck(t + 0.24 + i * 0.075, 587.3 * p * 2 ** (s / 12), KALIMBA, 0.07, o)) },
  talk(e, t, o, p) { voice(e, t, o, 330 * p * rnd(0.92, 1.1), 0.09, pick(['a', 'o', 'e']), 0.14, 0) },
  rustle(e, t, out, p) { const o = e.place(0, 2.6, 0, out); leafy(e, t, o, 22, 0.45, 0.075, 2700 * p); e.hiss(t, { f: 1300, q: 0.5, a: 0.08, d: 0.35, g: 0.09, out: o, colour: 'pink' }) },
  jump(e, t, out, p) { const o = e.place(0, 1.9, 0, out); e.tone(t, { f: 190 * p, f1: 390 * p, glide: 0.12, a: 0.008, d: 0.12, g: 0.075, out: o }); e.hiss(t, { f: 500, f1: 1300, q: 0.7, a: 0.02, d: 0.12, g: 0.09, out: o, colour: 'pink' }) },
  land(e, t, o, p) { e.tone(t, { f: 120 * p, f1: 48, d: 0.13, g: 0.25, out: o }); e.hiss(t, { f: 700, f1: 350, q: 0.6, d: 0.11, g: 0.2, out: o, colour: 'pink' }) },
  glide(e, t, out, p) { const o = e.place(0, 1.7, 0, out); e.hiss(t, { f: 380 * p, f1: 950 * p, q: 0.7, a: 0.25, hold: 0.1, d: 0.6, g: 0.16, out: o, colour: 'pink' }); for (let i = 0; i < 3; i++) e.hiss(t + 0.03 + i * 0.05, { f: 420, q: 1, a: 0.01, d: 0.05, g: 0.11, out: o, colour: 'pink' }) },
  // Puzzles. set: a mechanism takes the move. nearer: that was right; raise the pitch a step each time. amiss: it falls back. solved: the whole thing gives way.
  set(e, t, o, p) { e.struck(t, 205 * p, WOOD, 0.17, o); e.hiss(t, { f: 1200, q: 0.9, d: 0.03, g: 0.1, out: o, colour: 'pink' }); e.struck(t + 0.09, 460 * p, [[1, 1, 0.09], [2.76, 0.5, 0.05]], 0.07, o) },
  nearer(e, t, o, p) { e.struck(t, 205 * p, WOOD, 0.1, o); e.struck(t + 0.07, 587 * p, KALIMBA, 0.1, o); e.struck(t + 0.19, 880 * p, KALIMBA, 0.1, o); e.struck(t + 0.19, 1760 * p, GLASS, 0.018, o) },
  amiss(e, t, o, p) { e.struck(t, 247 * p, WOOD, 0.13, o); e.struck(t + 0.15, 185 * p, WOOD, 0.14, o); e.tone(t + 0.15, { f: 120 * p, f1: 78, d: 0.16, g: 0.08, out: o }); for (let i = 0; i < 4; i++) e.hiss(t + 0.2 + i * 0.04, { f: rnd(900, 1700), q: 3, d: 0.02, g: 0.035, out: o }) },
  solved(e, t, o, p) { e.struck(t, 150 * p, WOOD, 0.2, o); e.tone(t, { f: 98 * p, a: 0.05, hold: 0.5, d: 1.4, g: 0.09, type: 'triangle', out: o }); [[62, 0.1], [66, 0.22], [69, 0.34], [74, 0.5], [78, 0.5], [81, 0.72]].forEach(([m, at]) => e.struck(t + at, mtof(m) * p, GLASS, 0.055, o)); e.hiss(t + 0.05, { f: 900, f1: 3000, q: 0.5, a: 0.4, d: 0.9, g: 0.04, out: o, colour: 'pink' }) },
  // Ansel's kettle: works up to a note, misses it from below (the C of the tune at home, half a semitone short), holds the wrong one with conviction, and sags.
  kettle(e, t, out, p) { const n = 1046.5 * p, whistle = (at: number, f: number, f1: number, hold: number, d: number, g: number, vib = 0) => { e.tone(t + at, { f, f1, a: 0.07, hold, d, g, vib, vr: 5.2, out }); e.tone(t + at, { f: f * 2.006, f1: f1 * 2.006, a: 0.09, hold, d, g: g * 0.13, vib: vib * 2, vr: 5.2, out }) }
    e.hiss(t, { f: 1500, f1: 3400, q: 0.6, a: 1, hold: 2.5, d: 1.1, g: 0.06, out, colour: 'pink' }); for (let i = 0; i < 16; i++) e.tone(t + rnd(0, 1.5), { f: rnd(170, 330), f1: rnd(360, 520), glide: 0.05, a: 0.005, d: 0.06, g: 0.035, out })
    whistle(0.55, n * 0.5, n * 0.93, 0.5, 0.3, 0.03, 5); whistle(1.25, n * 0.93, n * 0.976, 1, 0.16, 0.07, 11); whistle(2.5, n * 0.968, n * 0.976, 0.75, 0.16, 0.08, 17); whistle(3.42, n * 0.97, n * 0.6, 0.3, 0.6, 0.055, 9) },
  // The village bell, on the G that the belfry's bell is tuned to by hand: hum, prime, a minor third above it as bells have, fifth, octave, and the clapper. It is far off more often than near.
  bell(e, t, out, p) { const f = 196 * p; for (const [r, g, d, a] of [[0.5, 0.075, 7, 0.02], [1, 0.1, 4.6, 0.004], [1.0025, 0.05, 4.2, 0.004], [1.19, 0.055, 3.2, 0.003], [1.5, 0.026, 2.4, 0.003], [2, 0.075, 2, 0.002], [2.52, 0.018, 1.1, 0.002], [3.01, 0.016, 0.8, 0.002], [4.1, 0.008, 0.4, 0.002]]) e.tone(t, { f: f * r, a, d, g, out }); e.hiss(t, { f: 1400, q: 1, d: 0.03, g: 0.05, out, colour: 'pink' }); e.struck(t, 190, WOOD, 0.05, out) },
  gust(e, t, out, p) { e.hiss(t, { f: 320 * p, f1: 1300 * p, q: 0.6, a: 0.16, hold: 0.12, d: 0.7, g: 0.24, out, colour: 'pink' }); e.hiss(t + 0.05, { type: 'lowpass', f: 160, f1: 420, a: 0.12, hold: 0.1, d: 0.5, g: 0.2, out, colour: 'brown' }) },
  scramble(e, t, o, p) { for (const [d, g] of [[0, 1], [0.12, 0.7], [0.26, 0.85]]) { e.tone(t + d, { f: 130 * p, f1: 70, d: 0.07, g: 0.11 * g, out: o }); e.hiss(t + d, { f: 900 * p, q: 0.6, a: 0.01, d: 0.1, g: 0.13 * g, out: o, colour: 'pink' }) } },
  letter(e, t, o, p) { e.struck(t, 520 * p, [[1, 1, 0.12], [2.7, 0.5, 0.07]], 0.07, o); e.struck(t + 0.16, 430 * p, [[1, 1, 0.1], [2.7, 0.5, 0.06]], 0.06, o); for (let i = 0; i < 7; i++) e.hiss(t + 0.4 + rnd(0, 0.35), { f: rnd(2400, 4200), q: 1.2, a: 0.01, d: 0.05, g: 0.04, out: o }) },
  // The part goes home, and the tune agrees: a fourth, up to the note the valley rests on.
  done(e, t, o, p) { e.struck(t, 196 * p, WOOD, 0.1, o); e.struck(t + 0.09, 440 * p, KALIMBA, 0.085, o); e.struck(t + 0.24, 587.3 * p, KALIMBA, 0.1, o); e.struck(t + 0.24, 1174.7 * p, GLASS, 0.014, o) },
  pin(e, t, o, p) { e.struck(t + 0.07, 340 * p, WOOD, 0.13, o); e.hiss(t + 0.07, { f: 1900, q: 0.9, d: 0.02, g: 0.06, out: o }) },
  'wagon-bell'(e, t, o, p) { e.struck(t, 880 * p, [[1, 1, 1.4], [2.66, 0.25, 0.5]], 0.09, o); e.struck(t + 0.42, 880 * p, [[1, 1, 1.2], [2.66, 0.2, 0.4]], 0.04, o) },
  harness(e, t, o, p) { for (let i = 0; i < 5; i++) e.struck(t + rnd(0, 0.22), rnd(2300, 2900) * p, COIN, 0.014, o) },
  'ice-drop'(e, t, o, p) { e.struck(t, 2200 * p * rnd(0.97, 1.03), GLASS, 0.05, o); e.struck(t + 0.09, 2300 * p, GLASS, 0.025, o) },
  'ice-crack'(e, t, o, p) { e.hiss(t, { f: 2400 * p, q: 1.2, a: 0.001, d: 0.02, g: 0.2, out: o }); e.struck(t + 0.4, 2200 * p, GLASS, 0.014, o) },
  'glass-set'(e, t, o, p) { e.struck(t, 300 * p, WOOD, 0.09, o); e.struck(t, 1250 * p, [[1, 1, 0.09], [2.4, 0.4, 0.05]], 0.03, o) },
  'glass-slide'(e, t, o, p) { e.hiss(t, { type: 'bandpass', f: 520 * p, f1: 380 * p, q: 0.9, a: 0.12, d: 0.7, g: 0.11, out: o, colour: 'pink' }); e.hiss(t + 0.02, { type: 'bandpass', f: 1700 * p, f1: 1300 * p, q: 3, a: 0.15, d: 0.55, g: 0.03, out: o, colour: 'pink' }) },
  /** air over the rim with the drink in it, and a breath of thanks */
  sip(e, t, o, p) { e.hiss(t, { type: 'bandpass', f: 1500 * p, f1: 3000 * p, q: 2.2, a: 0.05, d: 0.2, g: 0.22, out: o, colour: 'pink' }); for (let i = 0; i < 4; i++) { const f = rnd(600, 900) * p; e.tone(t + 0.05 + i * 0.045, { f, f1: f * 1.5, glide: 0.02, a: 0.003, d: 0.03, g: 0.026, out: o }) } e.hiss(t + 0.62, { type: 'bandpass', f: 900 * p, f1: 520 * p, q: 0.7, a: 0.14, d: 0.5, g: 0.12, out: o, colour: 'pink' }) },
  beans(e, t, o, p) { for (let i = 0; i < 26; i++) e.struck(t + 1.1 * Math.sqrt(Math.random()) * 0.95, rnd(900, 1700) * p, [[1, 1, 0.03], [2.3, 0.4, 0.02]], 0.03, o) },
  rope(e, t, o, p) { for (let i = 0; i < 9; i++) e.tone(t + i * rnd(0.035, 0.05), { f: 190 * p * (1 + i * 0.02), f1: 150 * p, glide: 0.02, type: 'triangle', a: 0.003, d: 0.03, g: 0.03 * Math.sin((i + 1) / 10 * Math.PI), out: o }) },
  /** A shooting star: two far glass notes, the second a fourth lower, and hardly there. */
  /** All well? Large, warm glass, and it stops on the note that waits. */
  ask(e, t, o, p) { ASK.forEach(([m, at], i) => { const f = mtof(m) * p, last = i === 3; e.tone(t + at, { f, a: 0.09, hold: last ? 0.7 : 0.2, d: last ? 2.4 : 0.9, g: 0.075, out: o }); e.tone(t + at, { f: f * 2.003, a: 0.14, hold: 0.1, d: last ? 1.6 : 0.6, g: 0.018, out: o }); e.struck(t + at, f * 2, GLASS, 0.022, o) }) },
  /** The same four from somebody with a lantern and no practice: an octave up, small, uneven, and a breath before the third. */
  answer(e, t, o, p) { ASK.forEach(([m, at], i) => { const f = mtof(m + 12) * p, a = t + at * 1.12 + [0, 0.05, 0.3, 0.22][i]; e.struck(a, f, KALIMBA, i === 2 ? 0.05 : 0.075, o); e.tone(a, { f: f * (i === 2 ? 0.996 : 1), a: 0.03, d: i === 3 ? 1.5 : 0.7, g: 0.026, vib: 4, vr: 4.5, out: o }) }) },
  'mirror-wake'(e, t, o, p) { // bronze takes a breath, the panes ring one after another from the rim to the heart, and the moon is in it
    e.hiss(t, { type: 'lowpass', f: 160, f1: 900, q: 0.4, a: 3, hold: 0.5, d: 3.5, g: 0.16, out: o, colour: 'pink' }); for (const [f, at, g] of [[73.4, 0, 0.13], [110, 1, 0.09], [146.8, 2, 0.07]]) e.tone(t + at, { f: f * p, a: 2.2, hold: 1.6, d: 4, g, type: 'triangle', out: o })
    for (let i = 0; i < 14; i++) e.struck(t + 0.8 + i * 0.27, 293.7 * p * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12), GLASS, 0.03 - i * 0.0011, o); [62, 69, 74, 78, 81].forEach((m, i) => e.tone(t + 4.7 + i * 0.05, { f: mtof(m) * p, a: 0.5, hold: 0.8, d: 3.4, g: 0.034, out: o })) },
  'sea-in'(e, t, o, p) { e.hiss(t, { type: 'lowpass', f: 200, f1: 700, q: 0.4, a: 5, hold: 1, d: 6, g: 0.2, out: o, colour: 'brown' }); for (let i = 0; i < 26; i++) { const f = rnd(420, 1300) * p; e.tone(t + 5 + Math.random() * 6, { f, f1: f * 1.4, glide: 0.04, a: 0.004, d: 0.06, g: rnd(0.004, 0.016), out: o }) } },
  crab(e, t, o, p) { for (let i = 0, a = 0; i < 9; i++) { a += rnd(0.028, 0.055); e.hiss(t + a, { f: rnd(1500, 2600) * p, q: 2.2, a: 0.001, d: 0.018, g: rnd(0.16, 0.34), out: o, colour: 'pink' }) } },
  'crab-take'(e, t, o, p) { for (const d of [0, 0.09]) e.struck(t + d, 880 * rnd(0.97, 1.03) * p, STONE, 0.05, o); e.struck(t + 0.2, 1174.7 * p, GLASS, 0.02, o) },
  /** claws, dimmest to brightest, and a pleased one at the end */
  'crab-row'(e, t, o, p) { for (let i = 0; i < 6; i++) { e.struck(t + i * 0.13, 587.3 * p * 2 ** (PENTA[i] / 12), STONE, 0.05, o); e.struck(t + i * 0.13, 587.3 * p * 2 ** (PENTA[i] / 12), KALIMBA, 0.02, o) } for (const d of [0.95, 1.06]) e.struck(t + d, 1174.7 * p, STONE, 0.045, o) },
  dough(e, t, o, p) { const k = rnd(0.9, 1.1) * p; e.tone(t, { f: 120 * k, f1: 74, a: 0.03, d: 0.16, g: 0.16, out: o }); e.hiss(t, { type: 'lowpass', f: 700 * k, f1: 260, q: 0.6, a: 0.05, d: 0.17, g: 0.17, out: o, colour: 'pink' }); if (Math.random() < 0.4) e.tone(t + rnd(0.1, 0.18), { f: 260 * k, f1: 420 * k, glide: 0.03, a: 0.004, d: 0.035, g: 0.03, out: o }) },
  dent(e, t, o, p) { const k = rnd(0.9, 1.12) * p; e.tone(t, { f: 190 * k, f1: 92, a: 0.008, d: 0.1, g: 0.17, out: o }); e.hiss(t, { type: 'lowpass', f: 900, f1: 380, q: 0.6, a: 0.012, d: 0.1, g: 0.11, out: o, colour: 'pink' }); e.tone(t + 0.13, { f: 310 * k, f1: 520 * k, glide: 0.035, a: 0.004, d: 0.045, g: 0.055, out: o }); e.tone(t + 0.19, { f: 420 * k, f1: 640 * k, glide: 0.03, a: 0.003, d: 0.03, g: 0.022, out: o }) },
  oil(e, t, o, p) { for (let i = 0; i < 16; i++) { const f = rnd(260, 520) * p; e.tone(t + i * 0.065 + rnd(0, 0.03), { f, f1: f * 1.3, glide: 0.05, a: 0.01, d: 0.07, g: 0.06 * Math.sin((i + 1) / 17 * Math.PI), out: o }) } e.hiss(t, { type: 'lowpass', f: 900, q: 0.5, a: 0.2, hold: 0.5, d: 0.5, g: 0.07, out: o, colour: 'pink' }) },
  /** It sings when it meets the cold: thick at first, then one here and one there. */
  crust(e, t, o, p) { e.hiss(t, { f: 700 * p, f1: 1500, q: 0.7, a: 0.03, d: 0.2, g: 0.09, out: o, colour: 'pink' }); for (let i = 0; i < 44; i++) e.hiss(t + 0.08 + Math.random() ** 2.1 * 3.6, { f: rnd(1300, 4200) * p, q: rnd(2, 7), a: 0.001, d: rnd(0.005, 0.016), g: rnd(0.14, 0.65), out: o }) },
  'step-sand'(e, t, o, p) { const k = rnd(0.88, 1.12) * p; e.hiss(t, { f: 1300 * k, f1: 700, q: 0.5, a: 0.03, d: 0.13, g: 0.1, out: o, colour: 'pink' }); e.tone(t, { f: 96 * k, f1: 60, a: 0.01, d: 0.08, g: 0.07, out: o }) },
  'step-snow'(e, t, o, p) { const k = rnd(0.9, 1.1) * p; for (let i = 0; i < 9; i++) e.hiss(t + i * 0.017, { f: rnd(700, 1500) * k, q: 2, a: 0.003, d: 0.024, g: 0.3, out: o, colour: 'pink' }) },
  handbell(e, t, o, p) { [0.09, 0.06, 0.045].forEach((g, i) => e.struck(t + i * 0.31, 659.3 * p, [[1, 1, 0.7], [2.66, 0.2, 0.25]], g, o)) },
  lark(e, t, o, p) { let x = t; const end = t + rnd(1.5, 2.1); while (x < end) { // it says each thing three to eight times, then thinks of another
    const f = rnd(2500, 4300) * p, n = 3 + Math.floor(Math.random() * 6), d = rnd(0.045, 0.095), up = pick([0.8, 0.9, 1.15, 1.25]), g = rnd(0.028, 0.045)
    for (let i = 0; i < n && x < end; i++) { e.tone(x, { f, f1: f * up, glide: d * 0.75, a: d * 0.22, hold: d * 0.3, d: d * 0.4, g: g * rnd(0.8, 1), out: o }); x += d } x += rnd(0.01, 0.06) } },
  'snow-spray'(e, t, o, p) { e.hiss(t, { f: 2100 * p, f1: 1000, q: 0.45, a: 0.05, d: 0.5, g: 0.26, out: o, colour: 'pink' }); for (let i = 0; i < 10; i++) e.hiss(t + 0.12 + Math.random() ** 1.4 * 0.5, { f: rnd(1300, 2700) * p, q: 2, a: 0.002, d: 0.02, g: rnd(0.03, 0.08), out: o, colour: 'pink' }) },
  'snow-land'(e, t, o, p) { e.tone(t, { f: 88 * p, f1: 44, d: 0.16, g: 0.2, out: o }); e.hiss(t, { type: 'lowpass', f: 1100 * p, f1: 300, q: 0.5, a: 0.015, d: 0.3, g: 0.24, out: o, colour: 'pink' }) },
  'skate-push'(e, t, o, p) { const k = rnd(0.92, 1.08) * p; e.hiss(t, { f: 1500 * k, f1: 2700 * k, q: 2.4, a: 0.12, d: 0.26, g: 0.5, out: o, colour: 'pink' }); e.tone(t, { f: 150 * k, f1: 96, a: 0.03, d: 0.16, g: 0.05, out: o }) },
  'chair-bar'(e, t, o, p) { for (const [x, g] of [[0, 1], [0.11, 0.45]]) { e.struck(t + x, 311 * p, [[1, 1, 0.22], [2.31, 0.4, 0.14], [3.9, 0.12, 0.07]], 0.07 * g, o); e.hiss(t + x, { type: 'lowpass', f: 900, q: 0.7, d: 0.05, g: 0.16 * g, out: o, colour: 'pink' }) } },
  /** High notes run through a sheet of ice faster than low ones: from far away a crack arrives as a falling whistle. */
  'ice-sing'(e, t, o, p) { const n = 1 + Math.floor(Math.random() * 3); let x = t; for (let i = 0; i < n; i++) { const k = rnd(0.8, 1.2) * p, g = 0.06 * (i ? rnd(0.3, 0.7) : 1), f = 1900 * k; e.tone(x, { f, f1: 170 * k, glide: 0.34, a: 0.004, hold: 0.06, d: 0.6, g, out: o }); e.tone(x + 0.012, { f: f * 0.62, f1: 112 * k, glide: 0.42, a: 0.01, hold: 0.08, d: 0.9, g: g * 0.8, out: o }); x += rnd(0.3, 0.9) } },
  'sand-scoop'(e, t, o, p) { const k = rnd(0.9, 1.1) * p; e.hiss(t, { f: 620 * k, f1: 1250 * k, q: 0.7, a: 0.07, d: 0.22, g: 0.24, out: o, colour: 'pink' }); for (let i = 0; i < 7; i++) e.hiss(t + 0.06 + Math.random() * 0.24, { f: rnd(700, 1700) * k, q: 1.6, a: 0.002, d: 0.022, g: rnd(0.05, 0.12), out: o, colour: 'pink' }) },
  'sand-pat'(e, t, o, p) { const k = rnd(0.93, 1.07) * p; e.tone(t, { f: 145 * k, f1: 78, a: 0.004, d: 0.09, g: 0.22, out: o }); e.hiss(t, { type: 'lowpass', f: 850 * k, f1: 350, q: 0.6, a: 0.003, d: 0.07, g: 0.26, out: o, colour: 'pink' }) },
  'sand-turn'(e, t, o, p) { e.hiss(t, { type: 'lowpass', f: 950 * p, f1: 420, q: 0.6, a: 0.06, d: 0.24, g: 0.2, out: o, colour: 'pink' }); e.tone(t + 0.2, { f: 92 * p, f1: 58, d: 0.14, g: 0.17, out: o }); for (const [x, g] of [[0.55, 1], [0.74, 0.8], [0.92, 0.9]]) e.struck(t + x, 268 * p, [[1, 1, 0.1], [1.72, 0.45, 0.06], [2.9, 0.12, 0.03]], 0.11 * g, o) },
  'sand-lift'(e, t, o, p) { e.hiss(t, { type: 'lowpass', f: 330 * p, f1: 1500 * p, q: 0.8, a: 0.22, d: 0.2, g: 0.19, out: o, colour: 'pink' }); e.tone(t + 0.36, { f: 170 * p, f1: 330 * p, glide: 0.06, a: 0.006, d: 0.09, g: 0.12, out: o }) },
  'sand-carve'(e, t, o, p) { const k = rnd(0.9, 1.1) * p; e.hiss(t, { f: 1500 * k, f1: 1150 * k, q: 1.1, a: 0.06, hold: 0.08, d: 0.2, g: 0.17, out: o, colour: 'pink' }); for (let i = 0; i < 8; i++) e.hiss(t + 0.03 + i * 0.033 * rnd(0.8, 1.2), { f: rnd(1000, 2200) * k, q: 2, a: 0.002, d: 0.014, g: rnd(0.04, 0.1), out: o, colour: 'pink' }) },
  turf(e, t, o, p) { leafy(e, t, o, 14, 0.35, 0.07, 1300 * p); e.hiss(t, { type: 'lowpass', f: 900 * p, f1: 350, q: 0.6, a: 0.05, d: 0.3, g: 0.17, out: o, colour: 'pink' }) },
  'turf-land'(e, t, o, p) { e.tone(t, { f: 95 * p, f1: 46, d: 0.16, g: 0.26, out: o }); e.hiss(t, { type: 'lowpass', f: 520 * p, f1: 220, q: 0.6, a: 0.008, d: 0.14, g: 0.16, out: o, colour: 'pink' }) },
  bleat(e, t, o, p) { e.tone(t, { f: 300 * p, f1: 235 * p, a: 0.05, hold: 0.25, d: 0.25, g: 0.1, type: 'triangle', vib: 16, vr: 11, out: o }) },
  star(e, t, o, p) { e.struck(t, 1174.7 * p, GLASS, 0.016, o); e.struck(t + 0.16, 880 * p, GLASS, 0.011, o); e.hiss(t, { type: 'bandpass', f: 5200, f1: 2600, q: 2, a: 0.12, d: 0.7, g: 0.008, out: o, colour: 'pink' }) },
  lamp(e, t, o, p) { e.hiss(t, { type: 'lowpass', f: 900, f1: 300, a: 0.05, d: 0.35, g: 0.12, out: o, colour: 'pink' }); e.struck(t + 0.3, 880 * p, GLASS, 0.02, o) },
  cast(e, t, o, p) { e.hiss(t, { f: 420 * p, f1: 1900 * p, q: 1.1, a: 0.09, d: 0.1, g: 0.2, out: o, colour: 'pink' }); e.hiss(t + 0.12, { f: 2600, f1: 1500, q: 0.7, a: 0.08, hold: 0.25, d: 0.3, g: 0.035, out: o }) },
  plop(e, t, o, p) { e.tone(t, { f: 230 * p, f1: 460 * p, glide: 0.07, a: 0.004, d: 0.09, g: 0.12, out: o }); e.hiss(t, { type: 'lowpass', f: 900, a: 0.005, d: 0.1, g: 0.06, out: o, colour: 'pink' }) },
  nibble(e, t, o, p) { e.struck(t, 620 * p, WOOD, 0.028, o); if (Math.random() < 0.5) e.struck(t + rnd(0.08, 0.14), 590 * p, WOOD, 0.018, o) },
  // Round and hollow, and lower than anything else here, so it is known at once.
  bite(e, t, o, p) { e.tone(t, { f: 120 * p, f1: 330 * p, glide: 0.13, a: 0.008, hold: 0.04, d: 0.16, g: 0.34, out: o }); e.tone(t + 0.02, { f: 240 * p, f1: 640 * p, glide: 0.12, a: 0.01, d: 0.13, g: 0.1, out: o }); e.tone(t + 0.21, { f: 150 * p, f1: 250 * p, glide: 0.08, a: 0.006, d: 0.12, g: 0.17, out: o }); e.hiss(t, { type: 'lowpass', f: 500, a: 0.02, d: 0.3, g: 0.12, out: o, colour: 'brown' }) },
  'fish-out'(e, t, o, p) { RECIPES.splash(e, t, o, p); for (const d of [0.55, 0.8, 1.15]) e.tone(t + d, { f: rnd(700, 1100) * p, f1: 1500, glide: 0.03, a: 0.003, d: 0.05, g: 0.03, out: o }) },
  'fish-in'(e, t, o, p) { e.tone(t + 0.05, { f: 360 * p, f1: 150 * p, glide: 0.14, a: 0.01, d: 0.16, g: 0.11, out: o }); for (let i = 0; i < 4; i++) { const f = rnd(500, 900) * p; e.tone(t + rnd(0.25, 0.7), { f, f1: f * 1.4, glide: 0.03, a: 0.003, d: 0.05, g: 0.018, out: o }) } },
  /** The little bell of a kitchen timer. */
  ting(e, t, o, p) { e.struck(t, 1760 * p, [[1, 1, 0.9], [2.4, 0.3, 0.5], [4.1, 0.1, 0.2]], 0.07, o) },
  cup(e, t, o, p) { e.struck(t, 1350 * p * rnd(0.95, 1.05), [[1, 1, 0.12], [2.3, 0.4, 0.07], [3.9, 0.15, 0.04]], 0.08, o); e.struck(t + 0.05, 1290 * p, [[1, 1, 0.08]], 0.03, o) },
  // Coffee under a tamper: a soft weight, and the grains giving way.
  tamp(e, t, o, p) { e.tone(t, { f: 130 * p, f1: 78, d: 0.12, g: 0.2, out: o }); e.hiss(t, { f: 1700 * p, f1: 800, q: 0.7, a: 0.03, d: 0.2, g: 0.12, out: o, colour: 'pink' }); for (let i = 0; i < 8; i++) e.hiss(t + rnd(0.01, 0.2), { f: rnd(2200, 4200), q: 3, d: 0.012, g: rnd(0.01, 0.035), out: o }) },
  collect(e, t, out, p) { const o = e.place(0, 1.25, 0, out); e.struck(t, 587 * p, KALIMBA, 0.095, o); e.struck(t + 0.045, 587 * 2 * p, KALIMBA, 0.028, o); e.tone(t, { f: 290 * p, f1: 587 * p, glide: 0.035, d: 0.05, g: 0.05, out: o }) },
}
const VOWEL: Record<string, [number, number]> = { a: [820, 1350], e: [520, 1850], i: [360, 2200], o: [480, 920], u: [370, 800], y: [380, 1900] }
/** One syllable: a small throat and two mouth resonances. */
/** One held note, for puzzles that sing and for people who hum: glass, stone, a closed mouth, or an old record through a horn. */
export function sing(e: Engine, t: number, f: number, len: number, vol: number, kind: 'glass' | 'stone' | 'hum' | 'record') {
  const pass = (type: BiquadFilterType, hz: number, q: number, to: AudioNode, gain = 0) => { const b = e.ac.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.Q.value = q; b.gain.value = gain; b.connect(to); return b }
  if (kind === 'hum') { // next to you, not in the hall; the lips are shut, so little is left above the second harmonic
    const o = e.place(0, 1, 0.14, e.effects), m = pass('lowpass', Math.max(460, f * 1.7), 0.6, o)
    e.tone(t, { f: f * 0.965, f1: f, glide: 0.07, a: 0.045, hold: len * 0.5, d: len * 0.35, g: vol * 0.17, type: 'sawtooth', vib: len > 0.45 ? f * 0.009 : 0, vr: 5.1, out: m })
    e.hiss(t, { f: 700, q: 0.7, a: 0.04, hold: len * 0.3, d: len * 0.35, g: vol * 0.012, out: o, colour: 'pink' }); return
  }
  if (kind === 'record') { // the turntable is not quite steady, and it is the same turntable for every note
    const o = e.place(0, 1, 0.16, e.effects), horn = pass('highpass', 300, 0.7, pass('peaking', 1100, 1, pass('lowpass', 3000, 0.7, o), 6)), at = (x: number) => 1 + 0.0045 * Math.sin(x * 7.4) + 0.002 * Math.sin(x * 3.1)
    for (const [m, g] of [[1, 1], [2, 0.5], [3, 0.3], [4, 0.14], [5, 0.07]]) e.tone(t, { f: f * m * at(t), f1: f * m * at(t + len), glide: len, a: 0.02, hold: len * 0.35, d: len * 0.5, g: vol * 0.085 * g, out: horn })
    e.hiss(t, { f: 2200, q: 0.5, a: 0.12, hold: len * 0.8, d: 0.35, g: vol * 0.014, out: o, colour: 'pink' })
    for (let n = Math.random() * 3 * len + 0.5 | 0; n > 0; n--) e.hiss(t + Math.random() * len, { f: rnd(1500, 3200), q: 1.2, a: 0.0008, d: 0.006, g: vol * rnd(0.03, 0.12), out: o }); return
  }
  const o = e.place(0, 1, 1, e.effects); for (const [m, g] of kind === 'glass' ? [[1, 1], [2.76, 0.32], [5.4, 0.1]] : [[1, 1], [2, 0.4], [3.01, 0.16], [0.5, 0.5]]) e.tone(t, { f: f * m, a: kind === 'stone' ? 0.06 : 0.008, d: len * 0.64, g: vol * 0.16 * g, out: o })
}
export function voice(e: Engine, t: number, out: AudioNode, f: number, d: number, v: string, g: number, bend: number, rough = 0.3, breath = 0.1) {
  const ac = e.ac, s = ac.createOscillator(), s2 = ac.createOscillator(), env = ac.createGain(), mix = ac.createGain(), mg = ac.createGain(), [f1, f2] = VOWEL[v] ?? VOWEL.a, sc = Math.min(1.35, Math.max(0.85, (f / 280) ** 0.4))
  s.type = 'triangle'; s2.type = 'sawtooth'; mg.gain.value = rough; for (const o of [s, s2]) { o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f * (1.03 + bend * 0.5), t + d * 0.35); o.frequency.linearRampToValueAtTime(f * (0.96 + bend), t + d) }
  s.connect(mix); s2.connect(mg).connect(mix); if (breath) e.hiss(t, { f: f2 * sc, q: 1.5, a: 0.01, d, g: g * breath, out })
  for (const [ff, q, k] of [[f1 * sc, 3, 1], [f2 * sc, 5, 0.42], [f, 1, 0.55]]) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; bg.gain.value = k; mix.connect(b).connect(bg).connect(env) }
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(g, t + 0.014); env.gain.setTargetAtTime(g * 0.65, t + 0.02, d * 0.3); env.gain.setTargetAtTime(0, t + d * 0.72, 0.016); env.connect(out); s.start(t); s2.start(t); s.stop(t + d + 0.12); s2.stop(t + d + 0.12)
}
/** Reads a clause aloud in nonsense, at the pace the text appears. The same seed always sounds like the same person. */
export function babble(e: Engine, t: number, out: AudioNode, seed: number, text: string) {
  const r = (n: number) => ((Math.imul(seed ^ (n * 0x9e3779b1), 0x85ebca6b) >>> 8) & 0xffff) / 0xffff, base = 165 * 2 ** (r(1) * 1.55), lilt = 0.05 + r(2) * 0.13, rough = 0.12 + r(3) * 0.45, breath = 0.04 + r(4) * 0.2, len = 0.075 + r(5) * 0.045
  const syl = [...text.toLowerCase().matchAll(/[aeiouy]+/g)], ask = text.trim().endsWith('?'); let last = -1
  syl.forEach((m, i) => { const at = m.index! * 0.021; if (at - last < 0.1) return; last = at; const u = i / Math.max(1, syl.length - 1), arc = ask ? 0.94 + u * u * 0.3 : 1.1 - u * 0.2; voice(e, t + at + rnd(0, 0.012), out, base * arc * (1 + Math.sin(i * 2.4 + seed) * lilt + rnd(-0.02, 0.02)), len * (i === syl.length - 1 ? 1.5 : 1), m[0][0], 0.2, ask && u > 0.8 ? 0.16 : -0.05, rough, breath) })
}
