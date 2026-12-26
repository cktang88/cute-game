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
