import { readFileSync } from 'node:fs'
import { defineConfig, minifySync, type Plugin } from 'vite'
/** A page inside a sandboxed frame has no origin of its own, and there a browser refuses a worker from a file. So the build carries each worker's code inside the bundle.
 *  They are classic scripts there (format iife): a module worker does not start in such a frame.
 *  Write workers the usual way: new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' }) */
const carryWorkers = (): Plugin => ({
  name: 'carry-workers', apply: 'build', enforce: 'pre',
  transform(code, id) {
    if (!/\/src\/.*\.ts$/.test(id) || !code.includes('new Worker(')) return
    const from: string[] = []
    const out = code.replace(/new Worker\(new URL\((['"])(.+?)\1, import\.meta\.url\), \{ type: 'module' \}\)/g, (_m, _q, file) => `new CarriedWorker${from.push(file) - 1}()`)
    if (/new Worker\(/.test(out)) this.warn(`${id}: a worker written another way will not start in a sandboxed frame`)
    return { code: from.map((f, i) => `import CarriedWorker${i} from '${f}?worker&inline';`).join('') + out, map: null }
  },
})
/** `import('./x.bin?carried')` gives the file as base64 text inside a script of its own, and the plain file is left out of the build. Workers never ask for it and get none. */
const carryBytes = (inWorker = false): Plugin => ({
  name: 'carry-bytes', enforce: 'pre', apply: 'build',
  load(id) { if (id.endsWith('?carried')) return `export default ${inWorker ? '""' : JSON.stringify(readFileSync(id.slice(0, -'?carried'.length)).toString('base64'))}` },
  transform(code, id) { if (/\/wide\/ground\.ts$/.test(id)) return { code: code.replace("new URL('./ground.bin', import.meta.url)", "new URL('about:blank')"), map: null } },
})
/** Puts the loading screen (src/load) into the page itself: it has to stand before any other file has come. Nothing else may hold up that first picture,
 *  so the style sheet and the script go to the end of the page. */
const loadingScreen = (): Plugin => ({
  name: 'loading-screen', transformIndexHtml: { order: 'post', handler(html) {
    const file = (f: string) => readFileSync(new URL('./src/load/' + f, import.meta.url), 'utf8')
    const tips = JSON.stringify((JSON.parse(file('tips.json')) as Record<string, unknown>[]).map(({ src: _, near: _n, max: _m, dir: _d, say: _s, at: _a, ...t }) => t))
    const css = file('load.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    const js = minifySync('loading.js', `{${file('scene.js').replace(/^export .*$/m, '')}\n${file('run.js').replace('__TIPS__', () => tips)}}`).code.replace('__CSS__', () => css).replace(/<\/(script|style)/g, m => m === '</style' ? '<\\/style' : '<\\/script')
    const later: string[] = []; html = html.replace(/[ \t]*<script type="module" (?![^>]*@vite)[^>]*src=[^>]*><\/script>\n?|[ \t]*<link rel="stylesheet"[^>]*>\n?/g, m => { later.push(m.trim()); return '' }).replace(/<!-- the loading screen.*?-->\n?/, '')
    return html.replace('</head>', () => `<style>html{background:#e4eee2}body{margin:0}#loading{position:fixed;inset:0;z-index:10}${file('fonts.css').replace(/\n/g, '')}</style>\n</head>`).replace('</body>', () => `<script>${js}</script>\n${later.sort().join('\n')}\n</body>`)
  } },
})
// Relative base so the build can be hosted from any folder.
export default defineConfig({ base: './', plugins: [carryWorkers(), carryBytes(), loadingScreen()], worker: { format: 'iife', plugins: () => [carryBytes(true)] }, build: { target: 'es2022', chunkSizeWarningLimit: 2500 } })
