/**
 * Brick Town players on the home server, so each child's tablet shows both
 * children in the village and on the Town Hall boards, and nothing is lost if
 * a tablet is reset. Joined with the rules in merge.ts.
 */
import { migratePlayers } from '../core/migrate';
import { commit, getSave, onChange, session } from '../core/state';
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

type Json = any;
const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null;

/** The same data, whatever order it was written in. */
export function same(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = (o: Record<string, Json>) => Object.keys(o).filter((k) => o[k] !== undefined);
  const ka = keys(a);
  return ka.length === keys(b).length && ka.every((k) => same(a[k], b[k]));
}

/** Makes `mine` the same as `next`, keeping every object that is already there. */
export function patch<T>(mine: T, next: T): T {
  if (!isObj(mine) || !isObj(next) || Array.isArray(mine) !== Array.isArray(next)) return next;
  const m = mine as Record<string, Json>, n = next as Record<string, Json>;
  for (const k of Object.keys(m)) if (!(k in n)) delete m[k];
  for (const k of Object.keys(n)) m[k] = patch(m[k], n[k]);
  if (Array.isArray(mine)) mine.length = (next as Json).length;
  return mine;
}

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
      // A game is open and writing to its save: the server has our news, and theirs can wait
      if (session.playing) return;
      const theirs = reply.players ?? [];
      migratePlayers(theirs, null);
      const merged = mergePlayers(save.players, theirs, gone);
      if (same(merged, save.players)) return;
      // Screens hold on to the player they show, so each one is changed where it is
      save.players = merged.map((m) => { const mine = save.players.find((p) => p.id === m.id); return mine ? patch(mine, m) : m; });
      if (save.activePlayerId && !merged.some((p) => p.id === save.activePlayerId)) save.activePlayerId = null;
      applying = true;
      try { commit(); } finally { applying = false; }
      for (const p of save.players) hashes.set(p.id, hashOf(p));
    },
  });
}
