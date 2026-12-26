import { ROOMS, SIDES, openingsOn, owned, sideOrigin, type Side, type ZoneId } from './plan.ts'
export interface Leaf { ax: number; az: number; bx: number; bz: number; h: number; k: number; to: number }
/** Where each open door stands. It has to agree with doorLeaf's hinges in shell.ts. */
export function standing(zone: ZoneId | null): Leaf[] {
  const leaves: Leaf[] = []; for (const r of ROOMS) if (owned.has(r.id) && (!zone || r.zone === zone)) for (const s of Object.keys(SIDES) as Side[]) for (const o of openingsOn(r, s)) {
    // the glass doors to the terrace, folded back outside: see glazing in shell.ts
    if (o.primary && o.mode === 'garden' && o.gap) { const [ox, oz] = sideOrigin(r, s), A = SIDES[s].yaw, c = Math.cos(A), n = Math.sin(A), w = o.gap / 2 - 0.03; for (const q of [-1, 1]) { const a = q < 0 ? 2.35 : Math.PI - 2.35, u = o.u + q * o.gap / 2, U = u + Math.cos(a) * w, z = -0.29, Z = z - Math.sin(a) * w; leaves.push({ ax: ox + c * u + n * z, az: oz - n * u + c * z, bx: ox + c * U + n * Z, bz: oz - n * U + c * Z, h: 2.35, k: 0, to: 0 }) } }
    if (o.primary || o.mode !== 'door' && o.mode !== 'french') continue; const g = o.mode === 'french', w = g ? o.w / 2 - 0.02 : o.w - 0.03, [ox, oz] = sideOrigin(r, s), A = SIDES[s].yaw, c = Math.cos(A), n = Math.sin(A)
    for (const q of g ? [-1, 1] : [-1]) { const a = q > 0 ? Math.PI + 1.72 : -1.72 + Math.PI / 6 * (g ? 0 : 0.4), u = o.u + q * o.w / 2, z = 0.13, U = u + Math.cos(a) * w, Z = 0.03 - Math.sin(a) * w; leaves.push({ ax: ox + c * u + n * z, az: oz - n * u + c * z, bx: ox + c * U + n * Z, bz: oz - n * U + c * Z, h: o.head, k: 0, to: 0 }) }
  } return leaves
}
