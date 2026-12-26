/* Every activity interrupted on purpose, with real keys: pause, map, bag, home, going to another place by the map, midnight, reload, somebody speaking, a second activity at once, mashing.
   Afterwards the player must be free: nothing holds them, keys work, the button bar and the lens are given back, they stand on the ground and can walk.
   node src/play/dev/break.mjs [fps=20] [activity] [interruption]      PARAMS="&wide" for the shells */
import { open } from '../../../tools/lib.mjs'
const [fps = '20', only, how] = process.argv.slice(2), g = await open({ w: 960, h: 540, q: 'low' }), P = g.page; let bad = 0, n = 0, asked = ''
const prep = () => P.evaluate(() => { __game.ctx.renderer.render = () => {}; window.__sounds = new Map(); let n = 0; const a = __game.ctx.audio, h = a.held.bind(a); a.held = s => { const k = ++n, x = h(s), stop = x.stop?.bind(x); __sounds.set(k, s); x.stop = (...q) => { __sounds.delete(k); stop?.(...q) }; return x } }); await prep()
const step = async s => { for (let t = 0; t < s - 1e-6; t += 0.5) { await P.evaluate(([s, h]) => { __game.step(s, h) }, [Math.min(0.5, s - t), 1 / +fps]); await P.waitForTimeout(4) } }, hold = async (k, s) => { await P.keyboard.down(k); await step(s); await P.keyboard.up(k); await step(0.1) }, key = async k => { asked = await P.evaluate(() => document.querySelector('.prompt.on')?.textContent); await hold(k, 0.1) }
const held = () => P.evaluate(() => { const c = __game.ctx, p = c.player.position; return { ...__play.held(), prompt: document.querySelector('.prompt.on')?.textContent, talk: !!__ui.talk.active, space: c.space.id, at: p.toArray().map(v => +v.toFixed(1)), state: c.player.state, lens: +c.cam.camera.position.distanceTo(p).toFixed(1), under: +(p.y - c.space.groundAt(p.x, p.z, p.y + 0.3)).toFixed(2), seen: c.player.object.visible, sounds: [...__sounds.values()], dt: 0 } })
const go = (label, action) => P.evaluate(async ([l, a]) => { const c = __game.ctx; if (c.space.id !== 'world') { c.space = c.spaces.world } const { devEntries } = await import('/src/core/dev.ts'), e = devEntries.find(e => e.group === 'Activities' && e.label === l); if (l === 'Skipping stones') Object.assign(__play.skip.S, { t: 9 }); const r = e.actions[a ?? Object.keys(e.actions)[0]](c); __game.step(1.2, 0.1); await r }, [label, action])
const ALL = {
  balloon: async () => { await P.evaluate(() => { const D = __play.balloon.D, c = __game.ctx; Object.assign(__play.balloon.S, { mode: 'moored', x: D.x, y: D.y, z: D.z, vx: 0, vy: 0, vz: 0, heat: 0 }); c.player.teleport(D.x + 1, D.z + 12, 0); __game.step(14, .1); c.player.teleport(D.x + 1.2, D.z + 3.4, Math.PI); __game.step(.5, .1) }); await key('KeyE'); await step(3); await hold('Space', 6) },
  swing: async () => { await P.evaluate(() => { Object.assign(__play.swing.S, { a: 0, v: 0, amp: 0 }) }); await go('The swing'); await key('KeyE'); await step(0.6); await hold('Space', 8) },
  kite: async () => { await go('Kites', 'Go'); await key('KeyE'); await step(5) },
  boat: async () => { await go('The rowing boat'); await key('KeyE'); await step(1.5); await hold('KeyW', 3) },
  hammock: async () => { await go('The hammock'); await key('KeyE'); await step(2) },
  skip: async () => { await go('Skipping stones'); await key('KeyE'); await step(1.2); await P.keyboard.down('Space'); await step(0.6); await P.keyboard.up('Space') },
  giant: async () => { await go('The Fallen Giant, end to end'); await key('KeyE'); await step(1); await hold('KeyW', 1.5) },
  hush: async () => { await go('Hushwood, sitting still'); await key('KeyE'); await step(4) },
  bark: async () => { await P.evaluate(async () => { const { valley } = await import('/src/core/valley.ts'); valley.mend('fountain'); valley.mend('wheel'); __game.step(14, .1) }); await P.evaluate(() => { __game.ctx.player.teleport(20, -20); __game.step(90, .1) }); if (await P.evaluate(() => __play.bark.boats.some(b => b.mode === 'run'))) throw new Error('a boat left alone never arrives'); await go('Bark boats at the aqueduct'); await key('KeyE'); await step(1) },
  caps: async () => { await go('Lamplight Hollow, cap to cap'); await P.keyboard.down('Space'); await step(3); await P.keyboard.up('Space') },
  lavender: async () => { await go('Lavender, tied and hung'); await key('KeyE'); await step(1); await hold('Space', 2) },
  soak: async () => { await go('Soaking, and who gets in'); await key('KeyE'); await step(3) },
  picnic: async () => { await go('Blossom Walk, drawing'); await key('KeyE'); await step(2.5) },
  tuesday: async () => { await go("Teasel's Tuesday door", 'Tuesday 1'); await key('KeyE'); await step(3) },
  hare: async () => { await go('The Chalk Hare'); await key('KeyE'); await step(0.8); await hold('KeyW', 3) },
  steam: async () => { await go('The steam room', 'An evening'); await go('The steam room', 'Go'); await step(1); await key('KeyE'); await step(3) },
  moths: async () => { await go('Lantern moths', 'With a moth, at the passage'); await step(1); await key('KeyE'); await step(5) },
  pictures: async () => { await go('Drawings for four', 'Overlook'); await step(1); await key('KeyE'); await step(1); await P.keyboard.down('Space'); await step(3); await P.keyboard.up('Space') },
  tune: async () => { await go('The tune', 'A tune, at the great crystal'); await step(1); await key('KeyE'); await step(3) },
  sledge: async () => { await go('Down the grass on a tray', 'The Drop'); await key('KeyE'); await step(5) },
  shells: async () => { await P.evaluate(async () => { const { kind } = await import('/src/play/shellkinds.ts'), c = __game.ctx, T = __play.shells, a = T.ARCH; c.clock.hour = 14; c.player.teleport(a.x, a.z - 4, 0); __game.step(1, .1); T.lay(c); __game.step(.2, .1); const l = T.list.find(l => kind(l.k).buried); c.player.teleport(l.x + 1, l.z, -Math.PI / 2); __game.step(.5, .1) }); await key('KeyE'); await step(0.6) },
}
const BREAK = {
  nothing: async () => {},
  esc: async () => { await key('Escape'); await step(1); if ((await held()).panel) await key('Escape'); await step(0.5) },
  map: async () => { await key('KeyM'); await step(1); await key('KeyE'); if ((await held()).panel) await key('Escape'); await step(0.5) },
  bag: async () => { await key('KeyI'); await step(1); if ((await held()).panel) await key('Escape'); await step(0.5) },
  home: async () => { await hold('KeyB', 3); await step(3) },
  away: async () => { await P.evaluate(async () => { const { state } = await import('/src/explore/state.ts'); for (const id of ['home', 'pier', 'windmill']) state.places.add(id) }); await key('KeyM'); await step(0.5); await P.evaluate(() => [...document.querySelectorAll('.mk-p button')].find(b => /Tilly/.test(b.textContent))?.click()); await step(0.2); await P.evaluate(() => [...document.querySelectorAll('button')].find(b => /Go there now/.test(b.textContent))?.click()); await step(1); await P.waitForTimeout(900); await step(4) },
  midnight: async () => { await P.evaluate(() => { __game.ctx.clock.hour = 23.98 }); await step(6) },
  spoken: async () => { P.evaluate(() => { void __game.ctx.ui.dialogue([{ who: 'Dorrit', text: 'There you are.', mood: 'happy' }, { who: 'Dorrit', text: 'Carry on.', mood: 'happy' }]) }); await step(1); for (let i = 0; i < 6 && (await held()).talk; i++) { await key('KeyE'); await step(0.5) } },
  second: async () => { await go('Skipping stones', 'Lake'); await key('KeyE'); await step(1) },
  mash: async () => { for (let i = 0; i < 14; i++) await key(['KeyE', 'Space', 'KeyF', 'KeyE', 'KeyR', 'KeyQ', 'KeyI'][i % 7]) },
  reload: async () => { await P.evaluate(() => __game.ctx.save.write()); await P.goto(P.url().replace('&fresh=1', ''), { waitUntil: 'commit', timeout: 120000 }); await P.waitForFunction('window.__ready===true', null, { timeout: 240000 }); await prep(); await step(1) },
}
for (const [a, start] of Object.entries(ALL)) {
  if (only && only !== '-' && !only.split(',').includes(a)) continue; if (a === 'shells' && !await P.evaluate(() => __play.shells.on)) continue
  for (const [b, act] of Object.entries(BREAK)) {
    if (how && !how.split(',').includes(b)) continue; const from = g.logs.length, why = []; let s0, s, doubled = ''
    try {
      await P.evaluate(() => { const c = __game.ctx; c.clock.hour = 12; if (c.ui.openPanel) c.ui.close() }); await start(); s0 = await held(); if (!s0.carried && !s0.panel && !s0.talk && s0.state === 'idle' && !s0.hides && !s0.locked && a !== 'caps') why.push('did not start: ' + JSON.stringify([asked, s0.prompt, s0.at, s0.state]))
      await act(); s = await held(); for (let i = 0; i < 40 && (s.carried || s.panel || s.talk || s.locked || s.state === 'sit'); i++) { if (s.panel) await key('Escape'); else if (a === 'tuesday' && s.carried && !s.talk) { await P.keyboard.down('KeyD'); await hold('Space', 3); await P.keyboard.up('KeyD'); await key('KeyE') } else if (s.state === 'sit' && !s.carried && !s.talk) await hold('KeyW', 1); else { if (process.env.TRACE) console.log(i, JSON.stringify(s)); await key(a === 'balloon' && b !== 'second' && s.carried ? 'KeyF' : 'KeyE') } if (s.carried && a !== 'tuesday') { const q = await held(); if (!q.carried && q.state === 'sit') doubled = 'sat down' } await step(s.talk || s.locked ? 0.6 : a === 'balloon' ? 6 : 2); s = await held() }
      await step(a === 'caps' ? 6 : 3); s = await held(); for (const k of ['hides', 'bar', 'perch', 'carried', 'locked', 'panel', 'talk']) if (s[k]) why.push(k + ' still held'); if (s.lens > 13) why.push('lens far away'); if (s.under < -0.4) why.push('under the ground'); if (!s.seen) why.push('hero not seen'); const mine = s.sounds.filter(x => !s0.sounds.includes(x) || /creak|glide|burner|rope/.test(x)); void mine
      let far = 0; for (const yaw of [0, 1.6, 3.1, 4.7]) { const p = s.at; await P.evaluate(y => { __game.ctx.cam.yaw = y }, yaw); await hold('KeyW', 0.9); s = await held(); far = Math.max(far, Math.hypot(s.at[0] - p[0], s.at[2] - p[2])) } if (s.space === 'world' && far < 0.8) why.push('cannot walk')
    } catch (e) { why.push('threw ' + e.message.split('\n')[0]) }
    if (s0?.carried && doubled) why.push('letting go started something else: ' + doubled); const err = g.logs.slice(from).filter(l => /^(error|pageerror)/.test(l) && !/404|Failed to load/.test(l)); if (err.length) why.push(err[0].slice(0, 260)); n++; if (why.length) { bad++; console.log('FAIL', a, '/', b, why.join('; '), JSON.stringify(s)) } else console.log('pass', a, '/', b)
  }
}
console.log(`${n} interruptions at ${fps} fps, ${bad} failed`); await g.close(); process.exit(bad ? 1 : 0)
