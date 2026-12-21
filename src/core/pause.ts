/**
 * The shared pause (the pause card and how-to-play cards in every game): while it is on,
 * stages keep drawing slowly but no game moves, and the clock time behind it is lost.
 */
export const gamePause = { on: false };
const watchers = new Set<() => void>();

export function setGamePaused(on: boolean): void {
  if (gamePause.on === on) return;
  gamePause.on = on;
  watchers.forEach((f) => f());
}

/** Called whenever the game pauses or goes on. Returns a function that stops listening. */
export function onGamePause(f: () => void): () => void {
  watchers.add(f);
  return () => { watchers.delete(f); };
}
