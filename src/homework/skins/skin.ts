/**
 * A round's little scene: a strip that plays along with the answers. It never
 * changes a question, a button or a clue, and a miss is only ever a soft wobble.
 *
 * Between answers nothing may move: scenes use one-off animations that finish
 * and stop, so a waiting round draws nothing and the tablet stays cool.
 */
import { isCalm } from '../../core/calm';
import type { Child } from '../../family/family';
import type { Question } from '../questions';

export interface SkinOpts { young: boolean; total: number; calm: boolean; /** Who is playing, for a scene that shows what they have built. */ child?: Child; /** A picture of the place the round is at (the machine, for the conveyor). */ art?: string; /** And which place that is. */ place?: string; /** A story is being told in this round, so nothing silly. */ story?: boolean }
export interface RoundSkin {
  /** Called once with the strip. Draw into it. */
  mount(strip: HTMLElement, o: SkinOpts): void;
  /** A new question appears. */
  question(index: number, q?: Question): void;
  /** May ask the round to wait a little (ms) before the next question. A tap still moves it on. */
  right(index: number, firstTry: boolean, streak: number): number | void;
  /** A soft wobble, nothing more. */
  miss(index: number, willRetry: boolean): void;
  /** The finale, before the results card. */
  end(stars: 0 | 1 | 2 | 3): Promise<void>;
  dispose(): void;
}

export type SkinId = 'confetti-jar' | 'launch' | 'conveyor' | 'board';
/** Each scene is its own file to download, fetched when a round first wants it. */
export const SKINS: Record<SkinId, () => Promise<RoundSkin>> = {
  'confetti-jar': () => import('./confettiJar').then((m) => m.confettiJar()),
  launch: () => import('./launch').then((m) => m.launch()),
  board: () => import('./board').then((m) => m.board()),
  conveyor: () => import('./conveyor').then((m) => m.conveyor()),
};

/** The finale can never hold up the results for longer than this. */
export const FINALE_MS = 3500;

/** One animation that plays once and stops. Slower in calm mode, and missing from very old browsers without harm. */
export function play(el: Element, frames: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Animation | null {
  return el.animate?.(frames, { duration: isCalm() ? ms * 1.5 : ms, easing: 'ease-out', fill: 'backwards', ...o }) ?? null;
}

export interface SkinSeat {
  question(index: number, q?: Question): void;
  /** How long the scene would like the next question to wait (ms). */
  right(index: number, firstTry: boolean, streak: number): number;
  miss(index: number, willRetry: boolean): void;
  end(stars: 0 | 1 | 2 | 3): Promise<void>;
  dispose(): void;
}

/**
 * Seats a scene in its strip. The scene loads in the background: anything that
 * happens before it is ready is played to it when it arrives, and if it cannot
 * load the strip goes away and the round carries on without it.
 */
export function seatSkin(load: () => Promise<RoundSkin>, strip: HTMLElement, o: SkinOpts): SkinSeat {
  let skin: RoundSkin | null = null, gone = false;
  let waiting: ((s: RoundSkin) => void)[] = [];
  const safe = (f: () => void) => { try { f(); } catch (e) { console.warn('Round scene:', e); drop(); } };
  const drop = () => { const s = skin; gone = true; skin = null; waiting = []; strip.remove(); try { s?.dispose(); } catch { /* already gone */ } };
  const tell = (f: (s: RoundSkin) => void) => { if (gone) return; if (skin) { const s = skin; safe(() => f(s)); } else waiting.push(f); };
  load().then((s) => {
    if (gone) return;
    skin = s;
    safe(() => { s.mount(strip, o); });
    for (const f of waiting.splice(0)) { if (gone) break; safe(() => f(s)); }
  }).catch(() => drop());
  return {
    question: (i, q) => tell((s) => s.question(i, q)),
    right: (i, first, streak) => { let wait = 0; tell((s) => { wait = s.right(i, first, streak) || 0; }); return wait; },
    miss: (i, again) => tell((s) => s.miss(i, again)),
    end: (stars) => (skin && !gone ? skin.end(stars).catch(() => {}) : Promise.resolve()),
    dispose: drop,
  };
}
