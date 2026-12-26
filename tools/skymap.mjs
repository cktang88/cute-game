/* The whole sky as the clouds are painted for it, all round (left to right) and from the horizon up: where one is cut off it shows here.   node tools/skymap.mjs [q] [folder] [day:hour ...] */
import { writeFileSync } from 'node:fs'
import { open } from './lib.mjs'
const [q = 'low', dir = '.shots', ...at] = process.argv.slice(2), g = await open({ w: 320, h: 180, q })
for (const t of at.length ? at : ['2:10.5', '2:11.5', '3:9', '4:13', '5:16']) { const [day, hour] = t.split(':').map(Number)
  const b = await g.page.evaluate(async ([day, hour]) => { const c = __game.ctx, { skyUniforms } = await import('/src/world/sky.ts'); c.clock.day = day; c.clock.hour = (hour + 20) % 24; __game.step(.2, .05); c.clock.hour = hour; __game.step(.2, .05); __game.render()
    const r = c.renderer, gl = r.getContext(), T = skyUniforms.uCloudB.value, tex = r.properties.get(T).__webglTexture, W = T.image.width, H = T.image.height, f = gl.createFramebuffer(), px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState()
    const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'), I = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = (j * W + i) * 4, d = ((H - 1 - j) * W + i) * 4, a = px[s + 3] / 255, l = Math.min(255, px[s] * .7 + px[s + 1] * .4); I.data[d] = 70 * (1 - a) + l; I.data[d + 1] = 120 * (1 - a) + l; I.data[d + 2] = 200 * (1 - a) + l; I.data[d + 3] = 255 } x.putImageData(I, 0, 0)
    const u = new Uint8Array(await (await cv.convertToBlob()).arrayBuffer()); let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s) }, [day, hour])
  writeFileSync(`${dir}/sky-${day}-${hour}.png`, Buffer.from(b, 'base64')) }
await g.close(); process.exit()
