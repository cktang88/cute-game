/* Heights of the ground with everything one can stand on, as a grid: node tools/over/grid.mjs out.json x0 x1 z0 z1 step. Take the way out of the game first (?xp=home), or its own steps are measured. */
import { open } from '../lib.mjs'
import fs from 'fs'
const [out,...a]=process.argv.slice(2),[x0,x1,z0,z1,s]=a.map(Number),q=a[5]??'high'
const g = await open({ w: 480, h: 270, q, params: '&xp=home' }), p = g.page
const r = await p.evaluate(({x0,x1,z0,z1,s}) => { const W = __game.ctx.spaces.world, L=__game.layout, NX=Math.round((x1-x0)/s)+1,NZ=Math.round((z1-z0)/s)+1,H=new Float32Array(NX*NZ),G=new Float32Array(NX*NZ); for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){H[j*NX+i]=W.groundAt(x0+i*s,z0+j*s,200);G[j*NX+i]=L.heightAt(x0+i*s,z0+j*s)} const b=f=>{const u8=new Uint8Array(f.buffer);let t='';for(let i=0;i<u8.length;i+=8192)t+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(t)}; return {NX,NZ,X0:x0,Z0:z0,S:s,H:b(H),G:b(G)} },{x0,x1,z0,z1,s})
fs.writeFileSync(out,JSON.stringify(r)); await g.close(); process.exit(0)
