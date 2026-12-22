# Pebble Hollow version 2

What changed in each session, newest last. The design is in the pack (`games/pebble-hollow`).

## M1: speaking and safe touches

- **Every bubble is spoken** (`hud.say`), each speaker a little differently. A new line stops the old one, and so does picking another tool. The round button on the bubble says it again. A bubble stays up at least 1.2 seconds plus 70 ms a letter.
- **A pinch never paints** (`touch.ts`). A finger waits 90 ms, or until it moves 6 px, before it paints. If a second finger lands later, the whole stroke is put back, growing farms and all. A mouse still paints at once.
- **Rooms and buildings wait for a tick on touch.** A tap shows the room see-through, green if it fits and red if not; a finger slides it about. The tick puts it in and the cross takes it away. Mouse and keyboard still place in one go.
- `ui/dismiss.ts` (shared): "say it again" works from inside a bubble without putting it away.
