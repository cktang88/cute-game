/** Run after npm run build. Exercise an unavailable store through the real pause menu.
 *  node tools/save-ui.mjs [optional screenshot directory]
 */
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { launch } from './player.mjs'

const game = await launch({ dist: resolve('dist'), w: 900, h: 620, fps: 30 })
const p = game.page, pictures = process.argv[2]
const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('mosswick-save-1')))
const leave = p.getByRole('button', { name: 'Save and leave', exact: true })
try {
  await p.getByRole('button', { name: 'New game', exact: true }).click()
  await p.waitForFunction(() => !__ui.title.on && !__game.ctx.input.locked, null, { timeout: 90000 })
  await p.keyboard.press('Escape')
  const name = p.locator('.pause .myname')
  await name.fill('Pip')
  await name.press('Tab')
  assert.equal((await read()).journal.me, 'Pip')
  await p.evaluate(() => {
    const put = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'mosswick-save-1') throw new DOMException('Full', 'QuotaExceededError')
      return put.call(this, key, value)
    }
    window.restoreStorage = () => { Storage.prototype.setItem = put }
  })
  await name.fill('Pippin')
  await leave.click()
  await p.locator('.toast.warn:not(.out)').filter({ hasText: 'Could not save' }).waitFor({ timeout: 30000 })
  assert.equal(await name.inputValue(), 'Pippin')
  assert.equal((await read()).journal.me, 'Pip')
  console.log('ok  failed save preserves the old game, warns and keeps the pause menu open')
  if (pictures) await p.screenshot({ path: resolve(pictures, 'save-warning.png') })
  await p.evaluate(() => window.restoreStorage())
  await Promise.all([p.waitForEvent('framenavigated', f => f === p.mainFrame()), leave.click()])
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 })
  assert.equal((await read()).journal.me, 'Pippin')
  await p.getByRole('button', { name: 'Continue', exact: true }).click()
  await p.waitForFunction(() => !__ui.title.on && !__game.ctx.input.locked)
  assert.equal(await p.evaluate(() => __ui.journal.me), 'Pippin')
  assert.deepEqual(game.logs, [])
  console.log('ok  retry saves the edit and Continue loads it')
} finally { await game.close() }
