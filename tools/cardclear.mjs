/* The prompt and a place's sign never lie over the task card, also in the moments after a panel shuts. node tools/cardclear.mjs */
import { open } from './lib.mjs'
let bad = 0
for (const [w, h, touch] of [[1280, 720, false], [844, 390, true], [390, 844, true]]) {
  const g = await open({ w, h, q: 'low', touch }), p = g.page
  const r = await p.evaluate(async () => {
    const c = __game.ctx, { leads } = await import('/src/core/leads.ts'), out = { frames: 0, prompt: 0, sign: 0, seen: 0, signs: 0, worst: '' }; __game.step(1, .05); if (c.ui.openPanel) c.ui.close()
    const l = leads.list().find(l => l.state === 'open' || l.state === 'new'); leads.follow(l.id)
    const rect = q => { const e = document.querySelector(q); return e && e.getBoundingClientRect() }, over = (a, b) => a && b && a.width && b.width && a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2
    const look = async () => { __game.step(.05, .05); await new Promise(r => setTimeout(r, 12)); out.frames++; const card = rect('.leadline.on'), pr = document.querySelector('.prompt.on'); if (pr && card) { out.seen++; if ([...pr.children].some(e => over(e.getBoundingClientRect(), card))) { out.prompt++; out.worst ||= pr.textContent } } const b = rect('.stage .banner:not(.out)'); if (b && card) { out.signs++; if (over(b, card)) out.sign++ } }
    // a thing to press, always where the card is on the screen
    const pos = c.player.position.clone(); c.interactables.add({ space: c.space.id, position: pos, radius: 60, prompt: () => 'Read the notice board', priority: 1e6, interact() { } })
    const put = () => { const k = rect('.leadline'), v = c.player.position.clone(); v.set((k.left + 60) / innerWidth * 2 - 1, 1 - (k.top + k.height / 2) / innerHeight * 2, .98).unproject(c.cam.camera); const d = v.sub(c.cam.camera.position).normalize(); pos.copy(c.cam.camera.position).addScaledVector(d, 9); pos.y -= .55 }
    for (let i = 0; i < 8; i++) { put(); for (let k = 0; k < 8; k++) await look(); c.ui.dialogue([{ who: 'Bettony', text: 'Hm.' }]); await look(); await new Promise(r => setTimeout(r, 400)); await look(); __ui.talk.skip(); __ui.talk.skip(); await new Promise(r => setTimeout(r, 45)); for (let k = 0; k < 14; k++) { put(); await look() } }
    l.look = undefined; const real = l.steps; l.steps = () => [{ text: 'Find a moonstone, milky blue, and then a good deal more to do than fits on a line', short: 'Milky pebbles, white and blue, in a grey rock knee high, on the south side of the hill', done: false }]; leads.refresh()
    c.ui.banner('Glimmer Grotto', 'The hill is hollow, and it glitters.'); for (let k = 0; k < 40; k++) await look(); l.steps = real
    return out
  }); if (r.prompt > 5 || r.sign > 5 /* a quarter second while the card itself grows; it was 31 */ || !r.seen) bad++; console.log(w, h, JSON.stringify(r), g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 2)); await p.screenshot({ path: `.shots/cc-${w}.jpg`, type: 'jpeg' }); await g.close()
}
process.exit(bad ? 1 : 0)
