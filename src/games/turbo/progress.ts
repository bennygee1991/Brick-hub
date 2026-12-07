/** What Turbo Town keeps for each player, inside profile.games.turbo. */
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { defaultCar, isCar, migrateLegacyCar, type CarConfig } from './car';

export interface TrackRecord { races: number; wins: number; bestLap?: number; bestPlace?: number }

export interface TurboSave {
  car: CarConfig;
  /** Set when the car came from the old Turbo Tracks garage. */
  carriedOver?: string;
  /** The child has been into the garage (or brought a car with them). */
  built?: boolean;
  tracks: Partial<Record<string, TrackRecord>>;
  cupWins: number;
  chaseWins: number;
  chaseBest?: number;
  /** The old save as it was, never changed. */
  legacyCar?: unknown;
}

export function turboSave(p: Profile): TurboSave {
  const raw = (p.games.turbo ?? {}) as Partial<TurboSave> & { legacyCar?: unknown };
  if (isCar(raw.car) && raw.tracks) return raw as TurboSave;
  const s: TurboSave = {
    car: isCar(raw.car) ? raw.car : raw.legacyCar ? migrateLegacyCar(raw.legacyCar, p.colour) : defaultCar(p.colour),
    tracks: raw.tracks ?? {},
    cupWins: raw.cupWins ?? 0,
    chaseWins: raw.chaseWins ?? 0,
    legacyCar: raw.legacyCar,
  };
  if (raw.legacyCar && !isCar(raw.car)) { s.carriedOver = new Date().toISOString(); s.built = true; }
  p.games.turbo = s;
  commit();
  return s;
}

export function trackRecord(s: TurboSave, id: string): TrackRecord {
  return (s.tracks[id] ??= { races: 0, wins: 0 });
}
