/**
 * MANY PIECES, ONE CALL. A mesh whose geometry holds many pieces, each at several levels, one after another in one index buffer. Before every
 * pass it lists the pieces that pass can see, nearest first, each at the level that pass wants, and the card draws the list in one go (multi-draw).
 * Pieces keep their own culling: the same rules as for single meshes, asked per piece. Pieces do not move.
 * It rides on the path three has for BatchedMesh, with one shared matrix that stands still, so any material works. Without the extension three draws them one by one.
 */
import * as THREE from 'three'

export interface Piece { /** in the mesh's own space */ sph: THREE.Sphere; /** first index and number of indices, finest level first */ lv: [number, number][]; box?: THREE.Box3 }
export type Pass = 'main' | 'mirror' | 'shadow'
/** Set by sun.ts on every Many it lets through: may this ball cast into this cascade? */
type Casts = (world: THREE.Sphere, o: THREE.Object3D) => boolean
/** Set by the pipeline while the lake mirror draws: can this ball show in the water? */
export const mirrorSees = { test: null as ((world: THREE.Sphere) => boolean) | null }

const texture = <T extends THREE.DataTexture>(t: T): T => { t.needsUpdate = true; return t }
const ONE = texture(new THREE.DataTexture(new THREE.Matrix4().toArray(new Float32Array(16)), 4, 1, THREE.RGBAFormat, THREE.FloatType))
const ZERO = texture(new THREE.DataTexture(new Uint32Array(64 * 64), 64, 64, THREE.RedIntegerFormat, THREE.UnsignedIntType)), MOST = 4096
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), eye = new THREE.Vector3()

export class Many extends THREE.Mesh {
  readonly isBatchedMesh = true; readonly isMany = true
  _matricesTexture = ONE; _indirectTexture = ZERO; _colorsTexture = null
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount = 0
  casts: Casts | null = null; /** false: draw a piece in the lake mirror wherever its reflection would land */ water = true
  /** For opaque ranges already arranged side by side in the index buffer.
   * Keep that order and send neighbouring visible ranges in one command. */
  contiguous = false
  /** 1 for a piece that land hides from the eye (world/wide/veil.ts): no picture and no shadow of it. */ veiled: Uint8Array | null = null
  /** The pieces' balls out in the world. */ world: THREE.Sphere[]
  private key: Float32Array; private bytes: number; private at = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
  /** `level`: which level of piece i this pass wants, -1 for none. For a shadow, `cam` is the light's own. */
  level: (i: number, pass: Pass, cam: THREE.Camera) => number
  pieces: Piece[]
  main: () => THREE.Camera
  constructor(g: THREE.BufferGeometry, m: THREE.Material, pieces: Piece[], level: Many['level'], main: () => THREE.Camera) {
    super(g, m); this.pieces = pieces; this.level = level; this.main = main
    const n = pieces.length; if (n > MOST) throw new Error('too many pieces'); this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n); this.key = new Float32Array(n)
    this.bytes = (g.index!.array as Uint16Array).BYTES_PER_ELEMENT; this.world = pieces.map(p => p.sph.clone()); this.userData.lod = false
    if (!g.boundingSphere) { const b = new THREE.Box3(), q = new THREE.Box3(); for (const p of pieces) b.union(p.sph.getBoundingBox(q)); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()) }
  }
  private list(pass: Pass, cam: THREE.Camera) {
    if (!this.at.equals(this.matrixWorld)) { this.at.copy(this.matrixWorld); this.pieces.forEach((p, i) => this.world[i].copy(p.sph).applyMatrix4(this.at)) }
    // Test static bounds in mesh space. In particular a long, shallow strip
    // of terrain may be far outside the lens even when its sphere overlaps.
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.matrixWorld)); eye.setFromMatrixPosition(cam.matrixWorld)
    const S = this._multiDrawStarts, C = this._multiDrawCounts, K = this.key, see = pass === 'mirror' && this.water ? mirrorSees.test : null, casts = pass === 'shadow' ? this.casts : null; let n = 0
    for (let i = 0; i < this.pieces.length; i++) {
      if (this.veiled !== null && this.veiled[i] === 1) continue
      const w = this.world[i], p = this.pieces[i]
      if (!fr.intersectsSphere(p.sph) || p.box && !fr.intersectsBox(p.box) || see && !see(w) || casts && !casts(w, this)) continue
      const l = this.level(i, pass, cam); if (l < 0) continue; const [start, count] = p.lv[l]; if (!count) continue
      if (this.contiguous) {
        const offset = start * this.bytes
        if (n && S[n - 1] + C[n - 1] * this.bytes === offset) C[n - 1] += count
        else { S[n] = offset; C[n++] = count }
        continue
      }
      const d = w.center.distanceTo(eye) - w.radius; let k = n++; while (k > 0 && K[k - 1] > d) { K[k] = K[k - 1]; S[k] = S[k - 1]; C[k] = C[k - 1]; k-- } K[k] = d; S[k] = start * this.bytes; C[k] = count
    }
    this._multiDrawCount = n
  }
  onBeforeRender = (_r: unknown, _s: unknown, cam: THREE.Camera) => { this.list(cam === this.main() ? 'main' : 'mirror', cam) }
  onBeforeShadow = (_r: unknown, _o: unknown, _c: unknown, light: THREE.Camera) => { this.list('shadow', light) }
}
/** Several geometries with the same attributes in one, their indices moved along. `from[k]`: where geometry k's indices begin. */
export function join(gs: THREE.BufferGeometry[]): { g: THREE.BufferGeometry; from: number[] } {
  const g = new THREE.BufferGeometry(), V = gs.reduce((s, q) => s + q.attributes.position.count, 0), I = gs.reduce((s, q) => s + q.index!.count, 0), ix = V > 65535 ? new Uint32Array(I) : new Uint16Array(I), from: number[] = []
  for (const [name, a] of Object.entries(gs[0].attributes)) { const arr = new (a.array.constructor as Float32ArrayConstructor)(V * a.itemSize); let o = 0; for (const q of gs) { arr.set(q.attributes[name].array as Float32Array, o); o += q.attributes[name].array.length } g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)) }
  let o = 0, v = 0; for (const q of gs) { from.push(o); const s = q.index!.array; for (let i = 0; i < s.length; i++) ix[o + i] = s[i] + v; o += s.length; v += q.attributes.position.count } g.setIndex(new THREE.BufferAttribute(ix, 1)); return { g, from }
}
