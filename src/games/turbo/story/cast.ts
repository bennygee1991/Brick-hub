/** The people of Cup Week: who they are and how they sound. What they look like is art/characters.ts. No Three.js. */
import type { Speaker } from '../../../core/speak';

export type CastId = 'hattie' | 'dot' | 'nibbles' | 'crumb' | 'sprinkles' | 'zebra' | 'rhino' | 'toad' | 'nanny';
export interface CastMember { name: string; voice: Speaker; /** The colour behind their picture. */ bg: string }

export const CAST: Record<CastId, CastMember> = {
  hattie: { name: 'Chief Hattie', voice: 'guide', bg: '#7DD3FC' },
  dot: { name: 'Dot', voice: 'small', bg: '#9EE6C9' },
  nibbles: { name: 'Nibbles', voice: 'small', bg: '#FFC2A1' },
  crumb: { name: 'Crumb', voice: 'small', bg: '#9EE6C9' },
  sprinkles: { name: 'Sprinkles', voice: 'small', bg: '#FFF1A8' },
  zebra: { name: 'Zoom Zebra', voice: 'guide', bg: '#FFF1A8' },
  rhino: { name: 'Rally Rhino', voice: 'big', bg: '#FFC2A1' },
  toad: { name: 'Turbo Toad', voice: 'big', bg: '#C9A7FF' },
  nanny: { name: 'Mayor Nanny', voice: 'small', bg: '#9EE6C9' },
};
export const PAWS: CastId[] = ['nibbles', 'crumb', 'sprinkles'];
