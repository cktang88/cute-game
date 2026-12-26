/**
 * Dorrit's drawer. It belongs to no day and announces nothing: no letter, no mark, no task. Once she has told you of it (her first story), you may ask to try one. One envelope at a time is in the bag; everything there is to know is on its outside, and in knowing the neighbours.
 * Each that arrives leaves one small thing in the valley for good. The words: people/drawer.ts. Her own later story (people/b.ts, s2 on) is about the letters that are for nobody here.
 */
import * as THREE from 'three'
import { dev } from '../core/dev.ts'
import { pace } from '../core/pace.ts'
import type { Ctx } from '../core/types.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { registerItemAction } from '../ui/registry.ts'
import { clearGround } from '../world/flora/api.ts'
import { heightAt } from '../world/layout.ts'
import { body, type Body } from './folk.ts'
import { style } from './jewelry/bench.ts'
import { letter } from './opening.ts'
import { ASKS, LAST, OPEN, STRAYS, type Stray } from './people/drawer.ts'
import { did, h, person, rich, S, warm } from './state.ts'
import { news, shows, speak, type Last } from './talk.ts'

const has = (k: string) => S.did.includes(k), item = (s: Stray) => 'stray-' + s.id, day = (c: Ctx) => Math.floor(c.clock.day)
/** In S.did: dr-<id> it is with you; dr-<id>@<day> it has arrived; dr-<id>-told Dorrit knows; dr-<id>-later they have said how it went on; dr-<id>-<who> they have looked at it. */
const home = (s: Stray) => { const m = S.did.find(d => d.startsWith(`dr-${s.id}@`)); return m ? +m.slice(s.id.length + 4) : -1 }
const held = () => STRAYS.find(s => has('dr-' + s.id) && home(s) < 0), next = () => STRAYS.find(s => !has('dr-' + s.id)), arrived = () => STRAYS.filter(s => home(s) >= 0)

// ---------------------------------------------------------------- the envelope
const CSS = `.dr-env { width: 100%; display: block; filter: drop-shadow(0 10px 14px #0003) } .dr { display: flex; flex-direction: column; gap: 14px } .dr p { margin: 0; text-wrap: pretty } .dr-do { display: flex; gap: 10px; flex-wrap: wrap }
.dr-said { display: flex; flex-direction: column; gap: 7px; border-top: 1px solid color-mix(in srgb, var(--ink) 16%, transparent); padding-top: 12px } .dr-said b { font-weight: 700 }`
const STAMP: Record<Stray['stamp'], string> = {
  sheep: '<ellipse cx="0" cy="2" rx="17" ry="12" fill="#fff8e6"/><circle cx="16" cy="-5" r="6" fill="#4b4038"/><path d="M-9 12v8M7 12v8" stroke="#4b4038" stroke-width="3"/>',
  wall: '<path d="M-20 14h40M-20 5h40M-20 -4h40M-9 -4v9M7 -4v9M-1 5v9M14 5v9M-15 5v9" stroke="#fff8e6" stroke-width="2.4" fill="none"/>',
  hinge: '<path d="M-18 -11h16v24h-16zM2 -11h16v24h-16z" fill="#fff8e6"/><path d="M0 -15v32" stroke="#e5b94f" stroke-width="5"/><g fill="#33413f"><circle cx="-11" cy="-4" r="2"/><circle cx="-11" cy="7" r="2"/><circle cx="11" cy="-4" r="2"/><circle cx="11" cy="7" r="2"/></g>',
  plate: '<circle r="18" fill="#fff8e6"/><circle r="11" fill="none" stroke="#7f98b8" stroke-width="2.6"/>',
  ticket: '', hat: '<path d="M-22 9q22 8 44 0q-3 -5 -10 -6l-3 -14q-9 -5 -18 0l-3 14q-7 1 -10 6z" fill="#fff8e6"/><path d="M-12 0q12 4 24 0" stroke="#b5533c" stroke-width="4" fill="none"/>' }
