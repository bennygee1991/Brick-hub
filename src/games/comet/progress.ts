/** What Comet Couriers keeps for each player, inside profile.games.comet. */
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import type { PlanetId } from './jobs';
import { defaultShip, defaultUpgrades, isShip, UPGRADE_COST, type ShipConfig, type Slot, type Upgrades } from './ship';

export interface CometSave {
  ship: ShipConfig;
  upgrades: Upgrades;
  /** Stars to spend in the hangar. */
  stars: number;
  /** Best stars for each finished job. */
  done: Record<string, number>;
  visited: PlanetId[];
  deliveries: number;
  /** The child has been into the hangar. */
  painted?: boolean;
  patrolBest?: number;
}

export function cometSave(p: Profile): CometSave {
  const raw = (p.games.comet ?? {}) as Partial<CometSave>;
  const s: CometSave = {
    ship: isShip(raw.ship) ? raw.ship : defaultShip(p.colour),
    upgrades: { ...defaultUpgrades(), ...(raw.upgrades ?? {}) },
    stars: Math.max(0, raw.stars ?? 0),
    done: raw.done ?? {},
    visited: raw.visited ?? [],
    deliveries: raw.deliveries ?? 0,
    painted: raw.painted,
    patrolBest: raw.patrolBest,
  };
  p.games.comet = s;
  return s;
}

/** Records a finished job; returns how many new stars were earned (only beating your best counts). */
export function recordJob(s: CometSave, id: string, stars: number): number {
  const before = s.done[id] ?? 0;
  const gain = Math.max(0, stars - before);
  s.done[id] = Math.max(before, stars);
  s.stars += gain;
  commit();
  return gain;
}

export function upgradeCost(u: Upgrades, slot: Slot): number | null {
  const next = u[slot] + 1;
  return next > 3 ? null : UPGRADE_COST[next as 2 | 3];
}

export function buyUpgrade(s: CometSave, slot: Slot): boolean {
  const cost = upgradeCost(s.upgrades, slot);
  if (cost === null || s.stars < cost) return false;
  s.stars -= cost;
  s.upgrades[slot] = (s.upgrades[slot] + 1) as 1 | 2 | 3;
  commit();
  return true;
}

/** The old Star Patrol high score from the v1 save, if there was one. */
export function legacyPatrolBest(p: Profile): number | null {
  let best: number | null = null;
  for (const e of p.scores) if (e.game === 'comet' && e.board.startsWith('legacy-') && (best === null || e.value > best)) best = e.value;
  return best;
}
