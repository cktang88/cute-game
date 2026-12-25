/** Gems are printed as cut stones, seen from above: at the size of a bag cell a rough crystal is only a coloured lump. Each has its own outline, so colour is never the only clue. */
const P = '#e8f0e2', K = '#14302f', f1 = (v: number) => v.toFixed(1)
type Pt = [number, number]
const at = (r: number, a: number, sx = 1, sy = 1): Pt => [60 + Math.cos(a) * r * sx, 60 + Math.sin(a) * r * sy], poly = (p: Pt[]) => 'M' + p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'z'
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`, seam = (d: string, w = 2.4) => `<path d="${d}" fill="none" stroke="${P}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
/** A faceted stone: an outer edge, a flat table, and facets between that catch the light from the upper left. dark, mid, light are its inks. */
function facets(edge: Pt[], table: number, ink: [string, string, string]) {
  const n = edge.length, inner = edge.map(([x, y]) => [60 + (x - 60) * table, 60 + (y - 60) * table] as Pt); let s = ''
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, mx = (edge[i][0] + edge[j][0]) / 2 - 60, my = (edge[i][1] + edge[j][1]) / 2 - 60, l = (-mx * 0.6 - my * 0.8) / Math.hypot(mx, my); s += fill(poly([edge[i], edge[j], inner[j], inner[i]]), l > 0.55 ? ink[2] : l > -0.45 ? ink[1] : ink[0]) }
  s += fill(poly(inner), ink[1]) + `<clipPath id="t"><path d="${poly(inner)}"/></clipPath><g clip-path="url(#t)">` + fill('M20 74L74 20L88 20L20 88z', ink[2]) + fill('M20 98L98 20L103 20L20 103z', P) + '</g>'
  return [poly(edge), s + seam(edge.map((e, i) => `M${f1(e[0])} ${f1(e[1])}L${f1(inner[i][0])} ${f1(inner[i][1])}`).join('') + poly(inner))]
}
const ring = (n: number, r: number, sx = 1, sy = 1, turn = 0) => Array.from({ length: n }, (_, i) => at(r, (i + 0.5) / n * Math.PI * 2 + turn, sx, sy))
const oval = (rx: number, ry: number) => `M${60 - rx} 60a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`
const STONE: Record<string, () => string[]> = {
  quartz: () => facets(ring(8, 46), 0.56, ['#c0265a', '#f6a3b4', '#f9cdd3']),
  amethyst: () => facets(ring(10, 49, 0.78, 1), 0.54, ['#4a2c78', '#7a4fae', '#b7a3e2']),
  aquamarine: () => facets([[60, 8], [78, 34], [93, 62], [90, 86], [74, 104], [46, 104], [30, 86], [27, 62], [42, 34]], 0.5, ['#2b7f95', '#8cc6d3', '#c4e2e4']),
  // the emerald cut: long, corners off, steps
  emerald: () => { const box = (w: number, h: number, c: number): Pt[] => [[60 - w + c, 60 - h], [60 + w - c, 60 - h], [60 + w, 60 - h + c], [60 + w, 60 + h - c], [60 + w - c, 60 + h], [60 - w + c, 60 + h], [60 - w, 60 + h - c], [60 - w, 60 - h + c]], [e, s] = facets(box(36, 48, 14), 0.56, ['#1b5a3f', '#2f9a5f', '#a5c67a']); return [e, s + seam(poly(box(28, 39, 11)), 1.8)] },
  // smooth stones: a dome, and what is inside
  moonstone: () => { const o = oval(43, 47); return [o, fill(o, '#8cc6d3') + `<clipPath id="t"><path d="${o}"/></clipPath><g clip-path="url(#t)">` + fill('M10 0H100Q104 78 14 92z', '#d5e6ea') + fill('M74 24A37 37 0 1 0 92 78A32 32 0 0 1 74 24z', P) + fill('M20 104Q82 112 104 52V120H20z', '#b7a3e2') + '</g>'] },
  amber: () => { const o = 'M60 9C84 18 104 46 100 74C97 98 78 110 58 109C34 108 18 92 20 68C22 42 40 20 60 9z'; return [o, fill(o, '#f4b83a') + `<clipPath id="t"><path d="${o}"/></clipPath><g clip-path="url(#t)">` + fill('M16 86Q64 104 104 42V120H16z', '#e2642c') + fill('M36 46Q42 30 56 24L60 31Q48 38 43 50z', P) + '</g>' + `<path d="M62 60l10 14M57 66l-10-1M60 72l-8 8M69 64l5-9M73 70l10-1" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="66" cy="66" rx="5.500" ry="9" transform="rotate(-36 66 66)" fill="${K}"/>` + '<path d="M66 62q14-16 18-4q0 8-15 8M62 60q-4-18 5-16q7 3 1 17" fill="#f3dcae"/>'] },
  sunopal: () => { const o = oval(48, 40); return [o, fill(o, '#b7a3e2') + `<clipPath id="t"><path d="${o}"/></clipPath><g clip-path="url(#t)">` + fill('M8 48Q60 36 112 48V110H8z', '#f6a3b4') + fill('M8 60Q60 50 112 60V110H8z', '#e2642c') + '<circle cx="60" cy="74" r="19" fill="#f4b83a"/>' + fill('M8 76Q60 68 112 76V110H8z', '#c0265a') + seam('M42 83H78M48 90H72', 3) + '</g>' + seam('M27 46Q34 33 48 28', 4)] },
  jade: () => { const o = oval(46, 46) + 'M44 60a16 16 0 1 0 32 0a16 16 0 1 0-32 0z'; return [o, `<path d="${o}" fill="#6fc0a4" fill-rule="evenodd"/>` + `<clipPath id="t"><path d="${o}" clip-rule="evenodd"/></clipPath><g clip-path="url(#t)">` + fill('M12 88Q76 96 106 34V120H12z', '#3f7f4c') + '</g>' + seam('M24 54Q29 34 48 25', 4)] },
}
export const cutStone = (id: string) => {
  const s = STONE[id]; if (!s) return; const [edge, art] = s()
  // paper edge, then the key plate a little out of register, then the inks: the order the other prints are pulled in
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 120 120"><filter id="c" x="0" y="0" width="120" height="120" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G"/></filter><g filter="url(#c)"><path d="${edge}" fill="${K}" stroke="${K}" stroke-width="5" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1.8 2.2)"/>${art}</g></svg>`).replace(/[()']/g, c => '%' + c.charCodeAt(0).toString(16))}`
}
