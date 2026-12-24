/** Finding the right wrong words, and taking a word out of its sentence. */
import { listsFor } from '../../family/wordLists';
import type { Child } from '../../family/family';
import { shuffled } from '../practice';
import { sentenceFor, word3 } from './bank';
import { same } from './clues/kit';

/** Words that look a bit like `word` (same first letter or a similar length), from `pool`. */
export function lookalikes(word: string, pool: string[], n: number, r: () => number): string[] {
  const w = word.toLowerCase();
  const near = pool.filter((x) => !same(x, w) && (x[0].toLowerCase() === w[0] || Math.abs(x.length - w.length) <= 1));
  const out: string[] = [];
  for (const x of [...shuffled(near, r), ...shuffled(pool, r)]) if (out.length < n && !same(x, w) && !out.some((y) => same(y, x))) out.push(x);
  return out;
}
/** The sentence for a word in this child's lists: the grown-up's own sentence first, then the bank's. */
export function sentenceOf(c: Child, word: string): string | null {
  for (const l of listsFor(c.key, 'tricky')) { const s = l.sentences?.[word] ?? l.sentences?.[word.toLowerCase()]; if (s) return s; }
  return sentenceFor(word);
}
/** The sentence with the word taken out (___), if the word is really in it. */
export function gapOf(sentence: string, word: string): string | null {
  const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  return re.test(sentence) ? sentence.replace(re, '___') : null;
}
export const gapFor = (word: string, sentence: string | null): string | null => word3(word)?.gap ?? (sentence ? gapOf(sentence, word) : null);
