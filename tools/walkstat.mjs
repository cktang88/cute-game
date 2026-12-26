const { open } = await import(process.cwd() + '/tools/lib.mjs')
const g = await open({ w: 1024, h: 576 }), { page } = g
await page.evaluate(async () => { window.R = await import('/src/gather/rarefinds.ts'); window.Y = await import('/src/world/layout.ts'); window.__game.setCam?.(null) })
const seen = {}; let n = 0
for (let lap = 0; lap < 4; lap++) for (const [a, b] of [['home', 'village'], ['village', 'falls'], ['falls', 'mushrooms'], ['mushrooms', 'stones'], ['stones', 'greattree'], ['greattree', 'home']]) {
  const r = await page.evaluate(async ([a, b, lap]) => { const c = window.__game.ctx, Y = window.Y, R = window.R, q = id => { try { return Y.poi(id) } catch { return null } }; const A = q(a), B = q(b); if (!A || !B) return a + b + '?'; R.rareLuck.times = 8; c.clock.hour = 11 + lap * 4; const L = Math.hypot(B.x - A.x, B.z - A.z), out = {}, yaw0 = Math.atan2(B.x - A.x, B.z - A.z), V = c.player.position.constructor; let steps = 0
    for (let d = 0; d < L; d += 0.9) { const w = Math.sin(d / 23 + lap) * 9, x = A.x + Math.sin(yaw0) * d + Math.cos(yaw0) * w, z = A.z + Math.cos(yaw0) * d - Math.sin(yaw0) * w, yaw = yaw0 + Math.cos(d / 23 + lap) * 9 / 23; if (Y.waterAt(x, z) > -Infinity) continue; c.player.teleport(x, z, yaw); c.cam.yaw = yaw + Math.PI; window.__game.step(0.05); steps++; if (steps % 25 === 0) await 0
      const cam = c.cam.camera; cam.updateMatrixWorld(); for (const l of R.rareDev.live) { const k = l.r.id + Math.round(l.x) + ',' + Math.round(l.z), o = out[k] ??= { id: l.r.id, near: 999, px: 0, t: 0 }, D = Math.hypot(l.x - x, l.z - z); o.near = Math.min(o.near, D); const p = new V(l.x, l.y + l.r.size / 2, l.z), e = cam.position.distanceTo(p); p.project(cam); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9 && p.z < 1) { const px = l.r.size / e / Math.tan(cam.fov * Math.PI / 360) * 288; o.px = Math.max(o.px, px); if (px > 25) o.t += 0.9 / 4.5 } } }
    R.rareDev.clear(); return { m: steps * 0.9, out: Object.values(out) } }, [a, b, lap])
  if (typeof r === 'string') { console.log(r); continue } n += r.m; for (const o of r.out) console.log(o.id.padEnd(20), 'nearest', o.near.toFixed(0), 'm, biggest', o.px.toFixed(0), 'px, over 25 px for', o.t.toFixed(1), 's')
}
console.log(Math.round(n), 'm'); await g.close()
