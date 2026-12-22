/** What the Word Workshop remembers for a child, and bringing an older save up to date. */
import { progressFor, type Child, type WordWorkshopSave } from '../../family/family';

export type WorkshopState = WordWorkshopSave;
/** Words kept to look at in the jar. How many there have been is `jarTotal`. */
export const JAR_SHOWN = 120;

/** Fills in whatever an older save doesn't have. Nothing already there is changed. */
export function upgrade(old: Partial<WordWorkshopSave> = {}): WordWorkshopSave {
  const jar = old.jar ?? [], seen = old.seen ?? [...new Set(jar)];
  return Object.assign(old, {
    v: 2 as const, stars: old.stars ?? {}, rounds: old.rounds ?? 0, jar, jarTotal: old.jarTotal ?? jar.length, seen, sounds: old.sounds ?? {},
    toys: old.toys ?? {}, buddies: old.buddies ?? [], medals: old.medals ?? {}, rules: old.rules ?? {}, shows: old.shows ?? {}, papers: old.papers ?? [],
    cosmetics: Object.assign(old.cosmetics ?? {}, { owned: old.cosmetics?.owned ?? [] }), parties: old.parties ?? 0, shelves: old.shelves ?? [],
  });
}

export function workshopOf(c: Child): WordWorkshopSave {
  const p = progressFor(c.key), w = p.wordWorkshop;
  return w?.v === 2 && w.seen ? w : (p.wordWorkshop = upgrade(w));
}

/** Puts words in the jar. Returns the ones that have never been in it. */
export function fillJar(w: WordWorkshopSave, words: string[]): string[] {
  const seen = new Set(w.seen), fresh = [...new Set(words)].filter((x) => !seen.has(x));
  w.seen.push(...fresh); w.jarTotal += fresh.length;
  w.jar = [...w.jar, ...fresh].slice(-JAR_SHOWN);
  return fresh;
}
