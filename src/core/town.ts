/**
 * How the games talk to the town. Every game calls `town.report(...)`; the
 * town counts the events per player, and when the child comes back to the
 * village `town.checkUnlocks()` moves anything newly earned into `pending`
 * for the sparkle reveal.
 */
import { UNLOCKS, type Unlock, type UnlockContext } from '../town/unlocks';
import { commit, requirePlayer } from './state';
import type { GameId, Profile, TownEvent } from './types';

type Listener = (e: TownEvent, player: Profile) => void;
const listeners = new Set<Listener>();

function context(player: Profile): UnlockContext {
  return {
    count: (game, event) => player.town.stats[game]?.[event] ?? 0,
    last: (game, event) => player.town.last[`${game}:${event}`] as any,
  };
}

export const town = {
  report(e: TownEvent, player: Profile = requirePlayer()): void {
    const stats = (player.town.stats[e.game] ??= {});
    stats[e.event] = (stats[e.event] ?? 0) + 1;
    if (e.data) player.town.last[`${e.game}:${e.event}`] = e.data;
    commit();
    listeners.forEach((l) => l(e, player));
  },

  /** Move newly earned unlocks into `pending`. Returns the new ones. */
  checkUnlocks(player: Profile = requirePlayer(), list: Unlock[] = UNLOCKS): Unlock[] {
    const ctx = context(player);
    const have = new Set([...player.town.unlocked, ...player.town.pending]);
    const fresh = list.filter((u) => !have.has(u.id) && safe(() => u.when(ctx)));
    if (fresh.length) {
      player.town.pending.push(...fresh.map((u) => u.id));
      commit();
    }
    return fresh;
  },

  /** Unlocks waiting for their sparkle reveal. */
  pending(player: Profile = requirePlayer(), list: Unlock[] = UNLOCKS): Unlock[] {
    return player.town.pending.map((id) => list.find((u) => u.id === id)).filter((u): u is Unlock => !!u);
  },

  /** Call after the reveal animation has played. */
  markRevealed(ids: string[], player: Profile = requirePlayer()): void {
    player.town.pending = player.town.pending.filter((id) => !ids.includes(id));
    for (const id of ids) if (!player.town.unlocked.includes(id)) player.town.unlocked.push(id);
    commit();
  },

  count(game: GameId, event: string, player: Profile = requirePlayer()): number {
    return player.town.stats[game]?.[event] ?? 0;
  },

  on(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

function safe(fn: () => boolean): boolean {
  try {
    return !!fn();
  } catch {
    return false;
  }
}
