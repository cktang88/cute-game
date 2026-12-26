/* The loading screen's picture. Runs inline in index.html, before any file of the game has come (see vite.config.ts), so: no imports, small, plain.
   One wide view of the valley, printed ink by ink. Every piece is a small picture of its own that only moves by transform and opacity,
   so the browser goes on moving it while the game keeps the main thread busy. Drawn on a sheet of 1600 by 900. */
const W = 1600, H = 900
let seed = 7
const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const u = seed / 2147483647; return b === undefined ? u * a : a + u * (b - a) }
const r = Math.round, pieces = []
/** One piece: stage it belongs to, how it comes in, its box on the sheet, the drawing in sheet coordinates. */
const put = (stage, how, x, y, w, h, inner, more = '') => pieces.push(`<svg class="p ${how}" data-s="${stage}" ${more} viewBox="${r(x)} ${r(y)} ${r(w)} ${r(h)}" style="left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%;width:${(w / W * 100).toFixed(2)}%;height:${(h / H * 100).toFixed(2)}%">${inner}</svg>`)
const p = (d, fill, more = '') => `<path d="${d}" fill="var(--${fill})" ${more}/>`
const cut = (d, ink = 'paper', w = 2, more = '') => `<path d="${d}" fill="none" stroke="var(--${ink})" stroke-width="${w}" stroke-linecap="round" ${more}/>`
const at = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, b] = [pts[i - 1], pts[i]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s }
const line = (f, x0, x1, step = 40) => { let d = ''; for (let x = x0; x <= x1; x += step) d += `${d ? 'L' : 'M'}${r(x)} ${r(f(x))}`; return d }
let clips = 0
/** Land under a skyline: flat ink, then cut lines that follow the ground, shorter and wider apart the lower they lie. */
const land = (stage, pts, bottom, ink, lines, gap, o = {}) => {
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0], top = Math.min(...pts.map(q => q[1])) - 6, f = x => at(pts, x), id = 'c' + clips++
  const d = line(f, x0, x1, 20) + `L${x1} ${bottom}L${x0} ${bottom}z`
  let c = ''
  for (let k = 0, y = gap * .7; k < lines; k++, y += gap * (1 + k * .12)) { const dash = Array.from({ length: 6 }, () => `${r(R(8, 70))} ${r(R(16, 60 + k * 12))}`).join(' '); c += cut(line(x => f(x) + y + Math.sin(x / 37 + k) * 3, x0, x1), o.cut ?? 'paper', (o.w ?? 2) * R(.7, 1.3), `stroke-dasharray="${dash}" opacity="${o.a ?? .5}"`) }
  put(stage, o.how ?? 'ink', x0, top, x1 - x0, bottom - top, `<clipPath id="${id}"><path d="${d}"/></clipPath>${p(d, ink)}<g clip-path="url(#${id})">${c}${o.in ?? ''}</g>`)
  return f
}
const pale = (pts, bottom, ink = 'pale') => p(line(x => at(pts, x), pts[0][0], pts[pts.length - 1][0], 20) + `L${pts[pts.length - 1][0]} ${bottom}L${pts[0][0]} ${bottom}z`, ink)

