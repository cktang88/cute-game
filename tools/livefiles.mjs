// What a hosted copy must be given: compares two builds and prints the files to add and to take away, as JSON for the uploader. Usage: node tools/livefiles.mjs <old dist> <new dist>
// Written because three previews went out without pictures, a worker and the ground file: every file under assets/ can change its name, not only index-*.js.
import { readdirSync, readFileSync, statSync } from 'node:fs'; import { join, relative } from 'node:path'; import { createHash } from 'node:crypto'
const [a, b] = process.argv.slice(2), all = d => { const m = new Map(), go = p => { for (const f of readdirSync(p)) { const q = join(p, f); statSync(q).isDirectory() ? go(q) : m.set(relative(d, q), createHash('sha256').update(readFileSync(q)).digest('hex')) } }; go(d); return m }
const A = all(a), B = all(b), keep = f => !f.endsWith('.woff')
console.log(JSON.stringify({ files: [...B].filter(([f, h]) => keep(f) && A.get(f) !== h).map(([f]) => ({ as: f, path: join(b, f) })), remove: [...A.keys()].filter(f => keep(f) && !B.has(f)) }))
