/** The lens in the round room of the lighthouse: never through the curved wall, wherever one stands and looks. node tools/roundroom.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async () => { const G = __game, c = G.ctx, P = c.player, L = c.cam.camera.position; globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}
  const { owned, ROOMS } = await import('/src/house/plan.ts'), { place } = await import('/src/critters/indoor.ts'), R = ROOMS.find(q => q.round), had = new Set(owned); owned.clear(); owned.add(R.id); const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, k = (R.x1 - R.x0) / 2, V = G.THREE.Vector3, out = new V(); let n = 0, worst = 0, bad = 0
  for (let a = 0; a < 6.28; a += .26) for (const q of [0, .4, .75, .93]) for (let y = 0; y < 6.28; y += .2) for (const p of [.12, .5, .9]) { place(new V(cx + Math.sin(a) * q * (k - .3), .9, cz + Math.cos(a) * q * (k - .3)), y, p, 4.4, out); const d = Math.hypot(out.x - cx, out.z - cz); n++; worst = Math.max(worst, d); if (!(d < k - .1)) bad++ }
  owned.clear(); for (const q of had) owned.add(q); return { n, worst: worst.toFixed(2), wall: k.toFixed(2), bad } })
console.log(`${r.n} views, furthest from the middle ${r.worst} m, the wall at ${r.wall} m, ${r.bad} outside`); const e = g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 3); console.log(e.join('\n')); await g.close(); process.exit(r.bad || e.length ? 1 : 0)
