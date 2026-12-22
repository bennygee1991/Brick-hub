/** Which parts of the rocket a child has won. On its own, so that a game or a scene can ask without loading the whole world. */
import type { Child } from '../../family/family';
import { partsGot, type Station, type Track, type WorldConfig } from '../worlds/world';
import { PLANETS } from './planets';

const PARTS = { id: 'rocket', stations: PLANETS } as unknown as WorldConfig<Station>;
export const partsMended = (c: Child, track: Track): Set<string> => partsGot(PARTS, c, track);
