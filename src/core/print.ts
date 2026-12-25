/** Pulls a render towards print, in place: a few even tones, stronger colour, and shadows made of ink instead of black. Pictures of items and people share it, so they sit with the cut labels. */
export function printTones(im: ImageData, steps = 5, mix = 0.72, gouge = 0) {
  const d = im.data, w = im.width
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 + 1e-3, s = l * steps, b = Math.floor(s)
    // a little chatter where one tone meets the next, as a gouge leaves it
    const p = i / 4, n = (Math.sin((p % w) * 12.9898 + Math.floor(p / w) * 78.233) * 43758.5453) % 1 * 0.1, t = Math.min(1, Math.max(0, (s - b - 0.5 + n) / 0.2 + 0.5)), q = (b + t * t * (3 - 2 * t)) / steps
    // light picked out of the darker tones in short slanting strokes
    const px = p % w, py = Math.floor(p / w), cut = gouge && (px + py * 0.62 + Math.sin(py * 0.11 + px * 0.03) * 2.2) % 7 < 1.5 && Math.sin(px * 0.21 - py * 0.33) > -0.35 && q < 0.5 && q > 0.02 ? gouge : 0
    const v = cut + l * (1 - mix) + Math.min(0.95, q + 0.03) * mix, k = v / l, g = v * 255, ink = Math.max(0, 1 - v * 3.2) * 0.75
    const at = (j: number, c: number) => { const x = g + (d[i + j] * k - g) * 1.14; d[i + j] = x + (c - x) * ink }
    at(0, 30); at(1, 62); at(2, 64)
  }
}
