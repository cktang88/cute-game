/* A buyer tries it on: does it show, does the face go before the words, does it come off again, is everything left as it was? With a name also pictures. node src/shop/dev/trying.mjs [NAME [who.form.1,who.form.0]]   (1: a piece they like, 0: one they do not) */
import { open } from '../../../tools/lib.mjs'
import { writeFileSync } from 'node:fs'
const name = process.argv[2], g = await open(name ? { w: 1280, h: 720, q: 'high', scale: 1 } : { w: 320, h: 180, q: 'low' }), p = g.page; p.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
const r = await p.evaluate(async ([name, which]) => {
  const G = window.__game, c = G.ctx, X = window.__shop, S = X.S, J = await import('/src/shop/jewelry/spec.ts'), { score } = await import('/src/shop/taste.ts'), { DESIGNS } = await import('/src/shop/jewelry/designs.ts'), { customers } = await import('/src/shop/trade.ts'), { saying } = await import('/src/shop/bubble.ts'), { decode } = J
  const out = [], pics = [], cam = c.cam.camera, real = c.renderer.render; if (!name) c.renderer.render = () => {}; let h = 5; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647, of = a => a[Math.floor(rnd() * a.length)]
  const has = (b, id) => { let y = false; b.rig?.root.traverse(o => { if (o.name === 'shop:worn' && o.userData.id === id) y = true }); return y }
  const snap = l => { if (!name) return; for (let i = 0; i < 3; i++) c.pipeline.render(c.space.scene, cam, 1 / 30); pics.push([l, c.renderer.domElement.toDataURL('image/jpeg', 0.9)]) }
  const pick = (v, form, want) => { let best = null, s = want ? -9 : 9; for (let i = 0; i < 400; i++) { const id = J.encode(J.sample(Math.floor(rnd() * 99999), of, form, of(DESIGNS[form]).id)), q = score(v, id); if (want ? q > s : q < s) { s = q; best = id } } return [best, s] }
  c.clock.hour = 13; S.tier = 3; X.raise(c)
  const run = async (who, form, want, how) => {
    const b = X.bodies.find(b => b.v.id === who), [id, s] = pick(b.v, form, want), P = c.player, pos0 = c.interactables.size; for (let i = 0; i < 14; i++) S.stock[i] = null; X.dress(c); P.teleport(60, 90, 0); c.clock.hour = 13; for (let i = 0; i < 40 && customers(); i++) G.step(1); S.stock[4] = { id, price: Math.round(c.items.get(id).value * (want ? 0.8 : 1)) }; X.dress(c); P.teleport(91, 101, Math.PI);  b.busy = null; b.wait = 0; b.pos.set(93, 0, 99.5); b.pos.y = c.space.groundAt(93, 99.5); b.path.length = 0; for (let i = 0; i < 60 && !b.rig; i++) G.step(0.1)
    const before = S.people[who]?.wearing; if (!X.invite(c, who)) { out.push(`FAIL ${who} does not come`); return } let on = 0, t = 0, faces = [], shot = {}, m0 = b.rig.mood, spoke = 0, offer = '', cut = 0, camMoved = 0; b.rig.mood = m => { if (on) faces.push(m + '@' + (t - on).toFixed(1)); m0(m) }
    let sat = 0; const sit0 = b.rig.sit; let sitting = !!b.seated; b.rig.sit = on => { sitting = on; sit0(on) }
    for (; t < 60 && b.busy; t += 1 / 30) { G.step(1 / 30); const w = has(b, id); if (w && !on) on = t || 0.01; if (on && sitting) sat = 1; if (on && !spoke && saying(who)) spoke = t - on
      if (on && how === 'watch' && t - on > 0.2 && !offer) { const it = [...c.interactables].find(i => /^Watch/.test(i.prompt?.() ?? '')); if (it) { offer = it.prompt(); snap(who + form + '0'); it.interact(); if (!c.cam.framed && !c.input.locked) out.push('FAIL no close-up') } }
      if (how !== 'watch' && c.cam.framed) camMoved = 1
      const k = t - on; for (const [q, l] of [[0.9, '1'], [1.75, '2'], [3.2, '3']]) if (on && !cut && how === 'watch' && offer && k > q + 0.35 && !shot[l]) { shot[l] = 1; snap(who + form + l) }
      if (on && !cut && k > 0.8 && how === 'far') { cut = 1; P.teleport(60, 90, 0) } if (on && !cut && k > 0.8 && how === 'gone') { cut = 1; S.stock[4] = null; X.dress(c) } if (on && !cut && k > 0.8 && how === 'talk') { cut = 1; b.busy = 'talk'; G.step(0.07); if (has(b, id)) out.push('FAIL still on while talking'); b.busy = 'shop' } }
    b.rig && (b.rig.mood = m0); const bought = (S.people[who]?.bought ?? []).includes(id), still = has(b, id), mine = S.people[who]?.wearing === id
    out.push(`${who} ${form} score ${s.toFixed(2)} ${how}: ${on ? 'on' : 'NOT ON'}, visit ${t.toFixed(1)} s, faces ${[...faces].join(' ')}, first word after ${spoke.toFixed(1)}, ${bought ? 'bought' : 'left'}, ${still ? 'wears it' : 'off'}`)
    if (!on) out.push('FAIL never on'); if (t >= 60) out.push('FAIL never ends'); if (still !== mine) out.push('FAIL ' + (still ? 'kept on without buying' : 'theirs but not on')); if (c.cam.framed || c.input.locked) out.push('FAIL camera or keys not given back'); if (b.seated || sat) out.push('FAIL sits at the stall'); if (camMoved) out.push('FAIL the camera moved by itself'); if ([...c.interactables].some(i => (i.prompt?.() ?? '').startsWith(`Watch ${b.v.name} `))) out.push('FAIL prompt left behind'); if (on && spoke && spoke < 1.9) out.push('FAIL words before the face'); if (!still && before && !has(b, before)) out.push('FAIL what they had on is not back')
  }
  if (name) { for (const l of (which || 'isolde.pendant.1,marlow.ring.0,dorrit.earrings.1,osric.belt.1,tilly.brooch.1').split(',')) { const [w, f, k] = l.split('.'); await run(w, f, +k, 'watch') } }
  else { for (const [w, f, k, how] of [['isolde', 'pendant', 1, ''], ['marlow', 'ring', 0, ''], ['dorrit', 'earrings', 1, 'watch'], ['osric', 'belt', 1, 'watch'], ['bettony', 'brooch', 1, 'far'], ['tilly', 'bracelet', 1, 'gone'], ['wick', 'pendant', 1, 'talk'], ['fennimore', 'hairpin', 0, 'watch'], ['sable', 'circlet', 1, 'watch']]) await run(w, f, k, how) }
  c.renderer.render = real; return { out, pics }
}, [name, process.argv[3]])
for (const l of r.out) { console.log(l); if (l.startsWith('FAIL')) process.exitCode = 1 }
for (const [l, u] of r.pics) writeFileSync(`.shots/${name}-${l}.jpg`, Buffer.from(u.split(',')[1], 'base64')); await g.close(); process.exit()
