/**
 * Word Toys. A word got right first time makes its toy: see-through on the first day, solid once it has
 * been right on two different days. A see-through toy comes round again sooner, so the word does too.
 * Ezra's toys are the picture words; Ebony-Rose's are wooden blocks for the words on her spelling lists.
 */
import { dayKey, type Child, type WordWorkshopSave } from '../../family/family';
import { activeWords } from '../../family/wordLists';
import { shuffled } from '../practice';
import { picFor } from './pics';
import { PWORDS, type PWord } from './phonics';
import { layeredSvg } from './sprites';

export type Toy = WordWorkshopSave['toys'][string];
export const isSolid = (t?: Toy): boolean => (t?.days.length ?? 0) >= 2;
export const isGhost = (t?: Toy): boolean => t?.days.length === 1;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
/** See-through, and more than two days since: time to see it again. */
export const isDue = (t: Toy | undefined, day = dayKey()): boolean => !!t && isGhost(t) && daysBetween(t.days[0], day) > 2;

/** The words that have a toy to make. */
export const toyWords = (c: Child): Set<string> => new Set((c.track === 'rocket' ? PWORDS.map((p) => p.w) : activeWords(c.key, 'spelling')).map((w) => w.toLowerCase()));

/** A word was right first time. Says whether that made a new toy, or made one solid. */
export function makeToy(w: WordWorkshopSave, word: string, day = dayKey()): 'new' | 'solid' | null {
  const t = (w.toys[word.toLowerCase()] ??= { made: 0, days: [] });
  t.made++;
  if (t.days.includes(day)) return null;
  t.days.push(day);
  return t.days.length === 1 ? 'new' : t.days.length === 2 ? 'solid' : null;
}

/** Picture words for a round, none twice: newer sounds come up more, and so does a see-through toy that is due. */
export function pickWords(pool: PWord[], n: number, o: { set: number; toys: WordWorkshopSave['toys']; not?: Set<string>; day?: string }, r: () => number): PWord[] {
  const tickets = pool.filter((p) => !o.not?.has(p.w)).flatMap((p) => Array<PWord>((p.set >= o.set - 1 ? 3 : 1) + (isDue(o.toys[p.w], o.day) ? 2 : 0)).fill(p));
  return [...new Set(shuffled(tickets, r))].slice(0, n);
}

/** A picture word's own little toy. The drawing is still what the questions show: it is the plainer one. */
const toyPic = (word: string, drawing: string): string => layeredSvg(drawing, 'ww_toys', `toy_${word}`, 32, 58, 0.36);
/** How a toy looks: its picture on an oak base, or a word block. */
export function toyLook(word: string, toy?: Toy): { cls: string; html: string } {
  const pic = PWORDS.some((p) => p.w === word) ? picFor(word) : null;
  return { cls: `ww-toy ${pic ? 'pic' : 'block'} ${isSolid(toy) ? 'solid' : toy ? 'ghost' : 'none'}`, html: pic ? toyPic(word, pic) : `<b>${word.replace(/[<>&]/g, '')}</b>` };
}
