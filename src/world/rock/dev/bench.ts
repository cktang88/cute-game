/** A small table for looking at stone. Not part of the game. */
import * as THREE from 'three'
import { type Kind, KINDS, geometry, shape, stone } from '../kit.ts'
import { stoneMaterial, PALETTES } from '../material.ts'
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement)
const sc = new THREE.Scene(); sc.background = new THREE.Color('#9fcbe8'); sc.add(new THREE.HemisphereLight('#a9c4ff', '#8a9a55', 1.5))
const sun = new THREE.DirectionalLight('#ffe9c4', 3.6); sun.position.set(-9, 12, 9); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 60 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 4; sc.add(sun)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6f9a34', roughness: 1 })); ground.receiveShadow = true; sc.add(ground)
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 300), grp = new THREE.Group(); sc.add(grp)
const mats = Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, stoneMaterial(p)]))
function put(kind: Kind, seed: number, x: number, y: number, z: number, o: { level?: number; s?: number; yaw?: number; tilt?: [number, number]; pal?: string } = {}) {
  const m = new THREE.Mesh(geometry(shape(stone(kind, seed), o.level ?? 0)), mats[o.pal ?? 'valley']); m.position.set(x, y, z); m.rotation.set(o.tilt?.[0] ?? 0, o.yaw ?? 0, o.tilt?.[1] ?? 0); m.scale.setScalar(o.s ?? 1); m.castShadow = m.receiveShadow = true; grp.add(m); return m
}
const tris = () => { let n = 0; grp.traverse(o => { const g = (o as THREE.Mesh).geometry; if (g?.index) n += g.index.count / 3 }); return n }
Object.assign(window, { THREE, scene: sc, cam, grp, put, KINDS, sun, tris, look: (a: number[], b: number[], fov = 40) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(a[0], a[1], a[2]); cam.lookAt(b[0], b[1], b[2]); r.render(sc, cam) }, wipe: () => grp.clear(), __ready: true })
