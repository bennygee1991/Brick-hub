/**
 * Which French words a child knows, and when each should come back.
 *
 * A word is met (0), then heard (1, right first time once), known (2, right
 * first time on two different days) and a star (3, still right after three days
 * or more away). A word got wrong slips back one step and comes back tomorrow.
 * Nothing here is ever shown as a mark. No screen, so it can all be tested.
 */
export interface FrenchWord { seen: number; right: number; wrong: number; level: 0 | 1 | 2 | 3 | 4; /** YYYY-MM-DD. */ due?: string; /** The last day it was right first time. */ last?: string }
export type FrenchWords = Record<string, FrenchWord>;

/** Days until a word comes back, by the level it has reached. */
export const GAPS = [1, 3, 7, 14, 30] as const;
export const KNOWN = 2;

export const wordId = (place: string, fr: string) => `${place}:${fr.replace(/’/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()}`;
const dayNo = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 864e5);
export const plusDays = (day: string, n: number) => new Date((dayNo(day) + n) * 864e5).toISOString().slice(0, 10);

const blank = (): FrenchWord => ({ seen: 0, right: 0, wrong: 0, level: 0 });

/** Seen on a card: met, but it says nothing about knowing it. */
export function meet(words: FrenchWords, id: string): void { (words[id] ??= blank()).seen++; }

/** One answer about a word. `firstTry` is false if it took more than one go. */
export function record(words: FrenchWords, id: string, firstTry: boolean, today: string): FrenchWord {
  const w = (words[id] ??= blank());
  w.seen++;
  if (!firstTry) {
    w.wrong++;
    if (w.level > 1) w.level = (w.level - 1) as FrenchWord['level'];
    w.due = plusDays(today, 1);
    return w;
  }
  w.right++;
  const gap = w.last ? dayNo(today) - dayNo(w.last) : null;
  if (gap === 0 && w.level > 0 && w.due && w.due > plusDays(today, 1)) return w;   // Again the same day proves nothing new
  if (w.level === 0) w.level = 1;
  else if (w.level === 1 && gap !== null && gap > 0) w.level = 2;
  else if (w.level === 2 && gap !== null && gap >= 3) w.level = 3;
  w.last = today;
  w.due = plusDays(today, GAPS[w.level]);
  return w;
}

/** The words of a pool that should come back today, the longest waiting first. */
export function dueWords(words: FrenchWords, today: string, pool: string[]): string[] {
  return pool.filter((id) => words[id]?.due && words[id].due! <= today).sort((a, b) => dayNo(words[a].due!) - dayNo(words[b].due!));
}

/**
 * Words for a round: mostly ones due, some met lately, a few new. Never the same
 * one twice. When there aren't enough of one kind the others fill in, new ones last.
 */
export function pickWords(words: FrenchWords, today: string, pool: string[], n: number, rng: () => number, o: { young?: boolean } = {}): string[] {
  const mix = <T>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const all = [...new Set(pool)], want = Math.min(n, all.length);
  const due = dueWords(words, today, all), isDue = new Set(due);
  const recent = mix(all.filter((id) => words[id] && !isDue.has(id)));
  const fresh = mix(all.filter((id) => !words[id]));
  const news = Math.min(fresh.length, o.young ? Math.floor(want / 5) || 1 : Math.max(1, Math.round(want * 0.1)));
  const dues = Math.min(due.length, Math.ceil(want * 0.6), want - news);
  const out = [...due.slice(0, dues), ...recent.slice(0, want - dues - news)];
  for (const more of [due.slice(dues), recent, fresh]) for (const id of more) if (out.length < want - (more === fresh ? 0 : news) && !out.includes(id)) out.push(id);
  return mix(out);
}
export const isKnown = (w: FrenchWord | undefined) => !!w && w.level >= KNOWN;
