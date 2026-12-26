# UI and audio
**In:** title, HUD, bag, field notes (herbarium, minerals, places, neighbours, keepsakes, intentions), dialogue with printed portraits, discovery labels, toasts, pause, settings, hints, loading; keyboard, mouse, gamepad and touch; all sound synthesised (every `Sfx`, voices by seed, ambience by place and hour, generative music).
**Idea:** matchbox labels. Flat inks on sage paper, cut edges, lino pictures, panels that slide out of a sleeve, a flame as the marker.

## For other streams
- Tokens and shared classes are listed at the top of `src/ui/theme.css`. Use px and %, never vw/vh: `#ui` is zoomed as a whole for screen size and text size.
- Prefix your own class names. A plain `.note` or `.card` will meet somebody else's.
- From `src/ui/index.ts`: `registerItemAction` (bag buttons), `registerPerson` (neighbours page and portraits), `uiIcon`, `labelArt`, `portrait`.
- In dialogue, `*word*` is emphasis. It is not parsed anywhere else.
- `src/core/settings.ts`: `settings`, `onSettings`. Respect `settings.reducedMotion`.
- `addMenu` only shows the key; bind it yourself. `audio.fire = true` while a fire is near.
- Item pictures are printed from the model by `src/core/linocut.ts`: camera angle, inks, white lines and highlight are chosen automatically. Fix a bad angle in `VIEW`, a too-pale stone in `TINT`. `icon()` took about 0.3 to 0.6 s each in the software-rendered test browser (not timed on a real graphics card), so fill long lists with `lazyIcon` from `src/ui/journal.ts`.
- `node tools/uitest.mjs` plays the interface with real keys. `node tools/audio.mjs [sfx|voice|tuning|ambience|music]` renders sound offline and flags clipping, harshness, DC and tuning.

- **Developer mode** (Settings, Behind the curtain; its own save, `DEV_SAVE`). G opens the panel, `/` goes to the search box. `dev(...)` from `src/core/dev.ts` puts your buttons in it; an entry with the same group and label as one in `src/ui/dev/entries.ts` replaces that one. `node tools/devtest.mjs [words]` presses every action and fails on any error, `--part 1/3` splits it. `node tools/devui.mjs` (after a build) goes in and out of the mode in a plain page, a sandboxed frame and on a phone.
- `src/core/store.ts` instead of `localStorage`: it also works where a page may keep nothing. `save.peek(slice)` and `save.put(slice, data)` read and set one slice live.
- Sounds of things that run: `soundAt('wheel' | 'channel' | 'mill' | 'fountain', points, on, beat)` from `src/ui/index.ts`. `audio.play('bell', { at })` carries over the valley; once `valley.has('bell')` it strikes on the hour by itself.
- Field notes, Mended (`src/ui/mended.ts`): where each stamp stands (`AT`) and its sentence (`NOW`). It appears with the first thing mended.

- Panels: whatever you open scrolls by itself, with a fade where there is more. Put the button that finishes the job in a `.pin` element at the end and it stays in view. `keys` on the panel spec sees each key press first. `registerErrands` lists things in Intentions.
- `node tools/layout.mjs` opens 38 panel states at five window sizes with a full bag, and fails if anything cannot be reached by wheel or Tab, or if a main button starts hidden. Run it after changing a panel; add new panels to `PANELS`. It includes talking with three long answers (card under 42% of the height, nothing over the portrait), the gift picker, a vase, photographs and the controls of decorating (which are not a panel: `tools()` in `src/ui/index.ts` gives them Tab and Enter). Not in it: placing furniture from the keyboard, which cannot be done.

## Needs
- Shop: the notice board prints `*remark*` with its asterisks; use plain words there or an `<em>`.
- New item lists: use `lazyIcon` from `src/ui/journal.ts`.
- New villagers need a drawing in `src/ui/faces.ts`; without one they get the older printed portrait.
- Gather: lavender and bluebell read as clumps at icon size; the crossed flowers differ from their parents only by colour.

## Judge
Seven rounds, fresh judge each time; rounds 4 to 7 beside Spiritfarer, Strange Horticulture, Metaphor, Persona 5, Hades II and Tiny Glade. **Not a pass.**

| | light | density | silhouette | material | colour | style |
|---|---|---|---|---|---|---|
| Round 4 | 7 | 6.5 | 7 | 6.5 | 8 | 7 |
| Round 5 (best) | 7.5 | 7 | 7 | 7 | 8.5 | 7.5 |
| Round 6 | 7 | 6 | 6 | 6 | 7.5 | 7 |
| Round 7 (latest) | 7 | 6 | 7 | 6 | 8 | 7 |

Round 6 judged the pen-drawn shelves and had one automatic fail (moonstone). Then every item and portrait became a linocut (`src/core/linocut.ts`). A side by side against the old pictures preferred the prints, 5.8 to 5.0; that judge could guess which was older. Round 7 judged the shipped prints: no automatic fail, and it would keep the title. Rounds 1 to 3 used other categories.

