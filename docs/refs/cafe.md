# The café

*Owner's request: "let the player open a café which can sell baked goods and coffee and matcha; have a full sim for people that wanna use the espresso machine and do latte art, but also an automated way if you hire another villager." Owned by the cafe stream.*

## What it is
The old tearoom on the green in Mosswick, shut since the last Long Evening (docs/refs/valley-mends.md). Buy the lease, clear it, choose its look, open when you feel like it. Coffee and matcha work as soon as it is yours; **bread and pastry begin when Tilly's mill turns** (`valley.watch('mill')`). It is the place where the people you brought back into speaking distance sit down together, so who sits with whom changes with the story.
Three honest ways to run it, changed at any time, none of them a punishment:
1. **By hand, all of it.** The full craft below.
2. **By hand, the parts you like.** Any step can be handed to "just make it": a good, plain cup.
3. **Hire a neighbour.** They open, make, sell and tidy, with you there or not. Takings are a little under your own, in the till each evening, with a two-line note about the day.

## The craft (must feel wonderful, like the jewelry bench, which critics gave 9)
Real gestures, real physics, compressed time, readable by eye and ear without a tutorial. One cup by hand takes 40 to 70 seconds. No failure: a bad shot is a drinkable, funny cup.
- **Espresso:** choose beans and roast; grind (finer is slower), dose, level, tamp by pressure, lock the handle with a turn, pull. Flow answers to grind, dose and tamp: drops, then a honey-coloured tail, then blonding; you stop it. Crema forms. Taste follows from what you did (sour, sweet, bitter) in words, never as a score.
- **Milk:** oat and hazelnut (in a valley where animals are the neighbours, nobody asks about other kinds). Tip in or deep, stretch then whirl; hiss turns to a paper-tearing whisper to a low hum; gloss shows when it is right.
- **Latte art: the showpiece.** A real little fluid simulation on the cup's surface (ping-pong velocity and dye textures, or marbling by exact deformation), poured with the pointer: height makes it sink or float, tilt and flow set the width, wiggle makes ripples, a last pull through makes the heart, tulip, rosetta, swan. Anything can be drawn. The cup in the customer's hand shows YOUR pattern, and it can be photographed and hung on the wall.
- **Matcha:** sift, water at the right heat, whisk in quick M strokes until fine foam; thick or thin; then the same surface for latte art, in green.
- **Baking:** few recipes, deep ones: loaf, buns, croissant (fold and turn, see the layers), tart with your own orchard fruit, one cake of your own design. Mix, knead (dough that answers to the hand), shape, prove while you do other things, watch the colour rise through the oven door. Bread is proud of its crust.
- Ingredients come from the valley: coffee in the greenhouse, tea bushes on the Steaming Terraces, wheat and flour from the mill, fruit, honey, hazelnuts, mushrooms, edible flowers. Growing something better changes the cup.

## The place
Counter, machine, grinder, oven, pastry case, six to twelve seats, terrace on the green. Every piece replaceable from the house's furniture, walls, floors, name on the sign, cups you choose. Brass, steam, wet stone, crumbs, morning light through the window, fogged glass in the evening. Interior light at the level of the best rooms.
Regulars have an order that says something about them and changes as their story does. Two people who had not spoken take the same table. Wants are read from the person, not from a bubble with an icon. Nobody storms out, no timer bars: they read, chat, look at the pastries.

## Hiring
Three or four neighbours could do it, and each makes it a different café: one pours swans and is rude about sugar, one bakes and burns nothing and cannot make change, one sells anything and drinks the stock. Learn who by offering a trial morning. They have days off, opinions about the menu, and get better. You set the menu and the hours. shop writes the voices.

## Money
Steady, smaller than one fine jewel, larger than fruit: a pleasant evening's income, never the best thing to grind. It gives petals something to do (machine, ovens, chairs, second cup set). Agree with shop, who owns the economy and is slowing jewel money down.

## References to study first (put links and measurements here)
Real café practice: espresso extraction and channelling, milk texturing, latte art pours seen from above in slow motion, chasen whisking, lamination. Fluid methods: Jos Stam's stable fluids, mathematical marbling (Lu, Jaffer and others). Games: Coffee Talk (latte art and talk), Espresso Tycoon, Barista Simulator, Cooking Mama by contrast, Venba, Lemon Cake, PowerWash Simulator for satisfaction, Animal Crossing's Roost for quiet. Say what each gets right and what is tedious in it.

## Judged on
Latte art against photographs; steam, crema, crust and dough against photographs; one blind player who loves coffee and one who does not care: the first still pouring after ten cups, the second running a happy café in three minutes. 8+ each, triangles and draw calls within docs/RENDERING-PLAN.md, all of it registered in developer mode (`src/core/dev.ts`: open now, every station, pour with perfect milk, full pantry, hire each, busy morning, reset).
