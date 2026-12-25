// The house alone, without booting the valley: node src/house/dev/shot.mjs '[{...}]' (same shot format as tools/shot.mjs)
import * as THREE from 'three'
import '../../ui/theme.css'
import type { Ctx, System } from '../../core/types.ts'
import { Emitter } from '../../core/events.ts'
import { uniforms } from '../../core/uniforms.ts'
import { items } from '../../core/items.ts'
import { createInventory } from '../../core/inventory.ts'
import { save } from '../../core/save.ts'
import { createSpace } from '../../core/space.ts'
import { interactSystem } from '../../core/interact.ts'
import { NATURE_ITEMS } from '../../data/items.ts'
import { heightAt, waterAt, inBounds } from '../../world/layout.ts'
import { createPipeline } from '../../world/index.ts'
import { critterSystems, createInput, createCamera, createPlayer, makeCritter } from '../../critters/index.ts'
import { buildItem } from '../../gather/models.ts'
import { houseSystems, houseGround } from '../index.ts'
import { uiSystems, createUi, createAudio } from '../../ui/index.ts'
const q = new URLSearchParams(location.search), quality = (q.get('q') ?? 'high') as any
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; document.getElementById('game')!.append(renderer.domElement)
const events = new Emitter(), spaces = { world: createSpace('world', heightAt, waterAt, inBounds), house: createSpace('house', houseGround, () => -Infinity, (x, z) => houseGround(x, z) > -Infinity) }
const ctx = { renderer, quality, spaces, space: spaces.house, events, uniforms, items, save, time: 0, clock: { hour: 10, day: 1, dayLength: 1440, night: 0, golden: 0, paused: false }, interactables: new Set(), makeCritter } as unknown as Ctx
items.register(NATURE_ITEMS.map(d => ({ ...d, build: () => buildItem(d.id) })))
ctx.inventory = createInventory(events, save); ctx.input = createInput(ctx); ctx.cam = createCamera(ctx); ctx.ui = createUi(ctx); ctx.audio = createAudio(ctx); ctx.player = createPlayer(ctx); ctx.pipeline = createPipeline(ctx)
ctx.enter = async (id, x, z, yaw) => { ctx.space.scene.remove(ctx.player.object); ctx.space = spaces[id]; ctx.space.scene.add(ctx.player.object); ctx.player.teleport(x, z, yaw); events.emit('space', { id }) }
const systems: System[] = [...critterSystems, ...houseSystems, interactSystem, ...uiSystems]; for (const s of systems) { const t = performance.now(); try { await s.setup?.(ctx) } catch (e) { console.error('[setup ' + s.name + ']', e) } console.info(`setup ${s.name} ${(performance.now() - t).toFixed(0)}ms`) }
const seen = new Set<string>(), update = (dt: number) => { ctx.time += dt; uniforms.uTime.value = ctx.time; const c = ctx.clock; if (!c.paused) c.hour = (c.hour + dt * 24 / c.dayLength) % 24; for (const s of systems) try { s.update?.(ctx, dt) } catch (e) { const k = s.name + (e as Error).message; if (!seen.has(k)) { seen.add(k); console.error(`[update ${s.name}]`, (e as Error).stack) } } }
;(window as any).__nochoose = true
let free: number[] | null = null
;(window as any).__game = { ctx, THREE, systems, step(sec: number, dt = 1 / 30) { for (let t = 0; t < sec - 1e-6; t += dt) update(dt) }, setCam(a: any) { free = a }, render() { if (free) { const c = ctx.cam.camera; c.position.set(free[0], free[1], free[2]); c.fov = free[6] ?? 50; c.updateProjectionMatrix(); c.lookAt(free[3], free[4], free[5]); c.updateMatrixWorld() } ctx.pipeline.render(ctx.space.scene, ctx.cam.camera, 1 / 30) } }
{ const t = performance.now(); await ctx.enter('house', 0, 4, Math.PI); console.info(`enter house ${(performance.now() - t).toFixed(0)}ms`) }
;(window as any).__ready = true
