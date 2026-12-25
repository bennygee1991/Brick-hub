/**
 * Learning levels, one per subject per child: Explore, Practise, Develop,
 * Challenge, Extend. A child's maths level never touches their spelling level,
 * and one child's never touches the other's.
 *
 * The level changes the teaching, not just the numbers: fewer or more answer
 * choices, the picture shown or not, an extra try, the hint sooner, typing the
 * answer instead of picking it, longer or shorter rounds.
 *
 * Automatic adjustment is gentle: one step at a time, at most once a day, only
 * after enough answers, and nothing is ever said to the child about it. A
 * grown-up can set the level, or switch automatic off. Develop is exactly how
 * the Hub behaved before levels, so nothing changes until the data says so.
 *
 * These are learning signals for a family, not grades or assessments.
 */
import type { ActivityId } from './activities';
import { dayKey } from '../family/family';

export type SubjectId = 'number' | 'tables' | 'spelling' | 'tricky' | 'french' | 'discovery';
export type Level = 1 | 2 | 3 | 4 | 5;

export const SUBJECTS: { id: SubjectId; name: string }[] = [
  { id: 'number', name: 'Maths (Number Rocket, Maths Quest)' },
  { id: 'tables', name: 'Times Tables' },
  { id: 'spelling', name: 'Spellings' },
  { id: 'tricky', name: 'Tricky Words' },
  { id: 'french', name: 'French' },
  { id: 'discovery', name: 'Discovery' },
];

/** Subjects whose questions follow the level today; the rest join as each area is rebuilt. */
export const LIVE_SUBJECTS: SubjectId[] = ['number', 'tables', 'spelling', 'tricky', 'french', 'discovery'];

export const LEVEL_NAMES: Record<Level, string> = { 1: 'Explore', 2: 'Practise', 3: 'Develop', 4: 'Challenge', 5: 'Extend' };
export const LEVEL_ABOUT: Record<Level, string> = {
  1: 'Lots of support: two choices, pictures, an extra try and an early clue',
  2: 'Guided practice: three choices, pictures and an early clue',
  3: 'More independence: the usual choices and pictures',
  4: 'Less help: no helper pictures, more choices',
  5: 'Reasoning: type the answer, no helper pictures, longer rounds',
};
/** Reception and Year 1 keep their pictures and never have to type, so the top levels mean something different. */
export const LEVEL_ABOUT_YOUNG: Record<Level, string> = {
  ...LEVEL_ABOUT,
  4: 'Less help: more choices, pictures stay',
  5: 'Stretch: more choices and longer rounds, pictures stay',
};
export const levelAbout = (l: Level, young: boolean) => (young ? LEVEL_ABOUT_YOUNG : LEVEL_ABOUT)[l];
export const DEFAULT_LEVEL: Level = 3;

export const SUBJECT_OF: Partial<Record<ActivityId, SubjectId>> = {
  rocket: 'number', maths3: 'number', tables: 'tables', speed: 'tables', arcade: 'number', spell: 'spelling', tricky: 'tricky', french: 'french', discover: 'discovery',
};

/** What a grown-up chose for one subject (kept in the child's homework settings). */
export interface SubjectSetting { level?: Level; auto?: boolean }
/** What the Hub has learnt about one subject (kept in the child's progress). */
export interface SubjectState {
  level: Level;
  /** First-try results since the level last changed (newest last, at most 30). */
  recent: boolean[];
  /** Day the level last changed. */
  changed?: string;
  /** Every level it has been at, with the day, for the grown-ups' "over time" view. */
  history?: { day: string; level: Level }[];
}

/** How the level changes a question round. */
export interface Teaching {
  /** Most answer choices to show (0 = as the question made them). */
  maxChoices: number;
  /** At least this many choices (pads out with near numbers where it can). */
  minChoices: number;
  /** Show helper pictures (a picture that IS the question always shows). */
  pictures: boolean;
  /** Wrong tries before the answer is shown. */
  tries: number;
  /** Show the clue after the first wrong try, not only with the answer. */
  earlyHint: boolean;
  /** Type number answers on the pad instead of picking (readers only). */
  typeAnswers: boolean;
  /** Questions in a round, compared with today's (1 = the same). */
  roundScale: number;
}

export function teaching(level: Level, young: boolean): Teaching {
  switch (level) {
    case 1: return { maxChoices: 2, minChoices: 0, pictures: true, tries: 3, earlyHint: true, typeAnswers: false, roundScale: 0.75 };
    case 2: return { maxChoices: 3, minChoices: 0, pictures: true, tries: 2, earlyHint: true, typeAnswers: false, roundScale: 1 };
    case 3: return { maxChoices: 0, minChoices: 0, pictures: true, tries: 2, earlyHint: false, typeAnswers: false, roundScale: 1 };
    case 4: return { maxChoices: 0, minChoices: 4, pictures: young, tries: 2, earlyHint: false, typeAnswers: false, roundScale: 1 };
    default: return { maxChoices: 0, minChoices: 4, pictures: young, tries: 2, earlyHint: false, typeAnswers: !young, roundScale: 1.25 };
  }
}

