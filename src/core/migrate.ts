/**
 * Changing the shape of a game's save without losing anything.
 *
 * Each game's save has a version, kept beside it in `profile.saveV` (none means 1, how every
 * game was when this was written). To change a shape, add a numbered step to STEPS:
 *
 *   bolt: [{ to: 2, run: (old) => ({ ...old, hats: [] }) }],
 *
 * with a test that loads tests/fixtures/saves/ and finds nothing lost. Steps live here, not in
 * the game's own folder, because every save is brought up to date when the app opens.
 *
 * - The save as it was is kept once, under its own key, before the first step runs.
 * - A step that fails leaves the save exactly as it was.
 * - A save from a later version than this app knows is left alone.
 */
import type { Store } from './save';
import type { GameId, Profile } from './types';

export interface Step { to: number; run: (old: any) => unknown }
export const STEPS: Partial<Record<GameId, Step[]>> = {};

export const versionOf = (p: Pick<Profile, 'saveV'>, id: GameId): number => p.saveV?.[id] ?? 1;
export const backupKey = (player: string, id: GameId, version: number): string => `bricktown_v2_before_${id}_v${version}_${player}`;

/** Brings one game's save up to date. Pure: the save passed in is never changed. */
export function migrate(id: GameId, saved: unknown, version = 1, steps: Step[] = STEPS[id] ?? []): { saved: unknown; version: number } {
  const todo = steps.filter((s) => s.to > version).sort((a, b) => a.to - b.to);
  if (!todo.length || saved === undefined || saved === null) return { saved, version };
  let next: unknown = structuredClone(saved);
  try { for (const s of todo) next = s.run(next); } catch (e) {
    console.warn(`The ${id} save could not be brought up to date, so it was left as it was`, e);
    return { saved, version };
  }
  if (next === undefined || next === null) return { saved, version };
  return { saved: next, version: todo[todo.length - 1].to };
}

/** Brings every game in these players' saves up to date. Returns true if anything changed. */
export function migratePlayers(players: Profile[], store: Store | null, all: Partial<Record<GameId, Step[]>> = STEPS): boolean {
  let changed = false;
  for (const p of players) for (const [id, steps] of Object.entries(all) as [GameId, Step[]][]) {
    const was = p.games?.[id], from = versionOf(p, id);
    if (was === undefined || was === null) continue;
    const r = migrate(id, was, from, steps);
    if (r.version === from) continue;
    const key = backupKey(p.id, id, from);
    try { if (store && store.getItem(key) === null) store.setItem(key, JSON.stringify(was)); } catch { /* no room: the change still goes ahead */ }
    p.games[id] = r.saved;
    p.saveV = { ...p.saveV, [id]: r.version };
    changed = true;
  }
  return changed;
}
