# Pebble Hollow version 2

What changed in each session, newest last. The design is in the pack (`games/pebble-hollow`).

## M1: speaking and safe touches

- **Every bubble is spoken** (`hud.say`), each speaker a little differently. A new line stops the old one, and so does picking another tool. The round button on the bubble says it again. A bubble stays up at least 1.2 seconds plus 70 ms a letter.
- **A pinch never paints** (`touch.ts`). A finger waits 90 ms, or until it moves 6 px, before it paints. If a second finger lands later, the whole stroke is put back, growing farms and all. A mouse still paints at once.
- **Rooms and buildings wait for a tick on touch.** A tap shows the room see-through, green if it fits and red if not; a finger slides it about. The tick puts it in and the cross takes it away. Mouse and keyboard still place in one go.
- `ui/dismiss.ts` (shared): "say it again" works from inside a bubble without putting it away.

## M2: the broom, wood and the phone

- **The broom only marks real mess.** Loading an old Hollow clears broom marks that could never go away.
- **Wood never runs out.** The river brings 2 driftwood each morning (unless 6 or more lie about). The Farm tool now offers Snacks or Trees: an acorn on the grass grows for 2 minutes, in any season, gives 3 wood, and grows back from a sapling. Trees wait full grown once there are 24 wood. If no soil is left to dig, Old Granite says to plant acorns.
- The raft that brings a new friend can be seen now. It was built but never shown, because its event was cleared too soon.
- **Phone HUD** (`.hollow-compact`, screens under 500 px tall): the goal is Old Granite's face with a ring, the store is one pill with a "+", tools are pictures only, floors are one button, and pinching replaces the zoom buttons. Pictures: `docs/screenshots/hollow-v2-hud-*.png`.
- One cell is at least 52 px on a phone and 60 px on a tablet to begin with.

## M3: two play styles, chalk marks and fewer cards

