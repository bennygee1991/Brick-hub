/** What Comet Couriers keeps for each player, inside profile.games.comet. */
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import type { PlanetId } from './jobs';
import { OLD_PAINTS } from './palette';
import { defaultShip, defaultUpgrades, isShip, type ShipConfig, type Upgrades } from './ship';

export interface CometSave {
  ship: ShipConfig;
  /** Upgrades bought with stars before Stage 6; brought over to the Little Dipper once (economy/rules seed). */
  upgrades: Upgrades;
  /** Job stars: a score now. Unspent ones became credits once, when ships came to the Showroom. */
  stars: number;
  /** Best stars for each finished job. */
  done: Record<string, number>;
  visited: PlanetId[];
  deliveries: number;
  /** The child has been into the hangar. */
  painted?: boolean;
  patrolBest?: number;
  /** Flight Assist (default) or Pilot mode, and how strongly the stick steers. */
  flight: FlightPrefs;
  /** Today's job board: which day it is for, and the jobs already flown. */
  board: { day: string; done: string[] };
  /** Galaxy regions flown to, and hidden finds discovered. */
  regions: string[];
  finds: string[];
}

export interface FlightPrefs {
  pilot: boolean;
  sens: Sensitivity;
  /** Nova and the others say their lines aloud. */
  talk: boolean;
  /** Little Courier (a stick and one big Go) or the full Captain's game. Not set until the game is first opened. */
  style?: PlayStyle;
}
export type PlayStyle = 'little' | 'captain';
export type Sensitivity = 'gentle' | 'normal' | 'quick';
export const SENS: Record<Sensitivity, number> = { gentle: 0.65, normal: 1, quick: 1.35 };

export function cometSave(p: Profile): CometSave {
  const raw = (p.games.comet ?? {}) as Partial<CometSave>;
  const s: CometSave = {
    ship: isShip(raw.ship) ? { ...raw.ship, colour: OLD_PAINTS[raw.ship.colour] ?? raw.ship.colour, trim: OLD_PAINTS[raw.ship.trim] ?? raw.ship.trim } : defaultShip(p.colour),
    upgrades: { ...defaultUpgrades(), ...(raw.upgrades ?? {}) },
    stars: Math.max(0, raw.stars ?? 0),
    done: raw.done ?? {},
    visited: raw.visited ?? [],
    deliveries: raw.deliveries ?? 0,
    painted: raw.painted,
    patrolBest: raw.patrolBest,
    flight: {
      pilot: raw.flight?.pilot === true,
      sens: raw.flight && raw.flight.sens in SENS ? raw.flight.sens : 'normal',
      talk: raw.flight?.talk !== false,
      style: raw.flight?.style === 'little' || raw.flight?.style === 'captain' ? raw.flight.style : undefined,
    },
    regions: Array.isArray(raw.regions) ? raw.regions.filter((x) => typeof x === 'string') : [],
    finds: Array.isArray(raw.finds) ? raw.finds.filter((x) => typeof x === 'string') : [],
    board: raw.board && typeof raw.board.day === 'string' && Array.isArray(raw.board.done) ? { day: raw.board.day, done: raw.board.done.filter((x) => typeof x === 'string') } : { day: '', done: [] },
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

/** The old Star Patrol high score from the v1 save, if there was one. */
export function legacyPatrolBest(p: Profile): number | null {
  let best: number | null = null;
  for (const e of p.scores) if (e.game === 'comet' && e.board.startsWith('legacy-') && (best === null || e.value > best)) best = e.value;
  return best;
}

/** Courier ranks by deliveries made. The company ladder grows in a later stage. */
export const RANKS: { name: string; at: number }[] = [
  { name: 'Rookie Courier', at: 0 }, { name: 'Courier', at: 10 }, { name: 'Senior Courier', at: 25 }, { name: 'Star Courier', at: 50 },
];

/** Your rank, the next one (if any) and how far along to it you are (0..1). */
export function courierRank(deliveries: number): { name: string; next: string | null; toNext: number; progress: number } {
  let i = 0;
  while (i + 1 < RANKS.length && deliveries >= RANKS[i + 1].at) i++;
  const next = RANKS[i + 1];
  if (!next) return { name: RANKS[i].name, next: null, toNext: 0, progress: 1 };
  return { name: RANKS[i].name, next: next.name, toNext: next.at - deliveries, progress: (deliveries - RANKS[i].at) / (next.at - RANKS[i].at) };
}
