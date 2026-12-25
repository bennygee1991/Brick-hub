/**
 * Granny Sprocket's gadgets. Each needs so many Golden Gears found, ever: gears are never spent
 * and nothing is taken away. Gadgets are treats. Every star can be reached without one, because
 * the check on each level (tests/boltReach.ts) plays with none.
 */
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { gearsTotal, progress } from './progress';

export type GadgetId = 'magnet' | 'brolly' | 'boots' | 'shield' | 'spinner';
export interface Gadget { id: GadgetId; name: string; gears: number; says: string }
export const GADGETS: Gadget[] = [
  { id: 'magnet', name: 'Bolt Magnet', gears: 3, says: 'A MAGNET? Lovely! Bolts fly to you!' },
  { id: 'brolly', name: 'Puff Brolly', gears: 6, says: 'A BROLLY? Lovely! Hold Jump to float!' },
  { id: 'boots', name: 'Spring Boots', gears: 9, says: 'BOOTS? Lovely! Up you go, higher than ever!' },
  { id: 'shield', name: 'Bubble Shield', gears: 12, says: 'A BUBBLE? Lovely! It pops, so you don\'t get bumped!' },
  { id: 'spinner', name: 'Paint Spinner', gears: 15, says: 'PAINT? Lovely! Spin, and see what happens!' },
];

export const isBuilt = (p: Profile, id: GadgetId): boolean => progress(p).gadgets.built.includes(id);
export const canBuild = (p: Profile, id: GadgetId): boolean => !isBuilt(p, id) && gearsTotal(p) >= GADGETS.find((g) => g.id === id)!.gears;

/** Makes it, and switches it on. */
export function build(p: Profile, id: GadgetId): boolean {
  if (!canBuild(p, id)) return false;
  const { gadgets } = progress(p);
  gadgets.built.push(id);
  if (!gadgets.on.includes(id)) gadgets.on.push(id);
  commit();
  town.report({ game: 'bolt', event: 'gadget_built', data: { id } }, p);
  return true;
}

export function switchGadget(p: Profile, id: GadgetId, on: boolean): boolean {
  if (!isBuilt(p, id)) return false;
  const { gadgets } = progress(p);
  gadgets.on = gadgets.on.filter((x) => x !== id);
  if (on) gadgets.on.push(id);
  commit();
  return true;
}

/** On Easy, the first two make themselves as soon as there are gears for them. Gives any new ones. */
export function giveEasy(p: Profile): Gadget[] {
  return GADGETS.slice(0, 2).filter((g) => build(p, g.id));
}

/** The ones to play with: made, and switched on. */
export const gadgetsOn = (p: Profile): Set<GadgetId> => { const { built, on } = progress(p).gadgets; return new Set(on.filter((x): x is GadgetId => built.includes(x))); };
