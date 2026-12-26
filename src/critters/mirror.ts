import * as THREE from 'three'
import type { CritterLook, Ctx, System } from '../core/types.ts'
import { chosen } from './player.ts'
import { GLIDERS } from './props.ts'
import { adorn, createRig, type CritterRigX } from './rig.ts'
import { SPECIES, speciesDef } from './species.ts'
import { WARDROBE } from './wear.ts'

/** Dyes nobody is born with, but might wear well. */
const FUR = ['#c9622f', '#8a4a2c', '#5c4030', '#26262c', '#74808e', '#b9966e', '#e2bd88', '#f3efe8', '#a8502a', '#dc9446', '#6a7a5a', '#3f6a6c', '#5d6a9a', '#8a5a80', '#c98a92']
const PALE = ['#f7ead6', '#ffffff', '#ecd9bd', '#dcc3a0', '#c4c5cb', '#3a2320', '#1f1e22', '#4a3026', '#6e3a52', '#34505a', '#e8a8b8', '#e5b45a']
const EYES = ['#3b2416', '#1f1410', '#8a5414', '#d98a1a', '#7a9a3a', '#5a9a5a', '#4a86b8', '#4a7a9a', '#6a5aa0', '#a04a5a']
const CSS = `.mirror{display:grid;grid-template-columns:minmax(220px,1fr) minmax(300px,1.15fr);gap:18px;height:min(600px,70vh);min-height:0}.mirror .stand{position:relative;border-radius:var(--radius);overflow:hidden;background:var(--sky);touch-action:none;cursor:grab;min-height:240px}.mirror .stand:active{cursor:grabbing}.mirror canvas{position:absolute;inset:0;width:100%!important;height:100%!important}.mirror .opts{overflow:auto;padding-right:6px;display:flex;flex-direction:column;gap:14px;scrollbar-width:thin;scrollbar-color:var(--spruce) transparent}
.mirror .kinds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.mirror .kinds button{padding:4px 2px 6px;border-radius:var(--radius-s);background:var(--panel-2);text-align:center;font-weight:700;font-size:var(--t-s);line-height:1.1}.mirror .kinds img{display:block;width:100%;aspect-ratio:1;object-fit:contain}.mirror .kinds button:hover{background:var(--panel-3)}.mirror .kinds button[aria-pressed=true]{background:var(--spruce);color:var(--paper)}
.mirror .sw{display:flex;flex-wrap:wrap;gap:6px}.mirror .sw button{width:30px;height:30px;border-radius:50%;border:2px solid #14302f33;transition:transform .2s var(--spring)}.mirror .sw button:hover{transform:scale(1.14)}.mirror .sw button[aria-pressed=true]{box-shadow:0 0 0 2px var(--panel),0 0 0 4.5px var(--ink)}.mirror .coats{display:flex;flex-wrap:wrap;gap:6px}.mirror .coats button{display:flex;align-items:center;gap:7px;padding:5px 11px 5px 6px;border-radius:99px;background:var(--panel-2);font-weight:700}.mirror .coats i{width:24px;height:24px;border-radius:50%;border:1.5px solid #14302f33}.mirror .coats button[aria-pressed=true]{background:var(--spruce);color:var(--paper)}
.mirror h3{font:800 var(--t)/1.2 var(--font);margin-bottom:6px}.mirror .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.mirror .chips{display:flex;flex-wrap:wrap;gap:6px}.mirror .chips button{padding:5px 11px;border-radius:var(--radius-s);background:var(--panel-2);font-weight:600}.mirror .chips button:hover{background:var(--panel-3)}.mirror .chips button[aria-pressed=true]{background:var(--spruce);color:var(--paper)}.mirror .foot{display:flex;gap:8px;position:absolute;left:12px;right:12px;bottom:12px;justify-content:space-between}
@media (max-width:620px){.mirror{grid-template-columns:minmax(0,1fr);grid-template-rows:38% minmax(0,1fr)}}`
let live: { rig: CritterRigX; frame(dt: number): void } | null = null
const portraits = new Map<string, string>()
const h = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

