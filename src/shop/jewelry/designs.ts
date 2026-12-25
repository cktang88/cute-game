/** The designs each form comes in: what they are called, where they come from, how many stones they carry and what they add to the price. */
import type { Form, Size } from './spec.ts'
export interface Design { id: string; label: string; note: string; /** said honestly, on the card */ from: string; stones: [number, number]; /** petals of work on top of the form's own price */ add: number; /** known from the first day */ known?: boolean }
export const SIZE_INFO: Record<Size, { label: string; note: string; mul: number; metal: number }> = {
  s: { label: 'Small', note: 'For people who notice.', mul: 0.7, metal: 0.8 }, m: { label: 'Medium', note: 'For most days.', mul: 1, metal: 1 },
  l: { label: 'Large', note: 'Seen from across the green.', mul: 1.5, metal: 1.35 }, xl: { label: 'Statement', note: 'It arrives first. You follow.', mul: 2.2, metal: 1.8 },
}
const D = (id: string, label: string, note: string, from: string, lo: number, hi: number, add: number, known?: boolean): Design => ({ id, label, note, from, stones: [lo, hi], add, ...(known ? { known } : {}) })
export const DESIGNS: Record<Form, Design[]> = {
  earrings: [
    D('stud', 'Stud', 'Sits still, and hears everything.', 'after granulated gold discs of Victorian London', 1, 7, 2, true),
    D('drop', 'Drop', 'One stone, falling, and never landing.', 'after Roman gold and glass earrings', 1, 3, 4, true),
    D('hoop', 'Hoop', 'A circle, with things threaded on it.', 'after beaded gold hoops of ancient Greece', 1, 5, 6, true),
    D('long', 'Long drop', 'Makes a neck of whatever is available.', 'after the long earrings of 1920s Paris', 1, 5, 12),
    D('huggie', 'Huggie', 'A small hoop that will not let go.', 'after tiny gold ear hoops of old Java', 1, 5, 6),
    D('chandelier', 'Chandelier', 'For rooms without one.', 'after Byzantine gold earrings with rows of pearls', 1, 7, 26),
    D('jhumka', 'Jhumka', 'A bell under a flower. You will be heard leaving.', 'after the jhumka of north India', 1, 7, 28),
    D('crescent', 'Crescent', 'The moon, on a hinge.', 'after Byzantine crescents, and gold filigree of Oaxaca', 1, 5, 18),
    D('climber', 'Climber', 'Starts at the bottom and has ambitions.', 'after the kanphata ear ornaments of Bengal', 1, 7, 14),
    D('cluster', 'Cluster', 'A bunch, picked just before it was ripe.', 'after vine earrings of Greece and Italy', 1, 6, 16),
    D('girandole', 'Girandole', 'A bow, three pears, and somewhere to be.', 'after the three-drop girandoles of Spain', 1, 5, 24),
    D('tassel', 'Tassel', 'Finishes every sentence a moment after you do.', 'after seed pearl tassels of Naples', 1, 2, 18),
    D('threader', 'Threader', 'A chain that goes in, over, and out the other side.', 'a modern form: one fine chain through the ear', 1, 2, 8),
    D('leaf', 'Hinged leaf', 'Turns over when you turn round.', 'after ivy leaf earrings from the Bay of Naples', 1, 3, 14),
    D('odd', 'Odd pair', 'They came separately, and stayed.', 'after twentieth-century studio jewellers, who enjoyed not matching', 1, 4, 14),
  ],
  ring: [], pendant: [], brooch: [], circlet: [], bracelet: [], hairpin: [], lock: [],
}
export const designOf = (f: Form, id?: string) => id ? DESIGNS[f]?.find(d => d.id === id) : undefined
