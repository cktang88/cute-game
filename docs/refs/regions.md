# Every region reviewed: many things to do, joined to each other, and to the country

*The owner, 26 December: "Review all regions of the map again, make sure there's many things to do in each region, most of which is connected in that region and then also eventually some connect to the larger world. Each of those regions can also be bigger. Make sure the snow and desert regions aren't just vast whiteness and tanness. Find references for the best stylised yet realistic parts of those worlds. Have you got snowprints." The director owns this file. The plot is in `almanac.md`, the geography in `wide-country.md`; where they differ in size and number of places, this file counts.*

## What the review found
- **The valley** has 16 places, each with something to do since today, but most stand alone: you do it, you smile, it leads nowhere. Only the aqueduct, mill, grotto and stones feed anything else.
- **The six lands** have ten or eleven places each on paper. In each, four to six are "find" places: something to look at, joined to nothing. In walking they would feel like a list.
- **Whitecap and the Amberlands** have as yet no second colour, no inside, no change in the ground, so they would indeed be white and tan.
- **Snow prints: there are none.** Paws leave flat marks on earth paths only. `trample.ts` already remembers the ground round the player and nobody uses it for snow or sand.

## Decisions
1. **Bigger, now, before things are built on it.** The world becomes **1536 m** (WIDE_SIZE 1536). Everything within 240 m of the middle stays exactly where it is; the outer ring is stretched outwards, so that each land has about two and a half times its present room. Sites move with it, ids stay.
2. **Eighteen to twenty places a land** in place of ten or eleven, still one for every 100 to 120 m of road, and something small every 40 m.
3. **Four districts in every land,** each with its own ground, plants, light and colour, seen as different from 200 m away. Never more than 25 seconds of running in one of them without a change in view.
4. **Threads.** Things to do are strung on threads of three to five steps, where the thing got or learnt at one place is what opens, feeds or changes the next. **Four threads in every land: one is the main one (keeper to Work), two stay inside the land, one leads out to the valley or a neighbouring land.** Three places in four are on a thread. The rest are quiet on purpose.
5. **Never a toll.** A thread is noticed by what is seen ("the pump wants a wheel; there was a wheel in the wreck"), has a mark on the map once begun, and can be entered at any step.

## The owner's wishes of 26 December (these come first)
- **"Can we make sandcastles in sand and beaches and skii and snowboard and ice skate in ice and snow w a ski lift."** Sandcastles on the Saltings' beach (house builds them, by hand, the tide has its say). Skis, snowboard, skates and a chairlift at Snow Cross in Whitecap: wide country the ground, play the feel, critters the poses, world snow and ice as materials. Snow Cross opens before the rest of Whitecap. Camera level and calm: the owner gets motion sick.
- **"Can we please have Aurora at night in the snow region." "Not every night just occasionally."** About one night in four in Whitecap, real slow curtains that light the snow, the fur and the lake ice; a low glow over the mountains seen from the valley (world; sounds and music: audio).
- **"Make sure there's lots of stuff to do in every new area, make sure none are wide open bare expanses."** No land opens emptier than the valley, measured with tools/bare.mjs (tester): nothing to do within 40 m, the largest empty circle, at most 25 seconds on foot between new things.

## The valley: threads to add between what is there
| Thread | Steps |
|---|---|
| **Water** | aqueduct gates right > bark boats reach the village fountain > a boat with your message is answered by a neighbour > the mill pond fills, and Tilly's mill has a second stone: finer flour, new breads |
| **Scent** | lavender tied > dried > scent bag for Isolde > she gives the steam-room key > lavender in the Steaming Terraces draws visitors who never come otherwise, each with one thing to say |
| **Birds** | sit still in Hushwood > each bird known drops a feather once > feathers for kites and hats > a kite with an owl's feather flies at night > from up there the six land signs glimmer on the horizon |
| **Songs** | your tune at the Listening Stones > the grotto sings it > the café gramophone and the snail race play it > neighbours hum it |
| **Lamplight** | the caps you leave lit > lantern moths come to them > a moth in a jar lights the Tuesday door and Glimmer's far chamber |
| **Pictures** | draw at Blossom Walk > a drawing of a place given to somebody who can no longer go there > they tell the story of it > its page in the journal is finished |

