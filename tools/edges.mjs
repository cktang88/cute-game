// Where can you walk off something high? Every floor the places lay down (decks, stairs, discs), sampled every 30 cm: an edge with more than
// 1.5 m of air under it and no rail or wall in the way is a hole in the railing. Usage: node tools/edges.mjs [drop=1.5] [place] (the footbridge is measured mended)
// Then a hero runs at the worst edge of each place, and at some guarded ones, and we see who falls.
import { open } from './lib.mjs'
const { page: p, close } = await open({ w: 160, h: 90, q: 'low' })
const r = await p.evaluate(async ([DROP, ONLY]) => {
  const { valley } = await import('/src/core/valley.ts'); valley.mend('footbridge'); window.__game.step(.2)
  const g = window.__game, c = g.ctx, sp = c.spaces.world, P = c.player, cols = [...sp.colliders], floors = [...sp.platforms].filter(f => f.of), out = [], by = {}
  for (const f of floors) if (!ONLY || f.of === ONLY) (by[`${f.of}@${f.ox},${f.oz}`] ??= []).push(f)
  const inside = (q, x, z) => { if (q.kind === 'circle') return Math.hypot(x - q.x, z - q.z) < q.r + .05; const a = q.yaw ?? 0, C = Math.cos(a), S = Math.sin(a), dx = x - q.x, dz = z - q.z; return Math.abs(dx * C - dz * S) < q.hx + .05 && Math.abs(dx * S + dz * C) < q.hz + .05 }
  const D = Array.from({ length: 8 }, (_, i) => [Math.cos(i * .7854), Math.sin(i * .7854)])
  for (const [k, fs] of Object.entries(by)) { const { ox, oz, of } = fs[0], near = cols.filter(q => Math.hypot(q.x - ox, q.z - oz) < 60), open = [], held = []; const R = of.startsWith('way') ? 6 : 34
    for (let i = -R / .3; i <= R / .3; i++) for (let j = -R / .3; j <= R / .3; j++) { const x = ox + i * .3, z = oz + j * .3; for (const f of fs) { const y = f(x, z); if (y < -50) continue; if (Math.abs(sp.groundAt(x, z, y) - y) > .5) continue
      if (near.some(q => (q.y0 ?? -99) < y + 1 && (q.y1 ?? 99) > y + .5 && inside(q, x, z))) continue
      for (const [dx, dz] of D) { const X = x + dx * .55, Z = z + dz * .55, under = Math.max(sp.groundAt(X, Z, y), sp.waterAt?.(X, Z) ?? -99); if (y - under < DROP) continue; if (y - Math.max(sp.groundAt(x + dx * 1.1, z + dz * 1.1, y)) < DROP * .8) continue
        let stop = null; for (let t = .1; t <= 1.3 && !stop; t += .06) stop = near.find(q => (q.y0 ?? -99) < y + .6 && (q.y1 ?? 99) > y + .3 && inside(q, x + dx * t, z + dz * t)); (stop ? held : open).push([x, z, y, y - under, dx, dz]) } } }
    if (!open.length && !held.length) continue
    // clusters of open edge
    const cl = []; for (const e of open) { const q = cl.find(q => q.some(v => Math.hypot(v[0] - e[0], v[1] - e[1]) < 1 && Math.abs(v[2] - e[2]) < 1)); if (q) q.push(e); else cl.push([e]) }
    const run = e => { P.teleport(e[0], e[1], 0); P.position.y = e[2] + .02; P.tick(1/30),P.tick(1/60); const y0 = P.position.y; if (Math.abs(y0 - e[2]) > .6) return '?'; c.cam.yaw = Math.atan2(-e[4], -e[5]); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' })); let low = 0; for (let i = 0; i < 14; i++) { P.tick(1/30),P.tick(1/60); low = Math.max(low, y0 - P.position.y) } dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' })); return low > 1 ? 'falls' : 'held' }
    const h = {}; for (let i = 0; i < Math.min(5, held.length); i++) { const v = run(held[Math.floor((i + .5) / 5 * held.length)] ?? held[0]); h[v] = (h[v] ?? 0) + 1 }
    out.push(`${of} (${ox.toFixed(0)}, ${oz.toFixed(0)}): guarded ${held.length} ${JSON.stringify(h)}, open ${open.length}`)
    cl.sort((a, b) => b.length - a.length); for (const q of cl.slice(0, 5)) { const e = q[q.length >> 1], m = i => [Math.min(...q.map(v => v[i])), Math.max(...q.map(v => v[i]))].map(v => v.toFixed(1)).join('..'); out.push(`    open x ${m(0)}  z ${m(1)}  y ${m(2)}  drop ${m(3)}  (${q.length})  a run at it: ${run(e)}  e.g. (${e[0].toFixed(1)}, ${e[1].toFixed(1)}) towards (${e[4].toFixed(1)}, ${e[5].toFixed(1)})`) } }
  return out
}, [+(process.argv[2] ?? 1.5), process.argv[3] ?? '']); console.log(r.join('\n')); await close()
