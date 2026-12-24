/** The Driver's Cap: earned by moving up a control stage, shown on the child's own animal face. */
import { PAL } from '../../../core/palette';
import { avatarIcon } from '../../../ui/avatarIcon';
import type { AnimalId } from '../../../core/types';

export const CAP_COLOUR: Record<number, string> = { 2: PAL.blue, 3: PAL.red };
/** A railway cap, drawn to fit avatarIcon's face (100 across). */
const capArt = (stage: number) => {
  const c = CAP_COLOUR[stage] ?? PAL.blue;
  return `<g class="cj-cap"><path d="M16 26C14 6 34 0 50 0s36 6 34 26z" fill="${c}"/><rect x="18" y="22" width="64" height="11" rx="5" fill="${PAL.navy}"/><path d="M22 33h56c-4 8-16 11-28 11s-24-3-28-11z" fill="${PAL.ink}"/>${stage >= 3 ? `<circle cx="50" cy="18" r="8" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="2"/><path d="M50 12.500l1.700 3.600 4 .5-3 2.700.8 3.900-3.500-2-3.500 2 .8-3.900-3-2.700 4-.5z" fill="${PAL.white}"/>` : `<circle cx="50" cy="27.500" r="4" fill="${PAL.yellow}"/>`}</g>`;
};
export function capped(animal: AnimalId, colour: string | undefined, stage: number): string {
  const face = avatarIcon(animal, colour);
  return stage < 2 ? face : face.replace('</svg>', `${capArt(stage)}</svg>`);
}
