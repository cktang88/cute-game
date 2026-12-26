/**
 * THE AURORA. One for the whole world, on about one night in four, never two running; whoever spends two nights in Whitecap without it has it on the third.
 * Over Whitecap it stands overhead; from the valley and the coast it is a low glow behind the northern mountains. It lights the land (atmos.ts, 24.z and w).
 * Anybody who wants to speak of it beforehand asks `auroraTonight()`: 0 no, 1 yes, 2 a great one. The answer holds from morning on.
 */
import type { Ctx } from '../core/types.ts'
import { smooth } from './maths.ts'

const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0 }
/** Of every four nights one, wherever in the four it falls; the last of one four is never followed by the first of the next. */
const slot = (f: number) => hash(f) % 4
export const usual = (night: number) => { const f = Math.floor(night / 4), k = slot(f); return night - f * 4 === (k === 0 && slot(f - 1) === 3 ? 1 : k) }
let spent = 0, there = 0, forced = -9, at = -9, tonight = 0
export const auroraTonight = () => tonight
/** strength, how far north of overhead (in heights of the lower edge), its own slow time, what makes one night differ from the next */
export const uAur = { value: [0, 5, 0, 0] as [number, number, number, number] }
export const auroraSave = { save: () => ({ spent, forced, at }), load: (d: { spent?: number; forced?: number; at?: number }) => { spent = d.spent ?? 0; forced = d.forced ?? -9; at = d.at ?? -9 } }
/** `cap`: how much of Whitecap it is where the player stands. Gives the strength for the sky. */
export function updateAurora(ctx: Ctx, h: number, night: number, dt: number, cap: number) {
  const n = ctx.clock.day + (h < 9 ? -1 : 0)
  if (n !== at) { // a new day: did they spend the night up there, and with what luck?
    if (n === at + 1) { if (tonight) spent = 0; else if (there > 20) spent++ } at = n; there = 0
    const had = usual(n - 1) || forced === n - 1; if (spent >= 2 && !had && !usual(n)) forced = n
  }
  // an ordinary night of the calendar gives way if it would be the second running. Worked out afresh each time, so it also holds after loading
  tonight = forced === n || usual(n) && forced !== n - 1 ? hash(n * 7 + 5) % 4 === 0 ? 2 : 1 : 0
  if (cap > 0.5 && night > 0.8) there += dt
  const on = tonight ? smooth(0.7, 1, night) * (tonight === 2 ? 1.35 : 1) : 0, u = uAur.value
  u[0] = on * (0.42 + 0.58 * cap); u[1] = 5.2 - 5.0 * smooth(0, 1, cap); u[2] = ctx.uniforms.uTime.value * 0.02; u[3] = hash(n) % 97
  return on
}
export const AURORA_GLSL = /* glsl */`
uniform vec4 uAur;
float auH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float auN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(auH(i), auH(i + vec2(1., 0.)), f.x), mix(auH(i + vec2(0., 1.)), auH(i + 1.), f.x), f.y); }
/** Folded sheets of light, walked through from their lower edge upwards. n: steps; jt: 0..1, where in a step to look. */
vec3 auroraAt(vec3 d, int n, float jt){
  if (uAur.x < .005 || d.y < .02) return vec3(0.); vec3 sum = vec3(0.); vec2 e = d.xz / d.y; float T = uAur.z, S = uAur.w * 3.7, far = length(e), ds = 1.5 / float(n);
  for (int i = 0; i < n; i++){ float t = (float(i) + jt) / float(n); vec2 p = e * (1. + 1.5 * t);
    float w = (auN(vec2(p.x * .42 + S + T * .22, p.y * .30 + T * .15)) - .5) * 2.6 + (auN(vec2(p.x * 1.5 - T * .3 + S, p.y * .8 + 9.)) - .5) * .75, z = p.y + uAur.y + w;
    float wd = max(.075 + .10 * t, .8 * ds * far), k = z / wd, a = exp(-k * k); k = (z + 1.25) / wd; a += .75 * exp(-k * k); k = (z + 2.7) / wd; a += .5 * exp(-k * k); k = (z - 1.5) / wd; a += .45 * exp(-k * k); if (a < .004) continue;
    float ray = auN(vec2(p.x * 7.5 + w * 3. - T * .8, 4. + S)) * .5 + auN(vec2(p.x * 19. + w * 6. + T, 8.)) * .3; ray = mix(ray * 1.25, ray + .2 * auN(vec2(p.x * 47. + w * 9. - T, 15.)), smoothstep(5., 2., far)); // the same all the way up, so they stand as rays
    float up = exp(-t * mix(6.5, 1.7, ray)) * smoothstep(0., .035, t), wave = .55 + .9 * smoothstep(.25, .8, auN(vec2(p.x * .33 - T * 1.1 + S, 21.)));
    vec3 c = mix(vec3(.24, 1., .16), vec3(.12, .74, .44), smoothstep(.16, .46, t)); c = mix(c, vec3(.44, .24, .88), smoothstep(.28, .62, t)); c = mix(c, vec3(.86, .28, .52), smoothstep(.62, 1., t) * .7); c += vec3(.55, .05, .42) * smoothstep(.10, .02, t) * (wave - .8);
    sum += c * a * up * wave * (.16 + 1.9 * ray * ray) * ds * max(abs(e.y), .5) / wd; }
  sum *= uAur.x * .62; sum /= 1. + .55 * sum.g; // the brightest folds pale instead of tearing
  return sum * smoothstep(.02, .11, d.y);
}
/** All curtains together, blurred: what a matt or rough thing sees of them. */
vec3 auroraSoft(vec3 d){ if (uAur.x < .005 || d.y < .02) return vec3(0.); vec2 p = d.xz / (d.y + .12) * 1.25; float w = auN(p * .5 + uAur.w + uAur.z * .3); return uAur.x * .16 * mix(vec3(.05, 1., .30), vec3(.36, .30, .85), smoothstep(.35, .75, w)) * smoothstep(.02, .3, d.y) * smoothstep(1.5, 0., abs(p.y + uAur.y * .8) - 1.); }
`