const INKS: Record<Stray['stamp'], string> = { sheep: '#5f8f6a', wall: '#8a7a62', hinge: '#4c6a7d', plate: '#8a5a78', ticket: '#f3e2b0', hat: '#3f4f63' }
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
/** The address, with what the rain has done to it: ~ is where nothing can be read. */
function front(s: Stray) {
  let blots = ''; const rows = s.front.map((l, i) => { const y = 132 + i * 38, clean = l.replace(/~+/, ''), cut = l.indexOf('~'); if (cut >= 0) { const x = 58 + cut * 12.3, w = (l.match(/~/g) ?? []).length * 15; blots += `<g filter="url(#dr-wet)" fill="${s.ink}"><ellipse cx="${x + w / 2}" cy="${y - 7}" rx="${w / 2 + 16}" ry="17" opacity=".42"/><ellipse cx="${x + w * 0.3}" cy="${y + 7}" rx="${w / 4 + 8}" ry="10" opacity=".34"/><path d="M${x + 6} ${y - 6}q${w / 4} -9 ${w / 2} 0t${w / 2} 0" stroke="${s.ink}" stroke-width="5" fill="none" opacity=".5"/></g>` } return `<text x="52" y="${y}">${esc(clean)}</text>` }).join('')
  const st = s.stamp === 'ticket' ? `<g transform="translate(398 62) rotate(7)"><path d="M-40 -24h80v48h-80l-10 -12v-24z" fill="#ecd48c" stroke="#8a6b2c" stroke-width="1.6"/><circle cx="-37" cy="0" r="4" fill="${s.paper}" stroke="#8a6b2c"/><text x="6" y="-3" text-anchor="middle" font-size="13" fill="#5b4317">LOT</text><text x="6" y="17" text-anchor="middle" font-size="21" font-weight="700" fill="#5b4317">14</text></g>`
    : `<g transform="translate(404 62) rotate(${s.id === 'light' ? -5 : 3})"><rect x="-33" y="-36" width="66" height="72" fill="#fffaf0" stroke="#d6caae" stroke-dasharray="4 3" stroke-width="3"/><rect x="-27" y="-30" width="54" height="60" fill="${INKS[s.stamp]}"/>${STAMP[s.stamp]}</g><g fill="none" stroke="#2f3b46" stroke-width="2" opacity=".5"><circle cx="352" cy="66" r="29"/><path d="M372 52q14 -7 28 0t28 0M374 66q14 -7 28 0t28 0M372 80q14 -7 28 0t28 0"/></g>`
  const big = s.id === 'light'
  return svg(s, `${st}<g font-family="'Iowan Old Style', Palatino, Georgia, serif" font-style="italic" font-weight="600" font-size="${big ? 33 : 27}" fill="${s.ink}">${rows}</g>${blots}${s.id === 'goose' ? '<ellipse cx="330" cy="232" rx="25" ry="33" transform="rotate(24 330 232)" fill="#fff" opacity=".28"/>' : ''}`, s.front.join(', ').replace(/~+/g, ', then nothing that can be read'))
}
function back(s: Stray) {
  const d: Record<string, string> = {
    light: `<text x="240" y="214" text-anchor="middle" font-size="25">If nobody is in,</text><text x="240" y="246" text-anchor="middle" font-size="25">leave it by the light.</text>`,
    wall: `<g fill="none" stroke="#5a5047" stroke-width="2.4"><path d="M120 250h240M120 232h240M120 214h240M150 214v18M196 214v18M240 214v18M286 214v18M330 214v18M130 232v18M174 232v18M220 232v18M262 232v18M310 232v18M350 232v18"/></g><path d="M262 214q-4 -22 8 -30q2 -15 14 -13q12 0 12 13q9 12 5 30z" fill="#5a5047" opacity=".55" filter="url(#dr-wet)"/>`,
    goose: `<g font-family="Georgia, serif" font-style="normal" fill="#77787a" text-anchor="middle"><text x="240" y="222" font-size="17" letter-spacing="1.5">THE QUARTERLY OF HINGES AND LATCHES</text><text x="240" y="245" font-size="14">Please reply to the side door</text></g>`,
    dish: `<g filter="url(#dr-soft)" fill="none" stroke="#7b2340"><ellipse cx="236" cy="216" rx="74" ry="50" stroke-width="7" opacity=".55"/><ellipse cx="240" cy="218" rx="68" ry="45" stroke-width="2" opacity=".5"/></g><text x="238" y="222" text-anchor="middle" font-size="15" fill="#6a6258">washed, thank you</text>`,
    seat: `<g fill="none" stroke="#4d463b" stroke-width="3" stroke-linecap="round">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${112 + i * 58} 196)" d="M0 0v44M0 23h24M24 23v${i === 3 ? 16 : 21}M0 8h2M-1 0h6"/>`).join('')}<path d="M288 184l16 16M304 184l-16 16"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${156 + i * 20} 262v12"/>`).join('')}</g>`,
    hat: `<g font-family="Georgia, serif" font-style="normal" text-anchor="middle" font-size="19" letter-spacing="1"><text x="241" y="231" fill="#fff" opacity=".9">Aldous and Daughter, Hatters</text><text x="240" y="230" fill="#b9b09e">Aldous and Daughter, Hatters</text></g>` }
  return svg(s, `<path d="M8 10L240 168L472 10" fill="#0000000c" stroke="#00000024" stroke-width="2"/><path d="M8 290L178 126M472 290L302 126" stroke="#00000014" stroke-width="2"/><g font-family="'Iowan Old Style', Palatino, Georgia, serif" font-style="italic" font-weight="600" fill="${s.ink}">${d[s.id]}</g>`, s.back)
}
const svg = (s: Stray, inside: string, label: string) => `<svg class="dr-env" viewBox="0 0 480 300" role="img" aria-label="${esc(label).replace(/"/g, '&quot;')}"><defs><filter id="dr-wet"><feGaussianBlur stdDeviation="4.5"/></filter><filter id="dr-soft"><feGaussianBlur stdDeviation="1.4"/></filter></defs><rect x="4" y="6" width="472" height="288" rx="5" fill="${s.paper}"/><rect x="4" y="6" width="472" height="288" rx="5" fill="none" stroke="#0000001c" stroke-width="2"/>${inside}</svg>`
export function look(c: Ctx, s: Stray) {
  style(CSS); const e = h('div', 'dr'), art = h('div'), note = h('p'); let turned = false
  const turn = h('button', 'btn', ''), away = h('button', 'btn main', 'Put it in the bag'), draw = () => { art.innerHTML = turned ? back(s) : front(s); note.replaceChildren(rich(turned ? s.back : s.close)); turn.textContent = turned ? 'Turn it back' : 'Turn it over' }
  turn.onclick = () => { turned = !turned; c.audio.play('rustle', { volume: 0.5 }); draw() }; away.onclick = () => c.ui.close('drawer'); draw(); e.append(art, note, h('div', 'dr-do', '', [turn, away]))
  const said = Object.keys(s.wrong).filter(w => has(`dr-${s.id}-${w}`)); if (said.length) e.append(h('div', 'dr-said', '', said.map(w => { const p = h('p', 'soft'), l = s.wrong[w]; p.append(h('b', '', body(w).v.name + ': ')); const q = rich(l[l.length - 1].replace(/^\w+\|/, '')); p.append(...q.childNodes); return p })))
  c.audio.play('letter'); c.ui.open({ id: 'drawer', title: 'A letter for somebody', element: e, width: 'narrow', side: 'center' })
}
const shut = (c: Ctx, id: string) => new Promise<void>(r => { const f = () => c.ui.openPanel === id ? void setTimeout(f, 50) : r(); setTimeout(f, 50) })

