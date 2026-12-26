/* Everything in the wardrobe on every animal, at the ends of size and fluff: each must build. node tools/looks.mjs (about half a minute after loading) */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async () => {
  const c = __game.ctx, { WARDROBE } = await import('/src/critters/wear.ts'), { SPECIES } = await import('/src/critters/species.ts'), bad = []; let n = 0
  const kinds = [...SPECIES], base = { base: '#8a7350', belly: '#ecd9bd', accent: '#c47a54', eyes: '#b8641e' }, slots = Object.keys(WARDROBE)
  const rows = Math.max(...slots.map(s => Object.keys(WARDROBE[s]).length)), rig = c.makeCritter({ ...c.player.look })
  for (const species of kinds) for (let i = 0; i < rows; i++) { // all slots together, each row other things, so every thing is worn once by everybody
    const l = { ...base, species, size: [0.8, 1, 1.2][i % 3], fluff: [0, 1, 0.5][i % 3] }; for (const s of slots) { const k = Object.keys(WARDROBE[s]); l[s] = k[i % k.length] }
    try { rig.setLook(l); if (rig.look && rig.look.species !== species) throw new Error('is not that animal'); n++ } catch (e) { bad.push(`${species} ${JSON.stringify(l)}: ${e.message}`) }
  }
  return { kinds: kinds.length, n, bad }
})
console.log(`${r.n} looks on ${r.kinds} animals`); console.log(r.bad.map(b => 'FAIL ' + b).join('\n')); await g.close(); process.exit(r.bad.length || !r.n ? 1 : 0)
