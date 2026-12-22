/**
 * How a place that isn't open yet looks in every world: its own colours, sleepy and pale, with a
 * friendly padlock. Never grey, so there is always something to look forward to.
 */
import { PAL } from '../../core/palette';

const part = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
/** A colour with some of another in it (0 is all `a`, 1 is all `b`). */
export const mix = (a: string, b: string, t: number): string => `#${[0, 1, 2].map((i) => Math.round(part(a, i) * (1 - t) + part(b, i) * t).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** Every colour in a drawing made pale and sleepy. The ink outlines stay, so it still reads clearly. */
export const sleepy = (svg: string): string => svg.replace(/#[0-9A-Fa-f]{6}\b/g, (c) => (c.toUpperCase() === PAL.ink ? c : mix(c, PAL.cream, 0.55)));

/** A butter-coloured padlock, about 32 wide, round a middle point. */
export const padlock = (x: number, y: number): string => `<g class="nr-lock" transform="translate(${x} ${y})"><path d="M-9 -5v-8a9 9 0 0 1 18 0v8" fill="none" stroke="${PAL.ink}" stroke-width="5"/><rect x="-16" y="-6" width="32" height="26" rx="8" fill="${PAL.butter}" stroke="${PAL.ink}" stroke-width="4"/><circle cx="0" cy="5" r="3.5" fill="${PAL.ink}"/><path d="M0 6v6" stroke="${PAL.ink}" stroke-width="3.5" stroke-linecap="round"/></g>`;

/** What covers it: a cloud over a planet, a fog patch over land, or a soft "z z z" over a machine that's asleep. */
export const COVER = {
  cloud: `<path d="M18 96a13 13 0 0 1 4-25 17 17 0 0 1 31-5 14 14 0 0 1 24 4 13 13 0 0 1 20 5 11 11 0 0 1 2 21z" fill="${PAL.white}" opacity=".88"/>`,
  fog: `<g fill="${PAL.white}"><rect x="10" y="62" width="70" height="11" rx="5.5" opacity=".8"/><rect x="38" y="77" width="72" height="11" rx="5.5" opacity=".75"/><rect x="20" y="91" width="58" height="10" rx="5" opacity=".7"/></g>`,
  zzz: `<g fill="none" stroke="${PAL.ink}" stroke-linecap="round" stroke-linejoin="round" opacity=".75"><path d="M92 24h9l-9 10h9" stroke-width="4"/><path d="M105 9h7l-7 8h7" stroke-width="3.5"/></g>`,
};

/** A padlock on its own, for a button or a card. */
export const COVER_LOCK = `<svg viewBox="-22 -34 44 58" class="play-lock" aria-hidden="true">${padlock(0, 0)}</svg>`;
