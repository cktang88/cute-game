/** One can always look: during a framed shot that leaves the controls free, a turn of the mouse gives the view back at once; a nudge does not; a locked scene keeps it. node tools/lookfree.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' }); let bad = 0
const r = await g.page.evaluate(async () => { const G = __game, c = G.ctx, P = c.player, { look } = await import('/src/critters/input.ts'), V = G.THREE.Vector3, out = []; globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}; P.teleport(-6, 30, 0); G.step(2, 1 / 30)
  const shot = () => c.cam.focus({ position: new V(-6, 9, 20), target: new V(-6, 6, 60), fov: 42 }), go = (n, x) => { for (let i = 0; i < n; i++) { look.x += x; if (x) look.idle = 0; G.step(1 / 30, 1 / 30) } }, held = () => c.cam.framed
  shot(); go(30, 0); out.push(['the shot is there', held()]); go(3, .02); out.push(['a nudge of the mouse leaves it', held()]); const y = c.cam.yaw; go(10, .06); out.push(['a real turn gives the view back', !held() && Math.abs(c.cam.yaw - y) > .5]); go(60, 0); out.push(['and it does not come back by itself', !held()]); c.cam.focus(null); go(60, 0)
  const un = c.input.lock('test'); shot(); go(20, 0); go(20, .06); out.push(['a scene that has the controls keeps it', held()]); un(); c.cam.focus(null); return out })
for (const [t, ok] of r) { console.log(`${ok ? 'ok ' : 'BAD'} ${t}`); if (!ok) bad++ } await g.close(); process.exit(bad)
