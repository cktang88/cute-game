// node --experimental-strip-types --test tools/leads.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'

// A fresh module per page. A save should behave the same as continuing to play.
let page = 0
async function start(data, { short = false } = {}) {
  const { leads } = await import(`../src/core/leads.ts?page=${++page}`)
  let slice, main = false
  leads.setup({ emit() {} }, { slice(key, s) { assert.equal(key, 'leads'); slice = s } })
  const job = (id, status, extra) => leads.add({ id, title: id, status, at: () => ({ x: 1, z: 2 }), ...extra })
  job('board', () => 'open', { steps: () => [{ text: 'Offer something', done: false, short: short ? 'Empty bag' : undefined }] })
  job('fishing', () => 'open')
  job('footbridge', () => main ? 'new' : 'hidden', { main: true, letter: 'Please help at the bridge.' })
  if (data) slice.load(data)
  leads.tick(0)
  return {
    leads, save: () => structuredClone(slice.save()),
    morning() { main = true; leads.refresh() },
  }
}

test('a new story letter still takes over an automatic side task after a reload', async () => {
  const before = await start()
  assert.equal(before.leads.now.id, 'board')
  const after = await start(before.save())
  before.morning()
  after.morning()
  assert.equal(before.leads.now.id, 'footbridge')
  assert.equal(after.leads.now.id, before.leads.now.id)
  assert.equal(after.leads.now.unread, true)
})

test('an explicit choice of the same task, or no guidance, survives a reload', async () => {
  for (const id of ['board', null]) {
    const before = await start()
    before.leads.follow(id)
    const after = await start(before.save())
    after.morning()
    assert.equal(after.leads.now?.id ?? null, id)
    assert.equal(after.leads.auto, false)
  }
})

test('an intentionally followed task awaiting supplies stays selected', async () => {
  const before = await start(null, { short: true })
  assert.equal(before.leads.now.id, 'fishing')
  before.leads.follow('board')
  assert.equal(before.leads.now.id, 'board')
  const after = await start(before.save(), { short: true })
  assert.equal(after.leads.now.id, 'board')
})

test('a missing task in an older save does not disable guidance', async () => {
  const after = await start({ f: 'retired-request', n: false, r: ['footbridge'] })
  assert.equal(after.leads.now?.id, 'board')
  after.morning()
  assert.equal(after.leads.now.id, 'footbridge')
  assert.equal(after.leads.now.unread, false)
})

test('an older save with a valid selection keeps it', async () => {
  const after = await start({ f: 'fishing', n: false, r: [] })
  after.morning()
  assert.equal(after.leads.now.id, 'fishing')
})

test('a place proposes its job, but never over a choice, something begun, or the story', async () => {
  const a = await start(); assert.equal(a.leads.now.id, 'board'); assert.equal(a.leads.propose('fishing'), true); assert.equal(a.leads.now.id, 'fishing')
  a.leads.follow('board'); assert.equal(a.leads.propose('fishing'), false); assert.equal(a.leads.now.id, 'board')
  const b = await start(); b.morning(); assert.equal(b.leads.now.id, 'footbridge'); assert.equal(b.leads.propose('fishing'), false)
  const c = await start(); c.leads.add({ id: 'begun', title: 'begun', main: true, status: () => 'open', at: () => ({ x: 1, z: 2 }), steps: () => [{ text: 'a', done: true }, { text: 'b', done: false }] }); c.leads.refresh(); assert.equal(c.leads.now.id, 'begun'); c.morning(); assert.equal(c.leads.propose('footbridge'), false)
  const d = await start(); d.leads.follow(null); assert.equal(d.leads.propose('fishing'), false)
})

test('the chosen task stays: through short supplies, an hour away, a mark on the map, a story letter, a neighbour and a reload', async () => {
  let short = false, away = false, pin = false, over = false
  const jobs = l => { l.add({ id: 'baking', title: 'baking', status: () => over ? 'done' : away ? 'hidden' : 'open', at: () => ({ x: 1, z: 2 }), steps: () => [{ text: 'flour', done: false, short: short ? 'No flour' : undefined }] }); l.add({ id: 'pin', title: 'pin', status: () => pin ? 'open' : 'hidden', at: () => ({ x: 9, z: 9 }) }); l.refresh() }
  const a = await start(), l = a.leads, now = () => { l.refresh(); return l.now?.id ?? null }; jobs(l); l.follow('baking')
  short = true; assert.equal(now(), 'baking'); short = false; a.morning(); assert.equal(now(), 'baking'); assert.equal(l.propose('footbridge', true), false); assert.equal(now(), 'baking')
  away = true; assert.equal(now(), 'footbridge'); away = false; assert.equal(now(), 'baking'); assert.equal(l.auto, false)
  pin = true; l.follow('pin'); assert.equal(now(), 'pin'); pin = false; assert.equal(now(), 'baking')
  l.follow(null); assert.equal(now(), null); pin = true; l.follow('pin'); pin = false; assert.equal(now(), null)
  l.follow('baking'); over = true; assert.equal(now(), 'footbridge'); assert.equal(l.auto, true)
})

test('showing a letter on the map keeps its identity at a shared board', async () => {
  const { leads } = await start()
  const board = { x: 1, z: 2 }
  assert.equal(leads.forMap(board).id, 'board')
  assert.equal(leads.forMap({ ...board, lead: 'fishing' }).id, 'fishing')
  assert.equal(leads.now.id, 'board', 'opening a map must not change what is followed')
  leads.follow('fishing')
  assert.equal(leads.forMap({ ...board, lead: 'board' }).id, 'board')
  assert.equal(leads.now.id, 'fishing')
})

