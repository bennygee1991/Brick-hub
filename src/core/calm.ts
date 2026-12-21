/**
 * Calm mode: less movement, for a child who finds a busy screen too much.
 *
 * Each player has a switch in the grown-ups area. Until a grown-up chooses, it is on for a
 * player on Easy and off for everyone else. A tablet asking for reduced motion always gets it.
 * A child's Homework Hub switch and Brick Town switch are one and the same (family/calmLink.ts).
 *
 * In a game: `cam(5)` for how fast the camera follows (half speed), `jolt(0.2)` for a camera
 * shake or zoom punch (none), `bits(28)` for how many sparkles (30%). On the page, `html.calm`
 * turns bounces into fades.
 */
import { difficultyOf } from './difficulty';
import { activePlayer } from './state';
import type { Profile } from './types';

/** What the linked child's Homework Hub switch says (undefined: never chosen). Set by each page, so core needs nothing from family. */
let linked: (child: string) => boolean | undefined = () => undefined;
export function linkCalm(f: typeof linked): void { linked = f; }

/** A player's calm setting: a grown-up's choice, else the default for their difficulty. */
export function calmOf(p: Pick<Profile, 'calm' | 'child' | 'difficulty' | 'assist'>): boolean {
  return p.calm ?? (p.child ? linked(p.child) : undefined) ?? difficultyOf(p) === 'easy';
}

let source: () => boolean = () => { const p = activePlayer(); return !!p && calmOf(p); };
/** The Homework Hub has a child rather than a player: it says whose setting to use. */
export function calmFrom(f: () => boolean): void { source = f; }

let motion: MediaQueryList | null | undefined;
const lessMotion = (): boolean => {
  if (motion === undefined) motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  return !!motion?.matches;
};

export const isCalm = (): boolean => lessMotion() || source();

/** How quickly the camera follows. */
export const cam = (rate: number): number => (isCalm() ? rate * 0.5 : rate);
/** The size of a camera shake or zoom punch. */
export const jolt = (size: number): number => (isCalm() ? 0 : size);
/** How many sparkles, puffs or bits of confetti. */
export const bits = (n: number): number => (isCalm() ? Math.ceil(n * 0.3) : n);

/** The page's bounces, played as fades instead. Same names as in styles.css, so they take their place. */
const FADES = `
@keyframes pop { from { opacity: 0; } }
@keyframes bump { 40% { opacity: .7; } }
@keyframes star { from { opacity: 0; transform: scale(1); } to { opacity: 1; transform: scale(1); } }
@keyframes wobble { 50% { opacity: .7; } }
@keyframes shake { 50% { opacity: .5; } }
@keyframes ft-shake { 50% { opacity: .5; } }
@keyframes playpulse { 50% { opacity: .8; } }
@keyframes bigpop { 0% { transform: translate(-50%, -50%); opacity: 0; } 25%, 70% { transform: translate(-50%, -50%); opacity: 1; } 100% { transform: translate(-50%, -50%); opacity: 0; } }
@keyframes mg3-in { from { opacity: 0; } }
@keyframes ft-drop { from { opacity: 0; } }
@keyframes ft-stamp { from { opacity: 0; } }
@keyframes comet-drop { from { opacity: 0; } }
@keyframes comet-out { from { opacity: 0; } to { opacity: 1; } }`;

/** Brings the page into line with the setting. Called when a screen opens or the setting changes. */
export function applyCalm(): void {
  const on = isCalm();
  document.documentElement.classList.toggle('calm', on);
  const have = document.getElementById('calm-fades');
  if (on && !have) {
    const s = document.createElement('style');
    s.id = 'calm-fades';
    s.textContent = FADES;
    document.head.append(s);
  } else if (!on) have?.remove();
}
