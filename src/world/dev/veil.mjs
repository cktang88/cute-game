/* Nothing one can see may be left out: the same picture with everything drawn and with what the hills hide left out, from many places and heights. `node src/world/dev/veil.mjs` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 480, h: 270, q: 'medium', params: '&wide=all' }); g.page.setDefaultTimeout(280000); let worst = 0
const spots = [[-430, -94], [-586, -206], [-318, -44], [-241, 0], [-200, 19], [-150, 20], [0, 0], [60, 60], [-60, 90], [120, 170], [95, 205], [60, 230], [76, 352], [231, 540], [174, 556], [-87, 620], [340, 540], [-300, 300], [0, -300], [300, -200], [300, 160]]
for (const [x, z] of spots) for (const up of [0, 26]) for (const turn of [0, 2.1, 4.2]) {
  const r = await g.page.evaluate(async ([x, z, up, turn]) => { const c = __game.ctx, V = (await import('/src/world/wide/veil.ts')).veilTest; c.clock.hour = 11
    if (turn === 0) { c.player.teleport(x, z, 0); for (let i = 0; i < 12; i++) __game.step(1 / 30) } const cam = c.cam.camera, P = c.player.position, eye = P.clone(); eye.y += 2.2 + up; const to = eye.clone(); to.x += Math.sin(turn) * 50; to.z += Math.cos(turn) * 50; to.y -= up * 0.4; c.cam.focus({ position: eye, target: to, fov: 60, soft: 0 }); for (let i = 0; i < 3; i++) __game.step(1 / 30)
    const cv = c.renderer.domElement, d = document.createElement('canvas'); d.width = 480; d.height = 270; const q = d.getContext('2d', { willReadFrequently: true }), I = c.renderer.info; I.autoReset = false
    const shot = off => { V.off = off; V.all(c); for (let k = 0; k < 3; k++) __game.render(); I.reset(); __game.render(); const n = [I.render.triangles, I.render.calls]; q.drawImage(cv, 0, 0, 480, 270); return { n, p: q.getImageData(0, 0, 480, 270).data } }
    const a = shot(true), a2 = shot(true), b = shot(false); const far = (m, n) => { let k = 0; for (let i = 0; i < m.length; i += 4) if (Math.abs(m[i] - n[i]) + Math.abs(m[i + 1] - n[i + 1]) + Math.abs(m[i + 2] - n[i + 2]) > 60) k++; return k }
    c.cam.focus(null); return { noise: far(a.p, a2.p), diff: far(a.p, b.p), all: a.n, now: b.n, hid: V.things.filter(t => t.hid).length } }, [x, z, up, turn])
  const bad = r.diff - r.noise; worst = Math.max(worst, bad); if (turn === 0 || bad > 12) console.log(x, z, 'up', up, 'turn', turn, JSON.stringify(r)); if (bad > 12) await g.page.screenshot({ path: `.shots/veil-${x}-${z}-${up}-${turn}.jpg`, type: 'jpeg', timeout: 120000 })
}
console.log('worst', worst, 'pixels of 129600'); const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close(); assert(worst <= 12, 'something that can be seen is not drawn'); console.log('ok')
