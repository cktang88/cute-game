# Music and sound

*Owner's request: "research the best free music we can use and analyze it to make sure it really fits the vibe of each scene it's played in; probably 5+ songs including a theme song, and sound effects or ambient wilderness background sounds for many things." Owned by the audio stream (`src/ui/audio`). What exists today is synthesised in code; recordings replace it wherever they are better, and it stays as the fallback until a file has loaded.*

## Licences: no exceptions
The repository is public, so every file is redistributed. **Only CC0, public domain, or CC BY (3.0/4.0).** Not NC, not ND (we cut loops), not SA for music, not "royalty free" terms which forbid passing files on (Pixabay, Mixkit, Uppbeat, Sonniss, YouTube library), nothing generated from or imitating a known game's score. A public domain *composition* does not make a *recording* free: check the recording. Take the licence from the author's own page, not from a re-upload; if two sources disagree, drop the track. Keep `public/audio/CREDITS.md` with title, author, page, licence, link to it, date checked, what was changed; and show the credits in the game (Settings, Credits), which CC BY requires.
Reachable from this machine (25 Dec): opengameart.org, incompetech.com, freesound.org pages (its CDN, cdn.freesound.org, answers 403 at the root; previews and downloads untested), freemusicarchive.org, archive.org, commons.wikimedia.org, ccmixter.org, scottbuckley.com.au, bigsoundbank.com, xeno-canto.org (mostly NC: check each). Refused: musopen, sonniss, kenney, itch pages. Use another source, never work around a refusal.

## Scenes
| Where | Should feel like | Traits to look for (starting points, correct them from references) |
|---|---|---|
| **Theme / title** | Opening the curtains in a house you did not expect to love. Hummable after two hearings. | 80-105 bpm, major with one wistful turn, small live group: guitar or piano, clarinet, strings |
| Morning, home meadow | Unhurried optimism | 75-95, fingerpicked, sparse, bright |
| Wandering by day | Air and distance; leaves room for birds | 60-85, low density, long rests |
| Golden hour | A little ache | 60-75, strings or piano, warm low end |
| **Night** | Bright, safe, music box, crickets (docs/refs/night.md) | 50-65, soft attack, few notes |
| Village by day | Neighbours who gossip | 95-115, pizzicato, accordion or clarinet, dry humour, never circus |
| Shop and bench | Concentration | 70-90, light jazz or marimba, no melody that nags |
| Café (docs/refs/cafe.md) | Rainy-window jazz | 70-100, brushed drums, upright bass, piano |
| Hushwood, grotto, stones | Old, green, listening | drone and harp or voices, almost no pulse |
| Indoors at home | Lamp and kettle | solo piano or guitar |
| Barnaby lost in the mist | Worry without danger, then relief on the walk home | sparse, unresolved, then the theme, slowly |
| Mending ceremonies | Something wakes up | 10-20 s stings built on the theme |
| **The Long Evening** | The dance: slow waltz, then a merrier one | 3/4, 84-100 then 130-160, small village band |
| Ending, the kettle | Quiet enough to hear the kitchen | the theme on one instrument |
Tracks should sound like one valley: few composers, one family of instruments, one loudness, keys that can follow each other. Adult and warm: no ukulele-and-whistle advert music, no toy-box children's TV, no epic trailers.

## Sounds
Beds (loops of 60 s or more, stereo, several layers mixed by place, hour and height): dawn chorus, meadow by day, broadleaf wood, pine wood with wind, night crickets, lake edge, river, small brook, falls near and far, cave drips, village murmur, rain on leaves, fire, room tone, café. One-shots, 3 to 8 variants each, pitch and level varied: steps on grass, earth, stone, wood, snow-free gravel, shallow water; plucking, leaves, digging, watering, planting, pick on stone, gem ring, basket, coins, doors, drawers, cloth, paper, purring kettle; waterwheel, mill sails, bell, lamps; owl, frogs, blackbird, robin, wren, cuckoo, bees, fish jumping; espresso grinder, steam, cup on saucer, whisk, oven door, crust cracking.
Birds must be ones that could live together in one temperate valley. No loop anybody can hear come round.

## Method
1. For each scene name two or three well-loved references (Animal Crossing's hourly music, Stardew Valley, Spiritfarer, A Short Hike, Ghibli/Hisaishi, Coffee Talk, Zelda BotW's restraint) and write down measurable traits: tempo, metre, density of notes, register, brightness, dynamic range, instruments, mode. References are for learning; never use or imitate their tunes.
2. Longlist 5 to 10 tracks per scene from the allowed sources, download, and **measure**: tempo and its steadiness, key and mode, onset density, spectral centroid, loudness (LUFS) and range, silence share, presence of voice or drums, a readable loop point; look at spectrograms. Put the table here. Claude cannot hear: say so plainly. Judge by measurements, spectrograms, the author's description, tags and listeners' comments, and never claim a track "sounds" a way that was not checked.
3. Shortlist two or three per scene; the best goes in the game and the runner-up stays selectable in developer mode ("Music": every scene, every candidate, play now, thumbs up or down), because **the owner's ears are the final judge**.
4. Edit with ffmpeg: trim, seamless loop or intro and loop, loudness to -18 LUFS music, -26 beds, true peak under -2 dB. Opus in .webm or .ogg plus AAC .m4a for Safari, 96 to 128 kbps music, 64 to 80 beds. Everything together under 35 MB, nothing fetched before the first click, each streamed when its scene comes near.
5. Behaviour: crossfade 3 to 6 s on scene change, never restart a tune within two minutes, long rests between pieces (Animal Crossing plays always, Breath of the Wild almost never: we sit nearer the second outdoors), music ducks under speech, no two tunes at once, puzzles' notes in tune with the music or the music out of the way.
6. A test that every file loads, loops without a click (compare samples round the seam), hits its loudness and is credited. Works in a sandboxed frame with relative addresses.

