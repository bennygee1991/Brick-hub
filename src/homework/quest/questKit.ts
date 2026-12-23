/** What a story Quest is made of. The Quests themselves are in questsR.ts and quests3.ts. */
import { int, pick, shuffle, type Question, type Rng, type Visual } from '../questions';
export type { Rng };
import type { FriendId } from './friends';

export interface Step {
  /** A few words for the step's card. */
  card: string;
  q: Question;
}
export interface QuestStory {
  /** Told by the friend at the start, and read again whenever it is wanted. */
  say: string;
  /** Shown with any step that has no picture of its own. */
  picture?: Visual;
  steps: Step[];
  final: Step;
  /** The final answer worked out from nothing but the answers to the steps (and what the story says). The tests use it. */
  leads(answers: string[]): string;
}
export interface QuestTemplate { id: string; region: string; track: 'R' | '3'; friend: FriendId; intro(r: Rng): QuestStory }

/** The last step is the final question. */
export const quest = (say: string, all: Step[], leads: (n: number[], t: string[]) => string | number, picture?: Visual): QuestStory =>
  ({ say, picture, steps: all.slice(0, -1), final: all[all.length - 1], leads: (t) => String(leads(t.map((x) => parseInt(x, 10)), t)) });

/** Three numbers to choose from, close together and all different. */
export function three(r: Rng, n: number, lo = 1, hi = 10): string[] {
  const near = shuffle(r, [n - 2, n - 1, n + 1, n + 2].filter((x) => x >= lo && x <= hi)).slice(0, 2);
  return shuffle(r, [n, ...near]).map(String);
}
export const money = (p: number) => (p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`);
export { int, pick, shuffle };