const draw = s => {
  const night = s.hour < 5.5 || s.hour > 21, dusk = !night && (s.hour > 18 || s.hour < 7), did = s.did
  // ---------------------------------------------------------------- the lie of the land
  const far = [[0, 330], [120, 250], [210, 290], [330, 180], [430, 270], [540, 215], [660, 300], [800, 235], [930, 290], [1060, 190], [1150, 250], [1290, 150], [1420, 260], [1520, 215], [1600, 290]]
  const mid = [[0, 400], [160, 345], [360, 390], [560, 350], [780, 400], [1000, 380], [1240, 395], [1420, 340], [1600, 380]]
  const left = [[0, 440], [200, 420], [400, 455], [560, 470], [760, 520], [960, 610], [1060, 690]], right = [[860, 640], [1040, 590], [1220, 548], [1400, 520], [1600, 540]]
  const front = [[0, 600], [260, 575], [520, 590], [760, 650], [980, 720], [1200, 706], [1400, 672], [1600, 650]]
  // bare paper, and the hills on it before any ink
  put('paper', 'ink', 0, 120, W, 780, pale(far, 900, 'pale1') + pale(mid, 900, 'pale2') + pale(left, 900, 'pale3') + pale(right, 900, 'pale3') + pale(front, 900, 'pale4'))
  // ---------------------------------------------------------------- the sky, printed last of all the big inks
  { let rays = ''; const cx = night ? 1200 : 1214, cy = night ? 120 : dusk ? 226 : 128
    for (let k = 0; k < 17; k++) { const q = 78 + k * 34, n = R(5, 10); rays += `<circle cx="${cx}" cy="${cy}" r="${r(q)}" fill="none" stroke="var(--sky2)" stroke-width="${(7 - k * .28).toFixed(1)}" stroke-dasharray="${Array.from({ length: 4 }, () => r(R(30, 150)) + ' ' + r(R(10, 34))).join(' ')}" stroke-linecap="round" opacity="${(1 - k * .045).toFixed(2)}"/>` }
    let stars = ''; if (night) for (let i = 0; i < 46; i++) { const x = r(R(W)), y = r(R(20, 230)), q = R(1.4, 4); stars += `<path d="M${x} ${y - r(q * 2)}l${r(q * .5)} ${r(q * 1.5)}l${r(q * 1.5)} ${r(q * .5)}l${-r(q * 1.5)} ${r(q * .5)}l${-r(q * .5)} ${r(q * 1.5)}l${-r(q * .5)} ${-r(q * 1.5)}l${-r(q * 1.5)} ${-r(q * .5)}l${r(q * 1.5)} ${-r(q * .5)}z" fill="var(--sun)"/>` }
    put('light', 'sky', 0, 0, W, 460, `<rect width="${W}" height="460" fill="var(--sky)"/>${rays}${stars}`)
    put('light', 'sun', cx - 60, cy - 60, 120, 120, night ? `<circle cx="${cx}" cy="${cy}" r="44" fill="var(--sun)"/><circle cx="${cx + 18}" cy="${cy - 10}" r="37" fill="var(--sky)"/>` : `<circle cx="${cx}" cy="${cy}" r="50" fill="var(--sun)"/>` + cut(`M${cx - 30} ${cy - 14}h38m-46 14h30m12 0h20m-52 14h44`, 'paper', 2.5, 'opacity=".6"')) }
  // ---------------------------------------------------------------- the inks of the land
  let snow = ''; for (const [x, y] of [[330, 180], [540, 215], [1060, 190], [1290, 150], [120, 250], [1520, 215], [800, 235]]) snow += p(`M${x} ${y - 4}l${r(R(34, 46))} ${r(R(40, 52))}l-14 -5l-9 17l-12 -15l-13 19l-10 -17l-16 8z`, 'paper')
  land('ground', far, 470, 'far', 9, 13, { cut: 'far2', a: .9, w: 3, in: snow })
  const fm = land('ground', mid, 660, 'mid', 8, 12, { cut: 'mid2', a: .8, w: 2.4 })
  // the stone: cliffs behind the lake, with the fall
  { const X = 1010, B = 520, tops = [[X, 400], [X + 36, 322], [X + 100, 296], [X + 150, 270], [X + 196, 292], [X + 214, 292], [X + 262, 262], [X + 330, 300], [X + 372, 386], [X + 392, 440]]
    let c = '', d = `M${X} ${B}`; for (const q of tops) d += `L${q[0]} ${q[1]}`; d += `L${X + 400} ${B}z`
    for (let i = 0; i < 46; i++) { const x = R(X + 14, X + 372), y = Math.max(...[at(tops, x), 0]) + R(8, 170); c += `M${r(x)} ${r(y)}l${r(R(-5, 5))} ${r(R(14, 40))}` }
    let l = ''; for (let i = 0; i < 9; i++) { const x = X + 30 + i * 38, y = at(tops, x); l += p(`M${r(x)} ${r(y + 6)}l${r(R(16, 28))} ${r(R(-2, 6))}l${r(R(-4, 4))} ${r(R(60, 130))}l${-r(R(8, 18))} -8z`, 'stone2') }
    put('stone', 'up', X, 255, 400, 270, p(d, 'stone') + `<clipPath id="cl"><path d="${d}"/></clipPath><g clip-path="url(#cl)">${l}${cut(c, 'ink', 2.6)}</g>`, 'data-d="0"')
    const f = X + 205
    put('water', 'fall', f - 20, 288, 44, 238, p(`M${f - 13} 290h27l7 236h-42z`, 'paper') + cut(`M${f - 7} 296l-4 90m5 14l-3 110M${f + 2} 292v70m1 16v140M${f + 9} 298l3 60m1 20l3 130`, 'lake', 3))
    put('water', 'mist drift2', f - 60, 494, 126, 40, p(`M${f - 56} 530c4-18 20-20 28-12c6-18 26-20 34-6c8-16 28-12 32 2c12-4 20 6 22 16z`, 'paper')) }
  // the old channel on its arches, broken in the middle until somebody mends it
  { let a = ''; const X = 700, y = 372; for (let i = 0; i < 7; i++) { if (!did.fountain && i === 3) continue; const x = X + i * 42, half = !did.fountain && (i === 2 || i === 4); a += p(`M${x} ${y}h42v${half ? 34 : 84}h-8v-${half ? 6 : 54}a13 13 0 0 0-26 0v${half ? 6 : 54}h-8z`, 'stone') + cut(`M${x + 4} ${y + 8}h12m8 0h10M${x + 3} ${y + 30}v12m0 10v14`, 'stone2', 2.4) } put('stone', 'up', X, y - 6, 300, 96, a + (did.fountain ? cut(`M${X + 2} ${y - 1}h290`, 'lake', 6) : ''), 'data-d="300"') }
  const lakeD = 'M806 556C850 512 960 500 1090 504C1230 500 1330 508 1392 530C1430 556 1340 590 1220 596C1160 612 1080 616 1010 610C930 616 800 606 806 556z'
  { let c = ''; for (let i = 0; i < 34; i++) { const y = r(R(516, 602)), x = r(R(850, 1330)); c += `M${x} ${y}h${r(R(14, 72))}` } put('water', 'fill', 800, 496, 620, 124, p(lakeD, 'lake') + `<clipPath id="lk"><path d="${lakeD}"/></clipPath><g clip-path="url(#lk)">${cut(c, 'paper', 2.6, 'opacity=".8"')}${cut('M1176 520h78m-90 9h96m-80 9h70m-50 9h40', 'paper', 4)}</g>`) }
  const fr = land('ground', right, 760, 'hillR', 8, 15, { cut: 'hillR2', a: .7 }), fl = land('ground', left, 760, 'hillL', 10, 15, { cut: 'hillL2', a: .75 })
  // the river, from the lake to the bottom of the sheet
  { const d = 'M846 588C800 612 850 640 900 664C960 694 930 730 880 770C850 800 850 850 870 900H1010C990 850 1010 800 1040 770C1080 720 1050 680 990 656C940 636 920 612 936 596z'
    put('water', 'pour', 820, 584, 250, 316, p(d, 'lake') + cut('M880 610c10 16 40 26 66 40m-40-34c12 12 40 20 58 30m10 26c20 24 0 50-30 80m62-62c4 24-20 44-38 68m-52 24c-14 24-12 50-6 74m52-60c-12 26-10 50-6 70', 'paper', 3, 'stroke-dasharray="26 14 40 18"')) }
  // the colours of the meadows, one field for each of the four maps the game works out
  const strip = (k, x, y, w, h, ink, ink2, skew) => { let c = ''; for (let i = 0; i < 9; i++) c += `M${r(x + i * w / 8 - skew)} ${y + h}L${r(x + i * w / 8 * .8 + w * .1)} ${y}`; put('fields' + k, 'ink', x - skew - 8, y - 4, w + skew + 16, h + 8, p(`M${r(x + w * .1)} ${y}L${r(x + w * .9)} ${y}L${x + w} ${y + h}L${x - skew} ${y + h}z`, ink) + cut(c, ink2, 4, 'stroke-dasharray="9 5"')) }
  strip(1, 1210, 562, 150, 60, 'lilac', 'lilac2', 40); strip(2, 1420, 548, 130, 52, 'gold', 'gold2', 20); strip(3, 60, 462, 150, 50, 'gold', 'gold2', 30); strip(4, 70, 628, 150, 46, 'blush', 'accent', 30)
  // ---------------------------------------------------------------- trees: the trunk first, then the crown
  const crown = { fir: (x, y, h) => { let d = '', c = ''; const n = 4; for (let i = 0; i < n; i++) { const t = y - h + i * h * .2, w = h * (.13 + i * .062), b = t + h * .34; d += `M${r(x)} ${r(t)}L${r(x + w)} ${r(b)}L${r(x)} ${r(b - h * .05)}L${r(x - w)} ${r(b)}z`; c += `M${r(x + w * .2)} ${r(t + h * .12)}l${r(w * .3)} ${r(h * .13)}M${r(x + w * .02)} ${r(t + h * .16)}l${r(w * .12)} ${r(h * .1)}` } return p(d, 'fir') + cut(c, 'fir2', 2.2) },
    round: (x, y, h, ink = 'leaf', ink2 = 'leaf2') => { const q = h * .34, cy = y - h * .64; let d = '', c = ''; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; d += `<circle cx="${r(x + Math.cos(a) * q * .72)}" cy="${r(cy + Math.sin(a) * q * .62)}" r="${r(q * R(.42, .56))}"/>` } for (let i = 0; i < h / 7; i++) { const a = R(6.28), u = Math.sqrt(R()) * q * .95, X = x + Math.cos(a) * u, Y = cy + Math.sin(a) * u * .85; c += `M${r(X)} ${r(Y)}q${r(h * .025)} ${-r(h * .035)} ${r(h * .055)} 0` } return `<g fill="var(--${ink})">${d}<circle cx="${r(x)}" cy="${r(cy)}" r="${r(q * .8)}"/></g>${cut(c, ink2, 2.4)}` } }
  const tree = (kind, x, y, h, dl, inks = []) => { const w = h * .9, t = Math.max(3, h * .045)
    put('trees', 'trunk', x - w / 2, y - h * .62, w, h * .64, p(kind === 'fir' ? `M${r(x - t)} ${r(y)}L${r(x)} ${r(y - h * .6)}L${r(x + t)} ${r(y)}z` : `M${r(x - t * 1.5)} ${r(y)}Q${r(x - t * .6)} ${r(y - h * .2)} ${r(x - t * .7)} ${r(y - h * .6)}h${r(t * 1.4)}Q${r(x + t * .6)} ${r(y - h * .2)} ${r(x + t * 1.6)} ${r(y)}z`, 'wood'), `data-d="${dl}"`)
    put('trees', 'crown', x - w / 2, y - h * 1.06, w, h * 1.08, crown[kind](x, y, h, ...inks), `data-d="${dl + 420}"`) }
  let n = 0
  for (let i = 0; i < 13; i++) { const x = 20 + i * 27 + R(-6, 6); if (x < 260) tree('fir', x, at(left, x) + 6 + (i % 3) * 7, R(86, 132), n++ * 90) }
  for (const [x, h] of [[1330, 70], [1362, 88], [1395, 74], [1565, 96], [1592, 80]]) tree('fir', x, at(right, x) + 8, h, n++ * 90)
  tree('round', 330, 500, 190, n++ * 90) // the Old Mother
  tree('round', 760, 560, 96, n++ * 90); tree('round', 1088, 616, 84, n++ * 90); tree('round', 220, 600, 120, n++ * 90, ['blush', 'accent']); tree('round', 716, 640, 104, n++ * 90, ['blush', 'accent'])
  { let g = '', c = ''; for (const [x, y, q] of [[404, 620, 24], [436, 628, 18], [668, 634, 20], [1150, 622, 18], [1300, 640, 20], [120, 600, 22], [160, 606, 16]]) { g += `<path d="M${x - q} ${y}a${q * .5} ${q * .5} 0 0 1 ${q * .5}-${q * .7}a${q * .6} ${q * .6} 0 0 1 ${q}-2a${q * .5} ${q * .5} 0 0 1 ${q * .5} ${q * .7}z" fill="var(--leaf)"/>`; c += `M${x - q * .5} ${y - 6}q4-7 9 0m4 0q4-7 8 0` } put('bushes', 'pop', 90, 580, 1250, 70, g + cut(c, 'leaf2', 2)) }
  const ff = land('ground', front, 900, 'front', 11, 18, { cut: 'front2', a: .7, w: 2.6 })
  { let c = ''; for (let i = 0; i < 90; i++) { const x = R(20, 1580); if (x > 840 && x < 1080) continue; const y = ff(x) + R(4, 110); c += `M${r(x)} ${r(y)}l-3-11m3 11l1-15m-1 15l5-10` } put('grass', 'pop', 0, 560, W, 260, cut(c, 'front3', 2.4)) }
  // ---------------------------------------------------------------- what stands in it
  put('homes', 'ink', 420, 600, 560, 160, p('M536 604C540 640 640 650 740 668C800 680 830 684 864 690L858 708C800 704 740 696 690 684C600 668 500 690 470 760H620C640 720 560 690 560 604z', 'path') + cut('M560 640h20m30 14h26m50 14h30m60 16h22M520 700h26m-40 24h40', 'path2', 2.6))
  const roof = { bramble: 'accent', fernery: 'leaf', stillwater: 'stone', hollow: 'wood' }[s.house] ?? 'accent'
  { const x = 420, y = 612 // the house: walls, then the roof, then the light in the windows
    put('house', 'walls', x, y - 130, 250, 134, p(`M${x + 18} ${y}V${y - 116}H${x + 168}V${y}z`, 'wall') + p(`M${x + 160} ${y}V${y - 80}H${x + 236}V${y}z`, 'wall') + cut(`M${x + 24} ${y - 112}V${y - 2}M${x + 162} ${y - 112}V${y - 2}M${x + 24} ${y - 62}H${x + 160}M${x + 230} ${y - 76}V${y - 2}`, 'wood', 7) + p(`M${x + 14} ${y - 10}h226v12h-226z`, 'stone') + cut(`M${x + 24} ${y - 4}h14m10 0h20m12 0h10m70 0h22m12 0h30`, 'stone2', 3) + cut(`M${x + 60} ${y - 104}l-26 38M${x + 128} ${y - 104}l26 38`, 'wood', 5))
    let sh = ''; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) sh += `M${x + 14 + j * 9 + i * 18 + (j % 2) * 8} ${y - 122 - j * 13}q5 8 11 0`
    put('house', 'roof', x - 8, y - 252, 270, 146, p(`M${x + 130} ${y - 180}v-66h22v96z`, 'stone') + p(`M${x + 126} ${y - 250}h30v9h-30z`, 'ink') + p(`M${x - 4} ${y - 106}L${x + 64} ${y - 206}Q${x + 92} ${y - 214} ${x + 122} ${y - 206}L${x + 190} ${y - 106}z`, roof) + p(`M${x + 172} ${y - 74}L${x + 150} ${y - 132}H${x + 222}L${x + 252} ${y - 74}z`, roof, 'transform="translate(0 0)"') + `<clipPath id="rf"><path d="M${x + 6} ${y - 112}L${x + 68} ${y - 200}H${x + 118}L${x + 180} ${y - 112}z"/></clipPath><g clip-path="url(#rf)">${cut(sh, 'paper', 2.4, 'opacity=".75"')}</g>` + cut(`M${x + 190} ${y - 84}h16m8 0h16M${x + 182} ${y - 98}h14m9 0h16M${x + 172} ${y - 112}h16m9 0h12`, 'paper', 2.4, 'opacity=".75"') + `<circle cx="${x + 93}" cy="${y - 142}" r="17" fill="var(--wall)"/>` + cut(`M${x + 93} ${y - 158}v32M${x + 77} ${y - 142}h32`, 'wood', 3))
    const win = (a, b, w, h) => p(`M${a} ${b}h${w}v${h}h-${w}z`, 'dark')
    put('house', 'walls', x + 30, y - 100, 200, 100, win(x + 40, y - 54, 30, 30) + win(x + 114, y - 54, 30, 30) + win(x + 182, y - 56, 32, 28) + p(`M${x + 76} ${y - 6}v-42a17 17 0 0 1 34 0v42z`, 'dark'), 'data-d="260"')
    const lit = (a, b, w, h) => p(`M${a} ${b}h${w}v${h}h-${w}z`, 'lamp') + cut(`M${a + w / 2} ${b}v${h}M${a} ${b + h / 2}h${w}`, 'wood', 3)
    put('windows', 'lit', x + 30, y - 160, 200, 140, `<circle cx="${x + 93}" cy="${y - 142}" r="14" fill="var(--lamp)"/>` + cut(`M${x + 93} ${y - 156}v28M${x + 79} ${y - 142}h28`, 'wood', 3) + lit(x + 40, y - 54, 30, 30) + lit(x + 114, y - 54, 30, 30) + lit(x + 182, y - 56, 32, 28))
    put('door', 'glow', x + 40, y - 70, 110, 130, p(`M${x + 79} ${y - 6}v-41a14 14 0 0 1 28 0v41z`, 'lamp') + p(`M${x + 79} ${y - 6}h28l34 60h-92z`, 'lamp', 'opacity=".55"'))
    put('house', 'leaf-door', x + 76, y - 66, 34, 62, p(`M${x + 77} ${y - 6}v-42a16 16 0 0 1 32 0v42z`, 'teal') + cut(`M${x + 88} ${y - 58}v50M${x + 98} ${y - 58}v50`, 'ink', 1.8) + `<circle cx="${x + 104}" cy="${y - 32}" r="2.6" fill="var(--gold)"/>`, 'data-d="420"')
    let sm = ''; for (const [a, b, q] of [[0, 0, 9], [10, -18, 12], [2, -40, 15], [16, -64, 12]]) sm += `<circle cx="${x + 141 + a}" cy="${y - 262 + b}" r="${q}"/>`
    put('windows', 'mist drift', x + 118, y - 346, 60, 100, `<g fill="var(--paper)">${sm}</g>` + cut(`M${x + 137} ${y - 262}q5-6 9 0m2-20q6-7 11 0m-20-22q7-8 13 0`, 'pale3', 2.4)) }
  // the footbridge
  { const x = 838, y = 676, whole = did.footbridge; let d = '', c = ''; for (let i = 0; i < 12; i++) { if (!whole && i > 3 && i < 8) continue; const u = i / 11, Y = y - Math.sin(u * 3.14) * 24 + u * 16; d += `M${r(x + i * 17)} ${r(Y)}h14v9h-14z` } for (const i of whole ? [0, 4, 8, 11] : [0, 3, 8, 11]) { const u = i / 11, Y = y - Math.sin(u * 3.14) * 24 + u * 16; c += `M${r(x + i * 17 + 7)} ${r(Y + 4)}v-32` } put('homes', 'up', x - 6, y - 64, 220, 100, p(d, 'wood') + cut(c, 'wood', 6) + (whole ? cut(`M${x + 6} ${y - 26}Q${x + 100} ${y - 66} ${x + 196} ${y - 12}`, 'wood', 5) : cut(`M${x + 6} ${y - 26}q30-14 52-18M${x + 144} ${y - 30}q30 6 52 18`, 'wood', 5)), 'data-d="500"') }
  // the village on the far bank
  { const cot = (x, y, w, ink, dl) => { const h = w * .55; put('homes', 'walls', x - 8, y - h * 2.1, w + 16, h * 2.2, p(`M${x} ${y}v-${r(h)}h${w}v${r(h)}z`, 'wall') + p(`M${x - 7} ${r(y - h)}l${r(w * .24)}-${r(h * .9)}h${r(w * .62)}l${r(w * .24)} ${r(h * .9)}z`, ink) + cut(`M${r(x + w * .2)} ${r(y - h * 1.25)}h9m7 0h12M${r(x + w * .3)} ${r(y - h * 1.55)}h12m6 0h9`, 'paper', 2, 'opacity=".7"') + p(`M${r(x + w * .16)} ${r(y - h * .7)}h${r(w * .22)}v${r(h * .36)}h-${r(w * .22)}zM${r(x + w * .6)} ${y}v-${r(h * .62)}h${r(w * .22)}v${r(h * .62)}z`, 'dark'), `data-d="${dl}"`); put('windows', 'lit', x - 8, y - h * 2.1, w + 16, h * 2.2, p(`M${r(x + w * .18)} ${r(y - h * .66)}h${r(w * .18)}v${r(h * .28)}h-${r(w * .18)}z`, 'lamp'), `data-d="${dl + 200}"`) }
    cot(1262, 660, 70, 'accent', 160); cot(1420, 652, 72, 'leaf', 480); cot(1170, 682, 74, 'teal', 0); cot(1348, 688, 68, 'gold', 320) }
  // the mill: its sails hang torn and still until they are mended, then they go round
  { const x = 1506, y = 540; put('homes', 'walls', x - 34, y - 120, 68, 124, p(`M${x - 28} ${y}l9-92h38l9 92z`, 'wall') + p(`M${x - 23} ${y - 88}q23-42 46 0z`, 'accent') + cut(`M${x - 14} ${y - 70}h10m6 14h10m-28 18h12m6 16h14`, 'pale4', 2.4) + p(`M${x - 7} ${y}v-24h14v24z`, 'dark'), 'data-d="560"')
    let a = ''; for (let i = 0; i < 4; i++) a += `<g transform="rotate(${i * 90 + 24} ${x} ${y - 92})">${p(`M${x + 3} ${y - 100}v-${did.mill || i % 2 ? 58 : 30}h15v${did.mill || i % 2 ? 54 : 22}z`, 'paper')}${cut(`M${x} ${y - 92}v-70M${x + 3} ${y - 112}h14m-14-14h14m-14-14h${did.mill || i % 2 ? 14 : 2}`, 'wood', 3)}</g>`
    put('homes', 'pop sails' + (did.mill ? ' turn' : ''), x - 76, y - 168, 152, 152, a, 'data-d="760"') }
  // lamps along the way, dark until the lanes are lit again
  for (const [i, [x, y]] of [[398, 672], [700, 706], [804, 716], [1130, 712], [1310, 704]].entries()) { put('lamps', 'trunk', x - 16, y - 84, 34, 88, cut(`M${x} ${y}v-70q0-10 12-10`, 'ink', 5) + p(`M${x + 5} ${y - 78}h14l3 20h-20z`, 'ink'), `data-d="${i * 130}"`); if (did.lamps || i < 1) put('lamps', 'lit', x - 24, y - 104, 72, 72, `<circle cx="${x + 12}" cy="${y - 68}" r="30" fill="var(--lamp)" opacity=".28"/>` + p(`M${x + 7} ${y - 75}h10l2 14h-14z`, 'lamp'), `data-d="${i * 130 + 500}"`) }
  // the balloon, and birds
  { const x = 1420, y = 190; put('sky things', 'fly drift', x - 44, y - 54, 88, 128, p(`M${x} ${y - 50}c30 0 42 24 38 46c-3 18-18 30-26 42h-24c-8-12-23-24-26-42c-4-22 8-46 38-46z`, 'accent') + p(`M${x - 12} ${y - 48}c-9 26-7 60 2 86h20c9-26 11-60 2-86z`, 'paper') + cut(`M${x - 10} ${y + 38}l3 14M${x + 10} ${y + 38}l-3 14`, 'ink', 2) + p(`M${x - 10} ${y + 52}h20l-3 14h-14z`, 'wood'))
    if (!night) put('sky things', 'fly drift2', 330, 90, 130, 60, cut('M340 120q10-12 18 0q8-12 18 0M390 136q8-10 14 0q7-10 14 0M420 108q7-9 13 0q6-9 13 0', 'ink', 4)) }
  // ---------------------------------------------------------------- the animals: who you are, by the path, and three neighbours who come and wave
  put('hero', 'hero', 520, 560, 144, 170, animal(s.look, 592, 722, 1.16), '')
  const folk = [[{ species: 'badger', base: '#4d5a5c', belly: '#eef1e6', accent: '#eef1e6' }, 1070, 726, .92], [{ species: 'mouse', base: '#c9a27c', belly: '#f6e9d6', accent: '#f6b4bf' }, 1262, 730, .8], [{ species: 'fox', base: '#c9622f', belly: '#f7ead6', accent: '#f7ead6' }, 1506, 722, .94]]
  folk.forEach(([l, x, y, z], i) => put('folk', 'walk', x - 62 * z, y - 134 * z, 124 * z, 140 * z, animal(l, x, y, z, i), `data-d="${i * 380}"`))
  return pieces.join('')
}

