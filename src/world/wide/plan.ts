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
  s('saltings', 'salt-way', 'way', 'Saltings Cross', 76, 352, 4, 13),
  s('saltings', 'salt-light', 'home', 'The Lighthouse', 174, 548, 31, 18),
  s('saltings', 'salt-mirror', 'work', 'The Tide Mirror', 70, 636, 4.5, 14),
  s('saltings', 'salt-stair', 'ruin', 'The Drowned Stair', 34, 592, -0.55, 14),
  s('saltings', 'salt-flats', 'beast', 'The Long Flats', -88, 616, 0.25, 6),
  s('saltings', 'salt-boats', 'play', 'The Boathouse', -35, 528, 2, 9),
  s('saltings', 'salt-pans', 'find', 'The Salt Pans', -74, 456, 1.3, 13),
  s('saltings', 'salt-arch', 'sight', 'The Needle\'s Eye', 290, 552, 25, 9),
  s('saltings', 'salt-dunes', 'find', 'The Walking Dunes', 405, 500, 12, 5),
  s('saltings', 'salt-wreck', 'find', 'The Wreck', 374, 592, 1.3, 9),

  // from docs/refs/regions.md
  s('saltings', 'salt-cave', 'find', 'The Sea Cave', 318, 596, 1.6, 7),
  s('saltings', 'salt-seals', 'beast', 'Seal Rock', -196, 604, 1.4, 8),
  s('saltings', 'salt-whale', 'find', 'The Whale\'s Bench', -138, 556, 1.7, 7),
  s('saltings', 'salt-yacht', 'play', 'The Sand Yacht', 432, 566, 2.4, 9),
  s('saltings', 'salt-pines', 'find', 'The Whispering Pines', 376, 446, 15, 9),
  s('saltings', 'salt-down', 'find', 'The Kite Down', 206, 440, 30, 11),
  s('saltings', 'salt-red', 'find', 'The Red Door', 122, 446, 17, 8),
  s('saltings', 'salt-creek', 'find', 'The Samphire Punt', -148, 474, 1.3, 7),

  s('drowned', 'drown-gate', 'gate', 'The Reed Door', -216, 172, 7, 5),
  s('drowned', 'drown-way', 'way', 'Drowned Cross', -276, 255, 2.4, 12),
  s('drowned', 'drown-east', 'home', 'The East Ferryman', -328, 301, 1.8, 9),
  s('drowned', 'drown-west', 'home', 'The West Ferryman', -456, 366, 1.8, 9),
  s('drowned', 'drown-lilies', 'find', 'The Lily Rooms', -284, 404, 1.2, 6),
  s('drowned', 'drown-choir', 'beast', 'The Frogs\' Choir', -382, 456, 1.2, 8),
  s('drowned', 'drown-steps', 'ruin', 'The Heron Steps', -512, 469, 1.4, 10),
  s('drowned', 'drown-lock', 'work', 'The Heron Lock', -559, 584, 2, 14),
  s('drowned', 'drown-punts', 'play', 'The Punt Landing', -442, 584, 1.3, 8),
  s('drowned', 'drown-rice', 'find', 'The Sunk Fields', -632, 450, 1.4, 14),
  s('drowned', 'drown-roof', 'find', 'The Chimney in the Water', -668, 636, 0.9, 7),
  s('drowned', 'drown-sands', 'find', 'The Bittern\'s Reeds', -243, 552, 1, 7),

  s('elderwood', 'elder-gate', 'gate', 'The Root Arch', -222, 6, 21, 5),
  s('elderwood', 'elder-way', 'way', 'Elder Cross', -372, -54, 21, 12),
  s('elderwood', 'elder-map', 'home', 'The Mapmaker\'s Camp', -476, -127, 23, 10),
  s('elderwood', 'elder-backs', 'beast', 'The Moving Hills', -616, -82, 24, 13),
  s('elderwood', 'elder-city', 'ruin', 'The Fallen City', -536, -265, 31, 26),
  s('elderwood', 'elder-face', 'sight', 'The Stone Face', -396, -270, 66, 19),
  s('elderwood', 'elder-loom', 'work', 'The Root Loom', -680, -232, 29, 16),
  s('elderwood', 'elder-towers', 'play', 'The Tower Trees', -500, -399, 44, 14),
  s('elderwood', 'elder-falls', 'find', 'The Cold Stair', -345, -388, 54, 8),
  s('elderwood', 'elder-well', 'find', 'The Green Well', -688, -423, 40, 9),
  s('elderwood', 'elder-last', 'find', 'The Last Tree', -527, -560, 58, 10),
  s('elderwood', 'elder-log', 'find', 'The Longest Log', -684, 52, 17, 10),
  s('elderwood', 'elder-vines', 'find', 'The Vine Hall', -552, 142, 11, 10),

  s('whitecap', 'cap-gate', 'gate', 'The Cold Door', -38, -230, 28, 5),
  s('whitecap', 'cap-way', 'way', 'Snow Cross', -29, -396, 58, 12),
  s('whitecap', 'cap-cabin', 'play', 'The Hot Cabin', 84, -446, 62, 11),
  s('whitecap', 'cap-tarn', 'play', 'The Frozen Tarn', 30, -462, 57.4, 8),
  s('whitecap', 'cap-ring', 'work', 'The Orrery', -104, -668, 142, 15),
  s('whitecap', 'cap-star', 'home', 'The Stargazer\'s House', 171, -676, 92, 11),
  s('whitecap', 'cap-ice', 'ruin', 'The Ice Rooms', 246, -592, 80, 11),
  s('whitecap', 'cap-firs', 'beast', 'The White Firs', -183, -432, 66, 12),
  s('whitecap', 'cap-slope', 'find', 'The Long Slide', -114, -606, 124, 9),
  s('whitecap', 'cap-hare', 'find', 'The Hare\'s Dance', -373, -632, 84, 9),
  s('whitecap', 'cap-blue', 'find', 'The Blue Crack', -281, -648, 88, 8),

  s('heath', 'heath-gate', 'gate', 'The Wind Gap', 202, -198, 38, 5),
  s('heath', 'heath-way', 'way', 'Heath Cross', 340, -246, 41, 12),
  s('heath', 'heath-fold', 'home', 'The Empty Fold', 440, -225, 43, 12),
  s('heath', 'heath-harp', 'work', 'The Wind Harp', 616, -333, 74, 15),
  s('heath', 'heath-vanes', 'ruin', 'The Vanes', 528, -428, 62, 14),
  s('heath', 'heath-sheep', 'beast', 'The Drifting Flock', 596, -199, 47, 13),
  s('heath', 'heath-bog', 'find', 'The Cotton Pools', 388, -345, 50.5, 9),
  s('heath', 'heath-tor', 'sight', 'The Old Tor', 692, -572, 92, 10),
  s('heath', 'heath-kites', 'play', 'Kite Ridge', 384, -492, 66, 12),
  s('heath', 'heath-top', 'find', 'The Shepherd\'s Chair', 556, -648, 84, 9),
  s('heath', 'heath-row', 'find', 'The Leaning Row', 700, -105, 44, 10),
  s('heath', 'heath-bees', 'find', 'The Bee Walls', 504, -88, 38, 10),

  s('amber', 'amber-gate', 'gate', 'The Red Door', 224, 142, 17, 5),
  s('amber', 'amber-way', 'way', 'Amber Cross', 348, 198, 21, 12),
  s('amber', 'amber-pots', 'home', 'The Potter\'s Yard', 448, 262, 21, 13),
  s('amber', 'amber-fox', 'sight', 'The Giant Fox', 548, 125, 52, 14),
  s('amber', 'amber-kiln', 'work', 'The Great Kiln', 624, 420, 27, 17),
  s('amber', 'amber-canyon', 'ruin', 'The Painted Canyon', 648, 204, 21, 7),
  s('amber', 'amber-pools', 'play', 'The Hot Pools', 396, 328, 15, 12),
  s('amber', 'amber-ash', 'beast', 'The Warm Ash', 512, 424, 18, 11),
  s('amber', 'amber-figs', 'find', 'The Fig Walls', 352, 88, 29, 11),
  s('amber', 'amber-mesa', 'find', 'The Table', 716, 333, 54, 12),
  s('amber', 'amber-beach', 'find', 'The Red Beach', 594, 600, 1.6, 8),
]
export const site = (id: string) => SITES.find(q => q.id === id)!
const at = (id: string): V2 => { const q = site(id); return [q.x, q.z] }

