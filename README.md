<div align="center">

# Mosswick

**A cozy 3D game for grown-ups, about a small furry animal, a mountain valley and the neighbours in it.**

Explore, gather, grow things, cut gems, sell jewelry, pour latte art, furnish a house far nicer than your own, and mend what has come apart in the valley.<br>
It runs in the browser. No combat, no failing, no hurry.

### [Play it here](https://cktang88.github.io/cute-game/)

![Gliding off Kite Overlook under a patchwork umbrella](docs/media/glide.gif)

[Look around](#look-around) · [What you can do](#what-you-can-do) · [Controls](#controls) · [Run it](#run-it) · [How it is made](#how-it-is-made)

</div>

> **Still being built.** Mosswick changes every day. Everything under "What you can do" is in the game now; what is on its way has [its own list](#on-the-way).

## Look around

One valley, sixteen named places, and a map that paints itself in as you walk.

| | |
|:---:|:---:|
| ![A stone cottage with a red door on a sunny morning](docs/media/home.jpg)<br>**Bramble House.** Yours. The deed was in the teapot. | ![The same cottage at night, windows lit, fireflies over the lawn](docs/media/night.jpg)<br>**Nights** are bright, blue and full of fireflies. |
| ![Mushrooms as tall as trees, hung with lights](docs/media/hollow.jpg)<br>**Lamplight Hollow.** Mushrooms the size of umbrellas, and brighter. | ![A waterfall dropping into a green pool](docs/media/falls.jpg)<br>**Veil Falls.** Loud enough to think in. |
| ![A wooden pier with lanterns at dusk](docs/media/pier.jpg)<br>**Lantern Pier.** Someone still lights them every evening. | ![Looking over the whole valley beside a telescope](docs/media/over.jpg)<br>**Kite Overlook.** The whole valley, all at once. |

![An evening walk into the village as the lights come on](docs/media/village.gif)

## What you can do

### Help the neighbours, and mend the valley
![The neighbours, lined up in front of the cottage](docs/media/neighbours.jpg)

Everyone here has a history with somebody else, and most of it broke at about the same time as the footbridge. Put the bridge back, get the waterwheel turning, bring water to the fountain and hang the sails on the mill, and people start talking again. Letters tell you who needs what, and where to go.

### Find gems, make jewelry, sell it
Dig stones out of the hills, cut them at your bench, set them in rings, pendants, earrings and more, then put them on your own stall. The neighbours have taste, and opinions.

### Run a café
![A cup of coffee with a heart poured in the milk](docs/media/latte.jpg)

Grind, tamp, pull the shot, steam the milk and pour the art by hand. Whisk matcha. Bake buns and tarts. Or hire a neighbour, and let them do it their way.

### Live somewhere lovely
![Four living rooms: a cottage, a glass-roofed barn, a lakeside house and a room round a tree](docs/media/homes.jpg)

Four houses to choose from, rooms to add, and a catalogue of furniture to move, turn, recolour and regret.

### And also
- **Grow things.** Dig, plant, water and tend. Neighbouring plants can cross, and now and then something comes up enormous.
- **Fly, more or less.** Jump off anything high, open the umbrella, and ride warm gusts across the lake.
- **Solve a few puzzles.** They leave the world better than they found it.
- **Take photographs,** and hang them at home.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Walk, look | `W` `A` `S` `D`, mouse | sticks |
| Run | `Shift` | `RB` |
| Jump; hold on the way down for the umbrella | `Space` | `A` |
| Warm gust, under the umbrella | `Shift` | `RB` |
| Pick, use, talk | `E` | `X` |
| The other thing | `F` | `Y` |
| Map, bag, field notes | `M`, `I`, `J` | `Back`, `Down`, `Up` |
| Newest letter, next thing to do | `L`, `N` | `Up`, `LB` |
| Photograph | `P` | `Right` |
| Decorate, at home | `B` | |

Touch works too: drag on the left to walk, on the right to look. The full list is in the game, under Pause.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, and a browser with WebGL 2.

```bash
git clone https://github.com/cktang88/cute-game.git
cd cute-game
npm install
npm run dev
```

Then open the address it prints. On Retina and other high-resolution displays, **Auto** can lower the 3D resolution during sustained slow play and raise it again when there is room. Text stays sharp and the photo camera keeps the original resolution. Choose **Low**, **Medium** or **High** in Settings for a fixed quality level.

To check performance, press **F3** or the backtick key above Tab. Click the readout to copy it. It shows frame time, game updates, rendering work, resolution and a GPU time sample when the browser supports it. For a fair comparison, let the scene settle and use the same viewpoint and window size.

**Want to try everything at once?** Turn on **Developer mode** in Settings: go anywhere, get any item, reset any puzzle, grow a garden in a second. It uses a separate save, so your real game is safe.

## How it is made

- [three.js](https://threejs.org) and TypeScript, built with Vite. No game engine.
- The landscape, trees, houses, furniture and animals are built by code. There are no downloaded 3D models.
- Written by [Claude Code](https://claude.com/claude-code): several sessions at once, each with its own part of the game, and critics who compare the result with reference pictures.
- Music and recorded sounds are free to share (CC BY and CC0). Every piece is credited in [CREDITS.md](public/audio/CREDITS.md).

Read more: [the design](docs/DESIGN.md) · [how the work is organised](docs/WORKING.md) · [how it is judged](docs/JUDGING.md) · [what is next](TODO.md)

## On the way

Already in: fishing, a hot air balloon to ride, kites, a rowing boat, a swing that swings, a wagon that stops when you ring for it, bread and pies, a steady camera for people whom games make queasy, and sixty pieces of music.

Being built: six new lands round the valley (snow, heath, red canyons, sea, marsh and a giant forest), with ruins, curious creatures and one large question: why has it been the last week of spring here for years? The plan is in [docs/refs/wide-country.md](docs/refs/wide-country.md).
