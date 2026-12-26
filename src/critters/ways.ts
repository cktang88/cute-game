/**
 * Narrow ways that forgive: whoever heads for the mouth of one, up to half a metre beside it, is led in.
 * No wall and no rail: only a little sideways drift towards the middle, never against the player's own steering, never at a stand, never beyond the mouth.
 */
export interface Way { name: string; /** along the middle, from the mouth inwards */ pts: [number, number][]; /** half its width */ half: number; off?: boolean }
export const WAYS: Way[] = [
  { name: 'footbridge, west end', pts: [[49.5, 9.05], [60.5, 12.5]], half: 0.78 },
  { name: 'footbridge, east end', pts: [[71.5, 15.95], [60.5, 12.5]], half: 0.78 },
  { name: 'root ramp of the Old Mother', pts: [[-121.6, -74.6], [-126.3, -74.2], [-130.1, -75.7], [-133.9, -77.7], [-136.1, -79.9]], half: 0.95 },
]
const out = { x: 0, z: 0 }
/** Sideways speed towards the middle of a way, for somebody at (x, z) who steers along (mx, mz), a unit, at a given speed; null where there is nothing to forgive. */
export function drift(x: number, z: number, mx: number, mz: number, speed: number) {
  for (const w of WAYS) { if (w.off) continue; const [ax, az] = w.pts[0]; if (Math.abs(x - ax) > 24 || Math.abs(z - az) > 24) continue
    for (let i = 1; i < w.pts.length; i++) { const [px, pz] = w.pts[i - 1], [qx, qz] = w.pts[i], L = Math.hypot(qx - px, qz - pz), ux = (qx - px) / L, uz = (qz - pz) / L, X = x - px, Z = z - pz, s = X * ux + Z * uz, o = X * uz - Z * ux /* to its right */
      if (s < (i === 1 ? -3 : 0) || s > L || Math.abs(o) > w.half + 0.7) continue
      const along = mx * ux + mz * uz; if (Math.abs(along) < 0.8 || i === 1 && s < 0 && along < 0) continue // heading somewhere else
      const free = Math.max(0, w.half - 0.42), over = Math.abs(o) - free; if (over <= 0) return null
      const side = (mx * uz - mz * ux) * Math.sign(o); if (side > 0.45) return null // means to leave
      const v = Math.min(1, over / 0.3) * 0.5 * speed; out.x = -Math.sign(o) * uz * v; out.z = Math.sign(o) * ux * v; return out } }
  return null
}
