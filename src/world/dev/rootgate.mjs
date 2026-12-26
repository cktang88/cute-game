/* The Root Arch: opens once the giants stand, opens after its limit when they never do, holds while shut, and lets out whoever comes from inside. `node src/world/dev/rootgate.mjs` */
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 960, h: 540, q: 'low', params: '&wide=all' }); g.page.setDefaultTimeout(400000)
const r = await g.page.evaluate(async () => {
  const c = __game.ctx, G = (await import('/src/world/wide/rootgate.ts')).gateTest, P = c.player.position, out = {}; c.clock.hour = 11
  const side = () => (P.x - G.AT.x) * Math.sin(G.AT.yaw) + (P.z - G.AT.z) * Math.cos(G.AT.yaw)
  const stand = v => { const [x, z] = G.at(0, v); c.player.teleport(x, z, v < 0 ? G.AT.yaw : G.AT.yaw + Math.PI) }
  const walk = (v, secs) => { stand(v); c.cam.yaw = (v < 0 ? G.AT.yaw : G.AT.yaw + Math.PI) + Math.PI; const k = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyW', key: 'w', bubbles: true })); k(1); let t = 0; const s0 = Math.sign(v); while (t < secs && !(Math.sign(side()) !== s0 && Math.abs(side()) > 2)) { __game.step(1 / 30); t += 1 / 30 } k(0); return { through: Math.sign(side()) !== s0 && Math.abs(side()) > 2, t: +t.toFixed(1), open: +G.open.toFixed(2) } }
  // 1: no trees yet (the sower has not run at this place): only the limit may open it
  G.shut(); const api = await import('/src/world/flora/api.ts'); stand(-8); out.standsAtFirst = api.forestStands(-300, -30); out.cold = walk(-8, 25)
  // 2: from inside, shut behind one
  G.shut(); out.inside = walk(8, 12)
  // 3: with the giants there
  for (let w = 0; !window.__sower && w < 400; w++) { __game.step(.02); await new Promise(f => setTimeout(f, 50)) } stand(-8); for (let k = 0; k < 3; k++) { __game.step(.3); await window.__sower.all(-300, -30) } out.stands = api.forestStands(-300, -30); G.shut(); out.warm = walk(-8, 20)
  return out
})
console.log(r); assert(r.cold.through, 'locked out'); assert(r.cold.t < 9 + 3.4 + 6, 'the limit does not hold'); assert(r.inside.through, 'locked in'); assert(r.stands, 'the giants never stand'); assert(r.warm.through && r.warm.t < 7, 'slow though the giants stand')
const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); assert(!bad.length, bad.join('\n')); await g.close(); console.log('ok')
