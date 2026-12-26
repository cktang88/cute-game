/* Pictures of an outer land with everything sown, the panda in them if you like:
 *   node tools/elder.mjs            the three Elderwood pictures of docs/media, into .shots/
 *   node tools/elder.mjs '[{"out":"a","me":[-541,-219,2],"at":[-535,-210],"to":[-544,-216],"h":1.2,"th":4,"time":10}]' [high|medium|low]
 * me: [x,z,yaw] the panda  at: [x,z] the camera, h above the ground  to: what it looks at, th above the ground there
 * tools/shot.mjs has no running loop: waiting sows nothing there, only its steps do. This one asks for the whole place at once. */
import { execFileSync } from 'node:child_process'
const OURS = [
  { out: 'elderwood-foot', me: [-347.9, 15.8, 1.5], at: [-341.4, 16.4], to: [-351, 17.2], h: 1.5, th: 1.7, time: 9.5 },
  { out: 'elderwood-road', me: [-348.6, 10.4, -0.8], at: [-343, 4], to: [-372, 38], h: 2.3, th: 2.6, time: 10.5 },
  { out: 'elderwood-far', me: [-316.5, -47.5, -2], at: [-307, -42], to: [-340, -62], h: 2.6, th: 6.5, time: 16 }]
const [, , list, q = 'high'] = process.argv, shots = (list ? JSON.parse(list) : OURS).map(k => { const me = k.me ?? [...k.at, 0]
  return { out: k.out, time: k.time ?? 10, step: 0.6, hud: false, tp: me, eval: `const G=__game,Y=await import('/src/world/layout.ts');G.step(.1);while(!window.__sower){G.step(.02);await new Promise(r=>setTimeout(r,50))}await __sower.all(${me[0]},${me[1]});await __sower.all(${me[0]},${me[1]});const h=(x,z)=>Math.max(Y.heightAt(x,z),0),[ax,az,bx,bz]=[${k.at},${k.to}];G.setCam([ax,h(ax,az)+${k.h ?? 1.7},az,bx,h(bx,bz)+${k.th ?? 3},bz])` } })
console.log(execFileSync('node', ['tools/shot.mjs', JSON.stringify([{ ...shots[0], out: 'elder-warm-up' }, ...shots]), '--w', '1600', '--h', '900', '--q', q], { encoding: 'utf8', maxBuffer: 1e8, env: { ...process.env, PARAMS: '&wide=all' } }))
