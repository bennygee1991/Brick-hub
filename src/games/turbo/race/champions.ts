/** The three show-offs of Cup Week, each with their own car. They are computer drivers, and are always marked as that. */
import type { CastId } from '../story/cast';
import { CAST } from '../story/cast';

export interface Champion { id: CastId; name: string; car: string; c1: string; c2: string }
export const CHAMPIONS: Record<string, Champion> = {
  zebra: { id: 'zebra', name: CAST.zebra.name, car: 'pocketgp', c1: '#FFFFFF', c2: '#23324A' },
  rhino: { id: 'rhino', name: CAST.rhino.name, car: 'stomper', c1: '#7BC74D', c2: '#B9AE9A' },
  toad: { id: 'toad', name: CAST.toad.name, car: 'cometjet', c1: '#5DB143', c2: '#F5A524' },
};
/** They are this much quicker than the other computer drivers. */
export const CHAMPION_PACE = 1.02;
