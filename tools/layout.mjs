/* Opens every panel at four window sizes with a full bag. Fails if any control cannot be reached with the wheel, or with Tab, or if a main button is hidden when the panel opens.
   node tools/layout.mjs [--only bag,tend] [--size 1280x720] [--shots dir] */
import {open} from './lib.mjs'
import {mkdirSync} from 'node:fs'
const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]},only=arg('only')?.split(','),shots=arg('shots'),SIZES=(arg('size')??'1280x720,1366x650,1440x900,390x844').split(',').map(s=>s.split('x').map(Number));if(shots)mkdirSync(shots,{recursive:true})
/** Each opens one state of one panel. c is the game's context, U the interface, M loads a module. */
const PANELS={
  bag:"U.bag.open()",
  ...Object.fromEntries(['plants','rocks','places','people','things','goals'].map(t=>['journal-'+t,`U.journal.open('${t}')`])),
  'journal-full':"S.opening=1;(await M('/src/shop/wants.ts')).openBoard(c);await z(60);U.journal.open('goals');for(let i=0;i<8;i++){await z(30);document.querySelector('.idea')?.click()}",
  pause:"U.openPause()",controls:"U.openPause();await z(60);[...document.querySelectorAll('.pause .li')].find(b=>b.textContent=='Controls').click()",settings:"U.openSettings()",
  letter:"S.opening=0;read('Read the letter')",
  'bench-piece':"(await M('/src/shop/jewelry/bench.ts')).openBench(c)",'bench-stones':"(await M('/src/shop/jewelry/bench.ts')).openBench(c);await tab('Stones')",'bench-setting':"(await M('/src/shop/jewelry/bench.ts')).openBench(c);await tab('Setting')",'bench-cut':"const B=await M('/src/shop/jewelry/bench.ts');B.openBench(c);await z(60);B.benchTest.start()",
  tend:"S.stock[0]=null;(await M('/src/shop/trade.ts')).tend(c,0)",'tend-priced':"S.stock[0]={id:'apple',price:6};(await M('/src/shop/trade.ts')).tend(c,0)",
  cart:"(await M('/src/shop/sellers.ts')).openSeller(c)",buyer:"(await M('/src/shop/sellers.ts')).openBuyer(c)",
  board:"(await M('/src/shop/wants.ts')).openBoard(c)",'board-offer':"(await M('/src/shop/wants.ts')).openBoard(c);await z(60);document.querySelector('.shop-note button').click()",
  mirror:"(await M('/src/critters/mirror.ts')).openMirror(c,true)",map:"(await M('/src/explore/map.ts')).openMap()",
  'house-plan':"(await M('/src/house/rooms.ts')).openPlan(c)",'house-pick':"(await M('/src/house/rooms.ts')).chooseHouse(c,true)",
  gift:"const F=await M('/src/shop/folk.ts');(await M('/src/shop/talk.ts')).giftPanel(c,F.bodies[0])",
  vase:"(await M('/src/house/use.ts')).arrange(H.home.items.find(p=>H.FURN.get(p.id).hold))",
  photograph:"const A=await M('/src/house/art.ts');while(A.snaps.length<14)A.snaps.push({id:'t'+A.snaps.length,url:c.items.icon(),day:A.snaps.length});(await M('/src/house/use.ts')).frame({snap:'t3'})",
  decorate:"await deco()",'decorate-away':"await deco();await tab('Put away')",'decorate-walls':"await deco();await tab('Walls and floor')",'decorate-chosen':"await deco();D.choose(H.home.items.find(p=>{const f=H.FURN.get(p.id);return f.cloth&&f.wood}).u)",
  // Dorrit's first line is the longest anyone opens with; the second is longer than anything written, to make the card scroll
  talk:"void c.ui.dialogue([{who:'Dorrit',text:LONG}],ANSWERS);await z(60);U.talk.complete();for(let i=0;i<8&&!U.talk.t.asked;i++){await z(350);U.talk.advance()}",
  'talk-scroll':"void c.ui.dialogue([{who:'Dorrit',text:LONG+' '+LONG+' '+LONG+' '+LONG}],ANSWERS);await z(60);U.talk.complete();if(U.talk.t.asked)throw Error('answers came before the line could be read');for(let i=0;i<20&&!U.talk.t.asked;i++){await z(500);U.talk.advance()}",
  // what the other lists look like when they are long
  plain:"const e=document.createElement('div');e.className='list';for(let i=0;i<40;i++){const b=document.createElement('button');b.className='li';b.textContent='Row '+i;e.append(b)}c.ui.open({id:'plain',title:'Plain',element:e})",
}
const g=await open({w:480,h:300,q:'low'}),p=g.page // the clock only moves when asked, so the page is quick to answer
await p.evaluate(()=>{const G=__game,c=G.ctx;G.render=()=>{};const pic='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224"><circle cx="112" cy="112" r="100" fill="#c0265a"/></svg>');c.items.icon=()=>pic // the pictures are slow to print here and do not change the layout
  c.clock.paused=true;for(const cat of ['flower','mushroom','fruit','nut','crop','seed','gem','material','keepsake','decor','furniture'])for(const d of c.items.list(cat))c.inventory.add(d.id,2)
  c.inventory.petals=2000
  addEventListener('scroll',()=>T.got&&T.ctl().forEach(e=>!T.got.has(e)&&T.seen(e)&&T.got.add(e)),true) // look at every step, however many the machine runs together
  window.T={ctl:()=>[...__game.ctx.ui.root.querySelectorAll(':is(.panel:not(.out),.house-deco,.dlg.on) :is(button,input,select,textarea,[tabindex="0"])')].filter(e=>e.offsetParent&&!e.closest('.map-sheet')),
    name:e=>(e.getAttribute('aria-label')||e.textContent||e.placeholder||e.title||e.className).trim().slice(0,28),
    // whole height on screen, and nothing lying over it
    seen(e){const r=e.getBoundingClientRect(),x=r.x+r.width/2,h=Math.min(8,r.height/4);if(r.width<1||r.left<-1||r.right>innerWidth+1)return false;const w=Math.min(6,r.width/4);return[[x,r.top+h],[x,r.y+r.height/2],[x,r.bottom-h],[r.left+w,r.y+r.height/2],[r.right-w,r.y+r.height/2]].every(([x,y])=>{if(y<0||y>innerHeight)return false;const q=document.elementFromPoint(x,y);return!!q&&(e.contains(q)||q.contains(e)&&!!q.closest('button,label')||(e.matches('input')&&q===e))})},
    scrollers:()=>[...document.querySelectorAll(':is(.panel:not(.out),.house-deco,.dlg.on) *')].filter(e=>e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.clientHeight>20||e.scrollWidth>e.clientWidth+2&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.clientHeight>20)}})
