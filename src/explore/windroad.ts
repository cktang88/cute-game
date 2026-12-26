/** The wind road over the plains: a lane of combed grass from the beak of the Grass Bird to the pegs on Kite Down. It lies there once the bird has both its wings (places/grassbird.ts). */
export const windroad = {
  open: false,
  /** world x, z, in the direction the wind goes */ pts: [[259, 380], [252.5, 391], [250, 404], [245, 418], [233, 430], [220, 438.5], [209, 443.5]] as [number, number][],
  /** half its width */ half: 3,
}
/** How far (x, z) is from the middle of the road, and which way the wind goes there. */
export function onRoad(x: number, z: number) { let d = 1e9, dx = 0, dz = 1; const q = windroad.pts; for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1], ex = q[i][0] - a, ez = q[i][1] - b, l = Math.hypot(ex, ez), t = Math.min(1, Math.max(0, ((x - a) * ex + (z - b) * ez) / (l * l))), k = Math.hypot(x - a - ex * t, z - b - ez * t); if (k < d) { d = k; dx = ex / l; dz = ez / l } } return { d, dx, dz } }
