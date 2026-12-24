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
| `room.ts`, `models.ts`, `hud.ts` | The doll's-house rooms, the toys, the screen |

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
