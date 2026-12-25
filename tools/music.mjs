/* The recordings: node tools/music.mjs            every file is there, credited, inside its budget and at its loudness; every scene plays, fades, never doubles; beds go round without a hole
 *                 node tools/music.mjs credits    writes public/audio/CREDITS.md from src/ui/audio/library.ts */
import { execFile } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { promisify } from 'node:util'
import { PIECES, SCENES, NATURE, BEDS } from '../src/ui/audio/library.ts'
const run = promisify(execFile), root = new URL('../public/audio/', import.meta.url).pathname, CHECKED = '25 December 2026', URLS = { 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0 US': 'https://creativecommons.org/licenses/by/3.0/us/', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/', 'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/' }
const strip = JSON.parse(readFileSync(new URL('../src/ui/audio/strip.json', import.meta.url), 'utf8')), cuts = n => JSON.parse(readFileSync(new URL(`./audio/${n}.json`, import.meta.url), 'utf8'))
const credits = () => {
  const beds = cuts('beds'), id = b => String(beds[b].src).match(/(\d+)\.\w+$/)[1]
  return `# Recordings in Mosswick\n\nEvery recording in \`public/audio\`, its author, and the licence given on the author's own page, checked ${CHECKED}.\nWritten by \`node tools/music.mjs credits\` from \`src/ui/audio/library.ts\`; do not edit by hand.\n\n## Music\n\n| File | Title | Author | Licence | What was changed |\n|---|---|---|---|---|\n`
    + Object.entries(PIECES).map(([k, p]) => `| music/${k}.mp3 | [${p.title}](${p.page}) | ${p.by} | [${p.licence}](${URLS[p.licence]}) | ${p.changes} |`).join('\n')
    + `\n\nAll in a Garden Green is a dance tune from John Playford's collection of 1651 and in the public domain; the recordings are the performer's.\n\n## Birds, wind, water and other sounds\n\nRecorded by ${NATURE.by}, [BigSoundBank.com](${NATURE.page}), released under [CC0](${URLS.CC0}) ([licence page](https://bigsoundbank.com/licenses.html)). No credit is required; it is given gladly. Shortened and set to one level.\n\n| File | Recording |\n|---|---|\n`
    + BEDS.map(b => `| beds/${b}.mp3 | [no. ${id(b)}](https://bigsoundbank.com/UPLOAD/ogg/${id(b)}.ogg) |`).join('\n')
    + Object.entries(strip.from).map(([k, l]) => `\n| fx/strip.mp3, ${k} | ${l.map(i => `[no. ${i}](https://bigsoundbank.com/UPLOAD/ogg/${i}.ogg)`).join(', ')} |`).join('') + '\n'
}
if (process.argv[2] === 'credits') { writeFileSync(root + 'CREDITS.md', credits()); process.exit() }
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m) }
// files
const files = ['music', 'beds', 'fx'].flatMap(d => existsSync(root + d) ? readdirSync(root + d).filter(f => f.endsWith('.mp3')).map(f => `${d}/${f}`) : []), want = [...Object.keys(PIECES).map(k => `music/${k}.mp3`), ...BEDS.map(b => `beds/${b}.mp3`)]
ok(want.every(f => files.includes(f)), 'every piece and bed has its file ' + want.filter(f => !files.includes(f))); const stray = files.filter(f => !want.includes(f) && !f.startsWith('fx/')); ok(!stray.length, 'no file without a credit ' + stray)
const mb = files.reduce((a, f) => a + statSync(root + f).size, 0) / 1e6; ok(mb < 90, `together ${mb.toFixed(1)} MB of 90`); ok(readFileSync(root + 'CREDITS.md', 'utf8') === credits(), 'CREDITS.md is up to date')
ok(Object.values(PIECES).every(p => URLS[p.licence] && p.page.startsWith('https://') && p.by), 'licences are CC BY, CC0 or public domain, with pages')
const off = [], q = [...want]; await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = q.shift());) { const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', root + f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { maxBuffer: 1e8 }), s = stderr.slice(stderr.lastIndexOf('Summary')), I = +s.match(/I:\s+(-?[\d.]+)/)[1], P = +s.match(/Peak:\s+(-?[\d.]+)/)[1]; if (Math.abs(I - (f.startsWith('beds') ? -26 : -18)) > 1 || P > -2) off.push(`${f} ${I} LUFS ${P} dB`) } }))
ok(!off.length, 'music at -18 LUFS, beds at -26, peaks under -2 dB ' + off.join(', '))
// in a browser, with the clock of the scenes wound by hand and the sound really playing
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), { createServer } = await import('vite')
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
const page = async () => { const p = await browser.newPage(); p.on('pageerror', e => ok(false, 'page error ' + e.message)); await p.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' })); await p.goto(url + 'blank'); return p }
const jobs = [
  async () => { // the songbook: played by hand, found after twenty seconds, loved, crossed and taken back
    const p = await page(), r = await p.evaluate(async () => {
      const [{ Engine }, { Decks }, { Score }, { songs, player }] = await Promise.all(['engine', 'stream', 'score', 'songbook'].map(n => import(`/src/ui/audio/${n}.ts`))), ac = new AudioContext(), e = new Engine(ac), s = new Score(e, new Decks(e, 4)), o = {}; await ac.resume()
      player.play = id => s.force(id); player.next = () => s.next(); player.now = () => s.playing; player.state = () => s.state; s.first = false; let t = 0, told = 0; songs.watch(() => told++)
      const go = async (sec, want, fast = 1) => { for (let i = 0; i < sec * 5; i++) { s.update(ac.currentTime, .2 * fast, want, false); await new Promise(r => setTimeout(r, 200)) } }, one = id => songs.list().find(x => x.id === id)
      songs.play('breeze'); await go(3, 'day'); o.asked = songs.now?.id === 'breeze' && songs.now.asked && songs.now.at > 1 && songs.now.secs > 100 && !songs.now.found; await go(3, 'night'); o.stays = s.playing === 'breeze'; await go(2, 'day', 10); o.found = songs.found.map(x => x.id).join() === 'breeze'
      songs.love('breeze', true); songs.love('breeze', true); o.loved = one('breeze').loved; songs.never('breeze', true); await go(3, 'day'); o.crossed = s.playing !== 'breeze' && !one('breeze').loved && one('breeze').never
      songs.play('breeze'); await go(2, 'day'); o.byHand = s.playing === 'breeze'; songs.never('breeze', false); o.undone = !one('breeze').never; songs.play(null); await go(3, 'day'); o.back = s.playing !== null && !songs.now.asked; o.told = told > 3; o.all = songs.list().length >= 45; return o })
    for (const k in r) ok(r[k], 'songbook: ' + k)
  },
  async () => { // what the loudspeaker gets, at the default sliders: each place alone, with music, and everything at once
    const p = await page(), r = await p.evaluate(async () => {
      const [{ Engine }, { Ambience }, { Decks }, { Strip, FROM }, { Score }, { hold }, S] = await Promise.all(['engine', 'ambience', 'stream', 'strip', 'score', 'held', 'sfx'].map(n => import(`/src/ui/audio/${n}.ts`))), base = { hour: 12, indoors: false, gust: 0.4, forest: 0.3, height: 6, river: 90, riverPan: 0, lake: 80, lakePan: 0, falls: 200, fallsPan: 0, cave: 0, fire: 0, meadow: 1 }, q = x => x * x * 1.25
      const run = async (place, scene, all) => { const ac = new AudioContext(), e = new Engine(ac), st = new Strip(e); e.master.gain.value = q(.8); e.music.gain.value = q(.7); e.ambience.gain.value = q(.8); e.effects.gain.value = q(.8); e.voices.gain.value = q(.7); await st.load(); await ac.resume(); const a = new Ambience(e, new Decks(e, 12), st), s = new Score(e, new Decks(e, 4)); s.first = false; s.nextAt = 0
        const hp = ac.createBiquadFilter(), hs = ac.createBiquadFilter(), k = ac.createAnalyser(), raw = ac.createAnalyser(), B = new Float32Array(16384), R = new Float32Array(32768), H = all ? [hold(e, st, 'steam'), hold(e, st, 'grind')] : []; k.fftSize = 16384; raw.fftSize = 32768; hp.type = 'highpass'; hp.frequency.value = 60; hs.type = 'highshelf'; hs.frequency.value = 1700; hs.gain.value = 4; e.out.connect(hp).connect(hs).connect(k); e.out.connect(raw)
        let sum = 0, n = 0, pk = 0; for (let i = 0; i < 120; i++) { const t = ac.currentTime; a.update(t, { ...base, ...place, gust: .4 + .3 * Math.sin(i * .3) }); if (scene) s.update(t, .25, scene, false); H.forEach(h => h.set(1, i % 20 / 20))
          if (all && i > 30) { const at = e.place(0, 1, .2, e.effects), K = ['step-stone', 'splash', 'bell', 'solved', 'dig', 'coin', 'gust', 'kettle', 'sell', 'discover']; for (const x of [K[i % 10], K[(i * 3 + 1) % 10]]) { const f = FROM[x]; if (f) st.play(f.shot, t, at, f.g, f.rate ?? 1, f.vary, f.lp); if (!f || f.synth) S.RECIPES[x](e, t, at, 1) } if (i % 12 === 0) S.babble(e, t, e.place(0, 1, .08, e.voices), 77, 'I sold a chair once, and I still think about it.') }
          await new Promise(r => setTimeout(r, 250)); raw.getFloatTimeDomainData(R); for (const x of R) pk = Math.max(pk, Math.abs(x)); if (i > 40) { k.getFloatTimeDomainData(B); sum += B.reduce((a, x) => a + x * x, 0) / 16384; n++ } } void ac.close(); return [2.3 + 10 * Math.log10(sum / n), 20 * Math.log10(pk)] }
      const jobs = { 'meadow at noon': [{}], 'by the falls': [{ falls: 14 }], 'lake at night': [{ lake: 2, hour: 23 }], 'day, with music': [{}, 'day'], 'night, with music': [{ hour: 0.5 }, 'night'], 'village, with music': [{}, 'village'], 'café, with music': [{ indoors: true }, 'cafe'], 'the dance': [{ hour: 21 }, 'evening'], 'everything at once': [{ hour: 20, falls: 30, river: 4, fire: 1 }, 'evening', true] }
      return Promise.all(Object.entries(jobs).map(async ([n, j]) => [n, ...await run(...j)])) })
    for (const [n, l, pk] of r) ok(pk < -1 && l > -45, `out of the loudspeaker, ${n}: ${l.toFixed(1)} LUFS, peak ${pk.toFixed(1)} dB`)
  },
  async () => { // held sounds: heard, changed by their tone, gone when stopped
    const p = await page(), r = await p.evaluate(async () => { const [{ Engine }, { Strip }, { hold, HELD }] = await Promise.all(['engine', 'strip', 'held'].map(n => import(`/src/ui/audio/${n}.ts`))), wait = ms => new Promise(r => setTimeout(r, ms))
      return Promise.all(HELD.map(async n => { const ac = new AudioContext(), e = new Engine(ac), s = new Strip(e); await s.load(); await ac.resume(); const an = ac.createAnalyser(); an.fftSize = 8192; e.effects.connect(an); const h = hold(e, s, n), F = new Float32Array(4096), T = new Float32Array(8192), at = async (l, k) => { let db = 0, c = 0, m = 0; for (let i = 0; i < 40; i++) { h.set(l, k); await wait(30); if (i > 14) { an.getFloatTimeDomainData(T); db += T.reduce((a, x) => a + x * x, 0) / 8192; an.getFloatFrequencyData(F); F.forEach((x, j) => { const q = 10 ** (x / 10); c += q * j * ac.sampleRate / 8192; m += q }) } } return [Math.round(10 * Math.log10(db / 25 + 1e-9)), Math.round(c / (m || 1))] }; const out = [n, await at(1, 0), await at(1, 0.5), await at(1, 1)]; h.stop(); await wait(900); an.getFloatTimeDomainData(T); out.push(Math.max(...T.map(Math.abs))); void ac.close(); return out })) })
    for (const [n, a, b, c, end] of r) ok([a, b, c].every(x => x[0] > -48 && x[0] < -20) && end < 0.001, `held ${n}: level and centre of the sound at tone 0, half, 1: ${[a, b, c].map(x => x.join(' dB ') + ' Hz').join(', ')}`)
  },
  async () => { // the strip: every sound is where the list says, starts at once and stands clear of its neighbours
    const p = await page(), r = await p.evaluate(async () => { const [{ Engine }, { Strip }, { default: T }] = await Promise.all([import('/src/ui/audio/engine.ts'), import('/src/ui/audio/strip.ts'), import('/src/ui/audio/strip.json')]), ac = new AudioContext({ sampleRate: 44100 }), s = new Strip(new Engine(ac)); await s.load(); if (!s.ready) return ['not loaded']; const d = s.buf.getChannelData(0), pk = (a, b) => { let m = 0; for (let i = Math.floor(a * 44100); i < b * 44100; i++) m = Math.max(m, Math.abs(d[i])); return m }, out = []
      for (const k in T.at) for (const [at, len] of T.at[k]) { const a = s.off + at, m = pk(a, a + len); if (m < 0.08 || m > 1 || pk(a - 0.05, a - 0.005) > 0.02 || pk(a + len + 0.005, a + len + 0.05) > 0.02) out.push(`${k} ${at} ${m.toFixed(2)}`) } for (const k in T.loops) { const [at, len] = T.loops[k], i0 = Math.round((s.off + at) * 44100), n = Math.round(len * 44100); const j = Math.abs(d[i0 + n - 1] - d[i0]); let m = 0; for (let i = 1; i < n; i++) m = Math.max(m, Math.abs(d[i0 + i] - d[i0 + i - 1])); if (j > m) out.push(`click at the seam of ${k}: ${j.toFixed(3)}, elsewhere at most ${m.toFixed(3)}`) } return out }); ok(!r.length, 'the strip of single sounds is in order ' + r)
  },
  ...[0, 1, 2, 3].map(part => async () => { // scenes, a quarter of them on each page
    const mine = Object.keys(SCENES).filter((_, i) => i % 4 === part), p = await page(), r = await p.evaluate(async ([SC, part]) => {
      const [{ Engine }, { Score }, { Decks }] = await Promise.all(['engine', 'score', 'stream'].map(n => import(`/src/ui/audio/${n}.ts`))), ac = new AudioContext(), e = new Engine(ac), d = new Decks(e, 4), s = new Score(e, d); s.first = false; const out = [], an = ac.createAnalyser(); an.fftSize = 8192; e.master.connect(an); await ac.resume()
      const buf = new Float32Array(8192), rms = () => { an.getFloatTimeDomainData(buf); return Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / 8192) }, wait = ms => new Promise(r => setTimeout(r, ms)); let doubled = 0
      const live = async (scene, sec, until) => { let m = 0; for (let i = 0; i < sec * 10; i++) { s.update(ac.currentTime, 0.1, scene, false); if (d.all.filter(x => x.busy && x.fade.gain.value > 0.5).length > 1) doubled++; m = Math.max(m, rms()); await wait(100); if (until?.()) break } return m }
      for (const k of SC) { s.force(null); const m = await live(k, 16, () => s.scene === k && s.now?.began && ac.currentTime - s.now.since > 1.5); out.push([k, s.scene, s.playing, m]) }
      if (part) return { out, doubled }; s.force(null); await live('shop', 6); const was = s.playing; const p1 = s.now?.deck.el.currentTime ?? 0; await live('cafe', 9); const mid = s.playing; await live('shop', 9); return { out, doubled, back: [was, mid, s.playing, p1, s.now?.deck.el.currentTime] }
    }, [mine, part])
    for (const [k, sc, id, m] of r.out) ok(sc === k && SCENES[k].play.includes(id) && m > 0.003, `${k}: ${id}, level ${m.toFixed(3)}`); ok(!r.doubled, 'never two tunes at once'); if (r.back) ok(r.back[0] === r.back[2] && r.back[4] >= r.back[3] - 6, 'a tune left early goes on where it was ' + JSON.stringify(r.back))
  }),
  async () => { // beds: jump to just before the end, listen over the lap
    const p = await page(), r = await p.evaluate(async B => {
      const [{ Engine }, { LENGTH }, { Decks, Loop }] = await Promise.all(['engine', 'ambience', 'stream'].map(n => import(`/src/ui/audio/${n}.ts`))), ac = new AudioContext(), e = new Engine(ac); await ac.resume(); const wait = ms => new Promise(r => setTimeout(r, ms))
      const one = async b => { const g = ac.createGain(), an = ac.createAnalyser(); an.fftSize = 16384; g.connect(an); const d = new Decks(e, 2), l = new Loop(e, d, `beds/${b}.mp3`, LENGTH[b], g), buf = new Float32Array(16384), lv = []; const step = async () => { l.set(1, 0.1, ac.currentTime); await wait(100) }
        for (let i = 0; i < 80 && l.have < 1; i++) await step(); const have = l.have, dur = l.a?.el.duration ?? 0; if (l.a) l.a.el.currentTime = dur - 9; for (let i = 0; i < 12; i++) await step(); const laps = new Set([l.a]); for (let i = 0; i < 110; i++) { await step(); laps.add(l.a); an.getFloatTimeDomainData(buf); lv.push(10 * Math.log10(buf.reduce((a, x) => a + x * x, 0) / 16384 + 1e-12)) } lv.sort((a, b) => a - b); return [b, have, laps.size, lv[0], lv[55], Math.abs(dur - LENGTH[b])] }
      const out = [], q = [...B]; await Promise.all(q.splice(0).map(async b => { out.push(await one(b)) })); return out
    }, BEDS)
    for (const [b, have, laps, lo, mid, dl] of r) ok(have === 1 && laps > 1 && mid - lo < (['fire', 'dawn', 'frogs', 'birds', 'wood', 'gusts', 'spray', 'wheel'].includes(b) ? 25 : 12) && dl < 1.2, `${b} goes round: quietest ${lo.toFixed(0)} dB, usual ${mid.toFixed(0)} dB`)
  },
  async () => { // no files at all: the tunes made in code step in
    const p = await page(); await p.route('**/audio/music/**', r => r.abort()); const t = await p.evaluate(async () => { const [{ Engine }, { Score }, { Decks }] = await Promise.all(['engine', 'score', 'stream'].map(n => import(`/src/ui/audio/${n}.ts`))), ac = new AudioContext(), e = new Engine(ac), s = new Score(e, new Decks(e, 4)); await ac.resume(); s.made.prepare(true); for (let i = 0; i < 120 && !s.made.playing; i++) { s.update(ac.currentTime, 0.1, 'day', false); await new Promise(r => setTimeout(r, 100)) } return s.made.playing }); ok(t === 'day', 'without files the tunes made in code play: ' + t)
  },
]
await Promise.all(jobs.map(j => j())); await browser.close(); await server.close(); console.log(bad ? `${bad} failed` : 'all well'); process.exit(bad ? 1 : 0)
