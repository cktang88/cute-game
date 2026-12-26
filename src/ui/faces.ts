/** Everybody's portrait, drawn by hand in the title mascot's style: a few flat cut shapes on a 200 x 200 block, and six ways of holding a face.
 *  A character is ears, a head, markings and clothes; brows, lids, mouth, ears and tilt come from the mood, so all of them can act. */
export type Mood = 'neutral' | 'happy' | 'surprised' | 'sad' | 'sleepy' | 'smug'
type Shown = Mood | 'own'
const P = '#e8f0e2', K = '#14302f', RASP = '#c0265a', GOLD = '#f4b83a', PINK = '#f6b4bf', SKY = '#a3d2da', LILAC = '#c3b3e4', PLUM = '#7a5aa8', MOSS = '#a5c67a', SPRUCE = '#1b4a45', TEAL = '#2b7f95', NAVY = '#202e5a', RUST = '#e2642c', BROWN = '#9a5a34', CREAM = '#f3dcae', TAN = '#d9a05c', GREY = '#8a9a94'
const n1 = (v: number) => +v.toFixed(1)
const fill = (d: string, c: string, x = '') => `<path d="${d}" fill="${c}" ${x}/>`
const line = (d: string, c: string, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
const dot = (x: number, y: number, rx: number, c: string, ry = rx, x2 = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${c}" ${x2}/>`
/** Draws something and its reflection. */
/** Glasses worn on a cord against the chest, as the figures have them (critters/wear.ts): a monocle always, half-moons on whoever has a beak. */
const hung = (kind: 'half' | 'monocle') => kind === 'half' ? line('M66 150Q70 166 80 174M118 174Q128 164 134 150', GOLD, 2) + ([80, 104] as const).map(x => line(`M${x - 10} 176Q${x - 9} 189 ${x} 189Q${x + 9} 189 ${x + 10} 176z`, GOLD, 3)).join('') + line('M90 177Q92 173 94 177', GOLD, 3) : line('M64 150Q66 166 76 172', GOLD, 2) + `<circle cx="82" cy="182" r="11.500" fill="#e8f0e2" fill-opacity=".18" stroke="${GOLD}" stroke-width="3.4"/>`
const both = (s: string) => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`
interface Act { tilt: number; dx: number; dy: number; ear: number; lid: number; slope: number; size: number; look: [number, number]; brow: [number, number]; turn: [number, number]; shoulders: number }
/** brow: how far each is raised. turn: how far its inner end lifts. lid: how much of the eye it covers; slope: which way it leans. ear: degrees outward. */
const ACT: Record<Mood, Act> = {
  neutral: { tilt: 0, dx: 0, dy: 0, ear: 0, lid: 0.14, slope: 0, size: 1, look: [0.12, 0], brow: [0, 0], turn: [0, 0], shoulders: 0 },
  happy: { tilt: 7, dx: 2, dy: -3, ear: -4, lid: 1, slope: 0, size: 1, look: [0, 0], brow: [5, 5], turn: [0, 0], shoulders: -3 },
  surprised: { tilt: -2, dx: 0, dy: -8, ear: -12, lid: 0, slope: 0, size: 1.24, look: [0, 0], brow: [14, 14], turn: [3, 3], shoulders: -8 },
  sad: { tilt: -7, dx: 2, dy: 8, ear: 24, lid: 0.34, slope: 0.34, size: 1, look: [-0.12, 0.34], brow: [1, 1], turn: [10, 10], shoulders: 3 },
  sleepy: { tilt: 11, dx: -3, dy: 9, ear: 14, lid: 0.7, slope: 0.06, size: 0.98, look: [0, 0.3], brow: [5, 3], turn: [2, 2], shoulders: 2 },
  smug: { tilt: -7, dx: 3, dy: -2, ear: 4, lid: 0.46, slope: -0.1, size: 1, look: [0.5, 0], brow: [-4, 11], turn: [-6, 2], shoulders: -2 },
}
interface Face {
  /** eyes: half the distance between them, height, radius */ eyes: [number, number, number]; iris?: string; lid: string; /** the fur behind the eye is dark */ dark?: boolean
  brow: string; browY?: number; mouth: [number, number]; mouthInk?: string; blush?: string; beak?: boolean; /** a puffin's, deep and banded */ bill?: boolean; teeth?: boolean; /** a resting droop of the lids: how unimpressed they are by nature */ rest?: number; /** the furthest a brow can rise before it meets a hat */ raise?: number; slit?: boolean; lashes?: boolean; /** drawn over the eyes */ specs?: string; browW?: number; /** held up in front */ prop?: string; lift?: number; /** size in the frame */ scale?: number
  /** an expression nobody else has: how it is held, which mood lends the mouth, and what is drawn instead of the usual things. `slow` closes the eyes and opens them again */
  own?: { act: Partial<Act>; as?: Mood; mouth?: Mood; prop?: string; front?: string; slow?: boolean }
  back?: (a: Act) => string; body: string; ear?: string; earAt?: [number, number]; head: string; over?: string; nose?: string; top?: string; front?: string
}
function eye(f: Face, a: Act, m: Mood, s: 1 | -1) {
  if (f.dark && m === 'neutral') a = { ...a, lid: 0 }
  const x = 100 + s * f.eyes[0], y = f.eyes[1], r = f.eyes[2] * a.size, ink = f.dark ? P : K
  if (m === 'happy') return line(`M${n1(x - r)} ${n1(y + r * 0.35)}Q${x} ${n1(y - r * 1.15)} ${n1(x + r)} ${n1(y + r * 0.35)}`, ink, r * 0.5)
  if (m === 'sleepy') return line(`M${n1(x - r)} ${n1(y + r * 0.1)}Q${x} ${n1(y + r * 1.25)} ${n1(x + r)} ${n1(y + r * 0.1)}`, ink, r * 0.46) + line(`M${n1(x + s * r * 0.98)} ${n1(y + r * 0.2)}l${s * 3.4} 2.4M${n1(x + s * r * 0.6)} ${n1(y + r * 0.66)}l${s * 2.6} 3.6`, ink, r * 0.24)
  if (m !== 'surprised' && f.rest) a = { ...a, lid: Math.min(0.62, a.lid + f.rest) }
  const id = `${s > 0 ? 'r' : 'l'}`, wide = m === 'surprised', pale = f.dark || wide || a.look[0] > 0.3, px = x + a.look[0] * r * 0.5, py = y + a.look[1] * r * 0.5, top = y - r + 2 * r * a.lid, tl = -s * a.slope * r
  let e = `<clipPath id="e${id}"><circle cx="${x}" cy="${y}" r="${n1(f.dark ? r * 1.25 : r)}"/></clipPath><g clip-path="url(#e${id})">`, c = wide ? 0.46 : f.iris ? 0.62 : pale ? 0.74 : 1
  // on pale fur the eye is nearly all pupil, as on the mascot; dark fur, wide eyes and sidelong looks need the white
  e += dot(x, y, r + (f.dark ? r * 0.2 : 0), f.dark ? P : K) + dot(x, y, r, f.iris && !wide ? f.iris : pale ? P : K) + (f.iris && wide ? dot(x, y, r * 0.7, f.iris) : '') + dot(px, py, r * c * (f.slit ? 0.5 : 1), K, r * c * (f.slit ? 1.2 : 1)) + dot(px + r * 0.28, py - r * 0.3, r * (wide ? 0.17 : 0.27), P)
  if (a.lid > 0) e += fill(`M${n1(x - r * 2)} ${n1(y - r * 2)}H${n1(x + r * 2)}V${n1(top - tl * 2)}L${n1(x - r * 2)} ${n1(top + tl * 2)}z`, f.lid) + (f.dark ? '' : line(`M${n1(x - r * 2)} ${n1(top + tl * 2)}L${n1(x + r * 2)} ${n1(top - tl * 2)}`, K, r * 0.26))
  return e + '</g>' + (m === 'surprised' ? `<circle cx="${x}" cy="${y}" r="${n1(r)}" fill="none" stroke="${K}" stroke-width="2.4"/>` : '') + (f.lashes ? line(`M${n1(x + s * r * 0.9)} ${n1(y - r * 0.5)}l${s * 5} -4M${n1(x + s * r)} ${n1(y - r * 0.05)}l${s * 6} -1`, f.dark ? P : K, 2.4) : '')
}
function brow(f: Face, a: Act, i: 0 | 1) {
  const s = i ? 1 : -1, r = f.eyes[2], x = 100 + s * f.eyes[0], y = (f.browY ?? f.eyes[1] - r * 1.75) - Math.min(a.brow[i], f.raise ?? 99), t = a.turn[i]
  return line(`M${n1(x - s * r * 0.95)} ${n1(y - t * 0.8)}Q${n1(x)} ${n1(y - 3.5)} ${n1(x + s * r * 0.95)} ${n1(y + t * 0.55 + 1)}`, f.brow, f.browW ?? 5.4)
}
function mouth(f: Face, m: Mood) {
  if (f.bill) { // slate at the root, a yellow seam, then red; the lower half drops when it opens
    const o = m === 'happy' ? 9 : m === 'surprised' ? 15 : m === 'sleepy' ? 5 : 0, d = m === 'sad' ? 3 : 0, t = m === 'smug' ? 4 : 0, ring = `stroke="${K}" stroke-width="2.2" stroke-linejoin="round"`
    return (o ? fill(`M84 111Q100 118 116 111L108 ${128 + o}Q100 ${136 + o} 92 ${128 + o}z`, K) + fill(`M90 ${119 + o * 0.7}Q100 ${114 + o * 0.7} 110 ${119 + o * 0.7}L106 ${129 + o}Q100 ${134 + o} 94 ${129 + o}z`, RUST, ring) : fill(`M85 ${111 + d}Q100 ${118 + d} 115 ${111 + d}L${107 + t} ${127 + d}Q${100 + t} ${133 + d} ${93 + t} ${127 + d}z`, RUST, ring))
      + fill(`M100 ${78 + d}Q113 ${80 + d} 119 ${97 + d}Q121 ${110 + d} 112 ${117 + d}Q${106 + t} ${124 + d} ${100 + t} ${124 + d}Q${94 + t} ${124 + d} 88 ${117 + d}Q79 ${110 + d} 81 ${97 + d}Q87 ${80 + d} 100 ${78 + d}z`, RUST, ring) + fill(`M100 ${79 + d}Q112 ${81 + d} 117.500 ${95 + d}Q100 ${89 + d} 82.500 ${95 + d}Q88 ${81 + d} 100 ${79 + d}z`, '#6f86a0') + line(`M82 ${97 + d}Q100 ${91 + d} 118 ${97 + d}`, GOLD, 4) + line(`M86 ${106 + d}Q100 ${101 + d} 114 ${106 + d}M91 ${113.5 + d}Q100 ${110 + d} 109 ${113.5 + d}`, '#a63a1c', 2.2) + both(dot(80, 108 + d, 4.2, GOLD, 5.2))
  }
  if (f.beak) { // a beak has two halves and no lips
    const y = f.mouth[0], w = f.mouth[1], open = m === 'happy' ? 13 : m === 'surprised' ? 17 : m === 'sleepy' ? 8 : 0, d = m === 'sad' ? 4 : 0
    return (open ? fill(`M${100 - w * 0.8} ${y + 3}L100 ${y + 10 + open}L${100 + w * 0.8} ${y + 3}z`, K) + fill(`M${100 - w * 0.4} ${y + 7}L100 ${y + 6 + open}L${100 + w * 0.4} ${y + 7}z`, RASP) : '') + fill(`M${100 - w} ${y + d}Q100 ${y - 9 + d} ${100 + w} ${y + d}Q${100 + w * 0.5} ${y + 8 + d} ${m === 'smug' ? 104 : 100} ${y + (open ? 11 : 17) + d}Q${100 - w * 0.5} ${y + 8 + d} ${100 - w} ${y + d}z`, GOLD, `stroke="${K}" stroke-width="1.6"`)
  }
  const [y, w] = f.mouth, x = 100, k = f.mouthInk ?? K
  if (m === 'happy') return fill(`M${x - w * 1.25} ${y - 2}Q${x} ${y + 5} ${x + w * 1.25} ${y - 2}Q${x + w * 1.1} ${y + w * 1.35} ${x} ${y + w * 1.4}Q${x - w * 1.1} ${y + w * 1.35} ${x - w * 1.25} ${y - 2}z`, k) + (f.teeth ? fill(`M${x - 5} ${y + 1}h10v7h-10z`, P) + line(`M${x} ${y + 2}v6`, K, 1.4) : '') + fill(`M${n1(x - w * 0.72)} ${n1(y + w * 0.98)}Q${x} ${n1(y + w * 0.4)} ${n1(x + w * 0.72)} ${n1(y + w * 0.98)}Q${x} ${n1(y + w * 1.6)} ${n1(x - w * 0.72)} ${n1(y + w * 0.98)}z`, RASP)
  if (m === 'surprised') return dot(x, y + w * 0.55, w * 0.46, k, w * 0.62)
  if (m === 'sad') return line(`M${n1(x - w * 0.85)} ${y + 7}Q${x} ${y - 5} ${n1(x + w * 0.85)} ${y + 7}`, k, 3) + line(`M${x - 3} ${y + 9}h6`, k, 2)
  if (m === 'sleepy') return dot(x + 2, y + w * 0.5, w * 0.62, k, w * 0.42) + dot(x + 2, y + w * 0.68, w * 0.34, RASP, w * 0.2)
  if (m === 'smug') return line(`M${n1(x - w * 0.7)} ${y + 3}Q${n1(x + w * 0.5)} ${y + 8} ${n1(x + w * 1.05)} ${y - 1}M${n1(x + w * 0.88)} ${y - 4}q4 1.500 5 5`, k, 3)
  if (f.teeth && m === 'neutral') return fill(`M${x - 5} ${y + 1}h10v8h-10z`, P, `stroke="${K}" stroke-width="1.6"`) + line(`M${x} ${y + 2}v6`, K, 1.4) + line(`M${x - w} ${y}Q${x - w / 2} ${y + 6} ${x} ${y}Q${x + w / 2} ${y + 6} ${x + w} ${y}`, k, 3)
  return line(`M${x - w} ${y}Q${x - w / 2} ${y + 6} ${x} ${y}Q${x + w / 2} ${y + 6} ${x + w} ${y}`, k, 3)
}
/** A cat's slow blink: the lids come down, rest, and go up again. A still picture catches them at rest. */
const blink = (f: Face, still: boolean) => [-1, 1].map(s => { const x = 100 + s * f.eyes[0], [, y, r] = f.eyes, k = still ? '' : `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.22;.23;.62;.63;1" dur="4.6s" repeatCount="indefinite"/>`
  return `<g opacity="1">${k}` + dot(x, y, r * 1.34, f.lid) + line(`M${n1(x - r)} ${y}Q${x} ${n1(y + r * 0.95)} ${n1(x + r)} ${y}`, f.dark ? P : K, r * 0.34) + '</g>' }).join('')
