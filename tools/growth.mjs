/* Does anything pile up? The same round of things again and again: into the house and out, up and down, every panel, a talk, a balloon, a swing, a kite, home by umbrella, a night.
   After each round everything that could be left behind is counted; what still grows by the same step in the last rounds is a leak. node tools/growth.mjs [rounds=7] [only=house|panels|talk|swing|bench|kite|night] */
import { readFileSync } from 'node:fs'
import { open } from './lib.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), g = await open({ w: 320, h: 180, q: 'low' }), p = g.page
const rich = JSON.parse(readFileSync(new URL('./saves/rich.json', import.meta.url), 'utf8')); await p.evaluate(async s => { const { save } = await import('/src/core/save.ts'); for (const k in s) try { save.put(k, s[k]) } catch { /* a slice of another day */ } __game.step(1, 0.1) }, rich)
await p.evaluate(() => {
  const nap = ms => new Promise(r => setTimeout(r, ms)), c = __game.ctx, step = (s, h = 1 / 20) => __game.step(s, h)
  const live = async s => { for (let i = 0; i < s * 5; i++) { step(0.2); await nap(4) } }
  const press = async code => { dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })); step(0.1); dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); await live(0.4) }
  const calm = async () => { for (let i = 0; i < 24 && (c.ui.openPanel || c.input.locked || c.player.carried); i++) { const o = document.querySelectorAll('.dlg.on .opt'); if (o.length) o[o.length - 1].click(); else await press(c.ui.openPanel ? 'Escape' : i % 4 === 3 ? 'Space' : 'KeyE'); await nap(30); await live(0.6) } }
  const use = async (words, s = 3) => { const i = [...c.interactables].find(i => i.space === c.space.id && (i.prompt() ?? '').includes(words)); if (!i) return; c.player.teleport(i.position.x + 0.5, i.position.z + 0.5, 0); await live(0.5); void i.interact(); await live(s); await calm() }
  const go = async (s, x, z) => { const d = c.enter(s, x, z); for (let i = 0; i < 40; i++) { step(0.05); await nap(15) } await d; await live(0.6) }
  window.__round = {
    async house() { await go('house', 0, 4); await live(1); await go('world', -8, 72) },
    async panels() { for (const k of ['KeyM', 'KeyI', 'KeyJ', 'KeyL', 'KeyH', 'Escape']) { await press(k); await live(0.5); await calm() } },
    async talk() { const i = [...c.interactables].find(i => /^(Talk to|Say hello)/.test(i.prompt() ?? '')); if (i) { c.player.teleport(i.position.x + 1, i.position.z, 0); await live(0.4); void i.interact(); await live(2); await calm() } },
    async swing() { await use('Sit on the swing', 4) }, async bench() { await use('Sit down', 2) }, async kite() { await use('kite', 2); await calm() },
    async night() { c.clock.hour = 23.9; await live(3); c.clock.hour = 9; await live(2); c.player.teleport(-8, 76, 0); await live(1) },
  }
  // every texture and shape the renderer takes in tells it when to let go: those still there, for finding whose they are
  { const E = __game.THREE.EventDispatcher.prototype, on = E.addEventListener, off = E.removeEventListener; window.__held = new Map(); window.__now = 0
    E.addEventListener = function (t, f) { if (t === 'dispose' && (this.isTexture || this.isBufferGeometry || this.isRenderTarget || this.isWebGLRenderTarget)) __held.set(this, __now); return on.call(this, t, f) }; E.removeEventListener = function (t, f) { if (t === 'dispose') __held.delete(this); return off.call(this, t, f) } }
  { const B = __game.THREE.BufferGeometry.prototype, set = B.setAttribute; B.setAttribute = function (n, a) { if (!this.__by) this.__by = new Error().stack.split('\n').slice(2, 7).map(l => l.replace(/.*at (\S+) .*\/([^/?]+)\S*:(\d+):\d+\)?/, '$1 $2:$3').trim()).join(' < '); return set.call(this, n, a) } }
  window.__left = r => { const n = {}; for (const [x, k] of __held) if (k === r) { const d = x.isWebGLRenderTarget || x.isRenderTarget ? `render target ${x.width}x${x.height} ${x.texture?.name}` : x.isTexture ? `texture ${x.name} ${x.image?.width}x${x.image?.height}${x.isRenderTargetTexture ? ' of a render target' : ''} ${x.image?.constructor?.name}` : `shape ${x.name} ${x.type} ${x.attributes.position?.count} points, ${Object.keys(x.attributes)}, by ${x.__by}`; n[d] = (n[d] ?? 0) + 1 } return n }
  window.__count = async () => { __game.render(); if (window.gc) gc(); await nap(100); const n = {}, add = (k, v) => { n[k] = (n[k] ?? 0) + v }, m = c.renderer.info; add('geometries', m.memory.geometries); add('textures', m.memory.textures); add('programs', m.programs?.length ?? 0)
    for (const s of Object.values(c.spaces)) { s.scene.traverse(() => add('objects in ' + s.id, 1)); add('colliders in ' + s.id, [...s.colliders].length) } add('page elements', document.querySelectorAll('*').length); add('prompts', [...c.interactables].length); add('save, kB', Math.round(JSON.stringify(localStorage).length / 1024)); return n }
})
const rounds = +(o.rounds ?? 7), names = o.only ? [o.only] : ['house', 'panels', 'talk', 'swing', 'bench', 'kite', 'night'], rows = []; let bad = 0
for (let i = 0; i < rounds; i++) { await p.evaluate(i => { __now = i }, i); for (const n of names) await p.evaluate(n => __round[n](), n); const r = await p.evaluate(() => __count()); rows.push(r); console.log(`round ${i + 1}: ` + Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')) }
const last = rows.slice(-4); for (const k in last[0]) { const d = last.slice(1).map((r, i) => r[k] - last[i][k]); if (d.every(v => v > 0)) { bad++; console.log(`FAIL ${k} grows every round: +${d.join(', +')}`) } }
if (bad) console.log('left behind by the round before last: ' + JSON.stringify(await p.evaluate(r => __left(r), rounds - 2), null, 1)); const e = g.logs.filter(l => /^(error|pageerror)/.test(l)); if (e.length) { bad++; console.log(e.slice(0, 3).join('\n').slice(0, 600)) } console.log(bad ? 'something piles up' : 'ok, nothing piles up'); await g.close(); process.exit(bad ? 1 : 0)