// ---------------------------------------------------------------- the talk
async function hand(c: Ctx, b: Body, s: Stray, before: string[] = []): Promise<Last | null> {
  await speak(c, b, [...before, ...s.out]); did('dr-open'); did('dr-' + s.id) /* whoever leaves before she has let go of it has not got it */; if (!c.inventory.count(item(s))) c.inventory.add(item(s), 1); pace.began(); c.save.write(); look(c, s); await shut(c, 'drawer'); return null
}
function dorrit(c: Ctx, b: Body): [string, () => Promise<Last | null>] | null {
  const now = held(), done = arrived(), untold = done.find(s => !has(`dr-${s.id}-told`)), n = next()
  if (now) return has(`dr-${now.id}-dorrit`) ? null : [ASKS.back, async () => { did(`dr-${now.id}-dorrit`); const l = now.again; await speak(c, b, l.slice(0, -1)); return { line: l[l.length - 1], n: l.length - 1 } }]
  if (!has('dr-open')) return n && person('dorrit').story >= 1 ? [ASKS.first, () => hand(c, b, n, OPEN)] : null
  if (untold) return [`I found out who the ${TOLD[untold.id]} was for.`, async () => { await speak(c, b, untold.told); did(`dr-${untold.id}-told`); warm('dorrit', 4); if (n) return hand(c, b, n); const l = LAST[person('dorrit').story >= 2 ? 'after' : 'before']; await speak(c, b, l.slice(0, -1)); return { line: l[l.length - 1], n: l.length - 1 } }]
  return n ? [ASKS.next, () => hand(c, b, n)] : null
}
const TOLD: Record<string, string> = { light: 'lighthouse', wall: 'letter to the Authorities', goose: 'goose', dish: 'one with the plum on it', seat: 'one with the ticket', hat: 'letter for Mr N' }
async function deliver(c: Ctx, b: Body, s: Stray): Promise<Last> {
  await speak(c, b, s.ah); const text = s.letter.split('\n'), sign = text.pop()!
  letter(c, 'drawer-letter', s.front[0].replace(/~+/, '...'), text, sign, 'Fold it up again', () => {}); await shut(c, 'drawer-letter')
  c.inventory.remove(item(s), 1); did(`dr-${s.id}@${day(c)}`); pace.ended(); show(); c.save.write()
  const a = s.ask[await speak(c, b, ['...'], s.ask.map(q => q[0]))]; warm(s.to, a[2] ?? 7); await speak(c, b, a[1]); return { line: s.end, n: 3 }
}