---
# What was done (audio stream, 25 December 2026)
## Where it came from
| Source | Licence as the author states it | Used for |
|---|---|---|
| [Axletree](https://freemusicarchive.org/music/Axletree/) on the Free Music Archive: English folk and chamber music, violin, whistle, guitar, piano, by one hand | CC BY 4.0 on each track's page, "AI generated? No" | the voice of the valley: theme and most scenes |
| [Kevin MacLeod](https://incompetech.com/music/royalty-free/music.html) | CC BY 4.0 in the site's own catalogue | village, bench, café |
| [Beat Mekanik, Waltz With Me](https://freemusicarchive.org/music/beat-mekanik/single/waltz-with-me/) | CC BY 4.0 | the Long Evening |
| [Guifrog](https://freemusicarchive.org/music/Guifrog/single/valsa-branca-white-waltz/), [VME](https://freemusicarchive.org/music/vme/single/rose-light-clarinet-and-marimba/) | CC BY 4.0 | runners-up |
| [BigSoundBank, Joseph Sardin](https://bigsoundbank.com/licenses.html) | CC0 | all nature, all beds |

Left out, and why: **Scott Buckley** (his site adds limits on redistribution to the CC BY: in doubt). **Purple Planet** (own terms). **Axletree, Goldfinch** (author: inspired by Game of Thrones) and everything sung, and the whistle albums that are NC. **Maarten Schellekens, a lullaby** (marked AI generated). **FreePD** (closed). **Freesound, Josh Woodward** (refused automated reading; not worked round). **archive.org collections** with an unknown uploader. **Recordings of human crowds** (real speech is odd in a village of animals). **A cave** with a drip every four seconds, and two cricket recordings with a constant shrill tone: you would hear them come round.

## Traits looked for
From what is written about the scores named in Method 1 (not from their recordings, and nothing imitates them): outdoors few notes, long gaps, wide dynamic range, no drums; village a steady lilt, narrow range; bench and café steady, close, narrow range so that it never pulls at the ear; night slow, dark in tone. Of 134 tracks measured ([music-longlist.tsv](music-longlist.tsv): beats per minute are a guess of the program and often double or half), these fitted and had clean licences:

| Scene | In the game | Measured (key, onsets/s, range) | Why | Runner-up |
|---|---|---|---|---|
| Title, theme | All in a Garden Green, whistle quartet | G, range 11 LU | a real country dance of 1651; can be sung; the same tune exists for trio and orchestra by the same player, so theme, mending and ending are one melody | the string trio |
| Morning | Breezy May | D, 25 % silence | light, acoustic, breathes | Unexpected Gifts of Spring |
| Day | Solitary Bee; Collecting Pebbles at Maddacombe Bay | E; 21 and 40 % silence | sparse, room for the birds | Unexpected Gifts of Spring |
| Golden hour | Drops of Melting Snow (after Holst) | G, slow | a folk song set slowly, warm | Bluebell |
| Night | Goodnight Esme | E, 44 % silence | a lullaby, nearly half of it rests | Hibernation |
| Village | Crinoline Dreams | F, 3/4, range 2 LU | a walking lilt | Teddy Bear Waltz |
| Bench | Cool Vibes | Dm, range 4.5 LU | even, soft, for work | Rose Light |
| Café | Backbay Lounge | Am, range 3 LU | a small room in the evening | Bossa Antigua |
| Hushwood, grotto | The Woods | D | low, slow, open | Three Kites Circling |
| Home | The New Mown Hay (after Holst) | Dm, piano | indoors is where the piano is | Bluebell |
| Barnaby lost | A Mist on Hinksey Stream | Am, very quiet | named for the weather | Three Kites Circling |
| Long Evening | Waltz With Me | Dm, 3/4, bar 1.95 s, slowed 3.4 % to the dancers' 2.02 s | a slow waltz | Valsa Branca |
| Kettle, walk home | the theme, string trio | Bb | the same tune, closer | whistle quartet |

## How it was cut
`tools/audio/music.json` and `beds.json` are the cut lists (in, out, fades), `tools/audio/make.py` does the work. MP3 only: it plays everywhere including Safari, and one format halves the size against Opus with AAC. The gap MP3 leaves at a seam does not matter because beds overlap with themselves by seven seconds on two players instead of looping.

## What only ears can settle
Nobody has listened yet; all of this is measurement, spectrograms and authors' notes. In developer mode, group **Music**: every scene and runner-up, "Right for it" and "Wrong for it". Most in doubt: Rose Light (three short bursts at 10, 23 and 37 s that may be clicks), whether Crinoline Dreams is too polite beside the folk pieces, how loud the birds should be against the music, whether the real mill wheel and the one made in code argue.

## Levels, measured at the default sliders
Music about -28 LUFS. The valley: noon -39, wood -36, night -36, lake at night -34, dawn -35, river -32, by the falls -31, peak -33. Steps, spade, coins and splashes were set to within 3 dB of the sounds made in code that they replace, and softened above 2.6 to 9 kHz where they are heard often.

## Second round
- **The merrier dance** is the theme itself, orchestral version: two in a bar, played to a clock at exactly 122 beats a minute, slowed 2.6 % so that four beats take 2.02 s, the dancers' step. It begins softly and is in full voice after two minutes. The valley dances the tune it woke up to. The waltz comes first; it breathes (its bars average 1.99 s, not a fixed 2.02), so `ctx.audio.bar()` follows the recording itself (`tools/audio/bars.py`). Which of the waltz's three beats is the first is a weak guess (1.07 against 0.98 and 0.95).
- **Bell**: BigSoundBank 0135, a church bell of the right size (prime 301 Hz with a minor third), moved to D. **Kettle**: 1351, slowed until it holds about 2030 Hz, half a semitone under C, then sags as it did when it was taken off the stove. **Café**: an old hand grinder, a pressure cooker's valve for steam, a capsule machine's pump, water into a mug, stirring; there is no recording of a bamboo whisk, so stirred water stands in.
- **Loudness**: the ITU notes that console games usually sit around -24 LUFS and handhelds around -18 ([BS.2434](https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BS.2434-2018-PDF-E.pdf)). We were at about -28 with music, so everything went up by 2.6 dB before the limiter. No comparable game was measured: that needs recordings of them. The balance is for ears: developer mode, Music, Mix.

## Third round: more, warmer, less silence (25 December 2026)
The owner played it and asked for more and better music. There are now 60 pieces. What changed:
- **The pool**: 652 recordings downloaded and measured, `music-longlist-2.tsv`. Sources: Audionautix, incompetech, Free Music Archive (artists whose pages state CC0 or CC BY and "AI generated? No"), Musopen's commissioned recordings on the Internet Archive (public domain). Those that turned out to be NC or SA are in the list, marked, and not used.
- **Measures**: how soon and how steadily a leading voice carries a tune, how often its figures return, the share of sound between 120 and 700 Hz (warmth), range, noise floor, bandwidth, stereo width, drums. All mean "worth a listen", none means "lovely".
- **The blind judge**: an AI reader that had seen neither my picks nor this library ranked nine per scene from the numbers and descriptions, and named 25 not to use (songs with living authors, tracks out of phase, worn adverts). Most of the second batch is its top five per scene; the first fourteen were my own picks, before it answered.
- **Left out on purpose**: Stardust, Rocky Top, Barbara, The Kid In The Bins (the recording is free, the song may not be); ukulele adverts; the first Gymnopédie.
- **Out of the game**: Breezy May, Solitary Bee, Three Kites (thin, one-channel sound), Crinoline Dreams, Cool Vibes, Backbay Lounge, Teddy Bear Waltz (worn), Valsa Branca, Bluebell, Unexpected Gifts.
- **Two more dances** run to a clock at 2.00 s for two bars and are slowed 1 % to the dancers' 2.02 s.
- **Room**: 90 MB at most, streamed. Cover pictures hidden in some downloads are stripped by `make.py`.
- **Rests** (seconds): outdoors 18 to 55, village 5 to 12, shop 4 to 9, café 3 to 8, home 5 to 14; three and a half times that for "now and then", nine times for "rarely". A piece waits 40 minutes, a loved one 20.
Nobody has listened to any of this. The songbook's hearts and crosses are how it gets better.

## Owner's wish: more cosy acoustic and piano (26 December 2026)

Seven more from the measured pool, 67 in all. Guitar and small acoustic: Over the Water, Humans Gather; Fingerlympics (Doctor Turtle); Words (Jason Shaw); Heart of the Old Country (John Bartmann). Piano: Slow Motion, Snowing (Peter Rudenko); Peaceful (Yakov Golman). Dreaming of You (Komiku) was left out: over the 90 MB, and its instruments are not certain.

## Whitecap (26 December 2026)

Two more, 69 in all. On skis, board or skates by day (`scene('slopes')`): Running Waters, Jason Shaw, CC BY 4.0, quick acoustic guitar. On Whitecap on a night with an aurora, by itself: Fresh Air, Kevin MacLeod, CC BY 4.0, a slow piano improvisation; of twelve measured it had the fewest notes a minute, the widest picture and the softest tone. To stay under 90 MB, Words, Last Kiss Goodnight, Long Stroll and Fingerlympics end 30 to 44 seconds earlier.
