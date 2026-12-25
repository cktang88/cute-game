// Look at a prop alone, quickly: /src/shop/dev/props.html?m=stall0&cam=0,1.6,6&look=0,1.2,0
import * as THREE from 'three'
import { buildStall } from '../stallmodel.ts'
import { jewelTick } from '../jewelry/model.ts'
import { kitTick } from '../kit.ts'
import * as P from '../props.ts'
const q = new URLSearchParams(location.search), v = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number) as [number, number, number]
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(r.domElement)
const s = new THREE.Scene(); s.background = new THREE.Color('#bcd8e2'); s.add(new THREE.HemisphereLight('#cfe6ff', '#8a8a50', 1.4)); const l = new THREE.DirectionalLight('#ffe9c4', 3.4); l.position.set(5, 7, 6); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.02; s.add(l)
const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7f9d4c' })); g.receiveShadow = true; s.add(g)
const flat = () => 0, m = q.get('m') ?? 'stall0'; s.add(m.startsWith('stall') ? buildStall(+m[5] as 0, flat) : (P as any)[m](flat)); jewelTick(); kitTick()
const c = new THREE.PerspectiveCamera(+(q.get('fov') ?? 40), innerWidth / innerHeight, 0.05, 100); c.position.set(...v('cam', '0.8,1.7,7')); c.lookAt(...v('look', '0,1.3,0')); r.render(s, c); r.render(s, c); console.warn('tris', r.info.render.triangles, 'calls', r.info.render.calls); (window as any).__ready = true