/** Look in the mirror: change species, coat, eyes and clothes. Saves itself. */
export function openMirror(ctx: Ctx, first = false) {
  if (live) return; if (!document.getElementById('mirror-css')) { const s = h('style'); s.id = 'mirror-css'; s.textContent = CSS; document.head.append(s) }
  const L: CritterLook = { ...ctx.player.look }
  const el = h('div', 'mirror'), stand = h('div', 'stand'), opts = h('div', 'opts'); el.append(stand, opts)
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.setPixelRatio(Math.min(2, devicePixelRatio)); stand.append(r.domElement)
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30), sun = new THREE.DirectionalLight('#ffe6c0', 3.3), rim = new THREE.DirectionalLight('#a9d2ff', 1.5); sun.position.set(2.2, 3.4, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.6, bottom: -1 }); sun.shadow.normalBias = 0.02; rim.position.set(-3, 2, -3)
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.85, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4d8a83', roughness: 1 })), ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.74, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f1e4c4', roughness: 1 })); rug.receiveShadow = true; ring.position.y = 0.002; ring.receiveShadow = true
  sc.add(new THREE.HemisphereLight('#eaf4ff', '#b99a78', 1.7), sun, rim, rug, ring)
  const rig = createRig(L, true); rig.studio = true; sc.add(rig.root)
  const pics = (): void => { // little portraits of everyone, made once
    const todo = SPECIES.find(s => !portraits.has(s)); if (!todo || !live) return
    const q = createRig({ species: todo, size: 1, fluff: 0.7, ...speciesDef(todo).coats[0] }, true); q.studio = q.awake = true; for (let i = 0; i < 20; i++) q.update(1 / 30, { speed: 0, grounded: true }); q.lookAt(new THREE.Vector3(0, 0.8, 4)); for (let i = 0; i < 20; i++) q.update(1 / 30, { speed: 0, grounded: true })
    rig.root.visible = rug.visible = ring.visible = false; sc.add(q.root); const w = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), y = todo === 'bunny' ? 0.98 : 0.86; r.setPixelRatio(1); r.setSize(132, 132, false); cam.aspect = 1; cam.updateProjectionMatrix(); cam.position.set(0.5, y + 0.06, todo === 'bunny' ? 2.6 : 2.15); cam.lookAt(0, y, 0); r.render(sc, cam); const u = r.domElement.toDataURL(); portraits.set(todo, u); sc.remove(q.root); q.dispose(); rig.root.visible = rug.visible = ring.visible = true; r.setPixelRatio(pr); r.setSize(w.x, w.y, false)
    const im = el.querySelector<HTMLImageElement>(`img[data-s=${todo}]`); if (im) { im.src = u; im.style.visibility = '' } live.frame(1 / 60); setTimeout(pics, 30)
  }
  let spin = 0.35, vel = 0, drag: number | null = null, zoom = 0, zt = 0, W = 0, Hh = 0
  stand.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('button')) return; drag = e.clientX; stand.setPointerCapture(e.pointerId) }); stand.addEventListener('pointerup', () => { drag = null }); stand.addEventListener('pointermove', e => { if (drag !== null) { vel = (e.clientX - drag) * 0.35; spin += (e.clientX - drag) * 0.011; drag = e.clientX } }); stand.addEventListener('wheel', e => { e.preventDefault(); zt = Math.max(0, Math.min(1, zt - e.deltaY * 0.002)) }, { passive: false })
  const frame = (dt: number) => {
    const w = stand.clientWidth, hh = stand.clientHeight; if (w && hh && (w !== W || hh !== Hh)) { W = w; Hh = hh; r.setSize(w, hh, false) } if (!W) return
    if (drag === null) { spin += vel * dt; vel *= Math.exp(-dt * 3); if (Math.abs(vel) < 0.05) spin += (Math.round((spin - 0.3) / 6.2832) * 6.2832 + 0.3 - spin) * dt * 0.25 } zoom += (zt - zoom) * Math.min(1, dt * 7)
    rig.root.rotation.y = spin; rig.update(dt, { speed: 0, grounded: true }); const tall = rig.height + (L.species === 'bunny' || L.species === 'deer' ? 0.32 : 0.2), y = tall * (0.5 + zoom * 0.17), d = Math.max(tall * 2.5, tall * 2.1 / Math.min(1, W / Hh)) * (1 - zoom * 0.52); cam.aspect = W / Hh; cam.position.set(0, y + d * 0.1, d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); r.render(sc, cam)
  }
  const changed = (kind = '') => { rig.setLook(L); if (kind === 'wear') void rig.act('cheer'); else if (kind === 'kind') void rig.act('wave'); ctx.audio.play('ui-click'); draw(); live?.frame(1 / 60) }
  const group = (name: string, body: HTMLElement) => { const s = h('section'); s.append(h('h3', '', name), body); return s }
  const pick = (cls: string, list: readonly string[], cur: string | undefined, set: (v: string) => void, make: (b: HTMLElement, v: string) => void) => { const w = h('div', cls); for (const v of list) { const b = h('button') as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-pressed', String(cur === v)); make(b, v); b.onclick = () => set(v); w.append(b) } return w }
  const sw = (list: string[], key: 'base' | 'belly' | 'accent' | 'eyes', name: string) => { const all = list.includes(L[key]) ? list : [L[key], ...list]; return pick('sw', all, L[key], v => { L[key] = v; changed() }, (b, v) => { b.style.background = v; b.setAttribute('aria-label', `${name} ${v}`) }) }
  const wear = (key: 'hat' | 'scarf' | 'glasses' | 'bag') => { const o: Record<string, string> = WARDROBE[key]; return pick('chips', ['', ...Object.keys(o)], L[key] ?? '', v => { L[key] = v || undefined; changed('wear') }, (b, v) => { b.textContent = v ? o[v] : 'None' }) }
  const slide = (key: 'size' | 'fluff', min: number, max: number) => { const i = h('input', 'slider') as HTMLInputElement; Object.assign(i, { type: 'range', min: String(min), max: String(max), step: '0.02', value: String(L[key]) }); i.setAttribute('aria-label', key); i.style.width = '100%'; i.oninput = () => { L[key] = +i.value; rig.setLook(L) }; return i }
  const draw = () => {
    const y = opts.scrollTop, focus = document.activeElement && opts.contains(document.activeElement) ? [...opts.querySelectorAll('button,input')].indexOf(document.activeElement) : -1; opts.replaceChildren()
    const d = speciesDef(L.species), coat = d.coats.find(c => c.base === L.base && c.belly === L.belly && c.accent === L.accent)?.name
    opts.append(group('Who is this', pick('kinds', SPECIES, L.species, v => { L.species = v as CritterLook['species']; const { name: _, ...c } = speciesDef(L.species).coats[0]; Object.assign(L, c); changed('kind') }, (b, v) => { const im = h('img') as HTMLImageElement; im.dataset.s = v; im.alt = ''; if (portraits.has(v)) im.src = portraits.get(v)!; else im.style.visibility = 'hidden'; b.append(im, speciesDef(v as CritterLook['species']).name) })))
    opts.append(group('Coat', pick('coats', d.coats.map(c => c.name), coat, v => { const { name: _, ...c } = d.coats.find(q => q.name === v)!; Object.assign(L, c); changed() }, (b, v) => { const c = d.coats.find(q => q.name === v)!, i = h('i'); i.style.background = `linear-gradient(135deg, ${c.base} 52%, ${c.belly} 52%)`; b.append(i, v) })))
    opts.append(group('Main colour', sw(FUR, 'base', 'Main colour')), group('Under and paws', sw(PALE, 'belly', 'Second colour')), group('Markings', sw(PALE, 'accent', 'Markings')), group('Eyes', sw(EYES, 'eyes', 'Eyes')))
    const two = h('div', 'two'); two.append(group('Size', slide('size', 0.84, 1.16)), group('Fluff', slide('fluff', 0, 1))); opts.append(two)
    opts.append(group('Hat', wear('hat')), group('Scarf', wear('scarf')), group('Glasses', wear('glasses')), group('Bag', wear('bag')), group('For gliding', pick('chips', GLIDERS, L.glider ?? 'patchwork', v => { L.glider = v; changed() }, (b, v) => { b.textContent = v === 'leaf' ? 'One very good leaf' : 'Patchwork umbrella' })))
    for (const [name, body] of adorn.row?.(ctx, L, () => changed('wear')) ?? []) opts.append(group(name, body))
    opts.scrollTop = y; if (focus >= 0) opts.querySelectorAll<HTMLElement>('button,input')[focus]?.focus({ preventScroll: true })
  }
  const foot = h('div', 'foot'), dice = h('button', 'btn small', 'Surprise me') as HTMLButtonElement, ok = h('button', 'btn main', first ? 'That\'s me' : 'Keep it') as HTMLButtonElement
  dice.onclick = () => { const a = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)], sp = a(SPECIES), { name: _, ...c } = a(speciesDef(sp).coats), may = (k: keyof typeof WARDROBE, p: number) => Math.random() < p ? a(Object.keys(WARDROBE[k])) : undefined; Object.assign(L, c, { species: sp, hat: may('hat', 0.45), scarf: may('scarf', 0.6), glasses: may('glasses', 0.35), bag: may('bag', 0.6), size: 0.9 + Math.random() * 0.2, fluff: 0.3 + Math.random() * 0.7 }); changed('kind') }
  ok.onclick = () => ctx.ui.close('mirror'); foot.append(dice, ok); stand.append(foot)
  live = { rig, frame }; draw(); setTimeout(pics, 60)
  ctx.ui.open({ id: 'mirror', title: first ? 'Who lives here' : 'The mirror', element: el, width: 'full', side: 'center', onClose: () => { live = null; ctx.player.setLook(L); chosen.look = true; ctx.save.write(); rig.dispose(); r.dispose(); r.forceContextLoss() } })
}
let wait = 0
export const mirrorSystem: System = {
  name: 'mirror',
  update(ctx, dt) {
    live?.frame(dt)
    // a new game begins at the mirror, once the title has cleared
    if (!chosen.look && !live && !new URLSearchParams(location.search).has('test')) { if (ctx.input.locked || ctx.ui.openPanel) wait = 0; else if ((wait += dt) > 2.6) { chosen.look = true; openMirror(ctx, true) } }
  },
}
