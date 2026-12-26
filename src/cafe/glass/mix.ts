import type { Counter, Step } from '../counter.ts'
import { Cut, type Eye } from '../film/cut.ts'
import { JAR, MENU, type Add, type MenuId } from '../menu/recipes.ts'
import { U } from './look.ts'
export interface Mixed { name: string; note: string; /** what stands on their table: colour below, colour above, ice */ low: string; high: string; ice: number }
export let mixTest: { readonly i: number; readonly level: number; readonly over: boolean; readonly stirs: boolean; auto(): void } | null = null
/** Putting a drink together in its glass: ice, water, milk, coffee, a spoon. Each is one movement of the paw. */
export const mix = (id: MenuId | 'jar') => (c: Counter): Step<Mixed> => {
  const g = c.glass, { ctx, hand } = c, R = id === 'jar' ? null : MENU[id], adds: Add[] = R?.adds ?? JAR.adds, look = ctx.player.look; g.coat(look.base, look.belly); g.set(R ? R.glass! : 'jar'); g.flow.even = R?.even ?? 0.1; if (id === 'longjing') { U.uThird.value.set(0.50, 0.26, 1.9, 0); g.reach = 1.15; g.tidy(true); U.uDay.value = 1 } else U.uThird.value.set(5, 9, 13, 1.1); U.uFoamC.value.setRGB(...(R?.top ?? [0.93, 0.87, 0.76]) as [number, number, number]); U.uStrong.value = R?.strong ?? (R ? 1 : 1.6); g.flow.weight.z = id === 'jar' ? 0.25 : 1.6; g.x = 0; g.y = 0.35
  let sx = 0, sy = 0, give = (_: Mixed) => {}; const done = new Promise<Mixed>(r => { give = r }); let pinch = 0, i = -1, auto = false, over = false, fast = 1, wait = 0, beat = 0, was = true, stirred = 0, rest = 0, ends: Mixed | null = null, hitIce = false, cooled = 0, full = 0; const cut = new Cut(), pour = ctx.audio.held('pour'), spoon = ctx.audio.held('stir')
  const eyes = { ice: (): [Eye, Eye][] => { const y = g.surfaceY; return [[{ at: [-0.9, y + 1.1, 3.6], to: [0, y + 0.1, 0], fov: 22, soft: 0.10 }, { at: [-0.4, y + 0.6, 3.0], to: [0, y - 0.15, 0], fov: 22, soft: 0.10 }], [{ at: [1.0, y + 0.5, 3.4], to: [0, y - 0.1, 0], fov: 20, soft: 0.11 }, { at: [0.5, y + 0.2, 3.2], to: [0, y - 0.35, 0], fov: 20, soft: 0.10 }]] }, end: (): [Eye, Eye][] => { const m = g.floor + g.g.h * 0.5, t = g.floor + g.g.h; return [[{ at: [1.5, m + 0.2, 7.4], to: [0.5, m, 0], fov: 25, soft: 0.09 }, { at: [0.2, m + 0.5, 7.0], to: [0, m + 0.1, 0], fov: 25, soft: 0.06 }], [{ at: [-1.4, t + 0.7, 4.6], to: [0, t - 0.5, 0], fov: 25, soft: 0.10 }, { at: [-0.7, m + 0.6, 6.4], to: [0, m + 0.15, 0], fov: 25, soft: 0.06 }]] } }
  const tools = () => { if (auto) c.tools(['By hand', () => { auto = c.all = c.same = false; tools() }], ['Skip', skip]); else c.tools(['Do this for me', self], ['Skip', skip]) }, self = () => { auto = true; tools() }
  const next = () => { i++; wait = 0; beat = 0; was = true; g.pouring = 0; hitIce = false; c.buttons(); const a = adds[i]; if (!a) { finish(); return } g.tool = a.what === 'pour' ? a.tool! : a.what === 'stir' ? 'spoon' : null; if (a.dye) g.paint = a.dye; g.rate = 0.62 * (a.rate ?? 1) * (g.kind === 'jar' ? 1.15 : 1); g.near = a.cracks ? 1 : a.what === 'pour' && i ? 0.45 : 0; if (a.what === 'stir' && a.or) c.buttons([a.or, next]); tools() }
  const finish = () => {
    if (over) return; over = true; g.flow.even = R?.even ?? 0.1; g.tool = null; g.pouring = 0; g.near = 0; c.root.classList.remove('hold'); c.tools(); if (R?.cold) cooled = 1; const n = R ? R.done[Math.min(R.done.length - 1, stirred > 0.7 ? 1 : 0)] : ['In the jar', 'Now it only wants to be left alone. It is ready in the morning.']; ends = { name: n[0], note: n[1], ...table() }; if (c.same) ctx.audio.play('glass-set')
    const say = () => { c.words(n[1], n[0]); c.buttons([c.want?.who ? 'Serve it' : id === 'jar' ? 'Put it on the shelf' : 'Set it down', () => give(ends!)]) }; if (!cut.play('slide', 1.5, eyes.end(), say, c.same)) { if (!c.same) ctx.audio.play('glass-set'); return } ctx.audio.play('glass-slide'); g.slide = 1.9; c.words(''); c.buttons()
  }
  const table = () => R?.tea ? { low: '#a9b04f', high: '#c9cb84', ice: 0 } : R?.id === 'icedlatte' ? stirred > 0.7 ? { low: '#b98a5e', high: '#b98a5e', ice: 5 } : { low: '#efe2cb', high: '#5a2a10', ice: 5 } : R?.id === 'cortado' ? { low: '#a8713f', high: '#e6c59c', ice: 0 } : R?.cold ? { low: '#4a1c0a', high: '#6a2a0e', ice: 5 } : { low: '#2c1007', high: R?.id === 'longblack' ? '#b57a3c' : '#4a220f', ice: 0 }
  /** what is left, at once */
  const skip = () => { if (over) return; cut.stop(); const at = adds.length; for (let n = 0; i < at && n < 2400; n++) { const a = adds[i]; if (a.what === 'ice') { if (g.cubes.length < a.to) g.drop(); g.step(1 / 30); if (g.cubes.length >= a.to && n % 12 === 0) next() } else if (a.what === 'leaf') { while (pinch < a.to) { pinch++; g.leaves.drop(g.g.h) } for (let k = 0; k < 90; k++) g.step(1 / 30); next() } else if (a.what === 'wait') { for (let k = 0; k < 150; k++) g.step(1 / 30); next() } else if (a.what === 'stir') next(); else { g.y = 0.3; g.x = Math.sin(n * 0.09) * 0.25; g.pouring = 1; g.step(1 / 30); if (g.level >= a.to) { land(a); next() } } } }
  const land = (a: Add) => { g.pouring = 0; if (a.foam) g.foam = a.foam; if (!R?.cold && id !== 'jar') g.hot = 0.8 }
  c.root.classList.add('hold'); next(); if (c.all || c.same) self(); mixTest = { get i() { return i }, get level() { return g.level }, get over() { return over }, get stirs() { return adds[i]?.what === 'stir' }, auto: self }
  return { on: 'glass', done, end() { pour.stop(); spoon.stop(); c.root.classList.remove('hold') }, tick(dt, w, h) {
    const a = adds[i], press = hand.down || hand.key, hit = press && !was; if (!press) was = false; wait += dt; const eye = cut.tick(dt, hand); g.eye = eye; full += dt; fast = auto ? c.same ? 2 : 1.25 : 1
    if (!over && a) {
      if (auto) { const s = full * 2.1; g.x += (Math.sin(s) * 0.3 - g.x) * (1 - Math.exp(-dt * 5)); g.y += ((id === 'longjing' && i > 1 ? 0.95 : a.cracks ? 0.35 : 0.3) - g.y) * (1 - Math.exp(-dt * 5)) } else g.hold(hand.x, hand.y, dt)
      if (a.what === 'ice') {
        beat -= dt; const go = auto ? beat <= 0 : hit || press && !was && beat <= 0; if (go && g.cubes.length < a.to) { g.drop(); beat = auto ? 0.19 / fast : 0.26; was = false } if (!auto && press) was = false; if (hit) was = true, beat = 0.3
        c.words(auto ? '' : g.cubes.length ? `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][g.cubes.length]}. ${a.say[1]}` : a.say[0]); if (g.cubes.length >= a.to && g.cubes.every(q => q.in)) next()
      } else if (a.what === 'leaf') {
        beat -= dt; if (pinch < a.to && beat <= 0 && (auto || press)) { pinch++; g.leaves.drop(g.g.h); beat = auto ? 0.35 / fast : 0.45; ctx.audio.play('rustle', { pitch: 1.5, volume: 0.25 }) }
        c.words(auto ? '' : pinch ? a.say[1] : a.say[0]); if (pinch >= a.to && g.leaves.list.every(l => l.in)) next()
      } else if (a.what === 'wait') {
        c.words(auto ? '' : a.say[0]); if (wait * (c.same ? 2 : 1) > a.to) next()
      } else if (a.what === 'pour') {
        const on = wait > 0.25 && (auto ? wait > 0.45 : press); g.pouring = on ? 1 : 0; g.crema = Math.max(0, g.crema + Math.max(-1, Math.min(1, ((on || g.level > a.to - 0.05 ? a.crema ?? 0 : g.crema) - g.crema) * 8)) * dt * 0.9)
        if (!R?.cold && id !== 'jar') g.hot += (0.8 - g.hot) * dt * 0.8; if (a.foam && g.level > a.to - 0.1) g.foam = Math.min(a.foam, g.foam + dt * 0.12)
        if (on && a.cracks && !hitIce && g.level > (adds[i - 1]?.to ?? 0) + 0.012) { hitIce = true; cut.play('ice', 1.2, eyes.ice(), undefined, c.same); setTimeout(() => { if (!c.closed) ctx.audio.play('ice-crack') }, 180) } if (hitIce) g.crack(Math.min(1, U.uCrack.value + dt * 2.5))
        c.words(auto ? '' : g.level < (adds[i - 1]?.what === 'pour' ? adds[i - 1].to : 0) + 0.04 ? a.say[0] : a.say[1]); if (id === 'longjing' && on && i) stirred = Math.max(stirred, g.y > 0.6 ? 0.8 : 0); if (g.level >= a.to) { land(a); next() }
      } else {
        const on = auto ? !a.or || wait < (id === 'jar' ? 1.4 : 0) : press; if (auto || on && hand.key) { /* a held key turns the spoon by itself */ g.x = Math.sin(wait * 9) * 0.8; g.y = 0.4 + 0.3 * Math.cos(wait * 5) } g.pouring = on ? 1 : 0; { /* only a spoon that moves stirs anything */ const v = Math.min(1, Math.hypot(g.x - sx, g.y - sy) / Math.max(dt, 1e-3) / 1.1), k = on ? v : 0; sx = g.x; sy = g.y; stirred += dt * k; g.flow.even = (R?.even ?? 0.1) + 9 * k; spoon.set(k > 0.05 ? k : 0, g.cubes.length ? 1 : 0) } c.words(auto ? '' : stirred > 0.1 ? a.say[1] : a.say[0]); if (auto && !on || stirred > 1.5) next()
      }
    } else { spoon.set(0); g.slide += (0 - g.slide) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(g.slide) < 0.003) g.slide = 0; if (g.crema && R?.id === 'americano') g.crema = Math.max(0.3, g.crema - dt * 0.2); if (ends && !cut.on && (c.all || c.same) && (rest += dt) > (c.same ? 0.5 : 1.2)) give(ends) }
    g.cold += (Math.max(cooled, R?.cold && g.level > 0.3 ? 0.55 : 0) - g.cold) * (1 - Math.exp(-dt * 0.7)); while (g.landed > 0) { g.landed--; ctx.audio.play('ice-drop', { pitch: g.cubes.length % 2 ? 1 : 1.15 }) }
    pour.set(g.pouring && g.tool !== 'spoon' && !over ? 0.75 : 0, g.level); for (let n = fast > 1.5 ? 2 : 1; n--;) g.step(dt * (fast > 1.5 ? fast / 2 : fast)); if (w && h && !(c as { blind?: boolean }).blind) g.draw(dt, w, h)
  } }
}