export interface Road { id: string; /** runs through the rim: the hills are cut to let it by */ pass?: LandId; pts: readonly V2[] }
/** Each pass leaves a path of the valley. A ring road ties the lands together, and no land lies behind another. */
export const ROADS: readonly Road[] = [
  { id: 'pass-salt', pass: 'saltings', pts: [[121, 169], [120, 182], [113, 197], [95, 205], [75, 212], [60, 225], at('salt-gate'), [57, 288], at('salt-way')] },
  { id: 'pass-drown', pass: 'drowned', pts: [[-174, 122], [-196, 148], at('drown-gate'), [-234, 208], at('drown-way')] },
  { id: 'pass-elder', pass: 'elderwood', pts: [[-136, 22], [-153, 20], [-172, 21], [-190, 22.5], [-207, 16], at('elder-gate'), [-254, -6], [-292, -20], [-315, -38], [-325, -64], [-340.5, -77.5], at('elder-way')] },
  { id: 'pass-cap', pass: 'whitecap', pts: [[-47, -173], [-56, -189], [-53, -207], at('cap-gate'), [-4, -246], [-8, -284], [-44, -320], [-52, -364], at('cap-way')] },
  { id: 'pass-heath', pass: 'heath', pts: [[116, -170], [142, -188], [172, -198], at('heath-gate'), [234, -200], [276, -220], at('heath-way')] },
  { id: 'pass-amber', pass: 'amber', pts: [[147, 63.5], [161, 70], [181, 78], [200, 91], [213, 114], at('amber-gate'), [260, 151], at('amber-way')] },

  { id: 'salt-light', pts: [at('salt-way'), [93, 370], [92, 392], [106, 412], [103, 436], [114, 458], [112, 480], [131, 494], [146, 514], [154, 528], [160, 541], [164, 550.5], [170, 554.6], [177, 554.4]] },
  { id: 'salt-cliff', pts: [[177, 554.4], [186, 551], [203, 545], [231, 540], at('salt-arch'), [331, 524], [365, 500], at('salt-dunes')] },
  { id: 'salt-wreck', pts: [at('salt-dunes'), [399, 552], at('salt-wreck')] },
  { id: 'salt-shore', pts: [at('salt-way'), [48, 388], [12, 420], [-30, 432], at('salt-pans'), [-58, 496], at('salt-boats'), [-19, 564], at('salt-stair'), [54, 616], at('salt-mirror')] },
  { id: 'salt-edge', pts: [[231, 540], [223, 551], [219, 561], [221.5, 568.5], [228.6, 572]] },
  { id: 'salt-red', pts: [[106, 412], [113, 430], at('salt-red'), [142, 443], [160, 455], [180, 447], at('salt-down'), [226, 434], [238, 452], [232, 486], [262, 520], at('salt-arch')] },
  { id: 'salt-pines', pts: [at('salt-dunes'), [396, 474], at('salt-pines')] },
  { id: 'salt-yacht', pts: [at('salt-wreck'), [402, 584], at('salt-yacht')] },
  { id: 'salt-cave', pts: [at('salt-wreck'), [346, 600], at('salt-cave')] },
  { id: 'salt-creek', pts: [at('salt-pans'), [-112, 474], at('salt-creek'), [-158, 516], at('salt-whale'), [-166, 582], at('salt-seals')] },
  { id: 'salt-flats', pts: [at('salt-boats'), [-61, 572], at('salt-flats')] },
  { id: 'salt-drown', pts: [at('salt-pans'), [-133, 432], [-195, 400], [-239, 380], at('drown-lilies'), [-288, 336], [-267, 280], at('drown-way')] },
  { id: 'drown-east', pts: [at('drown-way'), at('drown-east')] },
  { id: 'drown-reeds', pts: [at('drown-lilies'), [-278, 476], at('drown-sands')] },
  { id: 'drown-choir', pts: [at('drown-lilies'), [-332, 444], at('drown-choir'), [-405, 520], at('drown-punts'), [-507, 608], at('drown-lock')] },
  { id: 'drown-west', pts: [at('drown-lock'), [-516, 516], at('drown-steps'), [-484, 416], at('drown-west')] },
  { id: 'drown-rice', pts: [at('drown-steps'), [-576, 457], at('drown-rice')] },
  { id: 'drown-roof', pts: [at('drown-lock'), [-616, 599], at('drown-roof')] },
  { id: 'drown-elder', pts: [at('drown-west'), [-488, 323], [-476, 255], [-504, 196], at('elder-vines')] },
  { id: 'elder-log', pts: [at('elder-vines'), [-624, 108], at('elder-log'), [-656, -20], at('elder-backs')] },
  { id: 'elder-map', pts: [at('elder-way'), [-424, -92], at('elder-map'), [-540, -100], at('elder-backs')] },
  { id: 'elder-gorge', pts: [[-528, -101.5], [-530, -122], [-541, -148], [-549, -165], [-573, -191], [-592, -214], [-600, -236]] },
  { id: 'elder-city', pts: [at('elder-map'), [-520, -196], [-536, -225], [-536, -235], [-568, -237], [-644, -233], at('elder-loom')] },
  { id: 'elder-well', pts: [at('elder-loom'), [-716, -330], at('elder-well'), [-588, -412], at('elder-towers')] },
  { id: 'elder-north', pts: [[-568, -237], [-574, -261], [-570, -283], [-542, -301], at('elder-towers'), [-440, -367], [-380, -361], at('elder-falls'), [-296, -412], [-238, -404], at('cap-firs')] },
  { id: 'elder-face', pts: [[-542, -301], [-500, -299], [-436, -308], [-392, -306], [-362, -286], [-372, -262]] },
  { id: 'cap-west', pts: [at('cap-firs'), [-130, -404], [-79, -408], at('cap-way')] },
  { id: 'cap-ring', pts: [at('cap-firs'), [-214, -520], [-216, -604], [-187, -688], [-131, -736], [-65, -732], [-49, -672], [-77, -636], at('cap-ring')] },
  { id: 'cap-blue', pts: [[-216, -604], at('cap-blue'), [-331, -656], at('cap-hare')] },
  { id: 'elder-last', pts: [at('elder-towers'), [-528, -466], at('elder-last')] },
  { id: 'cap-east', pts: [at('cap-way'), [6, -410], [34, -424], [62, -432], at('cap-cabin'), [92, -494], [107, -560]] },
  { id: 'cap-slide', pts: [at('cap-ring'), [-124, -656], [-134, -634], at('cap-slope')] },
  { id: 'cap-star', pts: [[107, -560], [131, -628], at('cap-star'), [218, -648], at('cap-ice')] },
  { id: 'cap-heath', pts: [at('cap-ice'), [295, -552], [343, -532], at('heath-kites'), [391, -408], at('heath-bog'), [356, -291], at('heath-way')] },
  { id: 'heath-fold', pts: [at('heath-way'), [388, -231], at('heath-fold'), [524, -220], at('heath-sheep')] },
  { id: 'heath-harp', pts: [at('heath-fold'), [528, -277], [584, -295], at('heath-harp')] },
  { id: 'heath-vanes', pts: [at('heath-bog'), [456, -395], at('heath-vanes'), [584, -403], [624, -374], at('heath-harp')] },
  { id: 'heath-tor', pts: [at('heath-vanes'), [604, -480], [640, -537], at('heath-tor'), [624, -601], at('heath-top')] },
  { id: 'heath-bees', pts: [at('heath-fold'), [472, -179], [496, -132], at('heath-bees'), [472, -26], [416, 37], at('amber-figs')] },
  { id: 'heath-row', pts: [at('heath-sheep'), [668, -156], at('heath-row')] },
  { id: 'amber-figs', pts: [at('amber-way'), [328, 146], at('amber-figs')] },
  { id: 'amber-pots', pts: [at('amber-way'), [396, 226], at('amber-pots'), [536, 279], [604, 270], [636, 245], at('amber-canyon'), [656, 161], [636, 117], [592, 98], at('amber-fox')] },
  { id: 'amber-mesa', pts: [[629, 254], [640, 306], [656, 342], [696, 360], at('amber-mesa')] },
  { id: 'amber-kiln', pts: [at('amber-pots'), [436, 302], at('amber-pools'), [444, 378], at('amber-ash'), [572, 431], at('amber-kiln')] },
  { id: 'amber-beach', pts: [at('amber-ash'), [524, 484], [548, 543], at('amber-beach')] },
  { id: 'salt-amber', pts: [at('salt-dunes'), [414, 432], [416, 381], at('amber-pools')] },
]
/** Snow Cross: three ways down the Long Slide, and the chair up it. `half` is half the groomed width in metres. Heights run from the site 'cap-slope' down to the run-out by the hamlet. */
export interface Run { id: 'blue' | 'red' | 'black'; half: number; pts: readonly V2[] }
export const RUNS: readonly Run[] = [
  { id: 'blue', half: 9, pts: [[-114, -606], [-142, -603], [-176, -578], [-190, -540], [-168, -506], [-126, -492], [-96, -470], [-68, -440], [-44, -424]] },
  { id: 'red', half: 7, pts: [[-114, -606], [-94, -594], [-68, -568], [-60, -532], [-49, -497], [-48, -458], [-44, -424]] },
  { id: 'black', half: 6, pts: [[-114, -606], [-74, -613], [-32, -602], [0, -570], [8, -532], [-4, -496], [-30, -458], [-44, -424]] },
]
export const runCurves: V2[][] = RUNS.map(r => curve(r.pts))
/** The chair: middle of the lower and of the upper station. */
export const CHAIR = { low: [-78, -424] as V2, top: [-120, -594] as V2 }
/** The frozen tarn: level ice, `r` metres to the shore, more or less. */
export const TARN = { x: 30, z: -462, r: 29, y: 57.4 }
export const tarnAt = (x: number, z: number) => { const dx = x - TARN.x, dz = z - TARN.z; if (dx * dx + dz * dz > 2500) return -50; const a = Math.atan2(dz, dx); return TARN.r + 2.6 * Math.sin(a * 2 + 0.7) + 1.5 * Math.sin(a * 3 + 2) + 0.8 * Math.sin(a * 5) - Math.hypot(dx, dz) }
/** Metres inside the groomed edge of the nearest run (negative outside, -99 far off), and which. */
export function runAt(x: number, z: number, o?: { run: number; /** 0..1 of the way down */ t: number }) {
  if (x < -240 || x > 60 || z < -660 || z > -385) return -99; let m = -99
  runCurves.forEach((c, r) => { let d2 = 1e9, bi = 0; for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], dx = c[i][0] - ax, dz = c[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < d2) { d2 = d; bi = i - 1 + t } } const v = RUNS[r].half - Math.sqrt(d2); if (v > m) { m = v; if (o) { o.run = r; o.t = bi / (c.length - 1) } } }); return m
}
/** The district of Snow Cross, pass and all: a bank of drifted snow with firs on it goes all the way round (tools/wide.mjs, soil.ts), and opens only where a road leaves. */
const CROSS: V2[] = curve([[24, -215], [30, -290], [46, -350], [60, -398], [76, -430], [76, -458], [70, -490], [46, -514], [36, -560], [20, -606], [-30, -627], [-88, -627], [-130, -631], [-168, -638], [-206, -636], [-238, -608], [-242, -545], [-226, -496], [-186, -468], [-150, -440], [-125, -404], [-108, -368], [-88, -335], [-75, -285], [-75, -215], [24, -215]], 9)
/** Metres inside the line round Snow Cross; negative outside, and -99 far off. */
export function crossAt(x: number, z: number) {
  if (x < -300 || x > 135 || z < -695 || z > -205) return -99; let d2 = 1e9, inside = false
  for (let i = 1; i < CROSS.length; i++) { const [ax, az] = CROSS[i - 1], [bx, bz] = CROSS[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < d2) d2 = d; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside }
  return inside ? Math.sqrt(d2) : -Math.sqrt(d2)
}
export const roadCurves: V2[][] = ROADS.map(r => curve(r.pts))

