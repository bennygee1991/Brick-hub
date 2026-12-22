/**
 * Turbo Town's voice: the app's one reading voice (core/speak.ts), a line at a
 * time. A new line always replaces the one before, so calls never pile up. It
 * is silent when the sound is off, and the music dips by itself while it talks
 * (audio/player.ts listens for that).
 */
import { hush, prepare, sayAgainButton, speak } from '../../../core/speak';

export type Spoken = string | (() => string);
const words = (s: Spoken) => (typeof s === 'function' ? s() : s);

export function say(text: string): void { void speak(text, { priority: 'now' }); }
export { hush };

/** The round speaker in the corner of every card: hear it, as often as you like. */
export function speaker(what: Spoken): HTMLButtonElement {
  const b = sayAgainButton(() => say(words(what)));
  b.classList.add('tt-say');
  return b;
}

/** What a card says when it has no line of its own: its title, then the line under it. */
export const cardLine = (title: string, sub: string) => `${title.replace(/[.!?]*$/, (end) => end || '.')} ${sub}`.trim();

// ---------------------------------------------------------------- race calls

export const COUNT = ['Three!', 'Two!', 'One!'];
export const GO = 'Go!', LAST_LAP = 'Last lap!';
/** Fetch the start and last-lap calls early, so they land on the lights. */
export function readyCalls(): void { [...COUNT, GO, LAST_LAP].forEach(prepare); }

const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
/** The call at the finish. No place: a drive on your own. */
export function finishLine(place?: number): string {
  if (!place) return 'You did it! Brilliant driving!';
  if (place === 1) return 'You did it! You came first!';
  return `You came ${PLACE[place - 1] ?? 'home'}! ${place <= 3 ? 'Brilliant!' : 'Great driving!'}`;
}

/** Said when stars were just won (how many). */
export const starLine = (n: number) => (n === 1 ? 'And you won a star!' : `And you won ${['', '', 'two', 'three'][n]} stars!`);
/** Say this after whatever is being said now. */
export function sayNext(text: string): void { void speak(text, { priority: 'next' }); }
