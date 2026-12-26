import type { Order } from '../orders.ts'
import { C } from '../state.ts'
import { known, MENU, type MenuId } from './recipes.ts'
/** What people take a fancy to once it is on the slate, in their own words. First drafts in the shop stream's voices; theirs to correct. */
const WISH: Record<string, Partial<Record<MenuId, string[]>>> = {
  tilly: { americano: ['Coffee, but more of it. With water. I have a long morning.'], cappuccino: ['The one with a lid of foam. It keeps the flour out.'], coldbrew: ['The one that sat all night. So did I, once. Give me that.'] },
  osric: { americano: ['Might I have an americano? I like a coffee that one can see the end of coming.'], longblack: ['A long black, if it is no trouble. The hat stays on, I believe.'], cortado: ['A cortado. It sounds like something one would apologise to.'] },
  bettony: { cappuccino: ['A cappuccino, pet. I want a moustache off it.'], icedlatte: ['Something cold and milky. I\'ve been over that pan since six.'], cortado: ['One of them little half and halfs, pet. I\'ve only little time.'] },
  nettle: { americano: ['An americano. That\'s the same beans and more cup. That\'s value.'], icedamericano: ['Coffee with ice. And I know what ice costs. It costs nothing.'], coldbrew: ['The cold one. It made itself, so I\'ll thank you to price it like that.'] },
  fennimore: { cappuccino: ['A cappuccino, my dear, and let it tower.'], icedlatte: ['The iced one, in layers. I shall not drink it at once. I shall be seen with it.'], cortado: ['A cortado. One says it as though one had been there.'] },
  dorrit: { icedamericano: ['Iced, black, quick. If it\'s cold I don\'t have to wait for it.'], cortado: ['Little one, bit of milk. Three swallows and I\'m gone.'], coldbrew: ['Is there any of the overnight one? It\'s already made. I love that about it.'] },
  marlow: { americano: ['Long coffee. Black. It\'s a long river.'], coldbrew: ['Cold brew, if the jar\'s in. Dark as under the pier.'], cappuccino: ['The foamy one. Like the weir in March.'] },
  barnaby: { icedlatte: ['Is there one with, um, weather in it? White at the bottom and then it changes?'], cappuccino: ['The cloudy one, please. I\'d like to look at it first.'], longjing: ['Is there, um, the one in the glass? Where the leaves stand up? I don\'t mind if I don\'t drink it.'] },
  isolde: { longblack: ['A long black. The water first. The order matters.'], cortado: ['A cortado. Exactly half. I shall see it if it is not.'], longjing: ['Longjing. In a glass. They hold themselves better than most of my pupils.'] },
  sable: { longblack: ['A long black. The court likes a clear surface.'], icedamericano: ['Iced. Black. The court is warm.'] },
  wick: { icedlatte: ['Could I have a cold one? With milk? Cold can\'t burn. I looked it up.'], americano: ['The one with more water in. So it\'s, so it\'s less.'] },
}
/** Now and then, instead of the usual, something from the slate. Never in the middle of somebody's story. */
export function wish(id: string, o: Order, can: (m: MenuId) => boolean): Order {
  if (o.news || o.kind === 'milk') return o; const w = WISH[id], l = (Object.keys(w ?? {}) as MenuId[]).filter(m => known(m) && can(m)); if (!l.length || Math.random() > 0.55) return o
  const m = l.sort((a, b) => (C.made[a] ?? 0) - (C.made[b] ?? 0))[Math.floor(Math.random() * Math.min(2, l.length))]; return { ...o, kind: MENU[m].tea ? 'matcha' : 'coffee', menu: m, milk: MENU[m].milk, ask: w[m]!, usual: undefined }
}
