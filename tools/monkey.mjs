/* Somebody presses everything. Random but sensible input from a seed, on the normal page in real time.
   node tools/monkey.mjs [first seed=1] [how many=4] [seconds=60] [save=file.json] [fps=60] [w=1280 h=720] [touch=1] [near=x,z,metres: only things there] [full=1: a full bag and purse] [dist=folder of another build] [keep=file: write the save, instead of checking it]     two at a time; every failure names its seed
   Fails on: an error, a position that is no number, under the ground, outside the world, unable to move, keys locked with nothing open,
   a panel that Esc does not close, a save that does not load or comes back different, sounds that never end. */
import { readFileSync, writeFileSync } from 'node:fs'
import { launch, make, sleep } from './player.mjs'
const args = process.argv.slice(2), num = args.filter(a => /^\d+$/.test(a)).map(Number), o = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split(/=(.*)/s).slice(0, 2)))
const [first = 1, count = 4, seconds = 60] = num; if (o.save) o.save = readFileSync(o.save, 'utf8'); o.touch = !!o.touch
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
if (!o.nobuild) await make()

/** Watches every frame from inside the page. */
const watch = () => {
  const c = __game.ctx, L = { canGo: () => true, ...__game.layout }, bad = window.__bad = new Map(), say = (k, v) => { if (!bad.has(k)) bad.set(k, v) }; let out = 0, under = 0
  const f = () => {
    requestAnimationFrame(f); const p = c.player.position, at = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} ${c.space.id}`
    if (![p.x, p.y, p.z, c.cam.camera.position.x, c.cam.yaw].every(Number.isFinite)) return say('not a number', at)
    if (c.player.carried) return
    const g = c.space.groundAt(p.x, p.z, p.y); under = p.y < g - 0.6 ? under + 1 : 0; if (under > 20) say('under the ground', `${at}, ground ${g.toFixed(1)}`)
    out = c.space.id === 'world' ? L.canGo(p.x, p.z) ? 0 : out + 1 : g > -1e6 ? 0 : out + 1; if (out > 20) say('outside', at)
  }; f()
}
/** The same, give or take the seconds that went by. */
const same = (a, b) => typeof a === 'string' && a.length > 400 ? a.length === b?.length /* the painted map: it goes on by itself */ : Array.isArray(a) && Array.isArray(b) && a.every(x => typeof x === 'number') ? a.length === b.length && [...a].sort().every((x, i) => Math.abs(x - [...b].sort()[i]) < 0.05) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.05 : a && b && typeof a === 'object' && typeof b === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same(a[k], b[k])) : a === b
async function one(seed) {
  const R = rng(seed * 7919), pick = l => l[Math.floor(R() * l.length)], W = +(o.w ?? 1280), H = +(o.h ?? 720), did = [], fails = [], note = s => { did.push(s); if (did.length > 400) did.shift() }, fail = (k, v = '') => fails.push(`${k}: ${v}`)
  const g = await launch({ look: false, ...o }), p = g.page, st = g.state, KB = p.keyboard, tap = async (k, d = 50) => { note(k); await KB.press(k, { delay: d }) }
  try {
    await g.begin(); await p.evaluate(watch); if (o.full) await p.evaluate(() => { const c = __game.ctx; for (const d of c.items.list()) c.inventory.add(d.id, 3); c.inventory.petals = 3000 }); /* a picture of every new thing is drawn, slowly in software: wait until the page moves again */ if (o.full) await p.evaluate(async () => { for (let i = 0; i < 180; i++) { let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 1000) { await new Promise(requestAnimationFrame); n++ } if (n >= 12) return } }); const until = Date.now() + seconds * 1000; let moved = 0
    while (Date.now() < until) {
      const s = await p.evaluate(() => ({ free: !__game.ctx.input.locked && !__game.ctx.ui.openPanel && !__game.ctx.player.carried, panel: __game.ctx.ui.openPanel, opts: document.querySelectorAll('.dlg.on .opt').length, talk: __ui.talk.active })), r = R()
      if (s.free && Date.now() > moved) { // somewhere with something to do; time of day and purse as they may be
        moved = Date.now() + 9000; const u = [R(), R(), R(), R()]
        note(await p.evaluate(([u, near]) => {
          const c = __game.ctx, all = [...c.interactables].filter(i => i.space === c.space.id && (c.space.id === 'house' || (__game.layout.canGo ?? (() => true))(i.position.x, i.position.z)) && (!near || c.space.id !== 'world' || Math.hypot(i.position.x - near[0], i.position.z - near[1]) < near[2])).sort((a, b) => a.position.x - b.position.x || a.position.z - b.position.z), i = all[Math.floor(u[0] * all.length)]; if (!i) return 'nowhere'
          const a = u[1] * 6.283, d = Math.min(1.3, i.radius * 0.7), x = i.position.x + Math.sin(a) * d, z = i.position.z + Math.cos(a) * d; if (c.space.id === 'world' ? !(__game.layout.canGo ?? (() => true))(x, z) : c.space.groundAt(x, z) < -1e6) return 'no room'
          c.player.teleport(x, z, a + Math.PI); if (u[2] < 0.2) c.clock.hour = u[3] < 0.4 ? 23.95 : u[3] * 24; if (u[2] > 0.9) c.inventory.petals = u[3] < 0.5 ? 0 : 900
          return `[go ${x.toFixed(1)},${z.toFixed(1)} ${c.space.id} ${c.clock.hour.toFixed(1)}h]`
        }, [u, o.near?.split(',').map(Number)])); await sleep(150)
        if (R() < 0.8) { note('E held'); await KB.down('e'); await sleep(R() < 0.5 ? 80 : 900); await KB.up('e') }
      } else if (s.opts && r < 0.75) { await sleep(450); await tap(String(1 + Math.floor(R() * s.opts)), 60) }
      else if (s.talk && r < 0.8) await tap(pick(['e', 'Space', 'Enter', 'Escape']))
      else if (s.panel && r < 0.7) { // any button it shows
        const n = await p.evaluate(u => { const b = [...document.querySelectorAll('.panel:not(.out) button, .panel:not(.out) input[type=range], .panel:not(.out) [role=button]')].filter(e => e.offsetParent && !e.disabled && !/start over|new game|developer|title|save and leave/i.test(e.textContent)), e = b[Math.floor(u * b.length)]; if (!e) return 'no button'; e.scrollIntoView({ block: 'nearest' }); e.click(); return `<${(e.textContent || e.getAttribute('aria-label') || e.className).trim().slice(0, 24)}>` }, R()); note(n)
      } else if (r < 0.2 || s.free && r < 0.45) { const k = pick(['w', 'w', 'w', 'a', 'd', 's']), k2 = pick([null, 'Shift', 'Space', 'a', 'd']); note(k + (k2 ? '+' + k2 : '')); await KB.down(k); if (k2) await KB.down(k2); await sleep(200 + R() * 1500); if (k2) await KB.up(k2); await KB.up(k) }
      else if (r < 0.62) await tap(pick(['e', 'e', 'e', 'f', 'Space', 'Escape', 'Enter', 'r', 'c']))
      else if (r < 0.78) await tap(pick(['i', 'm', 'j', 'h', 'l', 'n', 'b', 'p', 't', 'Tab', 'Escape']))
      else if (r < 0.86) { const [a, b] = [pick(['i', 'm', 'j', 'h', 'l', 'b', 'p', 'e', 'Escape']), pick(['i', 'm', 'j', 'h', 'l', 'b', 'p', 'e', 'Escape'])]; note(`${a}${b} at once`); await KB.press(a); await KB.press(b) }
      else { const x = W * (0.1 + R() * 0.8), y = H * (0.15 + R() * 0.7); note(`drag ${x | 0},${y | 0}`); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + (R() - 0.5) * 300, y + (R() - 0.5) * 160, { steps: 5 }); await sleep(R() * 700); await p.mouse.up() }
      await sleep(60 + R() * 200); if (await p.evaluate(() => __bad.has('not a number'))) break
    }
    // now let go of everything: Esc and patience must bring the player back to the valley
    let s, ok = 0; for (let i = 0; i < 60 && ok < 3; i++) { s = await st(); if (!s.panel && !s.locks.length && !s.talk && !s.carried) ok++; else { ok = 0; if (s.opts.length) await KB.press('1', { delay: 60 }); else if (s.carried && !s.locks.length && !s.panel) await KB.press('e', { delay: 60 }); else await KB.press('Escape', { delay: 60 }) } await sleep(400) }
    if (ok < 3) fail('never lets go', JSON.stringify(s))
    else {
      let far = 0; for (const k of ['w', 'a', 's', 'd', 'w', 'd']) { const a = (await st()).at; await KB.down(k); if (far < 0.8) { await sleep(500); await KB.down('Space') } await sleep(700); await KB.up('Space'); await KB.up(k); const b = (await st()).at; far = Math.max(far, Math.hypot(a[0] - b[0], a[2] - b[2])) }
      if (far < 0.8) fail('cannot move', JSON.stringify(await st()))
      await sleep(2500); const left = (await st()).sounds; if (left.length > 3) fail('sounds that go on', left.join(' '))
    }
    if (o.keep) { writeFileSync(o.keep, await g.save()); throw new Error('kept, not checked') }
    const before = await g.save(); await g.reload(); await g.begin(); const after = await g.save(), A = JSON.parse(before), B = JSON.parse(after), loose = new Set(['clock', 'player']); for (const q of [A, B]) if (q.shop) { delete q.shop.mail; delete q.shop.mailDay } /* the post may come at any time */; for (const [k, v] of Object.entries(B.shop?.people ?? {})) if (!A.shop.people[k] && !v.met && !v.f && !v.seen?.length) delete B.shop.people[k] /* loading makes room for everybody */; for (const q of [A, B]) if (q.rare) delete q.rare.quiet /* counts the metres walked without a find */
    for (const k in A) { const x = JSON.stringify(A[k]), y = JSON.stringify(B[k]); if (!same(A[k], B[k]) && !loose.has(k)) { let i = 0; while (x[i] === y?.[i]) i++; fail(`"${k}" comes back different`, `${x.slice(Math.max(0, i - 60), i + 60)}  ->  ${y?.slice(Math.max(0, i - 60), i + 60)}`) } }
    if (A.player?.in !== 'house' && A.player && Math.hypot(A.player.x - B.player.x, A.player.z - B.player.z) > 2) fail('wakes up elsewhere', JSON.stringify([A.player, B.player]))
  } catch (e) { fail('the monkey itself', e.message.split('\n')[0]) }
  for (const [k, v] of await p.evaluate(() => [...(window.__bad ?? [])]).catch(() => [])) fail(k, v)
  for (const l of new Set(g.logs)) fail('error', l.slice(0, 500)); await g.close()
  if (did.length < 8) fail('hardly played', `${did.length} things in ${seconds} s, so this seed says nothing`)
  console.log(fails.length ? `FAIL seed ${seed}\n  ${fails.join('\n  ')}\n  did: ${did.slice(-45).join(' ')}` : `ok   seed ${seed}, ${did.length} things`); return fails.length
}
let next = first, bad = 0; await Promise.all([0, 1].slice(0, +(o.at ?? 2)).map(async () => { while (next < first + count) if (await one(next++)) bad++ }))
console.log(`${count - bad} of ${count} seeds without a fault`); process.exit(bad ? 1 : 0)
