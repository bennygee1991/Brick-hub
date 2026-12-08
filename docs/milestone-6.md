# Milestone 6 – Pebble Hollow v1

Built on 8 December 2026. Main code is in `src/games/hollow/`:
- `world.ts`: the hillside grid (3 floors), digging, and where Pebblings can walk and climb (no 3D; unit tested)
- `sim.ts`: Pebblings, jobs, feelings, farms, stores, buildings, room templates, seasons, Hazel, Gobblegrubs, rafts, the 10 goals and the save (no 3D; unit tested)
- `view.ts`: the cut-away hillside in 3D, built from clay blocks
- `models.ts`: Pebblings, Old Granite, Hazel, Gobblegrubs, the 10 buildings, snacks, finds, farms and the Glow Stone
- `hud.ts`: the store counts, Old Granite's goal card, the tool bar, floor buttons and the picture pickers
- `autoplay.ts`: a helper that plays the goals like a child might. Only the tests and screenshot scripts use it.

## What's in it

**The Burrow Door in the village opens Pebble Hollow.** It is a doll's-house ant farm: a cosy hillside cut open so you can see every room. The three starting Pebblings are:
- **Flint**, who loves digging;
- **Mossy**, who loves farming;
- **Nugget**, who loves building.

Each has a grey dome, a mossy hat with an orange pompom, pink cheeks and a smile.

**You paint jobs and the Pebblings decide what to do.** The tool bar along the bottom has big picture buttons:
- **Look**: tap a Pebbling to see how they feel, what they're doing and their favourite job. Tap anything else to find out what it is.
- **Dig**: drag over earth to mark it. Tap a mark again to rub it out. Soil gives stones and roots (wood), rock gives stone, and crystal gives a gem. You can't dig the floor out from under furniture, a store or a farm.
- **Build**: pick one of the 10 buildings (with its cost in pictures), then tap a dug floor:
  - Bed, Lamp, Snack table, Rug, Door, Kitchen, Warm stove, Toy box, Broom cupboard and Bridge.
  - Builders fetch the things they need from the store first.
- **Farm**: berries grow on the grass outside, and mushrooms grow on a dug floor. Lamps help them grow. Berries rest in winter.
- **Store**: finds are only counted once they're carried to a store spot. If the store is full, the counts at the top glow red.
- **Tidy**: the broom sweeps up muddy puddles, or rubs out a plan.
- **Rooms**: 6 room templates stamp a whole room at once (dig marks plus furniture):
  - Bedroom, Kitchen, Pantry, Mushroom farm, Playroom and Warm room.
  - A see-through box shows where the room will go.
- **Ideas**: the Idea Tree. Spend gems on 6 ideas:
  - sharp shovels, comfy pillows, wheelbarrows, glowshrooms, warm socks and bigger rafts.

**Pebblings look after themselves.** They choose jobs (favourite jobs first, then the nearest), carry finds to the store, eat snacks, nap in bed at night, play at the toy box and warm up by a stove. Their feelings show as pictures over their heads:
- **hungry**: a berry;
- **sleepy**: a moon (and they lie down);
- **bored**: a swirl;
- **cold**: a snowflake (only in winter).

Happy Pebblings work faster, and sometimes a music note shows they're singing. Nobody is ever hurt, leaves or dies. If snacks run out, they just look hungry until there's food again.

**The three floors:**
- **Topsoil**: the grass, the river, the dock and the first little room, with warm lamplit walls.
- **The Crystal Caves**: cool blue rock with purple crystal veins and a hidden cave pocket.
- **Glowworm Lake**: a dark cavern with glowworms on the ceiling and a lake in the middle. The Glow Stone sits on the far shore, and you reach it by building a bridge.

Use the floor buttons on the right, or pinch, drag and zoom. A floor's button lights up once someone digs down to it.