/** A small animal seen from the front, in its own colours. Its ears and tail say what it is. */
const animal = (l, x, y, z, wave = 0) => {
  const b = l.base ?? '#c9622f', w = l.belly ?? '#f7ead6', a = l.accent ?? w, k = l.species, T = `transform="translate(${x} ${y}) scale(${z})"`
  const f = (d, c, m = '') => `<path d="${d}" fill="${c}" ${m}/>`, o = (cx, cy, rx, ry, c, m = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" ${m}/>`, two = (fn) => fn + `<g transform="scale(-1 1)">${fn}</g>`
  const tall = /bunny/.test(k), point = /fox|redpanda|cat|squirrel|owl|deer/.test(k), none = /frog|puffin|sloth/.test(k)
  const ears = tall ? two(o(-13, -128, 7, 24, b) + o(-13, -126, 3.4, 17, a)) : point ? two(f('M-34 -88L-31 -122L-8 -106z', b) + f('M-29 -94L-27.500 -112L-15 -103z', a)) : none ? (k === 'frog' ? two(o(-17, -106, 11, 11, b)) : '') : two(o(-26, -106, 11, 11, b) + o(-26, -106, 6, 6, a))
  const tail = /fox|redpanda|squirrel|cat/.test(k) ? f(k === 'cat' ? 'M20 -10C60 -6 58 -44 48 -58C44 -44 46 -24 18 -22z' : 'M16 -8C60 4 70 -40 52 -74C46 -56 34 -52 26 -34z', b) + (k === 'redpanda' ? `<path d="M35 -44l24 4m-32 12l32 6m-26 14l20 6" stroke="${w}" stroke-width="5"/>` : k === 'cat' ? '' : f('M52 -74C46 -56 40 -54 36 -48C48 -48 56 -52 58 -56z', a)) : ''
  const face = /badger/.test(k) ? f('M-8 -112h16l5 40h-26z', w) + two(f('M-30 -96q6-14 18-14l-2 38q-14-4-16-24z', w)) + two(f('M-24 -96q8-8 10 0l-2 20q-10-6-8-20z', b)) : two(o(-19, -76, 14, 11, a)) + o(0, -74, 14, 11, w)
  const nose = /puffin|owl/.test(k) ? f('M-6 -84h12l-6 13z', '#f4b83a') : k === 'frog' ? `<path d="M-14 -76q14 10 28 0" stroke="#14302f" stroke-width="2.500" fill="none"/>` : o(0, -80, 5, 3.6, '#14302f') + `<path d="M0 -77v4m-6 0q3 5 6 0q3 5 6 0" stroke="#14302f" stroke-width="2" fill="none" stroke-linecap="round"/>`
  const eyeY = k === 'frog' ? -106 : -90
  return `<g ${T}>${tail}${two(f('M-24 0q-2-10 8-10q8 0 8 10z', b))}${f('M-26 -6C-32 -40 -22 -62 0 -62C22 -62 32 -40 26 -6Q0 4 -26 -6z', b)}${o(0, -26, 16, 21, w)}${f('M-24 -50q-14 16-10 30l9 1q2-14 9-22z', b)}<g class="arm" style="animation-delay:${wave * .4}s">${f('M22 -50q18-8 20-30l-10-2q-4 14-18 18z', b)}</g>${ears}${o(0, -86, 36, 28, b)}${face}${nose}${two(o(-15, eyeY, 4.6, 5.4, '#14302f') + o(-13.500, eyeY - 2, 1.500, 1.500, '#fff'))}${f('M-25 -62Q0 -50 25 -62L27 -53Q0 -40 -27 -53z', '#f4b83a')}${f('M8 -50l12-2 5 20-12 3z', '#f4b83a')}${`<path d="M12 -34l10-3M-20 -56q8 5 16 6" stroke="#b42156" stroke-width="2.500"/>`}</g>`
}
export { draw, animal }
