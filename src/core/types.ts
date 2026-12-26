/** CONTRACTS. Every workstream codes against this file. Change it only additively, in its own commit. */
import type * as THREE from 'three'
import type { Emitter } from './events.ts'
import type { SharedUniforms } from './uniforms.ts'

export type Quality = 'low' | 'medium' | 'high'
export type SpaceId = 'world' | 'house'

/** Solid thing the player cannot walk through. y range optional (defaults to infinitely tall). */
export type Collider =
  | { kind: 'circle'; x: number; z: number; r: number; y0?: number; y1?: number; /** part of a puzzle or a boundary: paws never catch its edge, and nobody stands on it */ noClimb?: boolean; /** a railing: holds higher than it looks */ rail?: boolean; /** one of several that make up one thing, a sofa's arm: nobody is led round it by itself */ part?: true; /** a lookout's railing: the height one sees; past it only under an open umbrella */ hop?: number; /** height of its upper surface at a place, for things that are not level on top; critters/tops.ts makes one from a model */ top?: (x: number, z: number) => number }
  | { kind: 'box'; x: number; z: number; hx: number; hz: number; yaw?: number; y0?: number; y1?: number; noClimb?: boolean; /** a railing: holds higher than it looks */ rail?: boolean; /** one of several that make up one thing, a sofa's arm: nobody is led round it by itself */ part?: true; /** a lookout's railing: the height one sees; past it only under an open umbrella */ hop?: number; top?: (x: number, z: number) => number }

/** A place the player can stand in: the outdoor valley, or the inside of the house. */
export interface Space {
  id: SpaceId
  scene: THREE.Scene
  /** Rock the lens must not stand in, where the hero is inside a hill (src/through). */ stone?(x: number, y: number, z: number): boolean
  /** Puts the lens clear of that rock. */ open?(p: THREE.Vector3): void
  /** Highest walkable surface at or just below y + 0.6 (terrain, bridges, piers, floors). */
  groundAt(x: number, z: number, y?: number): number
  /** Swimmable water surface, or -Infinity. */
  waterAt(x: number, z: number): number
  colliders: Set<Collider>
  /** Extra walkable surfaces: return a height, or -Infinity when not over it. */
  platforms: Set<(x: number, z: number) => number>
  /** Inside stone that is no collider (mountains), or beyond the edge of the world: no place to be set down in. Changes nothing. */
  shut?: (x: number, y: number, z: number) => boolean
  /** Clamp a position to the playable area, in place. */
  clamp(p: THREE.Vector3): void
}

/** Something the player can walk up to and use. The nearest one in range gets the prompt. */
export interface Interactable {
  space: SpaceId
  position: THREE.Vector3
  /** false: the player does not turn to `position` when using it */ turn?: false
  radius: number
  /** Verb phrase, e.g. "Pick chanterelle". Return null to hide right now. */
  prompt(): string | null
  /** 0 or undefined = tap. Otherwise seconds to hold. */
  hold?: number
  /** While true the prompt only tells something: no key is shown with it, and none does anything. */
  tells?(): boolean
  /** Higher wins over closer. Default 0. */
  priority?: number
  /** It grows wild: the thing a job is waiting for goes before it (core/interact.ts). */
  wild?: boolean
  interact(): void
}

export type ItemCategory = 'fruit' | 'nut' | 'mushroom' | 'flower' | 'crop' | 'material' | 'gem' | 'seed' | 'jewelry' | 'furniture' | 'decor' | 'keepsake' | 'fish' | 'baked'
export interface ItemDef {
  id: string
  name: string
  category: ItemCategory
  /** Dry, warm, brief. Written for grown-ups. */
  desc: string
  /** Base sale price in petals (the currency). 0 = cannot be sold. */
  value: number
  /** a thing you made yourself: said in the bag in place of where it was first found */ made?: string
  rarity: 0 | 1 | 2 | 3
  color: string
  /** Builds a new model, ~1 unit on its longest side unless it is furniture (real metres), origin at the bottom centre. */
  build?: () => THREE.Object3D
  /** What it grows into when planted. */
  growsInto?: string
  tags?: string[]
}