**After round 7:** portraits are now drawn by hand (`src/ui/faces.ts`: twelve faces, six moods each) and gems are cut stones (`src/core/cutstone.ts`). Neither has been through a full round, so the table is unchanged.
- Three portraits against the old ones, side by side, unlabelled: the drawings won all three, about 7 to 3.5; moods misread fell from 11 of 18 to none (the brief had shown that judge the mood names).
- The full cast, fresh judge: appeal 6.5, mood 7.5, craft 5, variety 5.5, fit with the interface 8.5, adult 5.5. "Do not ship as is." Blush off the face, brows over hats, ghost eye lines, cropped props and loose paws were corrected afterwards; **the corrections have not been judged.** Still true: all twelve share one set of expressions, and bodies do not change pose with the mood.
- A spoken line too long for its card scrolls; a tap or Space pages it down first, and the answers wait until its end has been on screen (`reached()` in `dialogue.ts`).
- Sliders: `slide()` in `index.ts` moves any range input a step per arrow (ten with Shift) and sends `change` when the key comes up; a panel must not redraw its slider on `change`. Escape closes from any field. The layout test checks both, that every control has a name, that picture tabs show their word on focus, and that notices, prompt, hint and menu keep apart.
- `registerWish(() => { text, quiet? } | null)` in `registry.ts` is the slow story's one line, first in Intentions, on a night label with a lit window's sun; `quiet` sets it as a margin note. No name, face, tick or progress, by agreement with shop.
- `ctx.audio.play('kettle', { at })` is the flat whistle (about 4.5 s). `ctx.audio.evening(true)` plays the slow waltz round and round until `evening(false)`.
- Puzzle sounds: `set` (a mechanism takes the move), `nearer` (right; raise `pitch` each time), `amiss` (falls back), `solved`. Not yet used by any puzzle.
- The pause page shows the player as a label: `journal.self(look, mood)` borrows the drawing of that species and takes the coat, hat, scarf, glasses, bag and necklace from `ctx.player.look`. A name can be typed on it (`journal.me`, kept in the save; nobody says it yet).
- Sable (slow blink), Wick (reads the watch) and Barnaby (puffs up) have an expression of their own, mood `'own'`, picked by words in the line (`ownMood` in `faces.ts`). It holds still with reduced motion.
- Moonstone has a crescent and a star, sun opal a sun and flecks, jade a red cord; sun opal now prints orange in jewellery. None of these four has been judged.

**Still open, worst first (round 7):** page bodies are plain below the header (intentions, settings, half-empty shelves); some items read poorly (poem, button); bottom rows fade through their captions. The judge's advice: draw the portraits by hand in the title mascot's style.

**Not checked:** a real gamepad, a real phone, and anybody listening to the sound (levels, spectra and tuning are measured only; not compared with reference recordings).
- First-time hints (`Hud.hints`): each goes for good once the thing is done, showing or not, or after three ten-second showings; kept in `mosswick-hints`, cleared by New game. Held by uitest.
- `ctx.ui.toast(msg, { title, icon: itemId })` is the larger notice for something learnt, with its picture. Forms and patterns use it; `S.untried` marks them New at the bench until chosen.

**Letters and leads (docs/refs/guidance.md), `src/ui/letters.ts`:**
- Everything comes from `leads` in `src/core/leads.ts`; a stream only calls `leads.add`. `who` as in the portraits gives the stamp; `title` about 24 characters; `step.text` verb first, about 34.
- L opens the letter that has just come, or the newest unopened. N (LB on a gamepad) walks through the leads. Both are free again inside panels and while decorating.
- The line under the day keeps out of the fading in Full, fades with the rest in Light, and is gone in Off, as are the arrival cards. The number on the Letters button stays in all three.
- "Show on the map" sends the event `map:show`; explore opens the big map there. A place sign and an arriving letter take turns.
- Developer mode, group Leads (`src/ui/dev/leads.ts`): two invented leads, and every real one by itself.

**Orders** (`src/ui/orders.ts`): Ansel's book from `registerOrders`, checked against shop's data at all ten story steps. **Controls** (`openControls`): three pages, keyboard, gamepad, touch; gust lines appear once `player.gusts` exists.

**Home and back** (`src/ui/homeward.ts`): hold B 1.2 s (LB, or the house button) for one's own door, again at home the same day to return once; a tap decorates at home. Its key listener runs before the decorating mode's. The umbrella is critters' `act('lift')` and `act('land')`; one lands on the path, facing the house.

**Songbook** (`src/ui/songpage.ts`, data from `src/ui/audio/songs.ts`), **Fish** (`src/ui/fishpage.ts`, data from `src/fish/log.ts`; pictures are trimmed so that their width is the length). The Songbook lists all pieces from the start, in a fixed order. Late tabs (fish, mended, orders) appear with the first entry. From eight tabs on, names stand under the icons; on small screens only the open tab has its name.

