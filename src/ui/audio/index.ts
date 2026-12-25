/** Turns the game's state into sound. Starts on the first key or click, as browsers require. */
import * as THREE from 'three'
import type { AudioApi, Ctx, Sfx } from '../../core/types.ts'
import { onSettings } from '../../core/settings.ts'
import { forestAt, heightAt, lakeDistAt, meadowAt, poi, riverCurve, upperRiverCurve } from '../../world/layout.ts'
import { Ambience, type Place } from './ambience.ts'
import { Engine } from './engine.ts'
import { Music, type Theme } from './music.ts'
import { babble, PENTA, RECIPES, type Sound } from './sfx.ts'
import { listen, Works } from './works.ts'
import { valley } from '../../core/valley.ts'
import { TEST } from '../dom.ts'
export { soundAt } from './works.ts'
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), right = new THREE.Vector3(), falls = poi('falls'), grotto = poi('grotto'), village = poi('village')
/** Sounds that carry further than their few metres. */
const FAR: Partial<Record<Sound, number>> = { bell: 80 }
const GAP: Partial<Record<Sound, number>> = { 'ui-hover': 0.05, collect: 0.045, 'step-grass': 0.08, 'step-dirt': 0.08, 'step-stone': 0.08, 'step-wood': 0.08, coin: 0.05, splash: 0.2, discover: 2 }
export interface AudioExtra extends AudioApi { update(ctx: Ctx, dt: number): void; collect(at?: THREE.Vector3): void; /** 0..1; the house stream may set it. Default: a fire is lit indoors. */ fire: number; engine: Engine | null; /** what is being played */ readonly tune: Theme | null }
export function makeAudio(ctx: Ctx): AudioExtra {
  let e: Engine | null = null, amb: Ambience, works: Works, mus: Music, hour = -1, tolled = 0, ac: AudioContext | null = null, acc = 0, chain = 0, chainT = -9, talk: GainNode | null = null, riverT = 0, dance = false, river = { d: 99, pan: 0 }, hidden = false
  const last = new Map<Sound, number>()
  const start = () => {
    if (ac) { if (ac.state === 'suspended' && !hidden) void ac.resume(); return } if (TEST) return
    try { ac = new AudioContext({ latencyHint: 'interactive' }) } catch { return }
    e = api.engine = new Engine(ac); amb = new Ambience(e); works = new Works(e); mus = new Music(e); mus.nextAt = ac.currentTime + 5
    onSettings(s => { const t = ac!.currentTime, sq = (x: number) => x * x * 1.25, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(sq(x), t, 0.05); set(e!.master, s.master); set(e!.music, s.music); set(e!.ambience, s.ambience); set(e!.effects, s.effects); set(e!.voices, s.voices) })
  }
  for (const n of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(n, start, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (ac) void (hidden ? ac.suspend() : ac.resume()) })
  /** Where a point sits for the listener: pan, and how much is left of it after the distance. */
  const where = (x: number, y: number, z: number, r = 7) => { const c = ctx.cam.camera; v.set(x, y, z).sub(ctx.player.position); const d = v.length(); right.setFromMatrixColumn(c.matrixWorld, 0); return { pan: d < 0.6 ? 0 : v.dot(right) / (d + 2), g: 1 / (1 + (d / r) ** 2) } }
  const go = (s: Sound, o: Parameters<AudioApi['play']>[1] = {}) => {
    if (!e || !ac || ac.state !== 'running') return; const t = ac.currentTime + 0.005; if (t - (last.get(s) ?? -9) < (GAP[s] ?? 0.025)) return; last.set(s, t)
    const w = o.at ? where(o.at.x, o.at.y, o.at.z, FAR[s]) : { pan: 0, g: 1 }; if (w.g < 0.015) return; const ui = s.startsWith('ui') || s === 'rotate', inside = ctx.space?.id === 'house'
    RECIPES[s](e, t, e.place(w.pan, (o.volume ?? 1) * w.g, ui ? 0.03 : s === 'discover' ? 0.8 : s === 'bell' ? 0.5 + (1 - w.g) * 0.7 : inside ? 0.3 : 0.12 + (1 - w.g) * 0.3, e.effects, inside || ui ? e.room : e.hall), o.pitch ?? 1)
  }
  const api: AudioExtra = {
    evening(on) { dance = on }, get tune() { return e ? mus.playing : null }, fire: 1, engine: null, play: (s: Sfx, o) => go(s, o),
    /** Each pickup within two seconds of the last climbs a pentatonic step, then stays at the top. */
    collect(at) { const t = ctx.time; chain = t - chainT < 2.2 ? Math.min(chain + 1, PENTA.length - 1) : 0; chainT = t; go('collect', { at, pitch: 2 ** (PENTA[chain] / 12) }) },
    babble(seed, text) { if (!e || !ac || ac.state !== 'running') return; talk?.gain.setTargetAtTime(0, ac.currentTime, 0.02); talk = e.place(0, 1, 0.08, e.voices, e.room); babble(e, ac.currentTime + 0.02, talk, seed, text) },
    update(c, dt) {
      if (!e || !ac || ac.state !== 'running') return; if (mus.prepare() && dt > 0.03) return
      if ((acc += dt) < 0.25) return; acc = 0; const t = ac.currentTime, p = c.player.position, inside = c.space.id === 'house', h = c.clock.hour
      if ((riverT -= 0.25) <= 0) { riverT = 1; let b = 1e9, bx = 0, bz = 0; for (const l of [riverCurve, upperRiverCurve]) for (const q of l) { const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 + (l === upperRiverCurve ? 900 : 0); if (d < b) { b = d; bx = q[0]; bz = q[1] } } river = { d: Math.sqrt(b), pan: where(bx, p.y, bz).pan } }
      const W = c.uniforms.uWind.value, s = W.length() || 1, dx = W.x / s, dz = W.y / s, T = c.uniforms.uTime.value, g = (Math.sin((p.x * dx + p.z * dz) * 0.12 - T * 1.1) * 0.5 + 0.5) * (0.55 + 0.45 * Math.sin((-p.x * dz + p.z * dx) * 0.07 + T * 0.37)) // the same gust that bends the grass
      const fd = Math.hypot(falls.x - p.x, falls.z - p.z, 12), gd = Math.hypot(grotto.x - p.x, grotto.z - p.z), f = forestAt(p.x, p.z)
      const pl: Place = { hour: h, indoors: inside, gust: Math.min(1, g * s * 1.1), forest: Math.min(1, f + 0.2), height: heightAt(p.x, p.z), river: river.d, riverPan: river.pan, lake: lakeDistAt(p.x, p.z), lakePan: where(96, p.y, -56).pan, falls: fd, fallsPan: where(falls.x, p.y, falls.z).pan, cave: inside ? 0 : Math.max(0, 1 - gd / 16), fire: inside ? api.fire : 0, meadow: 0.4 + 0.6 * meadowAt(p.x, p.z) }
      amb.update(t, pl); works.update(t, listen(p.x, p.z, (x, z) => where(x, p.y, z).pan), inside)
      // the bell, once it hangs again: one stroke on the hour while people are up, three at noon and at six. An hour is a minute long, so it does not count them out
      const H = Math.floor(h); if (H !== hour) { const flows = hour >= 0 && h - H < 0.12 && (H - hour + 24) % 24 === 1; hour = H; if (flows && valley.has('bell') && H >= 7 && H <= 21) tolled = H === 12 || H === 18 ? 3 : 1 }
      if (tolled > 0 && t - (last.get('bell') ?? -9) > 2.6) { tolled--; go('bell', { at: v2.set(village.x, p.y + 14, village.z), volume: inside ? 0.35 : 0.8 }) }
      const vd = Math.hypot(village.x - p.x, village.z - p.z), want: Theme = dance ? 'evening' : inside ? 'home' : h > 20.6 || h < 5 ? 'night' : h > 17.2 ? 'golden' : vd < 38 ? 'village' : h < 10 ? 'morning' : f > 0.45 || pl.cave > 0 ? 'woods' : 'day'
      if (dance && !mus.playing) mus.nextAt = Math.min(mus.nextAt, t + 1)
      mus.update(t, want, (want === 'home') !== (mus.playing === 'home') || (want === 'evening') !== (mus.playing === 'evening'))
    },
  }
  ;(window as any).__audio = api; return api
}