/** How many answers before an automatic change, and the accuracy that moves it. */
export const AUTO = { minAnswers: 12, up: 0.9, down: 0.55 };

interface Holder { levels?: Partial<Record<SubjectId, SubjectState>> }
interface Settings { subjects?: Partial<Record<SubjectId, SubjectSetting>> }

export function subjectState(p: Holder, s: Settings, id: SubjectId): SubjectState {
  p.levels ??= {};
  return (p.levels[id] ??= { level: s.subjects?.[id]?.level ?? DEFAULT_LEVEL, recent: [] });
}

/** The level in use: the grown-up's if automatic is off, otherwise the learnt one. */
export function levelFor(p: Holder, s: Settings, id: SubjectId): Level {
  const set = s.subjects?.[id];
  if (set && set.auto === false) return set.level ?? DEFAULT_LEVEL;
  return p.levels?.[id]?.level ?? set?.level ?? DEFAULT_LEVEL;
}

/**
 * Records one answer (right first time or not) and, if automatic is on, maybe
 * moves the level one step. Returns the change, for the grown-ups' history only.
 */
export function noteAnswer(p: Holder, s: Settings, id: SubjectId, firstTry: boolean, now = new Date()): 'up' | 'down' | null {
  const st = subjectState(p, s, id);
  st.recent = [...st.recent, firstTry].slice(-30);
  const set = s.subjects?.[id];
  if (set && set.auto === false) return null;
  const today = dayKey(now);
  if (st.changed === today || st.recent.length < AUTO.minAnswers) return null;
  const last = st.recent.slice(-20);
  const acc = last.filter(Boolean).length / last.length;
  let move: 'up' | 'down' | null = null;
  if (acc >= AUTO.up && st.level < 5) { st.level = (st.level + 1) as Level; move = 'up'; }
  else if (acc < AUTO.down && st.level > 1) { st.level = (st.level - 1) as Level; move = 'down'; }
  if (move) {
    st.changed = today;
    st.recent = [];
    st.history = [...(st.history ?? []), { day: today, level: st.level }].slice(-60);
  }
  return move;
}

/** A grown-up sets the level (and it becomes the starting point for automatic too). */
export function setLevel(p: Holder, s: Settings & { subjects?: Partial<Record<SubjectId, SubjectSetting>> }, id: SubjectId, level: Level, now = new Date()): void {
  s.subjects ??= {};
  s.subjects[id] = { ...(s.subjects[id] ?? {}), level };
  const st = subjectState(p, s, id);
  st.level = level;
  st.recent = [];
  st.changed = dayKey(now);
  st.history = [...(st.history ?? []), { day: dayKey(now), level }].slice(-60);
}

export function setAuto(s: Settings & { subjects?: Partial<Record<SubjectId, SubjectSetting>> }, id: SubjectId, auto: boolean, p?: Holder): void {
  s.subjects ??= {};
  // Turning automatic off keeps the level the child is on now
  const level = p ? subjectState(p, s, id).level : s.subjects[id]?.level;
  s.subjects[id] = { ...(s.subjects[id] ?? {}), auto, ...(level ? { level } : {}) };
}

/** Fits a choice question to the level: trims to fewer choices (always keeping the answer) or pads to more. */
export function fitChoices(choices: string[], answer: string, t: Teaching, rng: () => number): string[] {
  let out = [...choices];
  if (t.maxChoices && out.length > t.maxChoices) {
    const wrong = out.filter((c) => c !== answer);
    for (let i = wrong.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [wrong[i], wrong[j]] = [wrong[j], wrong[i]]; }
    const keep = new Set([answer, ...wrong.slice(0, t.maxChoices - 1)]);
    out = out.filter((c) => keep.has(c));
  }
  const n = Number(answer);
  if (t.minChoices && out.length < t.minChoices && out.length > 2 && Number.isInteger(n)) {
    // Only pads number answers, with near numbers that are not already there
    for (let d = 1; out.length < t.minChoices && d < 20; d++) {
      for (const v of [n + d, n - d]) if (v >= 0 && out.length < t.minChoices && !out.includes(String(v))) out.splice(Math.floor(rng() * (out.length + 1)), 0, String(v));
    }
  }
  return out;
}

/** Plain words for a grown-up: how a subject is going, from recent first tries. Never a grade. */
export function signal(st: SubjectState | undefined): 'not started' | 'confident' | 'practising' | 'might like more support' {
  if (!st || st.recent.length < 6) return st?.history?.length ? 'practising' : 'not started';
  const last = st.recent.slice(-20);
  const acc = last.filter(Boolean).length / last.length;
  return acc >= 0.85 ? 'confident' : acc >= 0.6 ? 'practising' : 'might like more support';
}
