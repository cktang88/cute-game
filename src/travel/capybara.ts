/**
 * Who pulls the wagon: a very large, very calm capybara in a straw hat. One soft skin for the body, a head with a blunt square muzzle and sleepy eyes,
 * legs that vanish into the coat. Fur is the critters' own (src/critters/fur.ts), coarser. +z forward, feet at 0.
 */
import * as THREE from 'three'
import { createFurUniforms, furMaterial, setFurColors } from '../critters/fur.ts'
import { Field, type P3, type Part } from '../critters/sdf.ts'
import { Batch, spline } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import type { Puller } from './model.ts'

const sm = THREE.MathUtils.smoothstep, NECK: P3 = [0, 1.24, 0.84], HIP = 0.60
const two = (x: number, f: (s: number) => Part): Part[] => [f(x), f(-x)]
const BODY: Part[] = [
  { bone: 0, a: [0, 0.86, -0.12], r: [0.455, 0.44, 0.84] }, { bone: 0, a: [0, 0.89, -0.62], r: [0.465, 0.47, 0.46], k: 0.2 }, { bone: 0, a: [0, 0.92, 0.48], r: [0.41, 0.45, 0.42], k: 0.2 },
  { bone: 0, a: [0, 1.0, 0.56], b: [0, 1.24, 0.90], r: [0.37, 0.27], k: 0.16 }, ...two(0.30, x => ({ bone: 0, a: [x, 0.66, -0.64], r: [0.19, 0.31, 0.30], k: 0.12 })), ...two(0.26, x => ({ bone: 0, a: [x, 0.70, 0.48], r: [0.17, 0.30, 0.22], k: 0.12 })) ]
const HEAD: Part[] = [
  { bone: 0, a: [0, 0.07, 0.14], r: [0.295, 0.285, 0.34] }, { bone: 0, a: [0, 0.0, 0.30], b: [0, -0.045, 0.60], r: [0.235, 0.205], k: 0.14 }, { bone: 0, a: [0, -0.01, 0.68], r: [0.205, 0.165, 0.12], k: 0.08 },
  ...two(0.17, x => ({ bone: 0, a: [x, -0.075, 0.27], r: [0.15, 0.15, 0.19], k: 0.1 })), ...two(0.09, x => ({ bone: 0, a: [x, -0.085, 0.70], r: [0.10, 0.085, 0.09], k: 0.05 })),
  ...two(0.215, x => ({ bone: 0, a: [x, 0.315, 0.0], r: [0.075, 0.085, 0.042], rot: [0.1, Math.sign(x) * 0.5, -Math.sign(x) * 0.35], k: 0.03 })) ]
const LEG: Part[] = [{ bone: 0, a: [0, 0.06, 0], b: [0, -0.43, 0.0], r: [0.155, 0.095] }, { bone: 0, a: [0, -0.525, 0.05], r: [0.105, 0.07, 0.14], k: 0.06 }, ...[-0.06, 0, 0.06].map((x): Part => ({ bone: 0, a: [x, -0.548, 0.165], r: [0.036, 0.042, 0.06], k: 0.02 }))]

