/**
 * Tells a borrowed question another area's way. Number Rocket's questions talk about Beep and moon
 * rocks; Maths Quest tells them with acorns, and the Learning Arcade with ducks. Only the story words
 * and the things in the pictures change: the maths, the numbers and the clues stay as they are.
 */
import type { Question, Thing, Visual } from './questions';

export type Swaps = [RegExp, string][];

export function retellWith<Q extends Question>(q: Q, swaps: Swaps, thing: Thing, other?: (v: Visual) => Visual): Q {
  const say = (t: string | undefined) => t && swaps.reduce((acc, [re, to]) => acc.replace(re, to), t);
  const pic = (x: Visual | undefined): Visual | undefined => !x ? x
    : x.kind === 'rocks' || x.kind === 'groups' ? { ...x, item: x.item ?? thing }
      : other ? other(x) : x;
  return {
    ...q, say: say(q.say)!, ask: say(q.ask), text: say(q.text)!, clue: say(q.clue), hint: say(q.hint), answer: say(q.answer)!,
    visual: pic(q.visual), ...(q.choices ? { choices: q.choices.map((c) => say(c)!) } : {}), ...(q.choiceVisuals ? { choiceVisuals: q.choiceVisuals.map((x) => pic(x)!) } : {}),
  };
}
