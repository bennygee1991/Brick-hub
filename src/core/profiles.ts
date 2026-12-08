import { MAX_PLAYERS, newProfile } from './save';
import { commit, getSave } from './state';
import type { AnimalId, Profile } from './types';
import { fam, saveFamily } from '../family/family';

export function listPlayers(): Profile[] {
  return getSave().players;
}

export function canAddPlayer(): boolean {
  return getSave().players.length < MAX_PLAYERS;
}

export function addPlayer(name: string, animal: AnimalId, colour?: string): Profile {
  if (!canAddPlayer()) throw new Error(`At most ${MAX_PLAYERS} players`);
  const p = newProfile(name, animal, colour);
  getSave().players.push(p);
  commit();
  return p;
}

export function updatePlayer(id: string, patch: Partial<Pick<Profile, 'name' | 'animal' | 'colour'>>): void {
  const p = getSave().players.find((x) => x.id === id);
  if (!p) return;
  Object.assign(p, patch);
  if (patch.name !== undefined) p.name = patch.name.trim().slice(0, 16) || p.name;
  commit();
}

export function removePlayer(id: string): void {
  const s = getSave();
  s.players = s.players.filter((p) => p.id !== id);
  // Remember it, so the home server's copy doesn't bring it back.
  if (!fam().deletedPlayers.includes(id)) { fam().deletedPlayers.push(id); saveFamily(); }
  if (s.activePlayerId === id) s.activePlayerId = null;
  commit();
}

export function choosePlayer(id: string | null): void {
  getSave().activePlayerId = id;
  commit();
}
