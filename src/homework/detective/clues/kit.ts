/** What every clue is made with, and the one screen most of them share: something to see and hear, and cards to choose from. */
import { sfx, tune } from '../../../core/audio';
import type { Child } from '../../../family/family';
import { h } from '../../../ui/dom';
import type { Teaching } from '../../learning';
import type { Shell } from '../../practice';
import { speak } from '../../speech';
import type { Story } from '../stories';

export type ClueId = 'find' | 'magnifier' | 'inSentence' | 'readAlone' | 'meaning' | 'context' | 'structure' | 'secretNote' | 'trail' | 'code';
export type Step = (next: (ok: boolean) => void) => void;

export interface Kit {
  c: Child; young: boolean; r: () => number; s: Shell; story: Story;
  /** The words of this case, and the ones being checked again. */
  words: string[];
  teach(): Teaching;
  /** How many cards to choose from. */
  choices(): number;
  /** Words for the wrong cards: the child's own. */
  own(): string[];
  sentence(word: string): string | null;
  /** False once the child has gone somewhere else: whatever was waiting must do nothing. */
  live(): boolean;
  later(fn: () => void, ms: number): void;
  keys(fn: ((e: KeyboardEvent) => void) | null): void;
  /** One answer: `ok` if it was right first time. */
  note(ok: boolean, seconds: number): void;
  /** How a word went, when a clue asks about more than one. */
  record(word: string, ok: boolean): void;
  /** Puts these under the case board. */
  show(cls: string, ...els: (HTMLElement | null)[]): void;
}
export interface Clue {
  /** Can this word have this clue? */
  can(c: Child, word: string, sentence: string | null): boolean;
  make(k: Kit, word: string, label?: string): Step;
}

export const clean = (w: string): string => w.toLowerCase().replace(/[^a-z']/g, '');
export const same = (a: string, b: string): boolean => clean(a) === clean(b);
export const upper = (w: string): string => w[0].toUpperCase() + w.slice(1);
export const PRAISE = ['Yes!', 'Well done!', 'Brilliant!', 'Clue found!'];

/** Detective Dot, and what she says. */
export const dot = (text: string, face = ''): HTMLElement => h('div', { class: `dt-dot ${face}` }, h('span', { class: 'dt-dot-pic', html: dotPic() }), h('div', { class: 'nr-bubble dt-bubble', role: 'status' }, text));
let dotPic = (): string => '';
/** art.ts gives the drawing (it is not imported here, so clues can be tested by themselves). */
export const drawDot = (f: () => string): void => { dotPic = f; };
/** Dot pulls a face for a moment. */
export function dotDoes(root: Element, face: 'yes' | 'oops'): void {
  root.querySelectorAll('.dt-dot').forEach((d) => { d.classList.remove('yes', 'oops'); void (d as HTMLElement).offsetWidth; d.classList.add(face); });
}

export const wordCard = (w: string, cls = ''): HTMLButtonElement => h('button', { class: `dt-card ${cls}`, type: 'button', 'data-word': w }, w) as HTMLButtonElement;
export const wobble = (el: HTMLElement): void => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
let streak = 0;
/** Right: a xylophone note, one higher each time in a row. */
export function ding(first: boolean): void { sfx('coin'); if (first) { tune([SCALE[streak % 8], SCALE[streak % 8] + 7], { step: 0.07, volume: 0.09 }); streak++; } else streak = 0; }
export const boop = (): void => { streak = 0; sfx('wobble'); };

export interface StepOptions {
  top?: (HTMLElement | null)[];
  options: { el: HTMLElement; right: boolean }[];
  ask: () => void;
  after?: () => Promise<unknown>;
  cls: string;
  /** Where the cards go, if not in a row (words in the picture). */
  holder?: HTMLElement;
  /** What to show, if the holder is inside something bigger. */
  view?: HTMLElement;
  /** After a wrong one (it has already wobbled and faded). */
  wrong?: (el: HTMLElement) => void;
  done: (ok: boolean) => void;
}
/** One step: tap the right one. Wrong ones wobble and fade, and soon the right one glows. */
export function step(k: Kit, o: StepOptions): HTMLElement[] {
  let tries = 0, locked = false;
  const t0 = performance.now();
  const opts = o.options.map((x, i) => {
    x.el.setAttribute('data-key', String(i + 1));
    x.el.setAttribute('data-right', String(x.right));
    x.el.addEventListener('click', () => {
      if (locked || !k.live()) return;
      if (x.right) {
        locked = true; x.el.classList.add('good'); ding(tries === 0); dotDoes(k.s.main, 'yes');
        k.note(tries === 0, (performance.now() - t0) / 1000);
        void (o.after ?? (() => speak(PRAISE[Math.floor(k.r() * PRAISE.length)])))().then(() => k.later(() => o.done(tries === 0), 350));
        return;
      }
      tries++; boop(); dotDoes(k.s.main, 'oops');
      wobble(x.el); x.el.classList.add('bad'); x.el.setAttribute('disabled', '');
      if (tries >= (k.teach().earlyHint ? 1 : 2)) opts.find((y) => y.getAttribute('data-right') === 'true')?.classList.add('glow');
      if (o.wrong) o.wrong(x.el); else o.ask();
    });
    return x.el;
  });
  if (o.holder) { o.holder.classList.add('dt-opts'); o.holder.append(...opts); }
  k.show(o.cls, ...(o.top ?? []), o.view ?? o.holder ?? h('div', { class: `dt-opts n${opts.length}` }, ...opts));
  k.s.setAgain(o.ask);
  o.ask();
  k.keys((e) => { if (/^[1-9]$/.test(e.key)) opts[Number(e.key) - 1]?.click(); });
  opts[0]?.focus({ preventScroll: true });
  return opts;
}