// ---------------------------------------------------------------- what stays
const things = new Map<string, THREE.Object3D>(), FAR = { x: 128, z: -162 } /* on the ridge beside the falls: from the pier it stands against the sky */, DISH = { x: 96.1, z: 97.75 }
let glow: THREE.Sprite, pane: THREE.Mesh, ctx: Ctx
const show = () => { for (const s of STRAYS) { const t = things.get(s.id); if (t) t.visible = home(s) >= 0 } }
/** A few words on a card or a label, as a flat face. */
function card(rows: string[], w: number, hh: number, bg: string, ink: string, px: number) {
  const v = document.createElement('canvas'); v.width = 512; v.height = Math.round(512 * hh / w); const g = v.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, v.width, v.height); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 600 ${px}px "Iowan Old Style", Palatino, Georgia, serif`; rows.forEach((r, i) => g.fillText(r, 256, v.height * (i + 0.5) / rows.length))
  const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }))
}
function make() {
  const W = ctx.spaces.world, put = (id: string, x: number, z: number, yaw: number, y = heightAt(x, z)) => { const g = new THREE.Group(); g.name = 'shop:drawer ' + id; g.position.set(x, y, z); g.rotation.y = yaw; g.visible = false; things.set(id, g); W.scene.add(g); return g }
  const add = (g: THREE.Group, b: Batch) => { const m = b.mesh(uber); m.castShadow = m.receiveShadow = true; g.add(m) }
  { // the high farm, which has always been there, and the lamp in its top window, which has not
    const yaw = Math.atan2(47 - FAR.x, -25 - FAR.z), farm = put('farm', FAR.x, FAR.z, yaw), g = put('light', FAR.x, FAR.z, yaw), b = new Batch(9610); b.use('plain', '#cdbfa3'); b.box(5, 3.2, 3.6, 0, 1.2, 0); b.use('plain', '#7a4a3a'); for (const s of [-1, 1]) { b.push(0, 3.6, s * 0.95, 0, s * 0.72); b.box(5.5, 0.16, 2.7, 0, 0, 0); b.pop() } b.use('plain', '#cdbfa3'); b.box(1.5, 1.5, 0.5, 0, 3.6, 1.7); b.use('plain', '#a89b84'); b.box(0.6, 1.6, 0.6, 1.8, 4.9, 0); b.use('plain', '#4d6b62'); b.box(0.95, 1.9, 0.08, 0, 0.95, 1.82); b.use('metal', '#9fb7b4', { rough: 0.25 }); for (const x of [-1.6, 1.6]) b.box(0.8, 0.85, 0.06, x, 1.5, 1.82); b.use('plain', '#efe6d0'); for (const x of [-1.6, 1.6]) { b.box(1, 0.1, 0.12, x, 1.02, 1.84); b.box(0.06, 0.85, 0.1, x, 1.5, 1.83) } b.use('wood', '#8a6f52'); for (let i = 0; i < 9; i++) if (i !== 4) b.box(0.12, 1, 0.12, -5.6 + i * 1.4, 0.4, 4.6); for (const s of [-1, 1]) for (const y of [0.45, 0.75]) b.box(4.4, 0.08, 0.06, s * 3.5, y, 4.6); add(farm, b); farm.visible = true; W.colliders.add({ kind: 'box', x: FAR.x, z: FAR.z, hx: 2.5, hz: 1.8, yaw, y1: farm.position.y + 5 })
    const s = Math.sin(yaw), k = Math.cos(yaw); for (const q of [-3.5, 3.5]) W.colliders.add({ kind: 'box', x: FAR.x + q * k + 4.6 * s, z: FAR.z - q * s + 4.6 * k, hx: 2.2, hz: 0.1, yaw, y1: farm.position.y + 0.95 })
    const door = new THREE.Vector3(FAR.x + 2 * s, farm.position.y + 1, FAR.z + 2 * k); let n = 0; ctx.interactables.add({ space: 'world', position: door, radius: 1.8, priority: 0.4, prompt: () => 'Knock', interact: () => { ctx.audio.play('place'); ctx.ui.toast(home(STRAYS[0]) >= 0 && n % 2 === 0 ? '"We are with the sheep," says the card on the door. Under it, smaller: "Are you one of the lanterns?"' : ['Nobody. Behind the house somebody large is telling a sheep about it.', '"We are with the sheep," says the card on the door.'][n % 2]); n++ } })
    pane = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({ color: '#ffcf7a' })); pane.position.set(0, 3.65, 1.97); g.add(pane)
    const v = document.createElement('canvas'); v.width = v.height = 64; const q = v.getContext('2d')!, r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,226,160,1)'); r.addColorStop(0.2, 'rgba(255,190,95,.55)'); r.addColorStop(1, 'rgba(255,170,70,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64)
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(v), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); glow.position.set(0, 3.65, 2.6); glow.scale.setScalar(7); g.add(glow) }
  { // the last stone, at the left-hand end as she faces you, and what she had cut into a plate
    const g = put('wall', 93.9, 113.8, 0), b = new Batch(9611); b.use('stone', '#a89a7c', { moss: 0.12, v: 0.08 }); b.push(1.13, 0.615, 0, 0.1); b.box(0.33, 0.12, 0.36, 0, 0, 0, 0, 0, 0, 0.03); b.pop(); b.use('metal', '#c9a04a', { rough: 0.35 }); b.box(0.5, 0.15, 0.02, 0, 0.34, -0.215, 0, 0, 0, 0.004); add(g, b)
    const t = card(['The cat is staying.'], 0.46, 0.115, '#d8b35c', '#3b2b12', 60); t.position.set(0, 0.34, -0.228); t.rotation.y = Math.PI; g.add(t) }
  { // the green jar, with its right name on it
    const g = put('goose', DISH.x, DISH.z, -0.15), b = new Batch(9612); b.push(-0.2, 0.56, 0.02); b.use('plain', '#a9bd5a', { rough: 0.12 }); b.lathe([[0, 0], [0.085, 0], [0.095, 0.02], [0.095, 0.15], [0.075, 0.18], [0, 0.18]], 0, 0, 0, 20); b.use('cloth', '#e9dfc6'); b.lathe([[0.1, 0.165], [0.082, 0.19], [0.03, 0.205], [0, 0.205]], 0, 0, 0, 16); b.pop(); stool(b); add(g, b); const t = card(['Gooseberry', 'FOR HINGES'], 0.13, 0.08, '#fbf3df', '#37491f', 76); t.position.set(-0.2, 0.645, 0.118); g.add(t) }
  { // the blue dish that is nobody's, and the rule
    const g = put('dish', DISH.x, DISH.z, -0.15), b = new Batch(9613); b.push(0.1, 0.56, 0); b.use('plain', '#4f7fae', { rough: 0.18 }); b.lathe([[0, 0], [0.09, 0], [0.17, 0.05], [0.185, 0.075], [0.17, 0.07], [0.085, 0.02], [0, 0.018]], 0, 0, 0, 28); b.use('plain', '#d9a860'); for (let i = 0; i < 7; i++) b.box(0.075, 0.022, 0.045, Math.sin(i * 2.3) * 0.075, 0.035 + i * 0.008, Math.cos(i * 2.3) * 0.075, i * 1.1, 0, 0, 0.006); b.pop(); stool(b); add(g, b)
    const t = card(['Take one.', 'Bring nothing back.'], 0.3, 0.13, '#fbf3df', '#5b3d56', 52); t.position.set(0.06, 0.43, 0.262); t.rotation.x = -0.12; g.add(t) }
  { // the third box for Perce
    const g = put('seat', 77.5, 98.5, 0.3), b = new Batch(9614); b.use('wood', '#b98d5c'); b.box(0.5, 0.32, 0.36, 0, 0.17, 0, 0, 0, 0, 0.01); b.use('wood', '#a57a4a'); for (const y of [0.08, 0.26]) b.box(0.52, 0.03, 0.38, 0, y, 0, 0, 0, 0, 0.004); b.use('cloth', '#e8dcc0'); b.box(0.022, 0.335, 0.385, 0.06, 0.17, 0); b.box(0.515, 0.335, 0.02, 0, 0.17, 0.02); b.blob(0.05, 0.025, 0.03, 0.06, 0.35, 0.02, { d: 2 }); b.use('metal', '#b98d3e', { rough: 0.35 }); b.lathe([[0, 0], [0.09, 0], [0.1, 0.05], [0.05, 0.1], [0, 0.11]], -0.13, 0.33, -0.04, 18); add(g, b)
    const t = card(['PERCE', 'not for sale'], 0.24, 0.12, '#f1dfae', '#4d3514', 92); t.position.set(-0.1, 0.17, 0.197); g.add(t) }
  { // a hook
    const g = put('hat', 79.75, 110.6, -2.5), b = new Batch(9615); b.use('wood', '#6b4630'); b.lathe([[0, 0], [0.17, 0], [0.17, 0.035], [0.05, 0.07], [0.032, 0.12], [0.028, 1.35], [0.045, 1.4], [0.02, 1.46], [0, 1.47]], 0, 0, 0, 16); b.use('metal', '#c9a04a', { rough: 0.3 }); b.tube([[0, 1.22, 0.02], [0, 1.2, 0.1], [0, 1.23, 0.15], [0, 1.29, 0.155]], 0.011, 8); b.box(0.13, 0.13, 0.016, 0, 1.03, 0.036, 0, 0, 0, 0.004); add(g, b)
    const t = card(['N'], 0.11, 0.11, '#d8b35c', '#3b2b12', 330); t.position.set(0, 1.03, 0.046); g.add(t) }
}
const stool = (b: Batch) => { b.use('wood', '#8a6a48'); b.box(0.62, 0.045, 0.46, 0, 0.535, 0, 0, 0, 0, 0.01); for (const x of [-0.25, 0.25]) for (const z of [-0.17, 0.17]) b.box(0.045, 0.52, 0.045, x, 0.26, z) }

export function setupDrawer(c: Ctx) {
  ctx = c; c.items.register(STRAYS.map(s => ({ id: item(s), name: 'A letter for somebody', category: 'keepsake' as const, desc: `"${s.front.join(', ').replace(/~+/g, '...')}" Out of Dorrit's drawer. It has come this far.`, value: 0, rarity: 1 as const, color: s.paper, build: () => { const b = new Batch(9600); b.push(0, 0.3, 0, 0, -0.22); b.use('plain', s.paper, { v: 0.02 }); b.box(0.92, 0.58, 0.016, 0, 0, 0, 0, 0, 0, 0.004); b.use('plain', INKS[s.stamp], { v: 0 }); b.box(0.13, 0.15, 0.006, 0.36, 0.18, 0.011); b.use('plain', s.ink, { v: 0 }); for (let i = 0; i < s.front.length; i++) b.box(0.46 - i * 0.1, 0.022, 0.004, -0.1 - i * 0.05, 0.02 - i * 0.085, 0.011); b.pop(); const g = new THREE.Group(); g.add(b.mesh(uber)); return g } })))
  registerItemAction({ id: 'stray', label: 'Look at it closely', icon: 'journal', main: true, when: d => d.id.startsWith('stray-'), run: (id, x) => { const s = STRAYS.find(q => item(q) === id); if (s) setTimeout(() => look(x, s), 60) } })
  shows.push((x, b) => { if (b.v.id === 'dorrit') return dorrit(x, b); const s = held(), w = b.v.id; if (!s || has(`dr-${s.id}-${w}`) || !person(w).met) return null
    return [ASKS.show, async () => { if (s.to === w) return deliver(x, b, s); const l = s.wrong[w]; if (!l) return null; await speak(x, b, l.slice(0, -1)); did(`dr-${s.id}-${w}`); return { line: l[l.length - 1], n: l.length - 1 } }] })
  news.push((x, b) => { const s = STRAYS.find(q => q.to === b.v.id && home(q) >= 0 && day(x) > home(q) && !has(`dr-${q.id}-later`)); if (!s) return null; return async () => { did(`dr-${s.id}-later`); await speak(x, b, s.later.slice(0, -1)); return { line: s.later[s.later.length - 1], n: s.later.length - 1 } } })
  clearGround(DISH.x, DISH.z, 0.9); clearGround(77.5, 98.5, 0.6); make(); show(); const at = new THREE.Vector3(DISH.x, heightAt(DISH.x, DISH.z) + 0.5, DISH.z)
  c.interactables.add({ space: 'world', position: at, radius: 1.7, priority: 0.5, prompt: () => things.get('dish')!.visible ? S.did.includes('dr-ate@' + day(c)) ? null : 'Take one' : null, interact: () => { S.did = S.did.filter(d => !d.startsWith('dr-ate@')); did('dr-ate@' + day(c)); void c.player.act('pick'); c.audio.play('rustle', { volume: 0.4 }); c.ui.toast(['Shortbread. It is very good. It is not plum.', 'A square of ginger. Somebody has already had the corner one.', 'Shortbread again, still warm. You put nothing back, and it feels like stealing.'][day(c) % 3]) } })
}
let slow = 0
export function drawerTick(c: Ctx, dt: number) {
  if ((slow += dt) < 0.2) return; slow = 0; for (const s of STRAYS) if (home(s) >= 0 && c.inventory.count(item(s))) c.inventory.remove(item(s), c.inventory.count(item(s))) // put down, delivered by word, found again
  const f = things.get('light')!; if (!f.visible) return; const far = Math.hypot(c.player.position.x - FAR.x, c.player.position.z - FAR.z); glow.scale.setScalar(Math.min(7, 1.6 + far * 0.05)) // a star from the pier, a lamp from the gate
  const q = c.clock.hour, on = q >= 20 || q < 1.5, answer = c.time % 47 < 1.1 /* it goes out, and comes on again */; glow.visible = pane.visible = on && !answer
}
/** After a save has been read. A letter that was put down somewhere may still be shown to people; it has only to have been out of the drawer. */
export const drawerLoaded = () => show()
export const drawerTest = { STRAYS, held, home, look, show, things, FAR, DISH }
dev({ group: 'People', label: 'Dorrit\'s drawer: six letters', find: 'dorrit letters drawer envelope undelivered', state: () => `${arrived().length} of 6${held() ? ', with you: ' + held()!.id : ''}`, actions: {
  'She has told of it': () => { person('dorrit').story = Math.max(1, person('dorrit').story); person('dorrit').met = true }, 'All have arrived': c => { did('dr-open'); for (const s of STRAYS) if (home(s) < 0) { did('dr-' + s.id); did(`dr-${s.id}@${day(c)}`); did(`dr-${s.id}-told`) } show() }, Forget: c => { S.did = S.did.filter(d => !d.startsWith('dr-')); for (const s of STRAYS) c.inventory.remove(item(s), c.inventory.count(item(s))); show() } } })
