/* What a neighbour gives at the end of a part of their story comes once, whether the talk is heard to the end or the page closes on its last line. node tools/promisetest.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 160, h: 90, q: 'low' })
const res = await g.page.evaluate(async () => {
  const c = __game.ctx, { save } = await import('/src/core/save.ts'), { S } = await import('/src/shop/state.ts'), { bodies } = await import('/src/shop/folk.ts'), T = await import('/src/shop/talk.ts'), out = []; if (!T.talkTest) return [[false, 'no way in to test']]
  c.ui.dialogue = async () => 0; __game.step(1, 0.1); const clean = save.peek('shop'), bag = save.peek('inventory')
  const back = (s, i) => { save.put('shop', structuredClone(s)); save.put('inventory', structuredClone(i)); __game.step(6, 0.1) }, has = x => (!x.item || c.inventory.count(x.item) === 1) && (!x.petals || c.inventory.petals === bag.petals + x.petals) && (!x.form || S.forms.includes(x.form)) && (!x.detail || S.details.includes(x.detail))
  for (const b of bodies) for (const [i, step] of b.v.story.entries()) { if (!step.gives) continue; const x = step.gives, name = `${b.v.id} ${step.id ?? i}: ${JSON.stringify(x)}`
    back(clean, bag); Object.assign(S.people[b.v.id] ??= { ...{ f: 50, seen: [], story: 0, storyDay: 0, bought: [], gifts: [], flags: [], lastTalk: 0, met: true } }, { story: i, met: true })
    const last = await T.talkTest.run(c, b, step), mid = [save.peek('shop'), save.peek('inventory')]
    back(...mid); out.push([has(x), name + ', page closed on the last line']); back(save.peek('shop'), save.peek('inventory')); out.push([has(x), name + ', and only once'])
    back(...mid.map((m, k) => k ? m : { ...m, due: undefined })); if (x.form || x.detail) out.push([has({ form: x.form, detail: x.detail }), name + ', lost in an older build']) }
  return out
})
for (const [ok, n] of res) if (!ok) console.log('FAIL ' + n); const bad = res.filter(r => !r[0]).length; console.log(`${res.length} tried, ${bad} failed`); for (const l of g.logs.filter(l => /error/.test(l)).slice(0, 3)) console.log(l.slice(0, 300)); await g.close(); process.exit(bad || !res.length ? 1 : 0)
