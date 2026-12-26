/** The calm camera in water, gliding, climbing, on stairs and slopes, at 60, 30 and 20 frames a second: how much of what it does nobody asked for. node tools/comfort-all.mjs [name] */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const out = await g.page.evaluate(async only => {
  const G = __game, c = G.ctx, P = c.player, { setSettings } = await import('/src/core/settings.ts'), { heightAt } = await import('/src/world/layout.ts'), res = {}; c.renderer.render = () => {}; setSettings({ calmCamera: true, follow: 'gentle' })
  const key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true })), keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space'], off = () => keys.forEach(k => key(k, false))
  await c.enter('world', -4, 40, 0); G.step(1)
  /* open water, and a high place to jump from */
  let wet = null; for (let x = -200; x < 200 && !wet; x += 6) for (let z = -200; z < 200; z += 6) { const deep = (a, b) => c.space.waterAt(a, b) - heightAt(a, b) > 1.5; if (deep(x, z) && deep(x + 14, z) && deep(x - 14, z) && deep(x, z + 14) && deep(x, z - 14)) { wet = [x, z]; break } }
  const shore = [wet[0], wet[1]]; while (c.space.waterAt(...shore) > heightAt(...shore) - 0.3) shore[0] += 0.5
  let steep = [0, 0, 0]; for (let x = -180; x < 180; x += 7) for (let z = -180; z < 180; z += 7) { const h = heightAt(x, z), s = heightAt(x, z - 8) - h; if (c.space.waterAt(x, z) < h && s > 2.5 && s < 5 && s > steep[2]) steep = [x, z, s] }
  /* something waist high to climb on to, with nothing before it */
  const LEDGE = { x: 0, z: 0, yaw: 0 }; for (const k of c.space.colliders) if (k.kind !== 'circle' && !k.noClimb && k.y1 !== undefined) { const g0 = heightAt(k.x, k.z), t = k.y1 - g0; if (t > 0.9 && t < 1.25 && k.hx > 0.5 && k.hz > 0.5) { const yaw = (k.yaw ?? 0), d = k.hz + 1.6, x = k.x - Math.sin(yaw) * d, z = k.z - Math.cos(yaw) * d; if (Math.abs(heightAt(x, z) - g0) < 0.15 && ![...c.space.colliders].some(q => q !== k && Math.hypot(q.x - x, q.z - z) < 1.5 + (q.r ?? q.hx))) { Object.assign(LEDGE, { x, z, yaw }); break } } }
  let shots = 0; const focus = c.cam.focus; c.cam.focus = n => { if (n) shots++; focus.call(c.cam, n) } /* a shot the game has framed is a cut, and not the follow camera's doing */
  const cases = {
    swim: [wet, 0, 7, t => { key('KeyW', t % 3 < 2.2); key('KeyD', t % 5 > 3.4) }], 'out of the water': [[shore[0] - 5, shore[1]], Math.PI / 2, 6, () => key('KeyW', true)],
    glide: [[60, 96], 0, 7, t => { key('KeyW', true); key('Space', true); key('ShiftLeft', t % 2.5 > 2.3); key('KeyD', t % 4 > 3) }, 14], 'climbing up and jumping off': [[LEDGE.x, LEDGE.z], LEDGE.yaw, 5, t => { key('KeyW', t < 1.4 || t > 2); key('Space', t > 0.7 && t < 0.9) }],
    slope: [steep, Math.PI, 5, () => key('KeyW', true)], 'slope down, running': [[steep[0], steep[1] - 8], 0, 5, () => { key('KeyW', true); key('ShiftLeft', true) }],
    'hops on a slope': [steep, Math.PI, 5, t => { key('KeyW', true); key('Space', t % 1.2 < 0.12) }], bridge: null, village: [[60, 96], 0, 9, t => { key('KeyW', t % 4 < 2.5); key('KeyD', t % 4 > 2); key('ShiftLeft', t > 4) }]
  }; delete cases.bridge
  P.teleport(60, 96, 0); for (let i = 0; i < 14; i++) { G.step(1); await new Promise(r => setTimeout(r, 30)) } /* the arrival shot */
  for (const [name, [at, yaw, sec, play, high]] of Object.entries(cases)) for (const fps of [60, 30, 20]) {
    if (only && !name.includes(only)) continue
    off(); await new Promise(r => setTimeout(r, 30)); if (c.space.id !== 'world') await c.enter('world', 0, 0, 0); P.teleport(at[0], at[1], yaw); c.cam.yaw = yaw + Math.PI; c.cam.pitch = 0.28; c.cam.snap(); G.step(high ? 0.1 : 1.5); if (high) { P.position.y += high; key('Space', true); key('KeyW', true); G.step(1); } const cam = c.cam.camera, H = 1 / fps, f = cam.getWorldDirection(cam.position.clone()), last = cam.position.clone(), hero = P.position.clone(), d = last.clone(), e = last.clone()
    let y0 = Math.atan2(f.x, f.z), p0 = Math.asin(f.y), turn = 0, tilt = 0, most = 0, bob = 0, u0 = 0, n = 0, slip = 0, fov0 = 99, fov1 = 0, worst = 0, jolt = 0; const shot0 = shots, states = new Set, log = []
    for (let t = 0; t < sec; t += H) { play(t); G.step(H, H); states.add(P.state); cam.getWorldDirection(f); const y = Math.atan2(f.x, f.z), q = Math.asin(f.y), a = Math.abs(Math.atan2(Math.sin(y - y0), Math.cos(y - y0))) / H * 57.3, b = Math.abs(q - p0) / H * 57.3; most = Math.max(most, a); turn += a * H; tilt = Math.max(tilt, b); y0 = y; p0 = q
      if (only) log.push([t.toFixed(2), P.state, c.space.id, ...P.position.toArray().map(v => v.toFixed(2)), "|", ...cam.position.toArray().map(v => v.toFixed(2)), (p0 * 57.3).toFixed(1)].join(" "));
      d.subVectors(cam.position, last); e.subVectors(P.position, hero); const u = d.y / H, rel = d.clone().sub(e).length() / H; slip = Math.max(slip, rel); if (n && Math.abs(u - u0) > jolt) { jolt = Math.abs(u - u0); worst = t } bob += (u - u0) ** 2; u0 = u; n++; last.copy(cam.position); hero.copy(P.position); fov0 = Math.min(fov0, cam.fov); fov1 = Math.max(fov1, cam.fov) }
    if (only) res.log = (res.log ?? "") + `\n== ${name} ${fps}\n` + log.filter((_, i) => i % 2 === 0).join("\n");
    res[`${name} ${fps}`] = { state: [...states].join(' ').slice(0, 26), 'turn deg/s': +most.toFixed(0), 'tilt deg/s': +tilt.toFixed(0), 'against the hero m/s': +slip.toFixed(1), 'sharpest change up or down m/s': +jolt.toFixed(1), at: +worst.toFixed(1), 'shake m/s2': +(Math.sqrt(bob / n) * fps).toFixed(1), zoom: +(fov1 - fov0).toFixed(1), 'framed shots': shots - shot0 } }
  off(); return res
}, process.argv[2])
if (out.log) { console.log(out.log); delete out.log }
console.table(out); await g.close()
