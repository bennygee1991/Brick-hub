/**
 * The Scripture Garden's rules, kept apart from the screens so they can be
 * tested. Each of the family's scriptures is a plant. Five learning steps
 * grow it from bare soil to a flower (or a tree, for the key scriptures a
 * grown-up picks). A learnt plant looks a little thirsty when it is time for
 * a short review; it never wilts or dies.
 *
 * No Bible wording is used: the memory line is the reference and the lesson
 * in this app's own words.
 */
import type { Scripture } from './scriptures';
import { SCRIPTURES } from './scriptures';

export const STEPS = ['read', 'match', 'build', 'remember', 'said'] as const;
export type StepId = (typeof STEPS)[number];

export const STEP_INFO: Record<StepId, { name: string; young: string; older: string }> = {
  read: { name: 'Read it together', young: 'A grown-up reads it with you from the Bible.', older: 'Read it with a grown-up from your Bible.' },
  match: { name: 'Match it', young: 'Find the right picture.', older: 'Match the picture and the scripture.' },
  build: { name: 'Build it', young: 'Find the Bible book.', older: 'Put the book, chapter and verse together.' },
  remember: { name: 'Remember it', young: 'Say it, then say it again with words hidden.', older: 'Say it while the words disappear.' },
  said: { name: 'Say it to a grown-up', young: 'Say it to a grown-up.', older: 'Say it to a grown-up without looking.' },
};

export interface Plant {
  /** Steps finished, in order. */
  done: StepId[];
  /** When the grown-up tapped "Said it!" */
  learnt?: string;
  /** How many reviews ("waterings") since it was learnt. */
  reviews?: number;
  /** When it next looks thirsty. */
  due?: string;
  /** A key scripture: grows as a tree. */
  key?: boolean;
}

/** Days until the next review, after 0, 1, 2… reviews (then monthly). */
export const REVIEW_DAYS = [1, 3, 7, 14, 30];

export const emptyPlant = (): Plant => ({ done: [] });

/** 0 bare soil, 1 seed, 2 shoot, 3 leaves, 4 bud, 5 flower (or tree in blossom). */
export const stageOf = (p: Plant) => Math.min(5, p.done.length);

export const nextStep = (p: Plant): StepId | null => STEPS.find((s) => !p.done.includes(s)) ?? null;

const addDays = (iso: string, days: number) => new Date(new Date(iso).getTime() + days * 86400000).toISOString();

/** Marks a step done (only the next one counts). Returns true if the plant grew. */
export function completeStep(p: Plant, step: StepId, now = new Date().toISOString()): boolean {
  if (nextStep(p) !== step) return false;
  p.done.push(step);
  if (step === 'said') {
    p.learnt = now;
    p.reviews = 0;
    p.due = addDays(now, REVIEW_DAYS[0]);
  }
  return true;
}

export const isLearnt = (p: Plant) => !!p.learnt;
export const isThirsty = (p: Plant, now = new Date().toISOString()) => !!p.learnt && !!p.due && now >= p.due;

/** A review finished: the plant is happy again until the next one. */
export function water(p: Plant, now = new Date().toISOString()): void {
  if (!p.learnt) return;
  p.reviews = (p.reviews ?? 0) + 1;
  p.due = addDays(now, REVIEW_DAYS[Math.min(p.reviews, REVIEW_DAYS.length - 1)]);
}

/** Start a plant again (grown-ups only). Keeps whether it is a key scripture. */
export function resetPlant(p: Plant): Plant {
  return { done: [], key: p.key };
}

// ---------------------------------------------------------------- the activities

export type Rng = () => number;
export function shuffle<T>(xs: T[], rng: Rng = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** The right scripture and `n - 1` others, shuffled. */
export function choices(s: Scripture, n: number, rng: Rng = Math.random): Scripture[] {
  const others = shuffle(SCRIPTURES.filter((x) => x.id !== s.id), rng).slice(0, n - 1);
  return shuffle([s, ...others], rng);
}

/** "1 Thessalonians 5:18" → book "1 Thessalonians", chapter "5", verse "18". */
export function splitRef(ref: string): { book: string; chapter: string; verse: string } {
  const m = ref.match(/^(.*\S)\s+(\d+):(\d+)$/);
  if (!m) throw new Error(`Bad reference ${ref}`);
  return { book: m[1], chapter: m[2], verse: m[3] };
}

export const BOOKS = [...new Set(SCRIPTURES.map((s) => splitRef(s.ref).book))];

/** Ezra's build step: the right book and one other, shuffled. */
export function bookChoices(s: Scripture, rng: Rng = Math.random): string[] {
  const right = splitRef(s.ref).book;
  const other = shuffle(BOOKS.filter((b) => b !== right), rng)[0];
  return shuffle([right, other], rng);
}

export interface Tile { id: string; text: string; slot: 'book' | 'chapter' | 'verse' | null }
/** Ebony-Rose's build step: book, chapter and verse tiles, plus one spare book and one spare number. */
export function buildTiles(s: Scripture, rng: Rng = Math.random): Tile[] {
  const r = splitRef(s.ref);
  const otherBook = shuffle(BOOKS.filter((b) => b !== r.book), rng)[0];
  const used = new Set([r.chapter, r.verse]);
  const spare = shuffle(['1', '2', '3', '4', '6', '7', '9', '11', '12', '24', '31', '35'].filter((x) => !used.has(x)), rng)[0];
  return shuffle([
    { id: 'b', text: r.book, slot: 'book' as const },
    { id: 'c', text: r.chapter, slot: 'chapter' as const },
    { id: 'v', text: r.verse, slot: 'verse' as const },
    { id: 'x', text: otherBook, slot: null },
    { id: 'y', text: spare, slot: null },
  ], rng);
}

/** The line a child learns: the reference and the lesson, in the app's own words. */
export const memoryLine = (s: Scripture) => s.teaches;

export interface Word { text: string; hidden: boolean; hint: string }

/**
 * The memory line with some words hidden. Younger children get three goes
 * (all, half, none); older ones five (all, a third, two thirds, first letters, none).
 */
export function fadeLevels(young: boolean): number { return young ? 3 : 5; }

export function fade(line: string, level: number, young: boolean): Word[] {
  const words = line.split(/\s+/).filter(Boolean);
  const hint = (w: string) => w.replace(/^([^A-Za-z]*[A-Za-z])[A-Za-z'’]*/, '$1…');
  return words.map((w, i) => {
    let hidden: boolean;
    if (level <= 0) hidden = false;
    else if (young) hidden = level === 1 ? i % 2 === 1 : true;
    else if (level === 1) hidden = i % 3 === 1;
    else if (level === 2) hidden = i % 3 !== 0;
    else hidden = true;
    const showHint = !young && level === 3;
    return { text: w, hidden, hint: showHint ? hint(w) : '' };
  });
}