/** Running water. The surface falls from `from` to `to` and never climbs. */
export interface Stream { id: string; pts: readonly V2[]; /** half its width */ w: number; from: number; to: number; /** metres deep */ deep: number }
export const STREAMS: readonly Stream[] = [
  // the lake's river goes on from the edge of the valley and winds through the marsh, as the Cuckmere does
  { id: 'river', w: 7, from: 0, to: 0, deep: 2.4, pts: [[20, 220], [27, 268], [35, 316], [16, 356], [-5, 388], [5, 424], [35, 440], [39, 476], [5, 496], [0, 532], [22, 560], [6, 616], [-15, 684], [-21, 768]] },
  { id: 'old-arm', w: 8, from: 0, to: 0, deep: 1.6, pts: [[-5, 388], [-56, 396], [-111, 388], [-158, 356], [-199, 332], [-235, 340], [-272, 356], [-312, 376], [-337, 356], [-388, 347], [-404, 394], [-405, 448], [-459, 504], [-495, 552], [-485, 636], [-515, 700], [-519, 768]] },
  // the snow's two waters
  { id: 'heath-water', w: 4.5, from: 78, to: 30, deep: 1.1, pts: [[142, -552], [189, -536], [248, -512], [304, -488], [330, -436], [347, -380], [352, -329], [412, -313], [476, -302], [512, -261], [480, -198], [404, -157], [336, -134], [268, -123], [222, -140]] },
  { id: 'elder-water', w: 3.5, from: 70, to: 0, deep: 0.9, pts: [[-256, -568], [-312, -528], [-346, -468], [-381, -416], [-436, -391], [-444, -348], [-480, -316], [-584, -314], [-620, -289], [-604, -211], [-552, -158], [-536, -81], [-552, -11], [-604, 42], [-616, 96], [-580, 178], [-584, 239], [-552, 301], [-540, 355], [-496, 396], [-424, 389], [-404, 394]] },
]
/** Standing water: x, z, radius across, radius along, surface. */
export interface Pool { id: string; x: number; z: number; rx: number; rz: number; level: number; deep: number; ice?: true; hot?: true }
export const POOLS: readonly Pool[] = [
  { id: 'tarn', x: 133, z: -584, rx: 41, rz: 30, level: 79, deep: 3, ice: true },
  { id: 'dew', x: 238, z: 408, rx: 7, rz: 6, level: 29.2, deep: 0.8 },
  { id: 'stillwater', x: -392, z: 339, rx: 38, rz: 51, level: 0, deep: 2.2 },
  { id: 'lilies', x: -307, z: 408, rx: 23, rz: 27, level: 0, deep: 1.2 },
  { id: 'choir', x: -373, z: 488, rx: 21, rz: 18, level: 0, deep: 0.9 },
  { id: 'lock', x: -600, z: 550, rx: 39, rz: 33, level: 0, deep: 1.8 },
  { id: 'well', x: -720, z: -449, rx: 17, rz: 15, level: 38.6, deep: 4 },
  { id: 'cotton-a', x: 428, z: -375, rx: 18, rz: 11, level: 47.7, deep: 0.8 },
  { id: 'cotton-b', x: 416, z: -334, rx: 12, rz: 15, level: 47.4, deep: 0.8 },
  { id: 'hot-a', x: 368, z: 340, rx: 14, rz: 11, level: 13.6, deep: 0.9, hot: true },
  { id: 'hot-b', x: 356, z: 305, rx: 11, rz: 12, level: 14.6, deep: 0.9, hot: true },
  { id: 'hot-c', x: 420, z: 358, rx: 9, rz: 9, level: 14.2, deep: 0.8, hot: true },
]
/** z of the shoreline; the sea lies south of it. */
const SHORE: readonly V2[] = [[-784, 697], [-641, 688], [-509, 680], [-358, 648], [-241, 624], [-140, 592], [-69, 580], [-14, 568], [55, 572], [109, 600], [155, 616], [211, 604], [269, 620], [317, 600], [360, 608], [433, 592], [523, 616], [611, 628], [784, 681]]
const shore = curve(SHORE, 8)
export function shoreZ(x: number) {
  if (x <= shore[0][0]) return shore[0][1]
  let a = 0, b = shore.length - 1; if (x >= shore[b][0]) return shore[b][1]
  while (b - a > 1) { const m = (a + b) >> 1; if (shore[m][0] <= x) a = m; else b = m }
  const t = (x - shore[a][0]) / (shore[b][0] - shore[a][0] || 1); return shore[a][1] + (shore[b][1] - shore[a][1]) * t
}
/** The white cliffs: the line their face follows, land on the left as it runs. It turns the headland's corner, so the Tide Mirror looks at chalk too. Buttresses and coves are in the line itself. */
const FACE = curve([[111, 504], [119, 540], [130, 574], [148, 596], [177, 602], [204, 590], [222, 594], [233, 586], [236, 570], [250, 562], [268, 568], [280, 590], [288, 611], [304, 604], [320, 584], [341, 576], [352, 556], [355, 536]], 1.5)
export const CHALK: readonly V2[] = FACE.map(([x, z], i) => {
  const a = FACE[Math.max(0, i - 1)], b = FACE[Math.min(FACE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = smooth(0, 14, i) * smooth(0, 14, FACE.length - 1 - i)
  const out = e * ((fbm(i * 0.055 + 3, 4.5, 2) - 0.5) * 11 + (noise(i * 0.21, 8.5) - 0.5) * 2.6); return [x - (b[1] - a[1]) / l * out, z + (b[0] - a[0]) / l * out]
})
export const CHALK_LEN = CHALK.length - 1
/** 0 at either end of the cliffs, 1 where they stand to their full height; s counts points of CHALK. */
export const chalkEnds = (s: number) => smooth(0, 20, s) * smooth(0, 20, CHALK_LEN - s)
/** How far in front of the cliff's face a place lies (behind it, on the turf: below 0) and where along it, as [d, s]. Beyond `reach` metres d is ±99. */
export function chalkAt(x: number, z: number, out: [number, number] = [0, 0], reach = 64): [number, number] {
  out[0] = -99; out[1] = 0; if (x < 70 || x > 440 || z < 430 || z > 690) return out
  let best = reach * reach, side = -1
  for (let i = 0; i < CHALK_LEN; i++) { const a = CHALK[i], b = CHALK[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)), ex = x - a[0] - dx * t, ez = z - a[1] - dz * t, d = ex * ex + ez * ez; if (d < best) { best = d; out[1] = i + t; side = dx * ez - dz * ex > 0 ? 1 : -1; out[0] = side * Math.sqrt(d) } }
  return out
}
/** The walking dunes: how high the sand lies here, 0 in a hollow .. 1 on a crest. The sea wind pushes them north-east: a long bare slope behind, a steep one ahead. */
export function duneForm(x: number, z: number) { const v = ((x * 0.8 - z * 0.6) + 20 * fbm(x * 0.021, z * 0.021, 2)) / 31, f = v - Math.floor(v); return f < 0.74 ? Math.pow(f / 0.74, 1.5) : 1 - smooth(0.74, 0.99, f) }
/** The slope with the chalk giant (giant.ts): its middle, and the way its drawing runs along the slope. Uphill lies to the left of that. tools/wide.mjs smooths it into one even face. */
export const GIANT = { x: 122, z: 313, yaw: 0.842, low: 7.5, rise: 0.53 }
/** Where the road over the downs has worn itself down between banks: x, z, half the length. */
export const HOLLOWS: readonly (readonly [number, number, number])[] = [[168, 453, 19], [241, 470, 19]]
/** The cheese cellar behind the red door: middle of its doorstep, the way it looks, its floor (tools/wide.mjs cuts it into the bank). */
export const CELLAR = { x: 133.5, z: 434.5, yaw: -1.2, floor: 18.1 }
/** Field walls on the downs. They stop of themselves at roads, sites and the cliff's edge. */
export const WALLS: readonly (readonly V2[])[] = [
  [[66, 362], [72, 372], [80, 383], [80, 398]],
  [[148, 364], [158, 366], [184, 378], [214, 380], [246, 388], [278, 402], [304, 424]],
  [[180, 407], [184, 430], [178, 452], [182, 478], [196, 502], [200, 528]],
  [[278, 402], [270, 428], [272, 458], [262, 484], [266, 512], [252, 530]],
  [[181, 410], [158, 416], [140, 430], [137, 456], [144, 478], [158, 496], [178, 508]],
  [[202, 520], [212, 511], [224, 508], [248, 514], [266, 508]],
  [[304, 424], [318, 452], [314, 484], [330, 508]],
  [[96, 430], [90, 452], [100, 476], [112, 492]],
]
/** The painted canyon, cut into the red table. */
export const CANYON: readonly V2[] = [[636, 57], [636, 117], [656, 161], [648, 204], [636, 245], [604, 270], [552, 279]]

/** The Cold Door on the pass to Snow Cross. While it is snowed shut nobody goes through the drift it lies in, three metres deep and from the edge of the embankment to the rock (canGo): a wall alone lets out whoever pushes long enough. No wider than the snow one sees (whitehare.ts). */
export const DOOR = { x: -38, z: -230, yaw: 2.24 }, coldDoor = { shut: false }
const DS = Math.sin(DOOR.yaw), DC = Math.cos(DOOR.yaw)
/** Metres past the door, towards the snow. */
export const pastDoor = (x: number, z: number) => (x - DOOR.x) * DS + (z - DOOR.z) * DC
export const inDoorway = (x: number, z: number) => { const v = pastDoor(x, z); const u = (x - DOOR.x) * DC - (z - DOOR.z) * DS; return v > -0.3 && v < 3 && u > -7 && u < 14 }