export interface PlayerApi {
  readonly position: THREE.Vector3
  readonly velocity: THREE.Vector3
  yaw: number
  readonly object: THREE.Object3D
  readonly state: 'idle' | 'walk' | 'run' | 'jump' | 'glide' | 'swim' | 'action' | 'sit'
  /** warm gusts left in this glide (run, in the air) */ readonly gusts?: number
  teleport(x: number, z: number, yaw?: number, /** the highest floor at or below this, where there are several */ y?: number): void
  /** Plays a one-shot body animation. Resolves at its contact moment (when the fruit leaves the branch, the soil turns). */
  act(kind: 'blow' | 'pick' | 'pluck' | 'dig' | 'water' | 'shake' | 'mine' | 'place' | 'eat' | 'wave' | 'cheer' | 'craft' | 'strike' | 'push' | 'pull' | 'crank' | /** the umbrella opens and takes them up out of the picture, 0.95 s; resolves when the feet are off the ground */ 'lift' | /** down the last metre and a half under it; resolves on touching the ground */ 'land', at?: THREE.Vector3): Promise<void>
  /** Sits down on `at` facing `yaw`: walks round to the front, turns its back to the seat and lowers itself. From further than 3 m it is simply there. */
  /** `back`: the seat has a backrest, so the tail comes round the hip and lies beside the lap */ sit(at: THREE.Vector3, yaw: number, back?: boolean): void
  /** Something has hold of the player: a basket, a swing, a boat. Until it lets go (null) it alone says where they are, every frame; walking, falling and bumping are off.
   *  `leave`: the speed they go off with. A teleport ends it as well. */
  /** Something underfoot gives and throws them up at this speed, m/s: 12 is about four and a half metres. */
  spring(up: number): void
  carry(c: Carry | null, leave?: THREE.Vector3): void
  readonly carried: Carry | null
  /** Something long is carried under the right arm: called every frame after the body has moved, with the world matrix of the crook of the arm (+z the way they face, y up, not scaled). Long things run along z; their underside rests at y = 0, and the paw holds them there. */ underArm?: ((crook: THREE.Matrix4) => void) | null
  /** Turns on the spot to look at something, and stays so for the act that follows. interact.ts does this for everything that is used. */ turnTo(at: { x: number; z: number }): void
  look: CritterLook
  setLook(l: CritterLook): void
}
export interface Sport {
  kind: 'ski' | 'board' | 'skate' | 'lift'
  /** -1 a hard right turn .. 1 a hard left one */ lean?: number; /** 0 .. 1 how fast, for the wind and for folding up small */ pace?: number
  /** skis: 0 .. 1 tips together to brake */ plough?: number; /** 0 .. 1 off the ground, legs drawn up */ air?: number; /** board, in the air: 0 .. 1 the back paw on its edge */ grab?: number
  /** 0 .. 1, once through in about 2.6 s: over, sitting in the snow, up and shaken off. Leave it out when nobody is falling. */ tumble?: number
  /** skates, each 0 .. 1: pushing off by turns; on one leg; turning on the spot (turn the yaw yourself); arms going like windmills */ stride?: number; glide?: number; spin?: number; wobble?: number
  /** 0 .. 1 stepping into it, left foot, then right, in about 2.4 s; run it backwards to take it off. Left out: it is on. */ don?: number
  /** on the lift: what hangs from the feet */ gear?: 'ski' | 'board' | null; /** no poles on skis */ bare?: boolean; /** two colours of the skis, the board, the laces */ paint?: [string, string]
}
export interface Carry {
  /** Writes the place of the feet (sitting: of the seat) into p and returns the way they face. Called once a frame, before the camera. */ at(dt: number, p: THREE.Vector3): number
  sit?: boolean; /** walking pace shown by the legs */ speed?: number; /** radians, leaning back is positive */ tilt?: number
  /** In bed: stretched out (with `tilt` near a quarter turn), paws on the tummy, tail round the hip; `asleep` 0 awake .. 1 eyes shut, slow breath. */ lie?: boolean; asleep?: number
  /** Leaning into something heavy, 0 .. 1: bent from the hips, knees low, head up; `hands` are then two points on it in front of the chest. Not together with `tilt`. */ push?: number
  /** Up in the air: the camera pays no heed to trees and walls. */ air?: boolean
  /** World points the paws hold on to, left and right. */ hands?: [THREE.Vector3 | null, THREE.Vector3 | null] | null; /** The way the handle runs that each of them holds, in the world: the paw lies across it and closes round it, and `hands` is then the middle of the handle there. Left out: an open paw. */ bars?: [THREE.Vector3 | null, THREE.Vector3 | null] | null; /** sitting: -1 legs tucked back .. 1 stretched out */ kick?: number
  /** With the steady camera (settings.calmCamera) the lens keeps to this point instead of riding along: what it looks at, how far off, and from how high (radians). It has to move evenly by itself, or not at all.
   *  `yaw`: the side it looks from; the view then cuts there instead of gliding. */ eye?: { at: THREE.Vector3; dist: number; pitch: number; yaw?: number; /** also without the steady camera: for what moves fast */ always?: boolean; /** what stands between opens, as on foot (critters/veil.ts): 1, or more for a wider opening. Not in a boat, it would open her side */ see?: number }
  /** On skis, a board, skates or the chairlift: how they stand just now, read every frame; the gear comes with it (src/critters/snow.ts). `at` gives the snow under their feet; on the lift, the seat. */ sport?: Sport
  /** It ended, by whatever way. */ off?(): void
}
export type Species = 'redpanda' | 'fox' | 'bunny' | 'otter' | 'hedgehog' | 'badger' | 'mouse' | 'squirrel' | 'frog' | 'owl' | 'deer' | 'cat' /** the keepers of the wide country; nobody else, and not for the player's own mirror */ | Keeper
export type Keeper = 'puffin' | 'sloth' | 'beaver' | 'cow' | 'koala' | 'bear'
export interface CritterLook {
  species: Species
  base: string; belly: string; accent: string; eyes: string
  /** 0.8 .. 1.2 */ size: number
  /** 0 .. 1 */ fluff: number
  hat?: string; scarf?: string; necklace?: string; /** jewelry, one piece for each place (src/shop/jewelry): always a new array, never the old one changed */ jewels?: string[]; glasses?: string; bag?: string; /** knitted mittens: red, blue, green, cream, plum */ mittens?: string; /** the keepers' own clothes: oilskin, compass, shawl, apron, blanket (src/critters/garb.ts) */ coat?: string
  /** 'patchwork' umbrella or 'leaf'; a species default when unset */ glider?: string
}
/** A posable critter body (player and villagers alike). */
export interface CritterRig {
  root: THREE.Group
  /** Call every frame. speed in m/s drives the gait. */
  update(dt: number, s: { speed: number; grounded: boolean; swimming?: boolean; gliding?: boolean; turn?: number }): void
  act(kind: string): Promise<void>
  mood(m: 'neutral' | 'happy' | 'surprised' | 'sad' | 'sleepy' | 'smug'): void
  talk(on: boolean): void
  lookAt(p: THREE.Vector3 | null): void
  setLook(l: CritterLook): void
  /** Metres from feet to top of the head. */
  height: number
}

