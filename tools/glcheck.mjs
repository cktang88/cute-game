/* Stands close to every group of things drawn together (core/fuse.ts), looks four ways, and asks after each picture whether a draw was refused. A refused draw is a thing nobody sees.
   node tools/glcheck.mjs [low|medium|high] : some minutes. */
import { open } from './lib.mjs'
const q = process.argv[2] ?? 'low', g = await open({ w: 128, h: 72, q })
const r = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, R = c.renderer, gl = R.getContext(), { fuses } = await import('/src/core/fuse.ts'), wait = async n => { for (let i = 0; i < n && globalThis.__lodBusy?.(); i++) { G.step(0.05, 0.05); await new Promise(f => setTimeout(f, 4)) } }
  c.clock.hour = 12; G.step(1); await wait(4000); const spots = new Map(), v = new G.THREE.Vector3(); let members = 0
  for (const f of fuses) for (const m of f.members) { if (m.gone) continue; members++; v.copy(m.g.boundingSphere.center).applyMatrix4(m.m.matrixWorld); const k = [Math.round(v.x / 9), Math.round(v.z / 9)].join(); let s = spots.get(k); if (!s) spots.set(k, s = { x: v.x, z: v.z, names: new Set() }); let o = m.m, n = ''; while (o && !(n = o.name)) o = o.parent; s.names.add(n) }
  while (gl.getError()) ; const bad = []; let pictures = 0
  for (const s of spots.values()) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.player.teleport(s.x + Math.sin(a) * 3, s.z + Math.cos(a) * 3, a); c.cam.yaw = a; c.cam.pitch = 0.15; c.cam.distance = 3; G.step(0.1, 0.1); await wait(20); G.render(); pictures++; let e = 0; for (let x; (x = gl.getError());) e = x; if (e) bad.push(`0x${e.toString(16)} at ${s.x.toFixed()},${s.z.toFixed()} looking ${i * 90}: ${[...s.names].slice(0, 4).join(', ')}`) }
  return { fuses: fuses.length, members, spots: spots.size, pictures, bad }
})
console.log(`${q}: ${r.fuses} groups, ${r.members} things, ${r.spots} spots, ${r.pictures} pictures, ${r.bad.length} with a refused draw`); console.log(r.bad.slice(0, 30).join('\n')); await g.close(); process.exit(r.bad.length ? 1 : 0)