const scarf = (c: string, end = '', y = 0) => fill(`M58 ${139 + y}Q100 ${164 + y} 142 ${139 + y}Q150 ${150 + y} 145 ${159 + y}Q100 ${183 + y} 55 ${159 + y}Q50 ${150 + y} 58 ${139 + y}z`, c) + (end || fill(`M118 ${166 + y}L114 236H136L137 ${160 + y}z`, c))
/** Things to hold, and the hand that holds them. */
const paw = (x: number, y: number, c: string, toe: string) => dot(x, y, 12, c, 10, `stroke="${P}" stroke-width="2"`) + line(`M${x - 4} ${y - 7}v6M${x + 4} ${y - 7}v6`, toe, 2.2)
const arm = (d: string, c: string, w = 19) => line(d, P, w + 4) + line(d, c, w)
const petal = (x: number, y: number, r: number, c: string) => [0, 1, 2, 3, 4].map(k => dot(x + Math.cos(k * 1.257 - 1.57) * r * 0.55, y + Math.sin(k * 1.257 - 1.57) * r * 0.55, r * 0.46, c)).join('') + dot(x, y, r * 0.3, GOLD)
const daisyMark = (x: number, y: number) => [0, 1, 2, 3, 4].map(k => dot(x + Math.cos(k * 1.257 - 1.57) * 4.6, y + Math.sin(k * 1.257 - 1.57) * 4.6, 2.5, '#9a5a34')).join('')
const sprig = (x: number, y: number) => [0, 1, 2, 3, 4].map(k => dot(x - 4, y - k * 7 + 6, 3.8, PLUM, 4.6) + dot(x + 4, y - k * 7 + 3, 3.8, LILAC, 4.6)).join('') + dot(x, y - 32, 3.4, PLUM, 5)
const spikes = (x: number, y: number, r0: number, r1: number, n: number) => { let d = ''; for (let k = 0; k < n * 2; k++) { const a = k / n / 2 * 6.283, q = k % 2 ? r1 : r0; d += `${k ? 'L' : 'M'}${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q)}` } return d + 'z' }
const FACES: Record<string, Face> = {
  Tilly: {
    eyes: [27, 87, 11], lid: K, dark: true, brow: P, browY: 63, mouth: [121, 12], blush: PINK,
    body: fill('M40 236Q38 158 66 144H134Q162 158 160 236z', K) + line('M52 178q3 8 1 17M62 184q2 7 1 13M148 178q-3 8-1 17M138 186q-2 6-1 12', GREY, 2.6),
    ear: fill('M50 66Q38 44 54 37Q72 34 78 52z', K) + fill('M55 56Q50 46 57 43Q66 42 69 51z', PINK), earAt: [64, 58],
    head: fill('M100 34C134 33 153 56 156 86C158 106 146 117 132 124Q118 139 100 139T68 124C54 117 42 106 44 86C47 56 66 33 100 34z', P),
    over: both(fill('M89 35C70 38 57 54 54 78C53 98 60 113 74 119C86 112 91 98 91 80C92 62 95 48 89 35z', K)) + both(line('M46 96l6 2M47 104l7 1M51 111l6-1', GREY, 2.4)) + line('M97 48v9M103 45v10M100 62v7', GREY, 2.2),
    nose: fill('M88 105Q100 99 112 105Q111 115 100 118Q89 115 88 105z', K) + line('M94 106q4-2 7-1', P, 2), front: scarf(GOLD) + line('M70 153l3 9M86 160l1 9M104 162l-1 9M121 158l-3 9M119 188h15M118 195h16', BROWN, 2.4),
  },
  Nettle: {
    raise: 4,    scale: 1.02,    eyes: [28, 90, 12], lid: RUST, brow: BROWN, browY: 69, mouth: [116, 11], teeth: true, blush: PINK,
    back: a => `<g transform="translate(-6 0)">` + fill('M132 236C196 206 206 150 186 118C182 92 158 82 150 100C146 112 158 116 158 128C160 150 138 160 126 176z', BROWN) + line('M172 112c10 16 10 40-6 58M182 134c4 16-2 34-16 46', RUST, 4) + '</g>',
    body: fill('M46 236Q44 160 68 146H132Q156 160 154 236z', RUST) + fill('M76 236Q74 164 100 160Q126 164 124 236z', CREAM),
    ear: fill('M50 40Q50 18 42 2Q54 8 57 14Q58 6 62 0Q70 16 70 36z', BROWN) + fill('M56 66Q46 40 58 22Q76 32 80 56z', RUST) + fill('M62 58Q56 42 61 33Q70 40 73 54z', CREAM), earAt: [70, 60],
    head: fill('M100 42C132 41 150 62 153 86C164 98 162 118 146 127Q126 139 100 139T54 127C38 118 36 98 47 86C50 62 68 41 100 42z', RUST),
    over: both(dot(66, 113, 24, CREAM, 19)) + dot(100, 118, 26, CREAM, 18) + both(line('M46 100l-13-3M47 108l-13 3', K, 2)),
    nose: fill('M93 103Q100 99 107 103Q106 110 100 112Q94 110 93 103z', K),
    top: fill('M62 60Q66 38 100 35T138 60Q100 48 62 60z', BROWN) + line('M74 52l5-9M86 48l4-10M100 46v-9M114 48l-4-10M126 52l-5-9', TAN, 2.2) + fill('M97 37Q95 26 104 18L110 22Q103 28 104 37z', K),
    front: scarf(GOLD, fill('M66 162L58 236H80L84 168z', GOLD)) + line('M72 154l3 9M92 161v9M112 161l-2 9M130 153l-4 8M62 190h17M61 197h18', RUST, 2.4),
  },
  Barnaby: {
    own: { act: { tilt: -5, dx: 0, dy: -9, lid: 1, brow: [3, 3], turn: [-3, -3] }, as: 'sleepy', mouth: 'smug',
      front: scarf(P, ' ', 12) + `<g><animateTransform attributeName="transform" type="scale" additive="sum" values="1;1.06;1" dur="2.8s" repeatCount="indefinite"/>` + dot(100, 146, 55, CREAM, 38) + line('M58 146Q60 132 70 126', P, 5) + line('M64 166Q100 190 136 166M80 177Q100 185 120 177', TAN, 2.4) + '</g>' },
    raise: 3,    eyes: [35, 58, 14], iris: GOLD, lid: '#3f7f4c', brow: SPRUCE, browY: 40, browW: 4.6, mouth: [106, 21], blush: PINK,
    body: fill('M42 236Q36 164 62 146H138Q164 164 158 236z', '#3f7f4c') + fill('M72 236Q68 166 100 160Q132 166 128 236z', CREAM),
    head: both(dot(65, 58, 23, MOSS)) + fill('M72 44H128V80H72z', MOSS) + fill('M100 60C140 56 166 80 166 106C164 132 134 142 100 142S36 132 34 106C34 80 60 56 100 60z', MOSS),
    over: fill('M36 112Q100 134 164 112C158 134 132 142 100 142S42 134 36 112z', CREAM) + both(dot(48, 86, 5, '#3f7f4c', 3.6) + dot(57, 79, 2.6, '#3f7f4c') + dot(43, 96, 2.4, '#3f7f4c')),
    nose: both(dot(95, 89, 1.8, K, 2.6)),
    top: fill('M76 45C74 24 96 12 116 17C132 20 134 34 126 41Q102 36 80 48z', RASP) + line('M81 46Q102 38 125 40', K, 4) + line('M102 16q-1-6 4-9', RASP, 4.4) + line('M88 28q10-7 22-5', PINK, 2.4),
    front: scarf(P, '', 1) + line('M68 154l4 9M80 160l3 9M94 163v9M108 163l-1 9M122 159l-3 9M134 152l-4 9M116 184h19M116 191h20M115 198h21', GREY, 2.4),
  },
  /** The lighthouse. Upright, tidy, and a beak much more colourful than anything it has ever said about itself. */
  Pell: {
    raise: 4,    eyes: [27, 84, 9.5], lid: P, brow: '#33363f', browY: 70, browW: 4.8, mouth: [108, 10], bill: true, rest: -0.14,
    body: fill('M36 236Q34 162 64 144H136Q166 162 164 236z', GOLD) + line('M100 168V236M60 178Q56 204 58 236M140 178Q144 204 142 236', '#c98a22', 3) + fill('M91 186h18v6h-18zM91 206h18v6h-18z', K) + dot(91, 189, 3.4, K) + dot(109, 189, 3.4, K) + dot(91, 209, 3.4, K) + dot(109, 209, 3.4, K),
    head: fill('M100 38C136 38 156 62 156 92C158 124 132 142 100 142S42 124 44 92C44 62 64 38 100 38z', '#33363f'), over: both(fill('M96 128C76 134 54 122 52 98C50 78 62 66 77 67C91 68 95 82 94 100z', P) + line('M57 92Q50 95 46 102', '#33363f', 3) + line('M72 71l5-6 5 6z', '#33363f', 3)),
    top: fill('M48 64C46 30 72 16 100 16S154 30 152 64Q100 46 48 64z', '#3f6488') + line('M70 27L64 51M86 20L82 45M100 18V44M114 20L118 45M130 27L136 51', '#6f96b8', 3) + fill('M44 67Q100 43 156 67L155 53Q100 30 45 53z', CREAM) + line('M60 52l1 8M75 47l1 9M91 44v9M109 44v9M125 47l-1 9M140 52l-1 8', TAN, 2.2) + dot(100, 13, 8.500, CREAM),
    front: both(fill('M98 152Q78 142 64 146Q60 160 72 172Q88 172 98 160z', GOLD, `stroke="#c98a22" stroke-width="2.6"`)), prop: '<g transform="translate(-2 -24)">' + fill('M128 184H158L155 208Q153 214 143 214T131 208z', P, `stroke="${K}" stroke-width="2.2"`) + line('M158 189q11 0 9 9t-12 8', K, 6.500) + line('M158 189q11 0 9 9t-12 8', P, 2.6) + line('M130 193H156', TEAL, 3.4) + line('M137 178q-4-5 0-9t0-9M148 178q-4-5 0-9t0-9', P, 2.8) + fill('M112 206Q116 190 132 192Q138 200 130 208Q120 214 112 206z', '#33363f', `stroke="${P}" stroke-width="1.6"`) + '</g>',
  },
  /** The Elderwood's maker of maps: pale gold, in no hurry, and very pleased to have been found. */
  Hobday: {
    lift: -16,    eyes: [27, 92, 8.5], lid: '#6b4a34', dark: true, rest: 0.18, brow: '#a97c45', browY: 66, browW: 5, mouth: [121, 13],
    body: fill('M38 236Q36 164 64 146H136Q164 164 162 236z', '#e3c48c') + fill('M66 236Q64 170 100 162Q136 170 134 236z', CREAM) + line('M50 176l-3 12M56 190l-3 12M150 176l3 12M144 190l3 12', '#c79f62', 3),
    head: fill('M100 40C138 40 160 64 160 94C160 124 134 142 100 142S40 124 40 94C40 64 62 40 100 40z', '#e3c48c') + fill('M68 46Q74 30 84 40Q90 24 102 38Q114 26 118 41Q130 34 131 47Q100 34 68 46z', '#e3c48c'),
    over: fill('M100 58C130 54 146 74 146 96C146 122 124 134 100 134S54 122 54 96C54 74 70 54 100 58z', '#fbeed0') + both(fill('M88 82C76 74 58 80 54 94C52 104 51 114 54 122C64 122 78 114 86 104C91 98 92 87 88 82z', '#6b4a34')) + line('M80 41l4 9M99 36v10M118 41l-4 9', '#c79f62', 3),
    nose: fill('M87 104Q100 96 113 104Q112 115 100 117Q88 115 87 104z', K) + line('M94 104q4-2 8-1', P, 2),
    specs: both(`<circle cx="73" cy="92" r="17" fill="${SKY}" fill-opacity=".22" stroke="${K}" stroke-width="5"/>` + line('M56 90L44 86', K, 4)) + line('M90 90Q100 84 110 90', K, 5),
    front: line('M70 150Q82 168 100 172Q118 168 130 150', RUST, 4) + `<circle cx="100" cy="185" r="15" fill="${GOLD}" stroke="${K}" stroke-width="2.6"/>` + dot(100, 185, 10, P) + fill('M100 176L103.500 185H96.500z', RASP) + fill('M100 194L103.500 185H96.500z', NAVY),
  },
  Osric: {
    eyes: [25, 88, 13.5], iris: GOLD, lid: BROWN, brow: '#5c3320', browY: 66, browW: 7, mouth: [104, 9], beak: true, rest: 0.1,
    body: fill('M38 236Q34 160 64 142H136Q166 160 162 236z', BROWN) + fill('M66 236Q64 164 100 158Q136 164 134 236z', CREAM) + line('M82 184q4 5 8 0M96 184q4 5 8 0M110 184q4 5 8 0M46 176q5 6 10 0M144 176q5 6 10 0', '#5c3320', 2.8),
    head: fill('M44 28Q62 44 78 46Q100 40 122 46Q138 44 156 28Q158 52 156 74C164 118 138 140 100 140S36 118 44 74Q42 52 44 28z', BROWN), over: fill('M46 32Q60 46 74 50L56 62z', '#5c3320') + fill('M154 32Q140 46 126 50L144 62z', '#5c3320') + both(dot(75, 90, 27, CREAM, 29)) + fill('M100 60L91 84Q100 96 109 84z', BROWN) + both(line('M58 112l-5 4M66 119l-4 5M76 123l-2 5', TAN, 2.6)) + line('M92 50l3 5M100 49v6M108 50l-3 5', TAN, 2.6),
    front: scarf(NAVY) + line('M66 146l3 17M80 153l2 17M94 156v18M108 156l-1 18M122 153l-3 17M135 146l-4 17M116 182h21M116 194h22', P, 5) + hung('half'), prop: line('M34 210V128Q34 118 44 118', K, 4) + fill('M34 130L44 121L54 130z', K) + fill('M36 131H52L50 152H38z', GOLD, `stroke="${K}" stroke-width="2.4"`) + fill('M44 135c1 4 4 5 4 9a4 4 0 0 1-8 0c0-4 3-5 4-9z', P) + fill('M26 178Q22 192 34 194Q46 192 43 178Q34 172 26 178z', BROWN),
  },
  Bettony: {
    lift: -12,    raise: 3,    eyes: [23, 94, 10], lid: CREAM, brow: BROWN, browY: 79, mouth: [121, 9], blush: PINK,
    back: () => fill(spikes(100, 96, 58, 77, 25), BROWN) + fill(spikes(100, 100, 50, 64, 19), '#5c3320'), body: fill('M46 236Q44 162 68 146H132Q156 162 154 236z', '#5c3320') + fill('M66 236Q62 170 100 162Q138 170 134 236z', P) + line('M82 176v30M100 172v30M118 176v30', SKY, 3),
    ear: dot(58, 78, 11, BROWN) + dot(59, 79, 6, PINK), earAt: [64, 84], head: fill('M100 60C126 60 143 74 144 98C144 122 124 138 100 138S56 122 56 98C57 74 74 60 100 60z', CREAM), over: line('M66 74l-3-6M78 68l-1-7M122 68l1-7M134 74l3-6', BROWN, 3),
    nose: dot(100, 110, 8, K, 6.500) + dot(98, 108, 2.2, P, 1.6), top: fill('M30 66Q100 40 170 66Q164 76 100 66Q36 76 30 66z', GOLD) + fill('M64 60Q66 24 100 22T136 60Q100 50 64 60z', GOLD) + fill('M64 59Q100 48 136 59L135 49Q100 38 65 49z', RASP) + line('M78 34l5 6M94 28l4 8M112 29l-2 8M124 38l-5 5M44 65l8-1M148 64l8 1', '#c98a22', 2.4) + fill('M130 48q12-12 16-2q8 2 0 8q-8 6-16-6z', RASP),
    front: line('M66 148Q100 172 134 148', RUST, 12) + fill('M92 160L78 180L98 172L112 184L108 160z', RUST) + line('M76 154l3 5M124 154l-3 5', P, 2.4), prop: fill('M126 172Q122 176 122 184V214H164V184Q164 176 160 172z', RASP, `stroke="${P}" stroke-width="2.4"`) + fill('M122 162H164V173H122z', SKY) + line('M130 162v10M139 162v10M148 162v10M157 162v10', P, 2.4) + fill('M130 184H156V200H130z', P) + dot(143, 192, 4.500, RASP) + paw(120, 192, CREAM, BROWN) + paw(166, 194, CREAM, BROWN),
  },
  Fennimore: {
    raise: 6,    scale: 1.06,    eyes: [25, 84, 10.5], iris: GOLD, slit: true, lid: '#c8502a', brow: K, browY: 66, browW: 4.6, mouth: [120, 10], rest: 0.2,
    back: () => fill('M52 236C2 230 6 178 26 154C30 140 42 132 46 146C44 168 60 176 74 200z', '#c8502a') + fill('M26 154C30 140 42 132 46 146L43 160L36 154L32 164z', P),
    body: fill('M46 236Q46 162 70 144H130Q154 162 154 236z', SPRUCE) + fill('M84 146L100 200L116 146z', P) + line('M72 150L92 206M128 150L108 206', K, 3),
    ear: fill('M50 74L42 20L86 50z', '#c8502a') + fill('M47 48L42 20L64 35z', K) + fill('M56 64L52 44L72 53z', PINK), earAt: [68, 62],
    head: fill('M100 42C130 42 146 56 160 90C142 98 128 116 112 136Q100 144 88 136C72 116 58 98 40 90C54 56 70 42 100 42z', '#c8502a'), over: both(fill('M40 90C58 88 74 94 90 104L100 118V141Q92 140 88 136C72 116 58 98 40 90z', P, `stroke="${P}" stroke-width="1.6" stroke-linejoin="round"`)) + line('M44 80l8 1M148 81l8-1', K, 2.2),
    nose: fill('M91 106Q100 101 109 106Q108 114 100 116Q92 114 91 106z', K), top: fill('M50 52Q100 28 150 52Q148 60 100 47Q52 60 50 52z', PLUM) + fill('M66 45Q68 12 88 14Q100 20 112 13Q132 14 134 45Q100 32 66 45z', PLUM) + fill('M66 45Q100 32 134 45L133 36Q100 24 67 36z', K) + fill('M126 38Q132 12 148 8Q148 26 134 42z', GOLD) + line('M132 34l10-18', K, 1.8),
    front: fill('M72 142L100 158L128 142L134 156L104 166L116 190L100 182L84 190L96 166L66 156z', PLUM) + line('M92 168l-3 12M108 168l3 12', LILAC, 2.4), prop: arm('M126 214Q142 212 147 190', SPRUCE) + dot(150, 162, 12, GOLD, 12, `stroke="${K}" stroke-width="2.4"`) + daisyMark(150, 162) + paw(148, 176, '#c8502a', K),
  },
  Dorrit: {
    lift: -8,    raise: 2,    scale: 0.96,    eyes: [27, 88, 11.5], lid: TAN, brow: BROWN, browY: 73, mouth: [116, 9], teeth: true, blush: PINK,
    body: fill('M44 236Q42 162 68 146H132Q158 162 156 236z', NAVY) + fill('M78 144L100 170L122 144z', P) + line('M100 172V236', P, 2.4) + dot(107, 186, 2.6, GOLD) + dot(107, 204, 2.6, GOLD),
    ear: fill('M60 60C40 36 34 4 44-8C58-10 78 22 82 50z', TAN) + fill('M62 50C48 32 43 12 47 2C58 6 70 28 74 46z', PINK), earAt: [72, 56],
    head: fill('M100 46C130 46 148 64 150 92C152 120 128 138 100 138S48 120 50 92C52 64 70 46 100 46z', TAN), over: both(dot(87, 112, 17, P, 14)) + dot(100, 126, 13, P, 9) + both(line('M80 110h.1M75 115h.1M82 117h.1', BROWN, 3.2) + line('M58 108l-15-3M58 114l-14 3', K, 1.8)),
    nose: fill('M93 101Q100 97 107 101Q105 108 100 109Q95 108 93 101z', RASP), top: fill('M54 62C48 34 76 24 102 26C130 26 152 38 146 62Q100 46 54 62z', TEAL) + fill('M56 62Q100 44 144 62Q140 72 122 66Q100 58 74 67Q58 72 56 62z', NAVY) + line('M100 28L82 50M102 28L120 50', P, 2.2) + dot(101, 27, 4, P),
    front: line('M62 148L142 218', '#5c3320', 9) + line('M64 150L140 216', TAN, 1.8), prop: `<g transform="rotate(-12 48 180)">` + fill('M22 160H76V198H22z', P, `stroke="${K}" stroke-width="2.4"`) + line('M23 161L49 182L75 161', K, 2.4) + dot(49, 184, 5.500, RASP) + '</g>' + arm('M92 216Q82 214 76 200', NAVY, 17) + paw(73, 190, TAN, BROWN),
  },
  Marlow: {
    raise: 2,    eyes: [27, 86, 9.5], lid: '#7a4a32', brow: '#4a2a1c', browY: 74, browW: 5.6, mouth: [119, 12], rest: 0.06,
    body: fill('M38 236Q36 164 64 146H136Q164 164 162 236z', '#7a4a32') + fill('M64 236Q62 168 100 160Q138 168 136 236z', CREAM) + line('M88 206l4 5M108 214l4-5', TAN, 2.4),
    ear: dot(50, 76, 10, '#7a4a32') + dot(50, 77, 5, '#4a2a1c'), earAt: [56, 80], head: fill('M100 42C134 42 154 62 154 92C156 122 130 140 100 140S44 122 46 92C46 62 66 42 100 42z', '#7a4a32'),
    over: fill('M100 98C116 84 146 92 146 112C140 130 122 140 100 140S60 130 54 112C54 92 84 84 100 98z', CREAM) + both(line('M80 110h.1M73 114h.1M80 119h.1', '#7a4a32', 3.4) + line('M64 108l-24-5M64 114l-25 2M65 120l-22 8', K, 1.8)), nose: fill('M88 98Q100 91 112 98Q110 109 100 111Q90 109 88 98z', K) + line('M95 99q4-2 7-1', P, 2),
    top: fill('M50 66C48 32 72 18 100 18S152 32 150 66Q100 48 50 66z', NAVY) + line('M72 28L66 52M88 22L84 46M112 22L116 46M128 28L134 52', '#3b5596', 3) + fill('M46 68Q100 44 154 68L153 54Q100 32 47 54z', RASP) + line('M62 53l1 8M76 48l1 9M92 45v9M108 45v9M124 48l-1 9M138 53l-1 8', PINK, 2.2) + dot(100, 14, 9, P),
    front: scarf(NAVY) + line('M66 146l3 17M80 153l2 17M94 156v18M108 156l-1 18M122 153l-3 17M135 146l-4 17M116 182h21M116 194h22M115 206h22', '#e6d5ad', 5), prop: arm('M140 218Q164 216 171 190', '#7a4a32') + line('M176 236L170 122', TAN, 7) + fill('M160 132Q154 98 166 76Q182 84 181 130z', TAN, `stroke="${P}" stroke-width="2"`) + line('M168 92l3 32', '#a8743a', 2.4) + paw(172, 180, '#7a4a32', CREAM),
  },
  Isolde: {
    lift: -10,    raise: 3,    scale: 0.9,    eyes: [28, 84, 11.5], lid: TAN, lashes: true, brow: BROWN, browY: 66, browW: 3.8, mouth: [123, 9], blush: PINK, rest: 0.08,
    body: fill('M80 120H120L126 170H74z', TAN) + fill('M44 236Q44 176 78 160Q100 172 122 160Q156 176 156 236z', PLUM) + fill('M90 128L86 166Q100 174 114 166L110 128z', CREAM),
    ear: fill('M60 66C40 62 18 48 8 34C32 28 62 40 72 56z', TAN) + fill('M56 59C42 56 28 47 20 39C36 37 54 45 62 54z', PINK), earAt: [66, 62],
    head: fill('M100 40C126 40 144 54 144 80C142 100 128 112 124 126Q114 140 100 140T76 126C72 112 58 100 56 80C56 54 74 40 100 40z', TAN), over: dot(100, 120, 21, CREAM, 19) + both(line('M88 62h.1M94 72h.1M84 52h.1', P, 5)) + line('M100 62h.1', P, 5),
    nose: fill('M90 104Q100 98 110 104Q108 113 100 115Q92 113 90 104z', K) + line('M95 105q4-2 7-1', P, 1.8), top: line('M62 54Q100 30 138 54', SPRUCE, 5) + petal(66, 50, 10, P) + petal(83, 40, 12, LILAC) + petal(103, 35, 13, RASP) + petal(122, 41, 11, P) + petal(136, 52, 9, LILAC) + line('M74 42l-5-8M93 33l-3-8M114 33l4-8', MOSS, 4),
    front: line('M58 184Q100 206 142 184M52 202Q100 226 148 202', LILAC, 2.8) + dot(100, 176, 5, GOLD), prop: arm('M62 224Q48 222 44 210', PLUM) + line('M36 226Q38 180 30 138M42 226Q46 184 48 148M34 222Q28 190 16 158', '#3f7f4c', 2.8) + sprig(30, 138) + sprig(48, 146) + sprig(16, 158) + paw(42, 200, TAN, BROWN),
  },
  Sable: {
    own: { act: { tilt: 5, dy: -1, ear: 8, lid: 0.42, look: [0, 0], brow: [3, 3], turn: [2, 2] }, mouth: 'smug', slow: true },
    eyes: [27, 86, 12.5], iris: GOLD, slit: true, lid: K, dark: true, brow: GREY, browY: 65, browW: 3.6, mouth: [113, 9], mouthInk: P, rest: 0.22,
    back: () => line('M136 226C190 226 186 180 172 160C164 146 172 134 184 142', K, 13), body: fill('M54 236Q54 170 78 144H122Q146 170 146 236z', K),
    ear: fill('M54 84L46 18L92 58z', K) + fill('M56 60L54 34L74 49z', PLUM), earAt: [68, 60], head: fill('M100 44C130 42 150 58 152 86C156 96 160 104 150 108C140 128 122 138 100 138S60 128 50 108C40 104 44 96 48 86C50 58 70 42 100 44z', K),
    over: both(line('M62 106l-24-4M62 112l-24 4', GREY, 2)) + line('M92 54v8M100 51v11M108 54v8', GREY, 2.4), nose: fill('M93 102Q100 98 107 102Q105 109 100 111Q95 109 93 102z', PINK),
    front: scarf(P) + hung('monocle') + line('M66 148l3 14M78 154l3 14M92 157l1 15M107 157l-1 15M121 154l-3 14M134 147l-4 14M118 184h17M117 196h18M117 208h18', GREY, 2.4),
  },
  Wick: {
    own: { act: { tilt: 9, dx: -4, dy: 5, lid: 0.12, look: [0.62, 0.6], brow: [8, 4], turn: [7, 7], ear: 12 }, mouth: 'sleepy',
      prop: arm('M126 222Q152 214 150 190', BROWN) + line('M116 186Q128 214 142 190', GOLD, 2.4) + fill('M146 122h10v10h-10z', GOLD) + dot(151, 158, 27, GOLD, 27, `stroke="${P}" stroke-width="2"`) + dot(151, 158, 21, P) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => line(`M${n1(151 + Math.sin(k * 0.5236) * 16)} ${n1(158 - Math.cos(k * 0.5236) * 16)}L${n1(151 + Math.sin(k * 0.5236) * 18.5)} ${n1(158 - Math.cos(k * 0.5236) * 18.5)}`, K, 1.8)).join('') + line('M151 158V145M151 158l9 6', K, 3) + `<path d="M151 164V141" stroke="${RASP}" stroke-width="1.8" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" calcMode="discrete" values="${Array.from({ length: 12 }, (_, k) => k * 30 + ' 151 158').join(';')}" dur="12s" repeatCount="indefinite"/></path>` + dot(151, 158, 2.6, K) + paw(150, 188, GREY, K) },
    scale: 1.02,    eyes: [23, 92, 9.5], lid: GREY, brow: K, browY: 72, browW: 4, mouth: [120, 8], teeth: true, blush: PINK,
    body: fill('M50 236Q50 166 72 146H128Q150 166 150 236z', BROWN) + fill('M80 148L100 190L120 148z', P) + line('M66 168v40M134 168v40', '#5c3320', 3),
    ear: dot(50, 48, 28, GREY) + dot(51, 50, 19, PINK), earAt: [70, 70], head: fill('M100 52C126 52 142 68 144 92C140 116 120 138 100 138S60 116 56 92C58 68 74 52 100 52z', GREY), over: dot(100, 118, 19, P, 17) + line('M94 56l-4-10M100 54V42M106 56l5-9', GREY, 4) + both(line('M76 114l-26-6M76 120l-26 3', K, 1.7)),
    nose: dot(100, 106, 6, RASP, 4.800), specs: both(`<circle cx="77" cy="92" r="15.500" fill="none" stroke="${GOLD}" stroke-width="3.4"/>`) + line('M92 89Q100 84 108 89', GOLD, 3.4),
    front: fill('M68 140Q100 160 132 140Q140 150 134 158Q100 176 66 158Q60 150 68 140z', MOSS) + fill('M74 160L64 196H82L88 166z', MOSS) + line('M80 152l3 9M100 156v9M120 152l-3 9M67 186h16', SPRUCE, 2.4), prop: arm('M126 218Q140 214 142 200', BROWN) + line('M116 186Q136 206 146 178', GOLD, 2.4) + fill('M143 148h8v8h-8z', GOLD) + dot(147, 170, 17, GOLD) + dot(147, 170, 12.500, P) + line('M147 162v8l6 3', K, 2.6) + paw(140, 192, GREY, K),
  },
  You: {
    lift: -8,    eyes: [27, 86, 10.5], lid: RUST, brow: P, browY: 65, mouth: [118, 10], blush: PINK,
    back: () => fill('M138 236C196 226 194 168 178 144C172 130 156 132 156 148C156 174 142 186 128 200z', RUST) + line('M160 158l22-6M158 178l28 0M150 198l26 8', P, 7), body: fill('M46 236Q44 162 68 146H132Q156 162 154 236z', K) + line('M60 178q3 8 1 16M140 178q-3 8-1 16', GREY, 2.4),
    ear: fill('M52 74Q38 34 52 26Q74 26 82 52z', P) + fill('M58 64Q48 40 56 34Q68 36 74 52z', K), earAt: [66, 60], head: fill('M100 44C132 44 150 64 150 88C150 118 126 138 100 138S50 118 50 88C50 64 68 44 100 44z', RUST),
    over: both(fill('M53 98Q62 80 78 90Q86 110 76 122Q58 116 53 98z', P)) + dot(100, 114, 21, P, 17), nose: fill('M92 103Q100 99 108 103Q106 112 100 114Q94 112 92 103z', K), front: scarf(GOLD) + line('M70 153l3 9M86 160l1 9M104 162l-1 9M121 158l-3 9M119 188h15M118 195h16', '#c98a22', 2.4),
    prop: arm('M68 214Q46 212 45 196', K, 15) + line('M46 158V148', K, 3) + fill('M32 168L46 156L60 168z', RASP) + fill('M34 168H58V194H34z', GOLD) + fill('M32 194H60V200H32z', RASP) + fill('M46 174c1.500 5 5 6 5 11a5 5 0 0 1-10 0c0-5 3.500-6 5-11z', P) + paw(46, 148, K, GREY),
  },
}
const cache = new Map<string, string>()
export const hasFace = (name: string) => name in FACES
/** The portrait as an image address. `still` leaves out anything that moves. */
export const face = (name: string, m: Shown = 'neutral', still = false) => print(name + m + still, FACES[name], m, still)
/** The expression only this person has, when what they are saying calls for it. */
export function ownMood(name: string, text: string): 'own' | undefined {
  const t: Record<string, RegExp> = { Sable: /\b(noted|acceptable|satisfactory|in order|approve|thank you|you may|catalogued|well done|agreed)\b/i, Wick: /\b(minutes?|clocks?|late|o'clock|on time|watch|quarter (past|to)|half past)\b/i, Barnaby: /\b(poems?|poet|poetry|verses?|stanzas?|lines?|rhymes?|wrote|written|recite)\b/i }
  return FACES[name]?.own && t[name]?.test(text) ? 'own' : undefined
}
function print(key: string, f: Face, want: Shown, still = false) {
  let u = cache.get(key); if (u) return u
  const own = want === 'own' ? f.own : undefined, m: Mood = want === 'own' ? own?.as ?? 'neutral' : want, a: Act = own ? { ...ACT[m], ...own.act } : ACT[m]
  const ex = f.earAt ? `rotate(${-a.ear} ${f.earAt[0]} ${f.earAt[1]})` : '', turn = m === 'smug' ? 4 : m === 'sad' ? -3 : m === 'neutral' ? 2 : 0, front = own?.front ?? f.front, prop = own?.prop ?? f.prop
  const features = `<g transform="translate(${turn} 0)">` + (f.nose ?? '') + eye(f, a, m, -1) + eye(f, a, m, 1) + (own?.slow ? blink(f, still) : '') + (f.specs ?? '') + (f.blush && (m === 'happy' || m === 'smug') ? `<mask id="h" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><g transform="translate(${-turn} 0)">${f.head}</g></mask><g mask="url(#h)">` + both(dot(100 - Math.min(38, f.eyes[0] + f.eyes[2]), f.eyes[1] + f.eyes[2] * 1.9, 7, f.blush, 4.4)) + '</g>' : '') + mouth(f, own?.mouth ?? m) + '</g>'
  const art = (f.back?.(a) ?? '') + `<g transform="translate(0 ${a.shoulders})">${f.body}</g>` + `<g transform="translate(${a.dx} ${a.dy + 9}) rotate(${a.tilt} 100 142)">` + (f.ear ? both(`<g transform="${ex}">${f.ear}</g>`) : '') + f.head + (f.over ?? '') + brow(f, a, 0) + brow(f, a, 1) + features + (f.top ?? '') + `</g><g transform="translate(0 ${a.shoulders})">${front ?? ''}${prop ? `<g transform="translate(0 ${f.lift ?? 0})">${still ? prop.replace(/<animate[^>]*\/>/g, '') : prop}</g>` : ''}</g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-10 -20 220 220"><filter id="cut" x="-10" y="-20" width="220" height="220" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="g"/><feMorphology in="g" operator="dilate" radius="2.2" result="d"/><feFlood flood-color="${P}"/><feComposite in2="d" operator="in" result="edge"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .91 0 0 0 0 .94 0 0 0 0 .886 0 0 0 -26 6.6" result="s"/><feComposite in="s" in2="g" operator="in" result="speck"/><feMerge><feMergeNode in="edge"/><feMergeNode in="g"/><feMergeNode in="speck"/></feMerge></filter><g filter="url(#cut)"><g transform="translate(100 200) scale(${f.scale ?? 1.12}) translate(-100 -194)">${art}</g></g></svg>`
  cache.set(key, u = `data:image/svg+xml,${encodeURIComponent(svg)}`); return u
}

/** Whose drawing each kind of animal borrows, where the top of its head is, and which of its inks are its own three colours. */
const KIND: Record<string, { of: string; top: number; hat?: number; ink: Record<string, 'base' | 'belly' | 'accent' | 'dark'> }> = {
  redpanda: { of: 'You', top: 44, ink: { [RUST]: 'base', [P]: 'accent', [K]: 'belly' } }, fox: { of: 'Fennimore', top: 42, ink: { '#c8502a': 'base', [P]: 'belly', [K]: 'accent' } },
  bunny: { of: 'Dorrit', top: 46, hat: 0.94, ink: { [TAN]: 'base', [P]: 'belly', [PINK]: 'accent' } }, otter: { of: 'Marlow', top: 42, ink: { '#7a4a32': 'base', [CREAM]: 'belly', '#4a2a1c': 'accent' } },
  hedgehog: { of: 'Bettony', top: 60, hat: 0.94, ink: { [BROWN]: 'base', '#5c3320': 'dark', [CREAM]: 'belly', [PINK]: 'accent' } }, badger: { of: 'Tilly', top: 36, hat: 0.94, ink: { [P]: 'belly', [K]: 'accent', [GREY]: 'base' } },
  mouse: { of: 'Wick', top: 52, hat: 0.84, ink: { [GREY]: 'base', [P]: 'belly', [PINK]: 'accent' } }, squirrel: { of: 'Nettle', top: 42, ink: { [RUST]: 'base', [BROWN]: 'accent', [CREAM]: 'belly' } },
  frog: { of: 'Barnaby', top: 46, hat: 0.66, ink: { [MOSS]: 'base', '#3f7f4c': 'dark', [CREAM]: 'belly' } }, owl: { of: 'Osric', top: 44, hat: 0.82, ink: { [BROWN]: 'base', '#5c3320': 'accent', [CREAM]: 'belly' } },
  deer: { of: 'Isolde', top: 40, hat: 0.84, ink: { [TAN]: 'base', [CREAM]: 'belly', [P]: 'belly', [BROWN]: 'accent' } }, cat: { of: 'Sable', top: 44, ink: { [K]: 'base', [GREY]: 'accent', [PLUM]: 'accent' } },
}
/** Hats, with the height of the head each was drawn for. */
const HAT: Record<string, () => [string, number]> = { beanie: () => [FACES.Marlow.top!, 42], straw: () => [FACES.Bettony.top!, 60], felt: () => [FACES.Fennimore.top!, 42], newsboy: () => [FACES.Dorrit.top!, 46], flowers: () => [FACES.Isolde.top!, 40], acorn: () => [FACES.Nettle.top!, 42], beret: () => [`<g transform="translate(100 52) scale(1.55) translate(-100 -44)">${FACES.Barnaby.top!}</g>`, 42] }
const SCARVES: Record<string, string> = { rust: RUST, moss: MOSS, cream: P, ink: NAVY, plum: PLUM, mustard: GOLD }
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), light = (h: string) => { const [a, b, c] = rgb(h); return (a * 0.3 + b * 0.59 + c * 0.11) / 255 }
const mix = (h: string, t: number) => '#' + rgb(h).map(v => Math.round(v * t).toString(16).padStart(2, '0')).join('')
export interface Outfit { species: string; base: string; belly: string; accent: string; eyes: string; hat?: string; scarf?: string; necklace?: string; jewels?: string[]; glasses?: string; bag?: string }
/** The player, in the colours and clothes they have on. */
export function self(l: Outfit, m: Mood = 'neutral', still = false) {
  const k = KIND[l.species] ?? KIND.redpanda, src = FACES[k.of], own = { base: l.base, belly: l.belly, accent: l.accent, dark: mix(l.base, 0.62) }, tint = (s = '') => s.replace(/#[0-9a-f]{6}/g, h => k.ink[h] ? own[k.ink[h]] : h)
  const around = l.species === 'badger' ? l.accent : l.species === 'hedgehog' || l.species === 'owl' ? l.belly : l.base, dark = light(around) < 0.3, muzzle = l.species === 'cat' ? l.belly : l.species === 'fox' || l.species === 'badger' || l.species === 'bunny' ? l.belly : l.species === 'redpanda' ? l.accent : l.belly, [ex, ey, er] = src.eyes, R = er + 7
  const f: Face = { ...src, prop: undefined, own: undefined, specs: undefined, rest: undefined, lift: 0, eyes: src.eyes, iris: light(l.eyes) > 0.27 ? l.eyes : undefined, dark, lid: around, brow: dark ? P : light(around) > 0.5 ? mix(around, 0.55) : K, browW: 4.6, mouthInk: light(muzzle) < 0.3 ? P : K, raise: l.hat ? 3 : undefined, browY: l.species === 'frog' && l.hat ? 45 : src.browY,
    back: src.back && (a => tint(src.back!(a))), ear: src.ear && tint(src.ear), head: tint(src.head), over: tint(src.over) + (l.species === 'cat' ? both(dot(89, 114, 14, l.belly, 11)) : ''), top: '' }
  const cloth = l.species === 'redpanda' ? l.belly : l.base
  f.body = (l.species === 'deer' ? fill('M80 120H120L126 170H74z', l.base) : '') + fill('M46 236Q44 162 68 146H132Q156 162 154 236z', cloth) + fill('M74 236Q72 166 100 160Q128 166 126 236z', l.species === 'redpanda' ? mix(l.belly, 1.25) : l.belly)
  if (l.hat && HAT[l.hat]) { const [d, y] = HAT[l.hat](), z = k.hat ?? 1; f.top = `<g transform="translate(100 ${k.top + (l.species === 'frog' ? -7 : 0)}) scale(${z}) translate(-100 ${-y})">${d}</g>` }
  const onCord = l.glasses === 'monocle' || l.glasses === 'half' && l.species === 'owl'
  if (l.glasses && !onCord) {
    const at = (s: number) => 100 + s * ex, w = 3.2, c = l.glasses === 'square' ? '#7a4a32' : GOLD, one = (x: number) => l.glasses === 'square' ? `<rect x="${x - R}" y="${ey - R * 0.86}" width="${R * 2}" height="${R * 1.72}" rx="5" fill="none" stroke="${c}" stroke-width="4"/>` : l.glasses === 'half' ? line(`M${x - R} ${ey + 3}Q${x - R} ${ey + R + 3} ${x} ${ey + R + 3}Q${x + R} ${ey + R + 3} ${x + R} ${ey + 3}z`, c, w) : `<circle cx="${x}" cy="${ey}" r="${R}" fill="none" stroke="${c}" stroke-width="${w}"/>`
    f.specs = one(at(-1)) + one(at(1)) + line(`M${at(-1) + R} ${ey}Q100 ${ey - 6} ${at(1) - R} ${ey}`, c, w)
  }
  const sc = l.scarf ? SCARVES[l.scarf] ?? (/^#[0-9a-f]{6}$/i.test(l.scarf) ? l.scarf : RUST) : '', knit = sc && (light(sc) > 0.6 ? mix(sc, 0.72) : light(sc) > 0.3 ? mix(sc, 0.66) : P)
  const strap = l.bag === 'pack' ? both(line('M66 150Q58 190 60 236', '#5c3320', 11) + line('M66 152Q58 190 60 236', TAN, 1.8)) : l.bag === 'satchel' ? line('M62 148L142 224', '#5c3320', 9) + line('M64 150L140 222', TAN, 1.8) : l.bag === 'basket' ? `<g transform="translate(-98 -26)">` + line('M126 206Q128 164 150 164T174 206', BROWN, 6) + fill('M118 198H182L172 256H128z', TAN, `stroke="${P}" stroke-width="2"`) + line('M120 208H180M122 219H178M134 199V230M150 199V230M166 199V230', BROWN, 2.2) + petal(136, 194, 13, RASP) + petal(158, 192, 13, P) + '</g>' : ''
  f.front = strap + (sc ? scarf(sc) + line('M70 153l3 9M86 160l1 9M104 162l-1 9M121 158l-3 9M119 188h15M118 195h16', knit, l.scarf === 'ink' || l.scarf === 'plum' ? 4 : 2.4) : '') + (l.necklace ? line(sc ? 'M78 172Q100 196 114 176' : 'M70 150Q100 190 130 150', GOLD, 2.6) + dot(sc ? 97 : 100, sc ? 188 : 174, 6.500, RASP, 6.500, `stroke="${GOLD}" stroke-width="2.6"`) : '') + (onCord ? hung(l.glasses as 'half' | 'monocle') : '')
  return print('self' + m + still + JSON.stringify([l.species, l.base, l.belly, l.accent, l.eyes, l.hat, l.scarf, l.necklace, l.jewels, l.glasses, l.bag]), f, m, still)
}
