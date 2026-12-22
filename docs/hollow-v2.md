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
