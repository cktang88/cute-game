/** The notice board. Three wants at a time, each open to more than one good answer. They never expire. */
import { today } from './market.ts'
import { keep } from './cost.ts'
import * as THREE from 'three'
import type { Ctx, ItemDef } from '../core/types.ts'
import { heightAt, rng } from '../world/layout.ts'
import { uiIcon } from '../ui/icons.ts'
import { lift, under } from './ansel.ts'
import { registerErrands } from '../ui/registry.ts'
import { decode, GEM_INFO, type Hue, type Piece } from './jewelry/spec.ts'
import { style } from './jewelry/bench.ts'
import { who } from './people/index.ts'
import { h, now, rich, S, warm } from './state.ts'
import { pickGrid, reward, sought } from './talk.ts'
import { base } from './taste.ts'
interface Thing { d: ItemDef; p: Piece | null; hue: Set<Hue>; id: string }
interface Want { key: string; by: string; text: string; ok(t: Thing): boolean; yes: string; no: string; /** petals on top of the value */ pay?: number; gift?: { item?: string; decor?: boolean } }
const hueOf = (hex: string): Hue => { const c = new THREE.Color(hex), o = { h: 0, s: 0, l: 0 }; c.getHSL(o, THREE.SRGBColorSpace); const d = o.h * 360; if (o.s < 0.16 || o.l > 0.9) return o.l > 0.55 ? 'white' : 'brown'; if (d < 14 || d > 345) return o.l > 0.68 ? 'pink' : 'red'; if (d < 42) return o.l < 0.42 || o.s < 0.45 ? 'brown' : 'orange'; if (d < 66) return 'yellow'; if (d < 168) return 'green'; if (d < 245) return 'blue'; if (d < 292) return 'purple'; return 'pink' }
function thing(ctx: Ctx, id: string): Thing { const d = ctx.items.get(id), p = decode(id), hue = new Set<Hue>(p ? p.stones.map(s => GEM_INFO[s].hue) : [hueOf(d.color)]); if (p?.metal === 'gold') hue.add('yellow'); if (p?.metal === 'grass') hue.add('green'); if (p?.metal === 'silver') hue.add('white'); return { d, p, hue, id: base(id) } }
/** Growing things and finds: the kinds of which there are sorts. A russet is an apple, a snow strawberry is a strawberry, a grandfather acorn is an acorn. */
const GROWS = ['fruit', 'nut', 'crop', 'mushroom', 'flower', 'material'], sort = (t: Thing, k: string) => !t.p && t.id !== 'jam' && GROWS.includes(t.d.category) && new RegExp(`(^|[ -])${k}($|[ -])`, 'i').test(`${t.id} ${t.d.name}`)
const berry = (t: Thing) => t.d.category === 'fruit' && /berr|currant/i.test(`${t.id} ${t.d.name}`), nut = (t: Thing) => t.d.category === 'nut' && !/cone/.test(t.id)
const any = (...ids: string[]) => (t: Thing) => ids.includes(t.id) || ids.some(k => sort(t, k)), cat = (...c: string[]) => (t: Thing) => c.includes(t.d.category), hue = (...c: Hue[]) => (t: Thing) => c.some(x => t.hue.has(x)), or = (...f: ((t: Thing) => boolean)[]) => (t: Thing) => f.some(g => g(t))
const night = ['moonbell', 'glowcap', 'moonstone'], hasStone = (...g: string[]) => (t: Thing) => g.includes(t.id) || !!t.p?.stones.some(s => g.includes(s))
export const WANTS: Want[] = [
  { key: 'journey', by: 'dorrit', text: 'Something for a safe journey. It\'s only the usual round, but it\'s been a windy week.', ok: or(t => !!t.p?.cuts?.includes('peace'), hasStone('jade'), any('feather', 'acorn', 'riverstone')), yes: 'I\'ll keep it in the bag with the important letters. So nothing can happen to either.', no: 'It\'s lovely. It doesn\'t feel as if it would get me over the bridge, though.', pay: 40 },
  { key: 'hundred', by: 'wick', text: 'A present for a baby who is one hundred days old. I\'m told that\'s a birthday. I\'m told I\'m invited.', ok: or(t => t.p?.form === 'lock' || t.p?.detail === 'cloud' || t.p?.detail === 'knot' || !!t.p?.cuts?.includes('gourd'), any('daisy', 'strawberry')), yes: 'One hundred days. I\'ve had colds that lasted longer. This is just right.', no: 'It\'s very good. I think the baby would eat it.', pay: 50 },
  { key: 'updo', by: 'isolde', text: 'Something to hold my fur up while I cut the lavender. I have lost the good scissors in it twice.', ok: or(t => t.p?.form === 'hairpin' || t.p?.form === 'circlet' || t.p?.detail === 'bamboo', any('feather', 'driftwood')), yes: 'There. Both hands.', no: 'It fell out in the third row. Pin it harder.', pay: 45 },
  { key: 'sister', by: 'fennimore', text: 'Something green for my sister, who is about to be forty. She says that she does not want anything. She does.', ok: hue('green'), yes: 'She wrote back that it was too much. I am told she wore it to the butcher\'s.', no: 'No, it has to be green. She has had one colour since school.', pay: 30 },
  { key: 'night', by: 'osric', text: 'Something that shows up after dark. It is for the shelf by my chair. I am forever knocking the shelf.', ok: or(any(...night), hasStone('moonstone')), yes: 'I have had the lamp off since supper, to look at it. I have not hit the shelf once.', no: 'Handsome at noon, I am sure. I shall not be awake to see it.', pay: 40 },
  { key: 'heavy', by: 'tilly', text: 'Something heavy for the mill door. It bangs. I have been using my foot.', ok: any('riverstone', 'pumpkin', 'cabbage', 'driftwood', 'quartz', 'amethyst'), yes: 'That holds it. I have got my foot back.', no: 'The door went straight over it.', pay: 20 },
  { key: 'apology', by: 'marlow', text: 'Need a thing that says sorry. Not from me. I\'m asking on behalf of a man with my hat on.', ok: or(cat('flower', 'jewelry', 'baked'), any('strawberry', 'jam')), yes: 'That\'ll do it. That has got sorry all over it. Cheers. From him.', no: 'See, that says "I found this". He needs it to say sorry.', pay: 30 },
  { key: 'pie', by: 'bettony', text: 'Anything that would be happier in a pie. Use your judgement, pet. I won\'t be using mine.', ok: cat('fruit', 'crop', 'nut', 'mushroom'), yes: 'In it goes. Don\'t look at the scales. I never do.', no: 'I could get a crust round it, but it wouldn\'t be a kindness.', pay: 20, gift: { item: 'jam' } },
  { key: 'round', by: 'nettle', text: 'WANTED: something round. For counting. I have run out of round.', ok: or(berry, nut, any('apple', 'plum', 'cherry', 'damson', 'sloe', 'apricot', 'medlar', 'grape', 'tomato', 'cabbage', 'pumpkin', 'moon-melon', 'riverstone', 'pearl'), t => t.p?.form === 'ring' || t.p?.form === 'bracelet'), yes: 'That\'s very round. I\'ve counted it. It came to one.', no: 'It has a corner, look. It won\'t sit with the others.', pay: 18 },
  { key: 'hat', by: 'dorrit', text: 'Something for my hat. It\'s my brother\'s wedding, and it\'s a work hat.', ok: or(cat('flower'), any('feather'), t => t.p?.form === 'brooch' || t.p?.form === 'circlet'), yes: 'My mother asked who\'d done my hat. I said I had.', no: 'It wouldn\'t stay on. I went back for it twice, and then I had to run.', pay: 26 },
  { key: 'yellow', by: 'wick', text: 'Something yellow, please, for the window. It\'s been a grey sort of month indoors.', ok: hue('yellow', 'orange'), yes: 'Oh, that\'s much better. I keep going back in to have another look at it.', no: 'It\'s very nice. It\'s just that it\'s the same colour as the month.', pay: 26 },
  { key: 'judge', by: 'sable', text: 'One item of evidence that beauty is not entirely subjective.', ok: or(t => (t.p?.quality ?? 0) > 0, t => t.d.rarity >= 2), yes: 'Admitted into evidence. The court will be keeping it.', no: 'Anecdotal.', pay: 50 },
  { key: 'pond', by: 'barnaby', text: 'Something that floats. I\'ve been watching a leaf, but it\'s gone round the back.', ok: any('waterlily', 'driftwood', 'apple', 'acorn', 'feather', 'daisy', 'poppy', 'hazelnut'), yes: 'It went round twice. I didn\'t get anything done at all.', no: 'It sank. I went in after it. I\'m all right.', pay: 24 },
  { key: 'dress', by: 'isolde', text: 'Something to go with a grey dress. Not grey.', ok: or(t => !!t.p, hue('pink', 'red', 'purple')), yes: 'Yes. I put it on the left and I stood in the hall for some time.', no: 'No. Hold the two together and look. No.', pay: 40 },
  { key: 'smell', by: 'osric', text: 'A smell for a study. It currently smells of owl.', ok: any('lavender', 'pinecone', 'chanterelle', 'pear', 'apple', 'plum', 'strawberry', 'foxglove', 'driftwood'), yes: 'Remarkable. It now smells of owl and something else. I have opened a book I do not even like.', no: 'I held it to my beak for a quarter of an hour. Nothing. We were both embarrassed.', pay: 24, gift: { decor: true } },
  { key: 'proposal', by: 'dorrit', text: 'For a friend: a ring, or something that would do. He says it should look like he meant it. He\'s twenty-two.', ok: t => t.p?.form === 'ring' || t.p?.form === 'pendant' || t.p?.metal === 'grass', yes: 'She said yes before he had finished falling over.', no: 'He practised with it and it looked like he was returning something.', pay: 60 },
  { key: 'plain', by: 'wick', text: 'Something plain. If it could also be very good. I\'m sorry to ask for both.', ok: or(t => t.p?.detail === 'plain' && t.p.quality > 0, any('riverstone', 'silver', 'daisy', 'hazelnut')), yes: 'Yes. That\'s it exactly. There\'s nothing on it to apologise for.', no: 'It\'s beautiful, it\'s just that it\'s doing quite a lot.', pay: 36 },
  { key: 'soup', by: 'tilly', text: 'Soup. I have the water.', ok: cat('mushroom', 'crop'), yes: 'It is soup now. I had two bowls and a think.', no: 'I put it by the pot. It wasn\'t soup. It was company.', pay: 24 },
  { key: 'red', by: 'marlow', text: 'Something red to tie on a line, so a certain post can be seen by a certain otter in the fog.', ok: hue('red', 'pink'), yes: 'Saw it from the bend. Hit the post anyway, but I *saw* it.', no: 'Tied it on. Vanished. Very peaceful colour, that. Bit too peaceful.', pay: 24 },
  { key: 'rival', by: 'bettony', text: 'Something nice for Sable, from nobody. Don\'t tell her it\'s from nobody. She\'ll want nobody\'s address.', ok: or(t => !!t.p && t.p.metal !== 'grass', any('feather', 'moonbell', 'chanterelle')), yes: 'She\'s asked everyone on the green. She\'s thrilled. She\'s calling it a pattern of behaviour.', no: 'She\'d file that, pet. I want her to have to put it on.', pay: 40 },
  { key: 'dig', by: 'nettle', text: 'Something I can bury and definitely remember where.', ok: cat('nut', 'gem', 'jewelry'), yes: 'Done. It\'s by the. It\'s near the. It\'s safe.', no: 'That would come up in spring and tell people.', pay: 20 },
  { key: 'rhyme', by: 'barnaby', text: 'Something I can find a rhyme for. I had an orange, and that was no good.', ok: any('pear', 'plum', 'poppy', 'daisy', 'gold', 'amber', 'feather', 'acorn', 'bluebell', 'moonbell', 'glowcap', 'carrot'), yes: 'Oh, this is easy. I\'ve got four already. Two of them are the same word.', no: 'I tried it all morning. The nearest I got was "cardigan".', pay: 24 },
  { key: 'train', by: 'fennimore', text: 'Something to leave on a train. It must look as if somebody would come back for it.', ok: or(t => !!t.p, any('feather', 'moonbell', 'foxglove')), yes: 'Perfect. Some stranger will invent a whole person around that.', no: 'One would simply assume it had been thrown.', pay: 40 },
  { key: 'thin', by: 'isolde', text: 'Something light to wear. I have been carrying water all week.', ok: or(cat('flower'), any('feather'), t => t.p?.form === 'earrings' || t.p?.metal === 'grass'), yes: 'I forgot that I had it on. I slept in it.', no: 'Too heavy. I could feel it on the stairs.', pay: 34, gift: { decor: true } },
  { key: 'precedent', by: 'sable', text: 'There is to be a three-legged race, when I have found two people who will stand that close. The prize must be desirable enough to compete for and dull enough not to cheat for.', ok: or(cat('crop', 'nut'), t => t.p?.quality === 0, any('silver', 'pear', 'apple', 'jam')), yes: 'One disqualification. Down from nine.', no: 'Somebody would lose a leg for that. The prize must be *moderate*.', pay: 30 },
  { key: 'blue', by: 'dorrit', text: 'Something blue for a letter that\'s going a long way. It\'s allowed to be small. It has to fit with the bad news.', ok: hue('blue', 'purple'), yes: 'It went off this morning. I put it in first, so it gets there before the words do.', no: 'It\'s a bit cheerful, that. You don\'t want it to look like you didn\'t read it.', pay: 34 },
  { key: 'twin', by: 'wick', text: 'A pair of something, or something to go with a jug. It\'s for the shelf over the stove. It\'s lopsided.', ok: or(t => t.p?.form === 'earrings' || (t.p?.stones.length ?? 0) > 1, any('foxglove', 'acorn', 'hazelnut', 'bluebell')), yes: 'That\'s much better. I\'ve stopped straightening the jug.', no: 'I tried it at both ends. It\'s still lopsided.', pay: 34 },
  { key: 'gate', by: 'marlow', text: 'Whoever keeps mending the bridge: somebody ought to give them something. Leave it with me. I\'ll find them.', ok: () => true, yes: 'I\'ll see that they get it. They\'ll be very. They\'ll probably be quite moved.', no: '', pay: 20 },
  { key: 'sour', by: 'tilly', text: 'Something that is not jam.', ok: t => t.id !== 'jam' && t.id !== 'keepsake_jar', yes: 'I looked at it for some time. It continued not to be jam. Thank you.', no: 'No.', pay: 16 },
  { key: 'ghost', by: 'osric', text: 'An object suitable for a haunting. One is hoping to be asked.', ok: or(any('moonbell', 'glowcap', 'feather', 'flyagaric', 'morel', 'driftwood'), hasStone('moonstone', 'amethyst')), yes: 'It is on the landing. I said good night to it. There was a pause.', no: 'Too wholesome. Nothing has ever died near that.', pay: 36, gift: { decor: true } },
  { key: 'party', by: 'isolde', text: 'I am having six people to supper, and there is nothing for the middle of the table.', ok: or(cat('flower', 'jewelry', 'gem', 'baked'), any('cloudberry', 'strawberry', 'chanterelle')), yes: 'It was right. Marlow moved it to reach the bread, and I moved it back.', no: 'I put it out, and people put their hats on it.', pay: 40 },
  { key: 'warm', by: 'wick', text: 'Something warm coloured, for someone who says they\'re not cold.', ok: hue('red', 'orange', 'yellow', 'pink'), yes: 'They\'ve moved their chair a bit nearer to it. They haven\'t said anything. I haven\'t said anything.', no: 'I\'m sorry. I put my hand near it and it was a cold sort of colour.', pay: 28 },
  { key: 'valued', by: 'fennimore', text: 'Something cheap that looks expensive. I ask for reasons of autobiography.', ok: or(t => t.p?.metal === 'grass' || t.p?.stones[0] === 'quartz', any('flyagaric', 'feather', 'poppy', 'quartz', 'foxglove')), yes: 'We understood one another at once.', no: 'No, that looks exactly like what it is. I found it quite confronting.', pay: 30 },
  { key: 'stew', by: 'bettony', text: 'Something from a long way off. I don\'t mind what. I want to hold a thing that has been somewhere.', ok: any('driftwood', 'waterlily', 'cloudberry', 'lavender', 'glowcap', 'moonbell', 'morel', 'aquamarine', 'sunopal', 'gold', 'feather'), yes: 'Look at it. All that way. And here it\'s on my draining board.', no: 'That\'s from behind the post office, pet. I\'ve seen it there.', pay: 28 },
  { key: 'crown', by: 'nettle', text: 'Something that would make people move aside for me at the market. Not a spade. I\'ve tried a spade.', ok: or(t => t.p?.form === 'circlet' || t.p?.form === 'brooch' || t.p?.metal === 'gold', any('sunflower', 'pumpkin', 'gold')), yes: 'They *parted*. I walked straight through and forgot what I had come for.', no: 'I\'d be moved aside in that.', pay: 46 },
  { key: 'quiet', by: 'barnaby', text: 'Something for beside my bed. I\'ve had the same cup there for two years.', ok: or(cat('mushroom'), any('riverstone', 'feather', 'moonbell', 'lavender', 'daisy'), t => t.p?.detail === 'plain'), yes: 'I\'ve washed the cup.', no: 'It\'s very fine, but I kept waking up to look at it.', pay: 26 },
  { key: 'summer', by: 'isolde', text: 'Something golden for the kitchen windowsill. It faces north. I have two shawls on.', ok: or(any('amber', 'sunopal', 'pear', 'cloudberry', 'sunflower', 'lavender', 'gold'), hasStone('amber', 'sunopal')), yes: 'Good. I have moved my chair.', no: 'No. I looked at it and went for the third shawl.', pay: 40, gift: { decor: true } },
  { key: 'reference', by: 'sable', text: 'A specimen, for the parish records. It must be identifiable. The last one was a potato, and there was a debate.', ok: cat('mushroom', 'flower', 'nut', 'material'), yes: 'Catalogued. It is number four hundred and six.', no: 'This would go under Miscellaneous, and I am not ready to have a Miscellaneous.', pay: 26 },
  { key: 'brave', by: 'dorrit', text: 'Something to wear for being told bad news in. Asking for the whole round, really.', ok: t => !!t.p, yes: 'I wore it up to the farm. I had to read it out, she hadn\'t got her glasses. She held on to it the whole time I was reading.', no: 'You couldn\'t hold on to that while somebody was reading to you.', pay: 60 },
  { key: 'luck', by: 'marlow', text: 'Bit of luck wanted. Any size.', ok: or(any('acorn', 'feather', 'riverstone', 'chestnut', 'silver', 'daisy'), t => t.p?.detail === 'leaf'), yes: 'Caught nothing all day, didn\'t fall in once. That\'s about the size of it.', no: 'Fell in. Not blaming it. Just telling you the order things happened.', pay: 24 },
  { key: 'purple', by: 'tilly', text: 'Purple. I don\'t have a reason. I turned round and wanted it.', ok: hue('purple'), yes: 'Mm. Yes. That was what it was.', no: 'No. It was definitely purple. I asked myself again.', pay: 28 },
]
/** Said under a refusal, so that nobody is sent away without a direction. Each is true to its `ok`. */
const WOULD: Record<string, string> = {
  journey: 'Jade, a feather, an acorn or a river stone.',
  hundred: 'A longevity lock, anything with a cloud or a knot worked on it, a daisy or a strawberry.',
  updo: 'A hairpin or a circlet, a feather or a piece of driftwood.',
  sister: 'Anything green, or with a green stone.',
  night: 'A moonstone, a moonbell or a glowcap.',
  heavy: 'A river stone, a pumpkin, a cabbage or a lump of driftwood.',
  apology: 'Flowers, jewelry, a strawberry, a pot of jam or something baked.',
  pie: 'Fruit, nuts, mushrooms or something out of the garden.',
  round: 'An apple, a plum, any nut or berry, a ring or a bracelet.',
  hat: 'A flower, a feather, a brooch or a circlet.',
  yellow: 'Anything yellow or orange, gold as well.',
  judge: 'A rare find, or a piece of jewelry cut well at the bench.',
  pond: 'A waterlily, driftwood, an apple, an acorn or a feather.',
  dress: 'Any jewelry, or a flower in pink, red or purple.',
  smell: 'Lavender, a pinecone, a pear, a plum or a strawberry.',
  proposal: 'A ring or a necklace, or anything plaited out of grass.',
  plain: 'A river stone, a daisy, a hazelnut, or a well-cut piece with no work on it.',
  soup: 'Mushrooms, or anything out of the garden.',
  red: 'Anything red or pink.',
  rival: 'Jewelry in silver or gold, a feather or a moonbell.',
  dig: 'A nut, a stone or a piece of jewelry.',
  rhyme: 'A pear, a plum, a daisy, a feather or an acorn.',
  train: 'Any jewelry, a feather, a moonbell or a foxglove.',
  thin: 'A flower, a feather, earrings, or anything plaited out of grass.',
  precedent: 'Something out of the garden, a nut, a pear, an apple or a pot of jam.',
  blue: 'Anything blue or purple.',
  twin: 'Earrings, a piece with two stones or more, an acorn or a foxglove.',
  gate: 'Anything at all.',
  sour: 'Anything that is not jam.',
  ghost: 'A moonstone, an amethyst, a moonbell, a feather or driftwood.',
  party: 'Flowers, jewelry, a stone, a strawberry, a cloudberry or something baked.',
  warm: 'Anything red, orange, yellow or pink.',
  valued: 'Rose quartz, a feather, a foxglove, or anything plaited out of grass.',
  stew: 'Driftwood, a waterlily, lavender, a feather or a cloudberry.',
  crown: 'A circlet, a brooch, anything gold, a sunflower or a pumpkin.',
  quiet: 'A mushroom, a river stone, a feather, lavender or a daisy.',
  summer: 'Amber, a sun opal, a pear, lavender or a sunflower.',
  reference: 'A mushroom, a flower, a nut, driftwood or a river stone.',
  brave: 'Any piece of jewelry.',
  luck: 'An acorn, a feather, a river stone, a chestnut or a daisy.',
  purple: 'Anything purple.',
}
const CSS = `.shop-notes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 6px 4px } .shop-note { position: relative; background: #f6eeda; border-radius: 3px; padding: 42px 22px 22px; display: flex; flex-direction: column; gap: 14px; min-height: 380px; box-shadow: 0 8px 18px -10px #0a1c1b90 } .shop-note:nth-child(1) { rotate: -1.1deg } .shop-note:nth-child(2) { rotate: .7deg; background: #f6d9d6 } .shop-note:nth-child(3) { rotate: -.4deg; background: #dbe8ea }
.shop-note::before { content: ''; position: absolute; left: 50%; top: 9px; width: 13px; height: 13px; border-radius: 50%; background: var(--accent); box-shadow: 0 3px 3px -1px #0005 } 
.shop-note p { font: 500 23px/1.34 var(--font); text-wrap: pretty } .shop-note .by { margin-top: auto; font-style: italic; color: var(--ink-soft) } 
.shop-note.old { grid-column: 1 / -1; justify-self: center; rotate: -1.6deg; background: #d9c391; min-height: 0; margin-top: -4px; padding: 16px 26px; flex-direction: row; align-items: center; gap: 24px } .shop-note.old::before { display: none } .shop-note.old .by { margin: 0 } .shop-note.old p { font-size: 20px }
@media (max-width: 760px) { .shop-note.old { flex-direction: column; align-items: start; gap: 10px } .shop-notes { grid-template-columns: 1fr } .shop-note { min-height: 0 } }`
let styled = false; const R = rng(41)
export function refill(ctx: Ctx) {
  while (S.wants.length < 3 - (today(ctx).notes ?? 0)) { /* what you have answered today leaves a gap until tomorrow: a board can be done with */ const busy = S.wants.map(w => WANTS.find(x => x.key === w.key)?.by), pool = WANTS.filter(w => !S.done.includes(w.key) && !S.wants.some(x => x.key === w.key) && !busy.includes(w.by)); if (!pool.length) { if (!S.done.length) return; S.done.splice(0, Math.ceil(S.done.length / 2)); continue } S.wants.push({ key: pool[Math.floor(R() * Math.min(pool.length, S.done.length < 3 ? 12 : pool.length))].key, day: now(ctx) }) }
}
export function openBoard(ctx: Ctx) {
  if (!styled) { style(CSS); styled = true } refill(ctx); const root = h('div')
  const list = () => { const g = h('div', 'shop-notes'); for (const s of S.wants) { const w = WANTS.find(x => x.key === s.key); if (!w) continue; s.read = true; const n = h('article', 'shop-note'), b = h('button', 'btn small', 'Offer something'); b.onclick = () => offer(w); n.append(rich(w.text), h('div', 'by', who(w.by).name), b); g.append(n) } if (under()) { const n = h('article', 'shop-note old'), b = h('button', 'btn small', 'Look underneath'); b.onclick = () => { ctx.ui.close('board'); setTimeout(() => lift(ctx), 60) }; n.append(rich('*...house, by the lake. Orders will...*'), h('div', 'by', 'The rest is under the others'), b); g.append(n) } if (!g.childElementCount) g.append(h('p', 'soft', 'All of them answered. Somebody will want something by tomorrow.')); root.replaceChildren(g) }
  const offer = (w: Want, said = '') => {
    const ids = ctx.inventory.all().map(i => i.id).filter(id => !['furniture', 'decor', 'keepsake'].includes(ctx.items.get(id).category)), back = h('button', 'btn small quiet', 'Back to the board'); back.onclick = list
    const top = h('div', 'card marigold'); top.append(rich(said || w.text), h('div', 'soft', who(w.by).name), ...(said ? [h('p', '', `Would do: ${WOULD[w.key][0].toLowerCase()}${WOULD[w.key].slice(1)}`)] : [])); const c = h('div', 'col', '', [top, ids.length ? pickGrid(ctx, ids, id => give(w, id)) : h('p', 'soft', 'Your bag is empty. It suits you, but it does not help.'), h('div', 'pin', '', [back])]); c.style.gap = '14px'; root.replaceChildren(c)
  }
  const give = (w: Want, id: string) => {
    const t = thing(ctx, id); if (!w.ok(t)) { ctx.audio.play('rustle'); offer(w, w.no); return } if (!S.wants.some(x => x.key === w.key) || !ctx.inventory.remove(id)) return
    const pay = (t.p ? Math.min(140, t.d.value) : Math.round(t.d.value * 1.25)) + (w.pay ?? 20); S.wants = S.wants.filter(x => x.key !== w.key); S.done.push(w.key); today(ctx).notes = (today(ctx).notes ?? 0) + 1; ctx.inventory.petals += pay; ctx.audio.play('sell'); warm(w.by, 4); let extra = ''
    if (w.gift?.item) { reward(ctx, null, { item: w.gift.item }); extra = ctx.items.get(w.gift.item).name } else if (w.gift?.decor) { const l = [...ctx.items.list('decor'), ...ctx.items.list('furniture')].filter(d => d.value < 160); if (l.length) { const d = l[Math.floor(R() * l.length)]; ctx.inventory.add(d.id); extra = d.name } }
    if (S.done.length === 4 && !S.details.includes('wave')) reward(ctx, null, { detail: 'wave' })
    const card = h('div', 'card moss'), p = h('span', 'price'); p.innerHTML = uiIcon('petal'); p.append(String(pay)); card.append(rich(w.yes), h('div', 'by soft', who(w.by).name)); const r = h('div', 'row', extra ? `And ${/^\w+['’]s /.test(extra) ? extra[0] + extra.slice(1).toLowerCase() : extra.toLowerCase()}, wrapped in a page of the almanac.` : 'Left for you behind the board, in a twist of paper.'); r.prepend(p)
    const b = h('button', 'btn main', 'Good'); b.onclick = () => { refill(ctx); pins(ctx); list() }; const c = h('div', 'col', '', [card, r, b]); c.style.gap = '16px'; b.style.alignSelf = 'start'; root.replaceChildren(c)
  }
  list(); ctx.ui.open({ id: 'board', title: 'The notice board', element: root, width: 'wide', onClose: () => { refill(ctx) } })
}
/** The board explore built stands here; ours are the three fresh notes. */
export const BOARD = { x: 98.2, z: 109.4, yaw: -2.3 }
let pinned: THREE.Group | null = null
/** The ground under it: from any higher up one finds its own little roof. */
const foot = (ctx: Ctx) => ctx.spaces.world.groundAt(BOARD.x, BOARD.z, heightAt(BOARD.x, BOARD.z) + 0.6)
/** The old slip behind the fresh notices; gone once you have it. */
export let slip: THREE.Object3D | null = null
export function pins(ctx: Ctx) {
  if (pinned) return; pinned = new THREE.Group(); const y = foot(ctx); pinned.position.set(BOARD.x, y, BOARD.z); pinned.rotation.y = BOARD.yaw
  ;['#fbf3df', '#f6cfcb', '#d3e6ea'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.36, 4, 4), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide })), p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.pow(Math.max(0, 0.18 - p.getY(k)) / 0.36, 2) * 0.045); m.geometry.computeVertexNormals(); m.position.set(-0.48 + i * 0.47, 1.3 - (i % 2) * 0.05, 0.075); m.rotation.z = (i - 1) * 0.07; const pin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: '#c0265a', roughness: 0.3 })); pin.position.set(0, 0.15, 0.012); m.add(pin); m.userData.noReflect = true; pinned!.add(m) })
  slip = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.3), new THREE.MeshStandardMaterial({ color: '#d9c391', roughness: 1, side: THREE.DoubleSide })); slip.position.set(0.15, 1.12, 0.062); slip.rotation.z = -0.32; slip.userData.noReflect = true; pinned.add(slip)
  ctx.spaces.world.scene.add(pinned); keep('notices', pinned)
}
/** What the field notes list: every want you have read, and what to do with the box until the stall has made a sale. */
const asked = (ctx: Ctx) => [
  ...(S.opening === 1 ? [{ who: 'The workbox', text: 'Make something with the rose quartz. The bench is in the box, by your front door.' }] : S.opening === 2 ? [{ who: 'The stall', text: 'Put something out to sell. It is on the green, across the bridge.' }] : []),
  ...S.wants.filter(s => s.read).flatMap(s => { const w = WANTS.find(x => x.key === s.key); return w ? [{ who: who(w.by).name, text: w.text, ok: (id: string) => !['furniture', 'decor', 'keepsake'].includes(ctx.items.get(id).category) && w.ok(thing(ctx, id)) }] : [] })]