let bad=0;const fail=(n,m)=>{bad++;console.log('FAIL',n,m)}
for(const[w,h]of SIZES){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);let n=0
  for(const[id,src]of Object.entries(PANELS)){if(only&&!only.includes(id))continue;const at=`${w}x${h} ${id}:`;n++
    try{await p.evaluate(async src=>{const c=__game.ctx,U=__ui,z=t=>new Promise(r=>setTimeout(r,t)),M=u=>import(/* @vite-ignore */u),S=(await M('/src/shop/state.ts')).S,tab=async t=>{await z(60);[...document.querySelectorAll(':is(.panel:not(.out),.house-deco) .tabs button')].find(b=>b.textContent.startsWith(t)).click()},read=t=>[...c.interactables].find(i=>(typeof i.prompt=='function'?i.prompt():i.prompt)==t).interact(c)
      const D=await M('/src/house/decorate.ts'),H=window.__house;c.ui.close();D.toggle(false);while(U.talk.t)U.talk.end();const LONG='Bramble House. Four forwarded parcels, no return address, one gas bill from a town that doesn\'t have gas. I\'m so pleased to finally put a face to it.',ANSWERS=['I would like to hear about the parcels, if you are allowed to say.','Do you ever read the envelopes, or only look at them from a distance?','I will let you get on. It is a long way round to the lighthouse.'];await z(320);const deco=async()=>{if(c.space.id!='house'){await c.enter('house',0,0);await z(3500);c.ui.close();await z(320)}D.toggle(true);await z(60)};await new (Object.getPrototypeOf(async()=>{}).constructor)('c','U','M','S','z','tab','read','H','D','deco','LONG','ANSWERS',src)(c,U,M,S,z,tab,read,H,D,deco,LONG,ANSWERS)},src)}catch(e){fail(at,'did not open: '+e.message.split('\n')[0]);continue}
    await p.waitForTimeout(250);await p.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish()}catch{}}));await p.waitForTimeout(60)
    if(shots)await p.screenshot({path:`${shots}/${id}-${w}.jpg`,type:'jpeg',quality:80})
    if(!await p.evaluate(()=>!!(__game.ctx.ui.openPanel||document.querySelector('.house-deco,.dlg.asking')))){fail(at,'did not open');continue}
    if(id.startsWith('talk')){const m=await p.evaluate(()=>{const r=s=>document.querySelector('.dlg '+s).getBoundingClientRect(),c=r('.dlg-card'),t=r('.say'),b=r('.sitter'),w=r('.who');return{tall:c.height/innerHeight,wide:t.width/innerWidth,over:[...document.querySelectorAll('.dlg .opt')].map(e=>e.getBoundingClientRect()).filter(o=>[b,w,c].some(q=>o.left<q.right-3&&o.right>q.left+3&&o.top<q.bottom-3&&o.bottom>q.top+3)).length,top:Math.min(b.top,...[...document.querySelectorAll('.dlg .opt')].map(e=>e.getBoundingClientRect().top))}})
      if(m.tall>.42)fail(at,`the card is ${Math.round(m.tall*100)}% of the height`);if(w<620&&m.wide<.75)fail(at,`the text is ${Math.round(m.wide*100)}% of the width`);if(m.over)fail(at,`${m.over} answers overlap the portrait, name or card`);if(m.top<0)fail(at,'runs off the top')}
    const hid=await p.evaluate(()=>T.ctl().filter(e=>e.matches('.btn.main')&&!T.seen(e)).map(T.name));if(hid.length)fail(at,'main button hidden on opening: '+hid.join(', '))
    // the wheel, over each thing that scrolls
    await p.evaluate(()=>{T.got=new Set(T.ctl().filter(T.seen))});const k=await p.evaluate(()=>T.scrollers().length)
    for(let i=0;i<k;i++){const spot=()=>p.evaluate(i=>{const e=(T.sc??=T.scrollers())[i],r=e.getBoundingClientRect();return[r.x+r.width/2,(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2,e.scrollTop+e.scrollLeft,e.scrollTop+e.clientHeight>=e.scrollHeight-2&&(!/auto|scroll/.test(getComputedStyle(e).overflowX)||e.scrollLeft+e.clientWidth>=e.scrollWidth-2)]},i);let last=-1,still=0,[x,y]=await spot();const page=await p.evaluate(i=>T.sc[i].clientHeight*.7,i);await p.mouse.move(x,y);for(let j=0;j<500;j++){await p.mouse.wheel(0,Math.max(60,Math.min(240,page*.4)));await p.waitForTimeout(24);const[,,top,end]=await spot();await p.evaluate(()=>T.ctl().forEach(e=>T.seen(e)&&T.got.add(e)));if(top===last){if(++still>(end?3:40))break}else still=0;last=top}}
    const un=await p.evaluate(()=>{T.sc=undefined;const l=T.ctl().filter(e=>!T.got.has(e));const e=l.at(-1),r=e?.getBoundingClientRect(),q=e&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{n:T.ctl().length,l:l.map(T.name),why:e&&`${T.seen(e)?'in view now':'not in view'}, at ${Math.round(r.top)}-${Math.round(r.bottom)} under ${q?.className||q?.tagName}; `+T.scrollers().map(s=>`${s.className} ${Math.round(s.scrollTop)}+${s.clientHeight}/${s.scrollHeight}`).join(', ')}});if(un.l.length)fail(at,`wheel cannot reach ${un.l.length} of ${un.n}: ${un.l.slice(0,3).join(' | ')} … ${un.l.at(-1)} (${un.why})`)
    // Tab, all the way round
    await p.evaluate(()=>{T.sc=undefined;for(const e of T.scrollers())e.scrollTop=e.scrollLeft=0;T.want=T.ctl().filter(e=>!e.disabled);T.f=new Set;T.blind=new Set});const m=un.n+4
    for(let i=0;i<m;i++){await p.keyboard.press('Tab');if(i%6==5||m<40)await p.waitForTimeout(4);await p.evaluate(()=>{const a=document.activeElement;T.f.add(a);if(!T.seen(a)&&!a.closest('.map-sheet'))T.blind.add(T.name(a))})}
    const kb=await p.evaluate(()=>({miss:T.want.filter(e=>!T.f.has(e)).map(T.name),blind:[...T.blind]}));if(kb.miss.length)fail(at,`Tab never lands on ${kb.miss.length}: ${kb.miss.slice(0,4).join(' | ')}`);if(kb.blind.length)fail(at,`focused but hidden, ${kb.blind.length}: ${kb.blind.slice(0,4).join(' | ')}`)
  }console.log(`${w}x${h}: ${n} panels opened`)}
// a finger, on the longest plain panel
if(!only||only.includes('tend')){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true});await p.setViewportSize({width:390,height:844});await p.evaluate(async()=>{const c=__game.ctx;c.ui.close();(await import('/src/shop/state.ts')).S.stock[0]=null;(await import('/src/shop/trade.ts')).tend(c,0)});await p.waitForTimeout(900)
  const t=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type=='touchEnd'?[]:[{x:150,y}]});await t('touchStart',500);for(let y=490;y>200;y-=10){await t('touchMove',y);await p.waitForTimeout(16)}await t('touchEnd');const d=await p.evaluate(()=>document.querySelector('.panel:not(.out) .panel-body').scrollTop);d>100?console.log('touch drag scrolls'):fail('touch drag','moved '+d)}
await p.evaluate(()=>__game.ctx.ui.close());const er=g.logs.filter(l=>/^(error|pageerror)/.test(l));console.log(er.length?er.slice(0,8).join('\n'):'no errors',`\n${bad} failures`);await g.close();process.exit(bad||er.length?1:0)
