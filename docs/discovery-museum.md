# Discovery Museum

The Discovery Table has grown into the **Discovery Museum**. Every topic pack (see
[discovery-table.md](discovery-table.md) for how packs are written and checked) is now an
**exhibit** in a gallery. **Curio**, an owl guide in a cap with a magnifying glass, shows the way.

## Galleries

| Gallery | Ezra sees | Ebony-Rose sees | Exhibits |
|---|---|---|---|
| Plants | Garden Room | Plant Lab | Sunflowers, How plants grow, Bee and Flower |
| Animals | Animal House | Animal World | Tigers, Monkeys, Hamsters, Octopuses, Minibeasts |
| Space | Sky Room | Space Gallery | The Moon, The planets |
| Science | Science Corner | Science Lab | Light and shadows, Magnets, Materials |
| Earth | Rocks and Weather | Planet Earth | Rocks and fossils, Weather, The Seasons, Soil Sandwich |
| Human Body | All About Me | Human Body | Skeletons and muscles, My five senses, Food and Teeth |
| Past | Toys Long Ago | Toys Through Time | Old Toys, New Toys |

A new pack without an exhibit yet goes in **New Arrivals**, with Meet, Explore and Discover.

## Six stages in every exhibit

Stages open one after another. Once the exhibit's quiz has been passed, they are all open to replay.

1. **Meet**: a real photo (where there is one), and Curio says hello.
2. **Explore**: the picture cards, then the **real photos**, then "try it at home".
3. **Investigate**: tap the parts of a picture ("Find the stripes"). After two wrong taps the right
   part glows. Then **make a prediction**, and Curio says whether it was right, using a fact from
   the cards.
4. **Experiment**: change something and see what happens. "What did we find out?" appears once
   enough different things have been tried.
   - Sunflowers: water or not, sunny window or dark cupboard, then wait three weeks.
   - Tigers: put the tiger in tall grass, snow or short grass.
   - Monkeys: a gripping tail or a short tail, then let go with the hands.
   - Hamsters: morning, afternoon, evening and night.
   - Octopuses: sand or rocks, in four colours.
   - The Moon: five places in its trip around the Earth.
   - The planets: visit each planet and compare it with Earth.
   - Light and shadows: a teddy, a book or clear glass, near or far from a torch.
   - Magnets: test eight objects. Which does the magnet pull?
   - Rocks and fossils: the rock maker (cool the lava, press the layers, heat and squeeze).
   - Weather: a weather window. Which weather makes a rainbow?
5. **Create**: make something for **My Museum**.
   - Put in order: the sunflower life cycle, a hamster's night, a Moon diary, the eight planets,
     how a fossil forms, the water cycle.
   - Sort: monkey or ape; gives out light or not; does the magnet pull it or not.
   - Design: your own tiger (coat, stripes, face, tail) or octopus (colour and pattern).
6. **Discover**: the quiz. Passing it earns the sticker, as before.

Each case in the hall shows six dots, one per stage, filling in green.

**My Museum** (the gold button) shows each finished exhibit in a frame: the child's design, the
order strip or the sort, with the sticker in the corner.

## Learning levels

The museum follows the Hub's five learning levels (subject "Discovery", in the grown-ups' settings).
Ezra starts at Explore and Ebony-Rose at Develop. It moves by one step at most once a day, from their
answers, and nothing is ever said to a child about it. **Ezra keeps spoken words and picture answers at
every level.**

| Level | What changes |
|---|---|
| Explore | Two pictures to choose from, help after one wrong try, two or three parts to find |
| Practise | Three pictures, help after two tries, one more part to find |
| Develop | Every part to find; Ebony-Rose reads at Year 3 level |
| Challenge | Ebony-Rose: key words are hidden until tapped, and the quiz asks one "why" question about the experiment. Ezra: four pictures |
| Extend | Ebony-Rose: one more step in the quiz's "put in order", and one more thing to try in the experiment |

A quiz where every question has only two pictures needs them all right, so gold isn't won by luck.
A prediction is never a wrong answer. A wrong box in a sort gets a hint about that very sort.

## Mini games

