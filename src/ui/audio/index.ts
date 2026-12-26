/** Turns the game's state into sound. Starts on the first key or click, as browsers require. */
import * as THREE from 'three'
import type { AudioApi, Ctx, Held, HeldName, Sfx } from '../../core/types.ts'
import { onSettings } from '../../core/settings.ts'
import { forestAt, heightAt, lakeDistAt, meadowAt, poi, riverCurve, upperRiverCurve } from '../../world/layout.ts'
import { Ambience, type Place } from './ambience.ts'
import { Engine } from './engine.ts'
import type { Bed, PieceId, Scene } from './library.ts'
import { Score } from './score.ts'
import { Decks } from './stream.ts'
import { hold } from './held.ts'
import { navSession } from './session.ts'
import { FROM, Strip, type Shot } from './strip.ts'
import { musicDev } from './dev.ts'
import { babble, PENTA, RECIPES, sing, TUNED, type Sound } from './sfx.ts'
import { listen, Works } from './works.ts'
import { landOf, landsAt, surfAt } from './lands.ts'
import { way } from '../../through/way.ts'
import { player } from './songbook.ts'
import { leads } from '../../core/leads.ts'
import { valley } from '../../core/valley.ts'
import { day } from '../../world/daylight.ts'
import { TEST } from '../dom.ts'
export { NATURE, PIECES, SCENES, type Scene } from './library.ts'
export { soundAt } from './works.ts'
const v = new THREE.Vector3(), right = new THREE.Vector3(), falls = poi('falls'), grotto = poi('grotto'), village = poi('village'), /** the frozen one on Whitecap (world/wide/plan.ts) */ TARN = new THREE.Vector3(133, 79, -584), /** where the bell hangs (explore/places/bell.ts) */ BELFRY = new THREE.Vector3(-54, 33, -93)
/** Sounds that carry further than their few metres. */
const FAR: Partial<Record<Sound, number>> = { 'wagon-bell': 22, handbell: 18, bleat: 12, lark: 36, 'ice-sing': 200, bell: 140, ask: 60, answer: 1200, 'mirror-wake': 60, 'sea-in': 90 }
const GAP: Partial<Record<Sound, number>> = { 'ui-hover': 0.05, collect: 0.045, 'step-grass': 0.08, 'step-dirt': 0.08, 'step-stone': 0.08, 'step-sand': 0.08, 'step-snow': 0.08, crab: 0.18, 'step-wood': 0.08, coin: 0.05, done: 0.6, letter: 3, splash: 0.2, discover: 2, /* long ones, which two may ask for in the same moment */ ask: 4, answer: 4, 'ice-sing': 3, bell: 0.5, 'mirror-wake': 6, 'sea-in': 6, crust: 0.6 }
export interface AudioExtra extends AudioApi { update(ctx: Ctx, dt: number): void; collect(at?: THREE.Vector3): void; /** 0..1; the house stream may set it. Default: a fire is lit indoors. */ fire: number; engine: Engine | null; /** which scene's music is heard */ readonly tune: Scene | null; readonly piece: PieceId | null
  /** Developer mode: this piece, now; or one bed alone. null: back to the valley. */ hear(id: PieceId | null): void; solo(b: Bed | null): void; /** one recorded sound, plainly */ shot(s: Shot): void; remix(): void; /** the recordings heard just now, with their level */ beds(): [string, number][] }
