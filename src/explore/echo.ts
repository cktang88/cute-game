/** Playing with company: strike three notes or more, stop, and the others take it up in your own time, with a second voice over it. They keep the last tune that you gave them. */
import { state } from './state.ts'
/** The tune that is kept under a key: which stone, and for how many beats of a third of a second. */
export function kept(key: string, n: number) { const un = (c: number, b: number) => { const l: number[] = []; while (c > 1) { l.unshift(c % b); c = Math.floor(c / b) } return l }, i = un(state.tally[key] ?? 0, n), r = un(state.tally[key + '-r'] ?? 0, 3); return i.map((v, k) => ({ i: v, beats: [1, 2, 4][r[k] ?? 1] })) }
export function echo(o: { /** where the tune is kept, in state.tally */ key: string; n: number; play(i: number, vol: number): void; after?(first: boolean): void }) {
  let got: { i: number; t: number }[] = [], due: { i: number; t: number; v: number }[] = [], now = 0
  const mine = () => { let c = state.tally[o.key] ?? 0; const l: number[] = []; if (c < 1) return l; while (c > 1) { l.unshift(c % o.n); c = Math.floor(c / o.n) } return l }
  return {
    mine, get playing() { return due.length > 0 },
    note(i: number) { due = []; if (got.length && now - got[got.length - 1].t > 3.6) got = []; got.push({ i, t: now }); if (got.length > 10) got.shift() },
    tick(dt: number) {
      now += dt; if (got.length && !due.length && now - got[got.length - 1].t > 3.4 /* it is a walk from one to the next */) { if (got.length >= 3) { let t = now + 0.1; got.forEach((g, k) => { if (k) t += Math.max(0.24, Math.min(1.4, g.t - got[k - 1].t)); due.push({ i: g.i, t, v: 0.45 }, { i: (g.i + 2) % o.n, t: t + 0.14, v: 0.2 }) }); state.tally[o.key] = got.reduce((c, g) => c * o.n + g.i, 1); /* and how long each was held: short, middling, long */ state.tally[o.key + '-r'] = got.reduce((c, g, k) => c * 3 + (k + 1 < got.length ? got[k + 1].t - g.t < 1.1 ? 0 : got[k + 1].t - g.t < 2.1 ? 1 : 2 : 2), 1) } got = [] }
      while (due.length && due[0].t <= now) { const d = due.shift()!; o.play(d.i, d.v); if (!due.length) { const k = o.key + '-n'; state.tally[k] = (state.tally[k] ?? 0) + 1; o.after?.(state.tally[k] === 1) } }
    } }
}