**Visitors and weather:**
- When there are more beds than Pebblings, a new friend floats in on a **raft** with a few things to share (up to 20 Pebblings).
- **Hazel**, the hedgehog trader with a red bag, arrives at the start of every season. Tap her picture to swap things.
- **Gobblegrubs** (green beetles with orange balls) sneak in for snacks. Tap one to shoo it. A **door** keeps them out, and a **broom cupboard** means Pebblings shoo them too.
- A day lasts 2.5 minutes, with a starry night. Each season lasts 3 days.
- Spring and autumn rain leaves muddy puddles by the door.
- Winter brings snow on the hill and needs a warm stove.

**Old Granite's 10 goals** teach the game one step at a time. A card at the top left shows each goal, a progress bar and the tool to use. That tool's button also glows.
1. Dig 6 tunnels.
2. Paint a bigger store, and keep 6 stones in it.
3. Plant 3 farm patches.
4. Harvest 6 snacks.
5. Build 3 beds.
6. Stamp a room with a template.
7. Welcome a 4th Pebbling (a spare bed brings one).
8. Dig down to the Crystal Caves and find a gem.
9. Shoo Gobblegrubs, then build a door.
10. Find Glowworm Lake and build a bridge to the Glow Stone. This is the **Harvest Festival**.

**Results:**
- Each goal shows the results card: 3 stars and 12 coins, plus 3 more for every goal after the first, and 20 extra for the festival.
- **Keep building** goes straight back to the Hollow. Goals finish one at a time, so each gets its own cheer.
- The Hollow saves every 15 seconds and when you leave.

**Keyboard and gamepad:**
- Arrows move a cursor (the camera follows).
- **Space** paints or places. Hold it and move to paint a line.
- **B** (K, Shift or X) changes tool.
- **C** (L) goes to the next floor.
- **Esc** goes home.

## Village unlocks

| Unlock | When |
| --- | --- |
| Pebblings in a garden by the Burrow Door, one for every five in your Hollow (up to 6) | 5 Pebblings |
| Purple crystals glinting in the fountain | Reaching the Crystal Caves |
| **The Deep Glow**: the burrow's hill sparkles with glowworm light at night | Reaching Glowworm Lake (the deepest floor in v1) |
| A Harvest Festival table with bunting and paper lanterns by the burrow | All 10 goals |

The brief links the Deep Glow to "the deepest floor". Glowworm Lake is the deepest floor in v1, so the Deep Glow unlocks there.

## Town Hall

- **Boards**: Biggest Hollow (how many Pebblings), and Goals done.
- **Badge**: the weekly "Master Builder" badge goes to the biggest Hollow.
- **Trophies**: Reached the Crystal Caves; Found Glowworm Lake; Ten Pebblings at home; Held the Harvest Festival.

## Also fixed

- Night-only glows in the village (like the tower's lighthouse) now light up straight away when they first appear, not up to 30 seconds later.

## How it was checked

- 72 unit tests pass (`npm test`), 16 of them new for the Hollow:
  - the same seed gives the same hill;
  - Pebblings walk in through the front door, only climb shafts that reach the ground, and need a bridge to cross the lake;
  - painting, rubbing out, the furniture rule, farms, stores and the broom;
  - 10 buildings, 6 templates and stamping;
  - rafts bring friends and nobody leaves;
  - shooing, and doors keeping Gobblegrubs out;
  - all 10 goals can be reached on several seeds, one cheer at a time;
  - saving, loading and mending a broken save;
  - unlocks, boards, trophies and the badge.
- Typecheck and build pass.
- A browser script (headless Chromium, desktop and phone size) checked:
  - digging by dragging the mouse, tapping on a touch screen, and the keyboard cursor;
  - the Build, Rooms and Idea Tree pickers, placing a bed, and the room preview;
  - inspecting a Pebbling;
  - all 10 goals with the helper, clicking **Keep building** on every results card;
  - Hazel's swap panel, a Gobblegrub visit, the caves, the lake and bridge, night and winter.
  
  There were no page errors.
- The village was checked by day and at night with every Hollow unlock.

**Not checked by hand:** how it feels on a real touchscreen and at full frame rate. The test browser draws only a few frames a second.

## Screenshots

In `docs/screenshots/m6-*.png`.
