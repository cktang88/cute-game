import type { Hand } from '../counter.ts'
import { C } from '../state.ts'
import { settings } from '../../core/settings.ts'
/** Somebody whose stomach turns: pictures follow one another, and none of them travels. */
export const calm = () => settings.calmCamera || settings.reducedMotion
/** A camera's place: where it stands, what it looks at. */
export interface Eye { at: [number, number, number]; to: [number, number, number]; fov?: number; /** how soft what is out of focus is */ soft?: number }
const L = (a: number, b: number, k: number) => a + (b - a) * k, three = (a: Eye['at'], b: Eye['at'], k: number): Eye['at'] => [L(a[0], b[0], k), L(a[1], b[1], k), L(a[2], b[2], k)]
export const between = (a: Eye, b: Eye, k: number): Eye => ({ at: three(a.at, b.at, k), to: three(a.to, b.to, k), fov: L(a.fov ?? 24, b.fov ?? 24, k), soft: L(a.soft ?? 0.06, b.soft ?? 0.06, k) })
/** How long a cut may be on its nth showing: whole at first, then shorter, and later only now and then. 0 leaves it out. `same`: the drink is being made again in a hurry. */
export const lengthOf = (T: number, n: number, same = false) => same && n > 0 ? 0 : n < 2 ? T : n < 5 ? T * 0.8 : n % 3 ? 0 : Math.max(0.6, T * 0.6)
/** Short looks between the steps, or in the middle of one. Any press, key or tap ends them; the work goes on underneath. */
export class Cut {
  private a: Eye | null = null; private b: Eye | null = null; private t = 0; private T = 0; private then: (() => void) | null = null; private held = true; /** 0..1 through the one that is running */ k = 0
  get on() { return this.a !== null }
  /** Takes from one of several ways to look at the same thing, a different one each time. False if it was left out this time. */
  play(name: string, T: number, ways: [Eye, Eye][], then?: () => void, same = false) { const n = C.seen[name] ?? 0, t = lengthOf(T, n, same); C.seen[name] = n + 1; if (!t) { then?.(); return false } [this.a, this.b] = ways[n % ways.length]; this.t = this.k = 0; this.T = t; this.then = then ?? null; this.held = true; return true }
  stop() { if (!this.a) return; this.a = this.b = null; const f = this.then; this.then = null; f?.() }
  /** Where the camera is now; null once it is over. */
  tick(dt: number, hand: Hand): Eye | null { if (!this.a || !this.b) return null; const press = hand.down || hand.key; if (!press) this.held = false; this.t += dt; if (press && !this.held || this.t >= this.T) { this.stop(); return null } const k = this.k = this.t / this.T; /* it is already moving when we come to it, and settles at the end */ return between(this.a, this.b, calm() ? settings.reducedMotion ? 1 : 0.95 + 0.05 * k : 1 - Math.pow(1 - k, 1.7)) }
}
