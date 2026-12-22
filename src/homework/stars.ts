/** The three stars at the end of every round, mission and game in the Homework Hub. */
import { PAL } from '../core/palette';
import { h, htmlEl } from '../ui/dom';
import { finishStars, threeStars } from './celebrate';

export type Stars = 1 | 2 | 3;

/** How many right wins a mission's part, and the second star. */
export const passMark = (total: number): number => Math.ceil((total * 2) / 3);

/** One for finishing, two for the pass mark, three for nearly all right (one slip, or two for the youngest). */
export function starsFor(right: number, total: number, young: boolean): Stars {
  const pass = passMark(total);
  if (total > 0 && right >= Math.max(pass, total - (young ? 2 : 1))) return 3;
  return total > 0 && right >= pass ? 2 : 1;
}

/** A speed run is only ever against their own best: three for beating it, two for matching it. */
export const speedStars = (right: number, best: number): Stars => (right > best ? 3 : right > 0 && right === best ? 2 : 1);

/** Three big stars that pop in one at a time, each with a higher chime. */
export function starRow(n: number): HTMLElement {
  const box = h('div', { class: 'hw-stars3' });
  threeStars(box, finishStars(n));
  return box;
}

const STAR = 'M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z';
/** The best so far, small enough for a button. */
export function smallStars(n: number): HTMLElement {
  return h('span', { class: 'hw-stars3-small', 'aria-hidden': 'true' }, ...[1, 2, 3].map((k) =>
    htmlEl(`<svg viewBox="0 0 64 64"${k <= n ? ' class="on"' : ''}><path d="${STAR}" fill="${k <= n ? PAL.yellow : PAL.white}" stroke="${k <= n ? PAL.orange : PAL.silver}" stroke-width="5" stroke-linejoin="round"/></svg>`)));
}
