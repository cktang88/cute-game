/**
 * One espresso, as numbers. Real proportions (about 18 g in, 36 g out, 25 to 30 seconds), told three times faster.
 * Nothing here is a score: it says how the water ran, what colour it was, and what the cup tastes of.
 */
export interface Puck { /** 0 coarse .. 1 fine */ grind: number; /** grams in the basket */ dose: number; /** 0 heaped to one side .. 1 level */ level: number; /** 0 loose .. 1 leaned on with the whole animal */ tamp: number; /** 0 light .. 1 dark */ roast: number }
export const IDEAL: Puck = { grind: 0.55, dose: 18, level: 1, tamp: 0.65, roast: 0.5 }
/** Seconds of real coffee time per second at the counter. */
export const HASTE = 3
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export class Shot {
  /** coffee seconds since the lever */ t = 0; /** grams in the cup */ out = 0; /** grams per coffee second, now */ flow = 0
  /** share of the coffee's weight now in the cup; about 0.19 is sweet */ taken = 0
  readonly resist: number; readonly channel: number; private p: Puck
  constructor(p: Puck) {
    this.p = p; this.channel = clamp((1 - p.level) * 0.8 + (p.tamp < 0.25 ? (0.25 - p.tamp) * 1.2 : 0))
    this.resist = Math.exp((p.grind - 0.55) * 4.2) * Math.pow(p.dose / 18, 2.2) * (0.72 + 0.43 * p.tamp) * (1 - 0.45 * this.channel)
  }
  /** 0..1: how pale the stream has gone */ get blond() { return smooth(this.taken + this.channel * 0.05, 0.135, 0.245) }
  /** 0 nothing yet, up to 0.5 separate drops, 1 a steady tail */ get thread() { return smooth(this.flow, 0.05, 0.9) }
  /** Seconds before the first drop: the puck has to swell first. */ get wait() { return 4.5 * Math.sqrt(this.resist) }
  step(dt: number) {
    this.t += dt * HASTE; const run = this.t - this.wait; if (run <= 0) return
    // the puck gives way as it is washed out
    const open = 1 + 1.1 * smooth(this.taken, 0.08, 0.26); this.flow = 1.62 / this.resist * smooth(run, 0, 5) * open; const g = this.flow * dt * HASTE; this.out += g
    // finer coffee and slower water take more; channels let most of the water past
    const reach = (0.225 + 0.055 * this.p.grind + 0.03 * (this.p.roast - 0.5)) * (1 - 0.35 * this.channel), slow = clamp(1.25 / Math.max(0.25, this.flow), 0.35, 2)
    this.taken += (reach - this.taken) * (1 - Math.exp(-g / this.p.dose * 0.78 * Math.pow(slow, 0.45)))
  }
  /** -1 sharp .. 0 sweet .. 1 bitter */ get balance() { return clamp((this.taken - 0.192) / 0.05 + (this.p.roast - 0.5) * 0.5, -1, 1) }
  /** -1 thin .. 0 .. 1 heavy */ get body() { return clamp((this.p.dose / Math.max(8, this.out) - 0.5) * 2.4, -1, 1) }
  /** 0 a few bubbles .. 1 thick and hazel */ get crema() { return clamp(1.15 - Math.abs(Math.log(this.resist)) * 0.75 - this.channel * 0.5 - this.blond * 0.35, 0.08, 1) }
  /** What the cup on top of it will look like: see Made. */ get dark() { return clamp(this.balance * 0.22 + (this.p.roast - 0.5) * 0.3, -0.4, 0.4) }
}
/** In words, the way a neighbour would put it. */
export function tasteOf(s: Shot): [string, string] {
  const b = s.balance, w = s.body
  if (s.out < 12) return ['A very small coffee', 'All opinion. Gone in one go, and remembered until lunch.']
  if (s.channel > 0.4) return ['Two coffees at once', 'Sharp on the left, bitter on the right. The water found a short cut and took it.']
  if (b < -0.55) return ['Bright and sharp', w < -0.3 ? 'Thin, and sour as a green apple. It wakes you by surprise.' : 'Lemon, and a raised eyebrow. A finer grind would calm it down.']
  if (b < -0.2) return ['Bright', 'Red berries, a little sharp at the edge. Some people ask for it like this.']
  if (b > 0.6) return ['Dark and bitter', 'Burnt toast and good advice. A coarser grind would let go sooner.']
  if (b > 0.25) return ['Dark', 'Cocoa and walnut skin, with a bite at the end. Good with something sweet.']
  return w > 0.35 ? ['Round and heavy', 'Hazelnut, plum, and a long time to think about it.'] : w < -0.4 ? ['Sweet and light', 'Honey and tea. There is rather a lot of it.'] : ['Round and sweet', 'Hazelnut, then plum, then you notice the cup is empty.']
}
