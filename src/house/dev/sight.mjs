/* Can you see yourself? Stands the player on every free spot of every room, looks from eight sides, and counts how much of them is hidden.
   node src/house/dev/sight.mjs [--styles bramble,hollow] [--rooms kitchen,cellar] [--grid 0.7] [--pitch 0.28] [--worst 12] [--shots name] */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, pw = createRequire('/opt/node22/lib/node_modules/')('playwright')
const s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } })
p.on('console', m => m.text().startsWith('timing') && console.log('  ', m.text())); p.on('pageerror', e => console.log('PAGEERR', e.message)); await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/house/dev/index.html?test=1&q=low`); await p.waitForFunction('window.__ready===true', null, { timeout: 120000 })
let bad = 0; for (const st of opt('styles', 'bramble,fernery,stillwater,hollow').split(',')) {
  const res = await p.evaluate(async ([st, rooms, grid, pitch]) => {
    globalThis.__nochoose = 1; const { ctx, THREE, step } = __game, H = __house, P = await import('/src/house/plan.ts'); H.showcase(); H.go(st); for (const r of P.ROOMS) if (P.owned.has(r.id) && r.cost && !H.home.items.some(q => q.room === r.id)) (await import('/src/house/starts.ts')).giftFor(r.id, true); H.home.rev++; for (const r of P.ROOMS) H.home.dirty.add(r.id); H.rf(true); step(0.5); ctx.clock.hour = 10
    const R = ctx.renderer; R.shadowMap.autoUpdate = false; const  W = 128, Hh = 72, T = new THREE.WebGLRenderTarget(W, Hh), px = new Uint8Array(W * Hh * 4), scene = H.home.scene, me = ctx.player.object, flat = new THREE.MeshBasicMaterial({ color: '#ff00ff', toneMapped: false }); const out = [], t0 = performance.now(), tm = { step: 0, draw: 0 }
    const count = () => { R.setRenderTarget(T); R.render(scene, ctx.cam.camera); R.readRenderTargetPixels(T, 0, 0, W, Hh, px); R.setRenderTarget(null); let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 240 && px[i + 1] < 12 && px[i + 2] > 240) n++; return n }
    const free = (x, z) => { for (const c of ctx.space.colliders) { if (c.y0 !== undefined && c.y0 > 1) continue; if (c.kind === 'circle') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.3) return false; continue } const q = Math.cos(c.yaw ?? 0), s = Math.sin(c.yaw ?? 0), dx = x - c.x, dz = z - c.z; if (Math.abs(dx * q - dz * s) < c.hx + 0.3 && Math.abs(dx * s + dz * q) < c.hz + 0.3) return false } return P.roomAt(x, z, 0.3) }
    for (const r of P.ROOMS) { if (!P.owned.has(r.id) || rooms && !rooms.includes(r.id)) continue
      for (let x = r.x0 + 0.4; x < r.x1; x += grid) for (let z = r.z0 + 0.4; z < r.z1; z += grid) { if (!free(x, z)) continue
        ctx.player.teleport(x, z, 0); for (let k = 0; k < 8; k++) { ctx.cam.yaw = k * Math.PI / 4; ctx.cam.pitch = pitch; ctx.cam.snap?.(); { const t = performance.now(); step(0.2, 0.1); tm.step += performance.now() - t } me.traverse(o => { if (o.isMesh) { o.userData.m0 ??= o.material; o.material = flat } }); const vis = me.visible, seen = count(), hid = []; for (const c of scene.children) { let up = me; while (up.parent && up.parent !== scene) up = up.parent; if (c !== up && c.visible) { hid.push(c); c.visible = false } } const h = scene.onBeforeRender; scene.onBeforeRender = () => {}; const all = count(); scene.onBeforeRender = h; hid.forEach(c => { c.visible = true }); me.traverse(o => { if (o.isMesh) o.material = o.userData.m0 })
          const c = ctx.cam.camera.position; out.push({ room: r.id, x: +x.toFixed(2), z: +z.toFixed(2), k, see: vis ? +(seen / Math.max(1, all)).toFixed(2) : -1, all, cam: [c.x, c.y, c.z].map(q => +q.toFixed(2)) }) } } }
    console.log('timing', Math.round(performance.now() - t0), 'steps', Math.round(tm.step), 'views', out.length); return out
  }, [st, opt('rooms', '') ? opt('rooms').split(',') : null, +opt('grid', '0.7'), +opt('pitch', '0.28')])
  const by = {}; for (const q of res) { const e = by[q.room] ??= { n: 0, lost: 0, half: 0, none: 0 }; e.n++; if (q.see < 0) e.none++; else if (q.see < 0.25) e.lost++; else if (q.see < 0.5) e.half++ }
  console.log(st); for (const r in by) console.log(' ', r.padEnd(13), `views ${by[r].n}  lost ${by[r].lost}  half hidden ${by[r].half}  too close to draw ${by[r].none}`); bad += res.filter(q => q.see >= 0 && q.see < 0.25).length
  mkdirSync('.shots', { recursive: true }); writeFileSync(`.shots/sight-${st}.json`, JSON.stringify(res)); for (const q of [...res].filter(q => q.see >= 0).sort((a, b) => a.see - b.see).slice(0, +opt('worst', '4'))) console.log('   ', JSON.stringify(q))
}
console.log('lost views', bad); await b.close(); await s.close(); process.exit(0)
