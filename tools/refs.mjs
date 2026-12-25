/* Reference images for building and judging. Saved to .refs/ (ignored by git: other people's work, never commit or ship it).
 *   node tools/refs.mjs "Tiny Glade" "Palworld"      Steam screenshots of each game, up to 8 each, plus a contact sheet
 *   node tools/refs.mjs --url name https://...jpg    any single image you found on the web
 *   node tools/refs.mjs --compare out ref1.jpg,ref2.jpg ours1.jpg,ours2.jpg    references on top, ours below, equal size */
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const a = process.argv.slice(2), slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'); mkdirSync('.refs', { recursive: true })
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r }
const save = async (u, f) => { writeFileSync(f, Buffer.from(await (await get(u)).arrayBuffer())); return f }
const sheet = (files, out, cols) => execFileSync('montage', [...files, '-tile', `${cols}x`, '-geometry', '640x360>+4+4', '-background', '#222', out])
if (a[0] === '--url') console.log(await save(a[2], `.refs/${slug(a[1])}.jpg`))
else if (a[0] === '--compare') {
  const refs = a[2].split(','), ours = a[3].split(','), n = Math.max(refs.length, ours.length); mkdirSync('.shots', { recursive: true })
  sheet(refs, '.refs/_r.jpg', n); sheet(ours, '.refs/_o.jpg', n)
  execFileSync('montage', ['-label', 'REFERENCES', '.refs/_r.jpg', '-label', 'OURS', '.refs/_o.jpg', '-tile', '1x', '-geometry', '+0+6', '-pointsize', '26', `.shots/${a[1]}.jpg`]); console.log(`.shots/${a[1]}.jpg`)
} else await Promise.all(a.map(async name => {
  try {
    const hit = (await (await get(`https://store.steampowered.com/api/storesearch/?cc=us&l=en&term=${encodeURIComponent(name)}`)).json()).items?.[0]; if (!hit) throw new Error('not on Steam')
    const d = (await (await get(`https://store.steampowered.com/api/appdetails?appids=${hit.id}`)).json())[hit.id].data
    const f = await Promise.all(d.screenshots.slice(0, 8).map((s, i) => save(s.path_full, `.refs/${slug(name)}-${i + 1}.jpg`)))
    sheet(f, `.refs/${slug(name)}-sheet.jpg`, 4); console.log(`${name} -> "${d.name}": ${f.length} shots, .refs/${slug(name)}-sheet.jpg`)
  } catch (e) { console.log(`${name}: ${e.message}`) }
}))
