// Pieces on animals, without booting the game: /src/shop/dev/worn.html?ids=a,b&on=fox,owl&view=head|chest|bust|paw|leg|tail|all&cols=4&size=400&rot=0.5  (every id on every animal)
import * as THREE from 'three'
import { makeCritter } from '../../critters/index.ts'
import { env } from '../../critters/rig.ts'
import { DEFAULT_LOOK } from '../../critters/player.ts'
import '../jewelry/worn.ts'
import type { Species } from '../../core/types.ts'
const q = new URLSearchParams(location.search), ids = q.get('ids')!.split(','), on = (q.get('on') ?? 'redpanda,fox,bunny,otter,hedgehog,badger,mouse,squirrel,frog,owl,deer,cat').split(','), cols = +(q.get('cols') ?? 4), size = +(q.get('size') ?? 400), rot = +(q.get('rot') ?? 0.5), view = q.get('view') ?? 'head'
/** the player's own first coat */ const HERO = q.has('hero'), rots = (q.get('rots') ?? String(rot)).split(',').map(Number)
const COAT: Record<string, [string, string, string]> = { redpanda: ['#b5522c', '#f3e2cc', '#3a2018'], fox: ['#d0743a', '#f6ead8', '#4a2a1c'], bunny: ['#cbb8a4', '#f6efe6', '#8a7468'], otter: ['#7a5a42', '#d9c4a8', '#4a3426'], hedgehog: ['#8a6a50', '#eadac2', '#4e3a2c'], badger: ['#7c7d80', '#f4f1ea', '#1f1e22'], mouse: ['#a89a90', '#efe6da', '#d49a94'], squirrel: ['#a8562e', '#f2e0c6', '#5a2e1a'], frog: ['#7fa052', '#e6e8b8', '#4e6a34'], owl: ['#8a5f3c', '#ecd6b2', '#4a2f20'], deer: ['#a9764c', '#f0e0c8', '#5a3a26'], cat: ['#6e6a72', '#ece6e0', '#38343c'] }
const all = on.flatMap(s => ids.flatMap(id => rots.map(a => [s, id, a] as const))), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), rows = Math.ceil(all.length / cols); r.setSize(cols * size, rows * size); r.toneMapping = THREE.ACESFilmicToneMapping; r.autoClear = false; r.setScissorTest(true); document.body.append(r.domElement)
const AT = { head: [0.72, 1.0], chest: [0.47, 0.5], paw: [0.34, 0.42], all: [0.55, 1.34], bust: [0.56, 0.8], leg: [0.12, 0.42], tail: [0.32, 0.8] }[view] ?? [0.7, 0.7]
all.forEach(([sp, id, rot], i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#5d6f63'); s.add(new THREE.HemisphereLight('#fff6e8', '#7a6a68', 2)); const l = new THREE.DirectionalLight('#fff1d8', 2.6); l.position.set(2, 4, 3); s.add(l)
  const c = new THREE.PerspectiveCamera(24, 1, 0.01, 50); env.camera = c; const [base, belly, accent] = COAT[sp], t0 = performance.now(), k = makeCritter({ ...(HERO && sp === 'redpanda' ? { ...DEFAULT_LOOK, ...(q.has('bare') ? { scarf: undefined, bag: undefined } : {}) } : { species: sp as Species, base, belly, accent, eyes: '#3a2418', size: 1, fluff: 0.55 }), ...(id.includes('+') ? { jewels: id.split('+') } : { necklace: id }) }), H = k.height; const spent = performance.now() - t0; if (q.has('time')) console.warn(sp, id.slice(3, 40), Math.round(spent) + ' ms'); const DO = q.get('do') ?? ''; if (DO && DO !== 'glide') void k.act(DO); for (let j = 0; j < +(q.get('n') ?? 14); j++) k.update(0.05, { speed: 0, grounded: DO !== 'glide', gliding: DO === 'glide' }); s.add(k.root)
  c.position.set(0, H * AT[0], 0).add(new THREE.Vector3(Math.sin(rot), 0.08, Math.cos(rot)).multiplyScalar(H * AT[1] / 2 / Math.tan(0.2095))); c.lookAt(0, H * AT[0], 0); s.updateMatrixWorld(true); const x = (i % cols) * size, y = (rows - 1 - Math.floor(i / cols)) * size; r.setViewport(x, y, size, size); r.setScissor(x, y, size, size); r.clear(); r.render(s, c)
  const t = document.createElement('div'); t.textContent = sp; t.style.cssText = `position:absolute;left:${x + 8}px;top:${Math.floor(i / cols) * size + 6}px;color:#fff;font:12px sans-serif`; document.body.append(t)
})
;(window as any).__ready = true
