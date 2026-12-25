/**
 * What a learning level means in the museum. The levels are the Homework Hub's
 * own (learning.ts, subject 'discovery'): Ezra starts at Explore and Ebony-Rose
 * at Develop, and it moves gently from their answers. Nothing is ever said to a
 * child about it. A young child always keeps the spoken words and the picture
 * answers, whatever the level, so nobody who can't read is ever asked to.
 */
import type { DiscoveryPack, OlderQ, YoungQ } from '../../discovery/types';
import type { Exhibit } from '../../discovery/exhibits';
import { progressFor, settingsFor, type Child } from '../../family/family';
import { levelFor, subjectState, type Level } from '../learning';
import { shuffled } from '../practice';

export interface MuseumPlan {
  level: Level;
  /** Short spoken words and picture answers. */
  easy: boolean;
  /** Picture answers in the quiz: at most (Explore), and at least. */
  options: number;
  /** Wrong tries before the right thing glows. */
  hintAfter: number;
  /** Challenge: the "why" question, and key words to guess before tapping. */
  challenge: boolean;
  /** Extend: one more step to order, one more thing to try. */
  stretch: boolean;
}

export function museumLevel(c: Child): Level {
  const p = progressFor(c.key), s = settingsFor(c.key);
  const young = c.track === 'rocket';
  // Nothing learnt or set yet: the little ones start with the most help
  if (young && !p.levels?.discovery && !s.subjects?.discovery?.level) subjectState(p, s, 'discovery').level = 1;
  return levelFor(p, s, 'discovery');
}

export function planFor(level: Level, young: boolean): MuseumPlan {
  const reads = !young;
  return {
    level,
    easy: young || level <= 2,
    options: level === 1 ? 2 : level <= 3 ? 3 : 4,
    hintAfter: level === 1 ? 1 : 2,
    challenge: reads && level >= 4,
    stretch: reads && level === 5,
  };
}

/** The parts to find: a few to start with, one more at Practise, all of them after that. */
export function findIds(e: Exhibit, plan: MuseumPlan): string[] {
  if (plan.level >= 3) return e.find.older;
  if (plan.level === 1) return e.find.young.slice(0, 3);
  const more = e.find.older.find((id) => !e.find.young.includes(id));
  return more ? [...e.find.young, more] : e.find.young;
}

/** Fits a picture question to the level. Extra wrong answers come from this pack's other questions. */
export function fitPictures(p: DiscoveryPack, q: YoungQ, want: number, r: () => number): YoungQ {
  const right = q.options[q.answer];
  let wrong = q.options.filter((_, k) => k !== q.answer);
  if (wrong.length > want - 1) wrong = shuffled(wrong, r).slice(0, want - 1);
  if (wrong.length < want - 1) {
    const has = new Set(q.options.map((o) => o.label));
    const spare = p.youngQuiz.filter((x) => x !== q).flatMap((x) => x.options.filter((_, k) => k !== x.answer))
      .filter((o) => !has.has(o.label) && !/^(yes|no)\b/i.test(o.label) && (has.add(o.label), true));
    // A yes or no question only ever has its own answers
    if (!/^(yes|no)\b/i.test(right.label)) wrong = [...wrong, ...shuffled(spare, r).slice(0, want - 1 - wrong.length)];
  }
  return { ...q, options: [right, ...wrong], answer: 0 };
}

/** The questions for one quiz, at this child's level. */
export function quizFor(p: DiscoveryPack, e: Exhibit | undefined, plan: MuseumPlan, r: () => number): (YoungQ | OlderQ)[] {
  if (plan.easy) return shuffled(p.youngQuiz, r).map((q) => fitPictures(p, q, plan.options, r));
  const qs = shuffled(p.olderQuiz, r).map((q): OlderQ => {
    if (!plan.stretch || q.kind !== 'order' || !q.extra) return q;
    const steps = [...q.steps], cards = [...q.cards];
    steps.splice(q.extra.at, 0, q.extra.step); cards.splice(q.extra.at, 0, q.extra.card);
    return { ...q, steps, cards };
  });
  if (plan.challenge && e?.why) qs.push({ kind: 'pick', ...e.why, card: e.experiment.card });
  return qs;
}

/**
 * How many right fill the object with gold: all but one. A picture quiz where
 * every question has only two answers needs them all, so it isn't won by luck.
 */
export const passMark = (total: number, twoChoices = false) => (twoChoices ? total : Math.max(1, total - 1));
export const onlyTwo = (qs: (YoungQ | OlderQ)[]) => qs.every((q) => !('kind' in q) && q.options.length === 2);