export function setupBoard(ctx: Ctx) { sought.by = (c, by, id) => S.wants.some(q => { const w = WANTS.find(w => w.key === q.key); return !!w && w.by === by && w.ok(thing(c, id)) }); registerErrands(() => asked(ctx)); pins(ctx); ctx.interactables.add({ space: 'world', position: new THREE.Vector3(BOARD.x, foot(ctx), BOARD.z), radius: 2.5, priority: 0.6, prompt: () => 'Read the notice board', interact: () => openBoard(ctx) }) }
/** For the test: how many natural things and how many jewels answer each want. */
/** For the test: things a hint names that would be refused after all. */
/** What a notice promises in words that mean many things, and which things those are. */
const MEANS: [RegExp, (t: Thing) => boolean][] = [[/\bberry\b(?<!cloudberry|strawberry)/i, berry], [/\bnuts?\b/i, nut], [/\bfruit\b/i, t => t.d.category === 'fruit' && t.id !== 'jam'], [/\bmushrooms?\b/i, cat('mushroom')], [/out of the garden/i, cat('crop')], [/\ba flower\b(?! in)|\bflowers\b/i, cat('flower')], [/\ba stone\b/i, cat('gem')], ...(['green', 'yellow', 'orange', 'red', 'pink', 'blue', 'purple'] as Hue[]).map(c => [new RegExp(`\\b${c}\\b(?= or| as well|,|\\.)`), (t: Thing) => t.hue.has(c) && t.d.category === 'flower'] as [RegExp, (t: Thing) => boolean]), ...['apple', 'plum', 'pear', 'strawberry', 'cloudberry', 'acorn', 'hazelnut', 'chestnut', 'daisy', 'foxglove', 'moonbell', 'glowcap', 'lavender', 'sunflower', 'waterlily', 'feather', 'driftwood', 'pumpkin', 'cabbage'].map(k => [new RegExp(`\\b${k}\\b`, 'i'), (t: Thing) => t.id === k || sort(t, k)] as [RegExp, (t: Thing) => boolean])]
export const strays = (ctx: Ctx) => [...WANTS.flatMap(w => ctx.items.list().filter(d => GROWS.includes(d.category) || d.category === 'gem').filter(d => { const t = thing(ctx, d.id); return !w.ok(t) && MEANS.some(([say, is]) => say.test(WOULD[w.key]) && is(t)) }).map(d => `${w.key}: ${d.name}`)), ...WANTS.flatMap(w => ['gem', 'flower', 'fruit', 'crop', 'nut', 'mushroom', 'material'].flatMap(k => ctx.items.list(k as 'gem')).filter(d => new RegExp(`\\b${d.name}\\b`, 'i').test(WOULD[w.key]) && !w.ok(thing(ctx, d.id))).map(d => `${w.key}: ${d.name}`))]
export const answers = (ctx: Ctx, ids: string[]) => WANTS.map(w => { const l = ids.map(id => thing(ctx, id)).filter(t => w.ok(t)); return [w.key, l.filter(t => !t.p).length, l.filter(t => t.p).length] as const })
