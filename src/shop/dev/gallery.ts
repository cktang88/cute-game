// Contact sheet of jewelry, without booting the game: /src/shop/dev/gallery.html?ids=a,b,c&cols=4&size=340
import * as THREE from 'three'
import { decode } from '../jewelry/spec.ts'
import { jewelLightOverride } from '../jewelry/smith.ts'
import { buildPiece, studioEnv } from '../jewelry/model.ts'
import { nameOf, plainName } from '../jewelry/names.ts'
const q = new URLSearchParams(location.search), ids = q.get('ids')!.split(','), cols = +(q.get('cols') ?? 4), size = +(q.get('size') ?? 340), rot = +(q.get('rot') ?? 0.35)
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), rows = Math.ceil(ids.length / cols); r.setSize(cols * size, rows * size); r.toneMapping = THREE.ACESFilmicToneMapping; r.autoClear = false; document.body.append(r.domElement)
r.setScissorTest(true)
jewelLightOverride(1) // as at the bench
ids.forEach((id, i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#2b2030'); s.add(new THREE.HemisphereLight('#fff6e8', '#6a5a68', 1.6)); const l = new THREE.DirectionalLight('#fff1d8', 3); l.position.set(2, 4, 3); s.add(l)
  void studioEnv; const o = buildPiece(decode(id)!); o.rotation.y = rot; s.add(o); const b = new THREE.Box3().setFromObject(o), sp = b.getBoundingSphere(new THREE.Sphere())
  const c = new THREE.PerspectiveCamera(24, 1, 0.01, 50); c.position.copy(sp.center).add(new THREE.Vector3(0.1, +(q.get('up') ?? 0.4), 1).normalize().multiplyScalar(sp.radius / Math.sin(0.2095))); c.lookAt(sp.center)
  const x = (i % cols) * size, y = (rows - 1 - Math.floor(i / cols)) * size; r.setViewport(x, y, size, size); r.setScissor(x, y, size, size); r.clear(); r.render(s, c)
  const t = document.createElement('div'); t.textContent = nameOf(decode(id)!) + ' / ' + plainName(decode(id)!); t.style.cssText = `position:absolute;left:${x + 8}px;top:${Math.floor(i / cols) * size + 6}px;color:#eee;font:11px sans-serif;width:${size - 16}px`; document.body.append(t)
})
;(window as any).__ready = true
