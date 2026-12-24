/**
 * The frame's side of a cabinet game: "the answer is the joystick". arcade.ts asks the question,
 * keeps the score and makes the buttons; a game only draws its field, puts a toy inside each answer
 * button, and plays the toy moments. No game knows what is right until it is told.
 *
 * Nothing here runs a loop: idle movement is CSS (which stops by itself when the app is hidden, and
 * in calm mode), and the toy moments are short animations that wait on the round's own timers.
 */
import { dress } from '../../../core/spriteImage';
import type { Stars } from '../../stars';
import { htmlEl } from '../../../ui/dom';
import type { ArcadeQ, CabinetId } from '../cabinets';

export interface Kit {
  young: boolean;
  /** Fewer, gentler movements: things fade or slide instead of springing. */
  calm: boolean;
  timed: boolean;
  /** Whether this child's level shows helper pictures (dots under a number). */
  pictures: boolean;
  /** Questions in the round (null on the clock). */
  total: number | null;
  /** Questions still waiting to be tried again (for the claw's capsules). */
  waiting?(): number;
  /** Waits this long, in play time. */
  wait(ms: number): Promise<void>;
}

/** An answer in the field. The frame makes it a button over the slot; the game draws what is in it. */
export interface Target {
  value: string;
  /** Its middle and its size, as parts of the field (0 to 1). */
  slot: { x: number; y: number; w: number; h: number };
  paint(el: HTMLElement): void;
}

export interface Win {
  firstTry: boolean; streak: number; el?: HTMLElement; golden: boolean;
  /** Tokens the Token Pusher pushes off its edge for this answer. */
  bonus?: number;
}

export interface CabinetGame {
  id: CabinetId;
  /** Draws the field, once. */
  mount(field: HTMLElement, kit: Kit): void;
  /** Whether the field shows the question's own picture, so the strip needn't. */
  shows?(q: ArcadeQ): boolean;
  /** A new question. One target for each choice; none for a number-pad question; null for plain buttons under the field. */
  present(q: ArcadeQ, index: number): Target[] | null;
  /** The toy moment for a right answer: 900 ms at most, 500 on the clock. */
  right(value: string, o: Win): Promise<void>;
  /** Something short to hear before the next question, in an unhurried practice round. A tap moves on. */
  after?(value: string): { say: string } | null;
  /** A soft "not that one", 400 ms at most. It never takes anything away. */
  miss(value: string, o: { el?: HTMLElement; willRetry: boolean }): void;
  /** After the hint, the right one shows itself. */
  reveal(value: string): void;
  /** The end of the round, 3 seconds at most. */
  end(o: { right: number; total: number; stars: Stars }): Promise<void>;
  dispose(): void;
}

/** Each cabinet's game, fetched when it is first played. A cabinet without one has plain buttons. */
export const GAMES: Partial<Record<CabinetId, () => Promise<CabinetGame>>> = {
  count: async () => (await import('./duckDip')).duckDip(),
  sounds: async () => (await import('./bubblePop')).bubblePop(),
  words: async () => (await import('./wordFishing')).wordFishing(),
  pattern: async () => (await import('./shapeParade')).shapeParade(),
  mental: async () => (await import('./rollABall')).rollABall(),
  tables: async () => (await import('./tablePinball')).tablePinball(),
  spell: async () => (await import('./spellingRacers')).spellingRacers(),
  meaning: async () => (await import('./riddleBox')).riddleBox(),
  mixed: async () => (await import('./tokenPusher')).tokenPusher(),
  review: async () => (await import('./claw')).claw(),
};

// ---------------------------------------------------------------- for the games

/** A drawing as an element, with Blender pictures taking the place of any marked part once they load. */
export function toy(svg: string, cls = ''): HTMLElement {
  const el = htmlEl(svg);
  if (cls) el.classList.add(...cls.split(' '));
  if (svg.includes('data-pic')) void dress(el);
  return el;
}

/** An element placed in the field by its middle, `w` wide, all as parts of the field. */
export function place(el: HTMLElement, x: number, y: number, w?: number, h?: number): HTMLElement {
  el.classList.add('la-at');
  el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`;
  if (w !== undefined) el.style.width = `${w * 100}%`;
  if (h !== undefined) el.style.height = `${h * 100}%`;
  return el;
}

/** A number as dots, in rows of five, to count under a numeral. */
export const dotsUnder = (n: number, fill: string): string => `<svg class="la-dotrow" viewBox="0 0 60 26" aria-hidden="true">${Array.from({ length: Math.min(10, n) }, (_, i) => `<circle cx="${6 + (i % 5) * 12}" cy="${7 + Math.floor(i / 5) * 12}" r="4.6" fill="${fill}"/>`).join('')}</svg>`;

/** Slots in a row, spread evenly between `from` and `to`. */
export function rowOf(n: number, o: { y: number; w: number; h: number; from?: number; to?: number }): Target['slot'][] {
  const a = o.from ?? 0.08, b = o.to ?? 0.92;
  return Array.from({ length: n }, (_, i) => ({ x: a + ((b - a) * (i + 0.5)) / n, y: o.y, w: o.w, h: o.h }));
}

/** Cards in one or two columns (three or more take two), filling part of the field. */
export function gridOf(n: number, a: { left: number; right: number; top: number; bottom: number }): Target['slot'][] {
  const cols = n > 2 ? 2 : 1, rows = Math.ceil(n / cols), w = (a.right - a.left) / cols, h = (a.bottom - a.top) / rows;
  return Array.from({ length: n }, (_, i) => ({ x: a.left + w * ((i % cols) + 0.5), y: a.top + h * (Math.floor(i / cols) + 0.5), w: w * 0.94, h: h * 0.88 }));
}

/**
 * Plays a short movement, and is done when it is over. In calm mode only the last step is played (a
 * slide or a fade straight there), so nothing springs, spins or shakes.
 */
export function act(kit: Kit, el: Element | null | undefined, steps: Keyframe[], ms: number, o: { stay?: boolean; easing?: string; delay?: number } = {}): Promise<void> {
  const frames = kit.calm && steps.length > 2 ? [steps[0], steps[steps.length - 1]] : steps;
  el?.animate?.(frames, { duration: ms, easing: o.easing ?? 'ease-in-out', delay: o.delay ?? 0, fill: o.stay ? 'both' : 'none' });
  return kit.wait(ms + (o.delay ?? 0));
}

/** Where the middle of one thing is from the middle of another, in pixels: for flying one to the other. */
export function between(from: Element, to: Element): { x: number; y: number } {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  return { x: b.left + b.width / 2 - a.left - a.width / 2, y: b.top + b.height / 2 - a.top - a.height / 2 };
}

/** Little bits that fly out from a place in the field: drops, sparkles. */
export function burst(kit: Kit, field: HTMLElement, at: Element, colour: string, n = 8, reach = 70): void {
  const f = field.getBoundingClientRect(), b = at.getBoundingClientRect(), count = kit.calm ? 3 : n;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i'), a = (i / count) * Math.PI * 2 + 0.3;
    p.className = 'la-bit'; p.style.background = colour;
    p.style.left = `${b.left - f.left + b.width / 2}px`; p.style.top = `${b.top - f.top + b.height / 2}px`;
    field.append(p);
    p.animate?.([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * reach}px), calc(-50% + ${Math.sin(a) * reach}px)) scale(.3)`, opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'both' });
    void kit.wait(500).then(() => p.remove());
  }
}