export interface InputApi {
  /** Movement on the ground plane relative to the camera, each -1..1. */
  move: { x: number; y: number }
  down(a: Action): boolean
  /** True only on the frame it was pressed. */
  pressed(a: Action): boolean
  /** While any lock is held the player does not move. Returns an unlock function. */
  lock(reason: string): () => void
  readonly locked: boolean
  /** Test hook: hold or release an action. */
  simulate(a: Action, on: boolean): void
}
export type Action = 'forward' | 'back' | 'left' | 'right' | 'run' | 'jump' | 'interact' | 'secondary' | 'inventory' | 'map' | 'journal' | 'rotate' | 'cancel' | 'photo' | 'recentre'

export interface CameraApi {
  readonly camera: THREE.PerspectiveCamera
  yaw: number; pitch: number; distance: number
  /** Cinematic framing (dialogue, crafting). Pass null to return to the player. */
  focus(f: { position: THREE.Vector3; target: THREE.Vector3; fov?: number; /** metres that are sharp, when that is not the target */ sharp?: number; /** how soft the rest is, 0..1, default 1 */ soft?: number } | null): void
  /** true while such a picture is up: whatever the player only carries stays out of it */
  readonly framed?: boolean
}

export interface InventoryApi {
  count(id: string): number
  add(id: string, n?: number, from?: THREE.Vector3): void
  remove(id: string, n?: number): boolean
  all(): { id: string; n: number }[]
  petals: number
}
export interface ItemsApi {
  register(defs: ItemDef[]): void
  /** Ids starting with `prefix` are made on demand (crafted things whose id encodes how they were made). */
  family(prefix: string, make: (id: string) => ItemDef | null): void
  get(id: string): ItemDef
  has(id: string): boolean
  list(cat?: ItemCategory): ItemDef[]
  /** Fresh model of the item; a tinted pebble if it has no builder. */
  model(id: string): THREE.Object3D
  /** Transparent PNG data URL rendered from the real 3D model. Cached. */
  icon(id: string): string
  /** The thing looks different now: its picture is made again when next asked for. */
  redraw(id: string): void
}