A mini game belongs to a pack and sits at the end of its trail. It is always open. Finishing gives one to
three play stars (by how many were right first time, never by speed) and the best is kept. What a game may
say is in `src/discovery/minigames.ts`, and `checkMiniGame` checks its facts against the pack's cards.
**Planet Hop** (The planets): fly outwards from the Sun, planet by planet.

## Experiment Notebook

Every new thing tried in an experiment goes down in the notebook beside it, and stays in My Museum.
Ebony-Rose gets a table ("What I changed", "What happened"). Three tries that gave a number make a bar
chart, with one question to answer from the bars; at Extend the chart comes before the finding. Ezra
sticks in pictures with a smiley or a thinking face: nothing to read. What each try means is in
`museum/notebook.ts`. A save holds only short keys (at most 16 for each experiment).

## Discovery Stars, the Passport and ranks

Each exhibit has three stars: Explored, Tested and Quizzed. Three stars earn a stamp in the Explorer
Passport. Ranks: Junior Explorer (0), Explorer (9), Senior Explorer (24), Head Explorer (45), Curator
(every star). A rank is never lost, even when new exhibits open. Explorer, Senior Explorer and Curator
each bring a museum hat (plain, silver band, gold band) that waits in Brick Town's wardrobe. Old saves
get their stars from the stages already done.

## Mystery Crates

A finished exhibit comes back as a secret crate 3, 7, 21 and then every 60 days on, two a day at most.
Inside: three quick questions and one thing to find. It always opens. If fewer than two questions were
right first time, it keeps its place and comes back in two days; the gold is never taken away. Exhibits
finished before there were crates keep their three weeks. Two tablets keep the best of both.

## The museum to walk round

The hall is a 3D place (`museum/world3d.ts`, shapes in `museum/rooms3d.ts`): a round atrium under a glass roof with a door to
each gallery, Curio at his desk, Pip and any Mystery Crates, a globe (tap it for a fact from a finished exhibit) and the
stairs to My Museum. Walk with the thumb stick or arrow keys, or tap a door, a case, the floor or a picture in the bottom row.
Each case shows its six stages as a ring; gold when passed, a lilac bow when new. Walking up and pressing Open (or tapping
the case) lifts the glass, the toy hops out and says its `greet` line, and the usual panel opens with a blurred picture of the room behind it.

- One gallery is loaded at a time, and nothing is drawn while a panel is open.
- **Decision:** phones and tablets save battery by default, and still get the 3D museum at that gentler rate, as the classroom
  does. The flat hall (`screens/hall.ts`) is for devices with no WebGL, or when a grown-up turns Battery saver on. `?flatmuseum` forces it for tests.
- **Decision:** a case due for review shows as gold, not as a crate, so the crate stays a surprise.
- Triangles about 54,000 in the atrium and 45,000 in a gallery, 71 to 103 draw calls (Battery saver look). With Fancy graphics
  the shadows draw things twice: 122 to 165 calls, over the pack's target of 100.
- Sounds: chime, stamp, brush, clink, rattle, unwrap, hoot, and a `museum` tune that plays only while walking. `juice.ts` is right and wrong.
- Silly moments (`silly.ts`) happen at most once each in a visit. Reduced motion skips the waking and the fades.

![](screenshots/mu3d-atrium.jpg) ![](screenshots/mu3d-gallery-animals.jpg) ![](screenshots/mu3d-phone.jpg)

## The museum map (when the 3D museum is off)

A grown-up can choose "Simple map" for a child (Family Settings, the museum panel). It is also what
opens when a grown-up has turned Battery saver on, or the browser has no WebGL.

- The whole museum from above: a round atrium with Curio, and a room for every gallery with its
  picture and a light for each exhibit (grey new, teal begun, gold finished).
- Tapping a room zooms in to its cases, 88 px or bigger. Escape or "Back to the map" zooms out, with
  the keyboard back on the same room.
- My Museum is up the stairs; the Passport and the Mystery Crate are at the foot.

## Curio

His lines are in `src/homework/museum/curioLines.ts`: a set for each moment, for both ages (Ezra's
are 12 words at most), never the same one twice until the set has run out. There are 30 jokes, one at
most every three minutes, and only between stages. He blinks, bobs while he talks, waves, looks
through his magnifying glass on Investigate, and in the 3D museum walks to the next case.