- **Little Keeper and Hollow Keeper.** Easy always means Little Keeper; any other difficulty is Hollow Keeper. It is set each time the Hollow opens and there is no switch in the game (Bennygee's decision, 21 December). Same Hollow either way.
- Little Keeper: four big tools (Rooms joins in at goal 6), only snacks to count, a store that never fills, no winter chill, mud that dries by itself in 30 seconds, gems that turn into ideas by themselves, and Gobblegrubs that only wave (except in their own goal). Old Granite's words are simpler (`little` on each goal).
- **Chalk marks** (`suggest.ts`): dashed squares and a bouncing arrow show where to act. A Little Keeper sees them always, and one tap on any of them does the whole lot. A Hollow Keeper sees them after 45 seconds without getting further, or by tapping Old Granite. If a plan is short of wood or stone, the chalk shows where to find some.
- `autoplay.ts` now just follows the chalk, so the tests prove the chalk finishes all 15 goals in both styles.
- **Results cards only at the end of a chapter** (goals 7, 10 and 15). Other goals give a cheer and pay their coins straight away. Stars: one for finishing, one if everyone is happy, one if enough friends have come.

Faults found by those tests, and mended:
- Jobs far away could wait for ever, because picking snacks nearby always won. What the child paints or plans now comes first.
- Pebblings in a shaft dug over the lake were stuck. A ladder now reaches the water (they still can't cross without a bridge), and anyone who can't stand where they are is helped home.
- A door built before any Gobblegrub was shooed left goal 9 impossible. Keeping one out now counts.
- Things could be placed on a floor that was about to be dug away, and then never got built.

## M4: chapters, the Storybook, real parties and livelier play

- **Chapters.** The 15 goals keep their order and ids and are grouped into three chapters. Old Granite's card shows how far along the chapter is (dots for Ezra and on phones).
- **The Hollow Storybook** (`storybook.ts`): a felt book on a button beside pause, and on the results card. Each chapter has a picture, its best stars (`chapterStars` in the save), and is read aloud when tapped. Older saves get one star for each finished chapter.
- **Parties** (`party.ts`): the view glides over, everyone hurries in, the decorations pop up and they dance for about eight seconds; a tap moves on after two. Anyone too far away is brought straight in. Bunting, lanterns and the feast table stay for good, and older saves get theirs too. With less motion on, it fades instead of gliding.
- **Livelier play**: painting climbs a scale, dug blocks crumble, finds hop out and fly to their counter, plans jolt with each hammer knock and pop when finished, and Pebblings squash off ladders, hop when they cheer up and go "tada" after a favourite job. Five digs in ten seconds play a little marimba run.

Not measured: speed on a real phone or tablet. The effects use one small shared pool of crumbs and none lasts over 0.6 seconds.

## M5: a deeper hill, the Mushroom Forest and the Warm Rocks

- **Save version 2.** The hill is 39 rows deep. A save from before keeps all 21 of its rows and gets the new floors underneath from the same seed. The app reads versions 1 and 2 and writes 2.
- **Bedrock** (smooth navy stone) shuts each deep floor until the chapter before it is finished. The view stops just below it, and rows further down aren't drawn, so the deeper hill costs no more until it's opened.
- **Chapter 4, "Boing!"**: giant mushrooms (90 seconds) turn into bouncy caps, tapping a cap goes boing, mushroom lamps count as lamps, and it ends with Bounce Day.
- **Chapter 5, "Toasty Toes"**: Toasty the sleepy stone warms anyone beside him; the warm pool is two squares wide; warm pipes joined to it keep winter out within two squares; cosy rooms have three different things close together; it ends with Splash Day.
- Four more ideas, two trophies, and a giant mushroom and a steamy pool beside the burrow in town.
- A finished Hollow (goal 15) simply carries on with goal 16.

A fault found by the tests, and mended: in a room two or more squares tall, a Pebbling could plan a walk through thin air, stop, and drop what it was carrying, over and over (`pathFrom` in `world.ts`). It was there before this session.

The models are code-made for now. The Blender ones come with change 39.

## M6: the Deep Glow, buried treasures and wishes

- **Chapter 6, "Wake the Glow"** (goals 26 to 30). Dig to Lumen, a big sleeping crystal; light three glow paths (three crystal lamps side by side make one); find five deep treasures; make everyone happy at once; then press the big Sing button. Lumen wakes at the Deep Glow Party, and the whole hill keeps a soft golden glow for good.
- **Buried treasures** (`finds.ts`, change 25). Thirty, five to a floor, hidden in places worked out from the hill's seed and kept in the save (`treasureAt`, `found`). An older hill gets them on opening, never in a square already dug. Every 8 seconds the nearest one on the screen twinkles. A finds shelf can be built once one is found, and shows a jewel for each.
- **Wishes** (`wishes.ts`, change 24). 26 kinds. From chapter 2, each new calendar day tops the wishes up to three, one to a Pebbling. They never run out of time. A card at the door shows them as pictures, the Pebbling thinks of it now and then, and tapping them says it and points at the tool. Each pays 2 to 4 coins and a sticker, once.
- **The Storybook** has three pages now: Chapters, Finds and Stickers. Ones not found yet are pale outlines.
- Two trophies ("Woke the Deep Glow", "Found 30 treasures") and golden crystals on the burrow hill in town, which shine at night.
- New save fields all have a safe start for older saves, with a test: `treasureAt`, `found`, `wishes`, `wishDay`, `stickers`, `stats.paths`, `flags.sung`.

The chalk finishes all 30 goals on four different hills in both play styles, in about 20 to 29 minutes of game time.

## What the tests prove (change 41)

- `hollowRobot.test.ts`: a robot that only follows the chalk plays three hills in both styles. Every goal comes once and in order, each chapter ends once and within 20 minutes of game time, nobody is unhappy for two days running, and snacks always come back within a day. A save written by the version before the deep floors (`tests/fixtures/hollow-v1.json`, a made-up hill) loads with everything kept and can be played to the end.
- `hollowSuggest.test.ts`: every chalk suggestion can really be done, and Little Keeper's easier rules.
- `hollowDeep.test.ts` and `hollowGlow.test.ts`: the deep floors, treasures, Lumen and wishes.
- `hollow.test.ts` and `hollowTouch.test.ts`: digging, building, saving, touch and the panels.

The robot and Old Granite share one set of hints (`suggest.ts`), so it wasn't split by chapter.

## M-art, first sitting: furniture, plants and pickups in Blender

- `art/blender/hollow/furniture.py` (13 pieces), `plants.py` (11 growing stages and 5 things to carry) and `_hollow.py` (shared shades and mushrooms). 37 files with the set pieces, about 1.4 MB in all, loaded behind the toy-box screen (`GAME_ART.hollow`).
- In the game each model is squashed into one painted shape, so a piece of furniture is one thing to draw (two if it glows). With the files missing, or `?nomodels`, everything is still drawn in code.
- The hill is lighter: blocks have no backs and fewer slices, ladders are one shape drawn many times, and each party decoration is joined up. A full hill, 9 Pebblings, seen on a tablet: about 317,000 triangles before and 195,000 to 210,000 now, shadows included. The pack asks for 150,000, so there is more to do. Drawing calls are 76 to 175 (the pack asks for 120).
- `setpieces.py` (8 pieces): the raft, rope bridge, bouncy mushroom, warm pool, bunting and the feast with a cake.
- A dark sheet behind the hill stops bits of sky showing where block corners meet, and the river no longer has stripes in it.
- Not changed yet: the characters (Pebblings, Old Granite, Hazel, Gobblegrubs, Toasty, Lumen), the earth blocks, dock, ladders, Glow Stone, lanterns and pipes. They are still code-made. Build picker pictures are still the drawn ones.
