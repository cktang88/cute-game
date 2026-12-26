/** Every recording in the game: who made it, under which licence, what was changed, and where it is heard. The credits in Settings, public/audio/CREDITS.md and the tests are all made from this list. */
import type { Land } from './lands.ts'
export type Scene = 'title' | 'morning' | 'day' | 'golden' | 'night' | 'village' | 'shop' | 'cafe' | 'woods' | 'home' | 'lost' | 'evening' | 'ending' | Exclude<Land, 'valley'>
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
  'collecting-pebbles': ax('Collecting Pebbles at Maddacombe Bay', 'Thistle_EP/Collecting_Pebbles_at_Maddacombe_Bay', 2),
  'melting-snow': ax('Drops of Melting Snow (after Holst)', 'music-from-a-hampshire-farm/drops-of-melting-snow-after-holst-abroad-as-i-was-walking', 5),
  'goodnight-esme': ax('Goodnight Esme (instrumental)', 'Cormorant_EP/Goodnight_Esme_Instrumental_version', 2),
  hibernation: ax('Hibernation', 'music-from-a-hampshire-farm/hibernation', 4),
  'new-mown-hay': ax('The New Mown Hay, feat. Will Mason (after Holst)', 'music-from-a-hampshire-farm/the-new-mown-hay-feat-will-mason-after-holst', 3),
  'the-woods': ax('The Woods (remastered)', 'erthe/the-woods-remastered', 0),
  'mist-on-hinksey': ax('A Mist on Hinksey Stream', 'Hengestesieg_EP_1739/Axletree_-_01_-_A_Mist_On_Hinksey_Stream', -2),
  'bossa-antigua': km('Bossa Antigua', -2),
  'waltz-with-me': { title: 'Waltz With Me', by: 'Beat Mekanik (Johnathon M. Horner)', page: `${FMA}beat-mekanik/single/waltz-with-me/`, licence: BY4, changes: 'slowed by 3.4 per cent to the step of the dancers, level evened out', key: 3 },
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
  'green-leaves': { title: 'Green Leaves', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/acoustic', licence: 'CC BY 4.0', changes: cut, key: 1 },
  'schubert-allegro': { title: 'Schubert: Sonata D 664, Allegro moderato', by: 'Musopen', page: 'https://archive.org/details/MusopenCollectionAsFlac', licence: 'Public domain', changes: cut, key: 2 },
  'clear-air': { title: 'Clear Air', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -4 },
  'sunrise': { title: 'Sunrise', by: 'Yakov Golman', page: `${FMA}Yakov_Golman/Piano_album_1/Yakov_Golman_-_Sunrise/`, licence: 'CC BY 4.0', changes: cut, key: 5 },
  'cattails': { title: 'Cattails', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -5 },
  'so-long': { title: 'So Long, Succour', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/5f91e09024ca8/so-long-succour/`, licence: 'CC BY 4.0', changes: cut, key: -1 },
  'fireflies': { title: 'Fireflies and Stardust', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 0 },
  'borodin-nocturne': { title: 'Borodin: String Quartet No. 2, Notturno', by: 'Musopen', page: 'https://archive.org/details/MusopenCollectionAsFlac', licence: 'Public domain', changes: cut, key: 2 },
  'windswept': { title: 'Windswept', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 2 },
  'autumn-sunset': { title: 'Autumn Sunset', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/acoustic', licence: 'CC BY 4.0', changes: whole, key: -4 },
  'melodie-victoria': { title: 'Melodie Victoria', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 1 },
  'sheep-may-graze': { title: 'Sheep May Safely Graze - BWV 208', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: soft, key: 3 },
  'schubert-andante': { title: 'Schubert: Sonata D 664, Andante', by: 'Musopen', page: 'https://archive.org/details/MusopenCollectionAsFlac', licence: 'Public domain', changes: soft, key: 0 },
  'new-boots-rag': { title: 'New Boots Rag', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/Jonahs_Message_for_New_York/new_boots_rag/`, licence: 'CC BY 4.0', changes: cut, key: 2 },
  'no-good-layabout': { title: 'No Good Layabout', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -2 },
  'radio-martini': { title: 'Radio Martini', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 1 },
  'hoedown': { title: 'Unexpected Hoedown In Bagging Area', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/Flush_Your_Rolex_1416/unexpected_hoedown_in_bagging_area/`, licence: 'CC BY 4.0', changes: cut, key: 0 },
  'sidewalk-shade': { title: 'Sidewalk Shade - slower', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 4 },
  'worky-worky': { title: 'Worky Worky', by: 'Andy G. Cohen', page: `${FMA}Andy_G_Cohen/Through_The_Lens/Andy_G_Cohen_-_Worky_Worky/`, licence: 'CC BY 4.0', changes: cut, key: 3 },
  'wholesome': { title: 'Wholesome', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 2 },
  'night-in-venice': { title: 'Night in Venice', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -2 },
  'closer-to-jazz': { title: 'Closer To Jazz', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/jazz', licence: 'CC BY 4.0', changes: soft, key: 1 },
  'teasmade': { title: 'Always The Teasmade, Never The Tease', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/none_given_1561/Doctor_Turtle_-_Always_The_Teasmade_Never_The_Tease1/`, licence: 'CC BY 4.0', changes: cut, key: 0 },
  'water-droplets': { title: 'Water Droplets on the River', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: whole, key: -2 },
  'enchanted-valley': { title: 'Enchanted Valley', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: 0 },
  'silent-grove': { title: 'The Silent Grove', by: 'Axletree', page: `${FMA}Axletree/music-from-a-hampshire-farm/the-silent-grove/`, licence: 'CC BY 4.0', changes: soft, key: 5 },
  'midnight-tale': { title: 'Midnight Tale', by: 'Kevin MacLeod (incompetech.com)', page: 'https://incompetech.com/music/royalty-free/music.html', licence: 'CC BY 4.0', changes: cut, key: -4 },
  'childhood-scene': { title: 'Childhood scene', by: 'Komiku', page: `${FMA}Komiku/Its_time_for_adventure__vol_3/Komiku_-_Its_time_for_adventure_vol_3_-_01_Childhood_scene/`, licence: 'CC0', changes: cut, key: 0 },
  'credits-komiku': { title: 'Credits, thank you for playing', by: 'Komiku', page: `${FMA}Komiku/Its_time_for_adventure__vol_5/Komiku_-_Its_time_for_adventure_vol_5_-_13_Credits_thank_you_for_playing/`, licence: 'CC0', changes: cut, key: -2 },
  'momentary-rainbow': { title: 'A Momentary Rainbow (feat. Henry Blyth)', by: 'Axletree', page: `${FMA}Axletree/music-from-a-hampshire-farm/a-momentary-rainbow-feat-henry-blyth/`, licence: 'CC BY 4.0', changes: cut, key: 3 },
  'un-coin-loin': { title: 'Un coin loin du monde', by: 'Komiku', page: `${FMA}Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_14_Un_coin_loin_du_monde/`, licence: 'CC0', changes: cut, key: 2 },
  'pendulum-waltz': { title: 'Pendulum Waltz', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/soundtrack', licence: 'CC BY 4.0', changes: cut, key: 4 },
  'valse-orchestrale': { title: 'Valse orchestral', by: 'Yakov Golman', page: `${FMA}Yakov_Golman/Piano__orchestra_1/Yakov_Golman_-_Valse_orchestral/`, licence: 'CC BY 4.0', changes: whole, key: 5 },
  'over-the-water': { title: 'Over the Water, Humans Gather', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/5f91e09024ca8/over-the-water-humans-gather/`, licence: 'CC BY 4.0', changes: cut, key: -2 },
  'fingerlympics': { title: 'Fingerlympics', by: 'Doctor Turtle', page: `${FMA}Doctor_Turtle/5f91e09024ca8/fingerlympics/`, licence: 'CC BY 4.0', changes: cut, key: -2 },
  'words': { title: 'Words', by: 'Jason Shaw (Audionautix)', page: 'https://audionautix.com/free-music/acoustic', licence: 'CC BY 4.0', changes: cut, key: -1 },
  'old-country': { title: 'Heart of the Old Country', by: 'John Bartmann', page: `${FMA}John_Bartmann/western-skies/heart-of-the-old-country/`, licence: 'CC0', changes: whole, key: -5 },
  'slow-motion': { title: 'Slow Motion', by: 'Peter Rudenko', page: `${FMA}Peter_Rudenko/Inner_Mechanics/Slow_Motion_1344/`, licence: 'CC BY 4.0', changes: whole, key: 5 },
  'snowing': { title: 'Snowing', by: 'Peter Rudenko', page: `${FMA}Peter_Rudenko/15_Etudes/12_-_Peter_Rudenko_-_Snowing/`, licence: 'CC BY 3.0', changes: soft, key: 0 },
  'peaceful': { title: 'Peaceful', by: 'Yakov Golman', page: `${FMA}Yakov_Golman/Piano_album_1/Yakov_Golman_-_Peaceful/`, licence: 'CC BY 4.0', changes: whole, key: 5 },
} satisfies Record<string, Piece>
export type PieceId = keyof typeof PIECES
/** play: heard in the game, in turn. more: the runners-up, for developer mode. rest: seconds of quiet after a piece, shortest and longest. */
export const SCENES: Record<Scene, { name: string; play: PieceId[]; more: PieceId[]; rest: [number, number] }> = {
  title: { name: 'Title, the theme', play: ['theme', 'theme-trio', 'the-road'], more: [], rest: [5, 8] },
  morning: { name: 'Morning', play: ['solo-guitar', 'one-fine-day', 'green-leaves', 'schubert-allegro', 'clear-air', 'sunrise', 'over-the-water'], more: [], rest: [18, 40] },
  day: { name: 'Wandering by day', play: ['collecting-pebbles', 'solo-guitar', 'species-of-idleness', 'the-road', 'redwood-trail', 'clear-air', 'cattails', 'so-long', 'fireflies', 'over-the-water', 'fingerlympics'], more: [], rest: [20, 50] },
  golden: { name: 'Golden hour', play: ['melting-snow', 'evening-oboe', 'borodin-nocturne', 'windswept', 'autumn-sunset', 'momentary-rainbow', 'old-country', 'slow-motion'], more: [], rest: [18, 40] },
  night: { name: 'Night', play: ['goodnight-esme', 'avec-soin', 'hibernation', 'melodie-victoria', 'sheep-may-graze', 'schubert-andante', 'childhood-scene', 'snowing', 'peaceful'], more: [], rest: [20, 50] },
  village: { name: 'Village by day', play: ['which-that', 'invisible-woman', 'long-stroll', 'new-boots-rag', 'no-good-layabout', 'radio-martini', 'hoedown', 'fingerlympics'], more: [], rest: [5, 12] },
  shop: { name: 'At the bench', play: ['last-kiss', 'rose-light', 'sidewalk-shade', 'worky-worky', 'wholesome', 'words'], more: [], rest: [4, 9] },
  cafe: { name: 'The café', play: ['long-stroll', 'jazz-bars', 'bossa-antigua', 'night-in-venice', 'closer-to-jazz'], more: [], rest: [3, 8] },
  woods: { name: 'Hushwood and the grotto', play: ['the-woods', 'enchanted-valley', 'silent-grove', 'midnight-tale', 'un-coin-loin'], more: [], rest: [25, 55] },
  home: { name: 'Indoors at home', play: ['new-mown-hay', 'breeze', 'hope', 'avec-soin', 'sunrise', 'schubert-andante', 'teasmade', 'water-droplets', 'words', 'slow-motion', 'peaceful'], more: [], rest: [5, 14] },
  // the wide country, by day; at night all of them have the night's music
  saltings: { name: 'The Saltings', play: ['collecting-pebbles', 'windswept', 'water-droplets'], more: [], rest: [25, 60] },
  elderwood: { name: 'Elderwood', play: ['the-woods', 'enchanted-valley', 'silent-grove'], more: [], rest: [25, 60] },
  drowned: { name: 'The Drowned Wood', play: ['cattails', 'un-coin-loin', 'species-of-idleness'], more: [], rest: [25, 60] },
  heath: { name: 'Harrow Heath', play: ['fireflies', 'so-long', 'new-mown-hay'], more: [], rest: [25, 60] },
  amber: { name: 'The Amberlands', play: ['midnight-tale', 'solo-guitar', 'autumn-sunset', 'old-country'], more: [], rest: [25, 60] },
  whitecap: { name: 'Whitecap', play: ['hibernation', 'melting-snow', 'sheep-may-graze', 'snowing'], more: [], rest: [25, 60] },
  lost: { name: 'Barnaby in the mist', play: ['mist-on-hinksey', 'childhood-scene', 'un-coin-loin'], more: [], rest: [12, 25] },
  evening: { name: 'The Long Evening', play: ['waltz-with-me', 'garden-dance', 'pendulum-waltz', 'valse-orchestrale'], more: [], rest: [3, 5] },
  ending: { name: 'The kettle', play: ['theme-trio', 'credits-komiku', 'momentary-rainbow'], more: [], rest: [30, 50] },
}
/** Seconds in one bar of the Long Evening's dances: exactly in the second, on average in the waltz, which breathes. `ctx.audio.bar()` follows the music itself. */
export const WALTZ_BAR = 2.02
/** All recorded by one person in the French countryside, and given away: birds that live together. */
export const NATURE = { by: 'Joseph Sardin', page: 'https://bigsoundbank.com', licence: 'CC0', what: 'Birds, wind, water, frogs, fire, the mill wheel, footsteps, coins, a spade, the bell, the kettle and what a café needs' }
export const BEDS = ['dawn', 'birds', 'wood', 'wind', 'gusts', 'crickets', 'frogs', 'brook', 'river', 'falls', 'spray', 'fire', 'wheel', 'surf', 'gulls', 'oldwood', 'bog', 'heather', 'cicadas', 'whistle'] as const
export type Bed = typeof BEDS[number]
