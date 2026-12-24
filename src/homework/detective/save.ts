/** What Word Detectives remembers for a child, and bringing an older save up to date. */
import { progressFor, touchProgress, type Child, type DetectiveSave } from '../../family/family';
import { legacyFriend } from './friends';
import { gadgetsAt, rankAt } from './ranks';
import { HOODS, STORIES, storiesIn, type Story } from './stories';

/** Fills in whatever an older save doesn't have. Nothing already there is changed: cases and photos stay. */
export function upgrade(old: Partial<DetectiveSave> = {}): DetectiveSave {
  const cases = old.cases ?? 0, culprits = old.culprits ?? [], reached = Math.min(HOODS.length - 1, Math.floor(cases / 7)), first = old.v !== 2;
  return Object.assign(old, {
    v: 2 as const, cases, culprits, solved: old.solved ?? [], friends: old.friends ?? [...new Set(culprits.flatMap((k) => legacyFriend(k) ?? []))],
    rank: old.rank ?? rankAt(cases), gadgets: old.gadgets ?? gadgetsAt(cases), disguises: old.disguises ?? [], hood: first ? reached : old.hood ?? 0, open: first ? reached : old.open ?? 0,
    dailyStreakDays: old.dailyStreakDays ?? [], stickers: old.stickers ?? {}, met: old.met ?? {},
  });
}
export function detectiveOf(c: Child): DetectiveSave {
  const p = progressFor(c.key), d = p.detective;
  return d?.v === 2 && d.met ? d : (p.detective = upgrade(d));
}

export const solvedIn = (d: DetectiveSave, hood: number): number => storiesIn(hood).filter((s) => d.solved.includes(s.id)).length;
export const isOpen = (d: DetectiveSave, hood: number): boolean => hood <= d.open;
/** The next mystery here; when these are all solved, the next anywhere open; when everything is, round again from the start. */
export function nextStory(d: DetectiveSave, hood = d.hood): Story {
  const left = (s: Story) => !d.solved.includes(s.id);
  return storiesIn(hood).find(left) ?? STORIES.find((s) => left(s) && isOpen(d, HOODS.findIndex((h) => h.id === s.hood))) ?? STORIES[d.cases % STORIES.length];
}

/** A mystery is solved: counts it, keeps the friend, and opens the next neighbourhood after its seventh. Says what was new. */
export function solve(c: Child, story: Story, words: string[], day: string): { friend: boolean; opened: number | null } {
  const d = detectiveOf(c), hood = HOODS.findIndex((h) => h.id === story.hood);
  d.cases++;
  d.culprits = [...d.culprits, story.friend].slice(-40);
  const friend = !d.friends.includes(story.friend);
  if (friend) d.friends.push(story.friend);
  if (!d.solved.includes(story.id)) d.solved.push(story.id);
  // After a big case, everybody who lives there has come to the party
  if (story.big) for (const s of storiesIn(hood)) if (!d.friends.includes(s.friend)) d.friends.push(s.friend);
  for (const w of words) { const k = w.toLowerCase(); d.met[k] ??= hood; if (progressFor(c.key).words[k]?.known) d.stickers[k] ??= day; }
  let opened: number | null = null;
  if (solvedIn(d, hood) === 7 && d.open === hood && hood < HOODS.length - 1) { d.open = opened = hood + 1; }
  touchProgress(c.key);
  return { friend, opened };
}
