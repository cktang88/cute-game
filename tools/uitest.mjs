/* Plays the interface with real key presses in the live loop: title, panels, pause, talking, audio. node tools/uitest.mjs */
import {createServer} from 'vite'
import {createRequire} from 'node:module'
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright')
const s=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await s.listen();const u=`http://127.0.0.1:${s.httpServer.address().port}/`
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=user-gesture-required']});const p=await b.newPage({viewport:{width:480,height:300}});const er=[];let bad=0,window_cuts=0;p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()=='error'&&er.push(m.text()))
await p.goto(u+'?q=low');await p.waitForFunction('window.__ready',null,{timeout:120000})
const st=()=>p.evaluate(()=>({title:__ui.title.on,panel:__game.ctx.ui.openPanel,lock:__game.ctx.input.locked,talk:__ui.talk.active,h:+__game.ctx.clock.hour.toFixed(1),paused:__game.ctx.clock.paused,focus:document.activeElement?.textContent?.slice(0,20)}))
const step=async(n,f,ok)=>{await f();let v;for(let i=0;i<40;i++){await p.waitForTimeout(100);v=await st();if(ok(v))return console.log('ok  ',n)}bad++;console.log('FAIL',n,JSON.stringify(v))}
await step('title up',()=>{},v=>v.title&&v.lock)
await step('settings from title',async()=>{await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')},v=>v.panel=='settings')
await step('esc back to title',()=>p.keyboard.press('Escape'),v=>!v.panel&&v.title)
await step('begin',()=>p.evaluate(()=>document.querySelector('.title .li').click()),v=>!v.title&&!v.lock&&v.h<12)
await step('I opens bag',()=>p.keyboard.press('i'),v=>v.panel=='bag'&&v.lock);await step('I closes',()=>p.keyboard.press('i'),v=>!v.panel&&!v.lock)
await step('J opens',()=>p.keyboard.press('j'),v=>v.panel=='journal');await step('swap to bag',()=>p.keyboard.press('i'),v=>v.panel=='bag');await step('esc closes, no pause',()=>p.keyboard.press('Escape'),v=>!v.panel&&!v.lock)
await step('esc pauses',()=>p.keyboard.press('Escape'),v=>v.panel=='pause'&&v.paused);await step('pause>settings',()=>p.evaluate(()=>document.querySelectorAll('.pause .li')[1].click()),v=>v.panel=='settings');await step('closed, running',()=>p.keyboard.press('Escape'),v=>!v.panel&&!v.paused&&!v.lock)
await p.evaluate(()=>{window.__r=-1;__game.ctx.ui.dialogue([{who:'Tilly',text:'One. Two, three?'},{who:'Tilly',text:'Four.'}],['a','b']).then(i=>window.__r=i)});await step('talking',()=>{},v=>v.talk&&v.lock)
await p.keyboard.press('Escape');await step('skip to choices',()=>{},v=>v.focus=='1a');await p.keyboard.press('ArrowDown');await step('choose b with E',()=>p.keyboard.press('e'),v=>!v.talk&&!v.lock);console.log('choice',await p.evaluate('__r'))
await p.evaluate(()=>{const c=__game.ctx;c.audio.play('pick');c.audio.play('discover',{at:c.player.position});c.inventory.add('apple',2);c.inventory.petals+=90;c.ui.banner('Veil Falls')});await p.waitForTimeout(3000)
console.log('wallet',await p.evaluate(()=>document.querySelector('.roll').textContent),'audio',await p.evaluate(()=>__audio.engine?.ac.state));// the wheel at the bench answers to Space; Enter still presses the button beside it
await p.evaluate(async()=>{const c=__game.ctx;c.ui.close();c.inventory.add('quartz',1);c.inventory.add('silver',1);(await import('/src/shop/jewelry/bench.ts')).openBench(c)});await p.waitForTimeout(500)
const cuts=()=>p.evaluate(()=>document.querySelectorAll('.sb-pips i.a,.sb-pips i.b,.sb-pips i.c').length);await p.evaluate(()=>[...document.querySelectorAll('.sb-foot .btn')].at(-1).click())
await step('Space cuts the stone',async()=>{for(let i=0;i<60&&await cuts()<3;i++){await p.keyboard.press('Space');await p.waitForTimeout(170)}window_cuts=await cuts()},()=>window_cuts>=3);await p.keyboard.press('Escape')
// asked for on the board, listed in the field notes
await p.evaluate(async()=>{const c=__game.ctx;(await import('/src/shop/wants.ts')).openBoard(c);__ui.journal.open('goals')});const asks=await p.evaluate(()=>[...document.querySelectorAll('.goal.ask')].map(e=>e.innerText.replace(/\n+/g,' / ')));console.log(asks.join('\n'));if(asks.length<3){bad++;console.log('FAIL wants listed')};await p.keyboard.press('Escape')
// the waltz comes when asked and goes when told; the wish is first and has nothing to press
const tune=async(on,ok)=>{await p.evaluate(v=>__game.ctx.audio.evening(v),on);let t;for(let i=0;i<60;i++){t=await p.evaluate(()=>__audio.tune);if(ok(t))break;await p.waitForTimeout(500)}console.log(ok(t)?'ok  ':(bad++,'FAIL'),'evening',on,t)};await tune(true,t=>t=='evening');await tune(false,t=>t!='evening')
const w=await p.evaluate(async()=>{const R=await import('/src/ui/registry.ts');R.registerWish(()=>({text:'A jackdaw would want something *small*.'}));__game.ctx.ui.close();__ui.journal.open('goals');const f=document.querySelector('.goals.scroll').firstElementChild;R.registerWish(()=>null);return[f.className,f.innerText,f.querySelectorAll('button,img').length]});console.log(w[0]=='wish'&&!w[2]?'ok  ':(bad++,'FAIL'),'wish',w.join(' / '))
// what the purse says after Continue is what was saved
await p.evaluate(()=>{const c=__game.ctx;c.inventory.petals=1234;c.save.write()});await p.reload();await p.waitForFunction('window.__ready',null,{timeout:120000});await p.evaluate(()=>[...document.querySelectorAll('.title .li')].find(b=>/continue|carry on/i.test(b.textContent)).click());await p.waitForTimeout(800)
const purse=await p.evaluate(()=>document.querySelector('.roll').textContent);console.log(purse=='1,234'?'ok  ':(bad++,'FAIL'),'purse after Continue',purse)
console.log(er.length?er.join('\n'):'no errors');await b.close();await s.close();process.exit(bad||er.length?1:0)
