/** The ways out of the valley, in pencil on the map's bare paper from the first day: the ring of mountains with a gap at each pass, the road that leads there, and where it goes. Whatever has been walked is painted over it. What lies behind stays blank. */
import { HALL, U0, xz } from '../through/way.ts'
import { heightAt, PATHS } from '../world/layout.ts'
import { OPEN, SNOW_OPEN } from '../world/lands.ts'
import { ROADS, site } from '../world/wide/plan.ts'
import { found } from './state.ts'
import { curve, type V2 } from '../world/maths.ts'

/** Where a pass goes to, as somebody would write it on their own map. A land that cannot be walked yet has none: a promise on paper is worse than a blank. */
const SAY: Record<string, { gate: string; say: string; open: () => boolean }> = {
  'pass-salt': { gate: 'salt-gate', say: 'to the sea', open: () => OPEN.has('saltings') },
  'pass-cap': { gate: 'cap-gate', say: 'to the snow', open: () => SNOW_OPEN || OPEN.has('whitecap') },
}
/** A way that nobody tells of: on the paper once one has stood in the middle of it. `under`: only below the ground of the hill, not on its roof. */
export interface SecretWay { id: string; /** its middle, where it crosses the ring */ x: number; z: number; /** how near the middle counts */ r: number; under?: boolean; say?: string; road: V2[] }
const secret: SecretWay[] = []
/** Whoever makes a way through or over the mountains says so here, in setup. The rest is done by the map. */
export const secretWay = (w: SecretWay) => { secret.push(w) }
secretWay({ id: 'through', ...(([x, z]) => ({ x, z }))(xz(HALL.u, HALL.v)), r: 9, under: true, road: [xz(194, 0), xz(U0, 0), xz(231, -2), xz(HALL.u, HALL.v), xz(268, 1)] })
/** Called while one walks: true at the moment a way is found. */
export function lookForWays(p: { x: number; y: number; z: number }) { let hit = false; for (const w of secret) if (!found.has('way-' + w.id) && Math.hypot(w.x - p.x, w.z - p.z) < w.r && (!w.under || heightAt(p.x, p.z) - p.y > 4)) { found.add('way-' + w.id); hit = true } return hit }

export interface WayOut { id: string; x: number; z: number; /** where the words stand, just outside */ tx: number; tz: number; say: string; road: V2[] }
/** From the front door along the valley's paths to the end that is nearest a point. */
function walk(to: V2): V2[] {
  const key = (q: V2) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`, at = new Map<string, V2>(), next = new Map<string, Set<string>>()
  for (const p of PATHS) p.forEach((q, i) => { const k = key(q); at.set(k, q); if (!next.has(k)) next.set(k, new Set()); if (i) { const l = key(p[i - 1]); next.get(k)!.add(l); next.get(l)!.add(k) } })
  const far = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]), goal = [...at].sort((a, b) => far(a[1], to) - far(b[1], to))[0][0], start = key(PATHS[0][0]), cost = new Map([[start, 0]]), from = new Map<string, string>(), open = new Set([start])
  while (open.size) { const k = [...open].sort((a, b) => cost.get(a)! - cost.get(b)!)[0]; open.delete(k); if (k === goal) break; for (const n of next.get(k)!) { const c = cost.get(k)! + far(at.get(k)!, at.get(n)!); if (c < (cost.get(n) ?? 1e9)) { cost.set(n, c); from.set(n, k); open.add(n) } } }
  const l: V2[] = []; for (let k: string | undefined = goal; k; k = from.get(k)) l.unshift(at.get(k)!)
  if (l.length > 1 && far(l[l.length - 2], to) < far(l[l.length - 2], l[l.length - 1])) l.pop() /* the road leaves before that corner */
  return l
}
export const waysOut = (): WayOut[] => [...ROADS.flatMap(r => { const s = SAY[r.id]; if (!s?.open()) return []; const g = site(s.gate), l = Math.hypot(g.x, g.z), i = r.pts.findIndex(q => q[0] === g.x && q[1] === g.z), pass = r.pts.slice(0, i + 1); return [{ id: r.id, x: g.x, z: g.z, tx: g.x * (l + 42) / l, tz: g.z * (l + 42) / l, say: s.say, road: [...walk(pass[0]), ...pass] }] }),
  ...secret.filter(w => found.has('way-' + w.id)).map(w => { const l = Math.hypot(w.x, w.z); return { id: w.id, x: w.x, z: w.z, tx: w.x * (l + 42) / l, tz: w.z * (l + 42) / l, say: w.say ?? 'a way through', road: w.road } })]

/** The drawing, `half` metres of country to each side of the middle. */
export function pencil(half: number, ways = waysOut()): string {
  const f = (v: number) => v.toFixed(1); let peaks = '', shade = '', seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let a = 0; a < 6.283 - .05;) {
    const big = R() > .55, w = big ? 27 + R() * 8 : 18 + R() * 7, h = big ? 25 + R() * 8 : 15 + R() * 6, r = 250 + R() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r; a += (Math.abs(Math.sin(a)) * w * 1.02 + Math.abs(Math.cos(a)) * h * 1.12) / r
    if (ways.some(q => Math.hypot(q.x - x, q.z - z) < 31)) continue
    peaks += `M${f(x - w * .6)} ${f(z + h * .4)}L${f(x - w * .2)} ${f(z - h * .3)}L${f(x - w * .06)} ${f(z - h * .22)}L${f(x + w * .08)} ${f(z - h * .62)}L${f(x + w * .3)} ${f(z - h * .1)}L${f(x + w * .58)} ${f(z + h * .42)}`
    for (let k = 0; k < 3; k++) shade += `M${f(x + w * (.13 + k * .11))} ${f(z - h * (.4 - k * .22))}l${f(w * .02)} ${f(h * (.42 - k * .06))}`
  }
  let road = '', posts = ''; for (const q of ways) { const c = curve(q.road, 5); road += 'M' + c.map(v => `${f(v[0])} ${f(v[1])}`).join('L')
    // the shoulders of the pass, one to each side, and three strokes of the road going on
    const l = Math.hypot(q.x, q.z), ux = q.x / l, uz = q.z / l; for (const s of [-1, 1]) { const x = q.x - uz * s * 17, z = q.z + ux * s * 17; posts += `M${f(x - 11)} ${f(z + 9)}L${f(x - 2)} ${f(z - 15)}L${f(x + 3)} ${f(z - 9)}L${f(x + 11)} ${f(z + 9)}` } if (ROADS.some(r => r.id === q.id)) for (let k = 0; k < 3; k++) posts += `M${f(q.x + ux * (5 + k * 9))} ${f(q.z + uz * (5 + k * 9))}l${f(ux * 5)} ${f(uz * 5)}` }
  return `<svg class="map-pencil" viewBox="${-half} ${-half} ${half * 2} ${half * 2}" aria-hidden="true" fill="none" stroke="#3b6a68" stroke-linecap="round" stroke-linejoin="round"><path d="${peaks}" stroke-width="1.5" opacity=".6"/><path d="${shade}" stroke-width=".9" opacity=".45"/><path d="${road}" stroke="#8a5a34" stroke-width="2.4" stroke-dasharray="6 5" opacity=".8"/><path d="${posts}" stroke-width="2" opacity=".85"/></svg>`
}
