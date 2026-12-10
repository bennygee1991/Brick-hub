# Discovery Museum

The Discovery Table has grown into the **Discovery Museum**. Every topic pack (see
[discovery-table.md](discovery-table.md) for how packs are written and checked) is now an
**exhibit** in a gallery. **Curio**, an owl guide in a cap with a magnifying glass, shows the way.

## Galleries

| Gallery | Ezra sees | Ebony-Rose sees | Exhibits |
|---|---|---|---|
| Plants | Garden Room | Plant Lab | Sunflowers |
| Animals | Animal House | Animal World | Tigers, Monkeys, Hamsters, Octopuses |
| Space | Sky Room | Space Gallery | The Moon, The planets |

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
5. **Create**: make something for **My Museum**.
   - Put in order: the sunflower life cycle, a hamster's night, a Moon diary, the eight planets.
   - Sort: monkey or ape.
   - Design: your own tiger (coat, stripes, face, tail) or octopus (colour and pattern).
6. **Discover**: the quiz. Passing it earns the sticker, as before.

Each case in the hall shows six dots, one per stage, filling in green.

**My Museum** (the gold button) shows each finished exhibit in a frame: the child's design, the
order strip or the sort, with the sticker in the corner.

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
| The planets | Saturn (PIA06193) | NASA, JPL and Space Science Institute | Public domain |
| The planets | Jupiter's Great Red Spot (PIA01370) | NASA and JPL | Public domain |

More are listed in `src/discovery/photos.ts`, waiting to be downloaded: Moon (full Moon, Apollo 11
boot print, Earthrise), a sunflower with a bee, hamsters, monkeys (one is CC0)
and Earth from Apollo 17. A photo only appears once its file is in the folder, and each one is
looked at before it goes in. Wikimedia limits how fast pictures can be downloaded, so they are
fetched slowly. Later, the home server's own offline Wikipedia could be used as a source instead.

## Checks (`npm test`)

- `checkExhibit`: every part to find is on the picture and not too close to another part; each
  prediction's answer is backed by a card; order and sort tasks are big enough; no links;
  Ezra's sentences are short; pictures are safe drawings.
- Every lab renders and reaches its "find out" by trying the choices.
- Every design draws a safe picture for every choice.
- Every photo is public domain or CC0, has a credit and alt text, has no links, and is a small,
  local JPEG.

## Tested

- Ezra (phone size, 844 x 390, touch only): Tigers from the hall to My Museum, all six stages.
- Ebony-Rose (1280 x 800, keyboard only): The planets, all six stages.
- This was in a desktop browser emulating those sizes. It has not been tried on a real tablet.

## Screenshots (Ebony-Rose, 1280 x 800)

| | |
|---|---|
| ![](screenshots/mu-01-hall.jpg) The museum hall | ![](screenshots/mu-02-exhibit.jpg) An exhibit's six stages |
| ![](screenshots/mu-03-meet.jpg) Meet, with a real photo | ![](screenshots/mu-04-photo.jpg) Real photo, with its credit |
| ![](screenshots/mu-05-investigate.jpg) Investigate: find the parts | ![](screenshots/mu-06-predict.jpg) Make a prediction |
| ![](screenshots/mu-07-experiment.jpg) Experiment: visit the planets | ![](screenshots/mu-08-order.jpg) Create: put the planets in order |
| ![](screenshots/mu-09-my-museum.jpg) My Museum | |
