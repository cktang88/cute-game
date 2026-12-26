import * as THREE from 'three'
import './ui/theme.css'
import type { Ctx, Quality, System } from './core/types.ts'
import { Emitter } from './core/events.ts'
import { uniforms } from './core/uniforms.ts'
import { items } from './core/items.ts'
import { createInventory } from './core/inventory.ts'
import { save } from './core/save.ts'
import { valley } from './core/valley.ts'
import { leads } from './core/leads.ts'
import { createSpace } from './core/space.ts'
import { interactSystem } from './core/interact.ts'
import { settings } from './core/settings.ts'
import { photoState } from './house/photo.ts'
import { RenderScale } from './core/renderScale.ts'
import { createPerf } from './core/perf.ts'
import { covered, crispSetup } from './core/crisp.ts'
import { after, calm, resting } from './core/still.ts'
import { keepIcons } from './core/iconstore.ts'
import { sweepLod, setLod, lodStats, tickLod } from './core/lod.ts'
import './core/shadow.ts'
import { setupOnCard } from './core/onCard.ts'
import { back, lost, picturesBack, watchPicture } from './core/lost.ts'
import { leanSome } from './core/lean.ts'
import { NATURE_ITEMS } from './data/items.ts'
import { heightAt, waterAt, canGo, loadWide } from './world/layout.ts'
import { OPEN, SNOW_OPEN, WIDE } from './world/lands.ts'
import { store } from './core/store.ts'
// Each stream exports its systems from its own index. Keep this list the only wiring there is.
import { worldSystems, createPipeline } from './world/index.ts'
import { trampleSystem, tramplers, readTrample } from './world/trample.ts'
import { floraSystems } from './world/flora/index.ts'
import { critterSystems, createInput, createCamera, createPlayer, makeCritter } from './critters/index.ts'
import { callsSystem, exploreSystems } from './explore/index.ts'
import { gatherSystems } from './gather/index.ts'
import { houseSystems, houseGround } from './house/index.ts'
import { shopSystems } from './shop/index.ts'
import { cafeSystems } from './cafe/index.ts'
import { bakeSystems } from './bake/index.ts'
import { playSystems } from './play/index.ts'
import { snowmanSystems } from './snowman/index.ts'
import { throughSystems } from './through/index.ts'
import { fishSystems } from './fish/index.ts'
import { travelSystems } from './travel/index.ts'
import { uiSystems, createUi, createAudio, saveWithWarning } from './ui/index.ts'

const q = new URLSearchParams(location.search)
/** ?test=1: no animation loop; tools drive the game through window.__game. */
const TEST = q.has('test')
/** After a lost picture, what that asked for; then ?q= wins, then the player's setting, then a guess. */
const quality = (back?.q ?? q.get('q') ?? (settings.quality !== 'auto' ? settings.quality : matchMedia('(pointer: coarse)').matches ? 'medium' : 'high')) as Quality

/** The loading screen, src/load/run.js: it stands in the page before this file has come. */
type Loading = { plan(names: string[]): void; before(name: string): Promise<void> | null; after(name: string): void; done(): void; fail(text: string): void }
/** Lets the page answer keys between two steps, without the 4 ms a timer costs. */
const port = new MessageChannel(), breath = () => new Promise<void>(r => { port.port1.onmessage = () => r(); port.port2.postMessage(0) })

