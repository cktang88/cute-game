/* Walks through every doorway while the view turns: is there ever a wall between the lens and the hero? node tools/arch.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const [lines, bad] = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, T = G.THREE, P = c.player, C = c.cam, cam = C.camera, out = []; globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}
  const { ROOMS, OPENINGS, owned, passages, planChanged, inRoom } = await import('/src/house/plan.ts'), { look } = await import('/src/critters/input.ts'), { settings } = await import('/src/core/settings.ts'); let bad = 0
  void c.enter('house', 0, 3, Math.PI); for (let i = 0; i < 60; i++) { G.step(1 / 30); if (i % 15 === 0) await new Promise(r => setTimeout(r, 20)) } for (const r of ROOMS) owned.add(r.id); planChanged()
  const doors = passages(), air = (x, z) => ROOMS.some(r => inRoom(r, x, z, 0)) || doors.some(d => { const ns = d.hx > d.hz; return Math.abs(x - d.x) < d.hx + (ns ? 0 : .3) && Math.abs(z - d.z) < d.hz + (ns ? .3 : 0) })
  const seen = () => { const a = cam.position, b = P.position; for (let i = 1; i < 40; i++) { const k = i / 40; if (!air(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false } return true }
  for (const calm of [true, false]) { settings.calmCamera = calm; let n = 0, hid = 0, runs = 0, badRuns = 0, longest = 0, most = 0, jumps = 0; const w = []
    for (const d of doors) { const o = OPENINGS.find(q => q.id === d.id), ns = d.hx > d.hz /* the wall runs along x: go along z */; for (const way of [1, -1]) for (const turn of [0, .8, -.8, 1.6, -1.6, 3, -3]) for (const side of [0, .5]) {
      const dx = ns ? 0 : way, dz = ns ? way : 0, x0 = d.x - dx * 1.7 + (ns ? side * d.hx : 0), z0 = d.z - dz * 1.7 + (ns ? 0 : side * d.hz); if (!air(x0, z0) || !air(d.x + dx * 1.6, d.z + dz * 1.6)) continue
      P.teleport(x0, z0, Math.atan2(dx, dz)); C.yaw = Math.atan2(-dx, -dz); C.pitch = .2; C.snap(); C.update(1 / 30, P.near); const was = cam.position.clone(); let run = 0, here = 0; runs++
      for (let k = 0; k < 90; k++) { const t = k / 30; look.idle = t > .7 && t < 1.2 ? 0 : 1; if (t < 1.1) { P.position.x += dx * 3 / 30; P.position.z += dz * 3 / 30; P.velocity.set(dx * 3, 0, dz * 3) } else P.velocity.set(0, 0, 0); if (t > .7 && t < 1.2) C.yaw += turn / 15; C.update(1 / 30, P.near); n++; if (!seen()) { hid++; here++; run++; longest = Math.max(longest, run) } else run = 0; const m = cam.position.distanceTo(was) * 30; most = Math.max(most, m); if (m > 25) jumps++; was.copy(cam.position) }
      if (here) { badRuns++; if (w.length < 6) w.push(`${d.id} ${way} turn ${turn} side ${side}: ${here}`) } } }
    out.push(`${hid ? 'FAIL' : 'ok  '} ${calm ? 'calm' : 'free'} camera: ${runs} walks, ${n} views, a wall in between in ${hid} (${badRuns} walks, longest ${(longest / 30).toFixed(2)} s); fastest ${most.toFixed(0)} m/s, ${jumps} frames over 25 m/s ${w.join(' | ')}`); if (hid) bad++ } return [out, bad] })
console.log(lines.join('\n')); await g.close(); process.exit(bad ? 1 : 0)
