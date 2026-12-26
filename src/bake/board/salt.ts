/** Sea salt from the Salt Pans, over a loaf that suits it: flat flakes, each lying its own way, thickest in the middle. */
import type { Ctx } from '../../core/types.ts'
import type { Baked } from './hands.ts'
export const salt = { uSalt: { value: 0 } }
/** Needs h1. `p` in the plane of the crust; 0..1 where a flake lies, brighter on its high edge. */
export const FLAKES = /* glsl */`float flakes(vec2 p,float k){ float o=0.; for(int s=0;s<2;s++){ vec2 q=p*(s==0?7.5:12.5)+float(s)*9.,i=floor(q),f=fract(q)-.5; float a=h1(i+5.)*6.28,z=h1(i+8.); f-=(vec2(h1(i),h1(i+3.))-.5)*.5; f=mat2(cos(a),sin(a),-sin(a),cos(a))*f; float d=max(abs(f.x)*(.8+.7*z),abs(f.y)*(1.7-.6*z)); o=max(o,smoothstep(.215,.185,d)*step(1.-k*(s==0?.52:.40),h1(i+11.))*(.74+.6*f.x+.26*z)); } return o; }`
const SUITS = new Set(['focaccia', 'baguette', 'seeded', 'plait', 'flat', 'brioche'])
export const suits = (r: string) => SUITS.has(r)
/** The buttons under a finished bake: as it is, or with a pinch from the jar if there is one and it suits. */
export function finishing(ctx: Ctx, out: Baked, pinch: boolean, label: string, give: (b: Baked) => void, offer: (...l: [string, () => void][]) => void, words: (t: string, title?: string) => void) {
  salt.uSalt.value = 0; const cool: [string, () => void] = [label, () => give(out)]
  offer(...pinch ? [['A pinch of sea salt', () => { out.salt = true; salt.uSalt.value = 1; ctx.audio.play('step-sand', { pitch: 1.7, volume: 0.6 }); out.note = 'Salt from the pans, and it catches the light.'; words(out.note, 'It crunches first.'); offer(cool) }] as [string, () => void]] : [], cool)
}
