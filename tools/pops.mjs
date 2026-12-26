/* What changes shape as one walks? Draws one view twice with the camera held still, the second time with every plant told that the eye is a metre further on,
 * so the difference is level-of-detail swaps and shrinking near the lens, and nothing else.   node tools/pops.mjs [quality] [--out name] [--kinds]
 * Prints, for each place, the share of the picture that changes clearly, and with --kinds which plants did it (slow). With --out also .shots/<name>N.jpg: before, after, difference. */
import { open } from './lib.mjs'
import { mkdirSync } from 'node:fs'
const a = process.argv.slice(2), q = a[0] && !a[0].startsWith('-') ? a[0] : 'high', name = a.includes('--out') ? a[a.indexOf('--out') + 1] : null; mkdirSync('.shots', { recursive: true })
const PLACES = [['meadow', 36, -8, .6], ['road by the house', -8, 76, 3.1], ['old wood', -120, 14, 2.2], ['riverbank', 60, 6, 1.2], ['mushroom wood', 75.7, 142.7, 4], ['falls', 108, -84, 2.4], ['downs', 200, 420, 2.6], ['marsh', -90, 372, .8], ['creek', -112, 474, 5.3], ['lavender road', -58, 496, 2.6]]
const g = await open({ w: 960, h: 540, q }); await g.page.addStyleTag({ content: '#ui,.hud{display:none!important}' })
for (let i = 0; i < PLACES.length; i++) {
  const [label, x, z, yaw] = PLACES[i], r = await g.page.evaluate(async ([x, z, yaw, pic, each]) => {
    const G = __game, c = G.ctx, { shared } = await import('/src/world/flora/material.ts'), { all } = await import('/src/world/flora/scatter.ts'), gl = c.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight
    c.clock.hour = 11; c.player.teleport(x, z, yaw); G.setCam?.(null); c.cam.yaw = yaw; c.cam.pitch = .14; c.cam.distance = 6; G.step(1.5, .05)
    if (window.__sower && Math.max(Math.abs(x), Math.abs(z)) > 250) await __sower.all(x, z); for (let k = 0; k < 2000 && !window.__weeded; k++) G.step(.05, .05); G.step(.5, .05)
    const eye = shared.uEye.value, set = eye.constructor.prototype.copy, put = eye.constructor.prototype.set, d = c.cam.camera.getWorldDirection(eye.clone()); d.y = 0; d.normalize()
    const shoot = (by, skip) => { const at = c.cam.camera.position.clone().addScaledVector(d, by); eye.copy = function () { return put.call(this, at.x, at.y, at.z) }; eye.setFromMatrixPosition = eye.copy; put.call(eye, at.x, at.y, at.z)
      const hid = []; if (skip) for (const s of all) if (skip(s)) for (const l of s.draws) if (l.mesh.visible) { l.mesh.visible = false; hid.push(l.mesh) }
      G.render(); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); for (const m of hid) m.visible = true; delete eye.copy; delete eye.setFromMatrixPosition; return p }
    const diff = (p, q) => { let n = 0; for (let k = 0; k < p.length; k += 4) if (Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]) > 60) n++; return n / (W * H) * 100 }
    shoot(0); const still = diff(shoot(0), shoot(0)), A = shoot(0), B = shoot(1), total = diff(A, B), kinds = {}
    { const m = []; c.spaces.world.scene.traverse(o => { if (o.visible && /^flora:grass/.test(o.name)) m.push(o) }); for (const o of m) o.visible = false; kinds['(blades of grass)'] = +(total - diff(shoot(0), shoot(1))).toFixed(2); for (const o of m) o.visible = true }
    if (each) for (const k of new Set(all.map(s => s.name.replace(/^land:/, '').replace(/\d*(:\w+)?$/, '')))) { const skip = s => s.name.replace(/^land:/, '').replace(/\d*(:\w+)?$/, '') === k; if (!all.some(s => skip(s) && s.draws.some(l => l.mesh.visible && l.n))) continue; const without = diff(shoot(0, skip), shoot(1, skip)); if (total - without > .03) kinds[k] = +(total - without).toFixed(2) }
    let url = null; if (pic) { const cv = document.createElement('canvas'); cv.width = W * 3; cv.height = H; const x2 = cv.getContext('2d'); [A, B, A.map((v, k) => k % 4 === 3 ? 255 : Math.min(255, Math.abs(v - B[k]) * 2))].forEach((p, j) => { const im = x2.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(p.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let k = 3; k < im.data.length; k += 4) im.data[k] = 255; x2.putImageData(im, j * W, 0) }); url = cv.toDataURL('image/jpeg', .88) }
    return { still: +still.toFixed(2), total: +total.toFixed(2), kinds, url }
  }, [x, z, yaw, !!name, a.includes('--kinds')])
  if (r.url) (await import('node:fs')).writeFileSync(`.shots/${name}${i}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'))
  console.log(label.padEnd(18), `standing still ${r.still}%  one metre on ${r.total}%  `, Object.entries(r.kinds).sort((p, q) => q[1] - p[1]).slice(0, 8).map(e => e.join(' ')).join(', '))
}
await g.close()
