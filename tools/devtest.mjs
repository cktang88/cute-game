/* Presses every developer-mode button once and lists the ones that throw. node tools/devtest.mjs [group or label to match] */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' }), want = process.argv[2] ?? ''
const r = await g.page.evaluate(async want => {
  const G = window.__game, c = G.ctx, { devEntries } = await import('/src/core/dev.ts'), out = []; let n = 0
  for (const e of devEntries.filter(e => (e.group + ' ' + e.label + ' ' + (e.find ?? '')).toLowerCase().includes(want.toLowerCase()))) for (const [k, f] of Object.entries(e.actions)) {
    n++; const was = e.state?.(); try { let done = false; const p = Promise.resolve(f(c)).finally(() => { done = true }); for (let i = 0; i < 90 && !done; i++) { G.step(1 / 30); await new Promise(r => setTimeout(r, 4)) } if (!done) out.push(`SLOW ${e.label}: ${k}`); else await p; for (let i = 0; i < 20; i++) G.step(1 / 30); out.push(`ok   ${e.group} | ${e.label}: ${k} | ${was ?? ''} -> ${e.state?.() ?? ''}`) } catch (x) { out.push(`FAIL ${e.group} | ${e.label}: ${k}: ${x.message ?? x}`) }
  }
  return { n, out }
}, want)
console.log(r.out.join('\n')); console.log(r.n, 'buttons'); const bad = g.logs.filter(l => /^(error|pageerror)/.test(l)); console.log(bad.slice(0, 5).join('\n') || 'no errors'); await g.close(); process.exit(bad.length || r.out.some(l => l.startsWith('FAIL')) ? 1 : 0)