## The Saltings
*Colour: pearl, sea green, violet flowers, white chalk, rust.* **Districts:** white cliffs and turf; violet marsh with creeks; tide flats that are sea for half the day; dunes and pinewood.
- **Main:** Pell > the light with a gap > the fallen mirror > pearl > jewel > the sea comes in.
- **Low water:** the tide table on the lighthouse door > at low tide walk to the Wreck > its ship's bell and wheel > the wheel mends the Salt Pans' pump > salt > better bread at home, and salt-crystal windows light the pan house.
- **Lantern crabs:** give a light, make them line up > follow the row at night into the Sea Cave under the Needle > cave pool with glowing jellies > sea glass > glass floats, which Marlow has been missing for years.
- **Out:** a bottle with half a map in the dunes > the other half with Dorrit > the cottage with the red door > a letter that is seven years late.
- **Also:** seal rock (they copy what you do), sand yacht, shell sorting for the museum shelf, whale bones as a bench, an oyster lunch, kites in the sea wind, the punt to the reeds (Drowned Wood).

## Elderwood
*Colour: ten greens, gold shafts, red bark, blue mist.* **Districts:** cathedral trunks; fern gorge with a stream; the fallen city; the crowns, a land of their own up in the air.
- **Main:** Hobday's signposts > three blanks on his map > hum a moss-back to the gate > doors by shadow > amber > Root Loom.
- **Up:** a rope kit from the Longest Log > climb the first tower tree > platforms from crown to crown > the squirrels' post, in the air > parcels delivered by gliding > the sloth's lost first map is in an owl's nest.
- **Truffles:** a borrowed pig > truffles > a moss-back likes them > it moves off the Green Well > a well that shows how a place looked seven years ago.
- **Out:** seeds of the Last Tree > planted on the Fallen Giant at home > in some days a tree with a room > pollen for the Bee Walls (Heath).
- **Also:** slow river on a leaf, mushroom organ, the stone hand one can sleep in, fern unrolling at dawn, a fossil stair.

## The Drowned Wood
*Colour: black water that mirrors, lotus pink, lamp orange, silver mist.* **Districts:** lily lagoons; stilt village half under water; reed maze; flooded rice steps.
- **Main:** two ferrymen > carry their words > tune the frogs > heron steps > opal > the Lock lifts.
- **Stilt lights:** each lamp mended lights one house > somebody moves back in > the night market on boats, once six are lit > goods nobody else has.
- **Reeds:** cut reeds > a pipe that plays one frog's note > the bittern answers in the maze > follow the voice to the Chimney > down it, the dry room with a kettle.
- **Out:** rice > sweet rice cakes for Isolde; lotus > jelly; the punt line to the Saltings and, by the old arm, to the lake at home.
- **Also:** dragonfly races, floating lanterns with a wish, eel weir, mirror-water puzzle that only fits upside down, turtles as stepping stones.

## Harrow Heath
*Colour: purple, rust, bilberry red, cloud shadow, silver grass.* **Districts:** heather waves; cotton bog with black pools; tor and boulder field; the leaning beeches in the lee.
- **Main:** Tamsin > a sheep from Tilly's yard > umbrella herding > vanes > garnet > the Harp.
- **Wool:** comb the thistle sheep > spin at the Fold > dye with bilberry, heather, lichen from three districts > weave a blanket, scarf or kite sail > the big sail for the heath yacht > one runs the whole ridge.
- **Honey:** follow a bee from bloom to bloom > the Bee Walls > mend a skep > heather honey > the bees swarm to a tree at home (Old Mother), if asked politely.
- **Out:** cairns lit one after another as beacons from the Tor > the last one is Kite Overlook > the valley answers.
- **Also:** echo valley, a stone circle that is a sheep joke, will-o'-wisps in the bog that are glow-worms, rain that can be seen coming, the shepherd's chair that fits everybody.

## The Amberlands: not tan
*Colour: brick red, rose, cream and violet bands, turquoise water, gold grass, dark green fig shade, cobalt evening.* Look: Zhangye and Bryce (banded hills), Antelope Canyon (light inside rock), Cappadocia (houses in cones), Pamukkale (pools), an Andalusian orchard. Of games: Sandrock's leaning red slabs, Sable's one clear colour a district.
**Districts:**
1. **Gold grass** with single umbrella trees and termite towers. The grass moves; larks.
2. **The painted canyon:** narrow, cool, striped, light falling in blades, a stream in the bottom, swallows' nests, ferns at the seeps.
3. **The cone village:** potters' houses dug into rock cones, coloured doors, washing lines, pigeon lofts, stairs inside, roof gardens. Doors open; there are rooms.
4. **Hot pools and orchards:** turquoise terraces, steam, figs, almonds in flower, water channels that one can open.
- **Main:** Umber > raw pots > ember fox > light down the canyon > fire opal > the Kiln breathes.
- **Clay:** three clays from three districts > throw > glaze from ash, copper and salt (Saltings) > the cup is used in your tearoom, and guests say so.
- **Channels:** find the spring > open the sluices in order > orchard greens before one's eyes > figs and shade > the pigeons come back to the lofts > they carry post.
- **Out:** the giant fox's eye is a window > from inside one sees six lights in the country > the unlit ones are the Works still asleep.
- **Also:** canyon ride in a rail cart, shadow theatre at evening, cooking in hot ground, a door that is painted on (and one that is not), cricket orchestra, stars in the pools at night.
**Never:** a plain of one colour, dunes for the sake of dunes, brown fog.

