/** Pictures that stand in for words and numbers when a Little Driver is playing. */
import { h, iconEl } from '../../../ui/dom';
import type { Layout } from '../world/tracks';
import type { Part } from '../economy/rules';

const svg = (view: string, body: string, cls = 'icon') => `<svg viewBox="${view}" class="${cls}" aria-hidden="true">${body}</svg>`;

/** How many of a row of coins are filled: only full when you really have enough. */
export function coinsFilled(have: number, price: number, of: number): number {
  return have >= price ? of : Math.max(0, Math.min(of - 1, Math.floor((have / price) * of)));
}

/** A price as a row of coins: the bright ones are how far you have got. */
export function coinRow(have: number, price: number, of = 10): HTMLElement {
  const n = coinsFilled(have, price, of);
  return h('span', { class: 'tt-coinrow', role: 'img', 'aria-label': `${n} of ${of} coins filled` },
    ...Array.from({ length: of }, (_, i) => { const c = iconEl('coin'); c.classList.toggle('empty', i >= n); return c; }));
}

/** A pile of coins, taller for dearer things. */
export function coinPile(price: number): HTMLElement {
  const n = Math.max(1, Math.min(8, Math.ceil(price / 250)));
  const coin = (i: number) => `<ellipse cx="32" cy="${58 - i * 6}" rx="22" ry="7" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>`;
  return h('span', { class: 'tt-pile', html: svg('0 0 64 72', Array.from({ length: n }, (_, i) => coin(i)).join('')) });
}

/** The three stars of a circuit and layout (bits, see STAR in economy/rules.ts); `fresh` ones were just won. */
export function starRow(bits: number, fresh = 0): HTMLElement {
  const won = [1, 2, 4].filter((b) => bits & b).length;
  return h('span', { class: 'tt-stars', role: 'img', 'aria-label': `${won} of 3 stars` },
    ...[1, 2, 4].map((b) => { const s = iconEl('star'); s.classList.toggle('empty', !(bits & b)); s.classList.toggle('fresh', !!(fresh & b)); return s; }));
}

const ROADS: Record<Layout, string> = {
  short: 'M44 24q12-14 24 0',
  standard: 'M26 24q10-16 20 0t20 0t20 0',
  long: 'M8 24q8-18 16 0t16 0t16 0t16 0t16 0t16 0',
};
/** A short, medium or long wiggly road. */
export const roadPicture = (l: Layout) => svg('0 0 112 48',
  `<path d="${ROADS[l]}" fill="none" stroke="#23324A" stroke-width="13" stroke-linecap="round"/><path d="${ROADS[l]}" fill="none" stroke="#FFD84D" stroke-width="2.5" stroke-dasharray="5 6"/>`, 'icon road');

/** One car by itself. */
export const ONE_CAR = svg('0 0 64 64', '<rect x="8" y="30" width="48" height="16" rx="7" fill="#FFFFFF"/><rect x="18" y="18" width="28" height="16" rx="7" fill="#FFFFFF"/><circle cx="19" cy="47" r="7" fill="#23324A"/><circle cx="45" cy="47" r="7" fill="#23324A"/>');

/** What each upgrade is, as a picture. */
export const PART_PICTURE: Record<Part, string> = {
  engine: svg('0 0 64 64', '<path d="M36 6L14 36h14l-4 22 24-32H33z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/>'),
  tyres: svg('0 0 64 64', '<circle cx="32" cy="32" r="25" fill="#23324A"/><circle cx="32" cy="32" r="12" fill="#CBD5E1"/><circle cx="32" cy="32" r="4" fill="#23324A"/>'),
  steering: svg('0 0 64 64', '<circle cx="32" cy="32" r="22" fill="none" stroke="#23324A" stroke-width="7"/><path d="M11 30h42M32 32v20" stroke="#23324A" stroke-width="6"/><circle cx="32" cy="32" r="7" fill="#3BA7E8"/>'),
};
