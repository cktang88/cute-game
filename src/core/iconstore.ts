/** The printed pictures of things take a moment each to press. They are kept in the browser between visits, one set for each build of the game. */
import { iconShelf } from './items.ts'
const BUILD = import.meta.url.replace(/[?#].*/, ''), done = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
export async function keepIcons() {
  if (import.meta.env.DEV || /[?&]press=1/.test(location.search)) return // while things are being made they change without a new build
  // the pictures that came with the game (tools/pressicons.mjs)
  try { const l = await (await fetch('./pictures.json')).json() as Record<string, string>; for (const id in l) iconShelf.put(id, l[id]) } catch { /* pressed when they are needed */ }
  try {
    const q = indexedDB.open('mosswick-pictures', 1); q.onupgradeneeded = () => q.result.createObjectStore('icons'); const db = await done(q), at = () => db.transaction('icons', 'readwrite').objectStore('icons')
    if (await done(at().get('build')) !== BUILD) { const s = at(); s.clear(); await done(s.put(BUILD, 'build')) }
    const s = at(), [k, v] = await Promise.all([done(s.getAllKeys()), done(s.getAll())]); k.forEach((id, i) => { if (id !== 'build') iconShelf.put(String(id), v[i]) })
    iconShelf.keep = (id, url) => { try { at().put(url, id) } catch { iconShelf.keep = null } }
  } catch { /* a private window: pressed anew each time */ }
}
