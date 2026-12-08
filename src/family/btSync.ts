/**
 * Brick Town players on the home server, so each child's tablet shows both
 * children in the village and on the Town Hall boards, and nothing is lost if
 * a tablet is reset. Joined with the rules in merge.ts.
 */
import { commit, getSave, onChange } from '../core/state';
import type { Profile } from '../core/types';
import { fam } from './family';
import { mergePlayers } from './merge';
import { addSync, api, syncSoon } from './sync';

const hashes = new Map<string, string>();
let applying = false;

const hashOf = (p: Profile) => {
  const { updatedAt: _u, ...rest } = p;
  return JSON.stringify(rest);
};

/** Stamps players whose data changed since last time. */
function stamp(): boolean {
  let changed = false;
  for (const p of getSave().players) {
    const h = hashOf(p);
    if (hashes.get(p.id) !== h) {
      if (hashes.has(p.id) || !p.updatedAt) { p.updatedAt = new Date().toISOString(); changed = true; }
      hashes.set(p.id, h);
    }
  }
  return changed;
}

export function startPlayerSync(): void {
  stamp();
  onChange(() => {
    if (applying) return;
    if (stamp()) syncSoon();
  });
  addSync({
    name: 'bricktown-players',
    run: async () => {
      stamp();
      const save = getSave();
      const reply = await api<{ players: Profile[]; deleted: string[] }>('bt/sync', { players: save.players, deleted: fam().deletedPlayers });
      const gone = [...new Set([...fam().deletedPlayers, ...(reply.deleted ?? [])])];
      const merged = mergePlayers(save.players, reply.players ?? [], gone);
      if (JSON.stringify(merged) === JSON.stringify(save.players)) return;
      save.players = merged;
      if (save.activePlayerId && !merged.some((p) => p.id === save.activePlayerId)) save.activePlayerId = null;
      applying = true;
      try { commit(); } finally { applying = false; }
      for (const p of merged) hashes.set(p.id, hashOf(p));
    },
  });
}
