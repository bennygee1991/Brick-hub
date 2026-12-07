# Milestone 1 – Bolt's Big Rescue v1

Built on 7 December 2026. Code in `src/games/platformer/`.

## What's in it

**Bolt's Workshop (hub island).** Walk Bolt onto a numbered door to see that level's card
(Tinkerbots found, Golden Gear, best time) and press **Go!**. Doors open one at a time.
Granny Sprocket waves by the workshop door, and every Tinkerbot you rescue comes home and
potters about the island. The top bar shows bolts, stars (Tinkerbots) and Golden Gears.

**World 1, Sunny Meadows:**

| Level | Teaches | Tinkerbots | Golden Gear |
| --- | --- | --- | --- |
| 1. Windmill Walk | Run, jump, double jump (picture signs), Gloopies | Painter, Gardener, Baker | Behind the windmill on the side island |
| 2. Mushroom Hops | Bouncy mushrooms, moving platforms (across and up), Buzzbees | Builder, Tidy, Chef | High ledge above a mushroom |
| 3. Rolling Ridge | Spin to bonk Grumble Gears, ground-pound, stairs | Mechanic, Florist, Pastry | On the low ledge beside the last ridge |
| Baron Gloop's Puddle | Jump his goo waves, then Bolt Bonk his button when he's dizzy (3 times) | – | – |

Each level has bolts to collect, 3 Tinkerbots for 3 stars, a hidden Golden Gear, 2
checkpoints and a finish flag.

**Controls.** Stick / arrows / WASD to run. A (Space) to jump, tap again for a double jump with
rocket puffs; holding A jumps higher. B (K, Shift or X) on the ground spins; jump then B is the
Bolt Bonk ground-pound. Gamepad works too.

**Feel.** Rapier character controller with coyote time, jump buffering and variable jump
height; squash and stretch on jumps and landings, dust puffs, sparkles, a very small screen shake
on ground-pounds. Bolt's antenna lamp glows brighter when a Tinkerbot is near.

**Kid-safe.** Bonked baddies turn happy (Gloopies go pink), drop a couple of bolts and bounce
away home. No game over: running out of hearts pops Bolt back at the last checkpoint with full
hearts. Baron Gloop is grumpy, never scary, and gives up nicely ("Can I come and play?").

**Assist mode (on by default, per player in Grown-ups → Players → Helper).** Pip draws a glowing
dotted path to the nearest Tinkerbot, then to the flag; falls put Bolt back on the last ledge;
hearts never run out; baddies move slower; bolts are pulled in from a bit further away; the
boss stays dizzy longer and any stomp counts.

**Rewards and town.**
- Coins: every bolt, plus 5 per Tinkerbot (25 for beating Baron Gloop).
- Scores: `w1-1-time` etc. (lower is better) and `w1-1-stars`, with the assist flag.
- Town events (first time only, so replays don't count twice): `tinkerbot_rescued`,
  `golden_gear`, `boss_beaten`, `world_finished`; `level_finished` every time.
  These unlock the painter / gardener / baker bots, the windmill and the workshop clock in the
  village (shown in Milestone 2).
- Rescues and gears are saved the moment they happen, so stopping halfway keeps them.

## Checks

| Check | Result |
| --- | --- |
| Level 1 finishable with assist on | Played through in a headless browser: running and jumping the first gap, all 3 rescues, Golden Gear, finish flag, results, back to the workshop. **Still needs a real 5-year-old on the iPad.** |
| Mushroom bounce, moving platforms carry Bolt | Checked |
| Boss can be beaten | Checked: 3 Bolt Bonks, results, `boss_beaten` + `world_finished` saved, windmill unlocked |
| Touch only | Checked: on-screen stick and A/B buttons; a very quick tap is never missed |
| 60 fps on an iPad | **Not measured yet** – needs the family iPad. If it's slow, Grown-ups → Graphics → Fast lowers the resolution. |

Unit tests: 14 passing (`npm test`).

## Known gaps / next ideas

- The levels, Bolt and his friends are built from rounded shapes in code; no CC0 model packs yet.
- Granny Sprocket's shop (gadgets, paint jobs and hats for bolts) is not in v1.
- The camera always looks forward; levels are laid out to suit it.
- Music isn't in yet; sound effects are synthesised.
