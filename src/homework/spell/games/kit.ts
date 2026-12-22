/** What every Word Workshop game is given: the child, the screen, and the ways of asking that they share. */
import type { Child } from '../../../family/family';
import type { Level, Teaching } from '../../learning';
import type { Shell } from '../../practice';
import type { PWord, Sound } from '../phonics';
import type { StationId } from '../stations';

export type Rng = () => number;
/** One question. It draws itself, then says whether it was right first time and which word it was for. */
export type Item = (done: (ok: boolean, word?: string, rule?: string) => void) => void;

export interface Choice {
  top: (HTMLElement | null)[];
  options: { el: HTMLElement; right: boolean }[];
  ask: () => void;
  /** Said once it is right, before moving on. */
  after?: (tries: number) => Promise<unknown>;
  done: (ok: boolean) => void;
  cls?: string;
  /** False for the first half of a two-part question. */
  count?: boolean;
}

export interface Kit {
  c: Child;
  young: boolean;
  r: Rng;
  s: Shell;
  level(): Level;
  teach(): Teaching;
  nChoices(): number;
  /** The phonics set school has reached. */
  set(): number;
  /** The sounds and words he can use so far. */
  sounds(): Sound[];
  pool(): PWord[];
  /** How he is getting on with one sound, to add to. */
  sound(id: string): { right: number; wrong: number };
  /** Puts things to choose from in a mixed order, the ones whose rule needs more practice more likely first. */
  byRule<T>(xs: T[], key: (x: T) => string): T[];
  /** Picture words for this round that no other game in it has. Newer ones, and ghost toys due again, come up more. */
  take(n: number): PWord[];
  others(p: PWord, k: number, ok?: (q: PWord) => boolean): PWord[];
  /** Is this round still on the screen? Ask when something starts, and check before carrying on. */
  live(): () => boolean;
  /** Says things one after another, stopping if the child moves on or asks again. */
  talk(...steps: (() => unknown)[]): Promise<void>;
  /** After a wait, if the round is still going. */
  later(fn: () => void, ms: number): void;
  /** It was right: a note, a squash and sparkles. */
  good(el: Element | null, first?: boolean): void;
  /** Counts one answer: the learning level, today's goal and tickets. */
  note(ok: boolean, secs: number): void;
  choose(id: StationId, o: Choice): void;
  /** Shows a step that isn't buttons to choose from. */
  show(id: StationId, cls: string, ...parts: (HTMLElement | null)[]): void;
  keys(fn: ((e: KeyboardEvent) => void) | null): void;
  guide(text: string, who?: 'quill' | 'pipkin'): HTMLElement;
  picEl(w: string, cls?: string): HTMLElement;
  picBtn(w: string): HTMLElement;
  wordBtn(w: string, cls?: string): HTMLElement;
  hearBtn(fn: () => void, label?: string): HTMLElement;
  /** Writes the reason under the answer, and says it. */
  why(text: string): Promise<unknown>;
}

export interface GameDef {
  id: string;
  name: string;
  /** How often it comes up beside the others at its station. */
  weight: number;
  minLevel?: Level;
  minSet?: number;
  /** Most times in one round. */
  most?: number;
  make(k: Kit, n: number): Item[];
}

export const pick = <T,>(xs: T[], r: Rng) => xs[Math.floor(r() * xs.length)];
/** Shakes something that wasn't right. */
export function shake(el: HTMLElement): void { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
/** 1 to 9 press the buttons in order. */
export const digits = (els: HTMLElement[]) => (e: KeyboardEvent) => { if (/^[1-9]$/.test(e.key)) els[Number(e.key) - 1]?.click(); };
