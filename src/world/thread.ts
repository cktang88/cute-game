/** The water of Silver Thread: three leaps off the western rim, two ledges between them, and the basin. The gorge is `GORGE` in layout.ts; stones and plants there belong to explore. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GORGE, fbm, heightAt, noise, smooth } from './layout.ts'
import { sheetFrag, sheetVert } from './falls.ts'
import { material, waterUniforms } from './water.ts'

const G = 9.8, LV = GORGE.water
/** Metres from the valley centre and metres across the channel, to the ground. */
const at = (R: number, t: number) => GORGE.at(R, GORGE.mid(R) + t - 2.4 * smooth(224, 229, R)), gh = (R: number, t: number) => { const q = at(R, t); return heightAt(q[0], q[1]) }
const bed = (R: number) => Math.max(gh(R, 0), gh(R, -0.9), gh(R, 0.9)) + 0.28
type Step = { R: number; y: number; w: number; t: number; dr: number; burst: number; drop: number }

function course(): Step[] {
  const out: Step[] = []; let t = 0
  const ledge = (R0: number, R1: number, w0: number, w1: number, n: number, landed: boolean) => { for (let i = 0; i < n; i++) { const k = i / n, R = R0 + (R1 - R0) * k; if (i) t += Math.abs(R1 - R0) / n / 2.2; out.push({ R, y: Math.min(bed(R), out.length ? out[out.length - 1].y - 0.015 : 1e9), w: w0 + (w1 - w0) * k, t, dr: 0, burst: landed ? Math.exp(-k * 4) : 0, drop: 0 }) } }
  const leap = (R0: number, R1: number, y1: number, w0: number, w1: number, n: number) => { const y0 = out[out.length - 1].y - 0.02, T = Math.sqrt(2 * (y0 - y1) / G), t0 = t; for (let i = 0; i <= n; i++) { const k = i / n; t = t0 + T * k; out.push({ R: R0 + (R1 - R0) * k, y: y0 + (y1 - y0) * k * k, w: w0 + (w1 - w0) * k, t, dr: k * k, burst: Math.exp(-k * 9) * 0.5 + Math.pow(k, 9), drop: Math.min(1, k * 5) }) } }
  ledge(229.8, 228.2, 1.0, 1.25, 6, false); leap(228.2, 224.4, bed(224.4), 1.25, 1.9, 22); ledge(224.4, 222.3, 2.0, 1.8, 7, true)
  leap(222.3, 218.2, bed(218.2), 1.8, 2.5, 26); ledge(218.2, 213, 2.7, 2.5, 13, true); leap(213, 207.3, LV - 0.4, 2.5, 3.7, 34)
  return out
}
export function createThread(ctx: Ctx) {
  const grp = new THREE.Group(), low = ctx.quality === 'low', path = course(), [dx, dz] = GORGE.dir; grp.name = 'Silver Thread water'; ctx.spaces.world.scene.add(grp)
  grp.visible = false // explore/places/beacons.ts turns it on in the commit that takes its own water away
  const ribbon = (lift: number, seed: number, open: number, wide: number) => {
    const P: number[] = [], U: number[] = [], F: number[] = [], I: number[] = [], M = 12
    path.forEach((s, i) => { for (let j = 0; j <= M; j++) {
      const u = j / M * 2 - 1, wob = 1 + 0.22 * (noise(s.t * 1.6 + seed, u * 1.5) - 0.5) * (0.4 + s.drop), out = s.drop * (lift + 0.55 * (1 - u * u) + 0.9 * (fbm(u * 2.2 + seed, s.t * 1.2, 2) - 0.5)), q = at(s.R - out, u * s.w * wide * wob)
      P.push(q[0], s.y + (1 - s.drop) * (lift * 0.2 + 0.1 * (1 - u * u)), q[1]); U.push(j / M, i / path.length); F.push(0.3 + s.t, s.dr, seed, s.burst); if (i && j) { const a = i * (M + 1) + j; I.push(a - M - 2, a - M - 1, a - 1, a - 1, a - M - 1, a) }
    } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeVertexNormals()
    const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getX(i) * dx + n.getZ(i) * dz; if (s > 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'thread', defines: { THREAD: '' }, vertexShader: sheetVert, fragmentShader: sheetFrag, uniforms: { ...waterUniforms, uOpen: { value: open }, uWide: { value: 13 * wide } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.name = 'thread'; m.renderOrder = -90 + lift * 10; grp.add(m)
  }
  ribbon(0, 2.1, -0.14, 1); ribbon(0.35, 6.4, 0.04, 0.86); if (!low) ribbon(0.65, 9.7, 0.16, 0.7)
  // the basin: a level sheet, cut to shape by the walls themselves
  { const P: number[] = [], F: number[] = [], I: number[] = [], nr = 34, nt = 26, half = (R: number) => R > 191 ? 10.4 : 10.4 - (191 - R) * 1.15
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= nt; j++) { const R = 186.4 + 23.6 * i / nr, t = (j / nt * 2 - 1) * half(R), q = at(R, t), h = heightAt(q[0], q[1]), rim = i === 0 || j === 0 || j === nt, far = Math.hypot((R - 207) * 1.1, t * 0.7), away = [at(R - 1, t)[0] - q[0], at(R - 1, t)[1] - q[1]], v = 0.35 + 1.1 * Math.exp(-far * 0.2)
      P.push(q[0], rim && h < LV ? h - 0.06 : LV, q[1]); F.push(away[0] * v, away[1] * v, Math.min(1.5, 2.6 * Math.exp(-far * 0.55)), LV - 0.5 - h); if (i && j) { const a = i * (nt + 1) + j; I.push(a - nt - 2, a - nt - 1, a - 1, a - 1, a - nt - 1, a) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeBoundingSphere()
    const m = new THREE.Mesh(g, material(LV)); m.name = 'thread basin'; m.renderOrder = -100; m.userData.noReflect = true; grp.add(m) }
}
