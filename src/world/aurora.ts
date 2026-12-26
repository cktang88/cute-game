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
  u[0] = on * (0.8 + 0.2 * cap); u[1] = 5.2 - 5.0 * smooth(0, 1, cap); u[2] = ctx.uniforms.uTime.value * 0.02; u[3] = hash(n) % 97
  return on
}
export const AURORA_GLSL = /* glsl */`
uniform vec4 uAur;
float auH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float auN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(auH(i), auH(i + vec2(1., 0.)), f.x), mix(auH(i + vec2(0., 1.)), auH(i + 1.), f.x), f.y); }
float auWave(vec2 p, float S, float T){ return (auN(vec2(p.x * .42 + S + T * .22, p.y * .30 + T * .15)) - .5) * 2.6 + (auN(vec2(p.x * 1.5 - T * .3 + S, p.y * .8 + 9.)) - .5) * .75; }
/** Folded sheets of light, thin as cloth. The way up is cut into n pieces; in each the sheet is taken as straight, so that where one looks through it, and along it at a fold, comes out exactly: a clean hem, no grain, few steps. */
vec3 auroraAt(vec3 d, int n, float wide){
  if (uAur.x < .005 || d.y < .02) return vec3(0.); vec3 sum = vec3(0.); vec2 e = d.xz / d.y; float T = uAur.z, S = uAur.w * 3.7, far = length(e), dp = 0., dh = 1.5 / float(n), z0 = e.y + uAur.y + auWave(e, S, T);
  for (int i = 0; i < n; i++){ float t1 = float(i + 1) / float(n); vec2 p1 = e * (1. + 1.5 * t1); float z1 = p1.y + uAur.y + auWave(p1, S, T), dz = z1 - z0, turn = i == 0 ? 0. : min(abs(dz - dp), .30); dp = dz; // where the sheet turns between two pieces it is drawn a little softer: no corners along a fold
    for (int k = 0; k < 4; k++){ float o = k == 0 ? 0. : k == 1 ? 1.25 : k == 2 ? 2.7 : -1.5, a0 = z0 + o, a1 = z1 + o, wd = (.035 + .05 * (t1 - .5 / float(n))) * wide + turn * .55; if (min(abs(a0), abs(a1)) > wd * 3. && a0 * a1 > 0.) continue;
      float hit = abs(dz) < 1e-3 ? exp(-a0 * a0 / (wd * wd)) / wd : .886 * (tanh(1.2 * a1 / wd) - tanh(1.2 * a0 / wd)) / dz, f = clamp(.5 - (a0 + a1) * .5 * dz / (dz * dz + wd * wd * .35), 0., 1.) /* where in this piece it is met; along a fold everywhere at once, so the middle */; hit = min(hit * dh * max(abs(e.y), .5), 3.2);
      float t = (float(i) + f) / float(n), x = dot(e, vec2(1., .35)) * (1. + 1.5 * t) + float(k) * 5.3;
      float ray = auN(vec2(x * 7.5 - T * .8, 4. + S)) * .45 + auN(vec2(x * 21. + T, 8.)) * .35 + auN(vec2(x * 53. - T, 15.)) * .20 * smoothstep(7., 3., far), tall = auN(vec2(x * 1.7 + T * .4, 33.));
      float up = exp(-t * mix(9., 1.5, ray * .6 + tall * .4)) * (1. + 1.6 * exp(-t * 26.)), wave = .55 + .9 * smoothstep(.25, .8, auN(vec2(x * .33 - T * 1.1 + S, 21.)));
      vec3 c = mix(vec3(.20, 1., .17), vec3(.10, .74, .46), smoothstep(.12, .42, t)); c = mix(c, vec3(.50, .24, .90), smoothstep(.24, .56, t)); c = mix(c, vec3(.86, .28, .52), smoothstep(.62, 1., t) * .7); c += vec3(.40, .02, .30) * smoothstep(.05, .0, t) * max(wave - .8, 0.);
      sum += c * hit * up * wave * (.10 + 2.3 * ray * ray) * (k == 0 ? 1. : k == 1 ? .75 : .5); }
    z0 = z1; }
  sum *= uAur.x * .38; sum /= 1. + 1.1 * max(sum.g, sum.b); // the brightest folds pale instead of tearing
  return sum * smoothstep(.02, .13, d.y);
}
/** All curtains together, blurred: what a matt or rough thing sees of them. */
vec3 auroraSoft(vec3 d){ if (uAur.x < .005 || d.y < .02) return vec3(0.); vec2 p = d.xz / (d.y + .12) * 1.25; float w = auN(p * .5 + uAur.w + uAur.z * .3); return uAur.x * .16 * mix(vec3(.05, 1., .30), vec3(.36, .30, .85), smoothstep(.35, .75, w)) * smoothstep(.02, .3, d.y) * smoothstep(1.5, 0., abs(p.y + uAur.y * .8) - 1.); }
`
