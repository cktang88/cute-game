/** Is the hero really to be seen? Counts drawn pixels, not colliders: a marker in the place of head and body, and how much of the picture is filled by things nearer than the hero.
 *  node tools/seen.mjs [place|x,z|house] [seed] [folder for the worst pictures] */
import { writeFileSync } from 'node:fs'
import { open } from './lib.mjs'
const [place = 'grotto', seed = '1', dir = '.shots'] = process.argv.slice(2), g = await open({ w: 480, h: 270, q: 'medium', params: place === 'house' ? '' : '&wide=0' })
const r = await g.page.evaluate(async ([place, seed]) => {
  const G = __game, c = G.ctx, P = c.player, T = G.THREE, R = c.renderer, L = await import('/src/world/layout.ts'); globalThis.requestAnimationFrame = () => 0; document.getElementById('ui').style.display = 'none'; c.clock.hour = 11
  let s = +seed * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, draw = R.render.bind(R), off = () => {}; R.render = off
  const W = 128, H = 72, rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), mat = new T.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false }), mark = new T.Group(); for (const [y, q] of [[.78, .2], [.36, .15]]) { const m = new T.Mesh(new T.SphereGeometry(q, 12, 8), mat); m.position.y = y; mark.add(m) }
  const K = c.cam.camera, sheet = new T.Mesh(new T.PlaneGeometry(60, 60), mat), only = new T.Scene(), shoot = scene => { R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); draw(scene, K); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null) }, pink = () => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] > 200) n++; return n }
  let o; if (place === 'house') { let in1 = false; c.enter('house', 0, 3, Math.PI).then(() => in1 = true); for (let i = 0; i < 400 && (!in1 || c.input.locked); i++) { G.step(1 / 30); await new Promise(r => setTimeout(r, 10)) } o = { x: P.position.x, z: P.position.z, r: 9 } } else if (place.includes(',')) { const [x, z] = place.split(',').map(Number); o = { x, z, r: 14 } } else o = L.POIS.find(p => p.id === place)
  const out = [], bad = [], t0 = performance.now(); if (place !== 'house') P.teleport(o.x, o.z, 0); G.step(1); let key = null
  for (let i = 0; i < 90 && performance.now() - t0 < 42000; i++) {
    if (i % 9 === 0 && place !== 'house') { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * o.r; P.teleport(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, rnd() * 6.283); c.cam.yaw = rnd() * 6.283; G.step(.6) }
    if (key) c.input.simulate(key, false); key = ['forward', 'left', 'right', 'back', 'forward'][rnd() * 5 | 0]; c.input.simulate(key, true); if (rnd() < .3) c.cam.yaw += (rnd() - .5) * 2; G.step(.7)
    const sc = c.space.scene, p = P.position, hid = P.object.visible; P.object.visible = false; K.updateMatrixWorld(); mark.position.copy(p); only.add(mark); const bg = sc.background; shoot(only); const all = pink(); sc.background = null; sc.add(mark); shoot(sc); const seen = pink(); sc.remove(mark)
    const d = K.position.distanceTo(p); sheet.position.copy(K.position).addScaledVector(K.getWorldDirection(new T.Vector3()), d * .65); sheet.quaternion.copy(K.quaternion); sc.add(sheet); shoot(sc); sc.remove(sheet); const n = W * H - pink(); sc.background = bg; P.object.visible = hid
    const e = { i, seen: all ? seen / all : -1, cover: n / (W * H), at: [p.x, p.y, p.z].map(v => +v.toFixed(1)), d: +d.toFixed(1) }; out.push(e)
    if (e.seen < .5 || e.cover > .4) { bad.push(e); if (bad.length <= 8) { R.render = draw; G.render(); e.img = R.domElement.toDataURL('image/jpeg'); R.render = off } } }
  return { out, bad } }, [place, seed])
r.bad.forEach((e, i) => { if (e.img) writeFileSync(`${dir}/seen-${place}-${i}.jpg`, Buffer.from(e.img.split(',')[1], 'base64')) })
const n = r.out.length; console.log(place, `${n} views; hero more than half hidden: ${r.out.filter(e => e.seen < .5).length}; picture over 40% filled in front: ${r.out.filter(e => e.cover > .4).length}`); console.log(r.bad.map(e => `  ${e.i} seen ${(e.seen * 100 | 0)}% front ${(e.cover * 100 | 0)}% at ${e.at} lens ${e.d} m`).join('\n')); const err = g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 3); if (err.length) console.log(err.join('\n')); await g.close()
