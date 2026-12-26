// Goes to every place the loading screen's tips speak of: is there something, by the file that the tip names; does it say what the tip says; does it lie where the tip puts it,
// and can one walk there from the front door. node tools/tiptest.mjs [id ...]
import { open } from './lib.mjs'; import { readFileSync } from 'node:fs'
const only = process.argv.slice(2), tips = JSON.parse(readFileSync('src/load/tips.json', 'utf8')).filter(t => t.kind === 'place' && (!only.length || only.includes(t.id)))
const g = await open({ w: 640, h: 360, q: 'low', params: '&wide=snow', init: () => { const add = Set.prototype.add; Set.prototype.add = function (v) { if (v && typeof v === 'object' && typeof v.interact === 'function' && v.position && !v.__src) try { v.__src = new Error().stack } catch { /* sealed */ } return add.call(this, v) } } }), p = g.page
const r = await p.evaluate(async tips => {
  const c = __game.ctx, { canGo, POIS } = await import('/src/world/layout.ts'), { SITES } = await import('/src/world/wide/plan.ts'); __game.step(1, .05)
  // where one can walk from the front door, in steps of three metres
  const N = 512, S = 3, at = v => Math.round(v / S) + N / 2, seen = new Uint8Array(N * N), q = [[at(-8), at(76)]]; seen[q[0][1] * N + q[0][0]] = 1
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= N || J >= N || seen[J * N + I] || !canGo((I - N / 2) * S, (J - N / 2) * S)) continue; seen[J * N + I] = 1; q.push([I, J]) } }
  const walk = (x, z) => { let best = 99; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (seen[(at(z) + b) * N + at(x) + a]) best = Math.min(best, Math.hypot((at(x) + a - N / 2) * S - x, (at(z) + b - N / 2) * S - z)); return best }
  const way = (dx, dz) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((Math.atan2(dx, -dz) * 4 / Math.PI + 8)) % 8], near8 = (a, b) => { const l = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], d = Math.abs(l.indexOf(a) - l.indexOf(b)); return Math.min(d, 8 - d) <= 1 }
  const say = i => { try { return i.prompt?.() ?? '' } catch { return '' } }
  return tips.map(t => {
    const o = POIS.find(q => q.id === t.near) ?? SITES.find(q => q.id === t.near), file = t.src.split(':')[0]; if (!o) return { id: t.id, bad: 'no such place: ' + t.near }
    if (file.endsWith('plan.ts')) { const [x, z] = t.at; return { id: t.id, bad: walk(x, z) > 6 ? 'cannot be walked to' : '', hit: `the road at ${x},${z}`, many: 1 } }
    const all = [...c.interactables].filter(i => i.space === 'world' && i.__src?.includes(file)).map(i => ({ x: i.position.x, z: i.position.z, say: say(i), d: Math.hypot(i.position.x - o.x, i.position.z - o.z) })).sort((a, b) => a.d - b.d)
    const l = t.at ? all.filter(i => Math.hypot(i.x - t.at[0], i.z - t.at[1]) < 14) : t.say ? all.filter(i => i.say.toLowerCase().includes(t.say.toLowerCase())) : all, fit = l.filter(i => i.d <= t.max && (!t.dir || near8(way(i.x - o.x, i.z - o.z), t.dir))), hit = fit[0]
    const show = i => i && `${i.say || '(silent)'} ${Math.round(i.x)},${Math.round(i.z)}, ${Math.round(i.d)} m ${way(i.x - o.x, i.z - o.z)} of ${o.name}`
    return { id: t.id, bad: !all.length ? 'nothing there comes from ' + file : !hit ? 'not where the tip says' : walk(hit.x, hit.z) > 6 ? 'cannot be walked to' : '', hit: show(hit), else: hit ? undefined : (l.length ? l : all).slice(0, 6).map(show), many: fit.length }
  }) }, tips)
let bad = 0; for (const t of r) { if (t.bad) bad++; console.log(t.bad ? 'FAIL' : 'ok  ', t.id, t.bad, t.hit ?? '', t.else ? JSON.stringify(t.else) : t.many > 1 ? `(one of ${t.many})` : '') }
console.log(bad ? `${bad} of ${r.length} WRONG` : `all ${r.length} well`); await g.close(); process.exit(bad ? 1 : 0)
