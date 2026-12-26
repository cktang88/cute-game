/**
 * THE WIDE COUNTRY, on paper: where its water runs, where its roads go, what stands where. Pure data; tools/wide.mjs makes the ground from it,
 * and the game reads the same lists. Change something here, then run `node tools/wide.mjs`.
 *
 * Why it lies as it does: snow gathers on Whitecap in the north and feeds two waters. One runs east over the heath and is the river that leaves
 * the plateau at Veil Falls. The other runs west and south under Elderwood into the marsh. The lake's river leaves the valley southward through
 * soft chalk hills and winds through a salt marsh to the sea; its old arm silted up and became the Drowned Wood. East of the valley the hills keep
 * the rain off, and the rock is red and dry.
 */
import { curve, fbm, noise, smooth, type V2 } from '../maths.ts'
import type { LandId } from '../lands.ts'

export interface Site {
  id: string; land: LandId; name: string; x: number; z: number
  /** height of the ground */ h: number
  /** level within this many metres */ flat: number
  /** gate: where the pass is barred; way: bell post, mooring and waymark; home: the keeper's; work: the great contraption; sight: seen from afar; ruin: the puzzle; play: the activity; beast: where the creature lives; find: smaller wonders */
  kind: 'gate' | 'way' | 'home' | 'work' | 'sight' | 'ruin' | 'play' | 'beast' | 'find'
}
const s = (land: LandId, id: string, kind: Site['kind'], name: string, x: number, z: number, h: number, flat = 9): Site => ({ id, land, kind, name, x, z, h, flat })
/** Names are working names until shop has written them. */
export const SITES: readonly Site[] = [
  s('saltings', 'salt-gate', 'gate', 'The Chalk Gap', 53, 240, 7, 5),
  s('saltings', 'salt-way', 'way', 'Saltings Cross', 66, 304, 4, 13),
  s('saltings', 'salt-light', 'home', 'The Lighthouse', 128, 402, 31, 18),
  s('saltings', 'salt-mirror', 'work', 'The Tide Mirror', 52, 462, 4.5, 14),
  s('saltings', 'salt-stair', 'ruin', 'The Drowned Stair', 24, 424, -0.55, 14),
  s('saltings', 'salt-flats', 'beast', 'The Long Flats', -62, 436, 0.25, 6),
  s('saltings', 'salt-boats', 'play', 'The Boathouse', -26, 392, 2, 9),
  s('saltings', 'salt-pans', 'find', 'The Salt Pans', -58, 356, 1.3, 13),
  s('saltings', 'salt-arch', 'sight', 'The Needle\'s Eye', 212, 404, 25, 9),
  s('saltings', 'salt-dunes', 'find', 'The Walking Dunes', 306, 378, 12, 5),
  s('saltings', 'salt-wreck', 'find', 'The Wreck', 268, 424, 1.3, 9),

  s('drowned', 'drown-gate', 'gate', 'The Reed Door', -216, 172, 7, 5),
  s('drowned', 'drown-way', 'way', 'Drowned Cross', -266, 246, 2.4, 12),
  s('drowned', 'drown-east', 'home', 'The East Ferryman', -292, 268, 1.8, 9),
  s('drowned', 'drown-west', 'home', 'The West Ferryman', -356, 286, 1.8, 9),
  s('drowned', 'drown-lilies', 'find', 'The Lily Rooms', -232, 330, 1.2, 6),
  s('drowned', 'drown-choir', 'beast', 'The Frogs\' Choir', -298, 356, 1.2, 8),
  s('drowned', 'drown-steps', 'ruin', 'The Heron Steps', -384, 352, 1.4, 10),
  s('drowned', 'drown-lock', 'work', 'The Heron Lock', -402, 420, 2, 14),
  s('drowned', 'drown-punts', 'play', 'The Punt Landing', -318, 420, 1.3, 8),
  s('drowned', 'drown-rice', 'find', 'The Sunk Fields', -444, 316, 1.4, 14),
  s('drowned', 'drown-roof', 'find', 'The Chimney in the Water', -462, 440, 0.9, 7),
  s('drowned', 'drown-sands', 'find', 'The Bittern\'s Reeds', -178, 404, 1, 7),

  s('elderwood', 'elder-gate', 'gate', 'The Root Arch', -222, 6, 21, 5),
  s('elderwood', 'elder-way', 'way', 'Elder Cross', -314, -46, 21, 12),
  s('elderwood', 'elder-map', 'home', 'The Mapmaker\'s Camp', -366, -98, 23, 10),
  s('elderwood', 'elder-backs', 'beast', 'The Moving Hills', -436, -58, 24, 13),
  s('elderwood', 'elder-city', 'ruin', 'The Fallen City', -396, -196, 31, 26),
  s('elderwood', 'elder-face', 'sight', 'The Stone Face', -326, -222, 66, 14),
  s('elderwood', 'elder-loom', 'work', 'The Root Loom', -468, -160, 29, 16),
  s('elderwood', 'elder-towers', 'play', 'The Tower Trees', -378, -302, 44, 14),
  s('elderwood', 'elder-falls', 'find', 'The Cold Stair', -286, -322, 54, 8),
  s('elderwood', 'elder-well', 'find', 'The Green Well', -472, -290, 40, 9),
  s('elderwood', 'elder-last', 'find', 'The Last Tree', -384, -408, 58, 10),
  s('elderwood', 'elder-log', 'find', 'The Longest Log', -470, 36, 17, 10),
  s('elderwood', 'elder-vines', 'find', 'The Vine Hall', -404, 104, 11, 10),

  s('whitecap', 'cap-gate', 'gate', 'The Cold Door', -38, -230, 28, 5),
  s('whitecap', 'cap-way', 'way', 'Snow Cross', -24, -326, 58, 12),
  s('whitecap', 'cap-cabin', 'play', 'The Hot Cabin', 44, -348, 62, 11),
  s('whitecap', 'cap-tarn', 'play', 'The Frozen Tarn', 78, -408, 80, 8),
  s('whitecap', 'cap-ring', 'work', 'The Orrery', -72, -462, 142, 15),
  s('whitecap', 'cap-star', 'home', 'The Stargazer\'s House', 118, -466, 92, 11),
  s('whitecap', 'cap-ice', 'ruin', 'The Ice Rooms', 176, -424, 80, 11),
  s('whitecap', 'cap-firs', 'beast', 'The White Firs', -146, -344, 66, 12),
  s('whitecap', 'cap-slope', 'find', 'The Long Slide', 6, -404, 86, 7),
  s('whitecap', 'cap-hare', 'find', 'The Hare\'s Dance', -262, -444, 84, 9),
  s('whitecap', 'cap-blue', 'find', 'The Blue Crack', -196, -452, 88, 8),

  s('heath', 'heath-gate', 'gate', 'The Wind Gap', 202, -198, 38, 5),
  s('heath', 'heath-way', 'way', 'Heath Cross', 298, -216, 41, 12),
  s('heath', 'heath-fold', 'home', 'The Empty Fold', 348, -178, 43, 12),
  s('heath', 'heath-harp', 'work', 'The Wind Harp', 436, -236, 74, 15),
  s('heath', 'heath-vanes', 'ruin', 'The Vanes', 392, -318, 62, 14),
  s('heath', 'heath-sheep', 'beast', 'The Drifting Flock', 426, -142, 47, 13),
  s('heath', 'heath-bog', 'find', 'The Cotton Pools', 322, -286, 50.5, 9),
  s('heath', 'heath-tor', 'sight', 'The Old Tor', 474, -392, 92, 10),
  s('heath', 'heath-kites', 'play', 'Kite Ridge', 292, -374, 66, 12),
  s('heath', 'heath-top', 'find', 'The Shepherd\'s Chair', 388, -452, 84, 9),
  s('heath', 'heath-row', 'find', 'The Leaning Row', 478, -72, 44, 10),
  s('heath', 'heath-bees', 'find', 'The Bee Walls', 380, -66, 38, 10),

  s('amber', 'amber-gate', 'gate', 'The Red Door', 224, 142, 17, 5),
  s('amber', 'amber-way', 'way', 'Amber Cross', 302, 172, 21, 12),
  s('amber', 'amber-pots', 'home', 'The Potter\'s Yard', 352, 206, 21, 13),
  s('amber', 'amber-fox', 'sight', 'The Giant Fox', 402, 92, 52, 14),
  s('amber', 'amber-kiln', 'work', 'The Great Kiln', 440, 296, 27, 17),
  s('amber', 'amber-canyon', 'ruin', 'The Painted Canyon', 452, 142, 21, 7),
  s('amber', 'amber-pools', 'play', 'The Hot Pools', 326, 270, 15, 12),
  s('amber', 'amber-ash', 'beast', 'The Warm Ash', 384, 318, 18, 11),
  s('amber', 'amber-figs', 'find', 'The Fig Walls', 304, 76, 29, 11),
  s('amber', 'amber-mesa', 'find', 'The Table', 486, 226, 54, 12),
  s('amber', 'amber-beach', 'find', 'The Red Beach', 424, 428, 1.6, 8),
]
export const site = (id: string) => SITES.find(q => q.id === id)!
const at = (id: string): V2 => { const q = site(id); return [q.x, q.z] }

