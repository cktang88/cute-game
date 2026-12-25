/** Every recording in the game: who made it, under which licence, what was changed, and where it is heard. The credits in Settings, public/audio/CREDITS.md and the tests are all made from this list. */
export type Scene = 'title' | 'morning' | 'day' | 'golden' | 'night' | 'village' | 'shop' | 'cafe' | 'woods' | 'home' | 'lost' | 'evening' | 'ending'
export interface Piece { title: string; by: string; page: string; licence: string; changes: string; /** the note its scale sits on, for tuning the little sounds to it: semitones from D */ key: number }
const BY4 = 'CC BY 4.0', FMA = 'https://freemusicarchive.org/music/', KM = 'https://incompetech.com/music/royalty-free/music.html'
const whole = 'level evened out', cut = 'shortened, level evened out', soft = 'shortened, quiet parts lifted a little, level evened out'
const ax = (title: string, path: string, key: number, changes = soft): Piece => ({ title, by: 'Axletree', page: `${FMA}Axletree/${path}/`, licence: BY4, changes, key })
const km = (title: string, key: number): Piece => ({ title, by: 'Kevin MacLeod (incompetech.com)', page: KM, licence: BY4, changes: cut, key })
export const PIECES = {
  theme: ax('All in a Garden Green (whistle quartet version)', 'music-from-a-hampshire-farm/bonus-all-in-a-garden-green-whistle-quartet-version', 5, cut),
  'theme-trio': ax('All in a Garden Green (string trio version)', 'music-from-a-hampshire-farm/bonus-all-in-a-garden-green-string-trio-version', -4, cut),
  'garden-dance': ax('All in a Garden Green (orchestral version)', 'music-from-a-hampshire-farm/bonus-all-in-a-garden-green-orchestral-version', -4, 'slowed by 2.6 per cent to the step of the dancers, quiet parts lifted a little, level evened out'),
  mend: ax('All in a Garden Green (whistle quartet version)', 'music-from-a-hampshire-farm/bonus-all-in-a-garden-green-whistle-quartet-version', 5, 'the closing bars only'),
  'breezy-may': ax('Breezy May (acoustic)', 'Sunset_EP/Breezy_May_Acoustic', 0),
  'unexpected-gifts': ax('Unexpected Gifts of Spring', 'Glint_EP/Unexpected_Gifts_of_Spring_1050', 5),
  'solitary-bee': ax('Solitary Bee', 'Fire_EP/Solitary_Bee', 2),
  'collecting-pebbles': ax('Collecting Pebbles at Maddacombe Bay', 'Thistle_EP/Collecting_Pebbles_at_Maddacombe_Bay', 2),
  'melting-snow': ax('Drops of Melting Snow (after Holst)', 'music-from-a-hampshire-farm/drops-of-melting-snow-after-holst-abroad-as-i-was-walking', 5),
  'goodnight-esme': ax('Goodnight Esme (instrumental)', 'Cormorant_EP/Goodnight_Esme_Instrumental_version', 2),
  hibernation: ax('Hibernation', 'music-from-a-hampshire-farm/hibernation', 4),
  'new-mown-hay': ax('The New Mown Hay, feat. Will Mason (after Holst)', 'music-from-a-hampshire-farm/the-new-mown-hay-feat-will-mason-after-holst', 3),
  bluebell: ax('Bluebell (acoustic)', 'Sunset_EP/Bluebell_Acoustic', 7),
  'the-woods': ax('The Woods (remastered)', 'erthe/the-woods-remastered', 0),
  'three-kites': ax('Three Kites Circling', 'Cormorant_EP/Three_kites_circling', 1),
  'mist-on-hinksey': ax('A Mist on Hinksey Stream', 'Hengestesieg_EP_1739/Axletree_-_01_-_A_Mist_On_Hinksey_Stream', -2),
  'crinoline-dreams': km('Crinoline Dreams', 3), 'teddy-bear-waltz': km('Teddy Bear Waltz', -5), 'cool-vibes': km('Cool Vibes', 3), 'backbay-lounge': km('Backbay Lounge', -2), 'bossa-antigua': km('Bossa Antigua', -2),
  'waltz-with-me': { title: 'Waltz With Me', by: 'Beat Mekanik (Johnathon M. Horner)', page: `${FMA}beat-mekanik/single/waltz-with-me/`, licence: BY4, changes: 'slowed by 3.4 per cent to the step of the dancers, level evened out', key: 3 },
  'valsa-branca': { title: 'Valsa Branca (White Waltz)', by: 'Guifrog', page: `${FMA}Guifrog/single/valsa-branca-white-waltz/`, licence: BY4, changes: cut, key: -4 },
  'rose-light': { title: 'Rose Light (Clarinet and Marimba)', by: 'VME', page: `${FMA}vme/single/rose-light-clarinet-and-marimba/`, licence: BY4, changes: 'level evened out', key: -2 },
  'solo-guitar': { title: 'Solo Acoustic Guitar', by: 'Jason Shaw', page: `${FMA}Jason_Shaw/Audionautix_Acoustic/SOLO_ACOUSTIC_GUITAR_3-11/`, licence: 'CC BY 3.0 US', changes: cut, key: 5 },
  'one-fine-day': { title: 'One Fine Day', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/acoustic', licence: 'CC BY 4.0', changes: whole, key: -5 },
  'species-of-idleness': { title: 'A Species Of Idleness', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/are-you-there-invisible-woman/a-species-of-idleness/`, licence: 'CC BY 4.0', changes: cut, key: 1 },
  'the-road': { title: 'The road we use to travel when we were kids', by: 'Komiku', page: `${FMA}Komiku/Tale_on_the_Late/Komiku_-_Tale_on_the_Late_-_03_The_road_we_use_to_travel_when_we_were_kids/`, licence: 'CC0', changes: whole, key: 5 },
  'redwood-trail': { title: 'Redwood Trail', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/acoustic', licence: 'CC BY 4.0', changes: whole, key: -1 },
  'evening-oboe': { title: 'Evening', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 2 },
  'which-that': { title: 'Which That Is This?', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/Jonahs_Message_for_New_York/Which_That_Is_This/`, licence: 'CC BY 4.0', changes: cut, key: -4 },
  'invisible-woman': { title: 'Are You There, Invisible Woman?', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/are-you-there-invisible-woman/are-you-there-invisible-woman/`, licence: 'CC BY 4.0', changes: cut, key: -2 },
  'long-stroll': { title: 'Long Stroll', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -2 },
  'breeze': { title: 'Breeze', by: 'Yakov Golman', page: `${FMA}Yakov_Golman/Piano_album_1/Yakov_Golman_-_Breeze/`, licence: 'CC BY 4.0', changes: whole, key: 0 },
  'hope': { title: 'Hope', by: 'Yakov Golman', page: `${FMA}Yakov_Golman/Piano_album_1/Yakov_Golman_-_Hope/`, licence: 'CC BY 4.0', changes: whole, key: -2 },
  'avec-soin': { title: 'Avec Soin', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: soft, key: -2 },
  'jazz-bars': { title: 'Standard Jazz Bars', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/jazz', licence: 'CC BY 4.0', changes: soft, key: -2 },
  'last-kiss': { title: 'Last Kiss Goodnight', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -2 },
} satisfies Record<string, Piece>
export type PieceId = keyof typeof PIECES
/** play: heard in the game, in turn. more: the runners-up, for developer mode. rest: seconds of quiet after a piece, shortest and longest. */
export const SCENES: Record<Scene, { name: string; play: PieceId[]; more: PieceId[]; rest: [number, number] }> = {
  title: { name: 'Title, the theme', play: ['theme'], more: ['theme-trio'], rest: [5, 8] },
  morning: { name: 'Morning', play: ['breezy-may', 'solo-guitar', 'one-fine-day'], more: ['unexpected-gifts'], rest: [18, 40] },
  day: { name: 'Wandering by day', play: ['solitary-bee', 'collecting-pebbles', 'solo-guitar', 'species-of-idleness', 'the-road', 'redwood-trail'], more: ['unexpected-gifts'], rest: [20, 50] },
  golden: { name: 'Golden hour', play: ['melting-snow', 'evening-oboe'], more: ['bluebell'], rest: [18, 40] },
  night: { name: 'Night', play: ['goodnight-esme', 'avec-soin'], more: ['hibernation'], rest: [20, 50] },
  village: { name: 'Village by day', play: ['crinoline-dreams', 'which-that', 'invisible-woman', 'long-stroll'], more: ['teddy-bear-waltz'], rest: [5, 12] },
  shop: { name: 'At the bench', play: ['cool-vibes', 'last-kiss'], more: ['rose-light'], rest: [4, 9] },
  cafe: { name: 'The café', play: ['backbay-lounge', 'long-stroll', 'jazz-bars'], more: ['bossa-antigua'], rest: [3, 8] },
  woods: { name: 'Hushwood and the grotto', play: ['the-woods'], more: ['three-kites'], rest: [25, 55] },
  home: { name: 'Indoors at home', play: ['new-mown-hay', 'breeze', 'hope', 'avec-soin'], more: ['bluebell'], rest: [5, 14] },
  lost: { name: 'Barnaby in the mist', play: ['mist-on-hinksey'], more: ['three-kites'], rest: [12, 25] },
  evening: { name: 'The Long Evening', play: ['waltz-with-me', 'garden-dance'], more: ['valsa-branca'], rest: [3, 5] },
  ending: { name: 'The kettle', play: ['theme-trio'], more: ['theme'], rest: [30, 50] },
}
/** Seconds in one bar of the Long Evening's dances: exactly in the second, on average in the waltz, which breathes. `ctx.audio.bar()` follows the music itself. */
export const WALTZ_BAR = 2.02
/** All recorded by one person in the French countryside, and given away: birds that live together. */
export const NATURE = { by: 'Joseph Sardin', page: 'https://bigsoundbank.com', licence: 'CC0', what: 'Birds, wind, water, frogs, fire, the mill wheel, footsteps, coins, a spade, the bell, the kettle and what a café needs' }
export const BEDS = ['dawn', 'birds', 'wood', 'wind', 'gusts', 'crickets', 'frogs', 'brook', 'river', 'falls', 'spray', 'fire', 'wheel'] as const
export type Bed = typeof BEDS[number]
