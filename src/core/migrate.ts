/** Brings every game in the players' saves up to date when the app opens. The steps are in saveSteps.ts. */
import type { Store } from './save';
import { migrate, STEPS, type Step } from './saveSteps';
import type { GameId, Profile } from './types';

export { boltV2, dragonV2, latestVersion, migrate, STEPS, type Step } from './saveSteps';

export const versionOf = (p: Pick<Profile, 'saveV'>, id: GameId): number => p.saveV?.[id] ?? 1;
export const backupKey = (player: string, id: GameId, version: number): string => `bricktown_v2_before_${id}_v${version}_${player}`;

/** Brings every game in these players' saves up to date. Returns true if anything changed. */
export function migratePlayers(players: Profile[], store: Store | null, all: Partial<Record<GameId, Step[]>> = STEPS as Partial<Record<GameId, Step[]>>): boolean {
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
