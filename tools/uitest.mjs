/* Plays the interface with real key presses in the live loop: title, panels, pause, talking, audio. node tools/uitest.mjs        (its two halves side by side; add 1 or 2 for one of them) */
import {createServer} from 'vite'
import {createRequire} from 'node:module'
const part=process.argv[2];if(!part){const {spawn}=await import('node:child_process'),r=await Promise.all(['1','2'].map(n=>new Promise(d=>{let o='';const c=spawn(process.execPath,[process.argv[1],n]);for(const s of[c.stdout,c.stderr])s.on('data',x=>o+=x);c.on('close',k=>{console.log(o.trimEnd());d(k)})})));process.exit(r.some(k=>k)?1:0)}
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright')
const s=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await s.listen();const u=`http://127.0.0.1:${s.httpServer.address().port}/`
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required']});const p=await b.newPage({viewport:{width:480,height:300}});const er=[];let bad=0,window_cuts=0;p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()=='error'&&er.push(m.text()))
await p.goto(u+'?q=low');await p.waitForFunction('window.__ready',null,{timeout:120000})
const st=()=>p.evaluate(()=>({title:__ui.title.on,panel:__game.ctx.ui.openPanel,lock:__game.ctx.input.locked,talk:__ui.talk.active,h:+__game.ctx.clock.hour.toFixed(1),paused:__game.ctx.clock.paused,focus:document.activeElement?.textContent?.slice(0,20)}))
const step=async(n,f,ok)=>{await f();let v;for(let i=0;i<200;i++){await p.waitForTimeout(100);v=await st();if(ok(v))return console.log('ok  ',n)}bad++;console.log('FAIL',n,JSON.stringify(v))}
if(part=='1'){
await step('title up',()=>{},v=>v.title&&v.lock)
const originalSize = p.viewportSize()
await p.setViewportSize({ width: 320, height: 568 })
const fits = await p.evaluate(async () => {
  await document.fonts.ready
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  const box = document.querySelector('.title .box').getBoundingClientRect()
  const logo = document.querySelector('.title .logo').getBoundingClientRect()
  return box.left >= 0 && box.right <= innerWidth && logo.left >= box.left && logo.right <= box.right
})
console.log(fits ? 'ok  ' : (bad++, 'FAIL'), 'title and wordmark fit a narrow phone')
await p.setViewportSize(originalSize)
await step('settings from title',async()=>{await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')},v=>v.panel=='settings')
await step('esc back to title',()=>p.keyboard.press('Escape'),v=>!v.panel&&v.title)
}
await step('begin',()=>p.evaluate(()=>document.querySelector('.title .li').click()),v=>!v.title&&v.panel=='mirror'&&v.h<12)
await step('the mirror closes on the game',()=>p.evaluate(()=>__game.ctx.ui.close()),v=>!v.title&&!v.panel&&!v.lock)
if(part=='1'){
await step('I opens bag',()=>p.keyboard.press('i'),v=>v.panel=='bag'&&v.lock);await step('I closes',()=>p.keyboard.press('i'),v=>!v.panel&&!v.lock)
await step('J opens',()=>p.keyboard.press('j'),v=>v.panel=='journal');await step('swap to bag',()=>p.keyboard.press('i'),v=>v.panel=='bag');await step('esc closes, no pause',()=>p.keyboard.press('Escape'),v=>!v.panel&&!v.lock)
await step('esc pauses',()=>p.keyboard.press('Escape'),v=>v.panel=='pause'&&v.paused);await step('pause>settings',()=>p.evaluate(()=>[...document.querySelectorAll('.pause .li')].find(b=>b.textContent==='Settings').click()),v=>v.panel=='settings');await step('closed, running',()=>p.keyboard.press('Escape'),v=>!v.panel&&!v.paused&&!v.lock)
await step('H opens the homes',()=>p.keyboard.press('h'),v=>v.panel=='homes');await step('all four homes can be seen',()=>p.waitForTimeout(500),()=>true);{const n=await p.evaluate(()=>[...document.querySelectorAll('.home-card')].filter(e=>+getComputedStyle(e).opacity>.9&&getComputedStyle(e).position!=='absolute').length);if(n!==4){console.log('FAIL homes to be seen: '+n);process.exitCode=1}}await step('H closes them',()=>p.keyboard.press('h'),v=>!v.panel&&!v.lock)
await p.evaluate(()=>{window.__r=-1;__game.ctx.ui.dialogue([{who:'Tilly',text:'One. Two, three?'},{who:'Tilly',text:'Four.'}],['a','b']).then(i=>window.__r=i)});await step('talking',()=>{},v=>v.talk&&v.lock)
await p.keyboard.press('Escape');await step('skip to choices',()=>{},v=>v.focus=='1a')
// A held skip must not select an answer. Let the choices paint before sending a deliberate reply.
await p.waitForFunction(() => __ui.talk.frames >= 4 && !__ui.talk.down && performance.now() - __ui.talk.since >= 400)
await p.keyboard.press('ArrowDown');await step('choose b with E',()=>p.keyboard.press('e'),v=>!v.talk&&!v.lock);const answer = await p.evaluate('__r'); console.log(answer===1?'ok  ':(bad++,'FAIL'),'choice',answer)
await p.evaluate(()=>{const c=__game.ctx;c.audio.play('pick');c.audio.play('discover',{at:c.player.position});c.inventory.add('apple',2);c.inventory.petals+=90;c.ui.banner('Veil Falls')});await p.waitForTimeout(3000)
console.log('wallet',await p.evaluate(()=>document.querySelector('.roll').textContent),'audio',await p.evaluate(()=>__audio.engine?.ac.state));// the wheel at the bench answers to Space; Enter still presses the button beside it
await p.evaluate(async()=>{const c=__game.ctx;c.ui.close();c.inventory.add('quartz',1);c.inventory.add('silver',1);(await import('/src/shop/jewelry/bench.ts')).openBench(c)});await p.waitForTimeout(500)
const cuts=()=>p.evaluate(()=>document.querySelectorAll('.sb-pips i.a,.sb-pips i.b,.sb-pips i.c').length);await p.evaluate(()=>[...document.querySelectorAll('.sb-foot .btn')].at(-1).click())
// The wheel's cooldown runs on simulation time, which advances by at most 50 ms per frame.
await step('Space cuts the stone',async()=>{for(let i=0;i<60&&await cuts()<3;i++){await p.keyboard.press('Space');const t=await p.evaluate(()=>__game.ctx.time);await p.waitForFunction(start=>__game.ctx.time-start>=0.17,t,{timeout:60000})}window_cuts=await cuts()},()=>window_cuts>=3);await p.keyboard.press('Escape')
// asked for on the board, listed in the field notes
await p.evaluate(async()=>{const c=__game.ctx;(await import('/src/shop/wants.ts')).openBoard(c);__ui.journal.open('goals')});const asks=await p.evaluate(()=>[...document.querySelectorAll('.goal.ask')].map(e=>e.innerText.replace(/\n+/g,' / ')));console.log(asks.join('\n'));if(asks.length<3){bad++;console.log('FAIL wants listed')};await p.keyboard.press('Escape')
// two quick presses finish the line and do not answer it; a third, later, does
{const v=await p.evaluate(async()=>{const key=(k,code)=>(document.activeElement??document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k,code,bubbles:true,cancelable:true})),wait=ms=>new Promise(r=>setTimeout(r,ms));__game.ctx.ui.close();let ans=null;__game.ctx.ui.dialogue([{who:'Bettony',text:'Mind the step, pet, it has been waiting for somebody.'}],['What step?','Goodbye']).then(v=>ans=v);const asked=new Promise(r=>{const o=new MutationObserver(()=>{if(document.querySelector('.opt')){o.disconnect();r(performance.now())}});o.observe(document.body,{childList:true,subtree:true})});await wait(200);key('e','KeyE');const t=await asked;document.querySelector('.opt').focus();key('e','KeyE');key('1','Digit1');document.querySelector('.opt').click();await wait(0);const early=ans,ms=Math.round(performance.now()-t);await wait(2500);for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);key('1','Digit1');await wait(50);return[early,ms,ans]});const good=v[0]===null&&v[2]===0;if(!good)bad++;console.log(good?'ok  ':'FAIL','a hurried press does not answer, a later one does',JSON.stringify(v))}
// the waltz comes when asked and goes when told; the wish comes straight after the leads and has nothing to press
const tune=async(on,ok)=>{await p.evaluate(v=>__game.ctx.audio.evening(v),on);let t;for(let i=0;i<60;i++){t=await p.evaluate(()=>__audio.tune);if(ok(t))break;await p.waitForTimeout(500)}console.log(ok(t)?'ok  ':(bad++,'FAIL'),'evening',on,t)};await tune(true,t=>t=='evening');await tune(false,t=>t!='evening')
const w=await p.evaluate(async()=>{const R=await import('/src/ui/registry.ts');R.registerWish(()=>({text:'A jackdaw would want something *small*.'}));__game.ctx.ui.close();__ui.journal.open('goals');const G=[...document.querySelector('.goals.scroll').children],f=G.find(x=>!x.classList.contains('lead'));R.registerWish(()=>null);return[f.className,f.innerText,f.querySelectorAll('button,img').length]});console.log(w[0]=='wish'&&!w[2]?'ok  ':(bad++,'FAIL'),'wish',w.join(' / '))
}else{
// every first-time hint goes once the thing is done, or after three showings, and stays gone after Continue
const hints=(secs,down='')=>p.evaluate(([secs,down])=>{const c=__game.ctx,H=__ui.hud,seen=[];c.ui.close();const d=c.input.down,l=Object.getOwnPropertyDescriptor(c.input,'locked');Object.defineProperty(c.input,'locked',{configurable:true,get:()=>false});c.input.down=a=>a===down;let was=false,t=0,most=0,text='';for(let i=0;i<secs*4;i++){H.hints(.25);const on=H.hint.classList.contains('on'),x=H.hint.textContent;if(on&&(!was||x!==text)){seen.push(x);text=x;t=0}if(on)most=Math.max(most,t+=.25);was=on}c.input.down=d;if(l)Object.defineProperty(c.input,'locked',l);else delete c.input.locked;return{seen,most,on:was}},[secs,down])
const fresh=keep=>p.evaluate(keep=>{const H=__ui.hud;if(!keep)localStorage.removeItem('mosswick-hints');H.known=false;H.used=new Set;H.hintOn='';H.hintT=3;H.hint.classList.remove('on')},keep),say=(ok,n,v)=>console.log(ok?'ok  ':(bad++,'FAIL'),n,JSON.stringify(v))
await p.evaluate(()=>__game.ctx.ui.close());await p.waitForTimeout(1500);await fresh();let h=await hints(900);const count=k=>h.seen.filter(x=>x.includes(k)).length;say(count('to run')==3&&count('to jump')==3&&count('journal')==3&&!h.on&&h.most<=10.5,'hints: three showings each, ten seconds, then no more',[h.seen.length,h.most,h.on])
await fresh();await hints(1,'run');h=await hints(900);say(!count('to run')&&count('to jump')==3,'hints: running before being told is enough',h.seen.length)
await fresh();await p.evaluate(()=>{const H=__ui.hud;for(const k of['move','run','jump'])H.markUsed(k)});await p.evaluate(()=>{const c=__game.ctx;__ui.journal.open('goals')});await p.waitForFunction(()=>__ui.hud.used.has('journal'));await p.evaluate(()=>__game.ctx.ui.close());h=await hints(900);say(!count('journal'),'hints: opening the journal any way counts',h.seen)
// a pattern learnt says what it is and where, shows its picture, and is marked at the bench until looked at
const nw=await p.evaluate(async()=>{const c=__game.ctx,T=await import('/src/shop/talk.ts'),{S}=await import('/src/shop/state.ts'),B=await import('/src/shop/jewelry/bench.ts');S.details=S.details.filter(d=>d!='moons'&&d!='crystal');T.reward(c,null,{detail:'moons'});T.reward(c,null,{detail:'crystal'});const n=[...document.querySelectorAll('.toast.learnt')].map(e=>[e.querySelector('b').textContent,/the bench at home or the one by the stall/.test(e.textContent),!!e.querySelector('img')?.src].join());B.openBench(c);[...document.querySelectorAll('.sb .tabs button')].at(-1).click();const marks=()=>[...document.querySelectorAll('.sb-cards .sb-new')].map(e=>e.parentElement.textContent.replace('New',''));const a=marks();[...document.querySelectorAll('.sb-cards button')].find(b=>/Moon phases/.test(b.textContent)).click();const z=marks();c.ui.close();return[n.join(' '),a.join(),z.join()]})
say(nw[0]=='Moon phases,true,true Crystal points,true,true'&&nw[1]=='Crystal points,Moon phases'&&nw[2]=='Crystal points','patterns learnt',nw)
// what the purse says after Continue is what was saved
await p.evaluate(()=>{const c=__game.ctx;c.inventory.petals=1234;c.save.write()});await p.reload();await p.waitForFunction('window.__ready',null,{timeout:120000});await p.evaluate(()=>[...document.querySelectorAll('.title .li')].find(b=>/continue|carry on/i.test(b.textContent)).click());await p.waitForTimeout(800)
await fresh(true);h=await hints(900);say(!h.seen.length,'hints: none after Continue',h.seen)
const purse=await p.evaluate(()=>document.querySelector('.roll').textContent);console.log(purse=='1,234'?'ok  ':(bad++,'FAIL'),'purse after Continue',purse)
}
console.log(er.length?er.join('\n'):'no errors');await b.close();await s.close();process.exit(bad||er.length?1:0)
