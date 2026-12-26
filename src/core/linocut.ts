/** Prints a model as a small linocut: a few flat inks, white lines cut between its parts, one highlight, and the darks a hair out of register.
 *  Works from colour, part and normal passes, so any model an item is given gets its picture for free. */
import * as THREE from 'three'
type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB
const PAPER = hex('#e8f0e2'), KEY = hex('#14302f')
/** The interface's spot inks, and the few extra a garden needs. Paper is first, key is second. */
const INKS: RGB[] = ['#e8f0e2', '#14302f', '#c0265a', '#f4b83a', '#f6a3b4', '#8cc6d3', '#b7a3e2', '#7a4fae', '#a5c67a', '#3f7f4c', '#2b7f95', '#2f4a9c', '#4b62c8', '#e2642c', '#9a5a34', '#c98f4e', '#8a9a94', '#c9301f', '#6fc0a4', '#f3dcae'].map(hex)
const lin = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
/** OKLab from linear rgb. */
const lab = (r: number, g: number, b: number): RGB => {
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6300 * b)
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
}
const LAB = INKS.map(c => lab(lin(c[0] / 255), lin(c[1] / 255), lin(c[2] / 255)))
const N = 384, OUT = 224
let rt: THREE.WebGLRenderTarget | null = null, buf: Float32Array | null = null
const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 200), bare = new THREE.Scene()
/** Gives every loose piece of a geometry its own colour, so one petal can be told from the next. */
const parts = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>(); let next = 1
function partsOf(g: THREE.BufferGeometry) {
  let a = parts.get(g); if (a) return a
  const p = g.attributes.position, n = p.count, up = Int32Array.from({ length: n }, (_, i) => i), top = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, seen = new Map<string, number>()
  for (let i = 0; i < n; i++) { const k = `${Math.round(p.getX(i) * 4e3)},${Math.round(p.getY(i) * 4e3)},${Math.round(p.getZ(i) * 4e3)}`, j = seen.get(k); if (j === undefined) seen.set(k, i); else up[top(i)] = top(j) }
  const ix = g.index, m = ix ? ix.count : n; for (let i = 0; i + 2 < m; i += 3) { const [x, y, z] = [0, 1, 2].map(k => top(ix ? ix.getX(i + k) : i + k)); up[y] = x; up[top(z)] = x }
  const ids = new Map<number, number>(), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = top(i); let id = ids.get(t); if (!id) ids.set(t, id = next++); c[i * 3] = id }
  parts.set(g, a = new THREE.BufferAttribute(c, 3)); return a
}
type Pass = Float32Array
/** Light orange is nearest to a brown ink, and no stone is brown: it is deepened until it finds the orange. */
const stoneInk = (m: THREE.Material) => { const c = (m as THREE.ShaderMaterial).uniforms?.uColor?.value as THREE.Color | undefined; if (!c) return; const o = { h: 0, s: 0, l: 0 }; c.getHSL(o, THREE.SRGBColorSpace); return o.h > 0.04 && o.h < 0.095 && o.l > 0.6 ? new THREE.Color('#e2642c') : c }
/** A cut stone has its own shader and keeps its colour in a uniform. */
const plain = (m: THREE.MeshStandardMaterial) => new THREE.MeshBasicMaterial({ color: m.color ?? stoneInk(m) ?? '#ffffff', map: m.map ?? null, vertexColors: m.vertexColors, alphaTest: m.alphaTest, side: m.side })
const Q = 96; let small: THREE.WebGLRenderTarget | null = null
function passes(r: THREE.WebGLRenderer, o: THREE.Object3D, dir: THREE.Vector3): [Pass, Pass, Pass] {
  rt ??= new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); buf ??= new Float32Array(N * N * 4)
  bare.add(o); o.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere())
  cam.position.copy(s.center).addScaledVector(dir, s.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.98); cam.lookAt(s.center)
  const meshes: THREE.Mesh[] = [], keep: unknown[] = []; o.traverse(m => { if ((m as THREE.Mesh).isMesh) { meshes.push(m as THREE.Mesh); keep.push((m as THREE.Mesh).material) } })
  const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0, 0)
  const take = (f: (m: THREE.MeshStandardMaterial, g: THREE.Mesh) => THREE.Material) => {
    const made: THREE.Material[] = []; meshes.forEach((g, i) => { const k = keep[i] as THREE.Material | THREE.Material[], one = (m: THREE.Material) => { const x = f(m as THREE.MeshStandardMaterial, g); x.side = m.side; made.push(x); return x }; g.material = Array.isArray(k) ? k.map(one) : one(k) })
    r.clear(); r.render(bare, cam); const out = new Float32Array(N * N * 4); r.readRenderTargetPixels(rt!, 0, 0, N, N, buf!)
    for (let y = 0; y < N; y++) out.set(buf!.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); made.forEach(m => m.dispose()); return out
  }
  const colour = take(plain)
  const saved = meshes.map(g => g.geometry.attributes.color)
  meshes.forEach(g => g.geometry.setAttribute('color', partsOf(g.geometry))); const id = take(() => new THREE.MeshBasicMaterial({ vertexColors: true }))
  meshes.forEach((g, i) => { if (saved[i]) g.geometry.setAttribute('color', saved[i]); else g.geometry.deleteAttribute('color') })
  const normal = take(() => new THREE.MeshNormalMaterial())
  meshes.forEach((g, i) => { g.material = keep[i] as THREE.Material }); r.setRenderTarget(null); r.toneMapping = tm; bare.remove(o); return [colour, id, normal]
}
/** Box blur, twice: soft enough to turn a threshold into a cut curve. */
function blur(a: Float32Array, rad: number) {
  const t = new Float32Array(a.length), w = 2 * rad + 1
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < N; y++) { let s = 0; for (let x = -rad; x < N; x++) { s += x + rad < N ? a[y * N + x + rad] : 0; if (x - rad - 1 >= 0) s -= a[y * N + x - rad - 1]; if (x >= 0) t[y * N + x] = s / w } }
    for (let x = 0; x < N; x++) { let s = 0; for (let y = -rad; y < N; y++) { s += y + rad < N ? t[(y + rad) * N + x] : 0; if (y - rad - 1 >= 0) s -= t[(y - rad - 1) * N + x]; if (y >= 0) a[y * N + x] = s / w } }
  } return a
}
const dirOf = (yaw: number, up: number) => new THREE.Vector3(Math.sin(yaw), up, Math.cos(yaw)).normalize()
/** A model with `userData.front` is only ever shown from its front (+z); `userData.inks` gives a picture more than three; `userData.clear` prints what is behind the glass; `userData.sheet` takes cream paper for bare paper.
 *  Where to stand: the view whose outline says the most, which shows the most of its colours, and most of its own colour. */
