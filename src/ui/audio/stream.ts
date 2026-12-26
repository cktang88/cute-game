/** Recordings, played as they arrive. Nothing is fetched before the first click, and nothing is kept in memory decoded: a minute of stereo would be 20 MB. */
import type { Engine } from './engine.ts'
/** A twentieth of a second of silence. */ const NOTHING = 'data:audio/wav;base64,' + btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0' + '\x80'.repeat(400))
export const fileUrl = (path: string) => new URL('audio/' + path, document.baseURI).href
/** One player: a media element with a fader. They are made in the first click, because iPhones only let players speak that were started by a finger. */
export class Deck {
  readonly el = new Audio(); readonly fade: GainNode; busy = false; /** the file could not be had */ bad = false; private url = ''; private from = 0; private to: AudioNode | null = null
  constructor(private e: Engine) {
    this.el.crossOrigin = 'anonymous'; this.el.preload = 'auto'; this.fade = e.ac.createGain(); this.fade.gain.value = 0; (e.ac as AudioContext).createMediaElementSource(this.el).connect(this.fade)
    this.el.addEventListener('error', () => { if (this.url) this.bad = true }); this.el.addEventListener('loadedmetadata', () => { try { if (this.url && this.from > 0 && this.from < this.el.duration - 8) this.el.currentTime = this.from } catch { /* from the start, then */ } this.from = 0 }); this.el.src = NOTHING; void this.el.play().catch(() => { /* only a greeting */ })
  }
  /** Starts from a place in the recording, silent until faded in. */
  play(path: string, from: number, to: AudioNode) {
    this.busy = true; this.bad = false; this.fade.gain.cancelScheduledValues(0); this.fade.gain.value = 0; if (this.to !== to) { if (this.to) this.fade.disconnect(); this.fade.connect(to); this.to = to }
    this.url = fileUrl(path); this.from = from; this.el.src = this.url
    void this.el.play().catch(e => { if ((e as Error).name !== 'AbortError') this.bad = true })
  }
  /** Sound is really coming out. */
  get on() { return this.busy && !this.bad && this.el.readyState >= 3 && !this.el.paused && this.el.currentTime > 0 }
  /** A media key, a telephone call or headphones pulled out pause the player behind our back. */
  wake() { if (this.busy && !this.bad && this.el.paused && !this.el.ended && this.el.readyState >= 3) void this.el.play().catch(() => { /* next time */ }) }
  get left() { return Number.isFinite(this.el.duration) ? this.el.duration - this.el.currentTime : 1e9 }
  get ended() { return this.el.ended }
  level(g: number, sec: number) { this.fade.gain.setTargetAtTime(g, this.e.ac.currentTime, Math.max(0.01, sec / 4)) }
  stop() { this.url = ''; this.busy = false; this.el.pause(); this.el.removeAttribute('src'); this.fade.gain.value = 0 }
}
export class Decks {
  readonly all: Deck[] = []
  constructor(e: Engine, n: number) { for (let i = 0; i < n; i++) this.all.push(new Deck(e)) }
  /** The tab was put away, or is back. */
  hold(on: boolean) { for (const d of this.all) if (d.busy) { if (on) d.el.pause(); else if (!d.el.ended) void d.el.play().catch(() => { /* it has ended */ }) } }
  free() { return this.all.find(d => !d.busy) ?? null }
}
const LAP = 7
/** A bed: one recording kept going for ever on two players that overlap by seven seconds, so there is no seam. It begins somewhere different each time, and lets go of its players when nobody can hear it. */
export class Loop {
  private a: Deck | null = null; private b: Deck | null = null; private lap = 0; private quiet = 0; private want = 0; private failed = 0; readonly pan: StereoPannerNode; private out: GainNode
  constructor(private e: Engine, private decks: Decks, private path: string, private len: number, to: AudioNode = e.ambience) { this.out = e.ac.createGain(); this.out.gain.value = 0; this.pan = e.ac.createStereoPanner(); this.out.connect(this.pan).connect(to) }
  /** 0..1: how far the recording has taken over from the sound made in code. */ have = 0
  /** Call a few times a second. */
  set(g: number, dt: number, t: number, sec = 1.2) {
    this.want = g; this.out.gain.setTargetAtTime(g, t, sec / 3); this.quiet = g > 0.02 ? 0 : this.quiet + dt
    if (this.quiet > 6) { if (this.a) this.drop() ; this.have = 0; return }
    if (!this.a && g > 0.03 && t > this.failed) { this.a = this.decks.free(); if (this.a) { this.a.play(this.path, Math.random() * (this.len - LAP - 12), this.out); this.a.level(1, 2) } }
    this.a?.wake(); this.b?.wake(); const a = this.a; if (!a) { this.have = 0; return } if (a.bad) { this.drop(); this.failed = t + 60; this.have = 0; return }
    if (a.on) this.have = Math.min(1, this.have + dt / 2.5)
    if (!this.b && a.on && a.left < LAP) { const b = this.decks.free(); if (b) { this.b = b; this.lap = 0; b.play(this.path, 0, this.out) } }
    if (this.b) { if (this.b.bad) { this.b.stop(); this.b = null } else if (this.b.on || a.ended) { this.lap = Math.min(1, this.lap + dt / (LAP - 1.5)); this.b.level(Math.sin(this.lap * Math.PI / 2), 0.4); a.level(Math.cos(this.lap * Math.PI / 2), 0.4); if (this.lap >= 1 || a.ended) { a.stop(); this.b.level(1, 0.6); this.a = this.b; this.b = null } } }
    else if (a.ended) { a.stop(); this.a = null }
  }
  get level() { return this.want * this.have }
  private drop() { this.a?.stop(); this.b?.stop(); this.a = this.b = null }
}
