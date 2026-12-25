/** Every fish side by side under one lamp, for looking at. ?id=fish-perch for one alone, ?yaw=0.6 */
import * as THREE from 'three'
import { KINDS } from '../kinds.ts'
import { buildFind } from '../finds.ts'
import { buildFish, swim } from '../model.ts'
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement)
const s = new THREE.Scene(); s.background = new THREE.Color('#6d8d92'); s.add(new THREE.HemisphereLight('#cfe6ff', '#6a7a4a', 1.6)); const key = new THREE.DirectionalLight('#fff0d4', 3.4); key.position.set(-3, 5, 4); s.add(key); const rim = new THREE.DirectionalLight('#cfe6ff', 1.2); rim.position.set(4, 2, -4); s.add(rim)
const env = new THREE.Scene(); env.background = new THREE.Color('#8fb0b8'); for (const [x, y, z, w, h, k] of [[0, 6, 0, 8, 8, 3], [-6, 3, 4, 3, 5, 4], [6, 0, 3, 2, 6, 1.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m) }; { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: '#2f4a2c' })); m.rotation.x = -Math.PI / 2; m.position.y = -4; env.add(m) }
s.environment = new THREE.PMREMGenerator(r).fromScene(env, 0.03).texture; s.environmentIntensity = 0.7
const odd = (q.get('odd') ?? '').split(',').filter(Boolean) as ('boot' | 'bottle')[], list = q.get('id') ? KINDS.filter(k => q.get('id')!.split(',').includes(k.id)) : KINDS, cols = +(q.get('cols') ?? Math.ceil(Math.sqrt(list.length))), rows = Math.ceil(list.length / cols), gw = 1.12, gh = +(q.get('gh') ?? 0.55), cam = new THREE.PerspectiveCamera(16, W / H, 0.1, 50), hgt = Math.max(rows * gh, cols * gw * H / W); cam.position.set(0, 0, hgt / 2 / Math.tan(8 * Math.PI / 180))
list.forEach((k, i) => { const f = buildFish(k.id, k.shape, k.skin, i + 1); f.rotation.y = Math.PI / 2 * -1 + +(q.get('yaw') ?? 0.25); f.rotation.order = 'YXZ'; f.position.set((i % cols - (cols - 1) / 2) * gw, ((rows - 1) / 2 - Math.floor(i / cols)) * gh, 0); for (let j = 0; j < 9; j++) swim(f, i, 0.2); f.userData.bend.z = +(q.get('curl') ?? 0); s.add(f) })
odd.forEach((o, i) => { const f = buildFind(o, null as never, ''); f.rotation.set(0.15, -Math.PI / 2 + +(q.get('yaw') ?? 0.25), 0, 'YXZ'); f.position.set(i * 1.1 - 0.55, 0, 0.8); s.add(f) })
r.render(s, cam); (window as unknown as { __ready: boolean }).__ready = true
