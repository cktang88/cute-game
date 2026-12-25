/* Where the triangles go: node tools/cost.mjs [high|medium|low] ['{"home":[-8,86,0]}'] . Counts every pass of one real frame, by pass and by owner. */
import { open } from './lib.mjs'
const q = process.argv[2] ?? 'low', spots = process.argv[3]?.startsWith('{') ? JSON.parse(process.argv[3]) : { home: [-8, 86, 0], village: [92, 122, 3.1], hushwood: [-126, 34, 2.6], falls: [108, -84, 2.4], meadow: [16, -57, 0.5], lake: [44, -14, 3.1] }
const g = await open({ w: 1280, h: 720, q })
const out = await g.page.evaluate(async spots => {
  const G = window.__game, c = G.ctx, r = c.renderer, info = r.info, res = {}; info.autoReset = false
  for (const [n, s] of Object.entries(spots)) {
    c.player.teleport(...s); c.cam.yaw = 0; c.cam.pitch = 0.2; c.cam.distance = 7; G.step(1.5, 0.1)
    for (let i = 0; i < 4000 && globalThis.__lodBusy?.(); i++) { G.step(0.05, 0.05); await new Promise(f => setTimeout(f, 4)) } // coarse levels are made in a worker, so let its answers in
    G.step(0.5, 0.1)
    const rows = {}, passes = {}, orig = r.renderBufferDirect
    r.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
      const a = info.render.triangles, k = info.render.calls; orig.call(r, cam, scene, geo, mat, obj, grp); const t = info.render.triangles - a, d = info.render.calls - k; if (t < 3) return
      const pass = mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial || /depth|shadow/i.test(mat.name) || scene === null ? 'shadow' : cam === c.cam.camera ? 'main' : 'mirror/other'
      let p = obj, path = []; while (p && !p.isScene) { if (p.name) path.unshift(p.name); p = p.parent }
      const o = (path[0] ?? '(unnamed ' + (mat.name || mat.type) + ')') + (path[1] ? '/' + path[1] : ''), e = rows[o] ??= {}; e[pass] = (e[pass] ?? 0) + t; e.calls = (e.calls ?? 0) + d; passes[pass] = (passes[pass] ?? 0) + t
    }
    info.reset(); G.render(); r.renderBufferDirect = orig
    res[n] = { total: info.render.triangles, calls: info.render.calls, passes, rows: Object.entries(rows).map(([k, v]) => [k, (v.main ?? 0) + (v.shadow ?? 0) + (v['mirror/other'] ?? 0), v]).sort((a, b) => b[1] - a[1]).slice(0, 14) }
  }
  return res
}, spots)
const K = v => ((v ?? 0) / 1000).toFixed(0).padStart(6) + 'k'
for (const [n, s] of Object.entries(out)) { console.log(`\n${n} (${q}): ${(s.total / 1e6).toFixed(2)}M triangles, ${s.calls} calls | ` + Object.entries(s.passes).map(([k, v]) => k + K(v)).join(', ')); if (!process.argv.includes('--short')) for (const [k, t, v] of s.rows) console.log(K(t), 'main' + K(v.main), 'shadow' + K(v.shadow), 'other' + K(v['mirror/other']), String(v.calls).padStart(4) + ' calls ', k) }
await g.close()
const LIMIT = { low: 1.0e6, medium: 2.2e6, high: 3.5e6 }[q], over = Object.entries(out).filter(([, s]) => s.total > LIMIT)
console.log(`\nlimit for ${q}: ${LIMIT / 1e6}M. ` + (over.length ? 'OVER at ' + over.map(o => o[0]).join(', ') : 'All spots within it.')); process.exit(over.length && process.argv.includes('--gate') ? 1 : 0)
