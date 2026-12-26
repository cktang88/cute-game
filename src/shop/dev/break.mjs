/* Every scene, broken off in every way: node src/shop/dev/break.mjs [evening|dance|record|guest|pair|pell|hobday|hare|flock]   (no argument: all, one after the other)
   The game's own dialogue, real key events. After each: no lock, nobody left in a talk, the camera is yours, you can walk, nothing on the page is hidden. */
const only = process.argv[2], { open } = await import('../../../tools/lib.mjs'); let bad = 0
for (const what of only ? [only] : ['evening', 'dance', 'record', 'guest', 'pair', 'pell', 'hobday', 'hare', 'flock']) {
  const g = await open({ w: 900, h: 600, q: 'low', params: /pell|hobday/.test(what) ? '&wide=all' : '' })
  const r = await g.page.evaluate(async what => {
    const G = __game, c = G.ctx, X = __shop, S = X.S, out = [], sleep = ms => new Promise(r => setTimeout(r, ms)), held = new Map(), lock = c.input.lock.bind(c.input); let nl = 0, focus = null; c.renderer.render = () => {}
    c.input.lock = r => { const k = ++nl, un = lock(r); held.set(k, r); return () => { held.delete(k); un() } }; const f0 = c.cam.focus.bind(c.cam); c.cam.focus = f => { focus = f; f0(f) }
    const step = async s => { for (let t = 0; t < s; t += 0.25) { G.step(0.25, 1 / 30); await sleep(4) } }, body = id => X.bodies.find(b => b.v.id === id)
    const KEY = { e: 'KeyE', m: 'KeyM', i: 'KeyI', j: 'KeyJ', l: 'KeyL', h: 'KeyH', p: 'KeyP', b: 'KeyB', Escape: 'Escape', Enter: 'Enter', w: 'KeyW', 1: 'Digit1', 2: 'Digit2' }, down = (k, t = 'keydown') => (document.activeElement?.isConnected ? document.activeElement : document.body).dispatchEvent(new KeyboardEvent(t, { key: k, code: KEY[k], bubbles: true, cancelable: true })), press = async k => { down(k); G.step(0.05, 1 / 60); down(k, 'keyup'); await step(0.25); await sleep(30) }
    const dlg = () => document.documentElement.classList.contains('talking'), T = ['paper', 'key', 'tin', 'osric', 'jade', 'ring', 'white', 'circlet']
    const START = {
      async evening() { S.tale.done = [...T]; S.tale.day = 1; delete S.tale.eve; S.did = S.did.filter(d => !/^(evening|danc)/.test(d)); c.clock.day = 9; c.clock.hour = 18.6; await c.enter('world', 70, 100); await step(3); await c.enter('world', 95, 98) },
      async dance() { await START.evening(); for (let i = 0; i < 160 && X.ansel.evening.state().stage !== 'dance'; i++) await step(1); await step(4); X.ansel.evening.join('dorrit') },
      async record() { S.tale.done = [...T, 'evening', 'kettle']; c.clock.day = 12; c.clock.hour = 19; await c.enter('world', 95, 98); await step(1); X.after.music(c) },
      async guest() { S.tale.done = [...T, 'evening']; S.tale.day = 1; S.ansel = 1; S.did.push('evening'); c.clock.day = 9; c.clock.hour = 16; await c.enter('house'); await step(2); void X.ansel.welcome(c) },
      async pair() { c.clock.hour = 11; const a = body('sable'), b = body('wick'); await c.enter('world', 93, 108); for (const [q, x] of [[a, 91], [b, 92.4]]) { q.inside = false; q.path = []; q.pos.set(x, c.spaces.world.groundAt(x, 106), 106); q.rig ??= c.makeCritter(q.v.look) } await step(1); void X.works.scene([a, b], ['sable|This is a test of the peace.', 'wick|Sorry.', 'sable|Granted.'], ['Leave them to it.', 'Say something.']) },
      async pell() { S.opening = 3; if (!S.did.includes('pl-met')) S.did.push('pl-met'); S.did = S.did.filter(d => d !== 'pl-answer'); c.clock.day = 6; c.clock.hour = 18; c.player.teleport(X.pell.home.x, X.pell.home.z - 1.5, 0); await step(2); void X.pell.evening() },
      async hobday() { S.opening = 3; for (const d of ['hb-met', 'hb-map', 'hb-slip', 'hb-done', 'hb-told']) if (!S.did.includes(d)) S.did.push(d); S.did = S.did.filter(d => d !== 'hb-found'); c.clock.day = 7; c.clock.hour = 11; const H = X.hobday, q = H.at(1.7, -0.2); c.player.teleport(q.x, q.z, 0); await step(2); void H.arrive() },
    }
    Object.assign(START, {
      async hare() { const H = X.hare; S.opening = 3; S.did = S.did.filter(d => d !== 'ha-look'); c.clock.hour = 11; c.player.teleport(H.EYE.x + 4, H.EYE.z, 0); await step(1); if (!H.whole()) { H.scour(); H.put() } },
      async flock() { const F = X.flock; S.opening = 3; S.did = S.did.filter(d => !d.startsWith('sh-')).concat('sh-seen', 'sh-h0', 'sh-h1', 'sh-h6'); c.clock.hour = 18.7; c.player.teleport(...F.gate(6), 0); await step(0.5); F.reset() },
    })
    const BREAK = { 'every key': async () => { for (const k of ['b', 'm', 'i', 'j', 'l', 'h', 'p', 'Escape', 'e', 'w']) await press(k) }, 'Esc, again and again': async () => { for (let i = 0; i < 10; i++) await press('Escape') }, 'midnight': async () => { c.clock.hour = 23.97; await step(4) }, 'five in the morning': async () => { c.clock.day++; c.clock.hour = 5; await step(3) }, 'gone home': async () => { await c.enter(c.space.id === 'house' ? 'world' : 'house', c.space.id === 'house' ? -4 : undefined, c.space.id === 'house' ? 76 : undefined); await step(3) }, 'far away': async () => { if (c.space.id === 'world') c.player.teleport(-8, 70, 0); else c.player.teleport(0, 5, 0); await step(3) }, 'the save loaded': async () => { c.save.write(); c.save.loadAll(); await step(2) } }
    const end = async () => { for (let i = 0; i < 260 && (dlg() || c.ui.openPanel || held.size); i++) { if (c.ui.openPanel) { c.ui.close(); await sleep(60) } const o = [...document.querySelectorAll('.dlg.on .opts .opt')].pop(); if (o) { await sleep(420); o.click() } else if (dlg()) document.querySelector('.dlg.on .dlg-card').click(); else if ([...held.values()].includes('photo')) await press('Escape'); await step(0.5) } }
    for (const [n, f] of Object.entries(BREAK)) for (const after of what === 'evening' ? [3, 9, 16, 24, 34] : [1, 6]) {
      const tag = `${what}, ${n}, ${after} s in`; try { await START[what](); await step(after); const was = [...held.values()].join(); await f(); await end(); await step(1)
        // out of whatever it was, then see that everything is as it was
        c.clock.hour = 12; if (c.space.id !== 'world') await c.enter('world', -4, 76); else c.player.teleport(-4, 76, 0); c.ui.close(); await sleep(60); await step(4); const p = c.player.position.clone(); down('w'); await step(0.8); down('w', 'keyup'); await step(0.2); const F = []
        if (held.size) F.push('locks ' + [...held.values()]); if (dlg()) F.push('a talk that stays'); const b = X.bodies.filter(b => b.busy === 'talk').map(b => b.v.id); if (b.length) F.push('still talking: ' + b); if (focus) F.push('the camera is not given back'); if (p.distanceTo(c.player.position) < 0.3) F.push('cannot walk'); if (document.documentElement.classList.contains('shop-hush')) F.push('the page is hushed'); if (document.getElementById('fade')?.classList.contains('on')) F.push('the page is dark'); const s = X.ansel.evening.state(); if (s.stage) F.push('the evening goes on ' + JSON.stringify(s))
        out.push((F.length ? 'FAIL ' : 'ok ') + `${tag} (was: ${was || 'free'}) ${F.join('; ')}`); console.log('> ' + out.at(-1)); if (F.length) { for (const k of [...held.keys()]) held.delete(k); if (held.size || F.some(x => /locks|talk/.test(x))) return out } } catch (e) { out.push('FAIL ' + tag + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); return out }
    }
    return out
  }, what)
  const logs = [...new Set(g.logs.filter(l => /^(error|pageerror)/.test(l)))]; console.log([...r, ...logs.map(l => 'FAIL ' + l.slice(0, 300))].join('\n')); bad += logs.length + r.filter(x => x.startsWith('FAIL')).length; await g.close()
}
process.exit(bad ? 1 : 0)
