/** Which packs a child has, and how each one is getting on. */
import { DISCOVERY_PACKS } from '../../discovery/packs';
import type { DiscoveryPack } from '../../discovery/types';
import { progressFor, settingsFor, type Child } from '../../family/family';

const REVIEW_DAYS = 21;
const NEW_DAYS = 21;
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysSince = (iso: string, now = new Date()) => Math.floor((new Date(dayKey(now)).getTime() - new Date(iso).getTime()) / 864e5);

/** The packs on this child's table (a grown-up can take any off). */
export function packsFor(c: Child): DiscoveryPack[] {
  const hidden = new Set(settingsFor(c.key).discoveryHidden ?? []);
  return DISCOVERY_PACKS.filter((p) => !hidden.has(p.id));
}

export type PackState = 'new' | 'open' | 'gold' | 'review';
export function packState(c: Child, p: DiscoveryPack, now = new Date()): PackState {
  const d = progressFor(c.key).discovery?.[p.id];
  if (d?.passed) return daysSince(d.passed, now) >= REVIEW_DAYS ? 'review' : 'gold';
  if (!d?.opened && daysSince(p.added, now) < NEW_DAYS) return 'new';
  return 'open';
}
