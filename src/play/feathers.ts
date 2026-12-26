/** The thread of the birds: whoever has been to see you in Hushwood leaves one feather where it stood. A kite wears it; with the owl's, a kite can be flown by night, and shows what an owl sees.
 *  hush.ts lays them and picks them up, kite.ts wears them. */
import type { Batch } from '../explore/kit.ts'
export interface Plume { id: string; name: string; /** vane, bars, tip */ c: [string, string, string]; say: string }
export const PLUMES: readonly Plume[] = [
  { id: 'robin', name: 'Robin', c: ['#8a6f52', '#6b5540', '#d8632b'], say: 'A robin\'s feather, brown, with a little rust that it could spare.' },
  { id: 'bluetit', name: 'Blue tit', c: ['#4f8fcf', '#3a6ea8', '#f0d458'], say: 'A blue tit\'s. It weighs nothing, and is very sure of its colour.' },
  { id: 'longtail', name: 'Long-tailed tit', c: ['#3f3539', '#2c2528', '#f1dfe0'], say: 'A tail feather, longer than the bird. It must have others.' },
  { id: 'wagtail', name: 'Wagtail', c: ['#4c545e', '#363d46', '#f4e36a'], say: 'A wagtail\'s. It is still trembling slightly. That may be you.' },
  { id: 'jay', name: 'Jay', c: ['#4f93d8', '#26303c', '#e6eef5'], say: 'The blue one, with the bars. The jay counts these. It has let you have it.' },
  { id: 'goldcrest', name: 'Goldcrest', c: ['#7c8a52', '#59633c', '#f4b52f'], say: 'A goldcrest\'s. You found it by not breathing out.' },
  { id: 'owl', name: 'Owl', c: ['#b38e66', '#7d5f42', '#f2e8d4'], say: 'An owl\'s feather, combed soft along one edge, so that the dark does not hear it. A kite could go up at night on this.' },
]
export const plume = (id: string) => PLUMES.find(p => p.id === id)
/** Those the player has. Kept by hush.ts. */
export const plumes = { have: [] as string[] }
/** One feather, quill at the origin, along +y, face to +z, `s` metres long. */
export function feather(b: Batch, id: string, s: number, em = 0) {
  const p = plume(id) ?? PLUMES[0], N = 12, wide = (t: number) => 0.13 * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.1 + 0.9 * t)), 0.7), bend = (t: number) => 0.1 * t * t, y = (t: number) => 0.2 + t * 0.8
  for (let i = 0; i < N; i++) { const a = i / N, z = (i + 1) / N; b.use('cloth', i > N - 4 ? p.c[2] : i % 3 === 1 ? p.c[1] : p.c[0], { v: 0.03, em: em * (i > N - 4 ? 1 : 0.5) })
    for (const e of [-1, 1]) { const q = (t: number, out: number) => [(bend(t) + e * wide(t) * out * (e > 0 ? 1 : 0.7)) * s, (y(t) + out * 0.05) * s, -0.03 * out * s] as [number, number, number]; const A = q(a, 0), B = q(a, 1), C = q(z, 1), D = q(z, 0); if (e > 0) b.quad(A, B, C, D); else b.quad(B, A, D, C) } }
  b.use('plain', '#efe6d2', { v: 0, em: em * 0.3 }); b.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, k = Math.max(0, t * 1.25 - 0.25); return [bend(k) * s, t * s * 0.98, 0.004 * s] as [number, number, number] }), t => 0.014 * s * (1 - t * 0.8), 5)
}