## Fossil Dig (rocks)

Brush the sand off a tray to find three of five fossils: a finger, the mouse or the arrow keys. A
fossil pops out when 80% of it shows. The ones not found yet are buried first, so two digs find all
five. Found fossils stay on the shelf in My Museum (`progress.museum.fossils`), and all five earn the
Fossil Hunter stamp in the Passport. Ebony-Rose gets a question about how fossils form for each one,
answered by the rocks cards. There is no timer.

| | |
|---|---|
| ![](screenshots/mu-map.jpg) The map | ![](screenshots/mu-map-room-phone.jpg) A room (phone) |
| ![](screenshots/mu-fossil-dig.jpg) Fossil Dig | |

## How it is built

`src/homework/discovery.ts` opens the museum and looks after the keys. `museum/app.ts` knows who is
visiting and goes from screen to screen; the screens are in `museum/screens/`. Every screen has a "life":
going anywhere else clears its timers and stops anything still on its way, so nothing can pull a child
back or speak over the next screen. Use `app.later` or `ctx.later`, never a bare `setTimeout`.

## The science exhibitions (M2, batch 1)

Added 10 Dec: **Light and shadows**, **Magnets**, **Rocks and fossils** (with Mary Anning) and
**Weather**. They match Year 3 science (light, forces and magnets, rocks) and Year R (weather and
seasons). Facts were checked against:

- Britannica Kids (light, optics, magnets, rocks, soil);
- the Natural History Museum (how fossils form, and Mary Anning);
- the Met Office (clouds, the water cycle, rainbows, snow and wind);
- NASA (the Moon, and Sun safety).

The Met Office and Natural History Museum pages were read in full. Britannica blocks automated
reading, so its facts were checked from the passages quoted in search results.

## The science exhibitions (M2, batch 2)

Added 10 Dec: **How plants grow**, **Skeletons and muscles**, **My five senses** and
**Materials**. Each has all six stages, with a new lab:

- Plants: how seeds travel (blown by the wind, carried by animals, floating away).
- Skeletons: bend and straighten an arm and watch the biceps and triceps take turns.
- Senses: which sense finds out about a lemon, a bell, a rose, ice, a rainbow or a teddy.
- Materials: pick a material for each job (see-through, waterproof, keeps heat in).

Facts were checked against Britannica Kids and the RHS, as in batch 1.

## Six new exhibits (batch 3)

Added 25 Dec, with a seventh room, **Toys Long Ago / Toys Through Time**. Each has all six stages,
its own picture to investigate (`src/discovery/scenes4.ts`) and its own lab
(`src/homework/museum/labs4.ts`):

| Exhibit | The lab | Facts from |
|---|---|---|
| Bee and Flower | Send the bee from flower to flower, and see which can make seeds | Natural History Museum (insect pollination; what is honey), RHS (garden bees), National Geographic Kids (honey bees) |
| Minibeasts | Look under a log and count legs: 6, 8, 14 or none | Natural History Museum (classification; snails and slugs; spider webs; worms; pitfall trap), RHS (slugs and snails), National Geographic Kids (ladybirds) |
| Food and Teeth | Build a balanced plate | NASA (food for astronauts), RHS (broccoli; peaches), National Geographic Kids (digestion; body facts), British Museum (tooth decay), Natural History Museum (cleaning teeth) |
| The Seasons | Change the season; watch the tree, the Sun and the hours of daylight | Met Office (our seasons), RHS (deciduous trees) |
| Soil Sandwich | Fill a jar with the layers | Natural History Museum (life in soil; worms), RHS (under your feet; worm facts) |
| Old Toys, New Toys | Work out from what it is made of: long ago, or now? | British Museum (rag doll, wheeled horse, spinning tops, rocking horse print), Science Museum (DIY; plastic) |

Each card in a pack lists which of its pages it came from (`src`). The Met Office and Natural
History Museum pages were read directly. The others block automated reading, or can't be reached
from here, so their facts came from passages quoted in search results: **a grown-up should read
these six through once**, Food and Teeth most of all. No BBC, NHS or Britannica page could be read. Hours of daylight in the seasons
lab are rounded, for the middle of the UK in the middle of each season. Food is only ever
"everyday" or "sometimes".

