/* Close the game between Marlow tying the knot and Dorrit arriving. node tools/bridgereload.mjs [old] */
import assert from 'node:assert/strict'
import { open } from './lib.mjs'

const g = await open({ q: 'low', w: 480, h: 300, params: '&wide=0' }), p = g.page
try {
  const tied = await p.evaluate(async legacy => {
    const G = window.__game, c = G.ctx, { S, works, bodies, converse } = window.__shop
    const { person } = await import('/src/shop/state.ts'), { valley } = await import('/src/core/valley.ts')
    const { found, state } = await import('/src/explore/state.ts')
    S.opening = 3; S.tale.done = ['paper', 'key', 'tin']; S.tale.day = c.clock.day = 2; c.clock.hour = 9
    for (const b of bodies) Object.assign(person(b.v.id), { f: 5, met: true, metDay: 0 })
    for (const id of [0, 1, 2]) found.add('fb-' + id)
    state.tally['fb-laid'] = 7
    c.player.teleport(59, 11.8, Math.PI / 2)
    for (let i = 0; i < 125 && !works.state().there; i++) G.step(.5, .1)
    if (!works.state().there) throw Error('Marlow did not arrive')
    const m = bodies.find(b => b.v.id === 'marlow')
    c.player.teleport(m.pos.x - 1.6, m.pos.z - .4, Math.PI / 2); G.step(.4, .1)
    c.ui.dialogue = async () => 0
    await converse(c, m)
    await new Promise(r => setTimeout(r, 500))
    if (legacy) S.did = S.did.filter(id => id !== 'w-fb-knot')
    if (!c.save.write()) throw Error('could not save the repair')
    window.__nosave = true
    return { mended: valley.has('footbridge'), seen: works.said('bridge'), waiting: works.state().busy }
  }, process.argv.includes('old'))
  assert.deepEqual(tied, { mended: true, seen: false, waiting: true })

  const url = new URL(p.url()); url.searchParams.delete('fresh')
  await p.goto(url.href); await p.waitForFunction('window.__ready', null, { timeout: 240000 })
  const result = await p.evaluate(async () => {
    const G = window.__game, c = G.ctx, { S, works } = window.__shop
    const { valley } = await import('/src/core/valley.ts')
    let mends = 0, scenes = 0
    c.events.on('valley:mend', q => { if (q.id === 'footbridge') mends++ })
    c.ui.dialogue = async lines => { if (lines.some(l => l.text.includes('pleased'))) scenes++; return 0 }
    const friendship = () => ['marlow', 'dorrit'].map(id => S.people[id].f)
    const step = async n => { for (let i = 0; i < n; i++) { G.step(.5, .1); if (i % 3 === 0) await new Promise(r => setTimeout(r, 20)) } }
    const before = friendship()
    await step(95)
    const after = friendship()
    c.player.teleport(90, 100); await step(5)
    c.player.teleport(59, 11.8); await step(75)
    return { mended: valley.has('footbridge'), seen: works.said('bridge'), busy: works.state().busy,
      locked: c.input.locked, before, after, final: friendship(), scenes, mends, errors: [...G.errors] }
  })
  console.log(result)
  assert.ok(result.mended && result.seen && !result.busy && !result.locked)
  assert.equal(result.scenes, 1); assert.equal(result.mends, 0)
  assert.deepEqual(result.after, result.before.map(n => n + 6)); assert.deepEqual(result.final, result.after)
  assert.deepEqual(result.errors, []); assert.deepEqual(g.logs.filter(s => /^(pageerror|error)/.test(s)), [])
} finally { await g.close() }
