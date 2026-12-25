/**
 * Which tune, when. Recordings by scene, long rests between them, and never the same one twice in two minutes.
 * Out of doors a piece is left to finish when the light changes; going in, out, to the village, the bench or the dance fades it over a few seconds.
 * A piece that was left early goes on from where it was when you come back soon. Until a file has arrived, or if it cannot, the tunes made in code play instead.
 */
import { rnd, type Engine } from './engine.ts'
import { PIECES, SCENES, type PieceId, type Scene } from './library.ts'
import { Music, type Theme } from './music.ts'
import { store } from '../../core/store.ts'
import BARS from './bars.json'
import { Decks, type Deck } from './stream.ts'
const OPEN = new Set<Scene>(['morning', 'day', 'golden', 'night', 'woods']), AGAIN = 120
/** The tune made in code that stands in for each scene. */
const STAND: Record<Scene, Theme> = { title: 'golden', morning: 'morning', day: 'day', golden: 'golden', night: 'night', village: 'village', shop: 'home', cafe: 'village', woods: 'woods', home: 'home', lost: 'woods', evening: 'evening', ending: 'night' }
/** Developer mode, Mix: for ears to settle. */ export const MIX: Record<string, number> = { 'Music louder': 1.41, 'As it is': 1, 'Music quieter': 0.71 }, MIX_KEY = 'mosswick-mix'
interface Now { scene: Scene; id: PieceId; deck: Deck; since: number; began: boolean }
export class Score {
  private now: Now | null = null; private last = new Map<PieceId, number>(); private broken = new Map<PieceId, number>(); private left: { id: PieceId; pos: number; at: number } | null = null; private going: { deck: Deck; at: number }[] = []
  private under: GainNode; /** Louder or quieter against the valley. 0.75 puts it about 9 dB over a meadow at noon, measured. */ remix() { this.under.gain.value = 0.75 * (MIX[store.get(MIX_KEY) ?? ''] ?? 1) }
  private bus: GainNode; private duck = 1; private sting: Deck | null = null; private stingT = 0; private hush = 0; private want: Scene | null = null; private held = 0; private stand = false; /** the theme opens every visit, even if the first click already leaves the title */ private first = true; nextAt = 0
  /** Developer mode: play this one, whatever the scene. */ private forced: PieceId | null = null
  readonly made: Music
  constructor(private e: Engine, private decks: Decks) { this.bus = e.ac.createGain(); this.under = e.ac.createGain(); this.remix(); this.bus.connect(this.under).connect(e.music); this.made = new Music(e, this.bus) }
  get playing(): PieceId | null { return this.now?.id ?? null }
  /** Which scene's music is heard. */
  get scene(): Scene | null { return this.now?.scene ?? (this.made.playing ? this.want : null) }
  get key() { return this.now?.began ? PIECES[this.now.id].key : null }
  /** Whole bars of a dance gone by, with a fraction. */
  get bar() { const n = this.now, l = n?.began ? (BARS as Record<string, number[]>)[n.id] : null; if (!n || !l) return null; const x = n.deck.el.currentTime; let a = 0, b = l.length - 1; if (x < l[0]) return 0; while (a < b) { const m = (a + b + 1) >> 1; if (l[m] <= x) a = m; else b = m - 1 } return a + Math.min(0.999, (x - l[a]) / ((l[a + 1] ?? l[a] + 2.02) - l[a])) }
  /** Nobody plays over somebody else's notes: silence for a while, for puzzles that have a tune of their own. */
  quiet(sec: number) { this.hush = Math.max(this.hush, this.e.ac.currentTime + sec) }
  force(id: PieceId | null) { const t = this.e.ac.currentTime; this.forced = id; this.fade(t, 0.8, false); this.made.stop(t, 1); this.hush = 0; this.nextAt = t + 0.3 }
  /** The closing bars of the theme, once, over nothing else. */
  mended() { const t = this.e.ac.currentTime; this.fade(t, 1.2); this.made.stop(t, 1); this.sting?.stop(); const d = this.decks.free(); if (!d) return; this.sting = d; this.stingT = t + 40; d.play('music/mend.mp3', 0, this.bus); d.level(1, 0.3); this.nextAt = Math.max(this.nextAt, t + 45) }
  private fade(t: number, sec: number, keep = true) {
    const n = this.now; if (!n) return; n.deck.level(0, sec); this.going.push({ deck: n.deck, at: t + sec * 1.6 }); this.now = null; this.last.set(n.id, t)
    this.left = keep && n.began && n.deck.left > 25 ? { id: n.id, pos: n.deck.el.currentTime, at: t } : null
  }
  private choose(scene: Scene, t: number): { id: PieceId; from: number } | null {
    if (this.forced) return { id: this.forced, from: 0 }
    const l = SCENES[scene].play.filter(id => (this.broken.get(id) ?? -1) < t), back = this.left; if (back && l.includes(back.id) && t - back.at < AGAIN) return { id: back.id, from: Math.max(0, back.pos - 3) }
    const always = scene === 'evening' || scene === 'title' || scene === 'cafe' || scene === 'shop', ok = l.filter(id => always || t - (this.last.get(id) ?? -1e9) > AGAIN); ok.sort((a, b) => (this.last.get(a) ?? -1e9) - (this.last.get(b) ?? -1e9)); return ok.length ? { id: ok[0], from: 0 } : null
  }
  update(t: number, dt: number, want: Scene, talking: boolean) {
    for (let i = this.going.length; i--;) if (t > this.going[i].at) { this.going[i].deck.stop(); this.going.splice(i, 1) }
    if (this.sting && (this.sting.ended || this.sting.bad || t > this.stingT)) { this.sting.stop(); this.sting = null }
    const d = t < this.hush ? 0 : talking ? 0.5 : 1; if (d !== this.duck) { this.duck = d; this.bus.gain.setTargetAtTime(d, t, d < 1 ? 0.35 : 1.2) }
    if (want !== this.want) { this.held = 0; this.want = want } else this.held += dt
    const n = this.now
    if (n) {
      if (n.deck.bad || (!n.began && t - n.since > 12)) { this.broken.set(n.id, t + 90); n.deck.stop(); this.now = null; this.forced = null; this.nextAt = t; return }
      if (!n.began && n.deck.on) { n.began = true; n.deck.level(1, n.deck.el.currentTime > 2 ? 3 : 0.5) }
      if (n.deck.ended) { n.deck.stop(); this.now = null; this.last.set(n.id, t); this.forced = null; this.nextAt = t + rnd(...SCENES[want].rest); return }
      if (this.forced || n.scene === want || (OPEN.has(n.scene) && OPEN.has(want)) || (n.scene === 'title' && (OPEN.has(want) || want === 'village' || want === 'home')) || SCENES[want].play.includes(n.id)) return
      // stay a moment before the tune changes: passing the village gate is not going to the village
      if (this.held < (want === 'evening' || n.scene === 'evening' ? 0.3 : OPEN.has(want) || want === 'village' ? 5 : 1.5)) return
      this.fade(t, 4); this.nextAt = t + (OPEN.has(want) ? rnd(8, 20) : 2.2); return
    }
    if (this.made.playing) { const s = STAND[want]; this.made.update(t, s, s !== this.made.playing && !(OPEN.has(want) && this.stand)); this.nextAt = Math.max(this.nextAt, this.made.nextAt); return }
    if (t < this.hush || this.sting) return
    if (want === 'evening' || want === 'title') this.nextAt = Math.min(this.nextAt, t + SCENES[want].rest[1])
    if (t < this.nextAt || (this.held < 1.5 && !this.forced)) return
    const scene = this.first && !this.forced ? 'title' : want, c = this.choose(scene, t), deck = c && this.decks.free(); if (c && deck) { this.left = null; deck.play(`music/${c.id}.mp3`, c.from, this.bus); this.first = false; this.now = { scene, id: c.id, deck, since: t, began: false }; return }
    this.first = false; if (!c && SCENES[want].play.every(id => (this.broken.get(id) ?? -1) >= t)) { this.stand = OPEN.has(want); this.made.nextAt = t; this.made.update(t, STAND[want], false) } else this.nextAt = t + 10
  }
}
