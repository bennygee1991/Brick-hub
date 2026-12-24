/** What French Town remembers for a child, and bringing an older save up to date. */
import { dayKey, progressFor, touchProgress, type Child } from '../../family/family';
import { upFrench, type FrenchTownSave } from '../../family/frenchMerge';
import { isKnown, wordId } from './memory';
import { PLACES, setItems, setsFor, type FrenchItem, type Place } from './words';

export type { FrenchTownSave };
/** Bronze: the job. Silver: the harder job. Gold: every word of the place known. */
export const STAMPS = ['bronze', 'silver', 'gold'] as const;
export type StampKind = (typeof STAMPS)[number];

/** Version 1 was just a list of places with their one stamp: each becomes a bronze. */
export const migrateFrenchTown = (old: unknown, today = dayKey()): FrenchTownSave => upFrench(old, today);

export function frenchOf(c: Child): FrenchTownSave {
  const p = progressFor(c.key), have = p.frenchTown;
  return have?.v === 2 && have.words && have.stamps ? have : (p.frenchTown = migrateFrenchTown(have));
}
export const wordsOf = (c: Child) => frenchOf(c).words;
export const hasStamp = (c: Child, place: string, kind: StampKind) => !!frenchOf(c).stamps[place]?.[kind];
/** Gives a stamp. False if it was there already. */
export function giveStamp(c: Child, place: string, kind: StampKind): boolean {
  if (hasStamp(c, place, kind)) return false;
  (frenchOf(c).stamps[place] ??= {})[kind] = dayKey();
  touchProgress(c.key);
  return true;
}
/** Stamps so far, and how many there are to get in the places there are today. */
export const stampCount = (c: Child) => PLACES.reduce((n, p) => n + STAMPS.filter((k) => hasStamp(c, p.id, k)).length, 0);
export const STAMPS_IN_ALL = PLACES.length * STAMPS.length;

/** The words a child has at a place: every one in its sets. */
export const placeWords = (p: Place, c: Child): FrenchItem[] => setsFor(p, c.track === 'rocket').flatMap((s) => setItems(s, c.track === 'rocket', c.displayName));
/** How many words of a place (or the whole town) a child knows, and how many there are. */
export function wordsKnown(c: Child, place?: Place): { known: number; of: number } {
  const w = wordsOf(c), all = [...new Set((place ? [place] : PLACES).flatMap((p) => placeWords(p, c).map((i) => wordId(p.id, i.fr))))];
  return { known: all.filter((id) => isKnown(w[id])).length, of: all.length };
}
