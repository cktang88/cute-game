/* Every story and riddle of explore's, played through from the first find to the reward: node tools/threads.mjs [name …]
   Three browsers at a time (JOBS=n for another number). One line each, what failed under it, and last "exit N": N is how many did not play.
   Run it before every update: a rock, a cliff or a new rule somewhere else is what breaks a thread, seldom the thread itself. */
import { spawn } from 'node:child_process'
const ALL = { // the longest first, so that none is left to run alone at the end
  crabcave: 'the crabs, the Sea Cave and the five floats', tidestair: 'the Drowned Stair', lowwater: 'low water', sealrock: 'six who copy', whalebench: 'five ribs on the beach', sandyacht: 'three wheels and a sail', greatlight: 'the Great Light', tidemirror: 'the Tide Mirror', rootloom: 'the Root Loom', shadowdoors: 'the shadow doors', bell: 'the bell, tuned by hand', wheel: 'the waterwheel, by hand', grassbird: 'the bird in the grass, and the wind road' }
const FILES = { 'story-bell': ['the bell and the lamps, as a story', 'src/shop/dev/play.mjs', 'bell'], 'story-works': ['bridge, wheel, fountain and mill, as a story', 'src/shop/dev/play.mjs', 'works'] }
const jobs = [...Object.entries(ALL).map(([k, what]) => ({ k, what, args: [`tools/${k}.mjs`] })), ...Object.entries(FILES).map(([k, [what, ...args]]) => ({ k, what, args }))], want = process.argv.slice(2), unknown = want.filter(w => !jobs.some(j => j.k === w))
if (unknown.length) { console.log(`no such thread: ${unknown.join(', ')}. There are: ${jobs.map(j => j.k).join(' ')}\nexit 1`); process.exit(1) }
const todo = jobs.filter(j => !want.length || want.includes(j.k)), n = todo.length, t0 = Date.now(); let bad = 0
const play = j => new Promise(done => { const t = Date.now(); let out = '', late = false; const k = spawn(process.execPath, j.args, { stdio: ['ignore', 'pipe', 'pipe'] }), stop = setTimeout(() => { late = true; k.kill('SIGTERM') }, 420e3); k.stdout.on('data', d => out += d); k.stderr.on('data', d => out += d); k.on('close', code => { clearTimeout(stop); done({ code: late ? 'took longer than 7 minutes' : code, out, s: Math.round((Date.now() - t) / 1000) }) }) })
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 3) }, async () => { for (let j; (j = todo.shift());) { const r = await play(j); if (r.code !== 0) bad++
  console.log(`${r.code === 0 ? 'ok  ' : 'FAIL'} ${j.k.padEnd(12)} ${j.what}, ${r.s} s`); if (r.code !== 0) { const l = r.out.split('\n').filter(Boolean), f = l.filter(x => /FAIL|Error/.test(x)); console.log(`       ${r.code}\n` + (f.length ? f.slice(0, 8) : l.slice(-6)).map(x => '       ' + x.slice(0, 240)).join('\n')) } } }))
console.log(`${n - bad} of ${n} play, ${Math.round((Date.now() - t0) / 1000)} s\nexit ${bad}`); process.exit(bad ? 1 : 0)