function bestView(r: THREE.WebGLRenderer, o: THREE.Object3D, own: number) {
  small ??= new THREE.WebGLRenderTarget(Q, Q, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const c = new Float32Array(Q * Q * 4)
  bare.add(o); o.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()), meshes: THREE.Mesh[] = [], keep: (THREE.Material | THREE.Material[])[] = [], made: THREE.Material[] = []
  o.traverse(m => { const g = m as THREE.Mesh; if (!g.isMesh) return; meshes.push(g); keep.push(g.material); const one = (m: THREE.Material) => { const x = plain(m as THREE.MeshStandardMaterial); made.push(x); return x }; g.material = Array.isArray(g.material) ? g.material.map(one) : one(g.material) })
  const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(small); r.setClearColor(0, 0); let best = dirOf(0.46, 0.38), bs = -1; const match = matcher()
  for (const up of [0.2, 0.62]) for (let k = 0; k < 7; k++) {
    const v = dirOf(k / 7 * 6.283 + 0.35, up); if (o.userData.front && v.z < 0.5) continue; cam.position.copy(s.center).addScaledVector(v, s.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.98); cam.lookAt(s.center); r.clear(); r.render(bare, cam); r.readRenderTargetPixels(small, 0, 0, Q, Q, c)
    let area = 0, edge = 0; const hist = new Float32Array(INKS.length)
    for (let y = 1; y < Q; y++) for (let x = 1; x < Q; x++) { const i = (y * Q + x) * 4, on = c[i + 3] > 0; if (on !== c[i - 1] > 0) edge++; if (on !== c[i - Q * 4 + 3] > 0) edge++; if (on) { area++; hist[match(c[i], c[i + 1], c[i + 2])]++ } }
    if (!area) continue; let ent = 0; for (const h of hist) if (h) ent -= h / area * Math.log(h / area); const q = (area / 2800) ** 0.5 + Math.min(edge / Math.sqrt(area), 14) * 0.045 + ent * 0.3 + hist[own] / area * 0.9 + 0.2 * v.z / Math.hypot(v.x, v.z); if (q > bs) { bs = q; best = v }
  }
  meshes.forEach((g, i) => { g.material = keep[i] }); made.forEach(m => m.dispose()); r.setRenderTarget(null); r.toneMapping = tm; bare.remove(o); return best
}
/** Portraits have a cream ink and keep pale fur pale; on an item's cream tile that ink would disappear. */
let pic = false
/** Matching is slow and colours repeat, so answers are kept in a 64-step cube for each set of inks. */
const cubes = new Map<string, Int8Array>()
function matcher(from?: number[]) {
  const key = (pic ? 'p' : '') + (from ?? ''); let t = cubes.get(key); if (!t) { if (cubes.size > 40) cubes.clear(); cubes.set(key, t = new Int8Array(64 ** 3).fill(-1)) }
  const cube = t, q = (v: number) => v <= 0 ? 0 : v >= 1 ? 63 : Math.sqrt(v) * 63 + 0.5 | 0, u = (i: number) => (i / 63) ** 2
  return (r: number, g: number, b: number) => { const a = q(r), c = q(g), d = q(b), k = a << 12 | c << 6 | d; return cube[k] < 0 ? cube[k] = nearest(u(a), u(c), u(d), from) : cube[k] }
}
function nearest(r: number, g: number, b: number, from?: number[]) {
  let [L, A, B] = lab(Math.max(0, r), Math.max(0, g), Math.max(0, b)); const C = Math.hypot(A, B); if (pic && L < 0.56 && C < 0.062 && (!from || from.includes(1))) return 1; const up = pic ? (L > 0.72 && C < 0.1 ? 0.95 : C > 0.06 && L > 0.4 ? 1.6 : 1) : C > 0.028 ? Math.max(1.25, Math.min(2.4, 0.13 / C)) : 1; A *= up; B *= up; let k = 0, d = 1e9
  const n = from ? from.length : INKS.length - (pic ? 0 : 1); for (let j = 0; j < n; j++) { const i = from ? from[j] : j, q = LAB[i], e = (q[0] - L) ** 2 * (C > 0.028 ? 0.4 : 1.2) + ((q[1] - A) ** 2 + (q[2] - B) ** 2) * 3; if (e < d) { d = e; k = i } } return k
}
/** The angles that tell you what a thing is, where the search would choose badly: yaw, height. */
const VIEW: Record<string, [number, number]> = { keepsake_poem: [0.3, 0.25], 'arched-mirror': [0.4, 0.2], 'ks-page': [0.3, 0.8] }
/** Pale stones whose colour is too faint to choose an ink: paper is printed with this instead. */
const TINT: Record<string, number> = { jade: 18, moonstone: 5 }
/** Things of one kind (`userData.like`) are all seen from where the first of them looked best: the search is the slowest part of a picture. */
const looked = new Map<string, THREE.Vector3>()
function seenFrom(r: THREE.WebGLRenderer, o: THREE.Object3D, own: number) { const k = o.userData.like as string | undefined, v = (k && looked.get(k)) || bestView(r, o, own); if (k) looked.set(k, v); return v }
export function linocut(r: THREE.WebGLRenderer, o: THREE.Object3D, hue: string, name = ''): string {
  const h0 = hex('#' + new THREE.Color(hue).getHexString()).map(v => lin(v / 255)), own = nearest(h0[0], h0[1], h0[2]), view = VIEW[name]
  if (o.userData.clear) o.traverse(m => { const k = (m as THREE.Mesh).material as THREE.Material | undefined; if (k && !Array.isArray(k) && k.transparent && k.opacity < 0.5) m.visible = false })
  const [c, id, nm] = passes(r, o, view ? dirOf(...view) : seenFrom(r, o, own)), L = new THREE.Vector3(-0.5, 0.68, 0.54).normalize(), lit = new Float32Array(N * N)
  if (o.userData.sheet) for (let i = 0; i < N * N * 4; i += 4) { const q = lab(c[i], c[i + 1], c[i + 2]); if (q[0] > 0.84 && Math.hypot(q[1], q[2]) < 0.075) c[i] = c[i + 1] = c[i + 2] = 1 }
  for (let i = 0; i < N * N; i++) { id[i * 4] = Math.round(id[i * 4]); if (c[i * 4 + 3] > 0) lit[i] = (nm[i * 4] * 2 - 1) * L.x + (nm[i * 4 + 1] * 2 - 1) * L.y + (nm[i * 4 + 2] * 2 - 1) * L.z }
  return pull(c, id, lit, own, o.userData.inks ?? 3, undefined, TINT[name])
}
/** The same press for a picture that is already lit, such as a portrait: tones become the light. Keeps its framing. `face` holds only the eyes and mouth: they are cut last and by hand, with paper left round them. */
export function linoPicture(src: HTMLCanvasElement, face?: HTMLCanvasElement, who = ''): string {
  const a = document.createElement('canvas'); a.width = a.height = N; const x = a.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data, c = new Float32Array(N * N * 4), lit = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) { const on = d[i * 4 + 3] > 110; for (let k = 0; k < 3; k++) c[i * 4 + k] = lin(d[i * 4 + k] / 255); c[i * 4 + 3] = on ? 1 : 0; lit[i] = Math.cbrt(0.21 * c[i * 4] + 0.72 * c[i * 4 + 1] + 0.07 * c[i * 4 + 2]) }
  let f: Uint8ClampedArray | undefined; if (face) { x.clearRect(0, 0, N, N); x.drawImage(face, 0, 0, N, N); f = x.getImageData(0, 0, N, N).data }
  pic = true; try { return pull(c, null, lit, -1, 6, f, undefined, who) } finally { pic = false }
}
/** Everybody keeps their own inks, whatever mood they are in. */
const plateSets = new Map<string, number[]>()
function pull(c: Pass, id: Pass | null, lit: Float32Array, own: number, plates: number, face?: Uint8ClampedArray, tint?: number, who = ''): string {
  const on = (i: number) => c[i * 4 + 3] > 0, M = N * N
  // --- which inks: the three that cover the most, everything else goes to the nearest of them
  const hist = new Float32Array(INKS.length); let area = 0; const all = matcher(); for (let i = 0; i < M; i++) if (on(i)) { area++; hist[all(c[i * 4], c[i * 4 + 1], c[i * 4 + 2])]++ }
  if (own >= 0) hist[own] += hist[own] ? area * 0.15 : 0
  if (!area) return ''; if (pic) { for (const k of [3, 4, 7, 11, 12, 17]) hist[k] *= 3; hist[2] *= 8; if (hist[16] < area * 0.08) hist[16] *= 0.4; hist[10] = 0; hist[5] *= 0.05 }
  const inks = plateSets.get(who) ?? [...hist.keys()].sort((a, b) => hist[b] - hist[a]).slice(0, plates).filter(i => hist[i] > area * (!id ? 0.018 : plates > 3 ? 0.004 : 0.03))
  if (who) plateSets.set(who, inks)
  const mask = new Float32Array(M), ink = new Int8Array(M).fill(-1), most = new Float32Array(M); for (let i = 0; i < M; i++) mask[i] = on(i) ? 1 : 0
  const few = matcher(inks), want = new Int8Array(M).fill(-1); for (let i = 0; i < M; i++) if (on(i)) want[i] = few(c[i * 4], c[i * 4 + 1], c[i * 4 + 2])
  for (const k of inks) { const m = new Float32Array(M); for (let i = 0; i < M; i++) if (want[i] === k) m[i] = 1; blur(m, k === 1 ? 1 : 2); if (k === 1) for (let i = 0; i < M; i++) m[i] *= 1.5; for (let i = 0; i < M; i++) if (m[i] > most[i]) { most[i] = m[i]; ink[i] = k } }
  if (tint) for (let i = 0; i < M; i++) if (ink[i] === 0) ink[i] = tint
  const body = blur(mask.slice(), 1)
  // --- light, smoothed into shapes
  if (!id) { // each ink is judged against itself, so dark fur is not all shadow
    const sum = new Float32Array(INKS.length), num = new Float32Array(INKS.length); for (let i = 0; i < M; i++) if (on(i)) { sum[ink[i]] += lit[i]; num[ink[i]]++ } for (let i = 0; i < M; i++) if (on(i)) lit[i] = ink[i] === 1 ? 0.6 : lit[i] / (sum[ink[i]] / num[ink[i]]) * 0.6 }
  const soft = id ? 6 : 4; blur(lit, soft); const w = blur(mask.slice(), soft), v: number[] = []; for (let i = 0; i < M; i++) if (on(i)) { lit[i] /= w[i]; v.push(lit[i]) } v.sort((a, b) => a - b)
  const low = id ? Math.min(0.3, v[v.length * 0.17 | 0]) : Math.min(0.5, v[v.length * 0.1 | 0]), high = id ? Math.max(0.8, v[v.length * 0.95 | 0]) : 9
  // --- white lines where one sizeable part passes in front of another
  const size = new Map<number, number>(), cut = new Float32Array(M); if (id) { for (let i = 0; i < M; i++) if (on(i)) size.set(id[i * 4], (size.get(id[i * 4]) ?? 0) + 1)
  for (let least = 0.009, n = M; n > area * 0.055 && least < 0.2; least *= 1.5) { // only as many lines as a hand would cut
    n = 0; cut.fill(0); const big = (i: number) => size.get(id[i * 4])! > area * least
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!on(i) || !big(i)) continue; for (const j of [i + 1, i + N]) if (on(j) && id[j * 4] !== id[i * 4] && big(j)) { cut[i] = cut[j] = 1; n++ } }
  }
  blur(cut, 1) }
  // --- one highlight: the largest bright patch
  const tag = new Int32Array(M); let bestTag = 0, bestN = 0, t = 0; for (let i = 0; i < M; i++) if (on(i) && !tag[i] && lit[i] > high && ink[i] !== 0) { t++; const st = [i]; tag[i] = t; let n = 0; while (st.length) { const j = st.pop()!; n++; for (const q of [j - 1, j + 1, j - N, j + N]) if (q >= 0 && q < M && on(q) && !tag[q] && lit[q] > high && ink[q] !== 0) { tag[q] = t; st.push(q) } } if (n > bestN) { bestN = n; bestTag = t } }
  const hot = new Float32Array(M); if (bestTag && bestN < area * 0.12) for (let i = 0; i < M; i++) if (tag[i] === bestTag) hot[i] = 1; blur(hot, 2)
  // --- pull the print
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x2 = cv.getContext('2d')!, im = x2.createImageData(N, N), d = im.data, chat = (x: number, y: number) => Math.sin(x * 0.19 + Math.sin(y * 0.13) * 2) * Math.sin(y * 0.23 + 1.3)
  const DX = 2, DY = 2, pale = !id || hist[0] > area * 0.45, ring = pale ? blur(mask.slice(), 2) : body
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, q = chat(x, y), e = i * 4
    const put = (k: RGB, a: number) => { if (a <= 0) return; if (a > 1) a = 1; const b = d[e + 3] / 255, n = a + b * (1 - a); for (let c = 0; c < 3; c++) d[e + c] = (k[c] * a + d[e + c] * b * (1 - a)) / n; d[e + 3] = n * 255 }, edge = (v: number, at: number, soft: number) => (v - at) / soft + 0.5
    if (pale) put(KEY, edge(ring[i], 0.12, 0.2))
    if (ink[i] >= 0) put(INKS[ink[i]], edge(body[i], 0.45 + q * 0.08, 0.35))
    // the key plate, slightly out of register; its edge is combed by the gouge
    const j = i - DX - DY * N; if (j >= 0 && x >= DX && on(j)) { const comb = Math.max(0, Math.sin((x * 0.8 + y * 0.6 + Math.sin(y * 0.05) * 5) * 0.62)) * 0.17; put(KEY, Math.min(edge(low - lit[j] - comb, 0, 0.07), edge(body[j], 0.5, 0.35), edge(0.34 - cut[j], 0, 0.25))) }
    // on unprinted paper a white line would vanish, so there the line is left standing in the key ink
    put(ink[i] === 0 ? KEY : PAPER, Math.min(edge(body[i], 0.5, 0.35), edge(cut[i], 0.42 + q * 0.1, 0.3))); put(PAPER, Math.min(edge(body[i], 0.5, 0.35), edge(hot[i], 0.5 + q * 0.08, 0.3)))
  }
  if (face) {
    const near = new Float32Array(M); for (let i = 0; i < M; i++) near[i] = face[i * 4 + 3] > 120 ? 1 : 0; blur(near, 3)
    for (let i = 0; i < M; i++) { const e = i * 4, a = face[e + 3] / 255, put = (k: RGB, v: number) => { v = Math.min(1, Math.max(0, v)); for (let q = 0; q < 3; q++) d[e + q] = k[q] * v + d[e + q] * (1 - v) }
      if (d[e + 3] < 200) continue; put(PAPER, (near[i] - 0.1) * 6)
      if (a > 0.3) { const g = (face[e] * 0.3 + face[e + 1] * 0.59 + face[e + 2] * 0.11) / 255; put(g > 0.62 ? PAPER : g > 0.27 ? INKS[nearest(lin(face[e] / 255), lin(face[e + 1] / 255), lin(face[e + 2] / 255))] : KEY, a * 1.4) } }
  }
  x2.putImageData(im, 0, 0)
  let x0 = N, y0 = N, x1 = 0, y1 = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (!id) return cv.toDataURL()
  const s = Math.max(x1 - x0, y1 - y0) + 12, out = document.createElement('canvas'); out.width = out.height = OUT; const z = out.getContext('2d')!; z.imageSmoothingQuality = 'high'; z.drawImage(cv, (x0 + x1) / 2 - s / 2, (y0 + y1) / 2 - s / 2, s, s, 0, 0, OUT, OUT); return out.toDataURL()
}
