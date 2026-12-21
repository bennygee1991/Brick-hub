/**
 * The one live copy of the save. Everything reads and writes through here so
 * changes are saved straight away and screens can listen for updates.
 */
import { loadSave, writeSave, type Store } from './save';
import type { Profile, SaveData } from './types';

type Listener = (save: SaveData) => void;

let save: SaveData | null = null;
let store: Store | null | undefined;
const listeners = new Set<Listener>();

export function initState(customStore?: Store | null): SaveData {
  store = customStore;
  save = customStore === undefined ? loadSave() : loadSave(customStore);
  return save;
}

export function getSave(): SaveData {
  if (!save) initState();
  return save!;
}

export function commit(): void {
  const s = getSave();
  if (store === undefined) writeSave(s);
  else writeSave(s, store);
  listeners.forEach((l) => l(s));
}

export function onChange(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * True while a game is open. It holds on to parts of the save as it plays, so news from other
 * tablets waits until it closes (see family/btSync.ts).
 */
export const session = { playing: false };

export function activePlayer(): Profile | null {
  const s = getSave();
  return s.players.find((p) => p.id === s.activePlayerId) ?? null;
}

export function requirePlayer(): Profile {
  const p = activePlayer();
  if (!p) throw new Error('No player chosen');
  return p;
}
