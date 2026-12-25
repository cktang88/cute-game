# Ansel's order book

*Plan for the slow story, by shop. Nothing here is built yet.*

**The idea.** Ansel Fenn left in a hurry, with three orders paid for and never made. Finding the order book, and finishing it if you like, takes about ten days. Everyone still believes the note, "I'm sorry. A.F.", was meant for them. The letter at the end still says it was about the kettle. You learn who Ansel was from what people had asked them to make.

**How it behaves**
- Intentions always shows one wish, in your own voice. When the story is over it says "Nothing. A respectable plan.", which you have then earned.
- A step opens the morning after the last one at the earliest. It never expires, and nobody reminds you more than once. All eleven villagers' own stories go on without it.
- Each step checks what you have really done. If you already have the key, the room or the white lavender, the step notices and moves on.
- An order asks for two things about a piece, and the rest is your design. There is no wrong answer, only a different reply.

| Day | The wish, as written | What happens | Good at |
|---|---|---|---|
| 1-2 | **I might see what is under the other notices.** | An hour after your first sale Bettony comes to the stall: "There's a bit of paper on that board with your house on it, pet. Did anybody take it down? They did not." It is Ansel's: *Orders will be late. The book is where the jackdaw can't have it. A.F.* | talk, the board |
| 2-3 | **A jackdaw would want something small.** | The nest that holds the Very Small Key. Dorrit knows it. "Head height, by the river path. I've been hissed at." | find a place |
| 3-4 | **I would like one more room. Something is knocking behind the plaster.** | Whichever room you build first, the builders find a tin with a very small lock. In it is the book: a hundred orders ticked, three not. | open a room |
| 4-5 | **Something with a moonstone, for the end of the pier.** | Osric's order: silver, moonstone, anything that hangs. He had not said what it was for. The next evening it is in the ninth lantern, the damp one, and the light on the water is different. | a piece, a high place, the pier at night |
| 5-6 | **The green stone is inside the hill. I would like to hear it.** | Ansel's note: *It won't come out for being hit.* Play the Grotto's phrase and the great crystal lets go of one piece of jade. | a puzzle |
| 6-7 | **A ring, for nobody.** | Nettle paid for it in buttons. "I never ordered that." It was for Fennimore, on a Thursday he really did pack. Give it to either of them. Whoever gets it knows at once who it was from. | a piece for a person |
| 7-9 | **White lavender. It doesn't grow here. I have a garden.** | The third order has eleven names on it and one line: *for Isolde, with something white, for the Long Evening.* Lavender beside daisies gives snow lavender. | grow something |
| 9 | **A circlet, before the evening.** | Your circlet, with the lavender in it. Whoever you ask has an opinion about Isolde's head. She is told nothing, and knows. | a piece for a person |
| 10 | **Go down to the green when the lanterns are lit.** | The Long Evening, really played: all eleven, music, Tilly standing still for too long and then lifting one arm. You can dance, sit or watch. It ends when you leave. | a place, everybody together |
| 11 | **Put the kettle on.** | Dorrit brings Ansel's letter. You put the kettle on, and it whistles flat. The first neighbour whose order you finished knocks: "I heard it from the gate." They sit in your kitchen and are not told what the note was about, unless you tell them. | the house, the ending |

**What it changes in canon.** Isolde's fifth story step now tells you about an evening you missed. Once the evening can be played, it waits until you have been. Ansel's letter now comes when eight villagers' stories are finished. It would come with step 10 instead, or with those eight, whichever is first. If the letter came early, the kettle step stands without it.

**What I need**
- **Explore:** a jackdaw at the nest that already gives `ks-key`; one jade from the great crystal, once, when the phrase is played with this step open; the ninth lantern able to change its light; lanterns or a string of lights on the green for one evening.
- **House:** a call when a room is built, and a small tin on its floor for you to open; a kettle that can be used and that whistles flat; one chair in the kitchen where a guest can sit.
- **UI:** one card at the top of Intentions for a wish with no person's name on it, for example `registerWish(() => string | null)`.
- **Audio:** one slow waltz for the evening, and the flat whistle.
- **Shop (me):** everything said, the order book, the pieces and their replies, the evening's cast, saving, and a test that plays all ten steps in order, out of order and half done.

**If time is short,** steps 1 to 4 and 11 make a whole story alone: paper, key, tin, one order, kettle. I would build those first.