export interface PanelSpec { id: string; title: string; element: HTMLElement; onClose?: () => void; width?: 'narrow' | 'wide' | 'full'; side?: 'left' | 'right' | 'center'; /** Sees each key press first, while the panel is open. Return true to keep it. */ keys?: (e: KeyboardEvent) => boolean }
export interface DialogueLine { who: string; text: string; mood?: Parameters<CritterRig['mood']>[0] }
export interface UiApi {
  root: HTMLElement
  /** `title` makes it a larger notice with a heading, for something learnt; `icon` may then be any item id, shown as a picture. */
  toast(msg: string, o?: { icon?: string; kind?: 'item' | 'info' | 'good' | 'warn'; title?: string }): void
  /** Big centred title card, for discoveries. */
  banner(title: string, sub?: string): void
  open(p: PanelSpec): void
  close(id?: string): void
  readonly openPanel: string | null
  /** Resolves with the index of the chosen option (or 0). */
  /** Resolves with the answer's place. With `leave` the talk may be broken off at any point by Esc, B on a pad or the button on the box: then it is -1, and saying goodbye is the caller's part. Without it Esc hurries on to the end or the question. */
  dialogue(lines: DialogueLine[], choices?: string[], opts?: { leave?: boolean }): Promise<number>
  /** Adds a button to the main bar. */
  addMenu(m: { id: string; label: string; key?: string; icon: string; onClick: () => void }): void
}
export type Sfx = 'step-grass' | 'step-dirt' | 'step-stone' | 'step-wood' | 'splash' | 'pick' | 'pluck' | 'dig' | 'water' | 'plant' | 'grow' | 'mine' | 'gem' | 'coin' | 'ui-hover' | 'ui-click' | 'ui-open' | 'ui-close' | 'place' | 'rotate' | 'discover' | 'craft' | 'sell' | 'talk' | 'rustle' | 'jump' | 'land' | 'glide' | 'set' | 'nearer' | 'amiss' | 'solved' | 'kettle' | 'bell' | 'cup' | 'tamp' | 'ting'
  /** the umbrella catches a warm gust */ | 'gust' /** up over an edge on all fours */ | 'scramble' /** the letterbox, and paper */ | 'letter' /** one step of a mending is done */ | 'done' /** a pin into the map */ | 'pin' /** a match, and a lamp takes */ | 'lamp'
  /** fishing: rod and line, the float landing, a touch, the float pulled under, a fish leaving the water, a fish let go */ | 'cast' | 'plop' | 'nibble' | 'bite' | 'fish-out' | 'fish-in' /** a shooting star */ | 'star' /** the wagon: the bell on its post, and one shake of the harness */ | 'wagon-bell' | 'harness' /** the café: a cube into a glass, hot coffee on ice, a thick glass put down, pushed over wood, a small sip, beans into the hopper */ | 'ice-drop' | 'ice-crack' | 'glass-set' | 'glass-slide' | 'sip' | 'beans' /** ropes that take a weight */ | 'rope'
  /** the Saltings: the great light's question, four notes; the same four from the pier at home, late (play it without `at`, or with: it carries across the country); the Tide Mirror waking, 9 s; the sea coming in, 12 s; a crab running; a claw that takes hold of a light; the row has settled */ | 'ask' | 'answer' | 'mirror-wake' | 'sea-in' | 'crab' | 'crab-take' | 'crab-row'
  /** bread: a fold of dough, a paw pressed into risen dough, oil poured over, a crust that opens and crackles as it cools */ | 'dough' | 'dent' | 'oil' | 'crust' | 'step-sand' | 'step-snow' /** the sheep on the downs: a small brass hand bell, three swings; a short bleat, pitch 0.85 to 1.35 */ | 'handbell' | 'bleat' /** the chalk hare: turf torn off chalk; a roll of turf coming down on the hill */ | 'turf' | 'turf-land' /** a skylark going up: one phrase of about two seconds, heard from thirty metres; ask again every two */ | 'lark' /** Whitecap: snow thrown up by a turn or a stop, a soft landing in it, one push of a skate, the bar of a chair coming down, the tarn's ice singing far off (heard from 200 m) */ | 'snow-spray' | 'snow-land' | 'skate-push' | 'chair-bar' | 'ice-sing' /** damp sand: a scoop, a pat, the bucket turned over and tapped, the bucket lifted off, a line carved */ | 'sand-scoop' | 'sand-pat' | 'sand-turn' | 'sand-lift' | 'sand-carve'
