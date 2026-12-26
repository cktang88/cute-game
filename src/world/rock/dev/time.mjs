/* How long the real Veil wall takes to stack and skin: node src/world/rock/dev/time.mjs */
import { createServer } from 'vite'
const v = await createServer({ logLevel: 'error', cacheDir: '/tmp/stone-node-vite', server: { middlewareMode: true, watch: null, hmr: false } }), L = await v.ssrLoadModule('/src/world/layout.ts'), S = await v.ssrLoadModule('/src/world/rock/stack.ts')
L.heightAt(0, 0); const f = (s0, s1, seed) => ({ s0, s1, seed, reach: 30, tall: 8, wide: 6, at: s => [133.2 + .944 * s - .33 * 17, -125.4 + .33 * s + .944 * 17], into: () => [.33, -.944], h: L.heightAt })
const T = {}, t = (n, g) => { const a = performance.now(), r = g(); T[n] = +((T[n] ?? 0) + performance.now() - a).toFixed(1); return r }
for (const h of [f(-37, -7.6, 5), f(8.2, 60, 11)]) { const b = t('stack', () => S.stack(h)); for (const l of [0, 1, 2]) console.log('level', l, t('skin' + l, () => S.skin(b, l, h.h)).I.length / 3, 'triangles'); t('shadow', () => S.skin(b, 2, h.h, undefined, undefined, -.14)); for (const l of [0, 1]) t('turf' + l, () => S.turf(b, l, h.h)) }
console.log(T); await v.close()
