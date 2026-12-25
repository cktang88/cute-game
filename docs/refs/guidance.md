# Knowing where to go and what to do

*From the owner, after playing: "A lot of the quests don't have clear start points. I just wander around and never hit any quest start points. Maybe a message or inbox that tells you where to go, or points on the minimap. You should also be able to mark points on the minimap. And at the waterwheel or whatever it is super not obvious what to do."*

This replaces every older rule that says no markers, no tasks, no lists. The writing stays as warm and dry as it is; it is now also **plain**. Being lost on purpose is lovely. Being lost because the game kept quiet is a fault.

Shared state: `src/core/leads.ts` (`leads.add / list / now / follow / watch / read`, event `'lead'`), setting `settings.guide` = `full` (default), `light`, `off`.

## 1. You are told (start points)
- **Letters.** A letterbox at your gate with a flag that goes up, and a letters page in the field notes (key and button on screen, with a number when something is unread). A letter that arrives also slides in on screen for a few seconds: who, and one line. One key opens it.
- The first letter comes as soon as the workbox is done with, and there is **never a moment without at least one thing to do that the player knows of**. One new letter a morning at most, the main story first.
- Every letter says, in the neighbour's voice, **who, what is wrong, where, and the first thing to do**: "The footbridge below the ferry is out again. Come and stand on what is left of it. Marlow." Never only a mood.
- Somebody with something to start has a small folded letter floating over their head, seen from about 25 m. Walking up to them and talking starts it as well; the letter is not required.
- Finding a broken thing by yourself also starts it: at the site, the lead opens.

## 2. You can find it (maps)
- The followed lead stands on the corner map and the big map: a point, or a soft circle where searching is the fun. Outside the corner map's edge it sits on the rim with an arrow and the metres.
- Other leads: small, quieter marks. New ones look different from those under way.
- In the world: a soft column of light with drifting petals at the spot, fading out within 12 m, never through a wall of the house. Only for the followed one.
- On screen under the day: the followed lead, one line, its current step in plain words, and the metres. A key walks through the leads. Clicking opens its page.
- **Your own marks.** Click anywhere on the big map to put a pin: six little pictures (gem, flower, fish, star, house, question), a name if you like, up to 24. They show on the corner map. One can be chosen to be followed like a lead. One key drops a pin where you stand. Click it again to move, rename or remove it.

## 3. You know what to do there (the site)
At every work and puzzle, a player who has read nothing must do the first right thing **within 30 seconds**, and never be stuck for more than about two minutes.
1. **Arriving:** the camera looks at the broken part for about two seconds (once), and the lead opens.
2. **Steps:** the line on screen says exactly what to do, with a count: "Clear the branches from the wheel, 1 of 3". Verb first, no riddles. Riddles belong to extras.
3. **What can be used can be seen:** a slow warm shimmer on every part that can be handled now, from 15 m, and prompts that say the act and the thing ("Pull the branch loose"). What cannot be used yet says why, and where to get what is missing, and the map mark goes there.
4. **Every act answers:** a sound, a movement, and something in the whole that is visibly nearer to working.
5. **Stuck:** 45 s without progress, the neighbour there (or the player's own thought) says the next step in other words. 90 s: the next part is lit strongly and the camera glances at it. After three minutes: "Shall I?" from the neighbour, who does that one step with you. Never a failure.
6. **Done:** the camera shows what changed, the person says what it means, the next lead is announced.

## 4. How much
Settings: Guidance. *Full* is all of this. *Light:* letters, maps, journal; no light in the world, no shimmer, no hints unless asked. *Off:* letters and journal only.

## Who
- **shop (lead for the content):** `leads.add` for every work, Ansel's three orders, the kettle, the café, the garden's first day, each neighbour's wish; letters; the order they come in; what the neighbour at the site says. Steps come from `mending.step`, agreed with explore.
- **ui:** letters page, arrival card, line on screen, number on the button, settings, first-time words.
- **explore:** marks on both maps, own pins, light column, letterbox at the gate, shimmer, arrival look, stuck timer (one helper for all sites, in mend.ts), and going through **every** existing puzzle with section 3.
- **critters:** the letter over the head; a neighbour who goes to the site and points. **audio:** a letter's sound, a step done. **gather, cafe, house:** use the same steps and shimmer; register your own leads.

## Judge
A new player from an empty save, nothing explained, pictures and prompts only. In the first 30 game minutes: knows at every pause what they could do next (asked five times); has started three leads; first right act at the footbridge and the wheel within 30 s of arriving; no stretch above two minutes without progress they can name; has put one own pin. Pass: clarity 9. Then a second player with *light*: 7.