## My Garden (a 3D garden room)

The Plants gallery has a door to **My Garden**: a real 3D garden behind the museum, one for each
child, saved with their progress (so it is on every tablet).

- The child's own animal walks round the garden: thumb stick, arrow keys, or tap where to go.
- Six wooden planters (twelve once all six have grown). Each has a **glass front**, so the seed
  and the roots can be seen growing down through the soil.
- Walk up to a planter, or tap it, to plant a seed (picked from seed packets), water it, or look
  closer. Looking closer brings the camera in to the planter, with the name, a fact for each
  stage, a growing bar and "Next: leaves in about 40 seconds".
- The **watering can** can be dragged with a finger and dropped on any planter. It also waters
  the planter you are next to when tapped, or with Enter or Space.
- Plants grow in real time, only while the soil is wet: seed, roots, shoot, leaves, bud, flower
  (about four and a half minutes). One watering lasts two and a half minutes. A thirsty planter
  shows a water drop and dry, pale soil, and the plant droops. It just waits; it never dies.
- Five flowers (sunflower, daisy, poppy, cornflower, marigold). After three have grown, apple and
  oak tree seeds open: sapling, young tree, then a tree with apples or acorns. Bees visit flowers.

## Real photos

All photos are **public domain** or under a **CC0 public-domain dedication**. They were copied
into the app (`src/discovery/photos/`), resized to about 800 px, with their hidden data removed.
**Nothing is fetched on the tablets.** Ebony-Rose sees who took each photo and its licence, as
plain text. Ezra sees a short caption that is read aloud.

| Exhibit | Photo | Credit | Licence |
|---|---|---|---|
| Tigers | Tiger on a log | John and Karen Hollingsworth, US Fish and Wildlife Service | Public domain |
| Tigers | Tiger cub fed from a bottle | US Fish and Wildlife Service | Public domain |
| Sunflowers | Field of sunflowers | Bruce Fritz, US Department of Agriculture | Public domain |
| Sunflowers | One sunflower, close up | US Fish and Wildlife Service, Midwest Region | Public domain |
| Octopuses | Common octopus among rocks | US National Marine Sanctuaries | Public domain |
| Octopuses | Octopus hiding in a rocky gap | David Burdick, NOAA | Public domain |
| Sunflowers | A bee on a sunflower | Preston Keres, US Department of Agriculture | Public domain |
| Hamsters | A golden hamster | Firelord | Public domain |
| Monkeys | A spider monkey on a branch | Thomas Hirsch | CC0 |
| Monkeys | White-faced capuchins in a troop | Jean-Baptiste Leca and Noëlle Gunst | Public domain |
| The Moon | The full Moon | NASA, JPL and USGS | Public domain |
| The Moon | Apollo 11 boot print | NASA, Buzz Aldrin | Public domain |
| The Moon | Earthrise | NASA, Bill Anders | Public domain |
| The planets | Earth from Apollo 17 | NASA | Public domain |
| The planets | Saturn (PIA06193) | NASA, JPL and Space Science Institute | Public domain |
| The planets | Jupiter's Great Red Spot (PIA01370) | NASA and JPL | Public domain |

Four downloaded photos were left out after looking at them: a blurry hamster, a monkey on a lead
near litter, a tiger behind glass, and a hamster whose credit could not be confirmed.
Later, the home server's own offline Wikipedia could be a source for more.

## Checks (`npm test`)

- `checkExhibit`: every part to find is on the picture and not too close to another part; each
  prediction's answer is backed by a card; order and sort tasks are big enough; no links;
  Ezra's sentences are short; pictures are safe drawings.
- Every lab renders and reaches its "find out" by trying the choices.
- Every design draws a safe picture for every choice.
- Every photo is public domain or CC0, has a credit and alt text, has no links, and is a small,
  local JPEG.

## The play-through (`npm run museum-autoplay`)

After a build, this plays the museum as a made-up Reception child (844 x 390, by touch) and a made-up
Year 3 child (1280 x 800, with the Enter key), in the 3D museum and on the flat map: into every gallery, the
sunflowers from Meet to the quiz, a Mystery Crate, Planet Hop, the passport and My Museum. It fails on any
error in the browser, a button under 56 px (72 px in Reception), or a 3D room over 120,000 triangles or 100
drawings. `-- --only ezra-3d-visit` plays one part. `-- --pictures` takes the pictures below again.