test('a hidden or moved letter does not select an unrelated marker', async () => {
  const { leads } = await start()
  assert.equal(leads.forMap({ x: 1, z: 2, lead: 'footbridge' }), undefined)
  assert.equal(leads.forMap({ x: 10, z: 2, lead: 'fishing' }), undefined)
  assert.equal(leads.forMap({ x: 10, z: 2 }), undefined)
})

test('what the player begins by hand is followed, unless they have chosen something', async () => {
  for (const chosen of [false, true]) {
    const { leads } = await import(`../src/core/leads.ts?page=${++page}`); let slice, night, planks = 0, crabs = 'hidden', stones = 'hidden', wagon = 'hidden', aboard = false
    leads.setup({ emit() {}, on: (n, f) => { if (n === 'day') night = f } }, { slice(_, s) { slice = s } }); leads.led = () => aboard
    const at = () => ({ x: 1, z: 2 }); leads.add({ id: 'box', title: 'box', main: true, status: () => 'new', letter: 'x', at }); leads.add({ id: 'bridge', title: 'b', status: () => 'open', at, steps: () => [1, 2, 3].map(i => ({ text: 'p' + i, done: planks >= i })) }); leads.add({ id: 'crabs', title: 'c', status: () => crabs, at, steps: () => [{ text: 'read it', done: true }, { text: 'more', done: false }] })
    leads.add({ id: 'stones', title: 's', status: () => stones, at, steps: () => [{ text: 'play', done: false }] })
    leads.tick(0); assert.equal(leads.now.id, 'box'); if (chosen) leads.follow('box'); const want = id => assert.equal(leads.now.id, chosen ? 'box' : id)
    aboard = true; planks = 1; leads.refresh(); assert.equal(leads.now.id, 'box'); aboard = false                // only driven past
    night(); planks = 2; leads.refresh(); assert.equal(leads.now.id, 'box')                                     // the night did it
    leads.add({ id: 'wagon', title: 'w', letter: 'x', urgent: true, status: () => wagon, at, steps: () => [{ text: 'it stands at a stop', done: true }, { text: 'get in', done: false }] }); leads.refresh(); wagon = 'new'; leads.refresh(); assert.equal(leads.now.id, 'box') // only its letter came
    stones = 'open'; leads.refresh(); assert.equal(leads.now.id, 'box')                                         // only walked up to
    crabs = 'open'; leads.refresh(); want('crabs'); leads.refresh(); want('crabs')                             // begun, and it stays so
    planks = 3; leads.refresh(); want('crabs')                                                                 // something else on the way, a moment later
    const again = (await import(`../src/core/leads.ts?page=${++page}`)).leads; let s2; again.setup({ emit() {} }, { slice(_, s) { s2 = s } }); for (const id of ['box', 'crabs']) again.add({ id, title: id, main: id === 'box', status: () => 'open', at }); s2.load(structuredClone(slice.save())); again.tick(0); assert.equal(again.now.id, chosen ? 'box' : 'crabs')
  }
})

test('one new letter a morning besides the story and what is urgent; what waits is not lost, and a load changes nothing', async () => {
  const make = async load => { const { leads } = await import(`../src/core/leads.ts?page=${++page}`); let slice; leads.setup({ emit() {} }, { slice(_, s) { slice = s } }); leads.clock = () => ({ day, hour }); for (const id of ['a', 'b', 'c', 'story', 'now']) leads.add({ id, title: id, letter: 'x', main: id === 'story', urgent: id === 'now', status: () => 'new', at: () => ({ x: 1, z: 2 }) }); if (load) slice.load(structuredClone(load)); leads.tick(0); return { leads, save: () => slice.save(), n: () => leads.list('new').map(l => l.id).filter(i => i.length < 2).join('') } }
  let day = 1, hour = 9; const g = await make(); assert.equal(g.n(), 'a'); assert.ok(g.leads.get('story').state === 'new' && g.leads.get('now').state === 'new')
  day = 2; hour = 3; g.leads.refresh(); assert.equal(g.n(), 'a'); hour = 7; g.leads.refresh(); assert.equal(g.n(), 'ab'); const again = await make(g.save()); assert.equal(again.n(), 'ab'); day = 3; again.leads.refresh(); assert.equal(again.n(), 'abc')
  day = 2; const o = g.save(); delete o.u; delete o.p; assert.equal((await make(o)).n(), 'abc') // an old save keeps what it had
})

test('a step done by hand stays on the card, though the next one is out of reach; ten minutes later it steps down', async () => {
  const { leads } = await import(`../src/core/leads.ts?page=${++page}`); let n = 0; leads.setup({ emit() {} }, { slice() {} }); const at = () => ({ x: 1, z: 2 })
  leads.add({ id: 'wheel', title: 'w', main: true, status: () => 'open', at, steps: () => [{ text: 'clear the race', done: false }] })
  leads.add({ id: 'slip', title: 's', status: () => n ? 'open' : 'hidden', at, steps: () => [{ text: 'read it', done: n > 0 }, { text: 'take the key', done: n > 1 }, { text: 'open a room', done: false, short: n > 1 ? '5 petals short' : undefined }] })
  leads.tick(0); assert.equal(leads.now.id, 'wheel'); n = 1; leads.refresh(); assert.equal(leads.now.id, 'slip'); n = 2; leads.refresh(); assert.equal(leads.now.id, 'slip'); leads.tick(300); assert.equal(leads.now.id, 'slip'); leads.tick(301); leads.tick(1); assert.equal(leads.now.id, 'wheel')
})
