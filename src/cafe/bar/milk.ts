import * as THREE from 'three'
const S = THREE.MathUtils.smoothstep
/** A jug of milk under the steam. Air goes in while the tip is at the surface; deep and a little off the middle, it turns and the bubbles fold away. */
export class JugMilk {
  /** degrees */ temp = 6; /** 0 none .. 0.5 silk .. 1 stiff */ air = 0; /** 0 fine as paint .. 1 dishwater */ coarse = 0; /** how fast it turns, 0..1 */ whirl = 0; /** how loudly it tears, spits */ tear = 0; spit = 0; t = 0
  /** How far the surface has risen, in jug units. */ get rise() { return 0.02 + 0.36 * Math.min(1, this.air) }
  /** depth: of the tip under the surface; off: how far from the middle, 0..1 */
  step(dt: number, on: boolean, depth: number, off: number) {
    const at = on ? S(depth, -0.03, 0.01) * (1 - S(depth, 0.09, 0.17)) : 0, over = on ? 1 - S(depth, -0.05, -0.01) : 0, deep = on ? S(depth, 0.09, 0.19) * (1 - 0.6 * S(depth, 0.5, 0.75)) : 0
    this.tear = at; this.spit = over; if (on) { this.t += dt; this.temp += dt * 5.6 * (1 - over * 0.7) }
    const warm = S(this.temp, 34, 50); this.air = Math.min(1, this.air + dt * at * L(0.16, 0.10, warm)); this.coarse += dt * (at * L(0.10, 0.42, warm) + over * 0.8); this.whirl += (deep * S(off, 0.05, 0.4) - this.whirl) * Math.min(1, dt * 2.2)
    this.coarse = Math.min(1, this.coarse) * Math.exp(-dt * (this.whirl * 0.75 + 0.03))
  }
  get gloss() { return S(this.air, 0.12, 0.4) * (1 - S(this.coarse, 0.08, 0.45)) }
}
const L = (a: number, b: number, k: number) => a + (b - a) * k
/** What came out, in words. */
export function milkOf(m: JugMilk): [string, string] {
  if (m.temp < 34) return ['Cool milk', 'Barely introduced to the steam. It will make a quiet, pale sort of coffee.']
  if (m.temp > 72) return ['Very hot milk', 'It smells a little of toast. Somebody with cold paws will thank you. Stop sooner for sweeter.']
  if (m.coarse > 0.4) return ['Bubbles', 'More bath than milk. They crackle on top, which some people like. Let the tip sink deeper afterwards, and they fold away.']
  if (m.air < 0.16) return ['Thin and warm', 'It hardly grew. Next time, keep the tip just under the surface for longer, where it whispers.']
  if (m.air > 0.78) return ['A cloud', 'It stands up by itself. Good for hills and moons.']
  return m.air > 0.6 ? ['Velvet', 'Thick and slow. The shapes will come out round.'] : ['Silk', 'It shines like wet paint and moves all in one piece.']
}
