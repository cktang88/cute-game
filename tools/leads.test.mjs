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

test('nothing is marked for the player but the first of the story; a letter that comes moves no mark, and a reload neither', async () => {
  const a = await start(); assert.equal(a.leads.now, null); a.morning(); assert.equal(a.leads.now, null)
  a.leads.follow('board'); const b = await start(a.save()); b.morning(); assert.equal(b.leads.now.id, 'board'); assert.equal(b.leads.get('footbridge').unread, true)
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

test('a followed task awaiting supplies stays selected', async () => {
  const before = await start(null, { short: true }); before.leads.follow('board'); assert.equal(before.leads.now.id, 'board')
  const after = await start(before.save(), { short: true }); assert.equal(after.leads.now.id, 'board')
})

test('a job that is gone from an older save leaves nothing marked, and one can pick again', async () => {
  const after = await start({ f: 'retired-request', n: false, r: ['footbridge'] }); assert.equal(after.leads.now, null)
  after.morning(); assert.equal(after.leads.get('footbridge').unread, false); after.leads.follow('footbridge'); assert.equal(after.leads.now.id, 'footbridge')
})

test('what the game had chosen in an older save is let go; what the player had chosen stays', async () => {
  const a = await start({ f: 'fishing', a: true, w: null, n: false, r: [] }); assert.equal(a.leads.now, null); assert.equal(a.leads.propose('board', true), true); const b = await start({ f: 'fishing', a: false, w: 'fishing', n: false, r: [] }); assert.equal(b.leads.now.id, 'fishing')
})

test('an older save with a valid selection keeps it', async () => {
  const after = await start({ f: 'fishing', n: false, r: [] })
  after.morning()
  assert.equal(after.leads.now.id, 'fishing')
})

test('told in person or taken up by hand is marked if nothing is; walking in is not taking up; a mark gives way to nobody', async () => {
  const a = await start(); assert.equal(a.leads.propose('fishing'), false); assert.equal(a.leads.now, null); assert.equal(a.leads.propose('fishing', true), true); assert.equal(a.leads.now.id, 'fishing'); assert.equal(a.leads.propose('board', true), false); a.morning(); assert.equal(a.leads.propose('footbridge', true), false); assert.equal(a.leads.now.id, 'fishing')
  const d = await start(); d.leads.follow(null); assert.equal(d.leads.propose('fishing', true), false)
})

test('the chosen task stays: through short supplies, an hour away, a mark on the map, a story letter, a neighbour and a reload', async () => {
  let short = false, away = false, pin = false, over = false
  const jobs = l => { l.add({ id: 'baking', title: 'baking', status: () => over ? 'done' : away ? 'hidden' : 'open', at: () => ({ x: 1, z: 2 }), steps: () => [{ text: 'flour', done: false, short: short ? 'No flour' : undefined }] }); l.add({ id: 'pin', title: 'pin', status: () => pin ? 'open' : 'hidden', at: () => ({ x: 9, z: 9 }) }); l.refresh() }
  const a = await start(), l = a.leads, now = () => { l.refresh(); return l.now?.id ?? null }; jobs(l); l.follow('baking')
  short = true; assert.equal(now(), 'baking'); short = false; a.morning(); assert.equal(now(), 'baking'); assert.equal(l.propose('footbridge', true), false); assert.equal(now(), 'baking')
  away = true; assert.equal(now(), null); away = false; assert.equal(now(), 'baking'); assert.equal(l.auto, false)
  pin = true; l.follow('pin'); assert.equal(now(), 'pin'); pin = false; assert.equal(now(), 'baking')
  l.follow(null); assert.equal(now(), null); pin = true; l.follow('pin'); pin = false; assert.equal(now(), null)
  l.follow('baking'); over = true; assert.equal(now(), null); assert.equal(l.propose('footbridge', true), true)
})

test('showing a letter on the map keeps its identity at a shared board', async () => {
  const { leads } = await start(); leads.follow('board')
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

test('the box by the door gives way to what is begun or told; after an ending nothing is marked until something is taken up', async () => {
  const { leads } = await import(`../src/core/leads.ts?page=${++page}`); let n = 0; leads.setup({ emit() {} }, { slice() {} }); const at = () => ({ x: 1, z: 2 })
  leads.add({ id: 'box', title: 'w', main: true, status: () => 'open', at, steps: () => [{ text: 'open it', done: false }] }); leads.add({ id: 'story', title: 't', main: true, status: () => 'open', at })
  leads.add({ id: 'slip', title: 's', status: () => n > 2 ? 'done' : n ? 'open' : 'hidden', at, steps: () => [{ text: 'read it', done: n > 0 }, { text: 'take the key', done: n > 1 }, { text: 'open a room', done: false, short: n > 1 ? '5 petals short' : undefined }] })
  const now = () => { leads.refresh(); return leads.now?.id }; leads.tick(0); assert.equal(now(), 'box'); n = 1; assert.equal(now(), 'slip'); n = 2; assert.equal(now(), 'slip'); leads.tick(900); assert.equal(now(), 'slip'); n = 3; assert.equal(now(), undefined); leads.tick(900); assert.equal(now(), undefined); assert.equal(leads.propose('story', true), true)
})
