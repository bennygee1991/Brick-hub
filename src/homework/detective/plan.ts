/** Which clues each word gets. The recipes are only lists of names: add a clue type to CLUES, and its name to a recipe. */
import { progressFor, type Child } from '../../family/family';
import { context } from './clues/context';
import { find } from './clues/find';
import { inSentence } from './clues/inSentence';
import type { Clue, ClueId } from './clues/kit';
import { magnifier } from './clues/magnifier';
import { meaning } from './clues/meaning';
import { readAlone } from './clues/readAlone';
import { secretNote } from './clues/secretNote';
import { structure } from './clues/structure';
import { sentenceOf } from './words';

export const CLUES: Record<Exclude<ClueId, 'trail' | 'code'>, Clue> = { find, magnifier, inSentence, readAlone, meaning, context, structure, secretNote };
type WordClue = keyof typeof CLUES;
/** One step: the first of these that this word can have. `tried`: only for words met that many times, or (`fresh`) only until then. */
interface Part { clue: WordClue[]; minLevel?: number; maxLevel?: number; tried?: number; fresh?: number; knownBelow?: number }
export const RECIPES: Record<'young' | 'old', { word: Part[]; cold: WordClue; finale: 'trail' | 'code' }> = {
  // Read it alone comes before the word has been said, or it would only be remembering
  young: { word: [{ clue: ['readAlone'], minLevel: 2, tried: 2, knownBelow: 2 }, { clue: ['magnifier'] }, { clue: ['inSentence'] }], cold: 'find', finale: 'trail' },
  // The secret note has the gap sentence in it, so a word met before goes straight there
  old: { word: [{ clue: ['meaning', 'magnifier'], maxLevel: 2 }, { clue: ['meaning', 'find'], minLevel: 3 }, { clue: ['context'], fresh: 2 }, { clue: ['context'], maxLevel: 1, tried: 2 }, { clue: ['secretNote'], minLevel: 2 }, { clue: ['structure'] }], cold: 'find', finale: 'code' },
};
export interface PlanItem { word: string; cold?: boolean; clues: WordClue[] }

export function buildPlan(c: Child, words: string[], cold: string[], level: number): PlanItem[] {
  const recipe = RECIPES[c.track === 'rocket' ? 'young' : 'old'];
  return [...cold.map((word): PlanItem => ({ word, cold: true, clues: [recipe.cold] })), ...words.map((word): PlanItem => {
    const w = progressFor(c.key).words[word.toLowerCase()], met = w ? w.right + w.wrong : 0, sentence = sentenceOf(c, word);
    return { word, clues: recipe.word.flatMap((p) => {
      if (level < (p.minLevel ?? 1) && !(p.knownBelow && level < p.knownBelow && w?.known)) return [];
      if (level > (p.maxLevel ?? 5) || met < (p.tried ?? 0) || (p.fresh !== undefined && met >= p.fresh)) return [];
      return p.clue.find((id) => CLUES[id].can(c, word, sentence)) ?? [];
    }) };
  })];
}
