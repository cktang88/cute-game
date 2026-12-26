import type { Jet } from '../glass/flow.ts'
import type { GlassKind, Tool } from '../glass/scene.ts'
import { C } from '../state.ts'
export type MenuId = 'americano' | 'longblack' | 'icedlatte' | 'icedamericano' | 'coldbrew' | 'cortado' | 'cappuccino' | 'longjing'
export type Dye = Jet['dye']
/** One thing that goes in. */
export interface Add { what: 'ice' | 'pour' | 'stir' | /** pinches of tea, how many */ 'leaf' | /** nothing to do, that many seconds */ 'wait'; tool?: Tool; dye?: Dye; /** how full the glass is when it is enough, 0..1; for ice, how many */ to: number; /** before, and while it runs */ say: [string, string]; /** a stir may be left out */ or?: string; /** how pale and thick what floats afterwards is */ crema?: number; foam?: number; /** hot on ice */ cracks?: boolean; /** how fast it runs, 1 is a jug */ rate?: number }
export interface Recipe { id: MenuId; /** on the slate, and in a sentence */ name: string; one: string; /** one line about it, for the slate */ about: string; glass: GlassKind | null; milk: boolean; cold: boolean; shot: boolean; /** the milk is steamed first */ steam: boolean; /** out of the tea tin, not the coffee */ tea?: boolean; /** how fast it becomes one colour by itself */ even: number; /** how dark the coffee looks in it */ strong?: number; /** the colour of its foam */ top?: [number, number, number]; /** petals over a plain coffee */ more: number; adds: Add[]; /** cups to have made for people before it is on the slate */ after: number; done: [string, string][] }
const WATER: Dye = [0, 0, 0, 0], SHOT: Dye = [1, 0, 0, 0], MILK: Dye = [0, 1, 0, 0], BREW: Dye = [0.62, 0, 0, 0]
const ice = (n: number, say: string): Add => ({ what: 'ice', to: n, say: [say, 'Tap for one, or hold.'] })
export const MENU: Record<MenuId, Recipe> = {
  americano: { id: 'americano', name: 'Americano', one: 'an americano', about: 'One coffee, let down with hot water until it lasts the morning.', glass: 'mug', milk: false, cold: false, shot: true, steam: false, even: 2.2, strong: 2.4, more: 1, after: 0, adds: [
    { what: 'pour', tool: 'shot', dye: SHOT, to: 0.24, crema: 0.9, say: ['The coffee first. Hold to tip it in.', 'All of it.'] }, { what: 'pour', tool: 'water', dye: WATER, to: 0.86, crema: 0.34, say: ['Now hot water on top. Hold to pour.', 'The crema breaks up and drifts to the wall. That is how it should be.'] }],
    done: [['An americano', 'Clear, brown, and in no hurry. There is a lot of it to look into.']] },
  longblack: { id: 'longblack', name: 'Long black', one: 'a long black', about: 'The same two things the other way round, so the crema stays on.', glass: 'mug', milk: false, cold: false, shot: true, steam: false, even: 1.6, strong: 2.2, more: 2, after: 4, adds: [
    { what: 'pour', tool: 'water', dye: WATER, to: 0.6, say: ['Hot water first. Hold to pour.', 'A little over half.'] }, { what: 'pour', tool: 'shot', dye: SHOT, to: 0.84, crema: 0.95, rate: 0.6, say: ['Hold to pour the coffee, low down, or it goes straight through.', 'It lies down on the water like a cat.'] }],
    done: [['A long black', 'An americano with its hat still on.']] },
  icedlatte: { id: 'icedlatte', name: 'Iced latte', one: 'an iced latte', about: 'Ice, cold milk, and hot coffee that has not made up its mind yet.', glass: 'tall', milk: true, cold: true, shot: true, steam: false, even: 0, more: 7, after: 2, adds: [
    ice(7, 'Ice first. Tap to drop one in.'), { what: 'pour', tool: 'milk', dye: MILK, to: 0.56, say: ['Cold milk, over the ice. Hold to pour.', 'A little over half.'] }, { what: 'pour', tool: 'shot', dye: SHOT, to: 0.82, cracks: true, rate: 0.6, say: ['Hold to pour the coffee, low down. From high up it dives.', 'It would rather stay on top.'] }, { what: 'stir', to: 1, say: ['Hold and stir, or leave it in layers.', 'Round, and up from the bottom.'], or: 'Leave the layers' }],
    done: [['An iced latte, in layers', 'White, then smoke, then dark. It seems a pity to disturb it. They will.'], ['An iced latte, stirred', 'One colour all the way down, like a good raincoat.']] },
  icedamericano: { id: 'icedamericano', name: 'Iced americano', one: 'an iced americano', about: 'Ice, water, coffee. It has nothing to hide behind.', glass: 'tall', milk: false, cold: true, shot: true, steam: false, even: 1.5, strong: 1.9, more: 3, after: 6, adds: [
    ice(7, 'Ice first. Tap to drop one in.'), { what: 'pour', tool: 'water', dye: WATER, to: 0.58, say: ['Cold water. Hold to pour.', 'A little over half.'] }, { what: 'pour', tool: 'shot', dye: SHOT, to: 0.82, cracks: true, crema: 0.25, rate: 0.6, say: ['Hold to pour the coffee over the ice.', 'It goes down in smoke.'] }],
    done: [['An iced americano', 'It lights up from behind. So will whoever drinks it.']] },
  coldbrew: { id: 'coldbrew', name: 'Cold brew', one: 'a cold brew', about: 'Coffee and cold water, left alone together all night.', glass: 'tall', milk: false, cold: true, shot: false, steam: false, even: 0.3, strong: 1.7, more: 6, after: 3, adds: [
    ice(7, 'Ice first. Tap to drop one in.'), { what: 'pour', tool: 'shot', dye: BREW, to: 0.83, say: ['Hold to pour, from the jar. It has had all night.', 'Not a bubble on it.'] }],
    done: [['A cold brew', 'Smooth as a river stone, and about as talkative.']] },
  cortado: { id: 'cortado', name: 'Cortado', one: 'a cortado', about: 'As much milk as coffee, in a small glass. Neither of them wins.', glass: 'short', milk: true, cold: false, shot: true, steam: true, even: 4, strong: 1.7, top: [0.70, 0.43, 0.22], more: 5, after: 3, adds: [
    { what: 'pour', tool: 'shot', dye: SHOT, to: 0.42, crema: 0.9, say: ['The coffee, into the small glass. Hold to tip it in.', 'All of it.'] }, { what: 'pour', tool: 'milk', dye: MILK, to: 0.84, crema: 0, foam: 0.11, rate: 0.75, say: ['As much milk as there is coffee. Hold to pour.', 'It turns over once, and then it is caramel.'] }],
    done: [['A cortado', 'Half and half, and quite firm about it.']] },
  cappuccino: { id: 'cappuccino', name: 'Cappuccino', one: 'a cappuccino', about: 'Coffee and milk under a good thick blanket.', glass: null, milk: true, cold: false, shot: true, steam: true, even: 0, more: 6, after: 1, adds: [], done: [] },
  // the way it is drunk in Hangzhou: from a plain glass, for the sake of the leaves. A little water, the tea, a wait, and the rest from high up
  longjing: { id: 'longjing', name: 'Longjing', one: 'a glass of Longjing', about: 'Flat green leaves in a plain glass, with spring water from the Terraces. One watches it first.', glass: 'tall', milk: false, cold: false, shot: false, steam: false, tea: true, even: 3, more: 6, after: 3, adds: [
    { what: 'pour', tool: 'water', dye: [0, 0, 0.03, 0], to: 0.2, say: ['A little spring water, not quite boiling. Hold to pour.', 'Only the bottom of the glass.'] }, { what: 'leaf', to: 3, say: ['Now the tea. Tap for a pinch of leaves.', 'Another pinch. Three will do.'] }, { what: 'wait', to: 2.6, say: ['Wait. They drink first.', 'Wait. They drink first.'] },
    { what: 'pour', tool: 'water', dye: [0, 0, 0.2, 0], to: 0.8, rate: 0.8, say: ['Now from as high as you can. Hold to pour, and move up.', 'High up, so that they dance.'] }, { what: 'wait', to: 3.4, say: ['Leave it be. They are looking for their places.', 'Leave it be. They are looking for their places.'] }],
    done: [['Longjing', 'Some hang, some stand, and nobody is in a hurry. When it is half empty, one pours it full again.'], ['Longjing', 'Every leaf on its feet. It smells of chestnuts and of a warm pan. When it is half empty, one pours it full again.']] },
}
export const MENUS = Object.keys(MENU) as MenuId[]
/** On the slate already? */
export const known = (id: MenuId) => C.served >= MENU[id].after
/** What stands in the way of making it now, in words; null if nothing does. */
export function lacks(id: MenuId, day: number, hour: number): string | null {
  const m = MENU[id]; if (!known(id)) { const n = m.after - C.served; return `After ${n} more cup${n === 1 ? '' : 's'} for other people.` } if (m.milk && !C.milk) return 'The milk jar is empty.'
  if (id === 'coldbrew') return brewReady(day, hour) ? null : C.brew.cups ? 'Steeping. It is ready in the morning.' : 'The cold jar is empty. Fill it tonight, and it is ready in the morning.'; if (m.tea) return C.tea ? null : 'The tea tin is empty.'; return C.beans ? null : 'The coffee tin is empty.'
}
/** The jar has stood overnight. */
export const brewReady = (day: number, hour: number) => C.brew.cups > 0 && (Math.floor(day) - C.brew.day >= 2 || Math.floor(day) - C.brew.day === 1 && hour >= 5)
/** Filling the jar in the evening. The third thing in the glass is wet grounds. */
export const JAR = { beans: 3, cups: 6, adds: [
  { what: 'pour', tool: 'shot', dye: [0.5, 0, 1, 0], to: 0.2, rate: 0.7, say: ['Coarse coffee, straight into the jar. Hold to tip it in.', 'More than feels right.'] }, { what: 'pour', tool: 'water', dye: [0.12, 0, 0, 0], to: 0.86, say: ['Cold water, all over it. Hold to pour.', 'Every crumb wants to be wet.'] }, { what: 'stir', to: 1, say: ['Once round with the long spoon. Hold and stir.', 'Only until nothing is dry.'], or: 'That will do' }] as Add[] }
