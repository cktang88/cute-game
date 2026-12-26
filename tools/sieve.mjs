/* The same instant drawn without and with the sieve (src/world/sieve.ts): how many calls it saves, and whether anything in the picture changes.
   node tools/sieve.mjs [low|medium|high] [folder for pictures that differ] . `control` is the same drawing twice: what changes anyway; `proof` hides one small thing on purpose, to show that the comparison would see it. */
import { writeFileSync } from 'node:fs'
import { open } from './lib.mjs'
const [q = 'low', dir = ''] = process.argv.slice(2), g = await open({ w: 960, h: 540, q })
const AT = [['out of the door', -8, 76, 3.14, 10], ['home', -8, 86, 0, 11], ['garden', -24, 78, 1.2, 7], ['village', 92, 122, 3.1, 17], ['lake', 44, -14, 3.1, 14], ['footbridge', 60, 24, 3.1, 21], ['market', -19, 80, 0, 18.5], ['gatepost', -80, -9, 1.6, 6], ['shore road', 100, 440, 3.14, 12], ['downs', 230, 480, 1, 16], ['home by night', -8, 86, 3.14, 0]]
for (const [n, x, z, yaw, hour] of AT) for (const early of n === 'home' || n === 'out of the door' ? [1, 0] : [0]) {
  const r = await g.page.evaluate(async ([x, z, yaw, hour, early]) => {
    const G = __game, c = G.ctx, R = c.renderer, { sieve } = await import('/src/world/sieve.ts'); c.clock.hour = hour; c.player.teleport(x, z, yaw + Math.PI); G.step(1, 0.1); if (!early) { for (let i = 0; i < 3000 && __lodBusy(); i++) { G.step(0.05, 0.05); await new Promise(f => setTimeout(f, 2)) } } c.cam.yaw = yaw; c.cam.pitch = 0.15; G.step(1, 0.1)
    const cv = document.createElement('canvas'), k = cv.getContext('2d', { willReadFrequently: true }); cv.width = R.domElement.width; cv.height = R.domElement.height
    const take = off => { sieve.off = off; c.pipeline.render(c.space.scene, c.cam.camera, 0); k.drawImage(R.domElement, 0, 0); return { calls: R.info.render.calls, px: k.getImageData(0, 0, cv.width, cv.height).data, url: cv.toDataURL('image/jpeg', 0.9) } }
    take(true); const a = take(true), a2 = take(true), b = take(false), b2 = take(false); sieve.off = false
    const diff = (p, q) => { let n = 0, m = 0, at = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d > 6) n++; if (d > m) { m = d; at = i / 4 } } return `${n} px, most ${m} at ${at % cv.width},${at / cv.width | 0}` }
    let gone = '', proof = ''; { const T = G.THREE, e = c.cam.camera, f = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse)), eye = e.getWorldPosition(new T.Vector3()), sp = new T.Sphere(), L = []; sieve.off = true; c.space.scene.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || !o.geometry.boundingSphere || o.layers.mask !== 1 || !o.material.isMeshStandardMaterial || !f.intersectsObject(o)) return; sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); const k = sp.radius / sp.center.distanceTo(eye); if (k > 0.006 && k < 0.05) L.push([k, o]) }); L.sort((p, q) => p[0] - q[0]); for (const [, o] of L.slice(0, 12)) { o.visible = false; const t = take(false); o.visible = true; const df = diff(a2.px, t.px); if (!df.startsWith('0 ')) { gone = o.name || o.parent?.name || o.material.name || 'mesh'; proof = df; break } } sieve.off = false }
    return { from: a.calls, to: b2.calls, small: sieve.small, hidden: sieve.hidden, control: diff(a.px, a2.px), change: diff(a2.px, b2.px), proof: gone ? `${proof} (${gone} hidden)` : 'nothing small in view', pics: [a2.url, b2.url] }
  }, [x, z, yaw, hour, early])
  console.log(`${(n + (early ? ' (first moments)' : '')).padEnd(24)} calls ${r.from} to ${r.to}  (small ${r.small}, behind hills ${r.hidden})  control ${r.control}  change ${r.change}  proof ${r.proof}`)
  if (dir) r.pics.forEach((p, i) => writeFileSync(`${dir}/${n}-${early}-${i ? 'with' : 'without'}.jpg`, Buffer.from(p.split(',')[1], 'base64')))
}
await g.close(); process.exit()