## Whitecap: not white
*Colour: snow is never white: lilac and blue in shade, apricot in low sun, green where ice is old; black firs, red cabins, lamp gold, rowan berries, hot springs in copper and turquoise, northern lights.* Look: Hokkaido's Blue Pond and snow monkeys' springs, Hallstatt, Lapland's loaded firs, Iceland's ice caves and black sand. Of games: Roki's lilac shadows, black trunks and warm windows; Praey for the Gods only for wind. **At most half of any picture may be snow.**
**Districts:**
1. **Loaded firs:** dark trunks, blue shade, animal tracks, branches that drop their snow when touched, red rowan and juniper.
2. **The warm valley:** hot springs keep it free of snow: moss, steam, copper-coloured stone, winter flowers, a bath with snow falling on one's head.
3. **The blue ice:** frozen falls, crevasse with bridges, rooms of green and violet light, things frozen in the walls (a teapot, somebody's hat).
4. **The high ridge:** bare black rock, wind-carved snow, prayer-flag lines, the Orrery; above it, stars.
And a **snowed-in hamlet** of five red cabins at Snow Cross: chimneys, lit windows, wood stacks, a lane dug between drifts, a bakery hatch.
- **Main:** Edda > keep her fire > owlets > ice maps on the sky > sapphire > the Orrery.
- **Tracks:** follow prints: hare, fox, something with very large feet > where they cross, a burrow, a feather, a lost mitten > owner of the mittens is a whole family > the very large feet are Edda's slippers.
- **Dig out:** shovel the lane > chimneys > a door > behind it the ski hut > skis and sledge > the Long Slide, three ways down > the frozen tarn, skating figures that stay drawn in the ice until it snows.
- **Warm:** wood from the firs > the Hot Cabin > thaw what the ice holds, one thing a visit > each has an owner in the valley (Wick's first clock hand, Osric's hat).
- **Out:** ice from the tarn > iced drinks all summer in your café; snow roses to the garden; after the Orrery the heath's bog fills and Veil Falls grows.
- **Also:** build a snow person (it stays, and gets a neighbour), snow lantern lane at dusk, icicle chimes, fishing through ice, an avalanche dog on holiday, frost flowers at sunrise.
**Snow as a material:** real relief, not a colour.
- **Prints and trails.** The ground sinks under everybody who walks: hero's paws as single prints when walking, a furrow in deep drifts, neighbours, creatures, sledge, skis, falling branches, thrown snowballs. Raised rim, blue inside, sparkle lost where trodden. They stay for the visit within about 60 m, and fill slowly when it snows. Tracks of animals who are not there now are part of the land (the thread above).
- Same ground memory for **wet sand** (prints fill with water and vanish with the tide), **dry sand, mud and ash** (ember foxes' prints glow for a moment), and dew on grass at dawn.
- Depth: crust, powder and ice walk, sound and look different; snow lies on hats, roofs, fences and the hero's back, and is shaken off.
- Light: subsurface blue in hollows, long shadows, glitter that is fine and rare; breath in the cold.

## Who does what, and when
The bug pass and the cliffs come first; ground may go on meanwhile.
1. **wide country:** 1536 m now, sites stretched, new sites from this page, four districts a land in the soil and colour maps, relief for snow and sand from `trample.ts` (longer memory: a second, coarser window of about 64 m).
2. **critters:** gait-true prints for hero, neighbours and creatures into that memory; shaking off snow; breath.
3. **explore, activities, gather, shop, flora, audio, ui, fishing:** after the bug pass, land by land in the known order, **thread by thread**: a thread is finished when it can be played from its first step to its last; no single stops before the land's four threads stand.
4. **Every session with a place in the valley:** its step of the valley threads, after the bug pass.

## Judged, for every land
- A blind player spends thirty minutes there: names at least twelve things done, tells which led to which, and has two they want to go back for.
- Ten pictures from random spots, shown small and in grey: which district is it? Eight right.
- Colour count: no picture of Whitecap more than half snow, none of the Amberlands more than half one hue.
- Walk any road for two minutes: at least one new thing each 25 seconds.
