/* Screenshots. Many shots in one boot, because booting is the slow part:
 *   node tools/shot.mjs '[{"out":"a","tp":[-8,76,3.1],"time":10},{"out":"b","cam":[0,30,120,0,5,60],"time":18.5,"eval":"__game.ctx.inventory.add(\"apple\",3)","step":1}]' [--w 1280 --h 720 --q high --verbose]
 * tp: [x,z,yaw]  time: hour  cam: [x,y,z,lookx,looky,lookz]  step: seconds simulated (default 1)  eval: JS run (and awaited) before stepping
 * hud:false hides the UI. orbit: [yaw,pitch,distance] for the follow camera. Output goes to .shots/<out>.jpg */
import { open } from './lib.mjs'
import { mkdirSync } from 'node:fs'
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }
const shots = JSON.parse(a[0]); mkdirSync('.shots', { recursive: true })
const g = await open({ w: +opt('w', 1280), h: +opt('h', 720), q: opt('q', 'high') })
for (const s of shots) {
  const t = Date.now()
  await g.page.evaluate(async s => {
    const G = window.__game, c = G.ctx
    if (s.time !== undefined) c.clock.hour = s.time
    if (s.tp) c.player.teleport(...s.tp)
    if (s.orbit) { c.cam.yaw = s.orbit[0]; c.cam.pitch = s.orbit[1]; c.cam.distance = s.orbit[2] }
    G.setCam(s.cam ?? null)
    if (s.eval) await (0, eval)(`(async()=>{${s.eval}})()`)
    G.step(s.step ?? 1); document.getElementById('ui').style.display = s.hud === false ? 'none' : ''
    G.render(); G.render()
  }, s)
  await g.page.waitForTimeout(s.wait ?? 350)
  await g.page.screenshot({ path: `.shots/${s.out}.jpg`, type: 'jpeg', quality: 88, timeout: 120000 }); console.log(`.shots/${s.out}.jpg ${Date.now() - t}ms`)
}
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); console.log(opt('verbose') !== undefined || a.includes('--verbose') ? g.logs.join('\n') : bad.join('\n') || 'no errors'); await g.close()
