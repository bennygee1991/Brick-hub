# Tumbledown Tower

The first version is described in `milestone-5.md`. This page follows the design pack's changes (C1 to C37).

## Tower code map

| File | What is in it |
| --- | --- |
| `index.ts` | The game module: start, stop, the frame loop and the `?test` hooks (`window.__tower`) |
| `session.ts` | The Session (everything about the climb going on), baddie numbers, the camera, small helpers |
| `run.ts` | A climb: floors, rooms, doors, charm picks, the roof, floating home, results |
| `combat.ts` | Wick moving and puffing, baddies, shots, embers and hearts, the firefly and moths |
| `bosses/index.ts` | What all bosses share. A new boss is one file with a `BossDef` and one line in `BOSSES` |
| `bosses/mop.ts`, `bosses/ticktock.ts` | Big Mop and Tick-Tock |
| `camp.ts`, `panels.ts` | Cellar Camp and its cards (shop, anvil, Charm Book) |
| `autopilot.ts` | Plays by itself, for tests |
| `rules.ts` | Floors, charms, shop, scores and the save. No 3D |
| `art.ts` | The Blender toys: loading them, and how each one moves |
| `room.ts`, `models.ts`, `bits.ts`, `hud.ts` | The doll's-house rooms, the toys drawn in code when a Blender one is missing, flames and hats both use, the screen |

## Session M1 (C1, C2, C3)

- **Floors count properly.** Reaching the Greenhouse and the Clock Loft used to give the same number on the boards. Now each floor counts one more than the one below, and the Lantern one more than the last floor. Two stars from half way up.
- **Memory stays level.** Every room used to leave its walls, floor pictures and glows behind on the graphics chip. Now rooms share pictures and shapes and give the rest back. Measured by going into 48 rooms across all four floors: 98 shapes and 8 pictures after the first room, then 172 and 14 once every floor had been seen, and still 172 and 14 twelve rooms later. `__tower.gpu()` shows the numbers.
- **`index.ts` is split** (it was 1,364 lines) with nothing changed in play.

## Session M2 (C14, C4, C12)

- **Save version 2** (`towerV2` in `src/core/saveSteps.ts`): room for floor stars, Lantern Stars, friends, stickers, lifts, the flame, stripes, the camp, tries at each boss, and Little Flame. An old save keeps everything it had, and gets its first star for each floor already climbed and a sticker for each boss already calmed. Two tablets' saves are joined so nothing found on either is lost.
- **Every line is spoken** (`sayAs` in `hud.ts`), in that character's voice, and a new line cuts off the old one. The bubble stays up long enough to be said. Under it is a "say it again" ear (64 px), which stays 8 seconds after the bubble has gone. Tiny noises such as "Puff!" are only shown.
- **Toy Box Town colours**: 338 stray colours down to none, and a test keeps it so. Each floor has its own walls and floor: brick and flagstones, blue paper with stars and honey boards, glass panes and mossy terracotta, golden boards and brown ones. Behind every room is night fading to plum.

## Little Flame, the Little Climb and charm cards

- **Little Flame** (on by itself for a child playing on Easy, or chosen by standing on the blue mat in the camp): Wick puffs by himself at anyone near, a tap on the floor walks him there round the furniture, a tap on an open door goes through it, baddies go at 60 % speed and what they throw at 70 %, there is one more heart, a heart always drops when a room is cleared on the last one, the gold arrow is always on and there is no climb clock. The Puff button and the stick still work.
- **The Little Climb** is the small door on the left of the camp: three floors of four rooms, a gentler Big Mop with half the puffs and none of the later tricks, and a little lantern. Three stars, at most 45 coins, and its own count, "Little Climbs finished". It never counts as the highest floor.
- **Charm cards**: one tap says what a charm does, and the green tick (or a second tap) takes it. With Little Flame, Shuffle puts a star on the simplest useful one.

## Bosses, floor stars and the feel of it

- **Bosses** have five pips that fall asleep one by one, and three phases (at five, three and two pips). Each phase brings one new idea, and never ends before it has been seen. Everything they do is shown first for about a second: an orange glow on the boss and an orange shape on the floor just where it will land (`bosses/careful.ts`). A ring of bubbles always has a gap at least two and a half Wicks wide, on the side away from the wall, and wider with Little Flame.
  - Big Mop: a straight sweep; then bubble rings (and two dust bunnies); then a dizzy sit-down after each sweep, when puffs on the ticklish spot count double. Calmed, Big Mop comes over for a hug.
  - Tick-Tock: feathers, but only with the face door open, and a puff in the open face gives a hiccup and shuts it; then bong rings; then a big swing of the pendulum and a dizzy turn that shows the golden key (double).
  - Puff out at a boss and it is a tenth sleepier next time, down to six tenths. Calming it sets that back.
- **Floor stars**: reach the end of the floor, open its treasure (until the Lost Friends are built), and light its three Lantern Stars. The stars hide beside and behind furniture in seeded rooms; a puff or a touch lights one. Each is saved the moment it is won. The map shows them once a room has been seen, and the results card says how many floor stars the climb won.
- **The Lantern Book** (the pedestal in the camp) has a page for each floor with its stars, boss and mischief-makers, and the charms. Every page name is spoken. A full page is told to the town as `floor_page_done`.
- **Feel**: a tiny pause when somebody is tucked out, squashes, pops that climb in pitch, "Puff party!" for three in two seconds, embers that hop to the pill, paper screens that fold like a fan, wall candles that light when the room is clear, and baddies who wave as they float off home. Used puffs, bubbles and embers are kept and used again.

## The Blender toys (M-art, C35, C37)

- **43 models** from seven scripts in `art/blender/tower/` (`people`, `baddies`, `bosses`, `shells`, `props`, `bits`, and `_tower.py`, which they share). Everybody has soft joints, so eyes blink, ears twitch, the mop's strands sway and the snake wriggles. The movement is done in `art.ts`, not with recorded clips.
- **Loading**: Cellar Camp and the Cellar load before the game opens. The other floors come in quietly while the child plays, the next floor up first. If a file is missing or late, that one toy is drawn in code, as before. `?nomodels` turns them all off.
- **Rooms**: one model for each floor holds the walls with and without a doorway, and the room keeps the four it needs. The roof is still drawn in code. The jug, ladder, globe, bench and the camp's small lanterns and mat are too.
- **Lighter to draw**: at most about 58,000 triangles in a picture, down from 143,000 drawn in code. A quiet room is 45 to 90 draws with shadows counted. The prompt asked for 40, so that is not met. The sparkle burst every game uses is now one draw, not 28.
- **`npm run test:tower`** plays the big climb, the same climb drawn in code, the big climb on Easy and the Little Climb by taps, four times as fast, in under two minutes (after `npm run build`). It checks the floors reached, the save, the results card, triangles and graphics memory. `-- --pictures` takes the pictures here instead. A unit test walks 2,000 towers, big and little, to every room and Lantern Star.
