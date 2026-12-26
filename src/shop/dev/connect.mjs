/* Does anything float? Builds pieces and measures them: node src/shop/dev/connect.mjs [--n 5000] [--form ring] [--old] [--ids a,b] [--all]
 * Exits 1 if any part of any piece is loose, a stone is run through, or a hole is blocked. Runs in node, on all cores, without a browser. */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { register } from 'node:module'
import { cpus } from 'node:os'
const arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? undefined : process.argv[i + 1]?.startsWith('--') ? true : process.argv[i + 1] ?? true }
if (isMainThread) {
  const N = +(arg('n') ?? 5000), W = Math.min(cpus().length, 4), t0 = Date.now(), all = []
  await Promise.all(Array.from({ length: W }, (_, w) => new Promise((ok, no) => { const k = new Worker(new URL(import.meta.url), { workerData: { w, W, N, form: arg('form'), design: arg('design'), old: !!arg('old'), ids: arg('ids') }, execArgv: ['--experimental-transform-types', '--no-warnings'] }); k.on('message', m => all.push(...m)); k.on('error', no); k.on('exit', ok) })))
  const kinds = new Map(); let failed = 0
  for (const r of all) { if (r.faults.length) failed++; for (const f of r.faults) { const k = `${r.kind} | ${f.k}`, o = kinds.get(k) ?? { n: 0, worst: 0, id: '' }; o.n++; if (f.v >= o.worst) { o.worst = f.v; o.id = r.id } kinds.set(k, o) } }
  for (const [k, o] of [...kinds].sort((a, b) => b[1].n - a[1].n).slice(0, +(arg('top') ?? 60))) console.log(`${String(o.n).padStart(5)}  ${k}  worst ${o.worst.toFixed(2)}  ${o.id}`)
  console.log(`${all.length} pieces, ${failed} with faults, ${kinds.size} kinds of fault, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(failed ? 1 : 0)
} else {
  globalThis.window ??= globalThis
  const { inspect } = await import('../jewelry/check.ts'), { forge, holesOf, mmOf } = await import('../jewelry/model.ts'), { watch } = await import('../jewelry/smith.ts'), S = await import('../jewelry/spec.ts')
  /** a closed body whose outside is drawn on the inside: you look through its front at its far wall */
  const insideOut = g => { const p = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3; g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], c = [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2]; if (Math.max(...s) < 0.1) return false
    let v = 0; for (let i = 0; i < n; i += 3) { const q = [0, 1, 2].map(k => (ix ? ix[i + k] : i + k) * 3), [x, y, z] = q.map(a => [p[a] - c[0], p[a + 1] - c[1], p[a + 2] - c[2]]); v += x[0] * (y[1] * z[2] - y[2] * z[1]) + x[1] * (y[2] * z[0] - y[0] * z[2]) + x[2] * (y[0] * z[1] - y[1] * z[0]) } return v / 6 < -0.02 * s[0] * s[1] * s[2] }
  const { w, W, N, form, design, ids } = workerData, out = []; let h = 7; const r = () => (h = (h * 16807) % 2147483647) / 2147483647, of = a => a[Math.floor(r() * a.length)]
  const list = ids ? ids.split(',').map(S.decode) : Array.from({ length: N }, (_, i) => S.sample(i, of, form, design))
  for (let i = w; i < list.length; i += W) {
    const p = list[i], id = S.encode(p), kind = p.form + (p.design ? '.' + p.design : ''), faults = []
    try {
      for (const side of p.form === 'earrings' ? [1, -1] : [0]) { // two earrings are two bodies
        const look = on => { watch.on = on; const S0 = forge(p), all = S0.made; for (const q of all) if (!q.stone && q.of === 'metal' && !q.g.userData.lining && insideOut(q.g)) faults.push({ k: `inside out: ${q.who.split('<')[0] || 'part'}`, v: 1 }); return inspect(side ? all.filter(q => { q.g.computeBoundingBox(); return (q.g.boundingBox.min.x + q.g.boundingBox.max.x) * side > 0 }) : all, mmOf(p), holesOf(p), undefined, S0.units) }
        let m = look(false); if (m.groups.length || m.sunk.length || m.hole.length || m.bad.length) m = look(true) // names are slow to find, so only for the bad ones
      for (const g of m.groups) faults.push({ k: `loose: ${g.who.slice(0, 3).join(' + ').slice(0, 110)}`, v: g.gap }); for (const g of m.sunk) faults.push({ k: `run through: ${g.who}`, v: g.depth }); for (const g of m.hole) faults.push({ k: `in the hole: ${g.who}`, v: g.depth }); for (const b of m.bad) faults.push({ k: b.replace(/ [\d.]+ mm from/, ' away from'), v: 9 })
      }
    } catch (e) { faults.push({ k: 'broke: ' + String(e.stack).split('\n').slice(0, 2).join(' '), v: 9 }) }
    out.push({ id, kind, faults })
  }
  parentPort.postMessage(out)
}