| Room | Triangles, drawings (tablet) |
|---|---|
| Atrium | 76k, 81 |
| Animal World (the fullest) | 71k, 90 |
| Planet Earth | 63k, 80 |

## The toys and Curio

`art/blender/museum/` makes Curio and one toy for each exhibit (`toy_<pack id>`). A toy's moving parts are
named for how they move (`turn`, `sway`, `nod`, `hop`, `swell`): see `toys3d.ts`. A case shows the exhibit's
picture until its toy has loaded, and keeps the picture if there is none.

## Tested

- My Garden, Ezra (844 x 390, touch): tap a planter to walk there, plant, water, roots, shoot,
  thirsty, drag the can onto the planter, leaves, bud, flower, all six grown, more room, an apple
  tree, saved, back to the museum. Ebony-Rose (1280 x 800, keyboard): the same, walking with the
  arrow keys and Enter. Time was skipped ahead with a test-only hook.

- Ezra (phone size, 844 x 390, touch only): Tigers from the hall to My Museum, all six stages.
- Ebony-Rose (1280 x 800, keyboard only): The planets, all six stages.
- This was in a desktop browser emulating those sizes. It has not been tried on a real tablet.

## Screenshots: the museum now

| | |
|---|---|
| ![](screenshots/mu2-hall-tablet-3d.jpg) The big hall | ![](screenshots/mu2-animals-tablet-3d.jpg) Animal World |
| ![](screenshots/mu2-earth-tablet-3d.jpg) Planet Earth | ![](screenshots/mu2-plants-phone-3d.jpg) The Garden Room on a phone |
| ![](screenshots/mu2-hall-phone-map.jpg) The flat map on a phone | ![](screenshots/mu2-investigate-phone-map.jpg) Investigate |
| ![](screenshots/mu2-experiment-tablet-map.jpg) Experiment, with the notebook | ![](screenshots/mu2-crate-phone-map.jpg) A Mystery Crate |
| ![](screenshots/mu2-planet-hop-tablet-map.jpg) Planet Hop | ![](screenshots/mu2-passport-tablet-map.jpg) The passport |
| ![](screenshots/mu2-my-museum-tablet-map.jpg) My Museum | ![](screenshots/mu2-sticker-phone-map.jpg) A sticker |

## Screenshots (Ebony-Rose, 1280 x 800), from before the 3D museum

| | |
|---|---|
| ![](screenshots/mu-01-hall.jpg) The museum hall | ![](screenshots/mu-02-exhibit.jpg) An exhibit's six stages |
| ![](screenshots/mu-03-meet.jpg) Meet, with a real photo | ![](screenshots/mu-04-photo.jpg) Real photo, with its credit |
| ![](screenshots/mu-05-investigate.jpg) Investigate: find the parts | ![](screenshots/mu-06-predict.jpg) Make a prediction |
| ![](screenshots/mu-07-experiment.jpg) Experiment: visit the planets | ![](screenshots/mu-08-order.jpg) Create: put the planets in order |
| ![](screenshots/mu-09-my-museum.jpg) My Museum | |
| ![](screenshots/mu-10-hall-science.jpg) The hall with the new galleries | ![](screenshots/mu-11-magnets.jpg) Magnets: test each object |
| ![](screenshots/mu-12-weather-ezra.jpg) Ezra's weather window (phone) | |

## Screenshots: My Garden

| | |
|---|---|
| ![](screenshots/mg-01-garden.jpg) The garden room (Ebony-Rose, 1280 x 800) | ![](screenshots/mg-02-seeds.jpg) Choosing a seed packet |
| ![](screenshots/mg-03-roots-phone.jpg) Roots through the glass (Ezra, phone) | ![](screenshots/mg-04-drag-can-phone.jpg) Dragging the watering can |
| ![](screenshots/mg-05-flower.jpg) A sunflower in flower, with a bee | ![](screenshots/mg-06-apple-tree-phone.jpg) An apple tree |
| ![](screenshots/mg-07-big-garden-phone.jpg) The bigger garden | |
