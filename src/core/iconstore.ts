/** The printed pictures of things take a moment each to press. They are kept in the browser between visits, one set for each build of the game. */
import { iconShelf } from './items.ts'
const BUILD = import.meta.url.replace(/[?#].*/, ''), done = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
export async function keepIcons() {
  if (import.meta.env.DEV || /[?&]press=1/.test(location.search)) return // while things are being made they change without a new build
  // the pictures that came with the game (tools/pressicons.mjs)
  try {
    const l = await (await fetch('./pictures/names.json')).json() as { size: number; side: number; sheets: number; names: string[] }, per = l.side ** 2, c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = l.size
    const sheets = await Promise.all(Array.from({ length: l.sheets }, async (_, i) => { const m = new Image(); m.src = `./pictures/${i}.webp`; await m.decode(); return m })), at = new Map(l.names.map((id, i) => [id, i]))
    iconShelf.ready = id => { const n = at.get(id); if (n === undefined) return ''; const k = n % per; x.clearRect(0, 0, l.size, l.size); x.drawImage(sheets[Math.floor(n / per)], k % l.side * l.size, Math.floor(k / l.side) * l.size, l.size, l.size, 0, 0, l.size, l.size); return c.toDataURL() }
  } catch { /* pressed when they are needed */ }
  try {
    const q = indexedDB.open('mosswick-pictures', 1); q.onupgradeneeded = () => q.result.createObjectStore('icons'); const db = await done(q), at = () => db.transaction('icons', 'readwrite').objectStore('icons')
    if (await done(at().get('build')) !== BUILD) { const s = at(); s.clear(); await done(s.put(BUILD, 'build')) }
    const s = at(), [k, v] = await Promise.all([done(s.getAllKeys()), done(s.getAll())]); k.forEach((id, i) => { if (id !== 'build') iconShelf.put(String(id), v[i]) })
    iconShelf.keep = (id, url) => { try { at().put(url, id) } catch { iconShelf.keep = null } }
  } catch { /* a private window: pressed anew each time */ }
}
