/* The hero wearing pieces in the running game, from conversation distance: node src/shop/dev/seen.mjs NAME id,id,.. [hour] [turn] [dist] -> .shots/NAME.jpg, one frame a piece */
import { open } from '../../../tools/lib.mjs'
const [name = 'seen', ids = '', hour = 10, turn = 0.45, dist = 3.2] = process.argv.slice(2), g = await open({ w: 480, h: 480, q: 'medium' }), p = g.page, list = ids.split(','), shots = []
for (const id of list) {
  await p.evaluate(({ id, hour, turn, dist }) => { const G = window.__game, c = G.ctx, P = c.player; c.clock.hour = +hour; if (!window.__at) { P.teleport(-8, 76, 0.4); window.__at = 1; G.step(1) } P.setLook({ ...P.look, necklace: id }); G.step(0.4); const cam = c.cam.camera, r = P.position, a = P.yaw + +turn, d = +dist
    c.ui.hud && 0; cam.fov = 26; cam.updateProjectionMatrix(); cam.position.set(r.x + Math.sin(a) * d, r.y + 0.75, r.z + Math.cos(a) * d); cam.lookAt(r.x, r.y + 0.52, r.z); cam.updateMatrixWorld(true); for (let i = 0; i < 2; i++) c.pipeline.render(c.space.scene, cam, 1 / 30); window.__pic = c.renderer.domElement.toDataURL('image/jpeg', 0.92) }, { id, hour, turn, dist })
  shots.push(await p.evaluate(() => window.__pic))
}
await p.evaluate(s => { document.body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(4,480px);position:fixed;inset:0;z-index:99999;background:#222">' + s.map(x => `<img width=480 height=480 src="${x}">`).join('') + '</div>' }, shots)
await p.setViewportSize({ width: 1920, height: 480 * Math.ceil(shots.length / 4) }); await p.waitForTimeout(400); await p.screenshot({ path: `.shots/${name}.jpg`, type: 'jpeg', quality: 90 }); console.log(`.shots/${name}.jpg`, g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n')); await g.close(); process.exit(0)
