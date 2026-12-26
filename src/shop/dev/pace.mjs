/* One thing at a time (src/core/pace.ts), counted in seconds of play: node src/shop/dev/pace.mjs */
import { pace, GAP, AFTER, BUSY } from '../../core/pace.ts'
let bad = 0; const ok = (what, v) => { if (!v) { bad++; console.log('FAIL ' + what) } }, go = s => { for (let i = 0; i < s; i++) pace.tick(1) }
pace.on = true; pace.reset()
ok('a new sitting has room', pace.may('thread')); ok('one offer at a time', !pace.may('post')); go(2); ok('it keeps the turn', pace.may('thread')); ok('and nobody else has it', !pace.may('post')); go(4); ok('not asked for: given back', pace.may('post'))
pace.began(); ok('something has begun', !pace.may('post') && !pace.may('thread')); go(GAP - 5); ok('eight minutes are not over', !pace.may('post')); go(6); ok('now they are', pace.may('post'))
pace.reset(); pace.ended(); go(AFTER - 5); ok('three minutes after an ending', !pace.may('post')); go(6); ok('then again', pace.may('post'))
pace.reset(); pace.moved(); go(BUSY - 5); ok('while something is under way', !pace.may('post')); ok('but a talk may', pace.may('talk', true)); go(6); ok('and then', pace.may('post'))
pace.reset(); let busy = true; pace.busy = () => busy; ok('a rod in hand', !pace.may('post')); busy = false; ok('put down', pace.may('post')); busy = true; go(1); ok('what is on offer stays while one is busy', pace.may('post')); pace.began(); ok('until something else begins', !pace.may('post')); pace.busy = null
pace.reset(); pace.may('post'); ok('room, but not mine', !pace.room('thread')); go(4); ok('room again', pace.room('thread') && pace.may('post')); pace.began(); ok('no room', !pace.room('thread'))
pace.began(); pace.slept(); ok('after a night the post is last', !pace.may('post') && pace.may('thread')); go(13); ok('and then it comes', pace.may('post'))
// an hour of play by somebody who takes up everything at once
pace.reset(); let n = 0; for (let s = 0; s < 3600; s++) { pace.tick(1); if (pace.may('post')) { n++; pace.began() } } ok('an hour brings seven or eight: ' + n, n >= 7 && n <= 8)
console.log(bad ? bad + ' wrong' : 'pace is right'); process.exit(bad ? 1 : 0)