export interface Road { id: string; /** runs through the rim: the hills are cut to let it by */ pass?: LandId; pts: readonly V2[] }
/** Each pass leaves a path of the valley. A ring road ties the lands together, and no land lies behind another. */
export const ROADS: readonly Road[] = [
  { id: 'pass-salt', pass: 'saltings', pts: [[121, 169], [120, 182], [113, 197], [95, 205], [75, 212], [60, 225], at('salt-gate'), [54, 272], at('salt-way')] },
  { id: 'pass-drown', pass: 'drowned', pts: [[-174, 122], [-196, 148], at('drown-gate'), [-234, 208], at('drown-way')] },
  { id: 'pass-elder', pass: 'elderwood', pts: [[-136, 22], [-153, 20], [-172, 21], [-190, 22.5], [-207, 16], at('elder-gate'), [-254, -6], [-284, -30], at('elder-way')] },
  { id: 'pass-cap', pass: 'whitecap', pts: [[-47, -173], [-56, -189], [-53, -207], at('cap-gate'), [-4, -246], [-8, -270], [-40, -288], [-44, -310], at('cap-way')] },
  { id: 'pass-heath', pass: 'heath', pts: [[116, -170], [142, -188], [172, -198], at('heath-gate'), [234, -200], [266, -212], at('heath-way')] },
  { id: 'pass-amber', pass: 'amber', pts: [[147, 63.5], [161, 70], [181, 78], [200, 91], [213, 114], at('amber-gate'), [258, 150], at('amber-way')] },

  { id: 'salt-light', pts: [at('salt-way'), [84, 340], [100, 374], at('salt-light')] },
  { id: 'salt-cliff', pts: [at('salt-light'), [170, 398], at('salt-arch'), [246, 390], [276, 378], at('salt-dunes')] },
  { id: 'salt-wreck', pts: [at('salt-dunes'), [292, 404], at('salt-wreck')] },
  { id: 'salt-shore', pts: [at('salt-way'), [40, 322], [10, 338], [-24, 344], at('salt-pans'), [-44, 376], at('salt-boats'), [-14, 410], at('salt-stair'), [36, 444], at('salt-mirror')] },
  { id: 'salt-flats', pts: [at('salt-boats'), [-44, 414], at('salt-flats')] },
  { id: 'salt-drown', pts: [at('salt-pans'), [-106, 344], [-160, 328], [-200, 318], at('drown-lilies'), [-254, 296], [-256, 268], at('drown-way')] },
  { id: 'drown-east', pts: [at('drown-way'), at('drown-east')] },
  { id: 'drown-reeds', pts: [at('drown-lilies'), [-214, 366], at('drown-sands')] },
  { id: 'drown-choir', pts: [at('drown-lilies'), [-262, 350], at('drown-choir'), [-302, 388], at('drown-punts'), [-360, 432], at('drown-lock')] },
  { id: 'drown-west', pts: [at('drown-lock'), [-386, 386], at('drown-steps'), [-370, 318], at('drown-west')] },
  { id: 'drown-rice', pts: [at('drown-steps'), [-416, 330], at('drown-rice')] },
  { id: 'drown-roof', pts: [at('drown-lock'), [-436, 424], at('drown-roof')] },
  { id: 'drown-elder', pts: [at('drown-west'), [-372, 246], [-366, 196], [-380, 148], at('elder-vines')] },
  { id: 'elder-log', pts: [at('elder-vines'), [-440, 76], at('elder-log'), [-456, -14], at('elder-backs')] },
  { id: 'elder-map', pts: [at('elder-way'), [-340, -74], at('elder-map'), [-398, -74], at('elder-backs')] },
  { id: 'elder-city', pts: [at('elder-map'), [-388, -146], at('elder-city'), [-436, -186], at('elder-loom')] },
  { id: 'elder-well', pts: [at('elder-loom'), [-486, -224], at('elder-well'), [-422, -296], at('elder-towers')] },
  { id: 'elder-north', pts: [at('elder-city'), [-404, -248], at('elder-towers'), [-348, -290], [-318, -302], at('elder-falls'), [-240, -334], [-194, -330], at('cap-firs')] },
  { id: 'elder-face', pts: [at('elder-city'), [-372, -230], [-352, -254], [-326, -252], at('elder-face')] },
  { id: 'cap-west', pts: [at('cap-firs'), [-106, -330], [-64, -332], at('cap-way')] },
  { id: 'cap-ring', pts: [at('cap-firs'), [-160, -388], [-154, -430], [-128, -472], [-88, -496], [-44, -494], [-34, -464], [-54, -446], at('cap-ring')] },
  { id: 'cap-blue', pts: [[-154, -430], at('cap-blue'), [-230, -456], at('cap-hare')] },
  { id: 'elder-last', pts: [at('elder-towers'), [-392, -346], at('elder-last')] },
  { id: 'cap-east', pts: [at('cap-way'), [10, -330], at('cap-cabin'), [48, -376], at('cap-tarn')] },
  { id: 'cap-slide', pts: [at('cap-tarn'), [44, -424], at('cap-slope')] },
  { id: 'cap-star', pts: [at('cap-tarn'), [92, -442], at('cap-star'), [152, -452], at('cap-ice')] },
  { id: 'cap-heath', pts: [at('cap-ice'), [216, -404], [254, -394], at('heath-kites'), [318, -332], at('heath-bog'), [306, -250], at('heath-way')] },
  { id: 'heath-fold', pts: [at('heath-way'), [322, -192], at('heath-fold'), [390, -164], at('heath-sheep')] },
  { id: 'heath-harp', pts: [at('heath-fold'), [392, -206], [420, -212], at('heath-harp')] },
  { id: 'heath-vanes', pts: [at('heath-bog'), [356, -308], at('heath-vanes'), [420, -290], [440, -264], at('heath-harp')] },
  { id: 'heath-tor', pts: [at('heath-vanes'), [430, -342], [448, -376], at('heath-tor'), [440, -424], at('heath-top')] },
  { id: 'heath-bees', pts: [at('heath-fold'), [364, -138], [376, -100], at('heath-bees'), [364, -20], [336, 30], at('amber-figs')] },
  { id: 'heath-row', pts: [at('heath-sheep'), [462, -108], at('heath-row')] },
  { id: 'amber-figs', pts: [at('amber-way'), [292, 130], at('amber-figs')] },
  { id: 'amber-pots', pts: [at('amber-way'), [326, 186], at('amber-pots'), [396, 206], [430, 192], [446, 172], at('amber-canyon'), [456, 112], [446, 82], [424, 70], at('amber-fox')] },
  { id: 'amber-mesa', pts: [[430, 192], [448, 214], [456, 238], [476, 246], at('amber-mesa')] },
  { id: 'amber-kiln', pts: [at('amber-pots'), [346, 240], at('amber-pools'), [350, 298], at('amber-ash'), [414, 312], at('amber-kiln')] },
  { id: 'amber-beach', pts: [at('amber-ash'), [390, 360], [402, 398], at('amber-beach')] },
  { id: 'salt-amber', pts: [at('salt-dunes'), [330, 344], [336, 308], at('amber-pools')] },
]
export const roadCurves: V2[][] = ROADS.map(r => curve(r.pts))

