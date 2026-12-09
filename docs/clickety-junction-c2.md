# Clickety Junction – Milestone C2: the toy railway diorama

Meadowmere Valley is now in 3D, like a model railway on a big wooden table. It's drawn straight from the C1 sim, so the trains in 3D are the same trains the tests drive. To see it, open `/railway/` on the home server. That's a grown-ups' test page, and no child screen links to it yet. The flat map from C1 is at `/railway/?map`.

## What's in it

- **The table.** A baseboard of patchwork fields and rolling hills sits on a wooden table with legs, over a playroom floor. The board has painted green edges, like a real model railway board.
- **The track.** Ballast, sleepers and rails follow every curve and set of points in the track graph. There are signals with lamps that turn red or green as blocks are held. Round speed signs with one big number (2 or 3) face the trains coming in.
- **Platforms.** Every platform has a yellow edge line, a glowing **star** to stop on, lamps, and its stop's **picture sign** (shape, colour, picture and platform number, with no words). Stations with two platforms get an island platform between them.
- **Line features.** The long **viaduct** crosses the river on stone piers. The two **tunnels** run through hills with stone mouths. At the **level crossing**, the gates come down by themselves when a train is near, and a tractor waits.
- **Places.**
  - **Clickety Junction:** a station with a canopy and clock, a signal box, a footbridge, the turntable and the Train Yard shed.
  - **Appleby Farm:** a barn, cows, an orchard with apples, and the milk stand.
  - **Hollyhock Village:** cottages, a pond and market stalls.
  - **Millpond Mill:** a turning windmill, and the mill by the pond.
  - **Pebbleford Quarry:** stone heaps and a crane.
  - **Bluebell Halt:** the wood, a bench and a lamp.
  - **Brick Town:** its brick station.
  - **The countryside:** sheep, about 240 trees, a river and two ponds.

  All of this placement is data, in `data/regions/meadowmere/scenery.json`, so new regions can bring their own.
- **Trains.** The **Little Tank Engine** is green, with a tall chimney, a brass dome and bell, a cab with round windows and a front lamp. The **Yard Shunter** is a yellow diesel with black and yellow stripes. There are **coaches** (red and cream, windows in fives), open wagons and a guard's van with a red tail lamp. The wheels and rods turn with the distance travelled. **No faces.**
- **Steam.** Soft round puffs come from the chimney: more when working hard, a few at rest. All the steam is drawn in one go. If the device asks for reduced motion, there are fewer, gentler puffs.
- **Camera views.**
  - **Chase**, just behind and above the train.
  - **Cab**, from the driver's side, looking past the chimney.
  - **Window seat**, looking out across the countryside.
  - **Bird's eye**, the whole table.

  Tap the camera button, swipe sideways, or press C.
- **Day and night.** A gentle cycle: mostly day, then a warm dusk, then night. At night, station lamps, coach windows, the engine lamp and the shed windows glow, and stars come out. A test button fixes it to daytime, evening or night. The grown-ups' setting comes in C6.
- **Smooth motion.** The sim still steps 20 times a second. Trains are drawn between ticks, so they glide at the screen's own frame rate.

## Speed signs

The speed signs on points are gone. With them, the line was a forest of signs. There's now a **3** on the big corners, a **2** on the tight branch curves and a **2** on the viaduct. Fewer signs are easier for Ezra to follow.

## Performance

| | |
| --- | --- |
| Building the diorama | about 0.45 s |
| Draw calls per frame (shadows included) | about 310 |
| Triangles per frame (shadows included) | about 240,000 |
| JavaScript time per frame | about 2 to 4 ms |

To keep it cheap:
- Static scenery is merged into a few meshes.
- Trees, sheep, sleepers, signal lamps, platform lamps and steam are each drawn in a single call.
- Each train's fixed parts are merged, and each wheel is one mesh.

The shared stage lowers the screen resolution by itself if frames drop below 45 a second, and "Fast" graphics turns shadows off.

**I couldn't test on the iPad here.** The test browser draws with a software renderer, so its frame rate tells us nothing. Ezra's iPad check, 60 frames a second with the whole valley on screen, still needs doing on the real tablet.

## Checks

- 356 tests pass (3 new: scenery stays off the line and the validator catches a barn on the track; every stop has its scenery; no holiday props).
- Screenshot tour: no console errors.
- A swipe, the C key and a touch tap all change the camera.
- The safety check stays clean while the 3D view runs.

## Screenshots

- `screenshots/cj2-01-table.png`: the whole valley on its table.
- `screenshots/cj2-02-chase.png`: chase view.
- `screenshots/cj2-03-cab.png`: cab view.
- `screenshots/cj2-04-window.png`: window seat.
- `screenshots/cj2-05-shunter.png`: the Yard Shunter on the viaduct, heading for the tunnel.
- `screenshots/cj2-06-dusk.png`: dusk.
- `screenshots/cj2-07-night.png`: night.

## Not done yet (TODO)

- **Tilt-shift blur** at the edges. It's left out for now because a full-screen blur costs too much on a tablet. I could add it later for "Fancy" graphics only.
- **The child's avatar in the cab.** Its hands on the lever come with the cab controls in C3.
- **Weather** (rain, fog, snow) comes later, and snow arrives with Frostfell in C10.
- **TODO(guess):** one full day and night takes 6 minutes of play.

## Next: C3, the cab and Junior Driver

The Go and Stop buttons, the lever stage, speed signs and signals that matter, stopping zones with the star, the doors, and Toot's pointing help that fades as Ezra gets good, with every word spoken.
