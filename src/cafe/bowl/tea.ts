import * as THREE from 'three'
const S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp
export const F = 64
/** Powder and water in a bowl. Foam lives on a small grid, because it appears where the whisk has been. Places are -1..1 across the surface. */
export class Tea {
  /** grams in the bowl, millilitres, degrees the water went in at, grams of it that went in as lumps */ powder = 0; water = 0; heat = 78; lumps = 0
  /** 0 powder on water .. 1 all one colour */ mixed = 0; /** 0 fine .. 1 big bubbles */ coarse = 1; foam = new Float32Array(F * F); /** how hard it is being whisked now, 0..1 */ work = 0; /** changes of direction a second */ beat = 0; t = 0
  private dx = 0; private dy = 0
  /** grams to a millilitre: under .045 thin, over .07 thick enough to knead */ get thick() { return S(this.powder / Math.max(8, this.water), 0.045, 0.085) }
  get cover() { let s = 0, n = 0; for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) if (Math.hypot(i - 31.5, j - 31.5) < 30) { s += Math.min(1, this.foam[j * F + i]); n++ } return s / n }
  /** The whisk moves from a to b in dt. Quick strokes there and back beat air in; circles only stir. */
  whisk(dt: number, ax: number, ay: number, bx: number, by: number) {
    this.t += dt; const vx = (bx - ax) / dt, vy = (by - ay) / dt, v = Math.hypot(vx, vy); if (v > 0.4) { const d = (vx * this.dx + vy * this.dy) / Math.max(1e-3, v * Math.hypot(this.dx, this.dy)); if (d < -0.3) { this.beat += 1; this.dx = vx; this.dy = vy } const k = Math.min(1, dt * 13); this.dx += (vx - this.dx) * k; this.dy += (vy - this.dy) * k } this.beat *= Math.exp(-dt * 1.3)
    const e = S(v, 0.6, 3.2) * L(0.22, 1, S(this.beat, 0.8, 3.2)); this.work += (e - this.work) * Math.min(1, dt * 7); this.mixed = Math.min(1, this.mixed + v * dt * 0.11); this.lumps *= Math.exp(-v * dt * 0.05)
    const most = L(1.15, 0.22, this.thick), f = this.foam, l = Math.max(1e-4, Math.hypot(bx - ax, by - ay)); for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const x = (i - 31.5) / 31, y = (j - 31.5) / 31, u = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))), d = Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u); if (d < 0.75) { const k = j * F + i; f[k] += Math.max(0, most - f[k]) * Math.exp(-((d / 0.34) ** 2)) * e * dt * 1.7 } }
    this.spread(dt * (2 + v * 1.6)); const c = this.cover; this.coarse += dt * (S(c, 0.2, 0.5) * -0.24 * e * this.coarse - 0.02 * this.coarse)
  }
  private spread(k: number) { const f = this.foam, a = Math.min(0.2, k); for (let j = 1; j < F - 1; j++) for (let i = 1; i < F - 1; i++) { const q = j * F + i; if (Math.hypot(i - 31.5, j - 31.5) > 31) continue; const at = (x: number, y: number) => Math.hypot(x - 31.5, y - 31.5) > 31 ? f[q] : f[y * F + x]; /* the wall gives nothing and takes nothing */ f[q] += (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1) - 4 * f[q]) * a * 0.5 } }
  /** Left alone, the foam closes over whatever the whisk missed. */
  rest(dt: number) { for (let i = 0; i < 3; i++) this.spread(Math.min(0.2, dt * 9)) }
}
/** What is in the bowl, in words. */
export function teaOf(t: Tea): [string, string] {
  const c = t.cover; if (t.mixed < 0.35) return ['Powder and water', 'They have been introduced, but have not spoken.']
  if (t.heat > 90) return ['A strong opinion', 'Water straight off the boil brings out everything the leaf was cross about. Bitter, and wide awake.']
  if (t.thick > 0.6) return ['Thick tea', 'Slow as paint and as green. You drink it in three sips and then sit very still.']
  if (t.lumps > 0.35) return ['Tea with surprises', 'A few lumps got through. They burst like small green weather.']
  if (c < 0.3) return ['Still water', 'Clear and dark, with hardly a bubble. Some schools insist on it.']
  if (t.coarse > 0.45) return ['Pond foam', 'Big bubbles, all looking about. Quicker, smaller strokes would talk them down.']
  return t.heat < 66 ? ['Sweet and quiet', 'Cool water kept the bitterness asleep. It tastes of peas and cream.'] : ['Fine foam', 'Pale green and close as velvet. Grass, then chestnut, then a long green silence.']
}
