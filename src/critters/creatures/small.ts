/**
 * The smallest ones, for whoever puts them somewhere: a snail, a moth's body, a bee, a lantern jelly. Round, soft and clean, each with
 * a face; no feelers, no threads, nothing that glistens (docs/WORKING.md, "never anything gross"). `pen` sets the paint: colour, roughness.
 */
import type { Batch, P3 } from '../../explore/kit.ts'

type Pen = (colour: string, rough?: number, /** of what it is made: wool felt or painted glaze, else plain */ of?: 'felt' | 'glaze') => void
const INK = '#1a1210', arc = (n: number, f: (t: number) => P3) => Array.from({ length: n }, (_, i) => f(i / (n - 1)))
/** The glint is a shade under white: white takes the dye of whoever is tinted (explore/material.ts). Looks along +x, 0.2 long: a round shell with a round face looking out from under it. */
export function snail(b: Batch, pen: Pen, shell: string, line: string, body = '#f3dfc0', asleep = false) {
  pen(body, 0.85, 'felt'); b.blob(0.105, 0.036, 0.06, 0.01, 0.034, 0, { d: 5, amp: 0 }); b.blob(0.058, 0.06, 0.06, 0.105, 0.08, 0, { d: 6, amp: 0 })
  pen('#f2a893', 0.9); for (const e of [-1, 1]) b.blob(0.007, 0.0085, 0.011, 0.1455, 0.0705, e * 0.0365, { d: 4, amp: 0 })
  pen(INK, asleep ? 0.6 : 0.08); for (const e of [-1, 1]) if (asleep) b.tube(arc(7, t => [0.161 - 0.06 * (t - 0.5) ** 2, 0.091 - 0.006 * Math.sin(t * Math.PI), e * 0.027 + (t - 0.5) * 0.02]), 0.0016, 4); else b.blob(0.0095, 0.0165, 0.0135, 0.152, 0.09, e * 0.026, { d: 4, amp: 0 })
  b.tube(arc(7, t => [0.1622 - 0.0022 * (2 * t - 1) ** 2, 0.0685 + 0.0055 * (2 * t - 1) ** 2, (t - 0.5) * 0.026]), 0.0021, 5)
  if (!asleep) { pen('#ffffc2', 0.25); for (const e of [-1, 1]) b.ball(0.0042, 0.1605, 0.096, e * 0.026 + 0.004, 1, 3) }
  pen(shell, 0.34, 'glaze'); b.blob(0.092, 0.092, 0.066, -0.028, 0.118, 0, { d: 7, amp: 0.035 })
  pen(line, 0.4, 'glaze'); for (const e of [-1, 1]) b.tube(arc(34, t => { const a = 0.4 + t * 11, r = 0.074 * (1 - t) + 0.002; return [-0.028 + Math.cos(a) * r, 0.118 + Math.sin(a) * r, e * 0.066 * Math.sqrt(Math.max(0, 1 - (r / 0.092) ** 2))] }), t => (0.0076 - 0.003 * t) * (1 + 0.16 * Math.sin(t * 23 + e)), 5)
}
/** Looks along +z; wings are somebody else's. About 0.14 long: a ball of fluff, a round head, a warm tail if `tail` paints one. */
export function mothBody(b: Batch, soft: (colour: string) => void, pen: Pen, tail: () => void, ruff = '#f8ecd2', coat = '#c99a6b') {
  soft(coat); b.blob(0.031, 0.029, 0.042, 0, 0.0, -0.032, { d: 5, amp: 0.05 }); soft(ruff); b.blob(0.042, 0.038, 0.034, 0, 0.008, 0.012, { d: 6, amp: 0.1 }); b.blob(0.034, 0.032, 0.03, 0, 0.022, 0.052, { d: 6, amp: 0.02 })
  for (const e of [-1, 1]) b.blob(0.01, 0.014, 0.006, e * 0.019, 0.054, 0.046, { d: 3, amp: 0.05 }) // two soft tufts for ears
  pen('#f2a893', 0.9); for (const e of [-1, 1]) b.blob(0.0062, 0.0045, 0.004, e * 0.024, 0.014, 0.0735, { d: 2, amp: 0 })
  pen(INK, 0.08); for (const e of [-1, 1]) b.blob(0.0085, 0.0098, 0.0055, e * 0.0145, 0.025, 0.077, { d: 4, amp: 0 }); pen('#ffffff', 0.3); for (const e of [-1, 1]) b.ball(0.0026, e * 0.0145 + 0.003, 0.029, 0.0815, 1, 1)
  tail()
}
/** Looks along +z, 0.06 long: rounder than a bee has any right to be. */
export function bee(b: Batch, pen: Pen) {
  for (let i = 0; i < 5; i++) { pen(i % 2 ? '#5f412b' : '#dba03a', 0.9, 'felt'); const r = 0.0215 * Math.sqrt(Math.max(0.2, 1 - ((i - 1.7) / 2.9) ** 2)); b.blob(r, r * 0.97, 0.0092, 0, 0, 0.012 - i * 0.0085, { d: 4, amp: 0.05 }) }
  pen('#e3b154', 0.9, 'felt'); b.blob(0.0162, 0.0155, 0.0132, 0, 0.002, 0.024, { d: 5, amp: 0.02 }); pen('#ee9d86', 0.9); for (const e of [-1, 1]) b.blob(0.0025, 0.0018, 0.0014, e * 0.0106, -0.0015, 0.0335, { d: 2, amp: 0 }); pen(INK, 0.1); for (const e of [-1, 1]) b.blob(0.0034, 0.0044, 0.0026, e * 0.0072, 0.004, 0.0355, { d: 3, amp: 0 }); pen('#ffffc2', 0.25); for (const e of [-1, 1]) b.ball(0.0012, e * 0.0072 + 0.001, 0.0058, 0.0377, 1, 2)
}
/** Looks along +z, 0.2 long: a soft round body in two dyes, a head with a face, a stout tail with a light tip. White takes the dye. Wings are somebody else's. */
export function dragonfly(b: Batch, pen: Pen) {
  pen('#ffffff', 0.9, 'felt'); b.blob(0.025, 0.025, 0.032, 0, 0, 0.012, { d: 5, amp: 0.03 }); for (let i = 0; i < 4; i++) b.blob(0.0165 - i * 0.0016, 0.0165 - i * 0.0016, 0.0185, 0, 0.001 + i * 0.0025, -0.032 - i * 0.026, { d: 4, amp: 0.02 })
  pen('#f3e2ae', 0.9, 'felt'); b.blob(0.0145, 0.0145, 0.017, 0, 0.0115, -0.134, { d: 4, amp: 0.03 }); b.blob(0.0265, 0.013, 0.017, 0, 0.009, 0.03, { d: 4, amp: 0.05 })
  pen('#ffffff', 0.9, 'felt'); b.blob(0.031, 0.0275, 0.026, 0, 0.01, 0.055, { d: 6, amp: 0.01 })
  pen('#f2a893', 0.9); for (const e of [-1, 1]) b.blob(0.0052, 0.0036, 0.003, e * 0.0215, 0.002, 0.0735, { d: 2, amp: 0 })
  pen(INK, 0.08); for (const e of [-1, 1]) b.blob(0.0078, 0.0092, 0.0055, e * 0.0145, 0.0125, 0.0755, { d: 4, amp: 0 }); b.tube(arc(7, t => [(t - 0.5) * 0.013, 0.0005 + 0.0028 * (2 * t - 1) ** 2, 0.081 - 0.001 * (2 * t - 1) ** 2]), 0.0011, 5)
  pen('#ffffc2', 0.25); for (const e of [-1, 1]) b.ball(0.0025, e * 0.0145 + 0.0025, 0.0165, 0.0802, 1, 1)
}
/** A paper lantern that took to the sea: 0.6 across, ribbed, closed below, one tassel, asleep. `glow` and `dim` paint the paper and its ribs. */
export function lantern(b: Batch, glow: () => void, dim: () => void, pen: Pen) {
  glow(); b.lathe([[0, -0.1], [0.12, -0.09], [0.22, -0.04], [0.285, 0.05], [0.3, 0.13], [0.27, 0.23], [0.19, 0.31], [0.1, 0.345], [0, 0.355]].reverse() as [number, number][], 0, 0, 0, 28)
  dim(); for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; b.tube([[0.1, 0.348], [0.19, 0.313], [0.272, 0.232], [0.303, 0.13], [0.288, 0.05], [0.222, -0.042]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r] as P3), 0.0045, 4) }
  b.lathe([[0.13, -0.1], [0.135, -0.075], [0.1, -0.07]] as [number, number][], 0, 0, 0, 20); b.lathe([[0.075, 0.35], [0.07, 0.375], [0, 0.38]] as [number, number][], 0, 0, 0, 14)
  b.tube([[0, -0.09, 0], [0, -0.14, 0]] as P3[], 0.007, 6); glow(); b.ball(0.026, 0, -0.15, 0, 1, 3); b.lathe([[0, -0.3], [0.05, -0.295], [0.046, -0.24], [0.03, -0.185], [0, -0.165]].reverse() as [number, number][], 0, 0, 0, 18)
  dim(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.tube([[0.031, -0.186], [0.047, -0.24], [0.051, -0.294]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r] as P3), 0.0032, 4) }
  pen('#3a2b4a', 0.6); for (const e of [-1, 1]) b.tube(arc(9, t => { const x = e * 0.085 + (t - 0.5) * 0.062, y = 0.1 - 0.022 * Math.sin(t * Math.PI); return [x, y, Math.sqrt(Math.max(0, 0.299 ** 2 - x * x))] }), 0.0062, 5)
  b.tube(arc(7, t => { const x = (t - 0.5) * 0.045, y = 0.052 - 0.011 * Math.sin(t * Math.PI); return [x, y, Math.sqrt(Math.max(0, 0.29 ** 2 - x * x))] }), 0.005, 5)
}
