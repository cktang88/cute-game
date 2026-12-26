/* node src/through/dev/speed.mjs   how long a million questions to the field take */
import { air, along } from '../way.ts'
let t = performance.now(), n = 0; for (let u = 206; u < 317; u += .32) { const a = along(u); for (let y = a[1] - 1; y < a[1] + 8; y += .5) for (let v = a[0] - 4; v < a[0] + 4; v += .5) { air(u, y, v); n++ } } console.log(n, (performance.now() - t).toFixed(0) + ' ms')
