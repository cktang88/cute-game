/* Who draws how often: node tools/calls.mjs [high|medium|low] ['{"footbridge":[60,22,0,0]}'] [--list pass] . x, z, player yaw, lens yaw.
 * Draw calls of one real frame by pass and owner; `small` are those whose thing is under 1.2 % of its distance, so hardly a few pixels. --shot DIR keeps the pictures. */
import { open } from './lib.mjs'
const A = process.argv.slice(2), q = ['high', 'medium', 'low'].includes(A[0]) ? A[0] : 'high', J = A.find(a => a.startsWith('{')), dir = A.includes('--shot') ? A[A.indexOf('--shot') + 1] : null, list = A.includes('--list') ? A[A.indexOf('--list') + 1] : null
const spots = J ? JSON.parse(J) : { footbridge: [60, 24, 3.1, 0], bank: [40, 52, 3.1, 0], lake: [44, -14, 3.1, 0], home: [-8, 86, 0, 0], village: [92, 122, 3.1, 0] }
const g = await open({ w: 1280, h: 720, q })
for (const [n, s] of Object.entries(spots)) {
  const o = await g.page.evaluate(async s => {
    const G = window.__game, c = G.ctx, r = c.renderer, info = r.info, T = G.THREE, sp = new T.Sphere(), eye = new T.Vector3(); info.autoReset = false; c.clock.hour = 14
    c.player.teleport(s[0], s[1], s[2]); c.cam.yaw = s[3]; c.cam.pitch = 0.2; c.cam.distance = 7; G.step(1.5, 0.1)
    for (let i = 0; i < 4000 && globalThis.__lodBusy?.(); i++) { G.step(0.05, 0.05); await new Promise(f => setTimeout(f, 4)) }
    G.step(0.5, 0.1); eye.setFromMatrixPosition(c.cam.camera.matrixWorld)
    const rows = {}, all = [], sum = { main: 0, shadow: 0, mirror: 0 }, small = { main: 0, shadow: 0, mirror: 0 }, orig = r.renderBufferDirect
    r.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
      const a = info.render.triangles, k = info.render.calls; orig.call(r, cam, scene, geo, mat, obj, grp); const t = info.render.triangles - a, d = info.render.calls - k; if (!d || !obj.parent) return
      const pass = mat.isMeshDepthMaterial || scene === null ? 'shadow' : cam === c.cam.camera ? 'main' : 'mirror'; let p = obj, path = []; while (p && !p.isScene) { if (p.name) path.unshift(p.name); p = p.parent }
      if (!geo.boundingSphere) geo.computeBoundingSphere(); const b = obj.isInstancedMesh ? (obj.boundingSphere ?? (obj.computeBoundingSphere(), obj.boundingSphere)) : geo.boundingSphere; sp.copy(b).applyMatrix4(obj.matrixWorld); const D = Math.max(0.1, sp.center.distanceTo(eye) - sp.radius), z = sp.radius / D
      const o = path[0] ?? '(' + (mat.name || mat.type) + ')', e = rows[o] ??= { main: 0, shadow: 0, mirror: 0, small: 0, t: 0 }; e[pass] += d; e.t += t; sum[pass] += d; if (z < 0.012) { small[pass] += d; e.small += d }
      all.push([pass, path.join('/') || o, mat.name || mat.type, t, +sp.radius.toFixed(2), Math.round(D), +(z * 100).toFixed(1)])
    }
    info.reset(); G.render(); r.renderBufferDirect = orig
    return { calls: info.render.calls, tris: info.render.triangles, sum, small, rows: Object.entries(rows).map(([k, v]) => [k, v.main + v.shadow + v.mirror, v]).sort((a, b) => b[1] - a[1]).slice(0, 26), all }
  }, s)
  console.log(`\n${n} (${q}): ${o.calls} calls, ${(o.tris / 1e6).toFixed(2)}M | main ${o.sum.main}, shadow ${o.sum.shadow}, mirror ${o.sum.mirror} | small ${JSON.stringify(o.small)}`)
  if (!A.includes('--short')) for (const [k, t, v] of o.rows) console.log(String(t).padStart(5), `main ${v.main} shadow ${v.shadow} mirror ${v.mirror} small ${v.small}`.padEnd(44), (v.t / 1000).toFixed(0).padStart(5) + 'k ', k)
  if (list) for (const a of o.all.filter(a => a[0] === list)) console.log('  ', a.slice(1).join(' | '))
  if (dir) await g.page.screenshot({ path: `${dir}/${n}.png` })
}
await g.close(); process.exit()
