/** How much the camera moves that nobody asked for: the same walk with the lively camera and the steady one. node tools/comfort.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const out = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, { setSettings } = await import('/src/core/settings.ts'), res = {}; c.renderer.render = () => {}
  const key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }))
  for (const [name, set] of [['lively', { calmCamera: false, follow: 'firm' }], ['steady', { calmCamera: true, follow: 'gentle' }]]) {
    setSettings(set); await c.enter('world', -4, 40, 0); G.step(2); const cam = c.cam.camera, f = cam.getWorldDirection(cam.position.clone()), H = 1 / 60
    let y0 = Math.atan2(f.x, f.z), v0 = 0, x0 = cam.position.x, yy = cam.position.y, z0 = cam.position.z, turn = 0, most = 0, acc = 0, fmin = 99, fmax = 0, up = 0, n = 0, hid = 0, u0 = 0, bob = 0, moved = 0; const p0 = c.player.position.clone()
    const run = (sec, keys, hop) => { for (const k of keys) key(k, true); for (let t = 0; t < sec; t += H) { if (hop) { if (Math.abs(t % 1.4) < H) key('Space', true); if (Math.abs(t % 1.4 - 0.1) < H) key('Space', false) }
      G.step(H, H); cam.getWorldDirection(f); const y = Math.atan2(f.x, f.z), d = Math.atan2(Math.sin(y - y0), Math.cos(y - y0)) / H * 57.3; turn += Math.abs(d) * H; most = Math.max(most, Math.abs(d)); acc = Math.max(acc, Math.abs(d - v0)); v0 = d; y0 = y; fmin = Math.min(fmin, cam.fov); fmax = Math.max(fmax, cam.fov); const u = (cam.position.y - yy) / H; bob += (u - u0) ** 2; u0 = u; up = Math.max(up, Math.abs(u)); yy = cam.position.y; if (!c.player.object.visible) hid++; n++ } for (const k of keys) key(k, false); key('Space', false) }
    run(3, ['KeyW']); run(3, ['KeyD']); run(2, ['KeyA', 'ShiftLeft']); run(3, ['KeyW', 'ShiftLeft']); run(2.5, ['KeyS']); run(4.2, ['KeyW'], true); run(2, ['KeyA']); run(2, []); moved = c.player.position.distanceTo(p0)
    res[name] = { 'fastest turn by itself, deg/s': Math.round(most), 'turned in all, deg': Math.round(turn), 'sharpest change of turn, deg/s a frame': +acc.toFixed(1), 'zoom, deg': +(fmax - fmin).toFixed(1), 'fastest up or down, m/s': +up.toFixed(2), 'shake up and down': +Math.sqrt(bob / n).toFixed(3), 'hero not drawn, %': +(hid / n * 100).toFixed(1), 'walked, m': +moved.toFixed(0) }
  }
  return res
})
console.table(out); await g.close(); const s = out.steady; if (s['zoom, deg'] > 0.1 || s['fastest turn by itself, deg/s'] > 40 || s['fastest up or down, m/s'] > 5) { console.log('FAIL'); process.exit(1) } console.log('ok')
