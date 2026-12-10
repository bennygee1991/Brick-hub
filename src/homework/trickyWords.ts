/**
 * Tricky words: helpers shared by the Word Detective Agency (detective/agency.ts).
 * Wrong choices are the child's other tricky words first, then real words that
 * look similar (same first letter or same length): never made-up words.
 */
import type { Child } from '../family/family';
import { playRecording } from '../family/recordings';
import { shuffled } from './practice';
import { speak } from './speech';

/** Real, common early-reading words (Reception to Year 2), for wrong choices. */
export const COMMON_WORDS = (
  'the to I no go into he she we me be was you they all are my her said have like so do some come were there little one when out what oh their people ' +
  'looked called asked could water where who again thought through work mouse many laughed because different any eye friends once please ' +
  'it in on up at and can get big mum dad had see look too day play went that this then them with from will for not but his him our your ' +
  'made came make here saw very put house about down back just now by has of is as an if off us old way new man time two three four five ' +
  'red blue cat dog sun run sit hop top pot pen pin bed hen hat bag van fox box zip yes'
).split(' ');

/** Three wrong choices for `word`: other tricky words first, then similar real words. */
export function distractors(word: string, own: string[], r: () => number = Math.random): string[] {
  const w = word.toLowerCase();
  const out: string[] = [];
  const add = (x: string) => { if (out.length < 3 && x.toLowerCase() !== w && !out.some((y) => y.toLowerCase() === x.toLowerCase())) out.push(x); };
  shuffled(own, r).forEach(add);
  const similar = COMMON_WORDS.filter((x) => x[0] === w[0] || x.length === w.length);
  shuffled(similar, r).forEach(add);
  shuffled(COMMON_WORDS, r).forEach(add);
  return out;
}

/** Says the word: the grown-up's recording if there is one, otherwise the tablet's voice. */
export async function sayWord(c: Child, word: string): Promise<void> {
  if (!(await playRecording(c.key, word))) await speak(word, { rate: 0.8 });
}
