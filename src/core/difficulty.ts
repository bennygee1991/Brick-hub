/**
 * Difficulty, set per player by a grown-up. Easy is the old "helper" mode;
 * Normal is a fair challenge for a confident 6-8 year old; Hard and Expert
 * are for children who finish most of a modern console platformer.
 *
 * Games read one small set of numbers (a Tune), so "harder" means the same
 * kind of thing everywhere: quicker enemies and rivals, fewer hearts, less
 * time, and fewer safety nets.
 */
import type { Profile } from './types';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'hard', 'expert'];

export interface Tune {
  id: Difficulty;
  /** Helper features on: auto-aim, guide glows, endless hearts, slower everything. */
  assist: boolean;
  /** Speed of enemies, bosses and hazards (1 = as designed). */
  pace: number;
  /** Hearts the hero starts with, in games that have hearts. */
  hearts: number;
  /** Checkpoints work. Off on Expert: back to the start every time. */
  checkpoints: boolean;
  /** Out of hearts: true = start the level again, false = back to the last checkpoint. */
  restartLevel: boolean;
  /** Time allowed for timed jobs and chases (1 = as designed). */
  time: number;
  /** How quick rival racers and pilots are (1 = as designed). */
  rival: number;
  /** Rubber-banding: how much rivals ahead ease off (1 = not at all). */
  catchUp: number;
}

export const TUNES: Record<Difficulty, Tune> = {
  easy: { id: 'easy', assist: true, pace: 0.72, hearts: 5, checkpoints: true, restartLevel: false, time: 1.35, rival: 0.9, catchUp: 0.84 },
  normal: { id: 'normal', assist: false, pace: 1, hearts: 3, checkpoints: true, restartLevel: false, time: 1, rival: 1, catchUp: 0.93 },
  hard: { id: 'hard', assist: false, pace: 1.18, hearts: 2, checkpoints: true, restartLevel: true, time: 0.85, rival: 1.06, catchUp: 1 },
  expert: { id: 'expert', assist: false, pace: 1.32, hearts: 1, checkpoints: false, restartLevel: true, time: 0.75, rival: 1.1, catchUp: 1 },
};

/** Whether a tap anywhere on the right jumps: a grown-up's choice, else on for Easy. */
export const tapJumpOf = (p: Pick<Profile, 'tapJump' | 'difficulty' | 'assist'>): boolean => p.tapJump ?? difficultyOf(p) === 'easy';

export const DIFFICULTY_NAMES: Record<Difficulty, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };
export const DIFFICULTY_COLOURS: Record<Difficulty, string> = { easy: '#7BC74D', normal: '#3BA7E8', hard: '#F5A524', expert: '#E5484D' };

const isDifficulty = (v: unknown): v is Difficulty => typeof v === 'string' && (DIFFICULTY_ORDER as string[]).includes(v);

/**
 * A player's difficulty. Players from before difficulty existed get Normal
 * (the old default helper mode was too gentle), or Hard if a grown-up had
 * already turned the helper off.
 */
export function difficultyOf(p: Pick<Profile, 'difficulty' | 'assist'>): Difficulty {
  if (isDifficulty(p.difficulty)) return p.difficulty;
  return p.assist === false ? 'hard' : 'normal';
}

export function tuneFor(d: Difficulty): Tune { return TUNES[d] ?? TUNES.normal; }

/** Small coloured dial: 1 to 4 filled segments. */
export function difficultyIcon(d: Difficulty): string {
  const n = DIFFICULTY_ORDER.indexOf(d) + 1;
  const c = DIFFICULTY_COLOURS[d];
  const segs = [0, 1, 2, 3].map((i) => `<rect x="${6 + i * 13.5}" y="${40 - i * 9}" width="10" height="${16 + i * 9}" rx="3" fill="${i < n ? c : '#D6DEE8'}"/>`).join('');
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${segs}</svg>`;
}
