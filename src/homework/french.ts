/**
 * French: opens French Town, a little town square to walk round with Lucie.
 * The word topics live in french/topics.ts; the places and their jobs in
 * french/place.ts.
 */
import type { Child, Ticket } from '../family/family';
import { openFrenchTown } from './french/town';

export { FRENCH_TOPICS, type FrenchItem, type FrenchTopic } from './french/topics';

export function openFrench(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  return openFrenchTown(parent, o);
}