/** Running water. The surface falls from `from` to `to` and never climbs. */
export interface Stream { id: string; pts: readonly V2[]; /** half its width */ w: number; from: number; to: number; /** metres deep */ deep: number }
export const STREAMS: readonly Stream[] = [
  // the lake's river goes on from the edge of the valley and winds through the marsh, as the Cuckmere does
  { id: 'river', w: 7, from: 0, to: 0, deep: 2.4, pts: [[20, 220], [26, 262], [32, 286], [14, 306], [-4, 322], [4, 340], [28, 348], [30, 366], [4, 376], [0, 394], [16, 408], [4, 436], [-10, 470], [-14, 512]] },
  { id: 'old-arm', w: 8, from: 0, to: 0, deep: 1.6, pts: [[-4, 322], [-46, 326], [-92, 322], [-136, 306], [-176, 294], [-206, 298], [-234, 306], [-262, 316], [-290, 306], [-322, 288], [-330, 322], [-318, 352], [-346, 380], [-362, 404], [-340, 446], [-352, 478], [-346, 512]] },
  // the snow's two waters
  { id: 'heath-water', w: 4.5, from: 78, to: 30, deep: 1.1, pts: [[104, -404], [140, -396], [186, -384], [232, -372], [262, -346], [290, -318], [304, -284], [334, -254], [366, -232], [384, -196], [368, -152], [330, -128], [296, -118], [262, -120], [222, -140]] },
  { id: 'elder-water', w: 3.5, from: 70, to: 0, deep: 0.9, pts: [[-186, -412], [-232, -392], [-268, -362], [-308, -336], [-346, -310], [-350, -274], [-368, -242], [-420, -226], [-438, -204], [-430, -150], [-404, -116], [-396, -60], [-404, -8], [-430, 30], [-436, 68], [-418, 128], [-420, 172], [-404, 220], [-398, 262], [-376, 300], [-340, 312], [-330, 322]] },
]
/** Standing water: x, z, radius across, radius along, surface. */
export interface Pool { id: string; x: number; z: number; rx: number; rz: number; level: number; deep: number; ice?: true; hot?: true }
export const POOLS: readonly Pool[] = [
  { id: 'tarn', x: 96, z: -420, rx: 27, rz: 20, level: 79, deep: 3, ice: true },
  { id: 'stillwater', x: -324, z: 280, rx: 25, rz: 34, level: 0, deep: 2.2 },
  { id: 'lilies', x: -250, z: 332, rx: 15, rz: 18, level: 0, deep: 1.2 },
  { id: 'choir', x: -284, z: 372, rx: 14, rz: 12, level: 0, deep: 0.9 },
  { id: 'lock', x: -428, z: 392, rx: 26, rz: 22, level: 0, deep: 1.8 },
  { id: 'well', x: -488, z: -304, rx: 11, rz: 10, level: 38.6, deep: 4 },
  { id: 'cotton-a', x: 342, z: -300, rx: 12, rz: 7, level: 47.7, deep: 0.8 },
  { id: 'cotton-b', x: 336, z: -270, rx: 8, rz: 10, level: 47.4, deep: 0.8 },
  { id: 'hot-a', x: 312, z: 288, rx: 9, rz: 7, level: 13.6, deep: 0.9, hot: true },
  { id: 'hot-b', x: 306, z: 262, rx: 7, rz: 8, level: 14.6, deep: 0.9, hot: true },
  { id: 'hot-c', x: 338, z: 288, rx: 6, rz: 6, level: 14.2, deep: 0.8, hot: true },
]
/** z of the shoreline; the sea lies south of it. */
const SHORE: readonly V2[] = [[-520, 462], [-440, 472], [-350, 468], [-250, 452], [-170, 440], [-100, 424], [-50, 418], [-10, 412], [40, 414], [78, 428], [110, 436], [150, 430], [190, 438], [226, 428], [256, 432], [310, 424], [370, 436], [430, 442], [520, 452]]
const shore = curve(SHORE, 8)
export function shoreZ(x: number) {
  if (x <= shore[0][0]) return shore[0][1]
  let a = 0, b = shore.length - 1; if (x >= shore[b][0]) return shore[b][1]
  while (b - a > 1) { const m = (a + b) >> 1; if (shore[m][0] <= x) a = m; else b = m }
  const t = (x - shore[a][0]) / (shore[b][0] - shore[a][0] || 1); return shore[a][1] + (shore[b][1] - shore[a][1]) * t
}
/** The white cliffs: the line their face follows, land on the left as it runs. It turns the headland's corner, so the Tide Mirror looks at chalk too. Buttresses and coves are in the line itself. */
const FACE = curve([[84, 380], [88, 398], [94, 415], [106, 426], [126, 429], [148, 422], [168, 424], [190, 431], [210, 428], [230, 420], [246, 416], [257, 406], [262, 396]], 1.5)
export const CHALK: readonly V2[] = FACE.map(([x, z], i) => {
  const a = FACE[Math.max(0, i - 1)], b = FACE[Math.min(FACE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = smooth(0, 14, i) * smooth(0, 14, FACE.length - 1 - i)
  const out = e * ((fbm(i * 0.055 + 3, 4.5, 2) - 0.5) * 11 + (noise(i * 0.21, 8.5) - 0.5) * 2.6); return [x - (b[1] - a[1]) / l * out, z + (b[0] - a[0]) / l * out]
})
export const CHALK_LEN = CHALK.length - 1
/** 0 at either end of the cliffs, 1 where they stand to their full height; s counts points of CHALK. */
export const chalkEnds = (s: number) => smooth(0, 20, s) * smooth(0, 20, CHALK_LEN - s)
/** How far in front of the cliff's face a place lies (behind it, on the turf: below 0) and where along it, as [d, s]. Beyond `reach` metres d is ±99. */
export function chalkAt(x: number, z: number, out: [number, number] = [0, 0], reach = 64): [number, number] {
  out[0] = -99; out[1] = 0; if (x < 60 || x > 300 || z < 330 || z > 500) return out
  let best = reach * reach, side = -1
  for (let i = 0; i < CHALK_LEN; i++) { const a = CHALK[i], b = CHALK[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; out[1] = i + t; side = dx * ez - dz * ex > 0 ? 1 : -1; out[0] = side * Math.sqrt(d) } }
  return out
}
/** The walking dunes: how high the sand lies here, 0 in a hollow .. 1 on a crest. The sea wind pushes them north-east: a long bare slope behind, a steep one ahead. */
export function duneForm(x: number, z: number) { const v = ((x * 0.8 - z * 0.6) + 20 * fbm(x * 0.021, z * 0.021, 2)) / 31, f = v - Math.floor(v); return f < 0.74 ? Math.pow(f / 0.74, 1.5) : 1 - smooth(0.74, 0.99, f) }
/** The painted canyon, cut into the red table. */
export const CANYON: readonly V2[] = [[446, 40], [446, 82], [456, 112], [452, 142], [446, 172], [430, 192], [404, 204]]