/** Sounds that last as long as somebody is doing the thing. */
export type HeldName = /** on snow and ice: level is the speed (0 in the air), tone how hard the edge is set */ 'ski' | 'board' | 'skate' | /** deep snow, level is the speed */ 'powder' | /** wind in the ears: level is the speed, it stays soft until about half */ 'rush' | /** chairs on their cable: level is how near, tone how near the next pylon with its rollers */ 'chair' | /** barely there, level only; the sound turns it on by itself while there is one over Whitecap */ 'aurora' | /** a tea tray on grass: level is the speed, tone how hard it slips sideways */ 'tray' | /** tons of glass turned by one wing: level is the speed, tone how near the light is to looking at you */ 'lens' | /** a long spoon in a glass: level is speed, tone how much ice */ 'stir' | /** foam settling, level only */ 'fizz' | /** wheels on gravel and wood that creaks: level is how loud, tone is how fast */ 'wagon' | /** fishing: a wooden reel, level is the speed */ 'reel' | /** the line under strain: silent below half, tone is how near it is to giving */ 'line' | 'grind' | 'pump' | 'drip' | 'steam' | 'pour' | 'whisk' | 'oven'
export interface Held { /** both 0..1, as often as you like */ set(level: number, tone?: number): void; stop(): void }
export interface AudioApi {
  play(s: Sfx, o?: { at?: THREE.Vector3; pitch?: number; volume?: number }): void
  /** Quick syllable voice for a talking critter. */
  babble(seed: number, text: string): void
  /** The slow waltz of the Long Evening: starts within a second or two, goes round until told to stop. */
  evening(on: boolean): void
  /** Holds the music of a scene that neither clock nor place can tell: 'lost' while somebody is missing in the mist, 'ending' for the kettle (it lets go by itself when you leave the house). null lets go. */
  scene(s: /** while somebody is on skis, a board or skates; at night the place has its own music instead */ 'slopes' | 'lost' | 'ending' | 'cafe' | 'shop' | null): void
  /** No music for so many seconds: a puzzle has notes of its own. */
  quiet(seconds: number): void
  /**
   * Begins silent; set() makes it heard; always stop() it. Tone: grind coarse..fine, pump far..near, drip drops..thread, steam 0 loud hiss, 0.5 tearing paper, 1 low hum,
   * pour empty..full, oven low..roaring. whisk: level is the speed.
   */
  held(name: HeldName): Held
  /** One held note of glass or stone, f in Hz, for puzzles that sing. The music steps aside for it. */
  tone?(f: number, len: number, vol: number, kind?: 'glass' | 'stone' | 'hum' | 'record'): void
  /** Where the music of the Long Evening is: whole bars gone by, with a fraction. null when no dance is playing. A dancer steps when the whole number changes. */
  bar(): number | null
}
export interface Clock {
  /** 0..24 */ hour: number
  day: number
  /** Real seconds per in-game day. */ dayLength: number
  /** 0 day .. 1 deep night */ night: number
  /** 0..1, how golden the light is */ golden: number
  paused: boolean
}
export interface SaveApi {
  /** Register once, in setup. load() runs after every system is set up, only if there is saved data. */
  slice<T>(key: string, s: { save(): T; load(d: T): void }): void
  /** False if the previous save could not be safely replaced. */
  write(): boolean
  clear(): void
}
/** Final image. Owned by the world stream (post-processing). */
export interface Pipeline { render(scene: THREE.Scene, camera: THREE.Camera, dt: number): void; resize(w: number, h: number): void }

export interface Ctx {
  renderer: THREE.WebGLRenderer
  quality: Quality
  spaces: Record<SpaceId, Space>
  space: Space
  /** Fade to black, swap space, place the player, fade in. */
  enter(id: SpaceId, x: number, z: number, yaw?: number): Promise<void>
  events: Emitter
  uniforms: SharedUniforms
  clock: Clock
  input: InputApi
  cam: CameraApi
  player: PlayerApi
  inventory: InventoryApi
  items: ItemsApi
  ui: UiApi
  audio: AudioApi
  save: SaveApi
  pipeline: Pipeline
  interactables: Set<Interactable>
  /** Creates a villager or any other critter body. */
  makeCritter(look: CritterLook): CritterRig
  /** Seconds since start (game time; stops when paused). */
  time: number
}
/** One per workstream (or several). setup may be async. update runs every frame. */
export interface System { name: string; setup?(ctx: Ctx): void | Promise<void>; update?(ctx: Ctx, dt: number): void }
