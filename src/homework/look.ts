import { getSave } from '../core/state';
import type { Child } from '../family/family';
import type { AnimalId } from '../core/types';

/** The avatar: the child's Brick Town animal if a player is linked to them. */
export function avatarFor(c: Child): { animal: AnimalId; colour: string } {
  const p = getSave().players.find((x) => x.child === c.key);
  return p ? { animal: p.animal, colour: p.colour } : { animal: c.animal, colour: c.colour };
}
