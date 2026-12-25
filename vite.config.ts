import { defineConfig, type Plugin } from 'vite'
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
// Relative base so the build can be hosted from any folder.
export default defineConfig({ base: './', plugins: [carryWorkers()], worker: { format: 'iife' }, build: { target: 'es2022', chunkSizeWarningLimit: 2500 } })
