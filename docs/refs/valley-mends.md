# The valley mends

*Direction for the plot, from the owner: quests are about helping people (mills, waterwheels, bridges, somebody lost), puzzles make the world better, and all of it advances one story. No endless fetch quests. Owned by the director; shop writes it, explore builds it.*

## The idea
Seven years ago a wet spring broke a handful of things in one week: the footbridge, the wheel, the mill, the water, the lamps. None was hard to mend. Each has stayed broken because **somebody thinks it was their fault and somebody else thinks they are not forgiven**, and in Mosswick you do not bring that up. That is why there has been no Long Evening since, and it is the same mistake as Ansel's note: "I'm sorry. A.F.", which everybody believes was meant for them.

So mending a thing always brings two people back into speaking distance. When enough of it works, the Evening is possible again, and the player has *made* it possible. Ansel's order book stays as it is: the orders are the private half of the story, the mending is the public half, and they take turns.

## Rules for every quest and every puzzle
1. **A person first.** You see the trouble in somebody's day before anybody asks (Dorrit walking the long way round, Tilly sweeping a clean floor).
2. **Never "bring me five".** The work is finding out what is wrong, and then doing one satisfying thing with your hands: turning, hanging, fitting, lifting, tuning. Materials are few, and are things you would have anyway.
3. **The world is different afterwards, for good.** You can see it from far off, hear it, use it, and people's days change because of it.
4. **It says something new about the plot:** why it stopped, who has been sorry about it, what Ansel did.
5. **It opens the next thing**, by cause and effect and not by a locked gate.
6. A puzzle that changes nothing for anybody is given a reason or taken out.
7. No timers, no failing. **Always clear where to go and what to do: docs/refs/guidance.md** (the owner's word; it replaces the older rule against markers and tasks). Order is loose: whoever has already done a thing is noticed.
8. Money matters: the bigger works are paid for partly from the player's purse, and the whole village chips in what it can. It is the reason to sell jewelry in the middle of the game.

## The chain
| Day | Work | Whose trouble | What you do | What is different for good | What it tells you, and opens |
|---|---|---|---|---|---|
| 1-3 | `footbridge` | Dorrit walks an extra mile with the post. Marlow, ferryman, grumbled about bridges the week it went, and thinks nobody dared to mend it because of him. | Find the lost planks along the river where the water left them, float or carry them back, lay them in an order that bears weight. Marlow ties the last knot himself. | A short way across the river. Post comes in the morning. Marlow sits on it. | He says who built it: Ansel. On the last plank, two sets of initials. |
| 3-5 | `wheel` | The gardens are dry and Nettle's seedlings with them; she has told everybody it is the soil. | Free the wheel, clear the race, and find the bearing gone. A wheel like this turns on a jewel: **cut one at your own bench.** Ansel did, once. | The wheel turns, day and night. Water runs in channels through the village and to your own beds: a row by the channel waters itself. | The old bearing was taken out on purpose, to be recut, and never came back: it is one line in the order book. |
| 4-6 | `fountain` | Wick wrote "cause unknown, possibly a frog". Sable signed it. Neither has slept well. | The aqueduct's three sluices, as now, only worth opening once the wheel lifts the water. | The river runs along its shelf, the dry garden blooms, the village fountain plays, washing is done there, children's boats, birds. | Why the water was shut off: somebody was asked to do it, for one evening, and never told to turn it back. |
| 5-7 | `mill` | No flour, so no bread, so Bettony makes only jam, and Tilly has been pretending there is no wind. | Hang four mended sails (cloth from Isolde's ballroom curtains) and set the vanes to the wind by watching the grass. | The sails turn on the skyline from everywhere. Bread every morning, the smell of it, a table outside Bettony's, your own loaf. | Tilly was waiting for somebody at the last Evening. |
| 7-8 | `lost` | Barnaby has not come home, and there is mist. | A search in the evening: his kettle still warm, pages of a poem caught on branches (each one says where he went next), one voice from far off, the mended bridge and lit windows as landmarks. He is under the Fallen Giant with a turned foot, embarrassed. **Walk him home** at his pace, holding the lantern, talking. | He is home, and there is a bench where you found him. The poem has a second verse. People now leave a light in the window. | There used to be a bell for mist, and lamps. Everybody hears themselves say so. |
| 8-10 | `bell` | Wick's clock is seven minutes slow and he knows. He stopped the belfry on the last Evening so that it would last longer. | True time from the ninth stone of the sundial, true pitch from the Listening Stones, then hang the bell and set it going. | The hours ring over the valley; on misty evenings it rings slowly, and wild creatures and villagers come home by it. | The clock stopped at the minute Isolde did not dance. |
| 9-12 | `lamps` | Osric lights the pier because it is the only place still with lamps. | Lane by lane: glass from the Grotto (the phrase), light from Lamplight Hollow (the drums: the fireflies follow you home). The player lights each lane by walking it with Osric. | **Each lane is lit every night from then on.** Nights along it are brighter, warmer, with moths, and with people out walking. | He admits what the ninth lantern is for. The green is the last place dark. |
| 12-14 | `evening` | Isolde, and everybody. | The circlet, and going down to the green. | As now, only made of what you mended: bread on the table, the fountain, the bell holding its tongue, lamps, music. Whoever you helped says so by being there. | Then the kettle, in your kitchen. |

After it, the valley carries on: because the bridge, the lamps and the mill work, **people come**. A visitor arrives every few days by the new ways in, stays at the inn, buys, and brings one small trouble of their own, always about a person. The player can pay for improvements with a purpose (a second table at Bettony's, a boat for Marlow, a stove for the inn, a school for ducks).

**Puzzles that already exist and what they are for:** aqueduct = water; grotto = lamp glass and the jade; stones = the bell's pitch; sundial = the clock; drums = light for the lanes; chess = Sable, whose signature releases the village money for the wheel (she has been losing on purpose, for company). The night trail and mossy statue may stay as small wonders.

## Who does what
- **Shared:** `src/core/valley.ts`: `valley.has / mend / undo / watch`. A `watch` sets the state; `fresh` means play the ceremony. Every work must be able to be undone (developer mode).
- **shop** (lead): the words, the steps and Intentions, who knows what when, routines that change, money, the search for Barnaby's dialogue, the visitors; play test of the whole chain in order, out of order and half done. Writing stays at the level the critics gave 9.
- **explore:** broken and mended state of each thing and its hands-on mending, the trail of the search, lamps per lane, the bell, bread table and fountain life.
- **gather:** channel-watered rows, bread and flour, the jewel bearing's stone. **critters:** walking somebody home, carrying a plank, hanging a sail, limping, the people on the bridge. **world:** lamps lit per lane at night, mist on the search evening. **ui:** Intentions, a page in the journal showing the valley with what works again, the bell and the wheel as sounds.

## Settled by shop: facts the works must keep, and what is needed
**Facts already said in the game, which change details of the table:**
- *Footbridge:* a separate, older bridge than the road bridge. Ansel built it and Marlow held the other end. It went seven years ago in a wet spring. Dorrit thinks she broke it by running; Marlow thinks it was left down because of what he said. It was the flood.
- *Wheel:* Nettle kicked it on the last Evening because it squeaked, and it stopped. Bettony thinks her damson peelings killed Nettle's bed. Ansel had taken the bearing out that night to recut it. The order book's back cover says so.
- *Fountain:* Sable asked Wick to shut the sluices for one evening, because it splashed the dancers. Nobody told him to turn it back. He wrote "possibly a frog" and she signed it, knowing.
- *Mill:* Tilly already grinds, and Osric fetches a loaf at six. So it turns on two sails of four, enough for one small loaf, and she tells people there is no wind.
- *Bell:* the clock is seven minutes slow for Wick's late partner Ivo, so mending must not correct it. It has drifted past nine. True time from the sundial lets Wick set it back to exactly Ivo's seven. The bell itself is what fell silent.

**Needed:**
- *explore:* fountain, as the wheel (steps, `mending.wait`, a clear standing place for two people in front). Mill, bell and lamps the same. For `lost`: where each page is found, and the bench.
- *gather:* rows by the channel that water themselves; bread and flour as items.
- *critters:* a limp, walking beside somebody slowly, holding a lantern out, hanging cloth.
- *ui:* a way to open the order book from the journal at any time (`openBook(ctx)` in `src/shop/ansel.ts`).

**Built in shop** (`src/shop/works.ts`, words in `people/works.ts`): footbridge and wheel.

## How it is judged
A fresh player with no notes, after ten days: Can you say what the story is about in one sentence? For each work: whom did it help, and what is different? Did anything feel like an errand? Pass = every work named with its person, nothing called an errand, story 9, pace 8.
