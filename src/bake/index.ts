/** Fruit into bread, tarts and the rest. */
import * as THREE from 'three'
import { dev } from '../core/dev.ts'
import { leads } from '../core/leads.ts'
import { moreFruit, type Shape } from '../cafe/tart/fruit.ts'
import type { Ctx, System } from '../core/types.ts'
import { fed } from '../gather/fx.ts'
import { registerItemAction } from '../ui/registry.ts'
import { boardTest, pieTest, plaitTest, bunTest, flatTest, jamTest } from './board/hands.ts'
import { morningTest } from './board/morning.ts'
import { sweetTest } from './board/sweet.ts'
import { galetteTest } from './board/galette.ts'
import { honeyTest } from './board/honey.ts'
import { smallTest } from './board/small.ts'
import { cakeTest } from './board/cake.ts'
import { fruitDefs, NEW_FRUIT } from './fruit.ts'
import { decodeBake, encode, makeDef } from './goods.ts'
import { kitchenTick, openKitchen, setupKitchen } from './kitchen.ts'
import { setupOrders, wish } from './orders.ts'
import { leadTick, setupLead } from './lead.ts'
import { FILLINGS } from './fillings.ts'
import { buildGood } from './models.ts'
import { RECIPES } from './recipes.ts'
import { setupShore, shoreTest, shoreTick } from './shore/index.ts'
import { B, initBake, knows, learn, now } from './state.ts'
const CRUMBS = ['Still warm. You burn your tongue and regret nothing.', 'You meant to share it. You shared it with yourself.', 'Crumbs in the fur until Thursday.', 'Good. Better than good. You look round for somebody to tell.']
export const bakeTest = { B, shore: shoreTest, encode, wish, openKitchen, get board() { return boardTest }, get pie() { return pieTest }, get plait() { return plaitTest }, get buns() { return bunTest }, get flat() { return flatTest }, get jam() { return jamTest }, /** the page, open at the one whose title begins so */ at(c: Ctx, t: string) { const r = RECIPES.find(q => (q.id === 'tart' ? 'fruit tart' : q.id === 'walnutbread' ? 'nut bread' : q.name).startsWith(t.toLowerCase())); openKitchen(c, r && knows(r.id) ? r.id : undefined) }, get morning() { return morningTest }, get sweet() { return sweetTest }, get galette() { return galetteTest }, get honey() { return honeyTest }, get small() { return smallTest }, get cake() { return cakeTest }, }
/** Those that would otherwise all be the same half */ const SHAPE: Record<string, Shape> = { apricot: 'cleft', peach: 'cleft', plum: 'wedge', fig: 'tear' }
for (const [k, q] of Object.entries(FILLINGS)) moreFruit(k, { name: q.word, cut: q.cut, stone: k === 'cherry', seeds: k === 'fig', shape: SHAPE[k], skin: q.skin, flesh: q.cut === 'slice' ? '#' + new THREE.Color(q.flesh).lerp(new THREE.Color(q.jam), k === 'quince' ? 0.16 : 0.5).getHexString() : q.flesh })
export const bakeSystems: System[] = [{
  name: 'bake',
  setup(c) {
    c.items.register(fruitDefs())
    c.items.family('bk_', id => { const d = makeDef(id, k => c.items.get(k)); return d && { ...d, build: () => buildGood(id, decodeBake(id)!) } }); initBake(c); setupKitchen(c); setupLead(c); setupOrders(c); setupShore(c); (window as unknown as { __bake?: unknown }).__bake = bakeTest
    registerItemAction({ id: 'eat-baked', label: 'Eat', icon: 'eat', when: d => d.category === 'baked', run(id) {
      if (!c.inventory.remove(id)) return; c.ui.close('bag'); void c.player.act('eat').then(() => { fed.until = Math.max(fed.until, now(c)) + 7; c.audio.play('pluck', { pitch: 0.8 }); c.ui.toast(CRUMBS[Math.floor(Math.random() * CRUMBS.length)], { icon: c.items.icon(id) }); c.ui.toast('Well fed for a good while: now and then you gather one more than you reached for', { kind: 'good' }) }) } })
    dev({ group: 'House', label: 'Baking', find: 'bread loaf tart flour fruit dough oven recipe', state: () => `${B.doughs.length} under a cloth`, actions: {
      'Flour and fruit': c => { c.inventory.add('flour', 12); for (const f of ['plum', 'apple', 'pear', 'strawberry', 'blackberry', 'hazelnut']) c.inventory.add(f, 6) },
      'All fruit': c => { for (const f of ['apple', 'plum', 'pear', 'strawberry', 'blackberry', 'blueberry', 'cloudberry', 'hazelnut', 'chestnut', ...NEW_FRUIT]) c.inventory.add(f, 6) },
      'Bettony writes': () => { B.wrote = 0; B.gift = false; B.sold = 0; B.made = {}; B.doughs = []; leads.refresh() },
      'Giant strawberry': c => c.inventory.add('giant-strawberry'),
      Bake: c => openKitchen(c), 'All recipes': () => { for (const r of RECIPES) learn(r.id) }, 'Dough is ready': () => { for (const d of B.doughs) d.at -= 24 }, 'A loaf and a tart': c => { c.inventory.add(encode('country', [], 'g')); c.inventory.add(encode('tart', ['plum'], 'g')) } } })
  },
  update(c, dt) { kitchenTick(c); leadTick(c); shoreTick(c, dt) },
}]
