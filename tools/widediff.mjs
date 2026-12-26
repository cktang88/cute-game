/* What ?wide changes in the valley: solid things and things to use that moved, anything standing on a road, start time and memory.
   node tools/widediff.mjs [low|medium|high] : boots twice, side by side. */
import { open } from './lib.mjs'
const q = process.argv[2] ?? 'medium', same = process.argv[3] === 'same' // 'same' compares two boots without the flag: what differs then is not the flag's doing
/* which file made each solid thing and each thing to use */
const init = () => { const add = Set.prototype.add; Set.prototype.add = function (o) { if (o && typeof o === 'object' && (o.kind === 'circle' || o.kind === 'box' || o.interact)) { const m = new Error().stack.split('\n').slice(1).map(l => l.match(/\/src\/([^?:]+)/)?.[1]).filter(Boolean); o.__from = m.find(f => !/^(core|main|explore\/kit)/.test(f)) ?? m[0] } return add.call(this, o) } }
const look = async params => {
  const g = await open({ w: 480, h: 270, q, params, init }), setup = g.logs.map(l => l.match(/setup (.+?):? (\d+)ms/)).filter(Boolean).map(m => [m[1], +m[2]])
  const r = await g.page.evaluate(async wide => {
    const G = __game, c = G.ctx; G.step(1); G.render(); const P = await import('/src/world/wide/plan.ts'), k = o => [o.x ?? o.position.x, o.z ?? o.position.z]
    const solid = [...c.spaces.world.colliders].map(o => { const [x, z] = k(o); return [x, z, o.kind === 'circle' ? o.r : Math.hypot(o.hx, o.hz), o.__from] }), use = [...c.interactables].filter(i => i.space === 'world').map(i => [...k(i), i.__from])
    const block = []; if (wide) for (const [i, cu] of P.roadCurves.entries()) for (const [x, z] of cu) for (const o of c.spaces.world.colliders) { const [X, Z] = k(o); if (o.kind === 'circle' && !(o.y1 < -50) && Math.hypot(X - x, Z - z) < o.r + 0.6) block.push([P.ROADS[i].id, X.toFixed(1), Z.toFixed(1), o.r.toFixed(1), o.__from, o.y0 ?? '', o.y1 ?? '', 'road', (await import('/src/world/wide/ground.ts')).roadDist(X, Z).toFixed(1)].join(' ')) }
    let bytes = 0; const seen = new Set(); c.spaces.world.scene.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g); for (const a of [...Object.values(g.attributes), g.index]) if (a?.array && !seen.has(a.array.buffer)) { seen.add(a.array.buffer); bytes += a.array.byteLength } })
    return { solid, use, block: [...new Set(block)], mb: bytes / 1e6, heap: performance.memory ? performance.memory.usedJSHeapSize / 1e6 : 0, tex: c.renderer.info.memory.textures, geo: c.renderer.info.memory.geometries }
  }, params !== '&wide=0'); await g.close(); return { ...r, setup }
}
const [a, b] = await Promise.all([look('&wide=0'), look(same ? '&wide=0' : '&wide=1')])
const key = p => p.map(v => typeof v === 'number' ? v.toFixed(1) : v).join(' '), gone = (x, y) => { const has = new Set(y.map(key)); return x.filter(p => !has.has(key(p))) }
const gates = [[53, 240], [-216, 172], [-222, 6], [-38, -230], [202, -198], [224, 142]], far = p => Math.min(...gates.map(g => Math.hypot(p[0] - g[0], p[1] - g[1]))) > 90
for (const what of ['solid', 'use']) for (const [w, x, y] of [['gone', a, b], ['new', b, a]]) {
  const d = gone(x[what], y[what]), by = {}; for (const p of d) { const e = by[p.at(-1)] ??= [0, 0, '']; e[0]++; if (far(p)) { e[1]++; e[2] ||= key(p.slice(0, -1)) } }
  console.log(`${what} ${w}: ${d.length} of ${x[what].length}`); for (const [f, e] of Object.entries(by)) console.log(`  ${f}: ${e[0]}, of them ${e[1]} far from any pass ${e[2] && '(such as ' + e[2] + ')'}`)
}
console.log('on a road:', b.block.length ? '\n  ' + b.block.join('\n  ') : 'nothing'); for (const [n, r] of [['without', a], ['with', b]]) console.log(`${n}: geometry ${r.mb.toFixed(0)} MB, heap ${r.heap.toFixed(0)} MB, ${r.tex} textures, ${r.geo} geometries, setup ${(r.setup.reduce((s, v) => s + v[1], 0) / 1000).toFixed(1)} s (${r.setup.filter(s => ['sky', 'terrain', 'water', 'outer colours', 'light map', 'light'].includes(s[0])).map(s => s.join(' ')).join(', ')})`)
