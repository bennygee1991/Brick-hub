/** Puzzle Lane's own little noises, all made on the spot: footsteps, the case file's stamp, the magnifier and the badge. */
import { sfx, tune } from '../../core/audio';

const plucks = (notes: number[], step: number, volume = 0.06) => tune(notes, { step, type: 'triangle', volume });
/** A plucked tiptoe as a case opens. */
export const tiptoe = (): void => plucks([0, 3, 7, 3, 8, 7], 0.13);
/** Woodblock feet: a few steps along the lane, or one print on the trail. */
export const steps = (n = 1): void => tune(Array.from({ length: n }, (_, i) => (i % 2 ? 19 : 24)), { step: 0.15, type: 'sine', volume: 0.07 });
/** The magnifier over something that is not a clue. */
export const shimmer = (): void => tune([24, 28, 31, 36], { step: 0.045, type: 'sine', volume: 0.03 });
/** "Solved" goes down with a thump, and the drawer shuts. */
export const stamp = (): void => { sfx('block'); setTimeout(() => sfx('land'), 160); };
/** Up the xylophone: a bigger one for a big case or a badge. */
export const fanfare = (big: boolean): void => tune(big ? [0, 4, 7, 12, 7, 12, 16, 19, 24] : [0, 4, 7, 12, 16], { step: 0.1, type: 'sine', volume: 0.1 });