async function boot() {
  if (WIDE) await loadWide()
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST })
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 1.75 : quality === 'medium' ? 1.25 : 1))
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  document.getElementById('game')!.appendChild(renderer.domElement)
  setupOnCard(renderer); if (!TEST || q.has('lost')) watchPicture(renderer.domElement, quality)
  const loading = (window as unknown as { __load?: Loading }).__load

  const events = new Emitter()
  const spaces = {
    world: createSpace('world', heightAt, waterAt, canGo),
    house: createSpace('house', houseGround, () => -Infinity, (x, z) => houseGround(x, z) > -Infinity),
  }
  const ctx = {
    renderer, quality, spaces, space: spaces.world, events, uniforms, items, save, time: 0,
    clock: { hour: 9.5, day: 1, dayLength: 24 * 60, night: 0, golden: 0, paused: false },
    interactables: new Set(), makeCritter: (l: any) => { const r = makeCritter(l); tramplers.add({ object: r.root, radius: 0.5 * l.size, weight: 0.9 }); return r },
  } as unknown as Ctx
  items.register(NATURE_ITEMS)
  ctx.inventory = createInventory(events, save)
  ctx.input = createInput(ctx); ctx.cam = createCamera(ctx); ctx.ui = createUi(ctx); ctx.audio = createAudio(ctx)
  ctx.player = createPlayer(ctx); ctx.pipeline = createPipeline(ctx)
  const fade = document.getElementById('fade')!
  ctx.enter = async (id, x, z, yaw) => {
    const un = ctx.input.lock('enter'); fade.classList.add('on'); if (!TEST) await new Promise(r => setTimeout(r, 380))
    ctx.space.scene.remove(ctx.player.object); ctx.space = spaces[id]; ctx.space.scene.add(ctx.player.object)
    ctx.player.teleport(x, z, yaw); events.emit('space', { id }); fade.classList.remove('on'); un()
  }
  valley.setup(events, save, () => ctx.clock.day); leads.setup(events, save); leads.clock = () => ({ day: Math.floor(ctx.clock.day), hour: ctx.clock.hour })
  save.slice('clock', { save: () => ({ h: ctx.clock.hour, d: ctx.clock.day }), load: d => { ctx.clock.hour = d.h; ctx.clock.day = d.d } })

  const systems: System[] = [...worldSystems, ...floraSystems, ...throughSystems, ...critterSystems, trampleSystem, ...exploreSystems, ...gatherSystems, ...houseSystems, ...shopSystems, ...cafeSystems, ...bakeSystems, ...fishSystems, ...playSystems, callsSystem, ...snowmanSystems, ...travelSystems, interactSystem, ...uiSystems]
  loading?.plan([...systems.map(s => s.name), 'lod'])
  for (const s of systems) {
    await loading?.before(s.name); const t = performance.now()
    try { await s.setup?.(ctx) } catch (e) { console.error(`[setup ${s.name}]`, e) }
    if (TEST) console.info(`setup ${s.name} ${(performance.now() - t).toFixed(0)}ms`)
    loading?.after(s.name); await breath()
  }
  if (!q.has('fresh')) save.loadAll()
  store.set('mosswick-open', JSON.stringify([...OPEN, ...(SNOW_OPEN ? ['snow'] : [])])) // for the loading screen's tips of next time
  await picturesBack(ctx)
  const AWAY = !TEST || q.has('away'); await loading?.before('lod'); sweepLod(ctx, Infinity, AWAY); loading?.after('lod'); if (TEST) console.info(`setup lod ${lodStats.ms.toFixed(0)}ms, ${lodStats.meshes} meshes`)
  let sweepAt = 1

  const update = (dt: number) => {
    ctx.time += dt; uniforms.uTime.value = ctx.time
    const c = ctx.clock
    if (!c.paused) { c.hour += dt * 24 / c.dayLength; if (c.hour >= 24) { c.hour -= 24; c.day++; events.emit('day', { day: c.day }) } }
    for (const s of systems) { try { s.update?.(ctx, dt) } catch (e) { const k = `${s.name}:${(e as Error).message}`; if (!seen.has(k)) { seen.add(k); console.error(`[update ${s.name}]`, e) } } }
    leads.tick(dt)
    if (ctx.time > sweepAt) { sweepAt = ctx.time + 0.5; sweepLod(ctx, 3, AWAY) }; if (AWAY) tickLod()
    leanSome(ctx, !!(globalThis as { __lodBusy?: () => boolean }).__lodBusy?.())
    const p = ctx.player.position; uniforms.uPlayer.value.set(p.x, p.y, p.z, 0.7)
  }
  const seen = new Set<string>()
  const render = (dt: number) => ctx.pipeline.render(ctx.space.scene, ctx.cam.camera, dt)
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); ctx.cam.camera.aspect = innerWidth / innerHeight; ctx.cam.camera.updateProjectionMatrix(); ctx.pipeline.resize(innerWidth, innerHeight) })
  const keep = () => { if (!(window as any).__nosave) save.write() }
  for (const e of ['beforeunload', 'pagehide']) addEventListener(e, keep)
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep() }) // a phone drops a page without a word
  if (!TEST) setInterval(() => saveWithWarning(ctx), 30000)

  // Test and debugging hooks. See tools/shot.mjs.
  let free: number[] | null = null
  ;(window as any).__game = {
    ctx, THREE, layout: await import('./world/layout.ts'), systems, errors: seen, setLod, readTrample: (x: number, z: number) => readTrample(ctx, x, z),
    step(sec: number, dt = 1 / 30) { for (let t = 0; t < sec - 1e-6; t += dt) update(dt) },
    render() { if (free) { const c = ctx.cam.camera; c.position.set(free[0], free[1], free[2]); c.lookAt(free[3], free[4], free[5]); c.updateMatrixWorld() } render(1 / 30) },
    /** Fixed camera: [x,y,z, lookx,looky,lookz], or null. */
    setCam(a: number[] | null) { free = a },
  }
  crispSetup(quality); update(1 / 60); render(1 / 60); loading?.done()
  if (!TEST) {
    void keepIcons()
    const perf = createPerf(ctx, performance.now()), native = renderer.getPixelRatio()
    const scale = !q.has('q') && settings.quality === 'auto' && native > 1 ? new RenderScale(native) : null
    let last = performance.now()
    renderer.setAnimationLoop(t => {
      if (lost.on) return
      const ms = t - last, dt = Math.min(0.05, Math.max(0.001, ms / 1000)), w = performance.now()
      const move = calm(ctx.ui.openPanel, dt); last = t; if (move !== null) update(move)
      const step = performance.now() - w
      const playing = !document.hidden && !ctx.ui.openPanel && !ctx.input.locked && ctx.space.id === 'world'
      if (scale) {
        if (playing) scale.sample(ms, step, perf.timer.ms)
        else scale.pause()
      }
      if (!covered(ctx.ui.openPanel, ms) && !resting(ctx.ui.openPanel)) {
        // Resize only on frames that redraw the canvas. Photos keep full resolution.
        const ratio = scale && !photoState.on ? scale.ratio : native
        if (scale && renderer.getPixelRatio() !== ratio) {
          renderer.setPixelRatio(ratio)
          ctx.pipeline.resize(innerWidth, innerHeight)
        }
        perf.timer.begin(perf.open || (!!scale && playing))
        render(dt); after(ctx.ui.openPanel, renderer.domElement)
        perf.timer.end()
      }
      perf.show(ms, performance.now() - w, step)
    })
  }
  ;(window as any).__ready = true
}
boot().catch(e => { console.error('[boot]', e); (window as unknown as { __load?: Loading }).__load?.fail(/webgl/i.test(String(e)) ? 'This browser gives no 3D picture (WebGL 2). Another browser may, or the same one with its graphics switched on.' : 'Something would not go in its place, and the valley did not open.') })