/** How far to move the little bells so that they sit in the scale of what is playing: its own, or the one a fifth up, whichever is nearer. */
export const shiftFor = (key: number) => { const n = (k: number) => ((k + 5) % 12 + 12) % 12 - 5, a = n(key), b = n(key + 7); return Math.abs(b) < Math.abs(a) ? b : a }
export function makeAudio(ctx: Ctx): AudioExtra {
  let e: Engine | null = null, amb: Ambience, works: Works, mus: Score, strip: Strip, wood = 0, decks: Decks[] = [], story: Scene | null = null, counter: Scene | null = null, frame = 0, tearoom: { readonly inside: boolean } | null = null, inVillage = false, was = 0, hour = -1, iceT = 12, tolled = 0, starA = -1, starB = -1, ac: AudioContext | null = null, chain = 0, chainT = -9, talk: GainNode | null = null, riverT = 0, dance = false, veil: Held | null = null, river = { d: 99, pan: 0 }, hidden = false
  const last = new Map<Sound, number>()
  /** Held sounds that are on. One its owner has not touched for half a second is let go: whoever was turning the handle has left, and so has the sound. It is back with the next set(). */
  const lit = new Set<{ rest(t: number): void }>()
  const holdOn = (n: HeldName): Held => {
    let h: Held | null = null, over = false, at = 0, f = 0; const me = { rest(t: number) { if (frame - f > 20 && t - at > 0.5) { h?.stop(); h = null; lit.delete(me) } } }
    return { set(l, tone) { if (over || !e || !ac || !h && l <= 0) return; at = ac.currentTime; f = frame; if (!h) { h = hold(e, strip, n); lit.add(me) } h.set(l, tone) }, stop() { over = true; h?.stop(); h = null; lit.delete(me) } }
  }
  const start = () => {
    if (ac) { if (ac.state !== 'running' && ac.state !== 'closed' && !hidden) void ac.resume(); return } if (TEST) return
    try { ac = new AudioContext({ latencyHint: 'interactive' }) } catch { return }
    e = api.engine = new Engine(ac); decks = [new Decks(e, 4), new Decks(e, 12)]; navSession(); /* later, so that start-up has no import circle */ import('../../house/cafe.ts').then(m => { tearoom = m.cafeRoom }, () => { /* then it sounds like home */ }); strip = new Strip(e); void strip.load(); amb = new Ambience(e, decks[1], strip); works = new Works(e); mus = new Score(e, decks[0]); mus.nextAt = ac.currentTime + 0.8; player.play = id => mus.force(id); player.next = () => mus.next(); player.now = () => mus.playing; player.state = () => mus.state
    onSettings(s => { const t = ac!.currentTime, sq = (x: number) => x * x * 1.25, set = (g: GainNode, x: number) => g.gain.setTargetAtTime(sq(x), t, 0.05); set(e!.master, s.master); set(e!.music, s.music); set(e!.ambience, s.ambience); set(e!.effects, s.effects); set(e!.voices, s.voices) })
  }
  for (const n of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(n, start, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (ac) { for (const d of decks) d.hold(hidden); void (hidden ? ac.suspend() : ac.resume()) } })
  /** Where a point sits for the listener: pan, and how much is left of it after the distance. */
  const where = (x: number, y: number, z: number, r = 7) => { const c = ctx.cam.camera; v.set(x, y, z).sub(ctx.player.position); const d = v.length(); right.setFromMatrixColumn(c.matrixWorld, 0); return { pan: d < 0.6 ? 0 : v.dot(right) / (d + 2), g: 1 / (1 + (d / r) ** 2) } }
  const go = (s: Sound, o: Parameters<AudioApi['play']>[1] = {}) => {
    if (!e || !ac || ac.state !== 'running') return; const t = ac.currentTime + 0.005; if (t - (last.get(s) ?? -9) < (GAP[s] ?? 0.025)) return; last.set(s, t)
    const w = o.at ? where(o.at.x, o.at.y, o.at.z, FAR[s]) : { pan: 0, g: 1 }; if (!(w.g >= 0.015) || !Number.isFinite(w.pan)) return; const ui = s.startsWith('ui') || s === 'rotate', inside = ctx.space?.id === 'house'
    const out = e.place(w.pan, (o.volume ?? 1) * w.g, ui ? 0.03 : s === 'discover' ? 0.8 : s === 'bell' ? 0.5 + (1 - w.g) * 0.7 : inside ? 0.3 : 0.12 + (1 - w.g) * 0.3, e.effects, inside || ui ? e.room : e.hall), pitch = (o.pitch ?? 1) * (TUNED.has(s) && mus.key !== null ? 2 ** (shiftFor(mus.key) / 12) : 1), r = FROM[s]
    if (!r || !strip.ready) { RECIPES[s](e, t, out, pitch); return } strip.play(r.shot, t, out, r.g, pitch * (r.rate ?? 1), r.vary, r.lp); r.also?.forEach(([k, d, g]) => strip.play(k, t + d, out, g, pitch * (k === r.shot ? r.rate ?? 1 : 1), k === r.shot ? r.vary : undefined, r.lp ?? 6000)); if (r.synth) RECIPES[s](e, t, e.place(0, r.synth, 0, out), pitch)
    if (s === 'step-grass' && wood > 0.5 && !inside) { if (Math.random() < 0.7) strip.play('leaves', t, out, 0.2 * wood, pitch, undefined, 5000); if (Math.random() < 0.05) strip.play('twig', t + 0.03, out, 0.35) } // a wood has a floor of its own
  }
  const api: AudioExtra = {
    evening(on) { dance = on }, get tune() { return e ? mus.scene : null }, get piece() { return e ? mus.playing : null }, /** A counter or a bench takes its music with it when it closes; what the story had asked for comes back. */ scene(s) { if (s === 'cafe' || s === 'shop') counter = s; else if (s === null && counter) counter = null; else story = s }, quiet(s) { if (e) mus.quiet(s) }, hear(id) { if (e) mus.force(id) }, solo(b) { if (e) amb.solo = b }, held: holdOn,
    tone(f, len, vol, kind = 'glass') { if (!e || !ac || ac.state !== 'running' || vol < 0.01) return; mus.quiet(9); sing(e, ac.currentTime + 0.005, f, len, vol, kind) }, remix() { if (e) mus.remix() }, bar: () => e ? mus.bar : null, shot(s) { if (e && ac) strip.play(s, ac.currentTime, e.effects, 1) }, beds: () => e ? Object.entries(amb.beds).filter(([, l]) => l.level > 0.02).map(([k, l]) => [k, +l.level.toFixed(2)]) : [], fire: 1, engine: null, play: (s: Sfx, o) => go(s, o),
    /** Each pickup within two seconds of the last climbs a pentatonic step, then stays at the top. */
    collect(at) { const t = ctx.time; chain = t - chainT < 2.2 ? Math.min(chain + 1, PENTA.length - 1) : 0; chainT = t; go('collect', { at, pitch: 2 ** ((PENTA[chain] + (e && mus.key !== null ? shiftFor(mus.key) : 0)) / 12) }) },
    babble(seed, text) { if (!e || !ac || ac.state !== 'running') return; talk?.gain.setTargetAtTime(0, ac.currentTime, 0.02); talk = e.place(0, 1, 0.08, e.voices, e.room); babble(e, ac.currentTime + 0.02, talk, seed, text) },
    update(c, dt) {
      frame++; if (!e || !ac || ac.state !== 'running') return; for (const x of lit) x.rest(ac.currentTime); mus.made.prepare()
      // by the sound's own clock: where the picture is slow, frames say nothing about time
      const t = ac.currentTime; if (t - was < 0.25) return; const gone = Math.min(3, t - was); was = t; const p = c.player.position; if (!Number.isFinite(p.x + p.y + p.z + where(p.x + 1, p.y, p.z).pan)) return; /* between two places; a sound card given a number that is none stops everything */ const inside = c.space.id === 'house', h = c.clock.hour
      if ((riverT -= 0.25) <= 0) { riverT = 1; let b = 1e9, bx = 0, bz = 0; for (const l of [riverCurve, upperRiverCurve]) for (const q of l) { const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 + (l === upperRiverCurve ? 900 : 0); if (d < b) { b = d; bx = q[0]; bz = q[1] } } river = { d: Math.sqrt(b), pan: where(bx, p.y, bz).pan } }
      const W = c.uniforms.uWind.value, s = W.length() || 1, dx = W.x / s, dz = W.y / s, T = c.uniforms.uTime.value, g = (Math.sin((p.x * dx + p.z * dz) * 0.12 - T * 1.1) * 0.5 + 0.5) * (0.55 + 0.45 * Math.sin((-p.x * dz + p.z * dx) * 0.07 + T * 0.37)) // the same gust that bends the grass
      const fd = Math.hypot(falls.x - p.x, falls.z - p.z, 12), gd = Math.hypot(grotto.x - p.x, grotto.z - p.z), f = forestAt(p.x, p.z); wood = f
      const land = landsAt(p.x, p.z), here = landOf(land), cold = inside ? 0 : land.whitecap, dark = h > 20.6 || h < 5, glow = cold * day.aurora /* only on the nights that have one */
      if (glow > 0.05) (veil ??= holdOn('aurora')).set(glow)
      if (story === 'slopes' && cold < 0.02) story = null // carried off, or gone home with the skis on
      if (cold > 0.4 && (iceT -= gone) < 0) { iceT = (dark ? 22 : 50) * (0.5 + Math.random()); go('ice-sing', { at: TARN, volume: dark ? 0.8 : 0.5 }) }
      const pl: Place = { hour: h, indoors: inside, gust: Math.min(1, g * s * 1.1), forest: Math.min(1, f + 0.2), height: heightAt(p.x, p.z), river: river.d, riverPan: river.pan, lake: lakeDistAt(p.x, p.z), lakePan: where(96, p.y, -56).pan, falls: fd, fallsPan: where(falls.x, p.y, falls.z).pan, cave: inside ? 0 : Math.max(0, 1 - gd / 16), fire: inside ? api.fire : 0, meadow: 0.4 + 0.6 * meadowAt(p.x, p.z), land, surf: surfAt(p.x, p.z, land) }
      if (way.inside) { const s = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (way.u - a) / (b - a))); return t * t * (3 - 2 * t) }, deep = Math.min(s(210, 224), 1 - s(302, 315)); /* through the mountain: the wood stays behind, it drips, and past the hall there is the sea */ pl.gust *= 1 - 0.85 * deep; pl.forest *= 1 - deep; pl.meadow *= 1 - deep; pl.cave = Math.max(pl.cave, deep * 0.6); pl.surf = Math.max((pl.surf ?? 0) * (1 - deep), 0.75 * s(258, 314)) }
      const wk = listen(p.x, p.z, (x, z) => where(x, p.y, z).pan); amb.update(t, pl, wk.wheel?.k ?? 0, wk.wheel?.pan ?? 0, gone); works.update(t, wk, inside)
      // a shooting star (world/sky.ts draws them, from the same clock): a small chime, for those who are out
      const sA = Math.floor(T / (day.shower ? 9 : 83)), sB = Math.floor(T / (day.shower ? 6.5 : 131)); if (sA !== starA || sB !== starB) { const one = sA === starA + 1 || sB === starB + 1; starA = sA; starB = sB; if (one && !inside && c.clock.night > 0.5) go('star', { volume: day.shower ? 0.6 : 1, pitch: 2 ** ((PENTA[Math.random() * 5 | 0] + (mus.key !== null ? shiftFor(mus.key) : 0)) / 12) }) }
      // the bell, once it hangs again: one stroke on the hour while people are up, three at noon and at six. An hour is a minute long, so it does not count them out
      const H = Math.floor(h); if (H !== hour) { const flows = hour >= 0 && h - H < 0.12 && (H - hour + 24) % 24 === 1; hour = H; if (flows && valley.has('bell') && H >= 7 && H <= 21) tolled = H === 12 || H === 18 ? 3 : 1 }
      if (tolled > 0 && t - (last.get('bell') ?? -9) > 2.6) { tolled--; go('bell', { at: BELFRY, volume: inside ? 0.35 : 1 }) }
      const vd = Math.hypot(village.x - p.x, village.z - p.z), root = document.documentElement.classList, panel = c.ui.openPanel; if (story === 'ending' && !inside) story = null; inVillage = vd < (inVillage ? 46 : 38)
      const want: Scene = root.contains('at-title') ? 'title' : counter ?? (story === 'slopes' && dark ? null : story) ?? (dance ? 'evening' : panel === 'bench' ? 'shop' : panel?.startsWith('cafe') ? 'cafe' : inside ? tearoom?.inside ? 'cafe' : 'home' : dark ? here === 'whitecap' ? day.aurora > 0.3 ? 'aurora' : 'whitecap' : 'night' : here !== 'valley' ? here : h > 17.2 ? 'golden' : inVillage ? 'village' : f > 0.45 || pl.cave > 0 ? 'woods' : h < 10 ? 'morning' : 'day')
      mus.update(t, gone, want, root.contains('talking'))
    },
  }
  // Somebody found: the whole theme, slowly, for the walk home. Otherwise the end of it when something is mended, a breath after the thing itself has been heard; the Long Evening has its own music
  ctx.events.on('valley:mend', ({ id, on }: { id: string; on: boolean }) => { if (on && id !== 'evening') setTimeout(() => { if (!e || ac?.state !== 'running') return; if (id === 'lost') { story = null; mus.force('theme-trio') } else mus.mended() }, 1600) })
  // guidance (docs/refs/guidance.md): a letter has come, a step is done. Heard here for every lead, so nobody else needs to play them
  const far = new Map<string, number>(); let post = -1, letterT = 0
  leads.watch(() => {
    const l = leads.list(), n = l.filter(x => x.unread).length, title = document.documentElement.classList.contains('at-title'); if (post >= 0 && n > post && !title && ctx.time - letterT > 5) { letterT = ctx.time; go('letter', { volume: 0.8 }) } post = n
    for (const x of l) { let k = 0; try { for (const s of x.steps?.() ?? []) k += s.done ? 1000 : parseInt(s.count ?? '') || 0 } catch { continue } const was = far.get(x.id); far.set(x.id, k); if (x.state === 'open' && was !== undefined && k > was && !title) setTimeout(() => go('done', { volume: 0.8 }), 450) }
  })
  // the lantern crabs (critters/creatures/crabs.ts) have found their order
  ctx.events.on('crabs-lined', ({ order }) => { const c = order[order.length >> 1] as { x?: number; y?: number; z?: number } | undefined; if (c?.x !== undefined) go('crab-row', { at: new THREE.Vector3(c.x, c.y, c.z) }) })
  musicDev(api); (window as any).__audio = api; return api
}
