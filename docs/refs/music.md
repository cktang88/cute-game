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
