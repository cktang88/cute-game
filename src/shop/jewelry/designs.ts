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
  ring: [
    D('solitaire', 'Solitaire', 'One stone, and nobody to share the blame.', 'after the single stones of Victorian betrothals', 1, 1, 3, true),
    D('trilogy', 'Trilogy', 'Yesterday, today, and whatever that was.', 'after English three-stone rings', 1, 3, 8, true),
    D('signet', 'Signet', 'For letters you mean.', 'after Roman and Tudor seal rings', 1, 1, 8, true),
    D('half', 'Half band', 'Stones where people look, sense where they do not.', 'after Victorian half hoops', 1, 7, 12),
    D('full', 'Full band', 'No front, no back, no end.', 'after eternity bands of 1920s Paris', 1, 7, 20),
    D('cluster', 'Cluster', 'A daisy that stays picked.', 'after Georgian cluster rings', 2, 7, 16),
    D('crossover', 'Crossover', 'Two roads, one finger.', 'after crossover rings of the 1910s', 1, 5, 12),
    D('open', 'Open ring', 'Did not quite close. Says it was on purpose.', 'after open rings of Bronze Age goldsmiths', 1, 4, 8),
    D('stack', 'Stacking three', 'Three rings soldered at the back, so they cannot argue.', 'after stacks of thin gold bands from many places', 1, 5, 14),
    D('cocktail', 'Cocktail', 'Holds the glass. Lets you do the talking.', 'after cocktail rings of the 1940s', 1, 5, 22),
    D('toi', 'Toi et moi', 'Two stones, leaning. Everyone can see it but them.', 'after French two-stone rings', 2, 2, 10),
    D('poesy', 'Poesy band', 'A vine all the way round, for reading with a thumb.', 'after English posy rings', 1, 5, 12),
    D('coil', 'Coiled ring', 'Goes round again, to be sure.', 'after coiled gold rings of Greece and Rome', 1, 2, 10),
    D('dome', 'Enamel dome', 'A small painted hill.', 'after enamelled dome rings of the 1960s, and older ones from Rajasthan', 1, 5, 18),
    D('beads', 'Bead ring', 'Threaded in an evening, by someone listening to something else.', 'after bead rings of everywhere, and always', 1, 3, 6),
  ],
  pendant: [
    D('solo', 'Pendant', 'One stone, and a long way down.', 'after single stones on chains from everywhere', 1, 3, 4, true),
    D('beads', 'Bead strand', 'Pearls, and somebody to lead them.', 'after pearl strands of Venice and Surigao gold beads', 1, 5, 10, true),
    D('station', 'By the yard', 'Stones at intervals, like a good conversation.', 'after long chains with stones set along them, 1970s New York', 1, 7, 8, true),
    D('pair', 'Uneven pair', 'Two drops that did not agree on a length.', 'after Edwardian negligee necklaces', 2, 6, 14),
    D('lavalier', 'Lavalier', 'One thing leads to another, downwards.', 'after lavalier necklaces of France', 1, 7, 18),
    D('medal', 'Medallion', 'For finishing something. It need not be a race.', 'after round openwork plates of Roman Egypt', 1, 7, 14),
    D('locket', 'Locket', 'Holds a very small secret, or a crumb.', 'after Victorian gold lockets', 1, 3, 16),
    D('moon', 'Crescent', 'Horns up, for luck and for soup.', 'after crescent necklaces of Bronze Age Ireland and Byzantium', 1, 5, 18),
    D('riviere', 'Riviere', 'A river of stones. Do not fall in.', 'after Georgian rivieres', 1, 7, 26),
    D('festoon', 'Festoon', 'Everything drapes. You may as well.', 'after French panel and chain necklaces around 1810', 1, 5, 28),
    D('collar', 'Seed collar', 'A row of small gold seeds, none of them planted.', 'after Greek strap necklaces with small gold seeds', 1, 5, 26),
    D('bib', 'Bib', 'Three rows. Tidy eaters only.', 'after many rowed silver necklaces of Yemen', 1, 4, 24),
    D('choker', 'Pearl choker', 'Sits up straight, and so will you.', 'after pearl chokers of the 1890s, and of south India', 1, 5, 24),
    D('torc', 'Torc', 'Bent once, for one neck.', 'after twisted gold torcs of Iron Age Britain', 1, 6, 22),
    D('sautoir', 'Sautoir', 'Long enough to swing when you leave.', 'after 1920s sautoirs with tassels', 1, 7, 24),
  ], brooch: [], circlet: [], bracelet: [], hairpin: [], lock: [],
}
export const designOf = (f: Form, id?: string) => id ? DESIGNS[f]?.find(d => d.id === id) : undefined
