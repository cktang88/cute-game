/* Drives the loading screen. main.ts calls before(step) and after(step); nothing here is counted that has not been done. */
{
  const TIPS = __TIPS__, host = document.getElementById('loading')
  const held = () => { try { return JSON.parse(window.name.replace(/^mosswick:/, '')) } catch { return {} } }, get = k => { let v = null; try { v = localStorage.getItem(k) } catch { v = held()[k] } try { return JSON.parse(v ?? 'null') } catch { return null } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* a frame without a store */ } }
  const set = get('mosswick-settings') ?? {}, save = get(set.dev ? 'mosswick-dev-save' : 'mosswick-save-1') ?? {}, hour = save.clock?.h ?? 9.5
  const hex = (c, d) => /^#[0-9a-f]{3,8}$/i.test(c) ? c : d, lk = save.player?.look ?? {}
  const look = { species: lk.species && /^[a-z]+$/.test(lk.species) ? lk.species : 'redpanda', base: hex(lk.base, '#c9622f'), belly: hex(lk.belly, '#7c4e3a'), accent: hex(lk.accent, '#f7ead6') }
  const still = !!set.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, dark = hour < 5.5 || hour > 21
  const root = host.attachShadow({ mode: 'open' }), N = 26
  // the flowers of the measure: three kinds, a leaf and a stem each, closed until their share of the work is done
  let row = ''; const ink = ['#f3b6b4', '#f4b83a', '#e4eee2', '#d8446c', '#f4b83a', '#e4eee2']
  for (let i = 0; i < N; i++) {
    const h = [30, 16, 24, 10, 20][i * 3 % 5], c = ink[i * 5 % 6], x = ((i + .5) / N * 100 + [0, .5, -.4, .3][i % 4]).toFixed(2), kind = i % 3
    const head = kind === 0 ? [0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="${h - 9}" rx="6.500" ry="9" transform="rotate(${a} 20 ${h})"/>`).join('') + `<circle cx="20" cy="${h}" r="4.500" fill="#b42156"/>` : kind === 1 ? `<path d="M8 ${h - 12}l6 6 6-9 6 9 6-6-2 15q-10 9-20 0z"/><path d="M17 ${h - 3}l1 8M23 ${h - 3}l-1 8" stroke="#14302f66" stroke-width="1.600" fill="none"/>` : [0, 45, 90, 135].map(a => `<ellipse cx="20" cy="${h}" rx="3" ry="13" transform="rotate(${a} 20 ${h})"/>`).join('') + `<circle cx="20" cy="${h}" r="4" fill="#f4b83a"/>`
    row += `<svg class="f" viewBox="0 0 40 78" style="left:${x}%"><path d="M20 78Q${i % 2 ? 24 : 16} ${h + 26} 20 ${h + 4}" stroke="var(--bank)" stroke-width="3.500" fill="none"/><path d="M19 ${h + 34}q-14-2-15-13q13 0 15 13zM21 ${h + 42}q13-3 14-12q-12 0-14 12z" fill="var(--bank)"/><path d="M14 ${h + 7}q0-12 6-15q6 3 6 15q-6 5-12 0z" fill="var(--bank)" stroke="#a5c67a" stroke-width="2"/></svg><svg class="f b" viewBox="0 0 40 78" style="left:${x}%;transform-origin:50% ${(h / 78 * 100).toFixed()}%" fill="${c}">${head}</svg>`
  }
  let grass = ''; for (let i = 0; i < 150; i++) grass += `M${i * 10.700 + (i * 37 % 9)} 34l${(i * 13 % 7) - 3}-${18 + i * 29 % 17}l5 ${18 + i * 29 % 17}`
  const [sky, valley] = draw({ hour, look, did: save.valley ?? {}, house: save.house?.style ?? 'bramble' })
  root.innerHTML = `<style>__CSS__</style><div class="sheet${dark ? ' night' : hour > 18 || hour < 7 ? ' dusk' : ''}${still ? ' still' : ''}"><div class="view">${sky}</div><h1 aria-label="Mosswick"><span>Moss</span><span>wick</span></h1><div class="view">${valley}</div><div class="grain"></div><div class="keyline"></div>
<div class="bank"><svg viewBox="0 0 1600 200" preserveAspectRatio="none"><path d="M0 26Q200 8 420 22T860 20T1260 24T1600 16V200H0z" fill="var(--bank)"/><path d="${grass}" fill="var(--bank)"/></svg><div class="row" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100">${row}</div><div class="words"><div class="say" role="status"></div><div class="tip"></div><div class="more">${touch ? 'Tap for another' : get('mosswick-pad') === 1 ? '<kbd>A</kbd> another' : '<kbd>Space</kbd> another'}</div></div></div></div>`
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)], buds = $$('.f.b'), say = t => { $('.say').textContent = t }
  // flowers in front of you stand lower, so that paws and scarf stay in sight, whatever the shape of the window
  const low = () => { const h = $('.hero')?.getBoundingClientRect(); if (!h?.width) return; const l = $$('.f'), at = l.map(e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2 }), w = h.width * .06; l.forEach((e, i) => e.classList.toggle('low', at[i] > h.x - w && at[i] < h.right + w)) }
  low(); addEventListener('resize', low)
  const on = (stage, over = 0) => { const l = $$(`.p[data-s="${stage}"]`), last = Math.max(1, ...l.map(e => +e.dataset.d || 0)), k = still ? 0 : Math.min(1.6, Math.max(.35, over * .8 / last)); for (const e of l) { e.style.transitionDelay = `${((+e.dataset.d || 0) * k).toFixed()}ms`; e.classList.add('on') } }

  /* What each step of the setup brings, and what it is called. Steps not named here only move the measure. */
  const COMES = {
    sky: ['ground', 'Laying out the hills'], terrain: ['stone', 'Raising the cliffs'], water: ['water', 'Filling the lake'], 'outer water': ['', 'Letting the streams run'],
    'outer colours 1': ['fields1', 'Colouring the lavender'], 'outer colours 2': ['fields2', 'Colouring the corn'], 'outer colours 3': ['fields3', 'Colouring the far meadows'], 'outer colours 4': ['fields4', 'Colouring the heather'],
    'flora:trees': ['trees', 'Growing the trees'], 'flora:understorey': ['bushes', 'Planting ferns and hedges'], 'flora:grass': ['grass', 'Combing the grass'], player: ['hero', 'Finding your scarf'], creatures: ['', 'Waking the bees'],
    'explore-home': ['house', 'Putting up your house'], 'explore-village': ['homes', 'Putting up the village'], 'explore-lands': ['', 'Unfolding the country beyond the hills'], 'explore-small': ['', 'Leaving small things lying about'], 'explore-lights': ['lamps', 'Hanging the lanterns'],
    'gather-wild': ['', 'Hiding the berries'], 'gather-garden': ['', 'Digging over the beds'], house: ['windows', 'Lighting the windows'], shop: ['folk', 'Calling the neighbours'], bake: ['', 'Warming the oven'], play: ['sky things', dark ? 'Counting the stars' : 'Letting up a kite'],
    lod: ['light', dark ? 'Hanging up the moon' : hour > 18 ? 'Letting the sun down' : 'Bringing up the sun'],
  }
  /* How long each step takes, in thousandths of the whole: measured. After the first time the player's own machine is the measure. */
  const mine = get('mosswick-load'), W0 = mine ?? { terrain: 102, water: 213, 'outer water': 16, 'outer colours 1': 14, 'outer colours 2': 12, 'outer colours 3': 13, 'outer colours 4': 12, 'light map': 5, 'flora:trees': 160, 'flora:understorey': 139, 'flora:grass': 15, 'explore-home': 5, 'explore-village': 10, 'explore-beacons': 14, 'explore-small': 16, 'explore-lands': 39, 'gather-wild': 44, 'gather-seams': 13, 'gather-garden': 12, shop: 9, travel: 9, lod: 76 }
  const took = {}, weight = n => W0[n] ?? (mine ? 2 : 1)
  let all = 1, sum = 0, spent = 0, open = 0, t0 = 0, over = false, late = 0
  const frame = () => new Promise(r => { let d = false; const go = () => { if (!d) { d = true; r() } }; requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = go; c.port2.postMessage(0) }); setTimeout(go, 90) }) // a hidden page draws no frames
  const measure = (to, ms) => { const n = Math.min(N, Math.floor(to * N + 1e-6)), many = n - open; for (let i = open, k = 0; i < n; i++, k++) { buds[i].style.transitionDelay = `${(ms * (k + .6) / many).toFixed()}ms`; buds[i].classList.add('on') } if (n > open) { open = n; $('.row').setAttribute('aria-valuenow', Math.round(to * 100)); return true } }

  // one tip at a time: true for this save, none twice until all have been seen, two places for each thing about keys
  save.open = get('mosswick-open') ?? [] // which lands stand open, as main.ts wrote it down last time
  const path = p => p.split('.').reduce((o, k) => o?.[k], save), full = v => Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : !!v
  const holds = c => { if (c[0] === '!') return !holds(c.slice(1)); let m = /^(.+?)>=([\d.]+)$/.exec(c); if (m) return +(path(m[1]) ?? 0) >= +m[2]; const i = c.indexOf(':'); if (i < 0) return full(path(c)); const v = path(c.slice(0, i)), k = c.slice(i + 1); return Array.isArray(v) ? v.includes(k) : !!v && typeof v === 'object' && k in v }
  const pad = !touch && (get('mosswick-pad') === 1 || [...navigator.getGamepads?.() ?? []].some(Boolean))
  const good = TIPS.filter(t => (t.if ?? []).every(holds) && !(touch && t.kind === 'how') && !(pad && t.kind === 'how' && !t.pad)); let seen = get('mosswick-tips'); if (!Array.isArray(seen)) seen = []
  let since = 0, shown = 0, tip = null
  const esc = t => t.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;'), words = t => pad && t.pad || t.t, html = t => esc(t).replace(/\[(.+?)\]/g, '<kbd>$1</kbd>')
  const next = () => {
    let l = good.filter(t => !seen.includes(t.id)); if (!l.length) { seen = tip ? [tip.id] : []; l = good.filter(t => t !== tip) } if (!l.length) return
    const want = shown % 3 === 1 ? 'how' : 'place', k = l.filter(t => t.kind === want), from = k.length ? k : l; tip = from[Math.floor(Math.random() * from.length)]; shown++; seen.push(tip.id); keep('mosswick-tips', seen); api.last = html(words(tip)); since = performance.now()
    const e = $('.tip'); if (shown === 1) e.innerHTML = `<span>${api.last}</span>`; else { e.classList.add('off'); setTimeout(() => { e.innerHTML = `<span>${api.last}</span>`; e.classList.remove('off') }, 230) }
  }
  const timer = setInterval(() => { if (!over && performance.now() - since > 6000) next(); if (!t0 && !over) { const s = (performance.now()) / 1000; if (s > 25) say('Still on its way. The line is slow, nothing is wrong') } }, 400)
  const press = e => { if (over) { if (performance.now() - late < 700) { e.stopPropagation(); e.preventDefault() } return } if (e.type === 'keydown' && (e.repeat || !/^( |Enter|ArrowRight)$/.test(e.key)) || e.composedPath().some(q => q.tagName === 'BUTTON')) return; e.preventDefault(); next() }
  let was = false; const pads = setInterval(() => { const g = [...navigator.getGamepads?.() ?? []].find(Boolean), b = !!g?.buttons[0]?.pressed; if (b && !was && !over) next(); was = b; if (over) clearInterval(pads) }, 80)
  addEventListener('keydown', press, true); host.addEventListener('pointerdown', press)

  const api = {
    last: '',
    /** Names of all the steps, once, before the first. */
    plan(names) { all = names.reduce((a, n) => a + weight(n), 0); t0 = performance.now() },
    /** Shows what this step brings and waits for one drawn frame, so that it moves while the step holds the page. */
    before(name) {
      const w = weight(name), pace = sum > all * .05 ? spent / sum : mine ? 1 : 20, ms = Math.min(9000, w * pace), c = COMES[name]; let is = false
      if (c) { say(c[1]); if (c[0]) on(c[0], ms); if (name === 'lod') { $('.sheet').classList.add('lit'); on('door'); $('.leaf-door').style.transitionDelay = `${Math.min(2500, ms * .5).toFixed()}ms`; $('.leaf-door').classList.add('open') } is = true }
      if (performance.now() - since > 6000) next()
      if (measure((sum + w) / all, ms * .85)) is = true
      took[name] = performance.now(); return is && !document.hidden ? frame().then(() => { took[name] = performance.now() }) : null
    },
    after(name) { const d = took[name] = Math.round((performance.now() - took[name]) * 10) / 10; sum += weight(name); spent += d },
    done() { if (over) return; over = true; late = performance.now(); measure(1, 0); keep('mosswick-load', took); clearInterval(timer); host.classList.add('done'); setTimeout(() => { removeEventListener('keydown', press, true); removeEventListener('resize', low); host.remove() }, 1100) },
    /** Something it cannot do without has failed: says so in plain words, with a way to try again. */
    fail(text) { if (over) return; clearInterval(timer); over = true; late = -9e9; $('.say').textContent = ''; $('.tip').innerHTML = `<span>${esc(text)}<button>Try again</button></span>`; $('.more').remove(); $('button').onclick = () => location.reload(); $('button').focus() },
  }
  window.__load = api; say('Unrolling the paper'); next(); frame().then(() => on('paper'))
  addEventListener('error', e => { if (e.target?.tagName === 'SCRIPT') api.fail('The valley did not arrive. Perhaps the line broke.') }, true)
  if (/[?&]test=1/.test(location.search) && !/[?&]loading/.test(location.search)) { host.style.display = 'none'; api.before = () => null } // tests look at the game, not at this
}
