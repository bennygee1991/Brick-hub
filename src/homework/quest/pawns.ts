/** The wooden pawns that move about the board: Fidget, and Pippa the tortoise for a second player. */
import { PAL } from '../../core/palette';
import { pawnPic } from './blender';

const INK = PAL.ink;
/** A turned wooden peg with a fox's ears and tail, standing on 0,0. */
export const FIDGET_PAWN = pawnPic('fidget', `<g class="tail"><path d="M14 -16c22 4 26-14 20-28-4 12-12 14-20 14z" fill="${PAL.orange}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M29 -33c4-3 5-7 5-11 5 7 5 14 2 19z" fill="${PAL.cream}"/></g>
  <path d="M-22 0c0-8 6-10 9-14 4-7 4-16 3-26h20c-1 10-1 19 3 26 3 4 9 6 9 14z" fill="${PAL.oak}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-13 -13h26" stroke="${PAL.wood}" stroke-width="3" stroke-linecap="round"/>
  <g class="ear"><path d="M-19 -58l-1-24 17 12z" fill="${PAL.orange}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g><g class="ear right"><path d="M19 -58l1-24-17 12z" fill="${PAL.orange}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>
  <circle cx="0" cy="-54" r="20" fill="${PAL.oak}" stroke="${INK}" stroke-width="3.5"/><circle cx="-7" cy="-56" r="3" fill="${INK}"/><circle cx="7" cy="-56" r="3" fill="${INK}"/><ellipse cx="0" cy="-48" rx="3.5" ry="2.8" fill="${INK}"/>`);
/** The same peg, with a shell on its back. */
export const PIPPA_PAWN = pawnPic('pippa', `<path d="M-34 -4c-4-34 14-48 34-48s38 14 34 48z" fill="${PAL.leaf}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-27 -26l12 6M27 -26l-12 6M-20 -42l8 10M20 -42l-8 10" stroke="${PAL.mint}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-20 0c0-8 5-10 8-14 4-7 4-16 3-26h18c-1 10-1 19 3 26 3 4 8 6 8 14z" fill="${PAL.sand}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="0" cy="-56" r="19" fill="${PAL.grass}" stroke="${INK}" stroke-width="3.5"/><circle cx="-7" cy="-58" r="3" fill="${INK}"/><circle cx="7" cy="-58" r="3" fill="${INK}"/><path d="M-6 -49c4 4 8 4 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`);
export const pawnSvg = (art: string): string => `<svg class="hunt-pawn-art" viewBox="-40 -86 80 90" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
