/* The moving pictures in the README: node tools/readme-clips.mjs [glide village garden]  ->  docs/media/<name>.gif  (needs ffmpeg) */
import { open } from './lib.mjs'
import { mkdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const CLIPS = {
  // keys: [frame, code, down]
  glide: { n: 44, hour: 17.4, set: `c.player.teleport(112, -163, -0.55); c.cam.yaw = -0.55 + Math.PI; c.cam.pitch = 0.2; c.cam.distance = 5; G.step(1)`, keys: [[0, 'KeyW', 1], [0, 'ShiftLeft', 1], [9, 'Space', 1], [11, 'Space', 0], [14, 'Space', 1], [22, 'ShiftLeft', 0], [23, 'ShiftLeft', 1]] },
  village: { n: 40, hour: 19.4, set: `c.player.teleport(70, 101, 1.4); c.cam.yaw = 1.4 + Math.PI; c.cam.pitch = 0.18; c.cam.distance = 4.6; G.step(2)`, keys: [[0, 'KeyW', 1]] },
}
const names = process.argv.slice(2).filter(n => CLIPS[n]); mkdirSync('docs/media', { recursive: true })
for (const n of names.length ? names : Object.keys(CLIPS)) {
  const f = CLIPS[n], dir = `.shots/clip-${n}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); const g = await open({ w: 640, h: 360, q: 'medium' })
  await g.page.evaluate(async ([set, hour]) => { document.getElementById('ui').style.display = 'none'; await (0, eval)(`(async()=>{const G=__game,c=G.ctx;c.clock.hour=${hour};${set}})()`); __game.render() }, [f.set, f.hour])
  for (let i = 0; i < f.n; i++) {
    await g.page.evaluate(([i, keys]) => { for (const [k, code, d] of keys) if (k === i) dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); __game.step(1 / 12, 1 / 60); __game.render() }, [i, f.keys])
    await g.page.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.png` })
  }
  await g.close(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', `${dir}/%03d.png`, '-vf', 'scale=560:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', `docs/media/${n}.gif`]); console.log(n, 'done')
}
