# Milestone 13 – Dragon's Secret redesign, first pass

Built in December 2026 from the design pack. The story, the levels and every
save are the same. What changed is how kind it is, how it feels in the hand, and
how it looks. [Milestone 10](milestone-10.md) describes the whole game as it is now.

## Kinder

- Puffs last for one level. Running out never takes back a finished level, a scale or a place on the map.
- A Keeper keeps the hearts they have left when Wren has to try again.
- Easy: a bubble carries Wren out of pits and water, Keepers stay tired longer, and Professor Spore's spores fade when he nods off. Playing the fights fairly, with a simple bot that can be bumped, showed that Easy could not reach him before.
- No race and no stopwatch on Easy or Normal unless a child turns it on.

## Finding things

- A Clue Stone in every level but the castles, each about something just past it.
- Flicker the firefly shows the way to a scale after 15 seconds with nothing found.

## The new look: the Painted Castle

Everything is a painted wooden toy, made in Blender from the scripts in
`art/blender/dragon/sprites/` and drawn from picture sheets in
`public/assets/sprites/dragon/`.

| What | How many |
| --- | --- |
| Wren (and Wren with the feather), Ember (green and golden) | a film for everything they do |
| The six Keepers | 6 sheets, 40 or so pictures each, and a portrait |
| Creatures | 5 for each world, 7 sets |
| Ground | 47 joining tiles for each of 8 places, with water, ledges, bricks, brambles and crumbling stones |
| Views | 3 strips for each of 8 places, which slide at their own speeds |

- A level loads only its own world.
- If a picture is missing the old drawn shapes are used, so nothing stops working.
- The castle walls are made paler as they are loaded, so the Keepers stand out.

![Meadow](screenshots/m13-meadow.jpg)
![Sands](screenshots/m13-sands.jpg)
![Frost](screenshots/m13-frost.jpg)
![Jungle](screenshots/m13-jungle.jpg)
![Caves](screenshots/m13-caves.jpg)
![Sky](screenshots/m13-sky.jpg)
![Ember Mountain](screenshots/m13-peak.jpg)
![Captain Croak is dizzy](screenshots/m13-keeper.jpg)
![The map](screenshots/m13-map.jpg)

## Checked

- Every scale, shard and door can be reached, by a program that uses the real jump physics.
- A bot beats every Keeper, and once more on Easy without any protection.
- Every picture sheet has every film and tile the game asks for.
- Tried in a browser at phone and tablet size. Not yet on the family's own tablets.

## Still to come

The map's own pictures, Ember's Lair, new things to do in the levels and Sky Lanterns are later sessions in the tracker.
