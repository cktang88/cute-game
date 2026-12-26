/** A small table for looking at stone. Not part of the game. */
import * as THREE from 'three'
import { type Kind, KINDS, geometry, shape, stone } from '../kit.ts'
import { stoneMaterial, turfMaterial, PALETTES } from '../material.ts'
import { heightAt } from '../../layout.ts'
import { type Hill, blades, skin, stack, turf } from '../stack.ts'
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement)
const sc = new THREE.Scene(); sc.background = new THREE.Color('#9fcbe8'); sc.add(new THREE.HemisphereLight('#a9c4ff', '#8a9a55', 1.5))
const sun = new THREE.DirectionalLight('#ffe9c4', 3.6); sun.position.set(-9, 12, 9); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 4; sc.add(sun.target); sc.add(sun)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6f9a34', roughness: 1 })); ground.receiveShadow = true; sc.add(ground)
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 300), grp = new THREE.Group(); sc.add(grp)
const mats = Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, stoneMaterial(p)]))
function put(kind: Kind, seed: number, x: number, y: number, z: number, o: { level?: number; s?: number; yaw?: number; tilt?: [number, number]; pal?: string } = {}) {
  const m = new THREE.Mesh(geometry(shape(stone(kind, seed), o.level ?? 0)), mats[o.pal ?? 'valley']); m.position.set(x, y, z); m.rotation.set(o.tilt?.[0] ?? 0, o.yaw ?? 0, o.tilt?.[1] ?? 0); m.scale.setScalar(o.s ?? 1); m.castShadow = m.receiveShadow = true; grp.add(m); return m
}
const lawn = new THREE.MeshStandardMaterial({ color: '#6f9a34', roughness: 1 }), cushion = turfMaterial(), leaf = turfMaterial(true)
function wall(f: Hill, level = 0, w = 40, tuft = .26) {
  const t0 = performance.now(), b = stack(f), T = turf(b, level, f.h), t1 = performance.now(), parts: [THREE.BufferGeometry, THREE.Material, string][] = [[geometry(skin(b, level, f.h)), mats.valley, 'stone'], [geometry(T), cushion, 'turf'], [geometry(blades(T.roots, level ? 3 : 8, tuft, 5)), leaf, 'blades']]
  const N = 160, P = new THREE.PlaneGeometry(w, w, N, N).rotateX(-Math.PI / 2), a = P.attributes.position, [mx, mz] = f.at((f.s0 + f.s1) / 2); for (let i = 0; i < a.count; i++) { a.setX(i, a.getX(i) + mx); a.setZ(i, a.getZ(i) + mz); a.setY(i, f.h(a.getX(i), a.getZ(i))) } P.computeVertexNormals(); parts.push([P, lawn, 'lawn'])
  for (const [g, m, n] of parts) { const o = new THREE.Mesh(g, m); o.name = n; o.castShadow = n !== 'lawn' && n !== 'blades'; o.receiveShadow = true; grp.add(o) }
  console.warn(`wall: ${b.length} blocks, ${parts.map(p => p[2] + ' ' + p[0].index!.count / 3).join(', ')}, stacked ${(t1 - t0).toFixed()} ms, all ${(performance.now() - t0).toFixed()} ms`); return b
}
/** The real hill beside Veil Falls. */
const LIP = [133.2, -125.4], OUT = [-.33, .944], SIDE = [.944, .33]
const veil = (s0: number, s1: number, seed: number): Hill => ({ s0, s1, seed, reach: 30, tall: 8, wide: 6, at: s => [LIP[0] + SIDE[0] * s + OUT[0] * 17, LIP[1] + SIDE[1] * s + OUT[1] * 17], into: () => [-OUT[0], -OUT[1]], h: heightAt })
/** A bank five metres high, to learn stacking on. */
const bank = (seed: number): Hill => ({ s0: -7, s1: 7, seed, reach: 12, tall: 2.5, wide: 2.3, at: s => [s, 4], into: () => [0, -1], h: (x, z) => { const u = Math.min(1, Math.max(0, (1 - z + Math.sin(x * .5) * .8) / 4)); return 5 * u * u * (3 - 2 * u) - .01 } })
const tris = () => { let n = 0; grp.traverse(o => { const g = (o as THREE.Mesh).geometry; if (g?.index) n += g.index.count / 3 }); return n }
Object.assign(window, { THREE, ground, scene: sc, cam, grp, put, wall, bank, veil, heightAt, KINDS, sun, tris, look: (a: number[], b: number[], fov = 40) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(a[0], a[1], a[2]); cam.lookAt(b[0], b[1], b[2]); r.render(sc, cam) }, wipe: () => grp.clear(), __ready: true })
