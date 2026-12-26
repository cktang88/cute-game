import { open } from './lib.mjs'
// One tower cedar alone in the meadow, seven views: foot, whole, crown, below, whole far version, crown, against the light. node tools/onetree.mjs [0|1|2]
const g=await open({w:960,h:900})
await g.page.evaluate(()=>{document.getElementById('ui').style.display='none'})
console.log(await g.page.evaluate(async q=>{const G=__game,{Scatter,Bag}=await import('/src/world/flora/scatter.ts'),{tower}=await import('/src/world/flora/giants.ts'),{clearGround}=await import('/src/world/flora/api.ts'),{heightAt}=await import('/src/world/layout.ts'),scene=G.ctx.spaces.world.scene;
 G.ctx.player.teleport(-8,60,0);G.ctx.clock.hour=11; const x=-14,z=106,y=heightAt(x,z); clearGround(x,z,4); const T=tower(+q),tri=T.lods.map(q=>(q.index?q.index.count:q.attributes.position.count)/3|0);
 window.__S=T.lods.map((geo,i)=>{const b=new Bag();b.add(x,y,z,1,.7,[.8,.9,.72],0,.3);const s=new Scatter('cedar'+i+':studio',scene,[{geo,near:0,far:900}],b,{radius:60,bend:0});return s}); window.__O=[x,y,z]; window.__M=scene; G.step(.5); return JSON.stringify(tri)},process.argv[2]??0))
const V=[[0,9,2.2,11,2.6,55],[0,44,14,40,22,52],[0,20,26,8,27,30],[0,7,2,7,24,60],[1,44,14,40,22,52],[0,9,33,9,30,40],[0,-40,20,-28,20,45]]
for(let i=0;i<V.length;i++){ const n=await g.page.evaluate(([l,dx,h,dz,ty,fov])=>{const G=__game,[x,y,z]=__O,all=[]; __M.traverse(o=>{const m=/cedar(\d):studio/.exec(o.name||'');if(m){all.push(o.name);if(+m[1]===l)o.layers.set(0);else o.layers.disableAll()}});G.ctx.time=0;G.ctx.clock.hour=11;G.setCam([x+dx,y+h,z+dz,x,y+ty,z]);G.step(.3);const C=G.ctx.cam.camera;C.fov=fov;C.updateProjectionMatrix();G.render();return all.join()},V[i]); if(!i)console.log(n); await g.page.screenshot({path:`.shots/tree${i}.jpg`,quality:92}) }
console.log(g.logs.filter(l=>/error/i.test(l)&&!/mirror/.test(l)).slice(0,3).join('\n').slice(0,600)); await g.close()
