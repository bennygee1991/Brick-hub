/**
 * Cog's silly moments: he gets dizzy, drops his spanner (it squeaks), or has an oil-drop hiccup.
 * Other worlds' helpers bring moments of their own (quest/actors.ts).
 * Never while anyone is talking, never in calm mode, and never two within ten seconds.
 */
import { sfx, tune } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { isSpeaking } from '../../core/speak';
import type { Actor } from '../worlds/world';

const GAP = 10_000, IDLE = 20_000, EVERY = 4;
const later = (ms: number, fn: () => void) => { window.setTimeout(fn, ms); };
export interface Moment { act: string; sound(): void }
const MOMENTS: Moment[] = [
  { act: 'spanner_drop', sound: () => later(450, () => tune([26, 31], { step: 0.07, type: 'sine', volume: 0.06 })) },
  { act: 'dizzy', sound: () => tune([0, 3, 7, 10, 14, 17, 12, 8, 5, 1], { step: 0.13, type: 'sine', volume: 0.05 }) },
  { act: 'oil_hiccup', sound: () => sfx('pop') },
];
let last = -Infinity, turn = 0;

/** A silly moment, if this is a good time for one. */
export function silly(cog: Actor, moments = MOMENTS): boolean {
  const now = performance.now();
  if (now - last < GAP || isSpeaking() || isCalm()) return false;
  last = now;
  const m = moments[turn++ % moments.length];
  cog.act(m.act);
  m.sound();
  return true;
}

/** Tapping Cog: something silly, or just a hop. */
export function tickle(cog: Actor, moments = MOMENTS): void {
  cog.el.addEventListener('click', () => { if (!silly(cog, moments)) { cog.act('hop'); sfx('tap'); } });
}

/** Counts right answers: about every fourth one is worth being silly about. */
export function sillyCounter(cog: Actor): () => boolean {
  let n = 0;
  return () => ++n % EVERY === 0 && silly(cog);
}

/** On the map, when nothing has been touched for a while. Stops when Cog has gone. */
export function sillyWhenIdle(cog: Actor, moments = MOMENTS): void {
  let touched = performance.now(), wasIn = false;
  const touch = () => { touched = performance.now(); };
  const every = window.setInterval(() => {
    if (cog.el.isConnected) wasIn = true;
    else if (wasIn) { clearInterval(every); removeEventListener('pointerdown', touch); removeEventListener('keydown', touch); return; }
    // Behind a round or a game he is out of sight, and the wait starts again
    if (document.hidden || !(cog.el as HTMLElement).offsetParent) { touch(); return; }
    if (performance.now() - touched >= IDLE && silly(cog, moments)) touch();
  }, 1000);
  addEventListener('pointerdown', touch); addEventListener('keydown', touch);
}

/** For tests: as if the app had just opened. */
export const forgetSilly = (): void => { last = -Infinity; turn = 0; };