type Coat = (x: number, y: number, z: number, n: readonly number[]) => { comb: P3; len: number; belly?: number; dark?: number; pale?: number }
function skin(parts: Part[], cell: number, coat: Coat) {
  const f = new Field(parts), m = f.mesh(cell), P = m.position, N = m.normal, n = P.length / 3, F = new Float32Array(n * 4), K = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { const q = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], c = coat(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], q); F.set([...c.comb, c.len], i * 4); K.set([c.belly ?? 0, c.pale ?? 0, c.dark ?? 0, 0], i * 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aFur', new THREE.BufferAttribute(F, 4)); g.setAttribute('aMask', new THREE.BufferAttribute(K, 4)); g.setIndex(m.index); return { f, g }
}
export function makeCapybara(quality: string): Puller {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.name = 'capybara'; root.add(body); body.add(head); head.position.set(...NECK)
  const u = createFurUniforms(); setFurColors(u, { species: 'otter', base: '#8f5b34', belly: '#b98a5a', accent: '#d9b283', eyes: '#20130c', size: 1, fluff: 0.6 }); u.uDens.value = 5.2; const MOST = quality === 'high' ? 13 : quality === 'medium' ? 8 : 4; u.uShells.value = MOST
  const hide = furMaterial(u, false), hair = furMaterial(u, true), I = new THREE.Matrix4(), coats: THREE.InstancedMesh[] = [], cell = quality === 'low' ? 0.055 : 0.042
  const dress = (g: THREE.BufferGeometry) => { const o = new THREE.Group(), a = new THREE.Mesh(g, hide), h = new THREE.InstancedMesh(g, hair, MOST); for (let i = 0; i < MOST; i++) h.setMatrixAt(i, I); a.castShadow = a.receiveShadow = h.receiveShadow = true; h.frustumCulled = false; h.userData.lod = a.userData.lod = false; h.userData.noReflect = true; coats.push(h); o.add(a, h); return o }
  const B = skin(BODY, cell, (_x, y, z, n) => ({ comb: [0, -0.35 - 0.3 * Math.abs(n[0]), -0.8], len: 0.050 * (0.75 + 0.35 * sm(y, 0.6, 1.1)) * (z > 0.85 ? 0.8 : 1), belly: 0.75 * sm(-n[1], 0.1, 0.8), dark: 0.10 * sm(n[1], 0.5, 1) }))
  const H = skin(HEAD, cell * 0.62, (x, y, z, n) => ({ comb: [0, -0.15, -0.8], len: 0.034 * (1 - 0.72 * sm(z, 0.35, 0.62)) * (y > 0.27 && Math.abs(x) > 0.12 ? 0.35 : 1), dark: Math.min(0.62, 0.55 * sm(z, 0.58, 0.76) + (y > 0.30 && n[2] > 0.3 && Math.abs(x) > 0.15 ? 0.5 : 0)), pale: 0.42 * (1 - sm(Math.hypot(Math.abs(x) - 0.27, (y + 0.05) * 1.1, z - 0.34), 0.06, 0.24)) + 0.45 * sm(-n[1], 0.2, 0.9) * (1 - sm(z, 0.5, 0.7)) + 0.22 * (1 - sm(Math.hypot(Math.abs(x) - 0.24, y - 0.15, z - 0.3), 0.07, 0.15)) }))
  const L = skin(LEG, cell * 0.75, (_x, y) => ({ comb: [0, -0.9, -0.1], len: 0.034 * (1 - 0.8 * sm(-y, 0.38, 0.5)), dark: 0.55 * sm(-y, 0.25, 0.5) }))
  body.add(dress(B.g)); head.add(dress(H.g)); const legs: THREE.Object3D[] = []; for (const [x, z] of [[0.255, 0.50], [-0.255, 0.50], [0.275, -0.62], [-0.275, -0.62]]) { const l = dress(L.g); l.position.set(x, HIP, z); root.add(l); legs.push(l) }
  // face: eyes that have seen it all, a broad nose, a small smile
  const b = new Batch(5120), lids: THREE.Object3D[] = [], hit = (o: P3, d: P3) => { const l = Math.hypot(...d); return H.f.out(o, [d[0] / l, d[1] / l, d[2] / l])! }
  for (const s of [1, -1]) { const e = hit([0, 0.13, 0.27], [s, 0.10, 0.62]), n = new THREE.Vector3(...e.n), c = new THREE.Vector3(...e.p).addScaledVector(n, 0.004), R = 0.062
    b.use('plain', '#1a0f0a', { rough: 0.08, v: 0 }); b.ball(R, c.x, c.y, c.z, 1, 3); b.use('plain', '#fff8ea', { rough: 0.3, v: 0, em: 0.9 }); const up = new THREE.Vector3(s * 0.12, 0.34, 0.5).normalize(), g = n.clone().multiplyScalar(0.9).add(up.multiplyScalar(0.55)).normalize(); b.ball(0.0155, c.x + g.x * R * 0.96, c.y + g.y * R * 0.96, c.z + g.z * R * 0.96, 1, 2); b.ball(0.007, c.x + n.x * R - s * 0.004, c.y + n.y * R - 0.026, c.z + n.z * R * 0.9, 1, 1)
    const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#7a4b2b', roughness: 0.9 })); lid.position.copy(c); lid.rotation.order = 'YXZ'; lid.rotation.y = Math.atan2(n.x, n.z); lid.castShadow = true; head.add(lid); lids.push(lid)
    b.use('plain', '#22130d', { rough: 0.35, v: 0 }); const q = hit([0, 0.03, 0.62], [s * 0.42, 0.16, 1]); b.push(q.p[0], q.p[1], q.p[2], s * 0.35, 0, s * 0.5); b.blob(0.024, 0.036, 0.016, 0, 0, 0, { amp: 0, d: 2 }); b.pop() }
  b.use('plain', '#3a2015', { rough: 0.8, v: 0 }); const lip: P3[] = []; for (let i = -6; i <= 6; i++) { const q = hit([0, -0.09, 0.58], [i / 6 * 0.62, -0.05 + 0.13 * Math.abs(i / 6) ** 1.6, 0.8]); lip.push([q.p[0] + q.n[0] * 0.004, q.p[1], q.p[2] + q.n[2] * 0.004]) } b.tube(spline(lip, 26), t => 0.0035 + 0.0055 * Math.sin(t * Math.PI), 6); const m0 = hit([0, -0.02, 0.58], [0, 0.05, 1]), m1 = lip[6]; b.tube([[0, m0.p[1] - 0.02, m0.p[2] + 0.002], [0, (m0.p[1] + m1[1]) / 2 - 0.01, (m0.p[2] + m1[2]) / 2 + 0.006], m1], 0.005, 5)
  // straw hat, tipped back, with a ribbon and a daisy
  b.push(0, 0.315, 0.02, 0, -0.16); b.use('cloth', '#dcb863', { v: 0.05 }); b.lathe([[0.30, -0.012], [0.33, 0.0], [0.33, 0.012], [0.19, 0.035], [0.175, 0.13], [0.13, 0.175], [0, 0.185]], 0, 0, 0, 28, 0.03); b.use('cloth', '#b03a35', { v: 0.03 }); b.lathe([[0.192, 0.034], [0.197, 0.04], [0.187, 0.085], [0.178, 0.085]], 0, 0, 0, 28); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; b.use('plain', '#fbf6e8', { v: 0.02 }); b.push(0.13, 0.07, 0.155, 0.7); b.blob(0.012, 0.030, 0.008, Math.sin(a) * 0.036, Math.cos(a) * 0.036, 0.008, { amp: 0, d: 1 }); b.pop() } b.use('plain', '#e9b02f'); b.ball(0.018, 0.143, 0.07, 0.168, 1, 1); b.pop(); head.add(b.mesh(uber))
  // harness: laid on the chest itself, with the bells
  const k = new Batch(5121), belt = (y: number, z: number, w: number, a0: number, a1: number, up: number) => { const o: P3[] = []; for (let i = 0; i <= 22; i++) { const a = a0 + (a1 - a0) * i / 22, d: P3 = up ? [Math.sin(a), Math.cos(a), 0] : [Math.sin(a), 0, Math.cos(a)], q = B.f.out([0, y, z], d); if (q) o.push([q.p[0] + q.n[0] * w, q.p[1] + q.n[1] * w, q.p[2] + q.n[2] * w]) } return o }
  k.use('cloth', '#7a2f2a', { v: 0.03 }); const chest = belt(0.86, 0.45, 0.034, -1.62, 1.62, 0); k.tube(chest, 0.030, 8); k.use('cloth', '#5d3a28', { v: 0.04 }); k.tube(belt(0.88, 0.30, 0.032, -2.0, 2.0, 1), 0.024, 7); const col = belt(0.98, 0.62, 0.03, -1.9, 1.9, 1); k.tube(col, 0.028, 8)
  for (let i = 3; i <= 19; i += 2) { const p = chest[i]; if (!p) continue; k.use('metal', '#e2b04a', { rough: 0.28 }); k.ball(0.042, p[0] * 1.04, p[1] - 0.055, p[2] + 0.018, 1, 2); k.use('plain', '#2b1b12'); k.ball(0.011, p[0] * 1.05, p[1] - 0.086, p[2] + 0.045, 1, 1) } const straps = k.mesh(uber); body.add(straps)

  let ph = 0, go = 0, t = 0, talk = 0, say = false, blink = 3, turn = 0, near = MOST; const gaze = new THREE.Vector3(), eye = new THREE.Vector3(); let look: THREE.Vector3 | null = null, ly = 0, lp = 0
  return { root, height: 1.75, talk(on) { say = on }, lookAt(p) { look = p }, update(dt, s, cam) {
    t += dt; go += (Math.min(1, s.speed / 1.1) - go) * Math.min(1, dt * 5); ph += s.speed * dt * 2.6; talk += ((say ? 1 : 0) - talk) * Math.min(1, dt * 7); turn += (s.turn - turn) * Math.min(1, dt * 3)
    legs.forEach((m, i) => { const a = ph + [0, Math.PI, Math.PI * 1.3, Math.PI * 0.3][i], c = Math.cos(a); m.rotation.x = Math.sin(a) * -0.44 * go; m.position.y = HIP + Math.max(0, c) * 0.06 * go })
    body.position.y = (Math.abs(Math.sin(ph)) * 0.022 - 0.01) * go + Math.sin(t * 1.3) * 0.005; body.rotation.z = Math.sin(ph) * 0.022 * go; body.rotation.x = Math.sin(ph * 2) * 0.008 * go; const br = 1 + Math.sin(t * 1.3) * 0.006 * (1 - go); body.scale.set(br, br, 1)
    let ty = THREE.MathUtils.clamp(turn * 0.9, -0.5, 0.5) + Math.sin(t * 0.31) * 0.16 * (1 - go), tp = 0; if (look) { gaze.copy(look); body.worldToLocal(gaze).sub(head.position); const a = Math.atan2(gaze.x, gaze.z); if (Math.abs(a) < 1.9) { ty = THREE.MathUtils.clamp(a, -0.85, 0.85); tp = THREE.MathUtils.clamp(-Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.35, 0.4) * 0.7 } }
    ly += (ty - ly) * Math.min(1, dt * 2.4); lp += (tp - lp) * Math.min(1, dt * 2.4); head.rotation.set(0.10 + lp + Math.sin(ph * 2 + 0.6) * 0.035 * go + Math.sin(t * 8.5) * 0.022 * talk, ly, Math.sin(t * 0.7) * 0.02, 'YXZ')
    if ((blink -= dt) < -0.32) blink = 2.6 + Math.random() * 4; const shut = blink < 0 ? Math.sin(-blink / 0.32 * Math.PI) : 0; for (const l of lids) l.rotation.x = -0.12 + shut * 1.45 - 0.22 * talk
    root.getWorldPosition(eye); const d = cam ? eye.distanceTo(cam) : 9, want = d > 60 ? 0 : Math.max(2, Math.round(MOST * (1 - 0.72 * sm(d, 5, 30)))); if (want !== near) { near = want; u.uShells.value = Math.max(1, want); for (const c of coats) { c.count = want; c.visible = want > 0 } } } }
}
