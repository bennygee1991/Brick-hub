/** Every boss: how it is made, and the words about it. A level says which one it has. */
import type { BossId, LevelDef } from '../levels';
import { createBigBuzz } from './bigBuzz';
import { createBubbleBlower } from './bubbleBlower';
import { createGloop } from './gloop';
import type { Boss, BossDeps } from './types';

export type { Boss } from './types';

export const BOSSES: Record<BossId, { name: string; how: string; won: string; make: (d: BossDeps) => Boss }> = {
  gloop: { name: 'Baron Gloop', how: 'Jump the goo waves, then Bolt Bonk!', won: 'You beat Baron Gloop!', make: createGloop },
  blower: { name: 'the Bubble Blower', how: 'Jump the bubbles, then Bonk the buttons!', won: 'You switched it off!', make: createBubbleBlower },
  buzz: { name: 'Big Buzz', how: 'Bounce on the flower, then Bonk the goo!', won: 'Big Buzz can fly again!', make: createBigBuzz },
};
/** The boss in a level, if it has one. */
export const bossOf = (l: LevelDef | undefined) => (l?.boss ? BOSSES[l.boss] : undefined);