**Replies** in a talk count only after 0.4 s, four frames, and once E and Space are up. **Dates** are written with `dated(day)` from `dom.ts`.

**`tools/play.mjs`** plays by keys and pictures only, time passing only while one acts: for fresh players who must not see the code.

**Move house** (`openHomes` in `src/house/homes.ts`): button in the bar, H (also closes it; explore's "Shall I?" card has the H while it is up; works from decorating), first line under Carry on in the pause menu.

**The bar** holds seven at most, each with one short word under its picture ("Move house" for the four homes, since "Houses" was not understood) (map, home, bag, letters, field notes, homes, pause); anything further goes into the field notes or the pause menu. Upright phones: a column under the corner map, without the map button.

**The map's page** (`src/explore/map.ts` from `openMap` to `draw`, and `map.css`; agreed with explore, who keeps marks, state, discovery, corner map and painting). Sizes come from `HALF` only. "Go there now" on every place known, "Places I know" as a list, other ways of travelling named only when known and true. Zoomed far out (`.far`) the names go. Waiting: explore's `sheets()` per land, world's `landAt` and list of lands, the six signs as SVG.

**Small maps** (`miniMap` in `labels.ts`): the valley print spans the valley, not the world (`onPrint`); for a spot over the rim there is a wide print with only that land coloured.

**Lands** (`src/ui/landpage.ts`): a tab from the first of the six lands stood in (`landAt`, well inside, not on the border); the first time, a sign with the land's own label (`land-<id>` in `labels.ts`). `registerLandNote(id => ({ title, text }) | null)` lets any stream add a line to a land's page. Nothing is promised there about lands not yet seen. A land's old mark (`signPath`) stands on its page only once learnt, with its name and no word on how it is read.

**Trays** (shop's `trayPage`, fetched after start because the shop imports the journal): a tab from the first piece made. `giveBack()` returns the jewelry stage before any redraw and on closing; `.traypage` in ui.css fits it to phones.

**Fresh player, guidance full** (27 minutes, build of 25 December): clarity 7, wanting to go on 9; of five stops one written on time. Since then: prompts that want holding say **Hold**, and say it louder after a short press; toasts draw `*words*` in italics; a lead inside the house says "Here, indoors". `Step.short` in `src/core/leads.ts` (`'75 petals short. The stall, a notice, or Fennimore.'`): such a lead is never picked for the player and steps down when it gets out of reach; the card and the letter show the words. `node tools/marktest.mjs [sites|story] [ids]` walks to every live mark from four sides and wants a prompt within 2 m.

**The map of the wide country** (`src/ui/widemap.ts`, only with `?wide`): white paper over 1024 m; roads, water and land colours come up where the fog has been lifted, each land's name once it has been reached, a badge for every place out there one has seen, with "Go there now". The painting is a plain wash until explore's `sheets()` lie on top. **One Thursday**: `registerNights` in `registry.ts`, drawn on the Lands page. The Saltings have two lines, before and after `work-tide`.

**Searches** (`src/core/leads.ts`, `Spot.look`): a spot with `r` says what to look for (`say`, 60 letters), shows an item's picture (`item`) and knows the real place (`at`). After 30 s inside the ring the spot draws in, after 90 s it is the place; whatever reads `spot` follows. Riddles (`site.ts`, `riddle` and `look`) keep their own hints. `y` on a spot gives "Above you". Held by `node tools/looks.mjs`.

**Honest prompts**: `tells()` on an Interactable shows its words without a key. `node tools/honest.mjs [world|house] [--from chapter]` walks up to everything, does what the prompt says and wants an answer.

**Storm** (`node tools/storm.mjs pairs|keys|ways|shown|wild|text|prompt|touch`, `--seed --n --size --scale --only --shots`): every panel from every other, all keys in all panels, everything the Controls page promises, random runs, overflow, prompts against everything they could hide under. The list of panels is `tools/panels.mjs`; a new panel goes in there. **Gamepad** buttons become keys for the camera, decorating and the ring in `src/ui/padkeys.ts`.

**Second fresh player** (30 minutes, build of 26 December, 03:30): clarity 7, wanting to go on 9; none of five stops on time, three late notes. `tools/play.mjs serve <port> 3,8,14,20,27` now stops at those minutes and asks.

## The loading screen (src/load)
`scene.js` draws the picture (no files, one small SVG per piece), `run.js` drives it, `load.css`, `fonts.css` (made by `make-fonts.sh`) and `tips.json` are put into index.html by vite.config.ts. 27 KB zipped, stands about 0.1 s after the page itself. main.ts calls `__load.before(step)` and `after(step)`; `COMES` in run.js says what each step of the setup brings and what it is called. The flowers along the bank are the measure: weighted by the real time of each step, after the first visit by this machine's own times (`mosswick-load`). **A new tip**: one line in tips.json, `if` in the words described in `holds()`, `src` the line of code that proves it. Test: `node tools/loadtest.mjs [folder for pictures]`.
