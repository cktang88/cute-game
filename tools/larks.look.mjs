/** The skylarks' poses, close to: front, three quarters and side; on the ground; on the wing. node tools/larks.look.mjs <folder> */
import { open } from './lib.mjs'
const out = process.argv[2], g = await open({ w: 1200, h: 520, q: 'high' })
await g.page.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' })
const shot = async (n, puts, gap, cam, up = 0, away = 1) => { await g.page.evaluate(async ([puts, gap, cam, up, away]) => { const G = __game, c = G.ctx, P = c.player; if (!globalThis.HB) { globalThis.requestAnimationFrame = () => 0; c.clock.hour = 10.5; P.teleport(-6, 30, 0); G.step(1); globalThis.HB = await import('/src/critters/creatures/larkbody.ts'); globalThis.H = HB.larkMeshes(6, false); c.spaces.world.scene.add(H.group) }
  const x0 = -6, z0 = 46, y = c.spaces.world.groundAt(x0, z0); H.begin(); puts.forEach((p, i) => { const x = x0 + (i - (puts.length - 1) / 2) * gap; H.put({ ...HB.newLark(), ...p, x, z: z0, y: up ? y + up : c.spaces.world.groundAt(x, z0) + .01 }, away) }); H.end(); G.setCam([x0, y + up + cam[0], z0 + cam[1], x0, y + up + cam[2], z0]); G.render(); G.render() }, [puts, gap, cam, up, away]); await g.page.screenshot({ path: `${out}/lark-${n}.png` }) }
await shot('face', [{ yaw: 0, crest: .2 }, { yaw: .7, crest: 1 }, { yaw: 1.57, crest: .5 }], .3, [.3, .85, .17])
for (const away of [6, 10, 20]) await shot('at' + away, [{ yaw: 0, crest: .2 }, { yaw: .7, crest: 1 }, { yaw: 1.57, crest: .5 }], .3, [.3, .85, .17], 0, away)
await shot('pose', [{ yaw: 1.3, peck: 1 }, { yaw: .5, puff: 1, shut: 1, crest: 0 }, { yaw: -.3, look: .6, tilt: .3, crest: 1 }, { yaw: 2.6, crest: .6 }], .34, [.4, 1.35, .13])
await shot('fly', [{ fly: 1, flap: .7, tip: .3, yaw: .5, tail: 1, pitch: .3 }, { fly: 1, flap: -.3, tip: .4, yaw: 1.2, tail: 1, pitch: .5 }, { fly: 1, flap: .9, tip: -.1, yaw: -.4, tail: 1, pitch: -.1 }], .62, [-.25, 1.9, .1], 2)
console.log(g.logs.filter(l => /error/i.test(l)).slice(0, 4).join('\n').slice(0, 1500)); await g.close()
