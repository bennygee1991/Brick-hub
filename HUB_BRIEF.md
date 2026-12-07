# Brick Town – Town Home Page Brief

The home screen is a little 3D village where every building is a door into a game. The village changes as the children play: each game leaves things behind in the town, so the town becomes a picture of everything they have done. A Town Hall holds the family leaderboards.

Read this together with `BRIEF.md` (the overall build brief) and the game files in `games/`.

## 1. The village

- A small sunny village on a hill, seen from a gentle three-quarter camera, with a high street, a square with a fountain, a duck pond, a river with a bridge and hills behind.
- The child's own animal avatar walks around it. Tap a building to walk there automatically, or steer with a thumb stick. Pinch to zoom out and see the whole village.
- Day and night follow the real clock (UK time). Windows light up after sunset; street lamps come on.
- Soft ambient sound: birds, a distant train, the fountain. Each building plays a little tune of its game when you walk near it.
- Same "toy-box diorama" art style as the games: rounded, glossy, soft shadows. No emoji in the 3D world.

## 2. The buildings

Every building has a big sign with a picture and its name, so non-readers can find it.

| Building | Opens | Look |
| --- | --- | --- |
| Robot Workshop | Bolt's Big Rescue | Brick workshop with a big gear on the roof and a blue chimney puffing rings |
| Crooked Tower | Tumbledown Tower | A wonky tall tower with a candle glowing in the top window |
| Launch Pad | Comet Couriers | A round launch pad with a little rocket and a parcel depot |
| Turbo Garage | Turbo Town | A garage with a chequered-flag arch and a petrol pump |
| Burrow Door | Pebble Hollow | A round door in the hillside with a mossy roof and a lantern |
| Quarry | Block Builder | Stone blocks, a crane and a mine cart |
| Dream Cottage | Dream House | A cottage with a pink door and a garden |
| Town Hall | Leaderboards and trophies | A clock tower with flags of every player's colour |
| Town Shop | Spend coins on decorations | A striped awning and a window full of goodies |

**Coming soon buildings.** Put 6 to 8 more buildings around the village under friendly scaffolding, with a "Coming soon!" sign and a little animated builder (a Tinkerbot with a hammer). Tapping one shows a card with a teaser picture and one line. Suggested teasers (guesses): Pirate Cove, Ice Rink, Music Hall, Dino Park, Fairy Castle, Farm, Football Pitch, Train Station. Store these in one config file so a new game can be dropped into a slot later.

**Entering a game.** Walk into the door: the door swings open, the camera flies in through it, a short loading animation in that game's style plays, then the game starts. Leaving a game reverses it: the child pops back out of the same door, and anything new they unlocked appears with a sparkle and a "Look what's new!" bubble.

## 3. The town grows as they play

Each game reports events to the town (see section 5). Each event can unlock something that appears in the village. Every unlock has a sparkle-in animation the first time it appears, and the child can tap it to hear what it is.

| Game | Things that appear in town (examples) |
| --- | --- |
| Turbo Town | Your own car parks outside the garage in your colours. First race: a race track loop appears around the edge of the village. Each race win: a rival's car starts driving round the roads. Turbo Cup win: a golden trophy statue in the square. Cop chase wins: the Sticky Paws raccoons sell doughnuts from a stall. |
| Bolt's Big Rescue | Every rescued Tinkerbot walks around town doing their job (painting fences, planting flowers, baking). Each world finished: a new windmill on the hill. Golden Gears: a big clock face on the workshop. Beat Baron Gloop: he moves in and runs a bouncy castle. |
| Tumbledown Tower | Each new floor reached: more lanterns along the high street. Each boss beaten: a friend (Mrs Teacup, Bramble) opens a little stall. Relight the Great Lantern: the Crooked Tower glows at night like a lighthouse. |
| Comet Couriers | Each planet visited: that planet appears as a moon in the night sky. Deliveries: little post rockets fly overhead. Your painted ship sits on the launch pad. The Magpies end up nesting on the Town Hall roof. |
| Pebble Hollow | Pebblings appear in a garden by the Burrow Door, one for every five in your Hollow. Reaching the Crystal Caves: crystals in the fountain. The Deep Glow: the whole hillside sparkles at night. |
| Block Builder | A tiny copy of your latest build sits in the quarry. |
| Dream House | The Dream Cottage's windows show your rooms' colours. |

Rules:
- Each player has their own village state. Switching player switches the village.
- Shop decorations (trees, fountain, carousel, big wheel, castle, rainbow, and new ones) are placed on real spots in the village. Let children drag them to a free spot.
- Keep a "Town Book" in the Town Hall that shows every unlock as a sticker, filled or still a silhouette, so children can see what's left to find.

## 4. Town Hall: scoreboards and leaderboards

The Town Hall is where the family can see who is best at what.

- **Game boards.** One board per game, using the best measure for each: best lap per track and cup wins (Turbo Town); stars and fastest time per level (Bolt); highest floor and Daily Tower score (Tumbledown Tower); deliveries and ring-race times (Comet Couriers); Hollow size and goals done (Pebble Hollow); Asteroid Patrol high score.
- **Town Champion.** An overall points table across all games. Points come from trophies and personal bests, not raw play time.
- **Who's best at what.** Each player gets title badges shown on their profile, such as "Fastest Racer", "Super Rescuer", "Tower Climber", "Star Pilot" or "Master Builder", held by whoever is top of that board this week.
- **Head-to-head.** Pick two players to see a side-by-side card of every game.
- **Weekly Challenge.** One challenge a week, such as "Fastest lap on Forest Rally", with a trophy for the winner on Sunday evening.
- **Fair for little ones (guess).** Every board can show "Personal bests" as well as "Family top", and scores set with assist mode on get a small helper badge, so a younger child still gets trophies for beating their own record.
- **Trophy cabinet.** Real 3D trophies on shelves in the Town Hall for each player.
- All scores stay on this device, as now. A later option is to sync scores between family devices through the home server (guess, not for v1).
- Keep the grown-ups report and time limit from `BRIEF.md`.

## 5. How the games talk to the town

Build one shared module, `core/town.ts`, that every game calls.

```ts
town.report({ game: 'turbo', event: 'race_won', data: { track: 'sunny', place: 1, lapTime: 41.2 } });
town.report({ game: 'bolt', event: 'tinkerbot_rescued', data: { id: 'painter' } });
```

- Unlocks live in one data file, `town/unlocks.ts`: `{ id, game, when: (stats) => boolean, spawn: 'trophy_statue', spot: 'square_centre' }`.
- Scores go through the existing `addScore` idea, extended with the game, board, value, whether lower is better, whether assist was on, and the date.
- The town checks unlocks when a child returns from a game, then plays the reveal.
- Old saves (`bricktown_v1`) migrate: existing coins, shop items and scores carry over.

## 6. Build order for the town

1. Village layout, avatar walking, buildings with signs, coming soon buildings, door transitions.
2. Town Shop and placing decorations.
3. Town Hall with game boards, the Town Champion table, badges and head-to-head.
4. The `town.report` events and the unlock reveals, added game by game as each game is built.
5. Weekly Challenge and Town Book.

Done means:
- [ ] A child can find and enter every built game without reading
- [ ] Every coming soon building shows a teaser card
- [ ] Finishing a race makes something new appear in the village, with a reveal
- [ ] The Town Hall shows who leads each game, and a head-to-head card for any two players
- [ ] The village runs at 60 fps on an iPad
